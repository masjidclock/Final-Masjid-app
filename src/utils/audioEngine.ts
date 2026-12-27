/**
 * Audio manager reproducing the Android SoundPool / MediaPlayer behavior
 * using relative asset paths + XHR file:// loader + Web Audio synthesizer fallback
 * so tick, tock, and bell sounds play 100% reliably in both Web and Android TV APK WebView (file:///android_asset/www/)
 */
import { shouldSkipWebKeepAwakeVideo } from './marqueeScrollLogic';

export const TICK_VOLUME = 0.05;
export const BELL_VOLUME = 0.95;
/** Safe headroom on master WebAudio bus before soft limiter prevents speaker overdrive on TVs/laptops. */
export const MASTER_BUS_GAIN = 0.85;
/** Safe volume cap for raw HTMLAudioElement bell fallback (bypasses WebAudio limiter). */
export const SAFE_HTML_BELL_VOLUME = 0.82;
/** Smooth fade-out duration (sec) when stopping/replacing an active bell or tick to avoid pops/cracks. */
export const VOICE_STOP_FADE_SEC = 0.018;
/** Maximum delay (ms) allowed for an async AudioContext.resume() before discarding a stale bell trigger. */
export const MAX_BELL_RESUME_DELAY_MS = 800;
export const SYNTH_TICK_PEAK_GAIN = Number((0.32 * TICK_VOLUME).toFixed(4));

export const BELL_SOUND_PATH = '';
export const BELL_FALLBACK_MP3_PATH = '';

interface TrackedOscVoice {
  osc: OscillatorNode;
  gain: GainNode;
}

function setParamValueSafe(param: AudioParam | undefined, value: number, atTime: number): void {
  if (!param) return;
  if (typeof param.setValueAtTime === 'function') {
    param.setValueAtTime(value, atTime);
  } else {
    param.value = value;
  }
}

function cancelParamSafe(param: AudioParam | undefined, atTime: number): void {
  if (!param) return;
  if (typeof param.cancelScheduledValues === 'function') {
    param.cancelScheduledValues(atTime);
  }
}

function rampLinearSafe(param: AudioParam | undefined, value: number, endTime: number): void {
  if (!param) return;
  if (typeof param.linearRampToValueAtTime === 'function') {
    param.linearRampToValueAtTime(value, endTime);
  } else {
    param.value = value;
  }
}

function rampExpSafe(param: AudioParam | undefined, value: number, endTime: number): void {
  if (!param) return;
  if (typeof param.exponentialRampToValueAtTime === 'function') {
    param.exponentialRampToValueAtTime(Math.max(0.0001, value), endTime);
  } else {
    param.value = value;
  }
}

export class TvAudioPlayer {
  private tickAudio: HTMLAudioElement | null = null;
  private tockAudio: HTMLAudioElement | null = null;
  private bellAudio: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private tickBuffer: AudioBuffer | null = null;
  private tockBuffer: AudioBuffer | null = null;
  private bellBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private masterLimiter: DynamicsCompressorNode | null = null;
  private masterBusCtx: AudioContext | null = null;
  private activeTickSource: AudioBufferSourceNode | null = null;
  private activeTickGain: GainNode | null = null;
  private activeBellSource: AudioBufferSourceNode | null = null;
  private activeBellGain: GainNode | null = null;
  private activeSynthBellNodes: TrackedOscVoice[] = [];
  private bellPlaybackToken: number = 0;
  private bellStopTimers: Set<ReturnType<typeof setTimeout>> = new Set();
  private keepAliveOsc: OscillatorNode | null = null;
  private keepAliveMediaDest: MediaStreamAudioDestinationNode | null = null;
  private keepAliveVideo: HTMLVideoElement | null = null;
  private keepAliveCanvas: HTMLCanvasElement | null = null;
  private keepAliveCanvasTimer: ReturnType<typeof setInterval> | null = null;
  private keepAliveFrameTick: number = 0;
  private isMuted: boolean = false;
  private isUnlocked: boolean = false;
  private splashPlaybackActive: boolean = false;
  private tickVolume: number = TICK_VOLUME;
  private autoUnlockHandler: (() => void) | null = null;
  private lastResumeAttemptAt: number = 0;
  private lastNativeKeepAwakeAt: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      try {
        if (BELL_SOUND_PATH) {
          this.bellAudio = new Audio(BELL_SOUND_PATH);
          this.bellAudio.preload = 'auto';
          this.bellAudio.volume = SAFE_HTML_BELL_VOLUME;
        }
      } catch {
        // Fallback or server-side
      }
      void this.initWebAudio();

      const autoUnlock = () => {
        this.unlock();
      };
      this.autoUnlockHandler = autoUnlock;
      window.addEventListener('pointerdown', autoUnlock, { passive: true });
      window.addEventListener('keydown', autoUnlock, { passive: true });
      window.addEventListener('touchstart', autoUnlock, { passive: true });
      window.addEventListener('click', autoUnlock, { passive: true });
    }
  }

  private detachAutoUnlockListeners(): void {
    if (!this.autoUnlockHandler || typeof window === 'undefined') return;
    const handler = this.autoUnlockHandler;
    this.autoUnlockHandler = null;
    window.removeEventListener('pointerdown', handler);
    window.removeEventListener('keydown', handler);
    window.removeEventListener('touchstart', handler);
    window.removeEventListener('click', handler);
  }

  private tryResumeContextThrottled(ctx: AudioContext): void {
    if (ctx.state !== 'suspended' && (ctx.state as string) !== 'interrupted') return;
    const now = Date.now();
    if (now - this.lastResumeAttemptAt < 3000) return;
    this.lastResumeAttemptAt = now;
    ctx.resume().catch(() => {});
  }

  private loadArrayBuffer(url: string): Promise<ArrayBuffer | null> {
    return new Promise((resolve) => {
      // On file:// protocol in Android WebView, XMLHttpRequest works reliably where fetch() throws TypeError
      const useXhr = () => {
        try {
          const xhr = new XMLHttpRequest();
          xhr.open('GET', url, true);
          xhr.responseType = 'arraybuffer';
          xhr.onload = () => {
            if ((xhr.status === 200 || xhr.status === 0) && xhr.response) {
              resolve(xhr.response as ArrayBuffer);
            } else {
              resolve(null);
            }
          };
          xhr.onerror = () => resolve(null);
          xhr.send();
        } catch {
          resolve(null);
        }
      };

      if (typeof window !== 'undefined' && window.location.protocol === 'file:') {
        useXhr();
        return;
      }

      fetch(url)
        .then((res) => (res.ok ? res.arrayBuffer() : null))
        .then((buf) => {
          if (buf) resolve(buf);
          else useXhr();
        })
        .catch(() => useXhr());
    });
  }

  private ensureAudioContext(): AudioContext | null {
    if (this.audioCtx && (this.audioCtx.state as string) !== 'closed') return this.audioCtx;
    if (typeof window === 'undefined') return null;
    const AudioCtxClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtxClass) return null;
    try {
      this.audioCtx = new AudioCtxClass();
      this.masterGain = null;
      this.masterLimiter = null;
      this.masterBusCtx = null;
      this.activeTickSource = null;
      this.activeTickGain = null;
      this.activeBellSource = null;
      this.activeBellGain = null;
      this.activeSynthBellNodes = [];
      this.keepAliveOsc = null;
      this.keepAliveMediaDest = null;
    } catch {
      this.audioCtx = null;
    }
    return this.audioCtx;
  }

  /**
   * Single shared anti-clipping master bus (GainNode headroom -> soft-knee DynamicsCompressorNode -> destination).
   * Prevents transient clipping, speaker tearing, and gain-stacking distortion across ticks, bells, and TV HDMI/speakers.
   */
  private getOutputNode(ctx: AudioContext): AudioNode {
    if (this.masterGain && this.masterBusCtx === ctx) {
      return this.masterGain;
    }
    try {
      if (typeof ctx.createGain === 'function') {
        const gain = ctx.createGain();
        setParamValueSafe(gain.gain, MASTER_BUS_GAIN, ctx.currentTime || 0);
        if (typeof ctx.createDynamicsCompressor === 'function') {
          const limiter = ctx.createDynamicsCompressor();
          const t = ctx.currentTime || 0;
          setParamValueSafe(limiter.threshold, -4, t);
          setParamValueSafe(limiter.knee, 12, t);
          setParamValueSafe(limiter.ratio, 12, t);
          setParamValueSafe(limiter.attack, 0.003, t);
          setParamValueSafe(limiter.release, 0.15, t);
          gain.connect(limiter);
          limiter.connect(ctx.destination);
          this.masterLimiter = limiter;
        } else {
          gain.connect(ctx.destination);
        }
        this.masterGain = gain;
        this.masterBusCtx = ctx;
        return gain;
      }
    } catch {
      // Fallback straight to destination if mock/restricted AudioContext lacks bus nodes
    }
    return ctx.destination;
  }

  private scheduleStopAndDisconnect(
    node: AudioBufferSourceNode | OscillatorNode,
    gain: GainNode,
    fadeSec: number,
    ctx: AudioContext | null
  ): void {
    const canFade =
      fadeSec > 0 &&
      ctx &&
      ctx.state === 'running' &&
      typeof gain.gain?.linearRampToValueAtTime === 'function';

    if (canFade && ctx) {
      try {
        const now = ctx.currentTime || 0;
        const currentVal =
          typeof gain.gain.value === 'number' && Number.isFinite(gain.gain.value)
            ? Math.max(0.0001, gain.gain.value)
            : 0.0001;
        cancelParamSafe(gain.gain, now);
        setParamValueSafe(gain.gain, currentVal, now);
        rampLinearSafe(gain.gain, 0.0001, now + fadeSec);
        if (typeof node.stop === 'function') {
          node.stop(now + fadeSec + 0.006);
        }
      } catch {
        try {
          node.stop();
        } catch {}
      }
      const timer = setTimeout(() => {
        this.bellStopTimers.delete(timer);
        try {
          node.disconnect();
        } catch {}
        try {
          gain.disconnect();
        } catch {}
      }, Math.ceil((fadeSec + 0.025) * 1000));
      this.bellStopTimers.add(timer);
      return;
    }

    try {
      node.stop();
    } catch {}
    try {
      node.disconnect();
    } catch {}
    try {
      gain.disconnect();
    } catch {}
  }

  private stopActiveTick(fadeSec: number = 0.006): void {
    const src = this.activeTickSource;
    const gain = this.activeTickGain;
    this.activeTickSource = null;
    this.activeTickGain = null;
    if (src && gain) {
      this.scheduleStopAndDisconnect(src, gain, fadeSec, this.audioCtx);
    }
  }

  /** Cleanly fades out and stops ANY playing bell voice (WebAudio buffer, synth oscillators, or HTMLAudioElement). */
  private stopActiveBell(fadeSec: number = VOICE_STOP_FADE_SEC): void {
    const ctx = this.audioCtx;
    if (this.activeBellSource && this.activeBellGain) {
      const src = this.activeBellSource;
      const gain = this.activeBellGain;
      this.activeBellSource = null;
      this.activeBellGain = null;
      this.scheduleStopAndDisconnect(src, gain, fadeSec, ctx);
    } else if (this.activeBellSource) {
      try {
        this.activeBellSource.stop();
      } catch {}
      try {
        this.activeBellSource.disconnect();
      } catch {}
      this.activeBellSource = null;
      this.activeBellGain = null;
    }

    if (this.activeSynthBellNodes.length > 0) {
      const voices = this.activeSynthBellNodes;
      this.activeSynthBellNodes = [];
      for (const voice of voices) {
        this.scheduleStopAndDisconnect(voice.osc, voice.gain, fadeSec, ctx);
      }
    }

    if (this.bellAudio) {
      try {
        this.bellAudio.pause();
        this.bellAudio.currentTime = 0;
      } catch {}
    }
  }

  private playHtmlBellFallback(token: number): void {
    if (this.isMuted || token !== this.bellPlaybackToken) return;
    this.stopActiveBell(0);
    if (this.bellAudio) {
      try {
        this.bellAudio.pause();
        this.bellAudio.currentTime = 0;
        this.bellAudio.volume = SAFE_HTML_BELL_VOLUME;
        const p = this.bellAudio.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {
            if (!this.isMuted && token === this.bellPlaybackToken) {
              this.playSynthBell(token);
            }
          });
        }
        return;
      } catch {
        // Fall through to synth bell
      }
    }
    this.playSynthBell(token);
  }

  private async initWebAudio(): Promise<void> {
    try {
      const ctx = this.ensureAudioContext();
      if (!ctx) return;

      const [tickBuf, tockBuf, bellWavBuf] = BELL_SOUND_PATH
        ? await Promise.all([
            this.loadArrayBuffer(BELL_SOUND_PATH),
            this.loadArrayBuffer(BELL_SOUND_PATH),
            this.loadArrayBuffer(BELL_SOUND_PATH),
          ])
        : [null, null, null];

      const bellBuf =
        bellWavBuf || (BELL_FALLBACK_MP3_PATH ? await this.loadArrayBuffer(BELL_FALLBACK_MP3_PATH) : null);

      if (tickBuf) {
        try {
          this.tickBuffer = await ctx.decodeAudioData(tickBuf.slice(0));
        } catch {}
      }
      if (tockBuf) {
        try {
          this.tockBuffer = await ctx.decodeAudioData(tockBuf.slice(0));
        } catch {}
      }
      if (bellBuf) {
        try {
          this.bellBuffer = await ctx.decodeAudioData(bellBuf.slice(0));
        } catch {}
      }
    } catch {
      // Fallback to HTMLAudioElement & WebAudio synth
    }
  }

  private startKeepAliveOscillator(ctx: AudioContext): void {
    if (ctx.state !== 'running' || this.keepAliveOsc) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1, ctx.currentTime);
    gain.gain.setValueAtTime(0.00001, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    try {
      if (typeof ctx.createMediaStreamDestination === 'function') {
        const mediaDest = ctx.createMediaStreamDestination();
        gain.connect(mediaDest);
        this.keepAliveMediaDest = mediaDest;
        if (this.keepAliveVideo?.srcObject && typeof MediaStream !== 'undefined') {
          const existingStream = this.keepAliveVideo.srcObject as MediaStream;
          const liveAudioTracks = existingStream.getAudioTracks
            ? existingStream.getAudioTracks().filter((t: any) => t && t.readyState !== 'ended')
            : [];
          if (liveAudioTracks.length === 0) {
            const audioTrack = mediaDest.stream.getAudioTracks()[0];
            if (audioTrack && typeof existingStream.addTrack === 'function') {
              existingStream.addTrack(audioTrack);
            }
          }
        }
      }
    } catch {
      // Optional MediaStreamAudioDestinationNode fallback
    }
    osc.start();
    osc.onended = () => {
      if (this.keepAliveOsc === osc) {
        this.keepAliveOsc = null;
      }
    };
    this.keepAliveOsc = osc;
  }

  private drawKeepAliveCanvasFrame(): void {
    if (!this.keepAliveCanvas) return;
    const ctx2d = this.keepAliveCanvas.getContext?.('2d');
    if (ctx2d) {
      this.keepAliveFrameTick = (this.keepAliveFrameTick + 1) & 1;
      ctx2d.fillStyle = this.keepAliveFrameTick ? '#030A07' : '#040C08';
      ctx2d.fillRect(0, 0, this.keepAliveCanvas.width, this.keepAliveCanvas.height);
    }
  }

  private hasLiveVideoStream(stream: any): boolean {
    if (!stream) return false;
    if (stream.active === false) return false;
    if (typeof stream.getVideoTracks === 'function') {
      const tracks = stream.getVideoTracks();
      if (Array.isArray(tracks) && tracks.length > 0) {
        return tracks.some((t: any) => t && t.readyState !== 'ended');
      }
      return false;
    }
    return true;
  }

  private attachFreshKeepAliveStream(video: HTMLVideoElement): void {
    if (!this.keepAliveCanvas) return;
    const captureStreamFn = (this.keepAliveCanvas as any).captureStream;
    if (typeof captureStreamFn !== 'function') return;
    const prevStream = video.srcObject as MediaStream | null;
    if (prevStream && typeof prevStream.getTracks === 'function') {
      try {
        for (const track of prevStream.getTracks()) {
          if (track && typeof track.stop === 'function') {
            track.stop();
          }
        }
      } catch {
        // Ignore track stop errors
      }
    }
    const canvasStream = captureStreamFn.call(this.keepAliveCanvas, 15);
    if (!canvasStream) return;
    if (this.keepAliveMediaDest && typeof canvasStream.addTrack === 'function') {
      const audioTrack = this.keepAliveMediaDest.stream
        .getAudioTracks()
        .find((t: any) => t && t.readyState !== 'ended');
      if (audioTrack) canvasStream.addTrack(audioTrack);
    }
    video.srcObject = canvasStream;
  }

  public setSplashPlaybackActive(active: boolean): void {
    this.splashPlaybackActive = active;
    if (active) {
      if (this.keepAliveCanvasTimer) {
        clearInterval(this.keepAliveCanvasTimer);
        this.keepAliveCanvasTimer = null;
      }
      if (this.keepAliveVideo && !this.keepAliveVideo.paused) {
        try {
          this.keepAliveVideo.pause();
        } catch {
          // Ignore pause errors during splash priority handoff
        }
      }
    } else {
      this.keepAliveScreenAndAudio();
    }
  }

  private startKeepAliveVideo(): void {
    if (this.splashPlaybackActive) {
      return;
    }
    if (shouldSkipWebKeepAwakeVideo()) {
      const now = Date.now();
      if (now - this.lastNativeKeepAwakeAt >= 25_000) {
        this.lastNativeKeepAwakeAt = now;
        try {
          (window as unknown as { AndroidStorage?: { keepScreenAwake?: () => void } }).AndroidStorage?.keepScreenAwake?.();
        } catch {
          // Ignore native bridge call errors
        }
      }
      if (this.keepAliveCanvasTimer) {
        clearInterval(this.keepAliveCanvasTimer);
        this.keepAliveCanvasTimer = null;
      }
      if (this.keepAliveVideo && !this.keepAliveVideo.paused) {
        try {
          this.keepAliveVideo.pause();
        } catch {
          // Ignore pause errors
        }
      }
      return;
    }
    if (
      typeof document === 'undefined' ||
      typeof document.createElement !== 'function' ||
      !document.body ||
      typeof document.body.appendChild !== 'function'
    ) {
      return;
    }
    try {
      if (!this.keepAliveCanvas) {
        const canvas = document.createElement('canvas');
        canvas.width = 16;
        canvas.height = 16;
        this.keepAliveCanvas = canvas;
      }
      this.drawKeepAliveCanvasFrame();

      if (!this.keepAliveCanvasTimer && typeof setInterval === 'function') {
        this.keepAliveCanvasTimer = setInterval(() => {
          this.drawKeepAliveCanvasFrame();
        }, 1000);
      }

      if (!this.keepAliveVideo) {
        const video = document.createElement('video');
        // Unmuted + >=200x140 viewport-visible (opacity 0.002, z-index 1) so Chromium's
        // MediaVideoVisibilityTracker & MediaWebContentsObserver hold WakeLockType::kPreventDisplaySleep 24/7.
        // Android TV WebView has setMediaPlaybackRequiresUserGesture(false); desktop browsers fall back to muted play().
        video.muted = false;
        video.defaultMuted = false;
        video.volume = 0.01;
        video.loop = true;
        video.controls = false;
        video.playsInline = true;
        video.tabIndex = -1;
        video.poster =
          'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';
        video.setAttribute('playsinline', '');
        video.setAttribute('webkit-playsinline', '');
        video.setAttribute('disablePictureInPicture', '');
        video.setAttribute('disableRemotePlayback', '');
        video.setAttribute('aria-hidden', 'true');
        video.setAttribute('data-masjid-keep-awake-video', 'true');
        video.style.cssText =
          'position:fixed;left:0;top:0;width:320px;height:240px;opacity:0.002;pointer-events:none;z-index:1;';
        this.attachFreshKeepAliveStream(video);
        const autoResumeVideo = () => {
          if (this.keepAliveVideo !== video || this.splashPlaybackActive) return;
          if (!this.hasLiveVideoStream(video.srcObject)) {
            this.attachFreshKeepAliveStream(video);
          }
          if (video.paused || video.ended) {
            const p = video.play?.();
            if (p && typeof p.catch === 'function') {
              p.catch(() => {
                if (this.keepAliveVideo === video) {
                  video.muted = true;
                  video.defaultMuted = true;
                  const r = video.play?.();
                  if (r && typeof r.catch === 'function') r.catch(() => {});
                }
              });
            }
          }
        };
        if (typeof video.addEventListener === 'function') {
          video.addEventListener('pause', autoResumeVideo);
          video.addEventListener('ended', autoResumeVideo);
          video.addEventListener('stalled', autoResumeVideo);
          video.addEventListener('suspend', autoResumeVideo);
        }
        document.body.appendChild(video);
        this.keepAliveVideo = video;
      } else {
        if (this.keepAliveVideo.isConnected === false) {
          document.body.appendChild(this.keepAliveVideo);
        }
        if (!this.hasLiveVideoStream(this.keepAliveVideo.srcObject)) {
          this.attachFreshKeepAliveStream(this.keepAliveVideo);
        }
      }

      // If user gesture has genuinely unlocked AudioContext (state === 'running') after an initial muted
      // autoplay fallback, upgrade back to unmuted so Chromium's audible-video display wake lock stays active.
      if (this.isUnlocked && this.keepAliveVideo.muted && this.audioCtx?.state === 'running') {
        try {
          if (this.keepAliveMediaDest && this.keepAliveVideo.srcObject) {
            const stream = this.keepAliveVideo.srcObject as MediaStream;
            const liveAudio = stream.getAudioTracks
              ? stream.getAudioTracks().filter((t: any) => t && t.readyState !== 'ended')
              : [];
            if (liveAudio.length === 0) {
              const audioTrack = this.keepAliveMediaDest.stream
                .getAudioTracks()
                .find((t: any) => t && t.readyState !== 'ended');
              if (audioTrack && typeof stream.addTrack === 'function') {
                stream.addTrack(audioTrack);
              }
            }
          }
          this.keepAliveVideo.muted = false;
          this.keepAliveVideo.defaultMuted = false;
          this.keepAliveVideo.volume = 0.01;
        } catch {
          // Keep current playback state intact
        }
      }

      if (this.keepAliveVideo.paused || this.keepAliveVideo.ended) {
        const playPromise = this.keepAliveVideo.play?.();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            if (this.keepAliveVideo) {
              this.keepAliveVideo.muted = true;
              this.keepAliveVideo.defaultMuted = true;
              const mutedRetry = this.keepAliveVideo.play?.();
              if (mutedRetry && typeof mutedRetry.catch === 'function') {
                mutedRetry.catch(() => {});
              }
            }
          });
        }
      }
    } catch {
      // Ignore DOM/Canvas errors in headless or restricted environments
    }
  }

  private updateBrowserMediaSession(): void {
    try {
      if (typeof navigator === 'undefined') return;
      const ms = (navigator as any).mediaSession;
      if (!ms) return;
      if (!ms.metadata && typeof window !== 'undefined' && typeof (window as any).MediaMetadata === 'function') {
        ms.metadata = new (window as any).MediaMetadata({
          title: 'Masjid TV 24/7 Display',
          artist: 'Jama Masjid Timetable',
          album: 'Keep-Awake Guard',
        });
      }
      ms.playbackState = 'playing';
      if (typeof ms.setActionHandler === 'function') {
        try {
          ms.setActionHandler('play', () => this.keepAliveScreenAndAudio());
        } catch {
          // Unsupported action handler
        }
      }
    } catch {
      // Optional MediaSession API in browsers
    }
  }

  public getKeepAliveStatus(): {
    videoConnected: boolean;
    videoPlaying: boolean;
    videoMuted: boolean;
    videoStreamLive: boolean;
    audioState: string;
    oscillatorActive: boolean;
    mediaSessionPlaying: boolean;
  } {
    const ms = typeof navigator !== 'undefined' ? (navigator as any).mediaSession : null;
    return {
      videoConnected: Boolean(this.keepAliveVideo && this.keepAliveVideo.isConnected !== false),
      videoPlaying: Boolean(this.keepAliveVideo && !this.keepAliveVideo.paused && !this.keepAliveVideo.ended),
      videoMuted: Boolean(this.keepAliveVideo?.muted),
      videoStreamLive: Boolean(this.keepAliveVideo && this.hasLiveVideoStream(this.keepAliveVideo.srcObject)),
      audioState: this.audioCtx?.state || 'none',
      oscillatorActive: Boolean(this.keepAliveOsc),
      mediaSessionPlaying: ms?.playbackState === 'playing',
    };
  }

  /**
   * Starts a persistent, inaudible (-100 dB, 1 Hz) WebAudio keep-alive source AND
   * a 320x240px (opacity 0.002) looping HTML5 canvas+audio video stream plus
   * browser MediaSession STATE_PLAYING so Chromium's MediaWebContentsObserver holds
   * both WakeLockType::kPreventAppSuspension and WakeLockType::kPreventDisplaySleep 24/7.
   */
  public keepAliveScreenAndAudio(): void {
    try {
      this.startKeepAliveVideo();
      this.updateBrowserMediaSession();
      const ctx = this.ensureAudioContext();
      if (!ctx) return;
      const stateStr = ctx.state as string;
      if (stateStr === 'suspended' || stateStr === 'interrupted') {
        ctx
          .resume()
          .then(() => {
            this.startKeepAliveOscillator(ctx);
            this.startKeepAliveVideo();
            this.updateBrowserMediaSession();
          })
          .catch(() => {});
      }
      this.startKeepAliveOscillator(ctx);
    } catch {
      // Ignore WebAudio errors on restricted platforms
    }
  }

  public unlock(): void {
    this.isUnlocked = true;
    const ctx = this.ensureAudioContext();
    if (ctx) {
      if (ctx.state === 'running') {
        this.detachAutoUnlockListeners();
      } else if (ctx.state === 'suspended') {
        ctx
          .resume()
          .then(() => {
            if (this.audioCtx?.state === 'running') {
              this.detachAutoUnlockListeners();
            }
          })
          .catch(() => {});
      }
    }
    this.keepAliveScreenAndAudio();
    if (!this.tickBuffer && !this.bellBuffer) {
      void this.initWebAudio();
    }
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (muted) {
      this.bellPlaybackToken++;
      this.stopActiveBell(VOICE_STOP_FADE_SEC);
      this.stopActiveTick(0.006);
    }
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public setTickVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, Number.isFinite(vol) ? vol : TICK_VOLUME));
    this.tickVolume = Number(clamped.toFixed(4));
    if (this.tickAudio) {
      try {
        this.tickAudio.volume = this.tickVolume;
      } catch {}
    }
    if (this.tockAudio) {
      try {
        this.tockAudio.volume = this.tickVolume;
      } catch {}
    }
  }

  public setTickVolumePercent(pct: number): void {
    const clampedPct = Math.max(0, Math.min(100, Number.isFinite(pct) ? Math.round(pct) : 5));
    this.setTickVolume(clampedPct / 100);
  }

  public getTickVolumePercent(): number {
    return Math.round(this.tickVolume * 100);
  }

  public getTickVolume(): number {
    return this.tickVolume;
  }

  public getBellVolume(): number {
    return BELL_VOLUME;
  }

  /** Synthesized crisp mechanical clock tick fallback with smooth 3ms attack to avoid speaker clicks */
  private playSynthTick(alternate: boolean = false): void {
    if (this.tickVolume <= 0) return;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    // CRITICAL: Never schedule OscillatorNodes onto a suspended AudioContext (causes unbounded C++ node queue OOM)
    if (ctx.state !== 'running') {
      this.tryResumeContextThrottled(ctx);
      return;
    }
    try {
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(alternate ? 950 : 1150, now);
      osc.frequency.exponentialRampToValueAtTime(280, now + 0.035);
      const peakGain = Math.max(0.0005, Number((0.32 * this.tickVolume).toFixed(4)));
      setParamValueSafe(gain.gain, 0.0001, now);
      rampLinearSafe(gain.gain, peakGain, now + 0.003);
      rampExpSafe(gain.gain, 0.0004, now + 0.042);
      osc.connect(gain);
      gain.connect(this.getOutputNode(ctx));
      osc.onended = () => {
        try {
          osc.disconnect();
          gain.disconnect();
        } catch {}
      };
      osc.start(now);
      osc.stop(now + 0.048);
    } catch {}
  }

  /** Synthesized marimba 2x tone fallback with soft 8ms attacks, safe headroom, and tracked single-voice cleanup */
  private playSynthBell(token?: number): void {
    if (this.isMuted) return;
    const activeToken = token ?? ++this.bellPlaybackToken;
    const ctx = this.ensureAudioContext();
    if (!ctx) return;
    if (ctx.state !== 'running') {
      this.tryResumeContextThrottled(ctx);
      return;
    }
    this.stopActiveBell(VOICE_STOP_FADE_SEC);
    if (this.isMuted || activeToken !== this.bellPlaybackToken) return;
    try {
      const output = this.getOutputNode(ctx);
      const baseTime = ctx.currentTime + 0.005;
      const strike = (delaySec: number) => {
        const start = baseTime + delaySec;
        const freqs = [880, 1760, 2640];
        const weights = [0.22, 0.075, 0.035];
        freqs.forEach((f, idx) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const voice: TrackedOscVoice = { osc, gain };
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, start);
          const peak = Math.max(0.0005, weights[idx] * BELL_VOLUME);
          setParamValueSafe(gain.gain, 0.0001, start);
          rampLinearSafe(gain.gain, peak, start + 0.008);
          rampExpSafe(gain.gain, 0.0004, start + 0.62);
          osc.connect(gain);
          gain.connect(output);
          this.activeSynthBellNodes.push(voice);
          osc.onended = () => {
            try {
              osc.disconnect();
              gain.disconnect();
            } catch {}
            const i = this.activeSynthBellNodes.indexOf(voice);
            if (i !== -1) this.activeSynthBellNodes.splice(i, 1);
          };
          osc.start(start);
          osc.stop(start + 0.66);
        });
      };
      // Marimba 2x pattern (all voices tracked & cleanly stopped if a new bell or mute occurs)
      [0, 0.95, 1.9, 2.85, 3.8, 4.75, 5.7, 6.65].forEach((offset) => strike(offset));
    } catch {}
  }

  public playTick(alternate: boolean = false): void {
    if (this.isMuted || this.tickVolume <= 0) return;
    try {
      const ctx = this.ensureAudioContext();
      const chosenBuffer = alternate && this.tockBuffer ? this.tockBuffer : this.tickBuffer;
      if (ctx && chosenBuffer) {
        // CRITICAL: Never queue 1Hz AudioBufferSourceNodes onto a suspended AudioContext!
        // Queuing 3,600+ undispatched nodes/hour on a suspended WebView AudioContext causes Chromium OOM crash.
        if (ctx.state !== 'running') {
          this.tryResumeContextThrottled(ctx);
          return;
        }
        // Prevent rapid slider clicks from stacking overlapping tick transients
        this.stopActiveTick(0.005);

        const now = ctx.currentTime || 0;
        const duration = Math.max(0.02, Math.min(0.088, chosenBuffer.duration || 0.08));
        const source = ctx.createBufferSource();
        source.buffer = chosenBuffer;
        const gainNode = ctx.createGain();
        // Smooth 2.5ms fade-in + 10ms fade-out removes the abrupt 0.11ms step transient in tick/tock WAV
        gainNode.gain.value = this.tickVolume;
        setParamValueSafe(gainNode.gain, 0.0001, now);
        rampLinearSafe(gainNode.gain, this.tickVolume, now + 0.0025);
        if (duration > 0.025) {
          setParamValueSafe(gainNode.gain, this.tickVolume, now + duration - 0.012);
          rampLinearSafe(gainNode.gain, 0.0001, now + duration);
        }
        source.connect(gainNode);
        gainNode.connect(this.getOutputNode(ctx));
        this.activeTickSource = source;
        this.activeTickGain = gainNode;
        source.onended = () => {
          try {
            source.disconnect();
            gainNode.disconnect();
          } catch {}
          if (this.activeTickSource === source) {
            this.activeTickSource = null;
            this.activeTickGain = null;
          }
        };
        source.start(now, 0, duration);
        return;
      }

      const audio = alternate && this.tockAudio ? this.tockAudio : this.tickAudio;
      if (audio) {
        try {
          audio.pause();
          audio.currentTime = 0;
        } catch {}
        audio.volume = this.tickVolume;
        audio.play().catch(() => {
          this.playSynthTick(alternate);
        });
        return;
      }
      this.playSynthTick(alternate);
    } catch {
      this.playSynthTick(alternate);
    }
  }

  private lastBellTime: number = 0;

  public playBell(): void {
    if (this.isMuted) return;
    const nowMs = Date.now();
    if (nowMs - this.lastBellTime < 2500) return;
    this.lastBellTime = nowMs;

    const token = ++this.bellPlaybackToken;
    const requestedAt = nowMs;

    try {
      const ctx = this.ensureAudioContext();
      if (ctx && this.bellBuffer && (this.bellBuffer.duration || 0) > 0.05) {
        const startBellSource = () => {
          if (
            this.isMuted ||
            token !== this.bellPlaybackToken ||
            Date.now() - requestedAt > MAX_BELL_RESUME_DELAY_MS
          ) {
            return;
          }
          if (!ctx || !this.bellBuffer || ctx.state !== 'running') {
            this.playHtmlBellFallback(token);
            return;
          }
          // Smoothly stop ANY active WebAudio bell, synth bell oscillators, or HTMLAudioElement bell first
          this.stopActiveBell(VOICE_STOP_FADE_SEC);

          const now = ctx.currentTime || 0;
          const startAt = now + 0.002;
          const dur = this.bellBuffer.duration;
          const source = ctx.createBufferSource();
          source.buffer = this.bellBuffer;
          const gainNode = ctx.createGain();
          // Smooth 4ms attack + 20ms tail fade-out removes start/stop pops across all TV DACs
          gainNode.gain.value = BELL_VOLUME;
          setParamValueSafe(gainNode.gain, 0.0001, startAt);
          rampLinearSafe(gainNode.gain, BELL_VOLUME, startAt + 0.004);
          if (dur > 0.06) {
            setParamValueSafe(gainNode.gain, BELL_VOLUME, startAt + dur - 0.025);
            rampLinearSafe(gainNode.gain, 0.0001, startAt + dur - 0.002);
          }
          source.connect(gainNode);
          gainNode.connect(this.getOutputNode(ctx));
          source.onended = () => {
            try {
              source.disconnect();
              gainNode.disconnect();
            } catch {}
            if (this.activeBellSource === source) {
              this.activeBellSource = null;
              this.activeBellGain = null;
            }
          };
          this.activeBellSource = source;
          this.activeBellGain = gainNode;
          source.start(startAt);
        };

        const stateStr = ctx.state as string;
        if (stateStr === 'suspended' || stateStr === 'interrupted') {
          ctx
            .resume()
            .then(() => {
              if (
                this.isMuted ||
                token !== this.bellPlaybackToken ||
                Date.now() - requestedAt > MAX_BELL_RESUME_DELAY_MS
              ) {
                return;
              }
              if (ctx.state === 'running') {
                startBellSource();
              } else {
                this.playHtmlBellFallback(token);
              }
            })
            .catch(() => {
              if (
                this.isMuted ||
                token !== this.bellPlaybackToken ||
                Date.now() - requestedAt > MAX_BELL_RESUME_DELAY_MS
              ) {
                return;
              }
              this.playHtmlBellFallback(token);
            });
        } else if (stateStr === 'running') {
          startBellSource();
        } else {
          this.playHtmlBellFallback(token);
        }
        return;
      }
      this.playHtmlBellFallback(token);
    } catch {
      this.playSynthBell(token);
    }
  }

  public playDoubleBell(): void {
    this.playBell();
  }
}

export const tvAudio = new TvAudioPlayer();
