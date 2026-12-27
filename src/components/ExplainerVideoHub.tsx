import React, { useEffect, useMemo, useRef, useState } from 'react';
import { SPLASH_POSTER_SVG_URI } from '../utils/inlineSvgAssets';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Download,
  FileText,
  Maximize2,
  RotateCcw,
  Check,
  Copy,
  Subtitles,
  Film,
  Instagram,
} from 'lucide-react';
import {
  EXPLAINER_VIDEO_META,
  INITIAL_EXPLAINER_SCENES,
  findActiveSceneAtTime,
  formatClockMMSS,
  type ExplainerScene,
} from '../utils/explainerScript';
import { InstagramPostKit } from './InstagramPostKit';

type MediaHubView = 'video' | 'instagram';

export const ExplainerVideoHub: React.FC = () => {
  const [hubView, setHubView] = useState<MediaHubView>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      if (params.get('view') === 'instagram' || params.get('tab') === 'instagram') {
        return 'instagram';
      }
    }
    return 'video';
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(EXPLAINER_VIDEO_META.durationSec);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [showOverlayCaptions, setShowOverlayCaptions] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [videoError, setVideoError] = useState<string | null>(null);

  const activeScene: ExplainerScene = useMemo(
    () => findActiveSceneAtTime(INITIAL_EXPLAINER_SCENES, currentTime),
    [currentTime]
  );

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const tracks = video.textTracks;
    for (let i = 0; i < tracks.length; i++) {
      tracks[i].mode = showOverlayCaptions ? 'showing' : 'hidden';
    }
  }, [showOverlayCaptions]);

  const handleTogglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      void video.play().catch(() => {
        // Browser autoplay policy fallback handled cleanly by native controls
      });
    } else {
      video.pause();
    }
  };

  const handleToggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setIsMuted(video.muted);
  };

  const handleSeekToScene = (scene: ExplainerScene) => {
    const video = videoRef.current;
    if (!video) return;
    const targetSec = scene.startSec === 0 ? 0 : Math.min(scene.endSec - 0.5, scene.startSec + 0.65);
    video.currentTime = targetSec;
    setCurrentTime(targetSec);
    void video.play().catch(() => {});
  };

  const handleCycleSpeed = () => {
    const video = videoRef.current;
    if (!video) return;
    const speeds = [1, 1.25, 1.5];
    const next = speeds[(speeds.indexOf(playbackRate) + 1) % speeds.length];
    video.playbackRate = next;
    setPlaybackRate(next);
  };

  const handleRestart = () => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = 0;
    setCurrentTime(0);
    void video.play().catch(() => {});
  };

  const handleFullscreen = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.requestFullscreen) {
      void video.requestFullscreen().catch(() => {});
    }
  };

  const handleCopyFullScript = async () => {
    const fullScript = INITIAL_EXPLAINER_SCENES.map(
      (scene) =>
        `${scene.number}. ${scene.titleHindi} (${formatClockMMSS(scene.startSec)} – ${formatClockMMSS(scene.endSec)})\n${scene.narrationParts.join(' ')}`
    ).join('\n\n');
    try {
      await navigator.clipboard.writeText(fullScript);
      setCopiedScript(true);
      setTimeout(() => setCopiedScript(false), 2400);
    } catch {
      setCopiedScript(false);
    }
  };

  const progressPct = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10">
      {/* Studio Mode Switcher: Explainer Video vs. Instagram Post Kit */}
      <nav aria-label="MasjidTV Media Studio" className="flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-900 border border-slate-800">
          <button
            type="button"
            data-testid="hub-view-video"
            onClick={() => setHubView('video')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              hubView === 'video'
                ? 'bg-emerald-900/90 text-white border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Film className="w-4 h-4 text-[#E8B949]" />
            <span>Hindi Explainer Video</span>
          </button>

          <button
            type="button"
            data-testid="hub-view-instagram"
            onClick={() => setHubView('instagram')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              hubView === 'instagram'
                ? 'bg-emerald-900/90 text-white border border-emerald-500/40'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            <Instagram className="w-4 h-4 text-[#E8B949]" />
            <span>Instagram Reel &amp; Post Kit</span>
          </button>
        </div>

        <span className="text-xs text-slate-400">
          MasjidTV Media Kit · 100% Free for the Ummah
        </span>
      </nav>

      {hubView === 'instagram' ? (
        <InstagramPostKit />
      ) : (
        <>
      {/* Editorial Header & Primary Download Actions */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-800/80 pb-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90 font-medium">
            <span>Official Hindi Explainer Video</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{formatClockMMSS(duration)}</span>
            <span aria-hidden="true">·</span>
            <span>{EXPLAINER_VIDEO_META.resolution}</span>
            <span aria-hidden="true">·</span>
            <span>100% Free for the Ummah</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            {EXPLAINER_VIDEO_META.title}
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            {EXPLAINER_VIDEO_META.subtitleHindi} — वास्तविक MasjidTV टीवी डिस्प्ले, रमज़ान फीचर्स, मोबाइल ऐप, Admin Dashboard और Presentation Mode का पूरा हिंदी वॉकथ्रू।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href="/api/explainer-video/download"
            download="MasjidTV-Hindi-Explainer.mp4"
            data-testid="download-explainer-mp4"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E8B949] hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 stroke-[2.25]" />
            <span>Download MP4 Video</span>
          </a>

          <a
            href="/api/explainer-subtitles/download"
            download="MasjidTV-Hindi-Explainer.srt"
            data-testid="download-explainer-srt"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <FileText className="w-4 h-4 text-emerald-400" />
            <span>Download Hindi Subtitles (.srt)</span>
          </a>
        </div>
      </section>

      {/* Primary Cinema Stage + Interactive Chapter Panel */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Dominant Visual Anchor: 16:9 HD Broadcast Video Player */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-xl overflow-hidden bg-[#020f0a] border border-slate-800 shadow-2xl">
            <div className="relative aspect-video bg-[#020f0a]">
              <video
                ref={videoRef}
                data-testid="explainer-video-player"
                poster={SPLASH_POSTER_SVG_URI}
                controls
                playsInline
                preload="auto"
                className="w-full h-full object-contain bg-[#020f0a]"
                onPlay={() => setIsPlaying(true)}
                onPause={() => setIsPlaying(false)}
                onEnded={() => setIsPlaying(false)}
                onError={() =>
                  setVideoError('Video failed to load. Click Retry below or use Download MP4 Video.')
                }
                onLoadedMetadata={(e) => {
                  const vid = e.currentTarget;
                  if (Number.isFinite(vid.duration) && vid.duration > 0) {
                    setDuration(vid.duration);
                  }
                  setVideoError(null);
                }}
                onCanPlay={() => setVideoError(null)}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              >
                <source src="/api/explainer-video?v=3" type="video/mp4" />
                <source src={EXPLAINER_VIDEO_META.videoUrl} type="video/mp4" />
                <track
                  kind="subtitles"
                  src={EXPLAINER_VIDEO_META.vttUrl}
                  srcLang="hi"
                  label="Hindi (हिन्दी)"
                />
              </video>

              {videoError && (
                <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-slate-950/90 p-6 text-center">
                  <p className="text-sm text-amber-300 max-w-md">{videoError}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setVideoError(null);
                      const vid = videoRef.current;
                      if (vid) {
                        vid.load();
                        void vid.play().catch(() => {});
                      }
                    }}
                    className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer"
                  >
                    Retry Playback
                  </button>
                </div>
              )}
            </div>

            {/* Clean Broadcast Control Strip */}
            <div className="px-4 py-3 bg-slate-950/90 border-t border-slate-800/80 space-y-2.5">
              {/* Chapter Progress Bar */}
              <div className="relative h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-emerald-500 to-[#E8B949] transition-[width] duration-150"
                  style={{ width: `${progressPct}%` }}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleTogglePlay}
                    aria-label={isPlaying ? 'Pause explainer video' : 'Play explainer video'}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                    <span>{isPlaying ? 'Pause' : 'Play'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleRestart}
                    aria-label="Restart explainer video"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleMute}
                    aria-label={isMuted ? 'Unmute narration' : 'Mute narration'}
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
                  </button>

                  <span className="text-xs text-slate-400 font-mono tabular-nums pl-1">
                    {formatClockMMSS(currentTime)} / {formatClockMMSS(duration)}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowOverlayCaptions((prev) => !prev)}
                    aria-pressed={showOverlayCaptions}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                      showOverlayCaptions
                        ? 'bg-amber-400/20 text-amber-200 border border-amber-400/40'
                        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
                    }`}
                    title="Burned-in Hindi subtitles are always visible inside the video; toggle optional native WebVTT caption track"
                  >
                    <Subtitles className="w-3.5 h-3.5" />
                    <span>VTT Track</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCycleSpeed}
                    aria-label={`Change playback speed, currently ${playbackRate}x`}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-mono tabular-nums text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {playbackRate}x
                  </button>

                  <button
                    type="button"
                    onClick={handleFullscreen}
                    aria-label="Enter fullscreen video"
                    className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                  >
                    <Maximize2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Active Scene Synchronized Narration & Highlights */}
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="text-xs text-amber-300 font-medium tabular-nums">
                  Scene {activeScene.number} · {activeScene.titleEnglish} · {formatClockMMSS(activeScene.startSec)} – {formatClockMMSS(activeScene.endSec)}
                </div>
                <h3 className="text-lg font-bold text-white">{activeScene.displayHeadline}</h3>
              </div>

              <button
                type="button"
                onClick={handleCopyFullScript}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                {copiedScript ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedScript ? 'Hindi Script Copied' : 'Copy Full Hindi Script'}</span>
              </button>
            </div>

            <p className="text-sm sm:text-base text-slate-200 leading-relaxed">
              {activeScene.narrationParts.join(' ')}
            </p>

            <div className="pt-3 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs sm:text-sm text-slate-300">
              {activeScene.highlights.map((item) => (
                <div key={item} className="flex items-start gap-2">
                  <span className="mt-1.5 w-1.5 h-1.5 rotate-45 bg-[#E8B949] shrink-0" aria-hidden="true" />
                  <span>{item}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: 9-Scene Editorial Chapter Navigator */}
        <aside className="lg:col-span-4 rounded-xl bg-slate-900/60 border border-slate-800 p-4 space-y-3">
          <div className="px-2 pb-2 border-b border-slate-800/80 flex items-center justify-between">
            <h3 className="text-sm font-bold text-white">Video Chapters (9 Scenes)</h3>
            <span className="text-xs text-slate-400 tabular-nums">{formatClockMMSS(duration)}</span>
          </div>

          <div className="space-y-1">
            {INITIAL_EXPLAINER_SCENES.map((scene) => {
              const isActive = scene.id === activeScene.id;
              return (
                <button
                  key={scene.id}
                  type="button"
                  data-testid={`chapter-btn-${scene.number}`}
                  onClick={() => handleSeekToScene(scene)}
                  className={`w-full text-left px-3 py-2.5 rounded-lg transition-colors cursor-pointer flex items-start justify-between gap-3 ${
                    isActive
                      ? 'bg-emerald-950/90 border border-emerald-500/40 text-white'
                      : 'border border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
                  }`}
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="text-xs font-semibold truncate">
                      <span className={isActive ? 'text-[#E8B949] mr-1.5' : 'text-slate-500 mr-1.5'}>
                        {scene.number}.
                      </span>
                      <span>{scene.titleHindi}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">{scene.titleEnglish}</div>
                  </div>
                  <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0 pt-0.5">
                    {formatClockMMSS(scene.startSec)}
                  </span>
                </button>
              );
            })}
          </div>
        </aside>
      </section>
        </>
      )}
    </div>
  );
};
