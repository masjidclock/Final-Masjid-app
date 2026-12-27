import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { APPLE_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

/**
 * Concept 55 — "Liquid Sheet"
 * Specular rounded Apple Liquid Glass bottom sheet floating above the ticker with crisp
 * hairline dividers between all 5 prayers beneath a wide unobstructed forest hero clock.
 */
export const MistyAppleLiquidSheetLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleLiquidSheetLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_liquid_sheet"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <header className="flex items-center justify-between gap-[12px] shrink-0">
          <div className="flex items-center gap-[9px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[30px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="text-[17px] font-semibold truncate" style={{ color: a.textPrimary, textShadow: '0 2px 12px rgba(0,0,0,0.8)' }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[11.5px] whitespace-nowrap" style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.85)' }}>
                {gregText} · <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-[12px] text-[12.5px] tabular-nums shrink-0" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="inline-flex items-center gap-[4px] font-semibold" style={{ color: a.textPrimary }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
          </div>
        </header>

        <section className="relative flex-1 min-h-0 flex items-center justify-between gap-[20px]">
          <div className="flex flex-col">
            <span className="text-[13px] font-semibold mb-[4px]" style={{ color: a.mint, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 10px 36px rgba(0,0,0,0.72)' }}>
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '124px', lineHeight: '102px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[5px] pb-[8px] tracking-normal whitespace-nowrap">
                <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[28px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
          </div>

          <div className="flex flex-col items-end gap-[10px]">
            <div className="text-right" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
              <div className="text-[13px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</div>
              <div className="text-[42px] font-bold tabular-nums leading-none mt-[2px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</div>
            </div>
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Rounded Apple Liquid Glass Sheet */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="w-full shrink-0 flex flex-col justify-between px-[22px] pt-[9px] pb-[14px]"
          style={{
            height: '132px',
            borderRadius: '30px',
            backgroundColor: a.surfaceElevated,
            backgroundImage: a.sheen,
            border: `1px solid ${a.borderStrong}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.dockShadow,
          }}
        >
          <div className="flex items-center justify-between">
            <div className="w-[44px]" />
            <div className="w-[44px] h-[4px] rounded-full" style={{ backgroundColor: 'rgba(255,255,255,0.34)' }} />
            <span className="text-[11px] font-semibold tabular-nums" style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}</span>
          </div>
          <div className="grid grid-cols-5 divide-x divide-white/10 items-center flex-1">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div key={item.en || idx} className="flex flex-col justify-center gap-[5px] px-[14px]">
                  <div className="flex items-baseline justify-between gap-[4px]">
                    <span className="text-[19px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                      {isEn ? item.en : item.name}
                    </span>
                    {(isNxt || isCur) && (
                      <span className="text-[10px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                        {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap leading-none">
                    <span className="text-[17.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[24px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }
);

/**
 * Concept 56 — "Weather Glance"
 * Apple Weather inspired serene centered hierarchy: mosque/prayer label above a giant
 * airy display clock, concise sun/weather/Sehri-Iftar capsule, and rounded daily forecast-style strip.
 */
export const MistyAppleWeatherGlanceLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleWeatherGlanceLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText, weatherLabel,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_weather_glance"
        className="w-full h-full flex flex-col justify-between items-center relative z-10"
        style={{ padding: `20px 26px ${hasTicker ? '46px' : '20px'}`, fontFamily: APPLE_FONT }}
      >
        <section className="relative flex-1 min-h-0 w-full flex flex-col items-center justify-center text-center">
          <h1 className="text-[22px] font-semibold tracking-tight" style={{ color: a.textPrimary, textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
            {masjidName}
          </h1>
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[12px] leading-none mt-[2px]" style={{ textShadow: '0 10px 38px rgba(0,0,0,0.75)' }}>
            <span className="font-light tabular-nums tracking-[-0.04em]" style={{ fontSize: '126px', lineHeight: '104px', color: a.textPrimary }}>
              {clockTimeStr}
            </span>
            <div className="flex flex-col items-start gap-[5px] pb-[10px] tracking-normal whitespace-nowrap">
              <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
              <span className="text-[26px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
            </div>
          </button>

          <div className="text-[15.5px] font-semibold mt-[6px]" style={{ color: a.textPrimary, textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
            {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}{' '}
            <span className="font-bold tabular-nums" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
          </div>

          <div data-testid="tv-header-calendar" className="flex items-center gap-[10px] mt-[6px] text-[13px] font-medium tabular-nums" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.88)' }}>
            <span>{gregText}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="inline-flex items-center gap-[4px]">{weatherIcon}{weatherTempText} {weatherLabel}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
          </div>

          <div className="mt-[12px]">
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Apple Weather Forecast-Style Horizontal Card */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="w-full shrink-0 px-[18px] py-[14px]"
          style={{
            height: '126px',
            borderRadius: '28px',
            backgroundColor: a.surfaceElevated,
            backgroundImage: a.sheen,
            border: `1px solid ${a.border}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.glassShadow,
          }}
        >
          <div className="text-[11px] font-semibold uppercase tracking-[0.06em] pb-[6px] mb-[6px] border-b" style={{ color: a.textTertiary, borderColor: a.divider }}>
            {isEn ? "Today's Prayer Forecast" : 'आज की नमाज़ समय-सारणी'}
          </div>
          <div className="grid grid-cols-5 gap-[8px] items-center">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="flex flex-col items-center justify-center rounded-[16px] py-[6px] px-[8px]"
                  style={{
                    backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'transparent',
                    border: isNxt ? `1px solid ${a.borderNext}` : isCur ? `1px solid ${a.borderActive}` : '1px solid transparent',
                  }}
                >
                  <span className="text-[16px] font-semibold leading-tight" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  <div className="flex items-baseline gap-[6px] tabular-nums whitespace-nowrap mt-[3px] leading-none">
                    <span className="text-[16px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[22px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[8.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </nav>
      </div>
    );
  }
);

/**
 * Concept 57 — "Spotlight Glass"
 * Signature centered macOS Spotlight glass hero card combining clock, next prayer countdown,
 * and Sehri/Iftar above a calm 5-column prayer shelf.
 */
export const MistyAppleSpotlightLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleSpotlightLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_spotlight"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <header className="flex items-center justify-between gap-[12px] shrink-0">
          <div className="flex items-center gap-[9px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[16.5px] font-semibold truncate max-w-[380px]" style={{ color: a.textPrimary, textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}>{masjidName}</h1>
          </div>
          <div data-testid="tv-header-calendar" className="flex items-center gap-[10px] text-[12px] tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            <span>{gregText}</span>
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span className="inline-flex items-center gap-[4px]" style={{ color: a.textPrimary }}>
              <span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
          </div>
        </header>

        {/* Centered Spotlight Command Panel */}
        <section className="relative flex-1 min-h-0 flex items-center justify-center">
          <div
            className="w-full max-w-[660px] px-[30px] py-[22px] flex flex-col gap-[16px]"
            style={{
              borderRadius: '30px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.dockShadow,
            }}
          >
            <div className="flex items-center justify-between gap-[20px]">
              <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[10px] leading-none">
                <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '98px', lineHeight: '84px', color: a.textPrimary }}>
                  {clockTimeStr}
                </span>
                <div className="flex flex-col gap-[4px] pb-[6px] tracking-normal whitespace-nowrap">
                  <span className="text-[20px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                  <span className="text-[25px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
                </div>
              </button>

              <div className="w-px h-[78px]" style={{ backgroundColor: a.divider }} />

              <div className="flex-1 text-right">
                <div className="text-[12.5px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</div>
                <div className="text-[44px] font-bold tabular-nums leading-none mt-[4px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</div>
                <div className="text-[11.5px] font-medium mt-[6px] tabular-nums" style={{ color: a.textTertiary }}>
                  {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
                </div>
              </div>
            </div>

            <div className="w-full h-[4px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${a.mint}, ${a.gold})`, transition: 'width 450ms ease' }} />
            </div>

            <div className="flex items-center justify-between gap-[12px]">
              <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
              <div className="flex items-center gap-[12px] text-[12.5px] tabular-nums" style={{ color: a.textSecondary }}>
                <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
                <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              </div>
            </div>
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Bottom 5-Column Shelf */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[10px] shrink-0 h-[96px]"
        >
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="flex flex-col justify-between px-[13px] py-[10px]"
                style={{
                  borderRadius: '22px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                  backgroundImage: a.sheen,
                  border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                  backdropFilter: a.blur,
                  WebkitBackdropFilter: a.blur,
                  boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                }}
              >
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[17.5px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span className="text-[9.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-[4px] tabular-nums whitespace-nowrap leading-none">
                  <div className="flex flex-col">
                    <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? 'Adhan' : 'अज़ान'}</span>
                    <span className="text-[17.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</span>
                    <span className="text-[22.5px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[8.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>
      </div>
    );
  }
);

/**
 * Concept 58 — "Calendar Split"
 * Apple Calendar / Fantastical inspired two-column split: crisp day & clock monument
 * on the left paired with clean hairline-divided time schedule rows on the right.
 */
export const MistyAppleCalendarDayLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleCalendarDayLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const dayNumMatch = gregText.match(/\b(\d{1,2})\b/);
    const dayNum = dayNumMatch ? dayNumMatch[1] : '';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_calendar_day"
        className="w-full h-full flex items-stretch gap-[22px] relative z-10"
        style={{ padding: `18px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Left Day-View Monument Card */}
        <aside
          className="w-[388px] shrink-0 flex flex-col justify-between p-[26px]"
          style={{
            borderRadius: '30px',
            backgroundColor: a.surfaceElevated,
            backgroundImage: a.sheen,
            border: `1px solid ${a.borderStrong}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.dockShadow,
          }}
        >
          <div className="flex items-start justify-between gap-[10px]">
            <div className="min-w-0">
              <div className="flex items-center gap-[8px]">
                <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[26px] w-auto aspect-[0.827] object-contain shrink-0" />
                <h1 className="text-[15.5px] font-semibold truncate" style={{ color: a.textPrimary }}>{masjidName}</h1>
              </div>
              <div data-testid="tv-header-calendar" className="mt-[10px]">
                {dayNum && (
                  <div className="text-[54px] font-bold leading-none tabular-nums" style={{ color: a.rose }}>{dayNum}</div>
                )}
                <div className="text-[13.5px] font-semibold mt-[4px]" style={{ color: a.textPrimary }}>{gregText}</div>
                <div className="text-[13px] font-semibold mt-[2px]" style={{ color: a.gold }}>{hijriText}</div>
              </div>
            </div>
            <div className="flex items-center gap-[4px] text-[14px] font-semibold shrink-0" style={{ color: a.textPrimary }}>
              <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </div>
          </div>

          <div className="w-full h-px" style={{ backgroundColor: a.divider }} />

          <div className="flex flex-col gap-[8px]">
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[8px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '76px', lineHeight: '66px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[2px] pb-[4px] tracking-normal whitespace-nowrap">
                <span className="text-[16px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[20px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
            <div className="text-[13px] font-medium" style={{ color: a.textSecondary }}>
              {nextEventPrayerName} {evType} <span className="text-[22px] font-bold tabular-nums ml-[6px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
          </div>

          <div className="flex flex-col gap-[10px]">
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
            <div className="flex items-center justify-between text-[12px] tabular-nums" style={{ color: a.textSecondary }}>
              <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              <span style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jA.time}/{jJ.time}</span>
            </div>
          </div>
        </aside>

        {/* Right Clean Hairline Day Schedule */}
        <section
          className="relative flex-1 min-w-0 flex flex-col justify-between p-[22px]"
          style={{
            borderRadius: '30px',
            backgroundColor: a.surface,
            backgroundImage: a.sheen,
            border: `1px solid ${a.border}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.glassShadow,
          }}
        >
          <div className="flex items-center justify-between pb-[10px] border-b text-[12px] font-semibold" style={{ borderColor: a.divider, color: a.textTertiary }}>
            <span>{isEn ? 'Prayer' : 'नमाज़'}</span>
            <div className="flex items-center gap-[32px]">
              <span className="w-[74px] text-right">{isEn ? 'Adhan' : 'अज़ान'}</span>
              <span className="w-[96px] text-right">{isEn ? "Jama'at" : 'जमात'}</span>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between py-[8px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="flex items-center justify-between px-[16px] h-[64px] rounded-[20px]"
                  style={{
                    backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'transparent',
                    border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : 'transparent'}`,
                  }}
                >
                  <div className="flex items-baseline gap-[10px] min-w-0">
                    <span className="text-[24px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                      {isEn ? item.en : item.name}
                    </span>
                    {(isNxt || isCur) && (
                      <span className="text-[11px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                        {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-[32px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[20px] font-bold w-[74px] text-right" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[28px] font-extrabold w-[96px] text-right" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[10.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);

/**
 * Concept 59 — "Activity Rings"
 * Apple Fitness inspired triple concentric SVG progress rings paired with a clean
 * clock block and crisp translucent 5-prayer rows on the right.
 */
export const MistyAppleActivityRingsLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleActivityRingsLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const outerPct = Math.max(8, Math.min(100, nextEventProgressPct));
    const midPct = Math.max(12, Math.min(100, ((curIndex + 1) / 5) * 100));
    const innerPct = 72;

    const ring = (radius: number, pctVal: number, stroke: string, key: string) => {
      const c = 2 * Math.PI * radius;
      return (
        <g key={key}>
          <circle cx="132" cy="132" r={radius} fill="none" stroke="rgba(255,255,255,0.10)" strokeWidth="14" />
          <circle
            cx="132" cy="132" r={radius} fill="none" stroke={stroke} strokeWidth="14" strokeLinecap="round"
            strokeDasharray={c} strokeDashoffset={c * (1 - pctVal / 100)} transform="rotate(-90 132 132)"
          />
        </g>
      );
    };

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_activity_rings"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <header className="flex items-center justify-between gap-[12px] shrink-0">
          <div className="flex items-center gap-[9px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[17px] font-semibold truncate max-w-[380px]" style={{ color: a.textPrimary, textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}>{masjidName}</h1>
          </div>
          <div data-testid="tv-header-calendar" className="flex items-center gap-[10px] text-[12px] tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            <span>{gregText}</span>
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span className="inline-flex items-center gap-[4px]" style={{ color: a.textPrimary }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
          </div>
        </header>

        <section className="relative flex-1 min-h-0 flex items-center justify-between gap-[24px] py-[8px]">
          <div className="flex-1 flex flex-col items-center justify-center">
            <div className="relative flex items-center justify-center" style={{ width: '264px', height: '264px' }}>
              <svg viewBox="0 0 264 264" className="w-full h-full">
                {ring(112, outerPct, a.gold, 'outer')}
                {ring(90, midPct, a.mint, 'mid')}
                {ring(68, innerPct, a.amber, 'inner')}
              </svg>
              <button type="button" onClick={onClockClick} className="absolute inset-0 flex flex-col items-center justify-center focus:outline-none">
                <span className="text-[38px] font-bold tabular-nums leading-none" style={{ color: a.textPrimary }}>{clockTimeStr}</span>
                <span className="text-[13px] font-semibold tabular-nums mt-[3px]" style={{ color: a.mint }}>{clockPeriodStr} :{clockSecStr}</span>
              </button>
            </div>

            <div className="flex items-center gap-[14px] mt-[8px] text-[13px] font-medium" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.88)' }}>
              <span style={{ color: a.gold }}>{nextEventPrayerName} {evType} <strong className="tabular-nums text-[22px] ml-[4px]">{formatSecondsToHMS(nextEventSeconds)}</strong></span>
            </div>

            <div className="mt-[10px] flex items-center gap-[12px]">
              <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" compact />
              <span className="text-[12px] tabular-nums inline-flex items-center gap-[8px]" style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.85)' }}>
                <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
                <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
              </span>
            </div>
          </div>

          <aside className="w-[404px] shrink-0 flex flex-col gap-[9px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="px-[20px] h-[64px] flex items-center justify-between gap-[10px]"
                  style={{
                    borderRadius: '22px',
                    backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                    backgroundImage: a.sheen,
                    border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                    backdropFilter: a.blur,
                    WebkitBackdropFilter: a.blur,
                    boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                  }}
                >
                  <div className="flex items-baseline gap-[8px] min-w-0">
                    <span className="text-[20px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                      {isEn ? item.en : item.name}
                    </span>
                    {(isNxt || isCur) && (
                      <span className="text-[10.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                        {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-[14px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[18.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[25px] font-extrabold min-w-[84px] text-right" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-end px-[6px] text-[12px] tabular-nums" style={{ color: a.amber, textShadow: '0 1px 8px rgba(0,0,0,0.85)' }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </div>
          </aside>
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);
