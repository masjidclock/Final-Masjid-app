import React, { useState } from 'react';
import {
  ArrowLeft,
  Check,
  Eye,
  EyeOff,
  Pause,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { Theme5DynamicBackground } from './Theme5DynamicBackground';
import { BackgroundEffectsDemoLayer } from './BackgroundEffectsDemoLayer';
import {
  THEME5_DAY_PHASE_ORDER,
  THEME5_PHASE_SPECS,
  type Theme5DayPhase,
} from '../utils/theme5DynamicGlass';
import {
  DEMO_EFFECT_CATALOG,
  DEMO_EFFECT_GROUPS,
  DEMO_PRESETS,
  INITIAL_DEMO_STATE,
  applyDemoPreset,
  clearAllDemoEffects,
  toggleDemoEffect,
  soloDemoEffect,
  type DemoEffectId,
  type DemoEffectsState,
  type DemoIntensity,
  type DemoSpecialDayVariant,
  type DemoWeatherVariant,
} from '../utils/backgroundEffectsDemo';

interface BackgroundEffectsDemoProps {
  masjidName: string;
  onBackToLiveTv: () => void;
}

const SAMPLE_PRAYERS: readonly {
  name: string;
  azan: string;
  jamaat: string;
  isNext?: boolean;
}[] = [
  { name: 'फ़ज्र', azan: '05:10', jamaat: '05:40' },
  { name: 'ज़ुहर', azan: '01:00', jamaat: '01:15' },
  { name: 'अस्र', azan: '03:35', jamaat: '03:50' },
  { name: 'मग़रिब', azan: '05:07', jamaat: '05:09' },
  { name: 'इशा', azan: '07:00', jamaat: '07:15', isNext: true },
];

const PHASE_SAMPLE_TIMES: Record<Theme5DayPhase, { clock: string; ampm: string; next: string; remain: string }> = {
  fajr: { clock: '04:52', ampm: 'AM', next: 'फ़ज्र', remain: '00:18:24' },
  morning: { clock: '08:15', ampm: 'AM', next: 'ज़ुहर', remain: '04:45:00' },
  afternoon: { clock: '02:15', ampm: 'PM', next: 'अस्र', remain: '01:20:12' },
  asr: { clock: '03:45', ampm: 'PM', next: 'मग़रिब', remain: '01:22:08' },
  evening: { clock: '05:02', ampm: 'PM', next: 'मग़रिब', remain: '00:05:18' },
  night: { clock: '06:53', ampm: 'PM', next: 'इशा', remain: '00:06:55' },
};

export const BackgroundEffectsDemo: React.FC<BackgroundEffectsDemoProps> = ({
  masjidName,
  onBackToLiveTv,
}) => {
  const [state, setState] = useState<DemoEffectsState>(INITIAL_DEMO_STATE);
  const spec = THEME5_PHASE_SPECS[state.activePhase];
  const apple = spec.appleTheme;
  const sampleTime = PHASE_SAMPLE_TIMES[state.activePhase];

  const handleToggle = (id: DemoEffectId) => {
    setState((prev) => toggleDemoEffect(prev, id));
  };

  const handleSolo = (id: DemoEffectId) => {
    setState((prev) => soloDemoEffect(prev, id));
  };

  const handlePhaseChange = (phase: Theme5DayPhase) => {
    setState((prev) => ({ ...prev, activePhase: phase }));
  };

  const handleIntensityChange = (intensity: DemoIntensity) => {
    setState((prev) => ({ ...prev, intensity }));
  };

  const handleWeatherVariant = (weatherVariant: DemoWeatherVariant) => {
    setState((prev) => ({ ...prev, weatherVariant }));
  };

  const handleSpecialDayVariant = (specialDayVariant: DemoSpecialDayVariant) => {
    setState((prev) => ({ ...prev, specialDayVariant }));
  };

  const activeNames = DEMO_EFFECT_CATALOG.filter((item) =>
    state.activeEffects.includes(item.id)
  ).map((item) => item.title);

  return (
    <div className="space-y-5" data-testid="background-effects-demo">
      {/* Clean Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <span>Theme-5 Preview Sandbox</span>
            <span aria-hidden="true">·</span>
            <span>Live TV display is not modified</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            Background Effects Demo
          </h2>
          <p className="text-sm text-slate-400 max-w-2xl">
            Toggle any effect individually, click <span className="text-slate-200 font-medium">Solo</span> to inspect one effect in its best sky phase, or mix multiple layers together over your real Theme-5 layout.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setState((prev) => clearAllDemoEffects(prev))}
            className="px-3.5 py-2 rounded-lg text-xs font-medium text-slate-300 bg-slate-900 hover:bg-slate-800 border border-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Clear All</span>
          </button>
          <button
            type="button"
            onClick={onBackToLiveTv}
            className="px-3.5 py-2 rounded-lg text-xs font-semibold text-slate-950 bg-amber-400 hover:bg-amber-300 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Live TV</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Interactive Demo Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_390px] gap-6 items-start">
        {/* Left Column: 16:9 Live Preview Stage + Controls */}
        <div className="space-y-4 min-w-0">
          {/* 16:9 TV Preview Stage */}
          <div
            data-testid="bgfx-preview-stage"
            data-phase={state.activePhase}
            className="relative w-full aspect-video rounded-2xl overflow-hidden border border-slate-700/80 shadow-2xl bg-slate-950 select-none"
          >
            {/* Base Layer: Untouched Production Theme-5 Dynamic Background */}
            <Theme5DynamicBackground
              activePhase={state.activePhase}
              motionPaused={state.motionPaused}
            />

            {/* Overlay Layer: Preview-Only Demo Effects */}
            <BackgroundEffectsDemoLayer
              activePhase={state.activePhase}
              activeEffects={state.activeEffects}
              intensity={state.intensity}
              weatherVariant={state.weatherVariant}
              specialDayVariant={state.specialDayVariant}
              motionPaused={state.motionPaused}
            />

            {/* Optional Realistic Theme-5 Frosted Glass TV Cards (for real legibility testing) */}
            {state.showTvCards && (
              <div
                data-testid="bgfx-mock-tv-cards"
                className="absolute inset-0 z-10 p-[3.2%] flex flex-col justify-between pointer-events-none"
                style={{ color: apple.textMain }}
              >
                {/* Top Header Row — Leaves center sky gap (x: 40%..65%) completely open for Moon / Sun / Lanterns */}
                <div className="flex items-start justify-between gap-4">
                  <div className="max-w-[36%]">
                    <div
                      className="text-[clamp(10px,1.15vw,14px)] font-extrabold leading-tight truncate"
                      style={{ color: apple.accentGold }}
                    >
                      {masjidName}
                    </div>
                    <div className="text-[clamp(8px,0.82vw,10px)] opacity-80 mt-0.5 truncate">
                      5 Rajab 1448 AH · Live Theme-5 Glass Preview
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <div
                      className="px-2.5 py-1 rounded-lg text-[clamp(9px,0.95vw,12px)] font-semibold tabular-nums"
                      style={{
                        backgroundColor: apple.cardBg,
                        border: `1px solid ${apple.cardBorder}`,
                      }}
                    >
                      तुलू 06:21 AM
                    </div>
                    <div
                      className="px-2.5 py-1 rounded-lg text-[clamp(9px,0.95vw,12px)] font-bold tabular-nums"
                      style={{
                        backgroundColor: apple.cardBg,
                        border: `1px solid ${apple.cardBorder}`,
                      }}
                    >
                      14°C
                    </div>
                  </div>
                </div>

                {/* Middle Row: 3 Signature Glass Cards */}
                <div className="grid grid-cols-3 gap-[2.2%] my-auto">
                  {/* Left: Clock Card */}
                  <div
                    className="rounded-xl p-[6%] flex flex-col justify-center"
                    style={{
                      backgroundColor: apple.centerBg,
                      border: `1px solid ${apple.cardBorder}`,
                    }}
                  >
                    <div className="text-[clamp(8px,0.85vw,11px)] opacity-75">
                      {spec.label}
                    </div>
                    <div className="flex items-baseline gap-1 mt-1">
                      <span className="text-[clamp(18px,2.8vw,34px)] font-black tracking-tight tabular-nums leading-none">
                        {sampleTime.clock}
                      </span>
                      <span
                        className="text-[clamp(9px,1vw,13px)] font-bold"
                        style={{ color: apple.accentGold }}
                      >
                        {sampleTime.ampm}
                      </span>
                    </div>
                    <div className="text-[clamp(8px,0.85vw,11px)] opacity-75 mt-1.5">
                      Tuesday · 15 Dec 2026
                    </div>
                  </div>

                  {/* Center: Next Prayer Countdown Card */}
                  <div
                    className="rounded-xl p-[6%] flex flex-col justify-center text-center"
                    style={{
                      backgroundColor: apple.nextBg,
                      border: `1.5px solid ${apple.nextBorder}`,
                    }}
                  >
                    <div
                      className="text-[clamp(8px,0.85vw,11px)] font-semibold"
                      style={{ color: apple.accentGold }}
                    >
                      अगली नमाज़ · Next Prayer
                    </div>
                    <div className="text-[clamp(14px,1.9vw,24px)] font-extrabold mt-0.5 leading-tight">
                      {sampleTime.next}
                    </div>
                    <div
                      className="text-[clamp(12px,1.5vw,19px)] font-bold tabular-nums mt-1"
                      style={{ color: apple.accentEmerald }}
                    >
                      {sampleTime.remain}
                    </div>
                  </div>

                  {/* Right: Sehri & Iftar Card */}
                  <div
                    className="rounded-xl p-[6%] flex flex-col justify-between"
                    style={{
                      backgroundColor: apple.cardBg,
                      border: `1px solid ${apple.cardBorder}`,
                    }}
                  >
                    <div
                      className="text-[clamp(8px,0.85vw,11px)] font-semibold"
                      style={{ color: apple.accentGold }}
                    >
                      सेहरी व इफ़्तार
                    </div>
                    <div className="space-y-1 mt-1 text-[clamp(9px,0.95vw,12px)] tabular-nums">
                      <div className="flex items-center justify-between">
                        <span className="opacity-80">सेहरी</span>
                        <span className="font-bold">05:07 AM</span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="opacity-80">इफ़्तार</span>
                        <span className="font-bold">05:07 PM</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Bottom Row: 5 Prayer Times Strip */}
                <div className="grid grid-cols-5 gap-[1.6%]">
                  {SAMPLE_PRAYERS.map((p) => (
                    <div
                      key={p.name}
                      className="rounded-lg px-[8%] py-[5%] text-center"
                      style={{
                        backgroundColor: p.isNext ? apple.nextBg : apple.cardBg,
                        border: `1px solid ${p.isNext ? apple.nextBorder : apple.cardBorder}`,
                      }}
                    >
                      <div
                        className="text-[clamp(9px,1vw,13px)] font-bold"
                        style={{ color: p.isNext ? apple.accentGold : apple.textMain }}
                      >
                        {p.name}
                      </div>
                      <div className="text-[clamp(8px,0.85vw,11px)] opacity-80 tabular-nums mt-0.5">
                        {p.azan} · <span className="font-bold opacity-100">{p.jamaat}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Quiet Bottom-Left Status Caption when TV Cards are Hidden */}
            {!state.showTvCards && (
              <div className="absolute bottom-3 left-3 z-10 px-3 py-1.5 rounded-lg bg-slate-950/65 border border-white/10 text-xs text-slate-200 pointer-events-none">
                <span>{spec.label}</span>
                <span className="mx-1.5 text-slate-500">·</span>
                <span>
                  {state.activeEffects.length === 0
                    ? 'Original Theme-5 (no extra effects)'
                    : `${state.activeEffects.length} effect${state.activeEffects.length > 1 ? 's' : ''} active`}
                </span>
              </div>
            )}
          </div>

          {/* Stage Control Panel (Single-Elevation Surface) */}
          <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 space-y-4">
            {/* Row 1: Time of Day + View Toggles */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1.5">
                <div className="text-xs font-medium text-slate-400">Time of Day Phase</div>
                <div
                  role="group"
                  aria-label="Time of Day Phase"
                  className="inline-flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800"
                >
                  {THEME5_DAY_PHASE_ORDER.map((phase) => {
                    const pSpec = THEME5_PHASE_SPECS[phase];
                    const selected = state.activePhase === phase;
                    return (
                      <button
                        key={phase}
                        type="button"
                        onClick={() => handlePhaseChange(phase)}
                        aria-pressed={selected}
                        className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          selected
                            ? 'bg-emerald-600 text-white shadow-sm'
                            : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                        }`}
                      >
                        {pSpec.shortLabel}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-2.5">
                {/* Effect Intensity */}
                <div className="space-y-1.5">
                  <div className="text-xs font-medium text-slate-400">Effect Strength</div>
                  <div
                    role="group"
                    aria-label="Effect Strength"
                    className="inline-flex items-center gap-1 p-1 bg-slate-950 rounded-lg border border-slate-800"
                  >
                    {(['subtle', 'balanced', 'vivid'] as const).map((level) => {
                      const selected = state.intensity === level;
                      return (
                        <button
                          key={level}
                          type="button"
                          onClick={() => handleIntensityChange(level)}
                          aria-pressed={selected}
                          className={`px-2.5 py-1.5 rounded-md text-xs font-medium capitalize transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            selected
                              ? 'bg-amber-400 text-slate-950 font-semibold'
                              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                          }`}
                        >
                          {level}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Show / Hide TV Cards */}
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, showTvCards: !prev.showTvCards }))}
                  aria-pressed={state.showTvCards}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    state.showTvCards
                      ? 'bg-slate-800 border-slate-700 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {state.showTvCards ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{state.showTvCards ? 'TV Cards On' : 'TV Cards Off'}</span>
                </button>

                {/* Play / Pause Motion */}
                <button
                  type="button"
                  onClick={() => setState((prev) => ({ ...prev, motionPaused: !prev.motionPaused }))}
                  aria-pressed={state.motionPaused}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-slate-950 hover:bg-slate-800 border border-slate-800 text-slate-200 transition-colors cursor-pointer whitespace-nowrap shrink-0 flex items-center gap-1.5"
                >
                  {state.motionPaused ? <Play className="w-3.5 h-3.5 text-amber-400" /> : <Pause className="w-3.5 h-3.5 text-slate-300" />}
                  <span>{state.motionPaused ? 'Resume' : 'Pause'}</span>
                </button>
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-slate-800/80 pt-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs font-medium text-slate-400 mr-1">Quick Combos:</span>
                {DEMO_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => setState((prev) => applyDemoPreset(prev, preset.id))}
                    className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-200 bg-slate-950 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {preset.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Active Selection Summary */}
            <div className="border-t border-slate-800/80 pt-3 flex items-center justify-between gap-3 text-xs text-slate-400">
              <div className="truncate">
                <span className="text-slate-300 font-medium">Previewing: </span>
                {activeNames.length === 0 ? (
                  <span>Original Theme-5 ({spec.shortLabel}) — no extra effects</span>
                ) : (
                  <span className="text-emerald-300">{activeNames.join(' · ')}</span>
                )}
              </div>
              <span className="tabular-nums shrink-0 text-slate-500">
                {state.activeEffects.length} / {DEMO_EFFECT_CATALOG.length} active
              </span>
            </div>
          </div>
        </div>

        {/* Right Column: Interactive 11-Effect Catalog */}
        <aside className="bg-slate-900/90 border border-slate-800 rounded-xl overflow-hidden flex flex-col xl:max-h-[680px]">
          <div className="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
              <h3 className="text-sm font-semibold text-white">All 11 Suggested Effects</h3>
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              {state.activeEffects.length} selected
            </span>
          </div>

          <div className="divide-y divide-slate-800/80 overflow-y-auto">
            {DEMO_EFFECT_GROUPS.map((group) => {
              const items = DEMO_EFFECT_CATALOG.filter((item) => item.group === group.id);
              return (
                <div key={group.id} className="p-3.5 space-y-2">
                  <div className="px-1 text-xs font-semibold text-slate-400">
                    {group.label}
                  </div>
                  <div className="space-y-1.5">
                    {items.map((item) => {
                      const isActive = state.activeEffects.includes(item.id);
                      const recPhaseLabel = THEME5_PHASE_SPECS[item.recommendedPhase].shortLabel;

                      return (
                        <div
                          key={item.id}
                          className={`rounded-lg border transition-colors ${
                            isActive
                              ? 'bg-emerald-950/45 border-emerald-500/45'
                              : 'bg-slate-950/60 border-slate-800/80 hover:border-slate-700'
                          }`}
                        >
                          <div className="flex items-start gap-2.5 p-2.5">
                            <button
                              type="button"
                              onClick={() => handleToggle(item.id)}
                              aria-pressed={isActive}
                              className="flex-1 flex items-start gap-2.5 text-left cursor-pointer min-w-0"
                            >
                              <span
                                className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                                  isActive
                                    ? 'bg-emerald-500 border-emerald-400 text-slate-950'
                                    : 'border-slate-600 bg-slate-900 text-transparent'
                                }`}
                              >
                                <Check className="w-3 h-3 stroke-[3]" />
                              </span>
                              <span className="min-w-0 flex-1">
                                <span className="block text-xs font-semibold text-slate-100 leading-snug">
                                  {String(item.number).padStart(2, '0')}. {item.title}
                                </span>
                                <span className="block text-[11px] text-slate-400 leading-relaxed mt-0.5">
                                  {item.shortDesc}
                                </span>
                                <span className="block text-[11px] text-slate-500 mt-1">
                                  Best on {recPhaseLabel}
                                </span>
                              </span>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleSolo(item.id)}
                              aria-label={`Solo ${item.title}`}
                              title={`Preview only ${item.title} on ${recPhaseLabel}`}
                              className="px-2 py-1 rounded text-[11px] font-medium text-amber-300 hover:text-slate-950 hover:bg-amber-400 bg-slate-900 border border-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                            >
                              Solo
                            </button>
                          </div>

                          {/* Contextual sub-mode controls for #10 Weather & #11 Special Days */}
                          {item.id === 'weather-overlay' && isActive && (
                            <div className="px-2.5 pb-2.5 pt-0.5 flex items-center gap-1.5 border-t border-slate-800/60">
                              <span className="text-[11px] text-slate-400 mr-1">Weather:</span>
                              {(
                                [
                                  { id: 'rain', label: 'Rain' },
                                  { id: 'mist', label: 'Mist' },
                                  { id: 'shimmer', label: 'Clear Shimmer' },
                                ] as const
                              ).map((w) => (
                                <button
                                  key={w.id}
                                  type="button"
                                  onClick={() => handleWeatherVariant(w.id)}
                                  aria-pressed={state.weatherVariant === w.id}
                                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    state.weatherVariant === w.id
                                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  }`}
                                >
                                  {w.label}
                                </button>
                              ))}
                            </div>
                          )}

                          {item.id === 'special-days' && isActive && (
                            <div className="px-2.5 pb-2.5 pt-0.5 flex items-center gap-1.5 border-t border-slate-800/60">
                              <span className="text-[11px] text-slate-400 mr-1">Occasion:</span>
                              {(
                                [
                                  { id: 'jumuah', label: "Jumu'ah" },
                                  { id: 'ramadan', label: 'Ramadan' },
                                ] as const
                              ).map((s) => (
                                <button
                                  key={s.id}
                                  type="button"
                                  onClick={() => handleSpecialDayVariant(s.id)}
                                  aria-pressed={state.specialDayVariant === s.id}
                                  className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                                    state.specialDayVariant === s.id
                                      ? 'bg-amber-400 text-slate-950 font-semibold'
                                      : 'bg-slate-900 text-slate-300 hover:bg-slate-800'
                                  }`}
                                >
                                  {s.label}
                                </button>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
};
