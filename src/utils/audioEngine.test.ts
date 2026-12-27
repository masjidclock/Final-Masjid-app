import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BELL_VOLUME,
  MASTER_BUS_GAIN,
  MAX_BELL_RESUME_DELAY_MS,
  SAFE_HTML_BELL_VOLUME,
  TvAudioPlayer,
  VOICE_STOP_FADE_SEC,
} from './audioEngine';

interface RampEvent {
  type: 'set' | 'linear' | 'exp' | 'cancel';
  value?: number;
  time: number;
}

function createFakeParam(initial = 0) {
  const events: RampEvent[] = [];
  return {
    value: initial,
    events,
    setValueAtTime(value: number, time: number) {
      events.push({ type: 'set', value, time });
    },
    linearRampToValueAtTime(value: number, time: number) {
      events.push({ type: 'linear', value, time });
    },
    exponentialRampToValueAtTime(value: number, time: number) {
      events.push({ type: 'exp', value, time });
    },
    cancelScheduledValues(time: number) {
      events.push({ type: 'cancel', time });
    },
  };
}

function createMockAudioContext(state: AudioContextState = 'running') {
  const gains: any[] = [];
  const compressors: any[] = [];
  const sources: any[] = [];
  const oscs: any[] = [];
  const destination = { id: 'destination' };

  const ctx: any = {
    state,
    currentTime: 10,
    destination,
    resumeImpl: null as (() => Promise<void>) | null,
    resume() {
      if (ctx.resumeImpl) return ctx.resumeImpl();
      ctx.state = 'running';
      return Promise.resolve();
    },
    createGain() {
      const node = {
        gain: createFakeParam(1),
        connectedTo: [] as any[],
        disconnected: false,
        connect(target: any) {
          node.connectedTo.push(target);
          return target;
        },
        disconnect() {
          node.disconnected = true;
        },
      };
      gains.push(node);
      return node;
    },
    createDynamicsCompressor() {
      const node = {
        threshold: createFakeParam(0),
        knee: createFakeParam(0),
        ratio: createFakeParam(1),
        attack: createFakeParam(0),
        release: createFakeParam(0),
        connectedTo: [] as any[],
        disconnected: false,
        connect(target: any) {
          node.connectedTo.push(target);
          return target;
        },
        disconnect() {
          node.disconnected = true;
        },
      };
      compressors.push(node);
      return node;
    },
    createBufferSource() {
      const node = {
        buffer: null as any,
        connectedTo: [] as any[],
        disconnected: false,
        startedAt: null as number | null,
        stoppedAt: null as number | null,
        stopCalls: 0,
        onended: null as (() => void) | null,
        connect(target: any) {
          node.connectedTo.push(target);
          return target;
        },
        disconnect() {
          node.disconnected = true;
        },
        start(when = 0) {
          node.startedAt = when;
        },
        stop(when?: number) {
          node.stopCalls++;
          node.stoppedAt = when ?? ctx.currentTime;
        },
      };
      sources.push(node);
      return node;
    },
    createOscillator() {
      const node = {
        type: 'sine',
        frequency: createFakeParam(440),
        connectedTo: [] as any[],
        disconnected: false,
        startedAt: null as number | null,
        stoppedAt: null as number | null,
        stopCalls: 0,
        onended: null as (() => void) | null,
        connect(target: any) {
          node.connectedTo.push(target);
          return target;
        },
        disconnect() {
          node.disconnected = true;
        },
        start(when = 0) {
          node.startedAt = when;
        },
        stop(when?: number) {
          node.stopCalls++;
          node.stoppedAt = when ?? ctx.currentTime;
        },
      };
      oscs.push(node);
      return node;
    },
  };

  return { ctx, gains, compressors, sources, oscs, destination };
}

function createFakeHtmlAudio() {
  let playCalls = 0;
  let pauseCalls = 0;
  return {
    volume: 1,
    currentTime: 3.2,
    get playCalls() {
      return playCalls;
    },
    get pauseCalls() {
      return pauseCalls;
    },
    play() {
      playCalls++;
      return Promise.resolve();
    },
    pause() {
      pauseCalls++;
    },
  };
}

test('routes tick, synth tick, bell, and synth bell through a single shared masterGain + DynamicsCompressor limiter bus', () => {
  const { ctx, gains, compressors, sources, oscs, destination } = createMockAudioContext('running');
  const player = new TvAudioPlayer() as any;
  player.audioCtx = ctx;
  player.tickBuffer = { duration: 0.08 };
  player.bellBuffer = { duration: 7.7 };

  player.playTick(false);
  player.playBell();
  player.playSynthTick(true);
  player.playSynthBell();

  assert.equal(compressors.length, 1, 'Exactly one shared DynamicsCompressor limiter should be created per context');
  const limiter = compressors[0];
  assert.deepEqual(limiter.connectedTo, [destination], 'Limiter must feed ctx.destination');
  assert.equal(limiter.threshold.events[0]?.value, -4, 'Limiter threshold should be -4 dB');
  assert.equal(limiter.ratio.events[0]?.value, 12, 'Limiter ratio should be 12:1');

  // Find the masterGain node that feeds the limiter
  const masterGains = gains.filter((g) => g.connectedTo.includes(limiter));
  assert.equal(masterGains.length, 1, 'Exactly one shared masterGain bus should feed the limiter');
  const masterGain = masterGains[0];
  assert.equal(masterGain.gain.events[0]?.value, MASTER_BUS_GAIN);

  // Every voice gain node must feed masterGain (never raw destination)
  for (const g of gains) {
    if (g === masterGain) continue;
    assert.deepEqual(g.connectedTo, [masterGain], 'Every voice gain must route through the shared masterGain bus');
  }
  assert.equal(sources.length, 2, 'Should create 1 tick source and 1 bell source');
  assert.ok(oscs.length >= 25, 'Should create 1 synth tick osc + 24 synth bell oscs');

  player.setMuted(true);
});

test('playBell enforces single exclusive voice: fades/stops prior buffer bell, all synth bell oscillators, and pauses HTMLAudioElement', () => {
  const { ctx, sources, oscs } = createMockAudioContext('running');
  const bellAudio = createFakeHtmlAudio();
  const player = new TvAudioPlayer() as any;
  player.audioCtx = ctx;
  player.bellBuffer = { duration: 7.7 };
  player.bellAudio = bellAudio;

  // Trigger first WebAudio bell
  player.playBell();
  assert.equal(sources.length, 1);
  assert.equal(sources[0].stopCalls, 0);

  // Advance past debounce window and trigger second bell -> first must fade out & stop + HTML audio paused
  player.lastBellTime = Date.now() - 3000;
  player.playBell();
  assert.equal(sources.length, 2);
  assert.equal(sources[0].stopCalls, 1, 'Prior WebAudio bell source must be stopped before starting a new one');
  assert.equal(bellAudio.pauseCalls, 2, 'HTMLAudioElement bell must be paused/reset on every WebAudio bell start');
  assert.equal(bellAudio.currentTime, 0, 'HTMLAudioElement bell must rewind to 0');

  // Start synth bell -> stops buffer bell, keeps safe summed harmonic peak (< 0.40) and tracks all 24 oscillators
  player.playSynthBell();
  assert.equal(sources[1].stopCalls, 1, 'Active buffer bell must stop when synth bell starts');
  assert.equal(oscs.length, 24, 'Marimba 2x synth bell creates 8 strikes * 3 harmonics = 24 oscillators');
  assert.equal(player.activeSynthBellNodes.length, 24, 'All synth bell oscillators must be tracked');

  const strikePeak = oscs
    .slice(0, 3)
    .reduce((sum, osc) => {
      const gainNode = osc.connectedTo[0];
      const peakEvent = gainNode.gain.events.find((e: RampEvent) => e.type === 'linear');
      return sum + (peakEvent?.value ?? 0);
    }, 0);
  assert.ok(strikePeak > 0 && strikePeak < 0.4, `Synth bell summed harmonic peak (${strikePeak}) must stay safely under 0.40`);

  // Now trigger a fresh WebAudio bell -> ALL 24 synth oscillators must be cleanly stopped with fade-out
  player.lastBellTime = Date.now() - 3000;
  player.playBell();
  for (const osc of oscs) {
    assert.equal(osc.stopCalls, 2, 'Every tracked synth bell oscillator must be stopped early (preempting its scheduled end)');
    assert.ok(
      osc.stoppedAt <= ctx.currentTime + VOICE_STOP_FADE_SEC + 0.01,
      `Synth oscillator stop (${osc.stoppedAt}) must preempt immediately after fade-out`
    );
    const gainNode = osc.connectedTo[0];
    const hasFadeOut = gainNode.gain.events.some(
      (e: RampEvent) => e.type === 'linear' && e.value === 0.0001 && e.time >= ctx.currentTime + VOICE_STOP_FADE_SEC - 0.001
    );
    assert.equal(hasFadeOut, true, 'Synth oscillator stop must apply a smooth fade-out ramp');
  }
  assert.equal(player.activeSynthBellNodes.length, 0);

  player.setMuted(true);
});

test('playTick applies smooth fade-in and fade-out ramps and stops any overlapping rapid tick', () => {
  const { ctx, sources } = createMockAudioContext('running');
  const player = new TvAudioPlayer() as any;
  player.audioCtx = ctx;
  player.tickBuffer = { duration: 0.08 };

  player.playTick(false);
  assert.equal(sources.length, 1);
  const firstGain = sources[0].connectedTo[0];
  const attackStart = firstGain.gain.events[0];
  const attackEnd = firstGain.gain.events[1];
  const fadeEnd = firstGain.gain.events[firstGain.gain.events.length - 1];

  assert.equal(attackStart.type, 'set');
  assert.equal(attackStart.value, 0.0001, 'Tick must start near zero to remove WAV step transient');
  assert.equal(attackEnd.type, 'linear', 'Tick must ramp smoothly to tick volume');
  assert.ok(attackEnd.time - attackStart.time >= 0.002, 'Tick attack ramp must be >= 2ms');
  assert.equal(fadeEnd.type, 'linear', 'Tick must include a smooth tail fade-out');
  assert.equal(fadeEnd.value, 0.0001);

  // Rapid second tick stops the first cleanly instead of stacking
  player.playTick(true);
  assert.equal(sources.length, 2);
  assert.equal(sources[0].stopCalls, 1, 'Overlapping tick must be stopped smoothly');

  player.setMuted(true);
});

test('discards stale async AudioContext.resume() bell triggers and cancels on mute or newer bell', async () => {
  const { ctx, sources } = createMockAudioContext('suspended');
  let resolveResume!: () => void;
  ctx.resumeImpl = () =>
    new Promise<void>((resolve) => {
      resolveResume = resolve;
    });

  const player = new TvAudioPlayer() as any;
  player.audioCtx = ctx;
  player.bellBuffer = { duration: 7.7 };

  // Case 1: Muted while resume is pending -> must NOT play bell when resume resolves
  player.playBell();
  player.setMuted(true);
  ctx.state = 'running';
  resolveResume();
  await Promise.resolve();
  await Promise.resolve();
  assert.equal(sources.length, 0, 'Muted pending resume must not fire a delayed bell');

  // Case 2: Stale resume exceeding MAX_BELL_RESUME_DELAY_MS -> must NOT play bell
  player.setMuted(false);
  ctx.state = 'suspended';
  player.lastBellTime = Date.now() - 3000;
  const origDateNow = Date.now;
  let fakeNow = origDateNow();
  Date.now = () => fakeNow;
  try {
    player.playBell();
    fakeNow += MAX_BELL_RESUME_DELAY_MS + 250;
    ctx.state = 'running';
    resolveResume();
    await Promise.resolve();
    await Promise.resolve();
    assert.equal(sources.length, 0, 'Stale resume exceeding max delay must not fire a late bell');
  } finally {
    Date.now = origDateNow;
  }
});

test('caps HTMLAudioElement bell fallback volume and cancels cleanly when muted', () => {
  const bellAudio = createFakeHtmlAudio();
  const player = new TvAudioPlayer() as any;
  player.audioCtx = null;
  player.bellBuffer = null;
  player.bellAudio = bellAudio;

  player.playBell();
  assert.equal(bellAudio.playCalls, 1);
  assert.equal(bellAudio.currentTime, 0);
  assert.equal(bellAudio.volume, SAFE_HTML_BELL_VOLUME);
  assert.ok(SAFE_HTML_BELL_VOLUME < BELL_VOLUME, 'Raw HTMLAudioElement fallback must stay below raw BELL_VOLUME headroom');

  const pausesBeforeMute = bellAudio.pauseCalls;
  player.setMuted(true);
  assert.equal(bellAudio.pauseCalls, pausesBeforeMute + 1, 'setMuted(true) must pause active HTMLAudioElement bell');
});
