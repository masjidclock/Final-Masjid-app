import React, { useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Presentation,
  Tv,
} from 'lucide-react';
import type {
  PresentationCardPalette,
  PresentationConfig,
} from '../types/presentation';
import {
  fmt12,
  formatHindiRoza,
  type DailySehriIftarInfo,
  type MasjidConfig,
  type WeatherData,
} from '../utils/prayerLogic';
import {
  formatDigitalClockParts,
  getVisiblePresentationSlides,
  resolvePresentationSlideSlot,
} from '../utils/presentation';
import { resolvePresentationAssetUrl } from '../utils/presentationStorage';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import type { WeatherCondition } from './MasjidThemePack';
import { SunriseIcon, SunsetIcon, WeatherConditionGlyph } from './TvIcons';
import {
  APP_PROMO_SLIDE_COUNT,
  APP_PROMO_SLIDE_META,
  APP_SLIDE_W,
  AppPromoSlideStage,
} from './AppPromoSlideStage';

interface PresentationViewProps {
  cfg: MasjidConfig;
  presentation: PresentationConfig;
  slideIndex: number;
  istDate: Date;
  sunrise: string;
  sunset: string;
  weather: WeatherData | null;
  weatherCondition: WeatherCondition;
  weatherLabel: string;
  displayedTempC: number;
  currentIndex: number;
  nextIndex: number;
  useJumah: boolean;
  nextClockEvent: {
    prayer: { name: string; en: string; adhan: string; jamaat: string };
    seconds: number;
    type: 'ATHAN' | 'JAMAAT';
    timeStr: string;
  };
  sehriIftar: DailySehriIftarInfo;
  activeCardPalette: PresentationCardPalette;
  cardBgStyle: React.CSSProperties;
  nextCardBgStyle: React.CSSProperties;
  currentCardBgStyle: React.CSSProperties;
  onPrevSlide: () => void;
  onNextSlide: () => void;
  onTogglePause: () => void;
  onExitPresentationMode: () => void;
  onOpenStudio?: () => void;
  includeDefaultAppSlides?: boolean;
  defaultAppSlideTheme?: 'cream' | 'emerald';
  onToggleDefaultSlides?: () => void;
}

function formatHMS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s
    .toString()
    .padStart(2, '0')}`;
}

export const PresentationView: React.FC<PresentationViewProps> = React.memo(({
  cfg,
  presentation,
  slideIndex,
  istDate,
  sunrise,
  sunset,
  weather,
  weatherCondition,
  weatherLabel,
  displayedTempC,
  currentIndex,
  nextIndex,
  useJumah,
  nextClockEvent,
  sehriIftar,
  activeCardPalette,
  cardBgStyle,
  nextCardBgStyle,
  currentCardBgStyle,
  onPrevSlide,
  onNextSlide,
  onTogglePause,
  onExitPresentationMode,
  onOpenStudio,
  includeDefaultAppSlides = true,
  defaultAppSlideTheme = 'cream',
  onToggleDefaultSlides,
}) => {
  const visibleSlides = getVisiblePresentationSlides(presentation);
  const uploadedTotalSlides = visibleSlides.length;
  const slot = resolvePresentationSlideSlot(
    slideIndex,
    uploadedTotalSlides,
    includeDefaultAppSlides
  );
  const totalSlides = slot.totalSlides;
  const safeIndex = slot.safeIndex;
  const usingDefaultAppSlides = slot.kind === 'default';
  const currentSlide = slot.kind === 'uploaded' ? visibleSlides[slot.uploadedIndex] : null;
  const nextSlot =
    totalSlides > 1
      ? resolvePresentationSlideSlot(safeIndex + 1, uploadedTotalSlides, includeDefaultAppSlides)
      : null;
  const nextSlide = nextSlot?.kind === 'uploaded' ? visibleSlides[nextSlot.uploadedIndex] : null;
  const defaultSlideIndex = slot.kind === 'default' ? slot.defaultIndex : 0;
  const defaultSlideMeta = APP_PROMO_SLIDE_META[defaultSlideIndex % APP_PROMO_SLIDE_COUNT];
  const tvStageScale = 704 / APP_SLIDE_W;

  // Lightweight Android TV memory optimization: preload only the immediate next slide
  useEffect(() => {
    if (!nextSlide?.imageDataUrl) return;
    const preloader = new Image();
    preloader.decoding = 'async';
    preloader.src = resolvePresentationAssetUrl(nextSlide.imageDataUrl);
  }, [nextSlide?.imageDataUrl]);

  const { digits: digitalClockDigits, period: digitalClockPeriod } =
    formatDigitalClockParts(istDate);

  const bottomCards = [
    ...cfg.prayers.map((p, idx) => ({ item: p, isJumahCard: false, idx })),
    { item: cfg.jumah, isJumahCard: true, idx: 5 },
  ];

  const transitionAnimClass =
    presentation.transition === 'slide'
      ? 'animate-[presSlideIn_420ms_cubic-bezier(0.22,1,0.36,1)]'
      : presentation.transition === 'zoom'
      ? 'animate-[presZoomIn_420ms_cubic-bezier(0.22,1,0.36,1)]'
      : 'animate-[presFadeIn_420ms_ease-out]';

  const isEn = cfg.language === 'en';
  const sunriseFmt = fmt12(sunrise);
  const sunsetFmt = fmt12(sunset);
  const nextEventFmt = fmt12(nextClockEvent.timeStr);
  const sehriEndFmt = sehriIftar.sehriEnd ? fmt12(sehriIftar.sehriEnd) : null;
  const iftarFmt = sehriIftar.iftar ? fmt12(sehriIftar.iftar) : null;

  return (
    <div
      data-testid="presentation-mode-view"
      className={`w-full h-full flex flex-col justify-between px-[10px] pt-[10px] ${
        cfg.annEnabled ? 'pb-[39px]' : 'pb-[10px]'
      }`}
    >
      <style>{`
        @keyframes presFadeIn {
          from { opacity: 0.25; }
          to { opacity: 1; }
        }
        @keyframes presSlideIn {
          from { opacity: 0.2; transform: translate3d(26px, 0, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes presZoomIn {
          from { opacity: 0.2; transform: scale3d(0.965, 0.965, 1); }
          to { opacity: 1; transform: scale3d(1, 1, 1); }
        }
        @keyframes presBarProgress {
          from { transform: scaleX(0); }
          to { transform: scaleX(1); }
        }
      `}</style>

      {/* Main Split: Enlarged Bezel-Free 16:9 Presentation Stage (704x396) + Masjid Telemetry Column */}
      <div className="h-[396px] flex items-stretch gap-[10px] shrink-0">
        {/* Left: Bezel-Free 16:9 Presentation Display Stage (704 x 396 exact 16:9) */}
        <section
          style={{ width: '704px', height: '396px', borderRadius: '12px' }}
          className="relative bg-[#040B0E] overflow-hidden flex items-center justify-center shrink-0 shadow-2xl group border border-white/10"
          aria-label="Presentation Slide Viewport"
        >
          {currentSlide ? (
            <>
              {presentation.fitMode !== 'cover' &&
                (isAndroidTvWebViewRuntime() ? (
                  <div
                    aria-hidden="true"
                    style={{
                      background:
                        'radial-gradient(ellipse at center, rgba(16, 42, 54, 0.55) 0%, rgba(4, 11, 14, 0.96) 80%)',
                    }}
                    className="absolute inset-0 w-full h-full pointer-events-none select-none"
                  />
                ) : (
                  <img
                    key={`bg-${currentSlide.id}-${safeIndex}`}
                    src={resolvePresentationAssetUrl(currentSlide.imageDataUrl)}
                    alt=""
                    aria-hidden="true"
                    decoding="async"
                    className="absolute inset-0 w-full h-full object-cover scale-110 blur-xl opacity-30 pointer-events-none select-none"
                  />
                ))}
              <img
                key={`${currentSlide.id}-${safeIndex}`}
                src={resolvePresentationAssetUrl(currentSlide.imageDataUrl)}
                alt={currentSlide.title}
                decoding="async"
                data-testid="presentation-active-slide-img"
                style={
                  isAndroidTvWebViewRuntime()
                    ? { backfaceVisibility: 'hidden' }
                    : { willChange: 'transform, opacity', backfaceVisibility: 'hidden' }
                }
                className={`relative z-10 w-full h-full select-none ${
                  presentation.fitMode === 'cover' ? 'object-cover' : 'object-contain'
                } ${transitionAnimClass}`}
              />
              {!presentation.paused && totalSlides > 1 && (
                <div className="absolute bottom-0 inset-x-0 h-[2.5px] bg-white/10 pointer-events-none overflow-hidden">
                  <div
                    key={`${currentSlide.id}-${safeIndex}-${presentation.intervalSeconds}`}
                    style={{
                      backgroundColor: activeCardPalette.accentColor,
                      transformOrigin: 'left center',
                      willChange: 'transform',
                      animation: `presBarProgress ${presentation.intervalSeconds}s linear forwards`,
                    }}
                    className="w-full h-full"
                  />
                </div>
              )}
            </>
          ) : slot.kind === 'empty' ? (
            <div
              data-testid="presentation-default-slides-off"
              className="w-full h-full flex flex-col items-center justify-center text-center px-8 gap-3 bg-[#061519]"
            >
              <Presentation
                style={{ color: activeCardPalette.accentColor }}
                className="w-10 h-10 opacity-75"
              />
              <div className="space-y-1">
                <h3 className="text-base font-extrabold text-white">
                  Default Slides Are Turned Off
                </h3>
                <p className="text-xs text-[#C2D3CC] max-w-md leading-relaxed">
                  Turn on the built-in animated <strong>जामा मस्जिद ऐप</strong> slides, or upload custom slides from Presentation Studio / Mobile App.
                </p>
              </div>
              <div className="flex items-center gap-2 pt-1">
                {onToggleDefaultSlides && (
                  <button
                    type="button"
                    data-testid="tv-enable-default-slides-btn"
                    onClick={onToggleDefaultSlides}
                    className="px-3.5 py-1.5 rounded-lg bg-[#E3B954] hover:bg-amber-400 text-stone-950 text-xs font-extrabold cursor-pointer transition"
                  >
                    Turn Default Slides On
                  </button>
                )}
                <button
                  type="button"
                  onClick={onExitPresentationMode}
                  className="px-3.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-bold cursor-pointer transition border border-white/15"
                >
                  Return to Regular TV
                </button>
              </div>
            </div>
          ) : (
            <div
              data-testid="presentation-default-app-slide"
              className="relative w-full h-full flex items-center justify-center"
            >
              <AppPromoSlideStage
                slideIndex={defaultSlideIndex}
                direction="next"
                theme={defaultAppSlideTheme}
                scale={tvStageScale}
                paused={presentation.paused}
                dataTestId="tv-default-animated-slide"
              />
              {!presentation.paused && totalSlides > 1 && (
                <div className="absolute bottom-0 inset-x-0 h-[3px] bg-white/10 pointer-events-none overflow-hidden z-20">
                  <div
                    key={`default-bar-${safeIndex}-${presentation.intervalSeconds}`}
                    style={{
                      backgroundColor: activeCardPalette.accentColor,
                      transformOrigin: 'left center',
                      willChange: 'transform',
                      animation: `presBarProgress ${presentation.intervalSeconds}s linear forwards`,
                    }}
                    className="w-full h-full"
                  />
                </div>
              )}
            </div>
          )}

          {/* Hover-only floating controls (zero resting bezel) */}
          <div className="absolute top-2.5 inset-x-2.5 flex items-center justify-between pointer-events-none opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity duration-200 z-20">
            <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/75 border border-white/15 pointer-events-auto">
              <Presentation
                style={{ color: activeCardPalette.accentColor }}
                className="w-3.5 h-3.5 shrink-0"
              />
              <span className="text-[11px] font-bold text-white truncate max-w-[240px]">
                {currentSlide
                  ? currentSlide.title
                  : slot.kind === 'empty'
                  ? 'Slides Off'
                  : `जामा मस्जिद ऐप · ${defaultSlideMeta.label}`}
              </span>
              {totalSlides > 0 && (
                <span
                  data-testid="presentation-slide-counter"
                  className="text-[10px] font-mono font-bold text-[#D5E3DD] bg-white/10 px-1.5 py-0.5 rounded shrink-0"
                >
                  {safeIndex + 1} / {totalSlides}
                </span>
              )}
              <span
                data-testid="presentation-playback-state"
                className={`text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded shrink-0 ${
                  presentation.paused
                    ? 'bg-amber-500/25 text-amber-200'
                    : 'bg-emerald-500/25 text-emerald-200'
                }`}
              >
                {presentation.paused ? 'Paused' : `Auto ${presentation.intervalSeconds}s`}
              </span>
            </div>

            <div className="flex items-center gap-1 px-1.5 py-1 rounded-lg bg-black/75 border border-white/15 pointer-events-auto">
              <button
                type="button"
                onClick={onPrevSlide}
                disabled={totalSlides <= 1}
                aria-label="Previous Slide"
                className="w-[22px] h-[20px] rounded bg-white/10 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onTogglePause}
                disabled={totalSlides === 0}
                aria-label={presentation.paused ? 'Resume Presentation' : 'Pause Presentation'}
                className="w-[22px] h-[20px] rounded bg-white/10 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center text-white cursor-pointer"
              >
                {presentation.paused ? (
                  <Play className="w-3 h-3" />
                ) : (
                  <Pause className="w-3 h-3" />
                )}
              </button>
              <button
                type="button"
                onClick={onNextSlide}
                disabled={totalSlides <= 1}
                aria-label="Next Slide"
                className="w-[22px] h-[20px] rounded bg-white/10 hover:bg-white/25 disabled:opacity-35 flex items-center justify-center text-white cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={onExitPresentationMode}
                title="Switch back to Regular Masjid TV Theme (Remote: Down / T)"
                className="px-2 h-[20px] rounded bg-white/10 hover:bg-white/25 text-[10px] font-bold text-[#E2ECE8] flex items-center gap-1 cursor-pointer whitespace-nowrap"
              >
                <Tv className="w-3 h-3" />
                <span>Regular</span>
              </button>
            </div>
          </div>
        </section>

        {/* Right: Dedicated Masjid Telemetry Column (Sun/Weather, Digital Clock, Countdown, Sehri & Iftar) */}
        <aside className="flex-1 h-full flex flex-col justify-between gap-[7px] min-w-0">
          {/* Row 1: Compact Sunrise / Sunset / Weather Strip */}
          <div
            data-testid="presentation-sun-weather-strip"
            className="h-[69px] grid grid-cols-3 gap-[6px] shrink-0"
          >
            <div
              style={{ borderRadius: '11px', ...cardBgStyle }}
              className="border px-1 py-1.5 flex flex-col items-center justify-center gap-[8px] shadow-md"
            >
              <div className="flex items-center gap-[3px]">
                <SunriseIcon className="w-[12px] h-[12px] shrink-0" />
                <span className="text-[7px] text-[#CFD8D3] tracking-wide uppercase font-bold">
                  SUNRISE
                </span>
              </div>
              <div className="text-white font-bold text-[12px] leading-none android-num whitespace-nowrap">
                {sunriseFmt.time}{' '}
                <span className="text-[8px] text-[#CFD8D3] font-normal font-sans">
                  {sunriseFmt.period}
                </span>
              </div>
            </div>

            <div
              style={{ borderRadius: '11px', ...cardBgStyle }}
              className="border px-1 py-1.5 flex flex-col items-center justify-center gap-[8px] shadow-md"
            >
              <div className="flex items-center gap-[3px]">
                <SunsetIcon className="w-[12px] h-[12px] shrink-0" />
                <span className="text-[7px] text-[#CFD8D3] tracking-wide uppercase font-bold">
                  SUNSET
                </span>
              </div>
              <div className="text-white font-bold text-[12px] leading-none android-num whitespace-nowrap">
                {sunsetFmt.time}{' '}
                <span className="text-[8px] text-[#CFD8D3] font-normal font-sans">
                  {sunsetFmt.period}
                </span>
              </div>
            </div>

            <div
              style={{ borderRadius: '11px', ...cardBgStyle }}
              className="border px-1 py-1.5 flex flex-col items-center justify-center gap-[8px] shadow-md min-w-0"
            >
              <div className="flex items-center justify-center gap-[3px] max-w-full">
                <WeatherConditionGlyph condition={weatherCondition} className="w-[12px] h-[12px] shrink-0" />
                <span className="text-[6.8px] text-[#CFD8D3] tracking-normal uppercase font-bold truncate">
                  {weatherLabel}
                </span>
              </div>
              <div className="text-white font-bold text-[13px] leading-none android-num whitespace-nowrap">
                {weather ? weather.temp : displayedTempC}
                <span className="text-[8.5px] text-[#CFD8D3] font-normal font-sans ml-0.5">°C</span>
              </div>
            </div>
          </div>

          {/* Card 2: Prominent Digital Clock */}
          <div
            data-testid="presentation-digital-clock-card"
            style={{ height: '84px', borderRadius: '14px', ...cardBgStyle }}
            className="border px-[11px] py-[7px] flex flex-col justify-between shadow-xl shrink-0"
          >
            <div className="flex items-center justify-between border-b border-white/15 pb-[3px]">
              <span className="text-[8.5px] uppercase tracking-[0.14em] font-bold text-[#9FC0B5]">
                LIVE DIGITAL CLOCK
              </span>
              <span
                style={{
                  backgroundColor: activeCardPalette.badgeBg,
                  borderColor: activeCardPalette.borderColor,
                  color: activeCardPalette.accentColor,
                }}
                className="text-[8.5px] uppercase tracking-wider font-extrabold px-1.5 py-[1px] rounded border"
              >
                IST
              </span>
            </div>

            <div className="flex-1 flex items-baseline justify-center gap-2 pt-0.5">
              <span
                data-testid="presentation-digital-clock"
                className="text-white font-black text-[38px] leading-none android-num tracking-tight"
              >
                {digitalClockDigits}
              </span>
              <span
                style={{ color: activeCardPalette.accentColor }}
                className="text-[15px] font-extrabold tracking-wide font-sans"
              >
                {digitalClockPeriod}
              </span>
            </div>
          </div>

          {/* Card 3: Upcoming Prayer Countdown */}
          <div
            data-testid="presentation-next-countdown-card"
            style={{
              height: '120px',
              borderRadius: '14px',
              ...nextCardBgStyle,
              borderColor: activeCardPalette.nextBorderColor,
            }}
            className="border-2 px-[11px] py-[8px] flex flex-col justify-between shadow-xl shrink-0"
          >
            <div className="flex items-center justify-between gap-1 border-b border-white/15 pb-[4px]">
              <div className="flex items-center gap-1 min-w-0">
                <span
                  style={{
                    backgroundColor: activeCardPalette.badgeBg,
                    borderColor: activeCardPalette.nextBorderColor,
                  }}
                  className="text-[8.5px] font-bold uppercase tracking-wider px-1.5 py-[1px] rounded border text-white shrink-0"
                >
                  अगली
                </span>
                <span
                  style={{ color: activeCardPalette.accentColor }}
                  className="text-[15px] font-extrabold leading-none truncate"
                >
                  {nextClockEvent.prayer.name}
                </span>
              </div>
              <span className="text-[9.5px] font-bold px-1.5 py-[2px] rounded bg-black/30 text-white border border-white/15 shrink-0 android-num">
                {nextClockEvent.type === 'ATHAN' ? 'अज़ान' : 'जमात'}{' '}
                {nextEventFmt.time} {nextEventFmt.period}
              </span>
            </div>

            <div className="flex-1 flex flex-col items-center justify-center">
              <div
                data-testid="presentation-live-countdown"
                className="text-white font-black text-[34px] leading-none android-num tracking-tight"
              >
                {formatHMS(nextClockEvent.seconds)}
              </div>
              <span className="text-[8.5px] text-[#D5E3DD] font-semibold uppercase tracking-wider mt-1">
                Next {nextClockEvent.type === 'ATHAN' ? 'Athan' : 'Jamaat'} ({nextClockEvent.prayer.en})
              </span>
            </div>
          </div>

          {/* Card 4: Sehri & Iftar Timings */}
          <div
            data-testid="presentation-sehri-iftar-card"
            data-sehri-mode={sehriIftar.mode}
            data-sehri-missing={sehriIftar.missingManualEntry ? 'true' : 'false'}
            style={{
              height: '102px',
              borderRadius: '14px',
              ...cardBgStyle,
              borderColor: sehriIftar.missingManualEntry
                ? 'rgba(248, 113, 113, 0.8)'
                : activeCardPalette.nextBorderColor,
            }}
            className="border px-[10px] py-[7px] flex flex-col justify-between shadow-lg shrink-0"
          >
            <div className="flex items-center justify-between gap-1 border-b border-white/15 pb-[4px]">
              <span
                style={{ color: activeCardPalette.accentColor }}
                className="text-[13px] font-extrabold tracking-wide leading-none truncate"
              >
                {isEn ? 'SEHRI & IFTAR' : 'सेहरी व इफ़्तार'}
              </span>
              {sehriIftar.isRamadan && (
                <span
                  style={{
                    backgroundColor: activeCardPalette.badgeBg,
                    borderColor: sehriIftar.missingManualEntry
                      ? 'rgba(248, 113, 113, 0.8)'
                      : activeCardPalette.nextBorderColor,
                    color: sehriIftar.missingManualEntry
                      ? '#FCA5A5'
                      : activeCardPalette.accentColor,
                  }}
                  className="text-[8px] font-bold uppercase tracking-wider px-1.5 py-[1px] rounded border shrink-0 whitespace-nowrap"
                >
                  {sehriIftar.missingManualEntry
                    ? isEn
                      ? `DAY ${sehriIftar.rozaDay ?? '-'} • MISSING`
                      : `दिन ${sehriIftar.rozaDay ?? '-'} • अधूरा`
                    : sehriIftar.rozaDay != null
                    ? isEn
                      ? `RAMADAN • DAY ${sehriIftar.rozaDay}`
                      : `रमज़ान • ${formatHindiRoza(sehriIftar.rozaDay)}`
                    : isEn
                    ? 'RAMADAN'
                    : 'रमज़ान'}
                </span>
              )}
            </div>

            <div className="grid grid-cols-2 gap-[6px] flex-1 pt-[5px]">
              <div className="rounded-[8px] bg-black/25 border border-white/10 px-2 py-1 flex flex-col justify-center">
                <span className="text-[8px] font-bold uppercase tracking-wider text-[#E4EBE7] truncate">
                  {isEn ? 'SEHRI END' : 'सेहरी आख़िरी'}
                </span>
                <span
                  data-testid="presentation-sehri-end-time"
                  className="text-[15px] font-bold text-white android-num leading-tight mt-0.5 whitespace-nowrap"
                >
                  {sehriEndFmt ? (
                    <>
                      {sehriEndFmt.time}{' '}
                      <span className="text-[8.5px] font-normal text-[#CFD8D3] font-sans">
                        {sehriEndFmt.period}
                      </span>
                    </>
                  ) : (
                    <span className="text-red-300">--:--</span>
                  )}
                </span>
              </div>
              <div className="rounded-[8px] bg-black/25 border border-white/10 px-2 py-1 flex flex-col justify-center">
                <span className="text-[8px] font-bold uppercase tracking-wider text-amber-300 truncate">
                  {isEn ? 'IFTAR' : 'इफ़्तार'}
                </span>
                <span
                  data-testid="presentation-iftar-time"
                  style={{ color: activeCardPalette.accentColor }}
                  className="text-[15px] font-bold android-num leading-tight mt-0.5 whitespace-nowrap"
                >
                  {iftarFmt ? (
                    <>
                      {iftarFmt.time}{' '}
                      <span className="text-[8.5px] font-normal text-[#CFD8D3] font-sans">
                        {iftarFmt.period}
                      </span>
                    </>
                  ) : (
                    <span className="text-red-300">--:--</span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>

      {/* Bottom Row: All 5 Daily Prayers + Jumu'ah Card Always Visible */}
      <section
        style={{ height: '88px', gap: '8px' }}
        className="w-full flex items-stretch shrink-0"
        aria-label="Daily Athan and Jamaat Timings"
      >
        {bottomCards.map(({ item, isJumahCard, idx }) => {
          const isCur = isJumahCard
            ? useJumah && currentIndex === 1
            : !(useJumah && idx === 1) && idx === currentIndex;
          const isNxt = isJumahCard
            ? useJumah && nextIndex === 1
            : !(useJumah && idx === 1) && idx === nextIndex;

          const badgeText = isNxt ? 'अगली' : isCur ? 'मौजूदा' : null;
          const cardTitleColor = isNxt ? activeCardPalette.accentColor : '#FFFFFF';
          const adhanFmt = fmt12(item.adhan);
          const jamaatFmt = fmt12(item.jamaat);

          return (
            <div
              key={`${item.en}-${idx}`}
              data-testid={`presentation-prayer-card-${item.en.toLowerCase()}`}
              style={{
                borderRadius: '13px',
                ...(isNxt
                  ? { ...nextCardBgStyle, borderColor: activeCardPalette.nextBorderColor }
                  : isCur
                  ? { ...currentCardBgStyle, borderColor: activeCardPalette.currentBorderColor }
                  : cardBgStyle),
              }}
              className={`flex-1 h-full px-[8px] py-[6px] flex flex-col justify-between shadow-lg relative overflow-hidden ${
                isNxt ? 'border-2' : 'border'
              }`}
            >
              <div className="flex items-center justify-between border-b border-white/15 pb-[4px] gap-1">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span
                    style={{ color: cardTitleColor }}
                    className="text-[16px] font-extrabold leading-none truncate"
                  >
                    {item.name}
                  </span>
                  <span className="text-[9.5px] font-bold text-[#C2D3CC] uppercase tracking-wider truncate">
                    {item.en}
                  </span>
                </div>
                {badgeText && (
                  <span
                    style={{
                      backgroundColor: activeCardPalette.badgeBg,
                      borderColor: isNxt
                        ? activeCardPalette.nextBorderColor
                        : activeCardPalette.currentBorderColor,
                    }}
                    className="text-[8.5px] font-extrabold text-white px-1.5 py-[1.5px] rounded border leading-none shrink-0"
                  >
                    {badgeText}
                  </span>
                )}
              </div>

              <div className="flex-1 flex items-center justify-between gap-1 pt-[3px]">
                <div className="flex flex-col text-left leading-none min-w-0">
                  <span className="text-[10.5px] font-bold text-[#CFE0D9] mb-[3px]">अज़ान</span>
                  <span className="text-[18px] font-extrabold text-white android-num leading-none whitespace-nowrap">
                    {adhanFmt.time}
                    <span className="text-[9.5px] font-semibold text-[#D5E1DC] ml-[2px] font-sans">
                      {adhanFmt.period}
                    </span>
                  </span>
                </div>
                <div className="w-[1px] h-[30px] bg-white/10 shrink-0" />
                <div className="flex flex-col text-right leading-none min-w-0">
                  <span className="text-[10.5px] font-bold text-[#CFE0D9] mb-[3px]">जमात</span>
                  <span
                    style={{ color: isNxt ? activeCardPalette.accentColor : '#FFFFFF' }}
                    className="text-[18px] font-extrabold android-num leading-none whitespace-nowrap"
                  >
                    {jamaatFmt.time}
                    <span className="text-[9.5px] font-semibold text-[#D5E1DC] ml-[2px] font-sans">
                      {jamaatFmt.period}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
});
