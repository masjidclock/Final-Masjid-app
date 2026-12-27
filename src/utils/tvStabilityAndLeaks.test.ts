import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { verifyPatchedTvDexKeepAwake, parseAndVerifyDex } from './apkDexPatcher';
import { TvAudioPlayer } from './audioEngine';

function extractZipEntry(zipBuf: Buffer, targetName: string): Buffer | null {
  const eocd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (eocd < 0) return null;
  const total = zipBuf.readUInt16LE(eocd + 10);
  let pos = zipBuf.readUInt32LE(eocd + 16);
  for (let i = 0; i < total; i++) {
    const method = zipBuf.readUInt16LE(pos + 10);
    const compSize = zipBuf.readUInt32LE(pos + 20);
    const nameLen = zipBuf.readUInt16LE(pos + 28);
    const extraLen = zipBuf.readUInt16LE(pos + 30);
    const commentLen = zipBuf.readUInt16LE(pos + 32);
    const lfh = zipBuf.readUInt32LE(pos + 42);
    const name = zipBuf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    pos += 46 + nameLen + extraLen + commentLen;
    if (name === targetName) {
      const ln = zipBuf.readUInt16LE(lfh + 26);
      const le = zipBuf.readUInt16LE(lfh + 28);
      const raw = zipBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + compSize);
      return method === 8 ? zlib.inflateRawSync(raw) : raw;
    }
  }
  return null;
}

test('TvAudioPlayer prevents WebAudio OOM queue leak on suspended AudioContext and disconnects nodes onended', () => {
  const createdSources: Array<{
    buffer: unknown;
    disconnected: boolean;
    onended: (() => void) | null;
    connect: () => void;
    disconnect: () => void;
    start: () => void;
  }> = [];
  const createdGains: Array<{
    gain: { value: number; setValueAtTime: () => void; exponentialRampToValueAtTime: () => void };
    disconnected: boolean;
    connect: () => void;
    disconnect: () => void;
  }> = [];
  const createdOscs: Array<{
    type: string;
    frequency: { setValueAtTime: () => void; exponentialRampToValueAtTime: () => void };
    disconnected: boolean;
    onended: (() => void) | null;
    connect: () => void;
    disconnect: () => void;
    start: () => void;
    stop: () => void;
  }> = [];

  let resumeCalls = 0;
  const fakeCtx: any = {
    state: 'suspended',
    currentTime: 10,
    destination: {},
    resume: () => {
      resumeCalls += 1;
      return Promise.resolve();
    },
    createBufferSource: () => {
      const node = {
        buffer: null,
        disconnected: false,
        onended: null as (() => void) | null,
        connect: () => {},
        disconnect: () => {
          node.disconnected = true;
        },
        start: () => {},
      };
      createdSources.push(node);
      return node;
    },
    createGain: () => {
      const node = {
        gain: { value: 1, setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        disconnected: false,
        connect: () => {},
        disconnect: () => {
          node.disconnected = true;
        },
      };
      createdGains.push(node);
      return node;
    },
    createOscillator: () => {
      const node = {
        type: 'triangle',
        frequency: { setValueAtTime: () => {}, exponentialRampToValueAtTime: () => {} },
        disconnected: false,
        onended: null as (() => void) | null,
        connect: () => {},
        disconnect: () => {
          node.disconnected = true;
        },
        start: () => {},
        stop: () => {},
      };
      createdOscs.push(node);
      return node;
    },
  };

  const player = new TvAudioPlayer() as any;
  player.audioCtx = fakeCtx;
  player.tickBuffer = { duration: 0.1 };
  player.tockBuffer = { duration: 0.1 };

  // 1. Suspended AudioContext: calling playTick 50 times must queue ZERO WebAudio nodes
  // and throttle resume() attempts instead of spamming 50 resume() calls
  for (let i = 0; i < 50; i++) {
    player.playTick(i % 2 === 1);
  }
  assert.equal(createdSources.length, 0, 'Must never queue AudioBufferSourceNodes while AudioContext is suspended');
  assert.equal(createdGains.length, 0, 'Must never leak GainNodes while AudioContext is suspended');
  assert.equal(createdOscs.length, 0, 'Must never leak OscillatorNodes while AudioContext is suspended');
  assert.equal(resumeCalls, 1, 'Suspended AudioContext resume attempts must be throttled');

  // 2. Running AudioContext: playTick creates source + per-voice gain + 1 shared masterGain bus AND onended disconnects voice cleanly
  fakeCtx.state = 'running';
  player.playTick(false);
  assert.equal(createdSources.length, 1);
  assert.equal(createdGains.length, 2, 'Expected 1 per-voice GainNode plus 1 shared masterGain bus');
  assert.equal(typeof createdSources[0].onended, 'function', 'AudioBufferSourceNode must wire onended cleanup');
  createdSources[0].onended!();
  assert.equal(createdSources[0].disconnected, true, 'AudioBufferSourceNode must disconnect in onended');
  assert.equal(createdGains[0].disconnected, true, 'Per-voice GainNode must disconnect in onended');
  assert.equal(createdGains[1].disconnected, false, 'Shared masterGain bus must stay connected for reuse');

  // 3. Synth tick fallback reuses masterGain and disconnects oscillator + per-voice gain in onended
  player.tickBuffer = null;
  player.tickAudio = null;
  player.playTick(false);
  assert.equal(createdOscs.length, 1);
  assert.equal(createdGains.length, 3, 'Synth tick must reuse the shared masterGain bus');
  assert.equal(typeof createdOscs[0].onended, 'function', 'OscillatorNode must wire onended cleanup');
  createdOscs[0].onended!();
  assert.equal(createdOscs[0].disconnected, true, 'OscillatorNode must disconnect in onended');
  assert.equal(createdGains[2].disconnected, true, 'Synth per-voice GainNode must disconnect in onended');
});

test('TvAudioPlayer detaches window unlock listeners once unlocked and stops replaced MediaStreamTracks', () => {
  const addedListeners: Array<{ evt: string; fn: unknown }> = [];
  const removedListeners: Array<{ evt: string; fn: unknown }> = [];
  const origWindow = (globalThis as any).window;
  try {
    (globalThis as any).window = {
      location: { protocol: 'https:' },
      addEventListener: (evt: string, fn: unknown) => addedListeners.push({ evt, fn }),
      removeEventListener: (evt: string, fn: unknown) => removedListeners.push({ evt, fn }),
      AudioContext: class {
        state = 'running';
        currentTime = 0;
        destination = {};
        resume() {
          return Promise.resolve();
        }
        createOscillator() {
          return {
            frequency: { value: 1 },
            connect: () => {},
            start: () => {},
            onended: null,
          };
        }
        createGain() {
          return { gain: { value: 0 }, connect: () => {} };
        }
        createMediaStreamDestination() {
          return { stream: { getAudioTracks: () => [] } };
        }
      },
    };

    const player = new TvAudioPlayer() as any;
    assert.equal(addedListeners.length, 4, 'Constructor registers 4 auto-unlock listeners');
    player.unlock();
    assert.equal(removedListeners.length, 4, 'unlock() must remove all 4 window listeners once AudioContext is running');

    // Verify attachFreshKeepAliveStream stops tracks from replaced MediaStream
    let stoppedCount = 0;
    const oldStream = {
      getTracks: () => [
        { stop: () => { stoppedCount += 1; } },
        { stop: () => { stoppedCount += 1; } },
      ],
    };
    const fakeVideo: any = { srcObject: oldStream };
    player.keepAliveCanvas = {
      captureStream: () => ({ addTrack: () => {}, getTracks: () => [] }),
    };
    player.attachFreshKeepAliveStream(fakeVideo);
    assert.equal(stoppedCount, 2, 'attachFreshKeepAliveStream must stop previous MediaStreamTracks before replacing srcObject');
  } finally {
    if (origWindow === undefined) delete (globalThis as any).window;
    else (globalThis as any).window = origWindow;
  }
});

test('Native Android TV APK classes.dex fixes WakeLock Binder leak, Handler lifecycle leak, WebView destroy, and onRenderProcessGone crash recovery', () => {
  const tvApkFiles = [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
    'dist/MasjidTV-AndroidTV.apk',
    'dist/MasjidDisplay.apk',
    'dist/MasjidTV-Update-com.masjid.tv.apk',
  ];

  const getMethodCalls = (summary: ReturnType<typeof parseAndVerifyDex>, m: any): Set<string> => {
    const calls = new Set<string>();
    if (!m?.code) return calls;
    const insns: number[] = m.code.insns;
    for (let pc = 0; pc < insns.length; pc++) {
      const op = insns[pc] & 0xff;
      if (op >= 0x6e && op <= 0x72 && pc + 1 < insns.length) {
        calls.add(summary.methods[insns[pc + 1]].name);
      }
    }
    return calls;
  };

  for (const relPath of tvApkFiles) {
    const absPath = path.resolve(process.cwd(), relPath);
    assert.equal(fs.existsSync(absPath), true, `${relPath} must exist`);
    const apkBuf = fs.readFileSync(absPath);
    const dex = extractZipEntry(apkBuf, 'classes.dex');
    assert.ok(dex, `${relPath} must contain classes.dex`);

    const summary = verifyPatchedTvDexKeepAwake(dex!);
    const maClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;')!;
    const wvcClass = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$1;')!;

    // 1. Cached pulseWakeLock field eliminates per-tick WakeLock/Binder token allocations
    assert.equal(
      maClass.instanceFields.some((f) => f.field.name === 'pulseWakeLock'),
      true,
      `${relPath} MainActivity must cache pulseWakeLock field`
    );

    // 2. ensureKeepScreenAwake checks isHeld() before acquiring WakeLocks
    const ensureMethod = maClass.directMethods.find((m) => m.method.name === 'ensureKeepScreenAwake');
    const ensureCalls = getMethodCalls(summary, ensureMethod);
    assert.equal(ensureCalls.has('isHeld'), true, `${relPath} ensureKeepScreenAwake must check isHeld() before acquire()`);

    // 3. run() checks isFinishing() and isDestroyed() before rescheduling 10s Handler loop
    const runMethod = maClass.virtualMethods.find((m) => m.method.name === 'run');
    const runCalls = getMethodCalls(summary, runMethod);
    assert.equal(runCalls.has('isFinishing'), true, `${relPath} run() must guard against isFinishing()`);
    assert.equal(runCalls.has('isDestroyed'), true, `${relPath} run() must guard against isDestroyed()`);

    // 4. onDestroy() cleanly removes and destroys WebView
    const onDestroyMethod = maClass.virtualMethods.find((m) => m.method.name === 'onDestroy');
    const onDestroyCalls = getMethodCalls(summary, onDestroyMethod);
    assert.equal(onDestroyCalls.has('stopLoading'), true, `${relPath} onDestroy() must call webView.stopLoading()`);
    assert.equal(onDestroyCalls.has('destroy'), true, `${relPath} onDestroy() must call webView.destroy()`);

    // 5. onRenderProcessGone delegates to recoverRenderProcess (detach + destroy dead WebView + recreate) instead of illegal loadUrl on dead WebView
    const onRpg = wvcClass.virtualMethods.find((m) => m.method.name === 'onRenderProcessGone');
    const rpgCalls = getMethodCalls(summary, onRpg);
    assert.equal(rpgCalls.has('recoverRenderProcess'), true, `${relPath} onRenderProcessGone must invoke MainActivity.recoverRenderProcess`);
    assert.equal(rpgCalls.has('loadUrl'), false, `${relPath} onRenderProcessGone must NOT call loadUrl() on a dead WebView`);

    const recoverMethod = maClass.virtualMethods.find((m) => m.method.name === 'recoverRenderProcess');
    const recoverCalls = getMethodCalls(summary, recoverMethod);
    assert.equal(recoverCalls.has('destroy'), true, `${relPath} recoverRenderProcess must destroy dead WebView`);
    assert.equal(recoverCalls.has('recreate'), true, `${relPath} recoverRenderProcess must recreate Activity cleanly`);
  }
});

test('TV frontend & sync layer prevent SSE/Firestore reconnect storms, splash MediaCodec retention, canvas GPU leaks, and ErrorBoundary tight loops', () => {
  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  const cardOverlaySrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/WeatherCardInteractionOverlay.tsx'), 'utf8');
  const themePackSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'), 'utf8');
  const tvAnimEngineSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/tvAnimationEngine.ts'), 'utf8');

  // 1. Firestore / SSE storm protection
  assert.equal(firebaseSrc.includes('sseConsecutiveErrors'), true, 'firebase.ts must track SSE error backoff');
  assert.equal(firebaseSrc.includes('nextRelayPollAt'), true, 'firebase.ts must back off failing HTTP relay polls');
  assert.equal(
    firebaseSrc.includes('subscriptionHealthState.snapshotConnected &&\n      subscriptionHealthState.lastSnapshotAt > 0'),
    true,
    'firebase.ts must never tear down a live healthy Firestore onSnapshot listener when secondary HTTP relay fails'
  );

  // 2. Splash video hardware MediaCodec release + unmount
  assert.equal(tvSrc.includes("video.removeAttribute('src')"), true, 'TvSimulator must strip splash video src to free MediaCodec');
  assert.equal(tvSrc.includes('setSplashVideoMounted(false)'), true, 'TvSimulator must unmount splash <video> after fade-out');
  assert.equal(tvSrc.includes('clearTimeout(hbTimeoutId)'), true, 'TvSimulator must clear heartbeat timeout handles');
  assert.equal(tvSrc.includes('bokehSprite.width = 0'), true, 'DustCanvas must release offscreen sprite bitmaps on cleanup');

  // 3. Canvas GPU memory cleanup & background pause
  assert.equal(cardOverlaySrc.includes('ensureSnowCache'), true, 'WeatherCardInteractionOverlay must lazily allocate snow cache');
  assert.equal(cardOverlaySrc.includes('ensureWetCache'), true, 'WeatherCardInteractionOverlay must lazily allocate wet cache');
  assert.equal(themePackSrc.includes('ensureSnowSprites'), true, 'WeatherAtmosphereOverlay must lazily allocate snow sprites');
  assert.equal(
    themePackSrc.includes('document.hidden') || (themePackSrc.includes('createTvAnimationLoop(') && tvAnimEngineSrc.includes('document.hidden')),
    true,
    'MasjidThemePack canvases must pause drawing when document.hidden (directly or via createTvAnimationLoop)'
  );

  // 4. TvErrorBoundary exponential backoff
  assert.equal(appSrc.includes('consecutiveErrors'), true, 'TvErrorBoundary must apply exponential backoff on repeated crashes');
  assert.equal(appSrc.includes('stableResetTimer'), true, 'TvErrorBoundary must reset backoff after sustained stability');
});

test('API resilience: astronomical prayer timings fallback matches location/season/school, and TV Simulator retries on boot/online', async () => {
  const { computeAstronomicalPrayerTimings, toMin } = await import('./prayerLogic');

  // Verify December vs June seasonal shift for Lalpania (23.741521, 85.745422), Method 1 Karachi, Hanafi (1) vs Shafi (0)
  const decHanafi = computeAstronomicalPrayerTimings(23.741521, 85.745422, '1', '1', new Date('2026-12-10T06:00:00Z'));
  const decShafi = computeAstronomicalPrayerTimings(23.741521, 85.745422, '1', '0', new Date('2026-12-10T06:00:00Z'));
  const junHanafi = computeAstronomicalPrayerTimings(23.741521, 85.745422, '1', '1', new Date('2026-06-21T06:00:00Z'));

  assert.ok(toMin(decHanafi.Fajr) < toMin(decHanafi.Sunrise), 'Fajr must precede Sunrise');
  assert.ok(toMin(decHanafi.Sunrise) < toMin(decHanafi.Dhuhr), 'Sunrise must precede Dhuhr');
  assert.ok(toMin(decHanafi.Dhuhr) < toMin(decHanafi.Asr), 'Dhuhr must precede Asr');
  assert.ok(toMin(decHanafi.Asr) < toMin(decHanafi.Sunset), 'Asr must precede Sunset');
  assert.ok(toMin(decHanafi.Sunset) <= toMin(decHanafi.Maghrib), 'Sunset must precede or equal Maghrib');
  assert.ok(toMin(decHanafi.Maghrib) < toMin(decHanafi.Isha), 'Maghrib must precede Isha');

  // Hanafi Asr (shadow=2) is strictly later than Shafi Asr (shadow=1)
  assert.ok(toMin(decHanafi.Asr) > toMin(decShafi.Asr) + 20, 'Hanafi Asr must be later than Shafi Asr');

  // June sunrise in Lalpania is much earlier than December sunrise (~05:00 vs ~06:18)
  assert.ok(toMin(junHanafi.Sunrise) < toMin(decHanafi.Sunrise) - 60, 'June sunrise must be >60m earlier than December sunrise');
  assert.ok(toMin(junHanafi.Sunset) > toMin(decHanafi.Sunset) + 60, 'June sunset must be >60m later than December sunset');

  // Verify TvSimulator attaches online reconnect hooks for Sunrise/Sunset & AlAdhan and bounded boot retry for Weather
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.equal(tvSrc.includes('bootRetryAttempt < 3'), true, 'TvSimulator must include bounded fast weather retry on TV boot');
  assert.equal(tvSrc.includes('const handleOnline = () => { void loadSunTimes(); };'), true, 'TvSimulator must refresh Sunrise/Sunset on online reconnect');
  assert.equal(tvSrc.includes('const handleOnline = () => { void loadAlAdhan(); };'), true, 'TvSimulator must refresh AlAdhan timings on online reconnect');

  // Verify Prohibited Prayer Times tab gives TV remote focus IDs & rows to all duration preset chips
  const settingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'), 'utf8');
  assert.equal(settingsSrc.includes('const presetTvId = `prohib-preset-${key}-${preset}`;'), true, 'Prohibited duration preset chips must expose data-tv-id for TV remote navigation');
  assert.equal(settingsSrc.includes('data-tv-row={presetsRow}'), true, 'Prohibited duration preset chips must expose row-aware D-Pad navigation');
});

