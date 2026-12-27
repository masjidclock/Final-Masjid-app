import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FileImage,
  FileSpreadsheet,
  FolderOpen,
  Layers,
  Pause,
  Play,
  Presentation,
  RefreshCw,
  Sparkles,
  Trash2,
  Tv,
  Upload,
} from 'lucide-react';
import type {
  DynamicBgMode,
  PresentationConfig,
  PresentationFitMode,
  PresentationTransition,
} from '../types/presentation';
import { saveConfigToStorage, type MasjidConfig } from '../utils/prayerLogic';
import { DEFAULT_MASJID_ID } from '../utils/multiUserLogic';
import { saveMasjidConfigToFirestore } from '../firebase';
import {
  DEFAULT_PRESENTATION_CONFIG,
  getVisiblePresentationSlides,
  loadDefaultAppSlideEnabled,
  loadDefaultAppSlideTheme,
  movePresentationSlide,
  normalizePresentationConfig,
  removePresentationDeck,
  removePresentationSlide,
  replacePresentationSlide,
  sanitizePresentationMeta,
  saveDefaultAppSlideEnabled,
  saveDefaultAppSlideTheme,
  type DefaultAppSlideTheme,
} from '../utils/presentation';
import {
  generateSampleMasjidSlides,
  importPresentationFiles,
} from '../utils/pptxParser';
import {
  loadPresentationConfig,
  resolvePresentationAssetUrl,
  savePresentationConfig,
  subscribePresentationConfig,
} from '../utils/presentationStorage';
import {
  APP_PROMO_SLIDE_META,
  APP_SLIDE_W,
  AppPromoSlideStage,
} from './AppPromoSlideStage';

interface PresentationStudioProps {
  config: MasjidConfig;
  masjidId?: string;
  onConfigChange: (next: MasjidConfig) => void;
  onOpenTvSimulator?: () => void;
  onOpenAppSlideDeck?: () => void;
}

export const PresentationStudio: React.FC<PresentationStudioProps> = ({
  config,
  masjidId,
  onConfigChange,
  onOpenTvSimulator,
  onOpenAppSlideDeck,
}) => {
  const [presentation, setPresentation] = useState<PresentationConfig>(
    DEFAULT_PRESENTATION_CONFIG
  );
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [dragActive, setDragActive] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [lastRegularMode, setLastRegularMode] = useState<DynamicBgMode>('auto');
  const uploadInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const [replacingSlideId, setReplacingSlideId] = useState<string | null>(null);
  const [defaultPreviewIdx, setDefaultPreviewIdx] = useState<number>(0);
  const [defaultAppSlideEnabled, setDefaultAppSlideEnabled] = useState<boolean>(() =>
    typeof config.presentationMeta?.defaultSlideEnabled === 'boolean'
      ? config.presentationMeta.defaultSlideEnabled
      : loadDefaultAppSlideEnabled()
  );
  const [defaultAppSlideTheme, setDefaultAppSlideTheme] = useState<DefaultAppSlideTheme>(() =>
    config.presentationMeta?.defaultSlideTheme === 'emerald' ||
    config.presentationMeta?.defaultSlideTheme === 'cream'
      ? config.presentationMeta.defaultSlideTheme
      : loadDefaultAppSlideTheme()
  );

  useEffect(() => {
    if (typeof config.presentationMeta?.defaultSlideEnabled === 'boolean') {
      setDefaultAppSlideEnabled(config.presentationMeta.defaultSlideEnabled);
    }
    if (
      config.presentationMeta?.defaultSlideTheme === 'emerald' ||
      config.presentationMeta?.defaultSlideTheme === 'cream'
    ) {
      setDefaultAppSlideTheme(config.presentationMeta.defaultSlideTheme);
    }
  }, [config.presentationMeta?.defaultSlideEnabled, config.presentationMeta?.defaultSlideTheme]);
  const defaultPreviewHostRef = useRef<HTMLDivElement>(null);
  const [defaultPreviewScale, setDefaultPreviewScale] = useState<number>(0.42);

  const isPresentationActive = config.bgMode === 'presentation';

  useEffect(() => {
    const update = () => {
      const w = defaultPreviewHostRef.current?.clientWidth || 0;
      if (w > 0) setDefaultPreviewScale(w / APP_SLIDE_W);
    };
    update();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(update) : null;
    if (ro && defaultPreviewHostRef.current) ro.observe(defaultPreviewHostRef.current);
    window.addEventListener('resize', update);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', update);
    };
  }, [loading, presentation.slides.length, presentation.activeDeckId]);

  useEffect(() => {
    if (config.bgMode && config.bgMode !== 'presentation') {
      setLastRegularMode(config.bgMode);
    }
  }, [config.bgMode]);

  useEffect(() => {
    let alive = true;
    loadPresentationConfig(undefined, masjidId).then((loaded) => {
      if (!alive) return;
      setPresentation(loaded);
      setLoading(false);
    });
    const unsub = subscribePresentationConfig((next) => {
      if (!alive) return;
      setPresentation(next);
    }, masjidId);
    return () => {
      alive = false;
      unsub();
    };
  }, [masjidId]);

  const persistPresentation = async (
    nextDraft: PresentationConfig,
    toastText?: string
  ) => {
    const normalized = normalizePresentationConfig({
      ...nextDraft,
      updatedAt: Date.now(),
    });
    setPresentation(normalized);
    const saved = await savePresentationConfig(normalized, undefined, masjidId);
    setPresentation(saved);

    const nextMeta = sanitizePresentationMeta({
      ...config.presentationMeta,
      intervalSeconds: saved.intervalSeconds,
      transition: saved.transition,
      fitMode: saved.fitMode,
      paused: saved.paused,
      loop: saved.loop,
      activeDeckId: saved.activeDeckId,
      updatedAt: saved.updatedAt,
      defaultSlideEnabled: defaultAppSlideEnabled,
      defaultSlideTheme: defaultAppSlideTheme,
    });
    const nextCfg: MasjidConfig = {
      ...config,
      presentationMeta: nextMeta,
    };
    const normMasjidId = masjidId || DEFAULT_MASJID_ID;
    saveConfigToStorage(nextCfg, false, { masjidId: normMasjidId, markLocalEdit: true });
    void saveMasjidConfigToFirestore(nextCfg, undefined, normMasjidId).catch(() => {});
    onConfigChange(nextCfg);

    if (toastText) {
      setStatusMessage({ type: 'success', text: toastText });
    }
  };

  const handleTogglePresentationMode = () => {
    const nextBgMode: DynamicBgMode = isPresentationActive
      ? lastRegularMode
      : 'presentation';
    const nextCfg: MasjidConfig = {
      ...config,
      bgMode: nextBgMode,
      presentationMeta: sanitizePresentationMeta({
        ...config.presentationMeta,
        intervalSeconds: presentation.intervalSeconds,
        transition: presentation.transition,
        fitMode: presentation.fitMode,
        paused: presentation.paused,
        loop: presentation.loop,
        activeDeckId: presentation.activeDeckId,
        updatedAt: Date.now(),
        defaultSlideEnabled: defaultAppSlideEnabled,
        defaultSlideTheme: defaultAppSlideTheme,
      }),
    };
    const normMasjidId = masjidId || DEFAULT_MASJID_ID;
    saveConfigToStorage(nextCfg, false, { masjidId: normMasjidId, markLocalEdit: true });
    void saveMasjidConfigToFirestore(nextCfg, undefined, normMasjidId).catch(() => {});
    onConfigChange(nextCfg);
    setStatusMessage({
      type: 'success',
      text:
        nextBgMode === 'presentation'
          ? 'Presentation Mode activated on Masjid TV (all background animations disabled)!'
          : 'Switched back to regular Masjid TV theme.',
    });
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    setImporting(true);
    setStatusMessage(null);
    try {
      const { slides, decks, errors } = await importPresentationFiles(files);
      if (slides.length > 0) {
        const next: PresentationConfig = {
          ...presentation,
          slides: [...presentation.slides, ...slides],
          decks: [...presentation.decks, ...decks],
        };
        await persistPresentation(
          next,
          `Imported ${slides.length} slide${slides.length === 1 ? '' : 's'} from ${decks.length} file${decks.length === 1 ? '' : 's'}.`
        );
      }
      if (errors.length > 0) {
        setStatusMessage({ type: 'error', text: errors.join(' | ') });
      } else if (slides.length === 0) {
        setStatusMessage({
          type: 'error',
          text: 'No supported slides or images could be extracted from the selected file(s).',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to upload selected file(s).',
      });
    } finally {
      setImporting(false);
      if (uploadInputRef.current) uploadInputRef.current.value = '';
    }
  };

  const handleReplaceFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !replacingSlideId) return;
    const selectedFile = fileList[0];
    setImporting(true);
    try {
      const { slides, errors } = await importPresentationFiles([selectedFile]);
      if (slides.length > 0) {
        const nextSlides = replacePresentationSlide(
          presentation.slides,
          replacingSlideId,
          slides[0]
        );
        await persistPresentation(
          { ...presentation, slides: nextSlides },
          `Replaced slide with ${slides[0].title}`
        );
      } else if (errors.length > 0) {
        setStatusMessage({ type: 'error', text: errors[0] });
      } else {
        setStatusMessage({
          type: 'error',
          text: 'Selected file could not be decoded into a slide.',
        });
      }
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to replace slide.',
      });
    } finally {
      setImporting(false);
      setReplacingSlideId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleLoadSampleSlides = async () => {
    setImporting(true);
    try {
      const { slides, deck } = generateSampleMasjidSlides();
      await persistPresentation(
        {
          ...presentation,
          slides: [...presentation.slides, ...slides],
          decks: [...presentation.decks, deck],
        },
        'Loaded 3 sample 16:9 Masjid educational slides.'
      );
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to load sample slides.',
      });
    } finally {
      setImporting(false);
    }
  };

  const visibleSlides = getVisiblePresentationSlides(presentation);
  const filteredSlides = presentation.activeDeckId
    ? presentation.slides.filter((s) => s.deckId === presentation.activeDeckId)
    : presentation.slides;

  return (
    <div className="space-y-5" data-testid="presentation-studio">
      {/* Header & TV Mode Activation Card */}
      <div className="bg-[rgba(12,31,66,0.88)] backdrop-blur-md border border-[rgba(96,165,250,0.28)] rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-xl">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Presentation className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white">
                Presentation Studio — PPT / PPTX &amp; Image Manager
              </h2>
              <p className="text-xs text-[#cbd5e1]">
                Upload PowerPoint presentations (.pptx, .ppt) or posters to display in crisp 16:9
                with a clean static backdrop (all background animations disabled) while keeping Athan,
                Jamaat, Digital Clock, Countdown, Active Window, Weather, and Ticker visible.
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            data-testid="studio-toggle-presentation-mode-btn"
            onClick={handleTogglePresentationMode}
            className={`px-4 py-2.5 rounded-xl font-extrabold text-xs flex items-center gap-2 transition cursor-pointer whitespace-nowrap border ${
              isPresentationActive
                ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950 border-emerald-300 shadow-[0_0_24px_rgba(16,185,129,0.4)]'
                : 'bg-[#facc15] hover:bg-[#fde047] text-[#02050e] border-[#fde047] shadow-lg'
            }`}
          >
            {isPresentationActive ? (
              <>
                <Check className="w-4 h-4 stroke-[2.5]" />
                <span>Presentation Mode Active on TV (Switch to Regular)</span>
              </>
            ) : (
              <>
                <Tv className="w-4 h-4 stroke-[2.2]" />
                <span>Activate Presentation Mode on TV</span>
              </>
            )}
          </button>

          {onOpenTvSimulator && (
            <button
              type="button"
              data-testid="studio-preview-tv-btn"
              onClick={onOpenTvSimulator}
              className="px-3.5 py-2.5 rounded-xl bg-[rgba(14,42,88,0.95)] hover:bg-[#0b2452] border border-[#22d3ee] text-white font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Tv className="w-3.5 h-3.5 text-[#22d3ee]" />
              <span>Preview on TV Emulator</span>
            </button>
          )}

          {onOpenAppSlideDeck && (
            <button
              type="button"
              data-testid="studio-open-app-slides-btn"
              onClick={onOpenAppSlideDeck}
              className="px-3.5 py-2.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/60 text-amber-200 font-bold text-xs flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Presentation className="w-3.5 h-3.5 text-amber-300" />
              <span>App Slide Show (16:9)</span>
            </button>
          )}
        </div>
      </div>

      {statusMessage && (
        <div
          data-testid="studio-status-banner"
          className={`rounded-xl px-4 py-2.5 text-xs font-semibold border flex items-center justify-between gap-2 ${
            statusMessage.type === 'success'
              ? 'bg-emerald-950/70 border-emerald-500/45 text-emerald-200'
              : 'bg-red-950/70 border-red-500/45 text-red-200'
          }`}
        >
          <span>{statusMessage.text}</span>
          <button
            type="button"
            aria-label="Dismiss status message"
            onClick={() => setStatusMessage(null)}
            className="text-white/70 hover:text-white cursor-pointer"
          >
            ✕
          </button>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left Column: Upload Dropzone & Playback Timing Controls */}
        <div className="space-y-4">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragActive(false);
              handleFilesSelected(e.dataTransfer.files);
            }}
            className={`rounded-2xl border-2 border-dashed p-5 text-center transition ${
              dragActive
                ? 'border-cyan-400 bg-cyan-950/35'
                : 'border-[rgba(96,165,250,0.35)] bg-[rgba(12,31,66,0.75)]'
            }`}
          >
            <input
              id="studio-presentation-file-input"
              ref={uploadInputRef}
              type="file"
              multiple
              accept="*/*"
              disabled={importing}
              onChange={(e) => handleFilesSelected(e.target.files)}
              data-testid="presentation-file-input"
              className="sr-only"
            />
            <input
              ref={replaceInputRef}
              type="file"
              accept="*/*"
              disabled={importing}
              onChange={(e) => handleReplaceFile(e.target.files)}
              className="sr-only"
            />

            <div className="w-12 h-12 rounded-2xl bg-[#38bdf8]/15 border border-[#38bdf8]/40 text-[#38bdf8] flex items-center justify-center mx-auto mb-3">
              {importing ? (
                <RefreshCw className="w-6 h-6 animate-spin" />
              ) : (
                <Upload className="w-6 h-6" />
              )}
            </div>
            <h3 className="text-sm font-extrabold text-white">
              {importing ? 'Auto-Adjusting Slides to 16:9 HD...' : 'Upload PowerPoint or Any Image'}
            </h3>
            <p className="text-[11.5px] text-[#cbd5e1] mt-1 leading-relaxed">
              Accepts <strong className="text-cyan-300">any image format &amp; resolution</strong> (auto-adjusted to HD) plus{' '}
              <strong className="text-amber-300">.PPTX / .PPT</strong> decks.
            </p>
            <div className="mt-4 flex flex-col gap-2">
              <label
                htmlFor="studio-presentation-file-input"
                role="button"
                tabIndex={importing ? -1 : 0}
                aria-disabled={importing}
                onKeyDown={(e) => {
                  if (!importing && (e.key === 'Enter' || e.key === ' ')) {
                    e.preventDefault();
                    uploadInputRef.current?.click();
                  }
                }}
                data-testid="upload-presentation-btn"
                className={`w-full py-2.5 px-4 rounded-xl bg-[#38bdf8] hover:bg-cyan-300 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition select-none ${
                  importing ? 'opacity-50 pointer-events-none' : ''
                }`}
              >
                <FolderOpen className="w-4 h-4" />
                <span>Select PPT / PPTX or Image Files</span>
              </label>
              <button
                type="button"
                disabled={importing}
                onClick={handleLoadSampleSlides}
                data-testid="load-sample-slides-btn"
                className="w-full py-2 px-4 rounded-xl bg-[rgba(2,6,18,0.85)] hover:bg-[rgba(14,42,88,0.95)] border border-[rgba(96,165,250,0.3)] text-[#e2e8f0] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50"
              >
                <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                <span>Load 3 Sample Masjid Slides</span>
              </button>
            </div>
          </div>

          {/* Playback & TV Display Controls */}
          <div className="bg-[rgba(12,31,66,0.85)] border border-[rgba(96,165,250,0.28)] rounded-2xl p-4 space-y-4">
            <div className="flex items-center justify-between border-b border-white/10 pb-2">
              <span className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
                Slideshow Timing &amp; Fit
              </span>
              <button
                type="button"
                data-testid="studio-pause-toggle-btn"
                onClick={() =>
                  persistPresentation(
                    { ...presentation, paused: !presentation.paused },
                    presentation.paused ? 'Slideshow resumed' : 'Slideshow paused'
                  )
                }
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                  presentation.paused
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}
              >
                {presentation.paused ? (
                  <>
                    <Play className="w-3 h-3" />
                    <span>Paused</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3 h-3" />
                    <span>Playing</span>
                  </>
                )}
              </button>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-[#cbd5e1] font-semibold">Auto-Advance Interval</span>
                <span className="text-amber-300 font-mono font-bold">
                  {presentation.intervalSeconds}s / slide
                </span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[5, 10, 12, 20, 30].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() =>
                      persistPresentation({ ...presentation, intervalSeconds: sec })
                    }
                    className={`py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      presentation.intervalSeconds === sec
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-[#020612] text-slate-300 border border-white/10 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-[#cbd5e1] font-semibold">
                Slide Transition Effect
              </span>
              <div className="grid grid-cols-3 gap-1.5">
                {(['fade', 'slide', 'zoom'] as PresentationTransition[]).map((tr) => (
                  <button
                    key={tr}
                    type="button"
                    onClick={() => persistPresentation({ ...presentation, transition: tr })}
                    className={`py-1.5 rounded-lg text-[11px] font-bold capitalize cursor-pointer transition ${
                      presentation.transition === tr
                        ? 'bg-[#38bdf8] text-slate-950'
                        : 'bg-[#020612] text-slate-300 border border-white/10 hover:text-white'
                    }`}
                  >
                    {tr}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <span className="block text-xs text-[#cbd5e1] font-semibold">
                16:9 Aspect Scaling (Distortion Protection)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {(
                  [
                    { id: 'contain', label: 'No Crop (Contain)' },
                    { id: 'cover', label: 'Full Frame (Cover)' },
                  ] as { id: PresentationFitMode; label: string }[]
                ).map((fm) => (
                  <button
                    key={fm.id}
                    type="button"
                    onClick={() => persistPresentation({ ...presentation, fitMode: fm.id })}
                    className={`py-1.5 px-2 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      presentation.fitMode === fm.id
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-[#020612] text-slate-300 border border-white/10 hover:text-white'
                    }`}
                  >
                    {fm.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* TV Remote Quick Legend */}
          <div className="bg-[rgba(2,6,18,0.85)] border border-[rgba(96,165,250,0.25)] rounded-2xl p-4 space-y-2 text-[11px] text-[#cbd5e1]">
            <div className="font-bold text-white flex items-center gap-1.5">
              <Tv className="w-3.5 h-3.5 text-cyan-300" />
              <span>Android TV Remote Controls (Presentation Mode)</span>
            </div>
            <div className="grid grid-cols-2 gap-1.5 text-[10.5px]">
              <div className="bg-white/5 rounded-lg px-2 py-1">◀ / ▶ : Prev / Next Slide</div>
              <div className="bg-white/5 rounded-lg px-2 py-1">▲ / P : Pause / Resume</div>
              <div className="bg-white/5 rounded-lg px-2 py-1">▼ / T : Switch Regular Theme</div>
              <div className="bg-white/5 rounded-lg px-2 py-1">OK / Menu : TV Settings</div>
            </div>
          </div>
        </div>

        {/* Right 2 Columns: Uploaded Decks & Slide Management Grid */}
        <div className="lg:col-span-2 space-y-4">
          {/* Deck Filter Bar */}
          <div className="bg-[rgba(12,31,66,0.85)] border border-[rgba(96,165,250,0.28)] rounded-2xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-cyan-300" />
                <span className="text-sm font-bold text-white">
                  Uploaded Files &amp; Decks ({presentation.decks.length})
                </span>
                <span className="text-xs text-[#94a3b8]">
                  • {visibleSlides.length} active slide{visibleSlides.length === 1 ? '' : 's'}
                </span>
              </div>
              {presentation.slides.length > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    persistPresentation(
                      { ...DEFAULT_PRESENTATION_CONFIG },
                      'Cleared all uploaded slides.'
                    )
                  }
                  className="text-[11px] font-bold text-red-300 hover:text-red-200 flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => persistPresentation({ ...presentation, activeDeckId: null })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer transition ${
                  !presentation.activeDeckId
                    ? 'bg-amber-400 text-slate-950'
                    : 'bg-[#020612] text-slate-300 border border-white/15 hover:text-white'
                }`}
              >
                All Slides ({presentation.slides.length})
              </button>
              {presentation.decks.map((deck) => {
                const selected = presentation.activeDeckId === deck.id;
                return (
                  <div
                    key={deck.id}
                    className={`inline-flex items-center gap-1 rounded-lg border pr-1.5 ${
                      selected
                        ? 'bg-[#38bdf8] text-slate-950 border-cyan-300'
                        : 'bg-[#020612] text-slate-200 border-white/15'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        persistPresentation({
                          ...presentation,
                          activeDeckId: selected ? null : deck.id,
                        })
                      }
                      className="px-2.5 py-1.5 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                    >
                      {deck.sourceType === 'image' ? (
                        <FileImage className="w-3.5 h-3.5" />
                      ) : (
                        <FileSpreadsheet className="w-3.5 h-3.5" />
                      )}
                      <span className="max-w-[140px] truncate">{deck.name}</span>
                      <span className="opacity-75">({deck.slideCount})</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete deck ${deck.name}`}
                      title={`Delete ${deck.name}`}
                      onClick={() =>
                        persistPresentation(
                          removePresentationDeck(presentation, deck.id),
                          `Removed deck "${deck.name}"`
                        )
                      }
                      className="p-1 rounded hover:bg-black/20 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Built-in Default Animated Slide Card (ALWAYS shown at top as Slide #1–#5) */}
          <div
            data-testid="studio-default-slide-card"
            className={`bg-[rgba(12,31,66,0.9)] border rounded-2xl p-4 space-y-3 shadow-xl transition ${
              defaultAppSlideEnabled ? 'border-[#E3B954]/65' : 'border-white/15 opacity-75'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 min-w-0">
                <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded bg-[#E3B954] text-stone-950 shrink-0">
                  Default Slide (#1–#5)
                </span>
                <span className="text-sm font-extrabold text-white truncate">
                  जामा मस्जिद ऐप — Animated 5-Slide Hindi Deck
                </span>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  data-testid="studio-toggle-default-slide-btn"
                  onClick={() => {
                    const next = !defaultAppSlideEnabled;
                    setDefaultAppSlideEnabled(next);
                    saveDefaultAppSlideEnabled(next);
                    const nextCfg: MasjidConfig = {
                      ...config,
                      presentationMeta: sanitizePresentationMeta({
                        ...config.presentationMeta,
                        intervalSeconds: presentation.intervalSeconds,
                        transition: presentation.transition,
                        fitMode: presentation.fitMode,
                        paused: presentation.paused,
                        loop: presentation.loop,
                        activeDeckId: presentation.activeDeckId,
                        updatedAt: Date.now(),
                        defaultSlideEnabled: next,
                        defaultSlideTheme: defaultAppSlideTheme,
                      }),
                    };
                    const normMasjidId = masjidId || DEFAULT_MASJID_ID;
                    saveConfigToStorage(nextCfg, false, { masjidId: normMasjidId, markLocalEdit: true });
                    void saveMasjidConfigToFirestore(nextCfg, undefined, normMasjidId).catch(() => {});
                    onConfigChange(nextCfg);
                    setStatusMessage({
                      type: 'success',
                      text: next
                        ? 'Default animated Jama Masjid App slides turned ON (Slide #1–#5 on TV).'
                        : 'Default slides turned OFF on TV.',
                    });
                  }}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer border transition ${
                    defaultAppSlideEnabled
                      ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                      : 'bg-[#020612] border-white/15 text-slate-300'
                  }`}
                >
                  {defaultAppSlideEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{defaultAppSlideEnabled ? 'Active on TV (ON)' : 'Turned Off'}</span>
                </button>
                {onOpenAppSlideDeck && (
                  <button
                    type="button"
                    onClick={onOpenAppSlideDeck}
                    className="px-2.5 py-1 rounded-lg bg-[#0B4A34] hover:bg-emerald-800 border border-[#E3B954]/60 text-[#F6E7BD] text-[11px] font-bold flex items-center gap-1 cursor-pointer"
                  >
                    <Presentation className="w-3.5 h-3.5 text-[#E3B954]" />
                    <span>Open Full Slides</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-[minmax(0,380px)_1fr] gap-3.5 items-center">
              <div
                ref={defaultPreviewHostRef}
                className={`aspect-video w-full rounded-xl overflow-hidden border border-[#E3B954]/45 flex items-center justify-center ${
                  defaultAppSlideTheme === 'emerald' ? 'bg-[#031B13]' : 'bg-[#F4EFE2]'
                }`}
              >
                <AppPromoSlideStage
                  slideIndex={defaultPreviewIdx}
                  theme={defaultAppSlideTheme}
                  scale={defaultPreviewScale}
                  paused={!defaultAppSlideEnabled}
                  dataTestId="studio-default-animated-slide"
                />
              </div>
              <div className="space-y-2.5">
                <p className="text-xs text-[#cbd5e1] leading-relaxed">
                  {defaultAppSlideEnabled ? (
                    <>
                      Plays automatically as <strong className="text-[#E3B954]">Slide #1–#5 (Default)</strong> on Masjid TV Presentation Mode without uploading anything, followed by any uploaded slides below.
                    </>
                  ) : (
                    <>
                      Currently <strong className="text-amber-300">turned off</strong> on TV. Only uploaded slides below will play until you turn this back on.
                    </>
                  )}
                </p>
                <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Default slide background theme">
                  <button
                    type="button"
                    data-testid="studio-default-theme-cream-btn"
                    aria-pressed={defaultAppSlideTheme === 'cream'}
                    onClick={() => {
                      setDefaultAppSlideTheme('cream');
                      saveDefaultAppSlideTheme('cream');
                      const nextCfg: MasjidConfig = {
                        ...config,
                        presentationMeta: sanitizePresentationMeta({
                          ...config.presentationMeta,
                          updatedAt: Date.now(),
                          defaultSlideEnabled: defaultAppSlideEnabled,
                          defaultSlideTheme: 'cream',
                        }),
                      };
                      const normMasjidId = masjidId || DEFAULT_MASJID_ID;
                      saveConfigToStorage(nextCfg, false, { masjidId: normMasjidId, markLocalEdit: true });
                      void saveMasjidConfigToFirestore(nextCfg, undefined, normMasjidId).catch(() => {});
                      onConfigChange(nextCfg);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer border transition ${
                      defaultAppSlideTheme === 'cream'
                        ? 'bg-[#FBF8F1] text-[#0B4A34] border-[#C3942A]'
                        : 'bg-[#020612] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    Classic Cream
                  </button>
                  <button
                    type="button"
                    data-testid="studio-default-theme-emerald-btn"
                    aria-pressed={defaultAppSlideTheme === 'emerald'}
                    onClick={() => {
                      setDefaultAppSlideTheme('emerald');
                      saveDefaultAppSlideTheme('emerald');
                      const nextCfg: MasjidConfig = {
                        ...config,
                        presentationMeta: sanitizePresentationMeta({
                          ...config.presentationMeta,
                          updatedAt: Date.now(),
                          defaultSlideEnabled: defaultAppSlideEnabled,
                          defaultSlideTheme: 'emerald',
                        }),
                      };
                      const normMasjidId = masjidId || DEFAULT_MASJID_ID;
                      saveConfigToStorage(nextCfg, false, { masjidId: normMasjidId, markLocalEdit: true });
                      void saveMasjidConfigToFirestore(nextCfg, undefined, normMasjidId).catch(() => {});
                      onConfigChange(nextCfg);
                    }}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer border transition ${
                      defaultAppSlideTheme === 'emerald'
                        ? 'bg-[#0B4A34] text-[#F6E7BD] border-[#E3B954]/70'
                        : 'bg-[#020612] text-slate-300 border-white/10 hover:text-white'
                    }`}
                  >
                    Royal Emerald
                  </button>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  {APP_PROMO_SLIDE_META.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setDefaultPreviewIdx(idx)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-semibold cursor-pointer transition ${
                        defaultPreviewIdx === idx
                          ? 'bg-[#0B4A34] text-[#F6E7BD] border border-[#E3B954]/70'
                          : 'bg-[#020612] text-slate-300 border border-white/10 hover:text-white'
                      }`}
                    >
                      {idx + 1}. {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Slide Management Cards */}
          {loading ? (
            <div className="bg-[rgba(12,31,66,0.7)] border border-white/10 rounded-2xl p-10 text-center text-xs text-slate-300">
              Loading saved presentations...
            </div>
          ) : filteredSlides.length === 0 ? (
            <div className="bg-[rgba(12,31,66,0.7)] border border-white/10 rounded-2xl p-6 text-center space-y-2">
              <div className="text-xs font-bold text-slate-200">
                {defaultAppSlideEnabled
                  ? 'No extra uploaded slides yet — the default animated deck above plays automatically on TV.'
                  : 'No slides active — turn the default slides back on above or upload custom slides.'}
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" data-testid="studio-slide-grid">
              {filteredSlides.map((slide, idx) => (
                <div
                  key={slide.id}
                  data-testid={`studio-slide-card-${idx}`}
                  className={`rounded-2xl border p-3 flex flex-col gap-2.5 transition ${
                    slide.enabled
                      ? 'bg-[rgba(12,31,66,0.88)] border-[rgba(96,165,250,0.3)]'
                      : 'bg-[rgba(8,18,38,0.6)] border-white/10 opacity-65'
                  }`}
                >
                  <div className="aspect-video w-full rounded-xl bg-[#020810] border border-white/15 overflow-hidden relative flex items-center justify-center">
                    <img
                      src={resolvePresentationAssetUrl(slide.imageDataUrl)}
                      alt={slide.title}
                      className={`w-full h-full ${
                        presentation.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                      }`}
                    />
                    <span className="absolute top-2 left-2 text-[10px] font-mono font-bold bg-black/75 text-white px-2 py-0.5 rounded border border-white/15">
                      #{idx + 1} • {slide.sourceType.toUpperCase()}
                    </span>
                  </div>

                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-white truncate">
                        {slide.title}
                      </div>
                      <div className="text-[10.5px] text-[#94a3b8] truncate">
                        {slide.subtitle ? `${slide.deckName} • ${slide.subtitle}` : slide.deckName}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        aria-label={`Move "${slide.title}" earlier`}
                        title="Move Earlier"
                        onClick={() =>
                          persistPresentation({
                            ...presentation,
                            slides: movePresentationSlide(presentation.slides, slide.id, 'up'),
                          })
                        }
                        className="p-1.5 rounded-lg bg-[#020612] hover:bg-slate-800 border border-white/15 text-slate-200 cursor-pointer"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Move "${slide.title}" later`}
                        title="Move Later"
                        onClick={() =>
                          persistPresentation({
                            ...presentation,
                            slides: movePresentationSlide(presentation.slides, slide.id, 'down'),
                          })
                        }
                        className="p-1.5 rounded-lg bg-[#020612] hover:bg-slate-800 border border-white/15 text-slate-200 cursor-pointer"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={slide.enabled ? `Hide "${slide.title}"` : `Show "${slide.title}"`}
                        title={slide.enabled ? 'Hide Slide' : 'Show Slide'}
                        onClick={() =>
                          persistPresentation({
                            ...presentation,
                            slides: presentation.slides.map((s) =>
                              s.id === slide.id ? { ...s, enabled: !s.enabled } : s
                            ),
                          })
                        }
                        className="p-1.5 rounded-lg bg-[#020612] hover:bg-slate-800 border border-white/15 text-cyan-300 cursor-pointer"
                      >
                        {slide.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5" />
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label={`Replace "${slide.title}"`}
                        title="Replace Slide File"
                        onClick={() => {
                          setReplacingSlideId(slide.id);
                          replaceInputRef.current?.click();
                        }}
                        className="px-2 py-1 rounded-lg bg-[#020612] hover:bg-slate-800 border border-white/15 text-[10.5px] font-bold text-amber-300 cursor-pointer"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        aria-label={`Delete "${slide.title}"`}
                        title="Delete Slide"
                        onClick={() =>
                          persistPresentation(
                            removePresentationSlide(presentation, slide.id),
                            `Deleted slide "${slide.title}"`
                          )
                        }
                        className="p-1.5 rounded-lg bg-red-950/60 hover:bg-red-900/70 border border-red-500/35 text-red-300 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
