import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronLeft,
  ChevronRight,
  Eye,
  EyeOff,
  FileImage,
  FileSpreadsheet,
  FolderOpen,
  ImagePlus,
  Layers,
  Pause,
  Play,
  Presentation,
  RefreshCw,
  Repeat,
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
import type { MasjidConfig } from '../utils/prayerLogic';
import {
  DEFAULT_PRESENTATION_CONFIG,
  getEffectivePresentationSlideCount,
  getNextPresentationSlideIndex,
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

interface MobilePresentationPanelProps {
  cfg: MasjidConfig;
  masjidId?: string;
  customSyncUrl?: string;
  onSyncPresentationToTv: (nextCfg: MasjidConfig, toastMessage?: string) => Promise<void>;
  showToast: (msg: string) => void;
}

export const MobilePresentationPanel: React.FC<MobilePresentationPanelProps> = ({
  cfg,
  masjidId,
  customSyncUrl,
  onSyncPresentationToTv,
  showToast,
}) => {
  const [presentation, setPresentation] = useState<PresentationConfig>(
    DEFAULT_PRESENTATION_CONFIG
  );
  const [loading, setLoading] = useState(true);
  const [importing, setImporting] = useState(false);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [lastRegularMode, setLastRegularMode] = useState<DynamicBgMode>('auto');
  const [replacingSlideId, setReplacingSlideId] = useState<string | null>(null);
  const [remoteSlideIndex, setRemoteSlideIndex] = useState<number>(
    cfg.presentationMeta?.currentSlideIndex ?? 0
  );
  const [defaultSlideEnabled, setDefaultSlideEnabled] = useState<boolean>(() =>
    typeof cfg.presentationMeta?.defaultSlideEnabled === 'boolean'
      ? cfg.presentationMeta.defaultSlideEnabled
      : loadDefaultAppSlideEnabled()
  );
  const [defaultSlideTheme, setDefaultSlideTheme] = useState<DefaultAppSlideTheme>(() =>
    cfg.presentationMeta?.defaultSlideTheme === 'emerald' ||
    cfg.presentationMeta?.defaultSlideTheme === 'cream'
      ? cfg.presentationMeta.defaultSlideTheme
      : loadDefaultAppSlideTheme()
  );

  const pptAndImageInputRef = useRef<HTMLInputElement>(null);
  const imageGalleryInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const isPresentationActive = cfg.bgMode === 'presentation';

  useEffect(() => {
    if (cfg.bgMode && cfg.bgMode !== 'presentation') {
      setLastRegularMode(cfg.bgMode);
    }
  }, [cfg.bgMode]);

  useEffect(() => {
    if (typeof cfg.presentationMeta?.currentSlideIndex === 'number') {
      setRemoteSlideIndex(Math.max(0, Math.floor(cfg.presentationMeta.currentSlideIndex)));
    }
  }, [cfg.presentationMeta?.currentSlideIndex]);

  useEffect(() => {
    if (typeof cfg.presentationMeta?.defaultSlideEnabled === 'boolean') {
      setDefaultSlideEnabled(cfg.presentationMeta.defaultSlideEnabled);
    }
    if (
      cfg.presentationMeta?.defaultSlideTheme === 'emerald' ||
      cfg.presentationMeta?.defaultSlideTheme === 'cream'
    ) {
      setDefaultSlideTheme(cfg.presentationMeta.defaultSlideTheme);
    }
  }, [cfg.presentationMeta?.defaultSlideEnabled, cfg.presentationMeta?.defaultSlideTheme]);

  useEffect(() => {
    let alive = true;
    loadPresentationConfig(customSyncUrl, masjidId).then((loaded) => {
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
  }, [customSyncUrl, masjidId]);

  const persistPresentation = async (
    nextDraft: PresentationConfig,
    options?: {
      toastText?: string;
      overrideBgMode?: DynamicBgMode;
      overrideSlideIndex?: number;
    }
  ) => {
    const normalized = normalizePresentationConfig({
      ...nextDraft,
      updatedAt: Date.now(),
    });
    setPresentation(normalized);
    const saved = await savePresentationConfig(normalized, customSyncUrl, masjidId);
    setPresentation(saved);

    const visibleAfter = getVisiblePresentationSlides(saved);
    const targetIdx =
      options?.overrideSlideIndex !== undefined
        ? options.overrideSlideIndex
        : visibleAfter.length > 0
        ? Math.min(remoteSlideIndex, visibleAfter.length - 1)
        : 0;
    setRemoteSlideIndex(Math.max(0, targetIdx));

    const nextMeta = sanitizePresentationMeta({
      ...cfg.presentationMeta,
      intervalSeconds: saved.intervalSeconds,
      transition: saved.transition,
      fitMode: saved.fitMode,
      paused: saved.paused,
      loop: saved.loop,
      activeDeckId: saved.activeDeckId,
      currentSlideIndex: Math.max(0, targetIdx),
      updatedAt: saved.updatedAt,
      defaultSlideEnabled,
      defaultSlideTheme,
    });

    const nextCfg: MasjidConfig = {
      ...cfg,
      bgMode: options?.overrideBgMode ?? cfg.bgMode,
      presentationMeta: nextMeta,
    };

    await onSyncPresentationToTv(nextCfg, options?.toastText);
    if (options?.toastText) {
      setStatusFeedback({ type: 'success', text: options.toastText });
    }
  };

  const handleToggleDefaultSlides = async () => {
    const next = !defaultSlideEnabled;
    setDefaultSlideEnabled(next);
    saveDefaultAppSlideEnabled(next);
    const nextCfg: MasjidConfig = {
      ...cfg,
      presentationMeta: sanitizePresentationMeta({
        ...cfg.presentationMeta,
        intervalSeconds: presentation.intervalSeconds,
        transition: presentation.transition,
        fitMode: presentation.fitMode,
        paused: presentation.paused,
        loop: presentation.loop,
        activeDeckId: presentation.activeDeckId,
        currentSlideIndex: 0,
        updatedAt: Date.now(),
        defaultSlideEnabled: next,
        defaultSlideTheme,
      }),
    };
    const msg = next
      ? 'Default slides turned ON on Masjid TV (5 animated Hindi slides)!'
      : 'Default slides turned OFF on Masjid TV.';
    await onSyncPresentationToTv(nextCfg, msg);
    setStatusFeedback({ type: 'success', text: msg });
  };

  const handleSelectDefaultSlideTheme = async (theme: DefaultAppSlideTheme) => {
    setDefaultSlideTheme(theme);
    saveDefaultAppSlideTheme(theme);
    const nextCfg: MasjidConfig = {
      ...cfg,
      presentationMeta: sanitizePresentationMeta({
        ...cfg.presentationMeta,
        updatedAt: Date.now(),
        defaultSlideEnabled,
        defaultSlideTheme: theme,
      }),
    };
    await onSyncPresentationToTv(
      nextCfg,
      theme === 'cream' ? 'Default slide theme set to Classic Cream.' : 'Default slide theme set to Royal Emerald.'
    );
  };

  const handleTogglePresentationMode = async () => {
    const nextBgMode: DynamicBgMode = isPresentationActive
      ? lastRegularMode
      : 'presentation';
    const visibleNow = getVisiblePresentationSlides(presentation);
    const effectiveNow = getEffectivePresentationSlideCount(visibleNow.length, defaultSlideEnabled);
    const nextCfg: MasjidConfig = {
      ...cfg,
      bgMode: nextBgMode,
      presentationMeta: sanitizePresentationMeta({
        ...cfg.presentationMeta,
        intervalSeconds: presentation.intervalSeconds,
        transition: presentation.transition,
        fitMode: presentation.fitMode,
        paused: presentation.paused,
        loop: presentation.loop,
        activeDeckId: presentation.activeDeckId,
        currentSlideIndex:
          effectiveNow > 0 ? Math.min(remoteSlideIndex, effectiveNow - 1) : 0,
        updatedAt: Date.now(),
        defaultSlideEnabled,
        defaultSlideTheme,
      }),
    };
    const msg =
      nextBgMode === 'presentation'
        ? 'Presentation Mode ON on Masjid TV (background animations off)!'
        : 'Switched Masjid TV back to regular theme.';
    await onSyncPresentationToTv(nextCfg, msg);
    setStatusFeedback({ type: 'success', text: msg });
  };

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setImporting(true);
    setStatusFeedback(null);
    try {
      const files = Array.from(fileList);
      const { slides, decks, errors } = await importPresentationFiles(files);
      if (slides.length > 0) {
        const next: PresentationConfig = {
          ...presentation,
          slides: [...presentation.slides, ...slides],
          decks: [...presentation.decks, ...decks],
        };
        const msg = `Uploaded ${slides.length} slide${slides.length === 1 ? '' : 's'} from ${decks.length} file${decks.length === 1 ? '' : 's'} & synced to TV!`;
        await persistPresentation(next, { toastText: msg });
      }
      if (errors.length > 0) {
        setStatusFeedback({ type: 'error', text: errors.join(' | ') });
        showToast(errors[0]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to upload selected file(s).';
      setStatusFeedback({ type: 'error', text: msg });
      showToast(msg);
    } finally {
      setImporting(false);
      if (pptAndImageInputRef.current) pptAndImageInputRef.current.value = '';
      if (imageGalleryInputRef.current) imageGalleryInputRef.current.value = '';
    }
  };

  const handleReplaceFile = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0 || !replacingSlideId) return;
    setImporting(true);
    try {
      const { slides, errors } = await importPresentationFiles([fileList[0]]);
      if (slides.length > 0) {
        const nextSlides = replacePresentationSlide(
          presentation.slides,
          replacingSlideId,
          slides[0]
        );
        await persistPresentation(
          { ...presentation, slides: nextSlides },
          { toastText: `Replaced slide with "${slides[0].title}"` }
        );
      } else if (errors.length > 0) {
        setStatusFeedback({ type: 'error', text: errors[0] });
        showToast(errors[0]);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to replace slide.';
      setStatusFeedback({ type: 'error', text: msg });
      showToast(msg);
    } finally {
      setImporting(false);
      setReplacingSlideId(null);
      if (replaceInputRef.current) replaceInputRef.current.value = '';
    }
  };

  const handleLoadSamples = async () => {
    setImporting(true);
    try {
      const { slides, deck } = generateSampleMasjidSlides();
      await persistPresentation(
        {
          ...presentation,
          slides: [...presentation.slides, ...slides],
          decks: [...presentation.decks, deck],
        },
        { toastText: 'Loaded 3 sample 16:9 Masjid slides & synced!' }
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to load sample slides.';
      setStatusFeedback({ type: 'error', text: msg });
      showToast(msg);
    } finally {
      setImporting(false);
    }
  };

  const handleStepSlide = async (delta: -1 | 1) => {
    const visible = getVisiblePresentationSlides(presentation);
    const total = getEffectivePresentationSlideCount(visible.length, defaultSlideEnabled);
    if (total <= 1) return;
    const nextIdx = getNextPresentationSlideIndex(
      remoteSlideIndex,
      total,
      delta,
      presentation.loop
    );
    await persistPresentation(presentation, {
      overrideSlideIndex: nextIdx,
      toastText: `TV jumped to Slide ${nextIdx + 1} of ${total}`,
    });
  };

  const handleStepInterval = async (deltaSec: number) => {
    const clamped = Math.min(120, Math.max(4, presentation.intervalSeconds + deltaSec));
    if (clamped === presentation.intervalSeconds) return;
    await persistPresentation({ ...presentation, intervalSeconds: clamped });
  };

  const visibleSlides = getVisiblePresentationSlides(presentation);
  const effectiveSlideCount = getEffectivePresentationSlideCount(
    visibleSlides.length,
    defaultSlideEnabled
  );
  const filteredSlides = presentation.activeDeckId
    ? presentation.slides.filter((s) => s.deckId === presentation.activeDeckId)
    : presentation.slides;
  const safeRemoteIndex =
    effectiveSlideCount > 0
      ? ((remoteSlideIndex % effectiveSlideCount) + effectiveSlideCount) % effectiveSlideCount
      : 0;
  const activePreviewSlide =
    !defaultSlideEnabled && visibleSlides[safeRemoteIndex]
      ? visibleSlides[safeRemoteIndex]
      : defaultSlideEnabled && safeRemoteIndex >= 5
      ? visibleSlides[safeRemoteIndex - 5] || null
      : null;

  return (
    <div className="space-y-4" data-testid="mobile-presentation-panel">
      {/* Visually Hidden (sr-only, never display:none) File Inputs for reliable Android WebView & Mobile Browser file picking */}
      <input
        id="mobile-presentation-ppt-input"
        ref={pptAndImageInputRef}
        type="file"
        multiple
        accept="*/*"
        disabled={importing}
        onChange={(e) => handleFilesSelected(e.target.files)}
        data-testid="mobile-presentation-file-input"
        className="sr-only"
      />
      <input
        id="mobile-presentation-gallery-input"
        ref={imageGalleryInputRef}
        type="file"
        multiple
        accept="image/*"
        disabled={importing}
        onChange={(e) => handleFilesSelected(e.target.files)}
        data-testid="mobile-presentation-image-input"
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

      {/* 1. TV Presentation Mode Live Toggle Card */}
      <div className="bg-[#05271f] border border-[#14584b] rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-400/40 flex items-center justify-center text-amber-300 shrink-0">
              <Presentation className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-white leading-tight">
                Presentation Mode (PPT &amp; Images)
              </h2>
              <p className="text-[11px] text-[#a8c4bb] mt-0.5 leading-snug">
                Display PowerPoint decks or posters on Masjid TV with static backdrop (all background animations off) &amp; live prayer timings.
              </p>
            </div>
          </div>
          <span
            data-testid="mobile-presentation-status-badge"
            className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider shrink-0 border ${
              isPresentationActive
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
                : 'bg-[#04231c] text-[#a8c4bb] border-[#14584b]'
            }`}
          >
            {isPresentationActive ? 'Live on TV' : 'Off'}
          </span>
        </div>

        <button
          type="button"
          data-testid="mobile-toggle-presentation-mode-btn"
          onClick={handleTogglePresentationMode}
          className={`w-full min-h-[48px] px-4 py-2.5 rounded-xl font-black text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer shadow-md touch-manipulation ${
            isPresentationActive
              ? 'bg-emerald-400 hover:bg-emerald-300 text-[#022118] border border-emerald-200'
              : 'bg-amber-400 hover:bg-amber-300 text-[#2a1c00] border border-amber-200'
          }`}
        >
          {isPresentationActive ? (
            <>
              <Check className="w-4 h-4 stroke-[2.6]" />
              <span>Presentation Mode Active • Tap to Return to Regular TV</span>
            </>
          ) : (
            <>
              <Tv className="w-4 h-4 stroke-[2.3]" />
              <span>Activate Presentation Mode on Masjid TV</span>
            </>
          )}
        </button>

        {statusFeedback && (
          <div
            data-testid="mobile-presentation-status-banner"
            className={`rounded-xl px-3 py-2 text-[11.5px] font-semibold border flex items-center justify-between gap-2 ${
              statusFeedback.type === 'success'
                ? 'bg-emerald-950/70 border-emerald-500/45 text-emerald-200'
                : 'bg-red-950/70 border-red-500/45 text-red-200'
            }`}
          >
            <span className="leading-snug">{statusFeedback.text}</span>
            <button
              type="button"
              aria-label="Dismiss feedback"
              onClick={() => setStatusFeedback(null)}
              className="text-white/75 hover:text-white px-1 cursor-pointer shrink-0"
            >
              ✕
            </button>
          </div>
        )}
      </div>

      {/* 1b. Built-in Default Animated Slides Toggle Card (works without uploading anything) */}
      <div
        data-testid="mobile-default-slides-card"
        className="bg-[#05271f] border border-[#14584b] rounded-2xl p-4 shadow-lg space-y-3"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-xs sm:text-sm font-extrabold text-amber-300 leading-tight">
              Default Slides — जामा मस्जिद ऐप (5 Slides)
            </h3>
            <p className="text-[11px] text-[#a8c4bb] mt-0.5 leading-snug">
              {defaultSlideEnabled
                ? 'Active on TV automatically without uploading anything (Slides #1–#5).'
                : 'Turned off — only uploaded slides will play on TV.'}
            </p>
          </div>
          <button
            type="button"
            data-testid="mobile-toggle-default-slides-btn"
            aria-pressed={defaultSlideEnabled}
            onClick={handleToggleDefaultSlides}
            className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-extrabold flex items-center gap-1.5 shrink-0 cursor-pointer border transition touch-manipulation ${
              defaultSlideEnabled
                ? 'bg-emerald-400 text-[#022118] border-emerald-200'
                : 'bg-[#04231c] text-[#cbd5e1] border-[#14584b]'
            }`}
          >
            {defaultSlideEnabled ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{defaultSlideEnabled ? 'ON' : 'OFF'}</span>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Default slide background theme">
          <button
            type="button"
            data-testid="mobile-default-theme-cream-btn"
            aria-pressed={defaultSlideTheme === 'cream'}
            onClick={() => handleSelectDefaultSlideTheme('cream')}
            className={`min-h-[38px] rounded-xl text-xs font-extrabold cursor-pointer border transition touch-manipulation ${
              defaultSlideTheme === 'cream'
                ? 'bg-[#FBF8F1] text-[#0B4A34] border-[#C3942A]'
                : 'bg-[#04231c] text-[#d0e6df] border-[#14584b]'
            }`}
          >
            Classic Cream
          </button>
          <button
            type="button"
            data-testid="mobile-default-theme-emerald-btn"
            aria-pressed={defaultSlideTheme === 'emerald'}
            onClick={() => handleSelectDefaultSlideTheme('emerald')}
            className={`min-h-[38px] rounded-xl text-xs font-extrabold cursor-pointer border transition touch-manipulation ${
              defaultSlideTheme === 'emerald'
                ? 'bg-[#0B4A34] text-[#F6E7BD] border-[#E3B954]/70'
                : 'bg-[#04231c] text-[#d0e6df] border-[#14584b]'
            }`}
          >
            Royal Emerald
          </button>
        </div>
      </div>

      {/* 2. Upload PPT / PPTX / Images from Mobile */}
      <div className="bg-[#05271f] border border-[#14584b] rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Upload className="w-4 h-4 text-amber-300" />
            <h3 className="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wide">
              Upload PPT or Images
            </h3>
          </div>
          <span className="text-[11px] font-semibold text-[#a8c4bb]">
            Any Image (Auto-HD) • .PPTX, .PPT
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          <label
            htmlFor="mobile-presentation-ppt-input"
            role="button"
            tabIndex={importing ? -1 : 0}
            aria-disabled={importing}
            onKeyDown={(e) => {
              if (!importing && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                pptAndImageInputRef.current?.click();
              }
            }}
            data-testid="mobile-upload-ppt-btn"
            className={`min-h-[48px] px-3.5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-[#2a1c00] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition touch-manipulation shadow-sm select-none ${
              importing ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            {importing ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <FolderOpen className="w-4 h-4" />
            )}
            <span>{importing ? 'Converting Slides...' : 'Upload PPT / PPTX / Files'}</span>
          </label>

          <label
            htmlFor="mobile-presentation-gallery-input"
            role="button"
            tabIndex={importing ? -1 : 0}
            aria-disabled={importing}
            onKeyDown={(e) => {
              if (!importing && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                imageGalleryInputRef.current?.click();
              }
            }}
            data-testid="mobile-upload-image-btn"
            className={`min-h-[48px] px-3.5 py-2.5 rounded-xl bg-[#07302a] hover:bg-[#0d4a40] border border-[#1f7564] text-[#e2ece9] font-extrabold text-xs flex items-center justify-center gap-2 cursor-pointer transition touch-manipulation select-none ${
              importing ? 'opacity-50 pointer-events-none' : ''
            }`}
          >
            <ImagePlus className="w-4 h-4 text-emerald-300" />
            <span>Pick Images from Gallery</span>
          </label>
        </div>

        <button
          type="button"
          disabled={importing}
          data-testid="mobile-load-sample-slides-btn"
          onClick={handleLoadSamples}
          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-[#d0e6df] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition disabled:opacity-50 touch-manipulation"
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
          <span>Load 3 Sample 16:9 Masjid Slides</span>
        </button>
      </div>

      {/* 3. Live TV Remote Playback Controls & Slideshow Options */}
      <div className="bg-[#05271f] border border-[#14584b] rounded-2xl p-4 shadow-lg space-y-4">
        <div className="flex items-center justify-between gap-2 border-b border-[#14584b]/70 pb-2.5">
          <div>
            <h3 className="text-xs sm:text-sm font-extrabold text-amber-300 uppercase tracking-wide">
              Playback &amp; Display Settings
            </h3>
            <p className="text-[11px] text-[#a8c4bb]">
              {effectiveSlideCount > 0 && activePreviewSlide
                ? `Slide ${safeRemoteIndex + 1} of ${effectiveSlideCount}: ${activePreviewSlide.title}`
                : effectiveSlideCount > 0 && defaultSlideEnabled
                ? `Slide ${safeRemoteIndex + 1} of ${effectiveSlideCount}: जामा मस्जिद ऐप (Default)`
                : 'Default slides are off — turn them on above or upload slides'}
            </p>
          </div>
          <span
            data-testid="mobile-presentation-active-count"
            className="px-2 py-1 rounded-lg bg-[#04231c] border border-[#14584b] text-[11px] font-mono font-bold text-emerald-300 shrink-0"
          >
            {effectiveSlideCount} active
          </span>
        </div>

        {/* Remote Prev / Play-Pause / Next / Loop Buttons */}
        <div className="grid grid-cols-4 gap-1.5">
          <button
            type="button"
            disabled={effectiveSlideCount <= 1}
            data-testid="mobile-pres-prev-btn"
            onClick={() => handleStepSlide(-1)}
            className="min-h-[44px] px-1 rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-[#e2ece9] font-bold text-[11px] sm:text-xs whitespace-nowrap flex items-center justify-center gap-0.5 cursor-pointer disabled:opacity-40 touch-manipulation"
          >
            <ChevronLeft className="w-3.5 h-3.5 shrink-0" />
            <span>Prev</span>
          </button>

          <button
            type="button"
            data-testid="mobile-pres-pause-btn"
            onClick={() =>
              persistPresentation(
                { ...presentation, paused: !presentation.paused },
                { toastText: presentation.paused ? 'Slideshow playing on TV' : 'Slideshow paused on TV' }
              )
            }
            className={`min-h-[44px] px-1 rounded-xl font-extrabold text-[11px] sm:text-xs whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer touch-manipulation border ${
              presentation.paused
                ? 'bg-amber-400 text-[#2a1c00] border-amber-200'
                : 'bg-emerald-500/20 text-emerald-300 border-emerald-400/50'
            }`}
          >
            {presentation.paused ? (
              <>
                <Play className="w-3.5 h-3.5 shrink-0" />
                <span>Paused</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 shrink-0" />
                <span>Playing</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={effectiveSlideCount <= 1}
            data-testid="mobile-pres-next-btn"
            onClick={() => handleStepSlide(1)}
            className="min-h-[44px] px-1 rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-[#e2ece9] font-bold text-[11px] sm:text-xs whitespace-nowrap flex items-center justify-center gap-0.5 cursor-pointer disabled:opacity-40 touch-manipulation"
          >
            <span>Next</span>
            <ChevronRight className="w-3.5 h-3.5 shrink-0" />
          </button>

          <button
            type="button"
            data-testid="mobile-pres-loop-btn"
            onClick={() =>
              persistPresentation(
                { ...presentation, loop: !presentation.loop },
                { toastText: presentation.loop ? 'Loop disabled' : 'Continuous loop enabled' }
              )
            }
            className={`min-h-[44px] px-1 rounded-xl font-bold text-[11px] sm:text-xs whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer touch-manipulation border ${
              presentation.loop
                ? 'bg-[#07302a] text-amber-300 border-amber-400/50'
                : 'bg-[#04231c] text-[#9bb8af] border-[#14584b]'
            }`}
          >
            <Repeat className="w-3 h-3 shrink-0" />
            <span>{presentation.loop ? 'Loop On' : 'Loop Off'}</span>
          </button>
        </div>

        {/* Auto-Advance Interval Presets + Custom Stepper */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-[#e2ece9]">Auto-Advance Duration</span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                aria-label="Decrease slide interval"
                onClick={() => handleStepInterval(-1)}
                className="w-8 h-8 rounded-lg bg-[#04231c] border border-[#14584b] text-white font-black text-sm flex items-center justify-center cursor-pointer active:bg-amber-400 active:text-black touch-manipulation"
              >
                −
              </button>
              <span
                data-testid="mobile-pres-interval-value"
                className="min-w-[54px] text-center font-mono font-extrabold text-amber-300"
              >
                {presentation.intervalSeconds}s
              </span>
              <button
                type="button"
                aria-label="Increase slide interval"
                onClick={() => handleStepInterval(1)}
                className="w-8 h-8 rounded-lg bg-[#04231c] border border-[#14584b] text-white font-black text-sm flex items-center justify-center cursor-pointer active:bg-amber-400 active:text-black touch-manipulation"
              >
                +
              </button>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-1.5">
            {[5, 10, 12, 20, 30].map((sec) => (
              <button
                key={sec}
                type="button"
                data-testid={`mobile-pres-interval-${sec}`}
                onClick={() =>
                  persistPresentation({ ...presentation, intervalSeconds: sec })
                }
                className={`min-h-[38px] rounded-xl text-xs font-extrabold cursor-pointer transition touch-manipulation ${
                  presentation.intervalSeconds === sec
                    ? 'bg-amber-400 text-[#2a1c00] shadow-sm'
                    : 'bg-[#04231c] text-[#d0e6df] border border-[#14584b] hover:bg-[#08382d]'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>

        {/* Slide Transition Effect */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-[#e2ece9]">
            Slide Transition Effect
          </span>
          <div className="grid grid-cols-3 gap-2">
            {(['fade', 'slide', 'zoom'] as PresentationTransition[]).map((tr) => (
              <button
                key={tr}
                type="button"
                data-testid={`mobile-pres-transition-${tr}`}
                onClick={() =>
                  persistPresentation(
                    { ...presentation, transition: tr },
                    { toastText: `Transition set to ${tr}` }
                  )
                }
                className={`min-h-[40px] rounded-xl text-xs font-extrabold capitalize cursor-pointer transition touch-manipulation ${
                  presentation.transition === tr
                    ? 'bg-amber-400 text-[#2a1c00] shadow-sm'
                    : 'bg-[#04231c] text-[#d0e6df] border border-[#14584b] hover:bg-[#08382d]'
                }`}
              >
                {tr}
              </button>
            ))}
          </div>
        </div>

        {/* 16:9 Aspect Scaling */}
        <div className="space-y-1.5">
          <span className="block text-xs font-bold text-[#e2ece9]">
            16:9 TV Screen Fit (Distortion Protection)
          </span>
          <div className="grid grid-cols-2 gap-2">
            {(
              [
                { id: 'contain', label: 'No Crop (Contain)' },
                { id: 'cover', label: 'Full Frame (Cover)' },
              ] as { id: PresentationFitMode; label: string }[]
            ).map((fm) => (
              <button
                key={fm.id}
                type="button"
                data-testid={`mobile-pres-fit-${fm.id}`}
                onClick={() =>
                  persistPresentation(
                    { ...presentation, fitMode: fm.id },
                    { toastText: `Fit mode set to ${fm.label}` }
                  )
                }
                className={`min-h-[42px] px-2.5 rounded-xl text-xs font-extrabold cursor-pointer transition touch-manipulation ${
                  presentation.fitMode === fm.id
                    ? 'bg-emerald-400 text-[#022118] shadow-sm'
                    : 'bg-[#04231c] text-[#d0e6df] border border-[#14584b] hover:bg-[#08382d]'
                }`}
              >
                {fm.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Uploaded Files / Decks Filter & Clear All */}
      <div className="bg-[#05271f] border border-[#14584b] rounded-2xl p-4 shadow-lg space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-emerald-300" />
            <h3 className="text-xs sm:text-sm font-extrabold text-white">
              Uploaded Decks ({presentation.decks.length})
            </h3>
          </div>

          {presentation.slides.length > 0 && (
            confirmClearAll ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  data-testid="mobile-pres-confirm-clear-btn"
                  onClick={async () => {
                    setConfirmClearAll(false);
                    await persistPresentation(
                      { ...DEFAULT_PRESENTATION_CONFIG },
                      { toastText: 'Cleared all presentation slides.' }
                    );
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-600 text-white text-[11px] font-black cursor-pointer"
                >
                  Confirm Clear
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClearAll(false)}
                  className="px-2 py-1 rounded-lg bg-[#04231c] border border-[#14584b] text-[#cbd5e1] text-[11px] font-bold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                data-testid="mobile-pres-clear-all-btn"
                onClick={() => setConfirmClearAll(true)}
                className="text-[11px] font-bold text-red-300 hover:text-red-200 flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Clear All</span>
              </button>
            )
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => persistPresentation({ ...presentation, activeDeckId: null })}
            className={`min-h-[36px] px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer transition touch-manipulation ${
              !presentation.activeDeckId
                ? 'bg-amber-400 text-[#2a1c00]'
                : 'bg-[#04231c] text-[#d0e6df] border border-[#14584b]'
            }`}
          >
            All Slides ({presentation.slides.length})
          </button>

          {presentation.decks.map((deck) => {
            const selected = presentation.activeDeckId === deck.id;
            return (
              <div
                key={deck.id}
                className={`inline-flex items-center gap-1 rounded-xl border pr-1.5 ${
                  selected
                    ? 'bg-emerald-400 text-[#022118] border-emerald-200'
                    : 'bg-[#04231c] text-[#e2ece9] border-[#14584b]'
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
                  className="min-h-[36px] px-2.5 py-1 text-xs font-bold flex items-center gap-1.5 cursor-pointer touch-manipulation"
                >
                  {deck.sourceType === 'image' ? (
                    <FileImage className="w-3.5 h-3.5 shrink-0" />
                  ) : (
                    <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span className="max-w-[130px] truncate">{deck.name}</span>
                  <span className="opacity-80">({deck.slideCount})</span>
                </button>
                <button
                  type="button"
                  aria-label={`Delete deck ${deck.name}`}
                  onClick={() =>
                    persistPresentation(removePresentationDeck(presentation, deck.id), {
                      toastText: `Removed deck "${deck.name}"`,
                    })
                  }
                  className="p-1.5 rounded-lg hover:bg-black/20 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      </div>

      {/* 5. Slide Management Cards */}
      {loading ? (
        <div className="bg-[#05271f] border border-[#14584b] rounded-2xl p-8 text-center text-xs text-[#a8c4bb]">
          Loading saved slides...
        </div>
      ) : filteredSlides.length === 0 ? (
        <div className="bg-[#05271f] border border-[#14584b] rounded-2xl p-8 text-center space-y-2.5">
          <Presentation className="w-9 h-9 text-amber-300 mx-auto opacity-85" />
          <div className="text-sm font-extrabold text-white">
            {defaultSlideEnabled
              ? 'Default Slides Active (जामा मस्जिद ऐप)'
              : 'Default Slides Turned Off'}
          </div>
          <p className="text-xs text-[#a8c4bb] max-w-sm mx-auto leading-relaxed">
            {defaultSlideEnabled ? (
              <>
                The animated 5-slide Hindi <strong>जामा मस्जिद ऐप</strong> deck plays automatically on TV Presentation Mode without uploading anything. You can turn it off above anytime.
              </>
            ) : (
              <>
                Turn <strong>Default Slides</strong> back ON above, or upload custom slides to display on TV.
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-3" data-testid="mobile-presentation-slide-list">
          {filteredSlides.map((slide, idx) => (
            <div
              key={slide.id}
              data-testid={`mobile-slide-card-${idx}`}
              className={`rounded-2xl border p-3 space-y-2.5 transition ${
                slide.enabled
                  ? 'bg-[#05271f] border-[#14584b]'
                  : 'bg-[#031b15] border-[#14584b]/50 opacity-65'
              }`}
            >
              <div className="aspect-video w-full rounded-xl bg-[#020c09] border border-[#14584b]/80 overflow-hidden relative flex items-center justify-center">
                <img
                  src={resolvePresentationAssetUrl(slide.imageDataUrl, customSyncUrl)}
                  alt={slide.title}
                  className={`w-full h-full ${
                    presentation.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                  }`}
                />
                <span className="absolute top-2 left-2 text-[10px] font-mono font-bold bg-black/75 text-white px-2 py-0.5 rounded-md border border-white/15">
                  #{idx + 1} • {slide.sourceType.toUpperCase()}
                </span>
                {!slide.enabled && (
                  <span className="absolute top-2 right-2 text-[10px] font-extrabold bg-amber-400 text-[#2a1c00] px-2 py-0.5 rounded-md">
                    Hidden
                  </span>
                )}
              </div>

              <div className="space-y-2">
                <div className="min-w-0">
                  <div className="text-xs font-extrabold text-white truncate">
                    {slide.title}
                  </div>
                  <div className="text-[10.5px] text-[#a8c4bb] truncate">
                    {slide.subtitle ? `${slide.deckName} • ${slide.subtitle}` : slide.deckName}
                  </div>
                </div>

                <div className="grid grid-cols-5 gap-1.5">
                  <button
                    type="button"
                    aria-label={`Move "${slide.title}" earlier`}
                    onClick={() =>
                      persistPresentation({
                        ...presentation,
                        slides: movePresentationSlide(presentation.slides, slide.id, 'up'),
                      })
                    }
                    className="min-h-[40px] rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-[#e2ece9] flex items-center justify-center cursor-pointer touch-manipulation"
                  >
                    <ArrowUp className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    aria-label={`Move "${slide.title}" later`}
                    onClick={() =>
                      persistPresentation({
                        ...presentation,
                        slides: movePresentationSlide(presentation.slides, slide.id, 'down'),
                      })
                    }
                    className="min-h-[40px] rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-[#e2ece9] flex items-center justify-center cursor-pointer touch-manipulation"
                  >
                    <ArrowDown className="w-4 h-4" />
                  </button>

                  <button
                    type="button"
                    aria-label={slide.enabled ? `Hide "${slide.title}"` : `Show "${slide.title}"`}
                    onClick={() =>
                      persistPresentation({
                        ...presentation,
                        slides: presentation.slides.map((s) =>
                          s.id === slide.id ? { ...s, enabled: !s.enabled } : s
                        ),
                      })
                    }
                    className="min-h-[40px] rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-emerald-300 flex items-center justify-center cursor-pointer touch-manipulation"
                  >
                    {slide.enabled ? (
                      <Eye className="w-4 h-4" />
                    ) : (
                      <EyeOff className="w-4 h-4 text-amber-300" />
                    )}
                  </button>

                  <button
                    type="button"
                    aria-label={`Replace "${slide.title}"`}
                    onClick={() => {
                      setReplacingSlideId(slide.id);
                      replaceInputRef.current?.click();
                    }}
                    className="min-h-[40px] rounded-xl bg-[#04231c] hover:bg-[#08382d] border border-[#14584b] text-[11px] font-extrabold text-amber-300 flex items-center justify-center cursor-pointer touch-manipulation"
                  >
                    Replace
                  </button>

                  <button
                    type="button"
                    aria-label={`Delete "${slide.title}"`}
                    onClick={() =>
                      persistPresentation(removePresentationSlide(presentation, slide.id), {
                        toastText: `Deleted slide "${slide.title}"`,
                      })
                    }
                    className="min-h-[40px] rounded-xl bg-red-950/65 hover:bg-red-900/75 border border-red-500/40 text-red-300 flex items-center justify-center cursor-pointer touch-manipulation"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
