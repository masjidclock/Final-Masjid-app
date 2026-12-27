import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { APPLE_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

/**
 * Concept 45 — "Apple StandBy"
 * iOS StandBy inspired two-column side-by-side layout: monumental luminous clock widget
 * paired with a refined Up Next / Calendar widget, grounded above a sleek 5-prayer bar.
 */
export const MistyAppleStandByLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleStandByLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const nextP = isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
    const nextA = fmt12(nextP?.adhan ?? '00:00');
    const nextJ = fmt12(nextP?.jamaat ?? '00:00');
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_standby"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <header className="flex items-center justify-between gap-[12px] h-[36px] shrink-0">
          <div className="flex items-center gap-[9px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[17px] font-semibold tracking-tight truncate max-w-[380px]" style={{ color: a.textPrimary, textShadow: '0 2px 10px rgba(0,0,0,0.65)' }}>
              {masjidName}
            </h1>
          </div>
          <div
            data-testid="tv-header-calendar"
            className="flex items-center gap-[10px] text-[12px] font-medium tabular-nums whitespace-nowrap"
            style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.75)' }}
          >
            <span>{gregText}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="inline-flex items-center gap-[4px]" style={{ color: a.textPrimary }}>
              <span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        <section className="relative flex-1 min-h-0 flex items-center gap-[18px] py-[10px]">
          {/* Left StandBy Clock Widget */}
          <div
            className="flex-1 h-full flex flex-col justify-between px-[28px] py-[22px]"
            style={{
              borderRadius: '34px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.border}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.glassShadow,
            }}
          >
            <div className="flex items-center justify-between text-[13px] font-semibold">
              <span style={{ color: a.mint }}>{isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}</span>
              <span className="inline-flex items-center gap-[10px] tabular-nums text-[12.5px]" style={{ color: a.textSecondary }}>
                <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
                <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              </span>
            </div>

            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[10px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '124px', lineHeight: '104px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[4px] pb-[10px] tracking-normal whitespace-nowrap">
                <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[28px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>

            <div className="flex items-center justify-between gap-[12px]">
              <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
              <span className="text-[12.5px] font-medium tabular-nums whitespace-nowrap" style={{ color: a.textTertiary }}>
                {isEn ? "Jumu'ah" : 'जुम्मा'} <span className="font-bold" style={{ color: a.amber }}>{jJ.time} {jJ.period}</span>
              </span>
            </div>
          </div>

          {/* Right StandBy Up-Next Widget */}
          <aside
            className="w-[336px] shrink-0 h-full flex flex-col justify-between px-[24px] py-[22px]"
            style={{
              borderRadius: '34px',
              backgroundColor: a.surfaceSolid,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderNext}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.nextShadow,
            }}
          >
            <div>
              <span className="text-[12px] font-semibold tracking-wide" style={{ color: a.gold }}>
                {isEn ? 'Up Next' : 'अगली नमाज़'}
              </span>
              <div className="text-[38px] font-bold tracking-tight leading-tight mt-[2px]" style={{ color: a.textPrimary }}>
                {isEn ? nextP.en : nextP.name}
              </div>
              <div className="text-[12.5px] font-medium mt-[2px]" style={{ color: a.textSecondary }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </div>
              <div className="text-[46px] font-bold tabular-nums leading-none mt-[8px]" style={{ color: a.gold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </div>
            </div>

            <div className="w-full h-px" style={{ backgroundColor: a.divider }} />

            <div className="grid grid-cols-2 gap-[14px]">
              <div>
                <div className="text-[11px] font-medium mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? 'Adhan' : 'अज़ान'}</div>
                <div className="tabular-nums whitespace-nowrap flex items-baseline gap-[3px]">
                  <span className="text-[24px] font-bold" style={{ color: a.textPrimary }}>{nextA.time}</span>
                  <span className="text-[10px] font-semibold" style={{ color: a.textSecondary }}>{nextA.period}</span>
                </div>
              </div>
              <div>
                <div className="text-[11px] font-medium mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</div>
                <div className="tabular-nums whitespace-nowrap flex items-baseline gap-[3px]">
                  <span className="text-[24px] font-bold" style={{ color: a.gold }}>{nextJ.time}</span>
                  <span className="text-[10px] font-semibold" style={{ color: a.mint }}>{nextJ.period}</span>
                </div>
              </div>
            </div>
          </aside>
          {ambientOverlaySlot}
        </section>

        {/* Grounded Apple Glass 5-Prayer Bar */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[8px] shrink-0 h-[96px]"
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
                  <span className="text-[17px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span className="text-[10px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between gap-[4px] tabular-nums whitespace-nowrap leading-none">
                  <div className="flex flex-col">
                    <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? 'Adhan' : 'अज़ान'}</span>
                    <span className="text-[17px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</span>
                    <span className="text-[22px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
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
 * Concept 46 — "Dynamic Island"
 * Signature floating black-glass Dynamic Island centered at the top holding live countdown
 * and next prayer status above an open sunlit forest clock and sleek prayer bar.
 */
export const MistyAppleDynamicIslandLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleDynamicIslandLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_dynamic_island"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Top Row with Centered Dynamic Island */}
        <header className="relative flex items-center justify-between gap-[12px] h-[52px] shrink-0">
          <div className="flex items-center gap-[8px] min-w-0 max-w-[270px]">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="text-[15.5px] font-semibold truncate" style={{ color: a.textPrimary, textShadow: '0 2px 10px rgba(0,0,0,0.75)' }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[10.5px] truncate" style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
                {hijriText}
              </div>
            </div>
          </div>

          {/* Dynamic Island */}
          <div
            className="flex items-center gap-[16px] px-[22px] h-[48px] rounded-full shrink-0"
            style={{
              backgroundColor: a.islandBg,
              border: `1px solid ${a.borderStrong}`,
              boxShadow: '0 18px 40px -8px rgba(0,0,0,0.78), inset 0 1px 0 rgba(255,255,255,0.16)',
            }}
          >
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-medium" style={{ color: a.textTertiary }}>{nextEventPrayerName} {evType}</span>
              <span className="text-[12.5px] font-semibold" style={{ color: a.mint }}>{isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}</span>
            </div>
            <div className="w-px h-[24px]" style={{ backgroundColor: a.divider }} />
            <span className="text-[24px] font-bold tabular-nums leading-none" style={{ color: a.gold }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </span>
          </div>

          <div className="flex items-center gap-[10px] text-[12px] font-medium tabular-nums shrink-0" style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
            <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="inline-flex items-center gap-[4px] font-semibold" style={{ color: a.textPrimary }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Wide Open Center Clock Stage */}
        <section className="relative flex-1 min-h-0 flex flex-col items-center justify-center">
          <div className="text-[13px] font-medium mb-[4px]" style={{ color: a.textSecondary, textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}>
            {gregText}
          </div>
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[14px] leading-none" style={{ textShadow: '0 8px 34px rgba(0,0,0,0.72)' }}>
            <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '132px', lineHeight: '108px', color: a.textPrimary }}>
              {clockTimeStr}
            </span>
            <div className="flex flex-col items-start gap-[6px] pb-[10px] tracking-normal whitespace-nowrap">
              <span className="text-[24px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
              <span className="text-[30px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
            </div>
          </button>

          <div className="w-[340px] h-[4px] rounded-full overflow-hidden mt-[16px]" style={{ backgroundColor: 'rgba(255,255,255,0.18)' }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${a.mint}, ${a.gold})`, transition: 'width 450ms ease' }} />
          </div>

          <div className="mt-[14px]">
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Bottom Glass 5-Prayer Bar */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[10px] shrink-0 h-[98px]"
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
                className="flex flex-col justify-between px-[14px] py-[11px]"
                style={{
                  borderRadius: '24px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                  backgroundImage: a.sheen,
                  border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                  backdropFilter: a.blur,
                  WebkitBackdropFilter: a.blur,
                  boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                }}
              >
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[18px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span className="text-[10px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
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
                    <span className="text-[23px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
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
 * Concept 47 — "visionOS Window"
 * Centered floating Spatial Glass window surrounded by generous sunlit canopy margins
 * with a clean specular rim, internal split hierarchy, and bottom Vision grab bar.
 */
export const MistyAppleVisionWindowLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleVisionWindowLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_vision_window"
        className="w-full h-full flex flex-col items-center justify-center relative z-10"
        style={{ padding: `24px 44px ${hasTicker ? '52px' : '24px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Main Spatial Glass Window */}
        <div
          className="relative w-full h-full flex flex-col justify-between px-[30px] py-[22px]"
          style={{
            borderRadius: '38px',
            backgroundColor: a.surface,
            backgroundImage: a.sheen,
            border: `1px solid ${a.borderStrong}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.dockShadow,
          }}
        >
          {/* Window Header */}
          <header className="flex items-center justify-between gap-[14px] shrink-0">
            <div className="flex items-center gap-[10px] min-w-0">
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[32px] w-auto aspect-[0.827] object-contain shrink-0" />
              <div className="min-w-0">
                <h1 className="text-[18px] font-semibold tracking-tight truncate" style={{ color: a.textPrimary }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[11.5px] whitespace-nowrap" style={{ color: a.textSecondary }}>
                  {gregText} <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span> <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-[14px] text-[12.5px] tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textSecondary }}>
              <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[15px] h-[15px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[15px] h-[15px]" />{ss.time}</span>
              <span className="inline-flex items-center gap-[4px] font-semibold" style={{ color: a.textPrimary }}>
                <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
                {weatherTempText}
              </span>
            </div>
          </header>

          {/* Center Split: Clock Left + 5-Prayer Hairline List Right */}
          <section className="flex-1 min-h-0 flex items-center gap-[30px] my-[14px]">
            <div className="flex-1 flex flex-col justify-center">
              <span className="text-[13px] font-semibold mb-[6px]" style={{ color: a.mint }}>
                {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[10px] leading-none">
                <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '112px', lineHeight: '94px', color: a.textPrimary }}>
                  {clockTimeStr}
                </span>
                <div className="flex flex-col gap-[4px] pb-[8px] tracking-normal whitespace-nowrap">
                  <span className="text-[21px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                  <span className="text-[26px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
                </div>
              </button>

              <div className="flex items-baseline gap-[12px] mt-[18px]">
                <span className="text-[13.5px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</span>
                <span className="text-[32px] font-bold tabular-nums leading-none" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              </div>

              <div className="mt-[14px]">
                <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
              </div>
            </div>

            <div className="w-px self-stretch my-[6px]" style={{ backgroundColor: a.divider }} />

            <aside className="w-[376px] shrink-0 flex flex-col justify-between h-full">
              {prayers.slice(0, 5).map((raw, idx) => {
                const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                const af = fmt12(item.adhan);
                const jf = fmt12(item.jamaat);
                return (
                  <div
                    key={item.en || idx}
                    className="flex items-center justify-between px-[16px] h-[52px] rounded-[18px]"
                    style={{
                      backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'transparent',
                      border: isNxt ? `1px solid ${a.borderNext}` : isCur ? `1px solid ${a.borderActive}` : '1px solid transparent',
                    }}
                  >
                    <div className="flex items-baseline gap-[8px] min-w-0">
                      <span className="text-[19px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                        {isEn ? item.en : item.name}
                      </span>
                      {(isNxt || isCur) && (
                        <span className="text-[10.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                          {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-[14px] tabular-nums whitespace-nowrap shrink-0">
                      <span className="text-[18px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                      <span className="text-[24px] font-extrabold min-w-[82px] text-right" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                        {jf.time} <span className="text-[9.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </aside>
          </section>

          {/* Subtle bottom footer info line */}
          <footer className="flex items-center justify-between text-[12px] pt-[10px] border-t shrink-0" style={{ borderColor: a.divider, color: a.textTertiary }}>
            <span>{isEn ? 'Daily Schedule · Adhan & Jama’at' : 'दैनिक समय-सारणी · अज़ान व जमात'}</span>
            <span className="tabular-nums whitespace-nowrap">
              {isEn ? "Jumu'ah" : 'जुम्मा'} <span className="font-bold ml-[4px]" style={{ color: a.amber }}>{jA.time} / {jJ.time} {jJ.period}</span>
            </span>
          </footer>
          {ambientOverlaySlot}
        </div>
        {/* Detached visionOS window bar handle */}
        <div className="w-[128px] h-[5px] rounded-full mt-[9px] shrink-0" style={{ backgroundColor: 'rgba(255,255,255,0.48)', boxShadow: '0 2px 10px rgba(0,0,0,0.4)' }} />
      </div>
    );
  }
);

/**
 * Concept 48 — "macOS Dock"
 * Translucent menu bar across the very top, monumental calm desktop clock centered
 * on the sunlit canopy, and a sculpted floating macOS Dock of 5 squircle prayer tiles.
 */
export const MistyAppleMacDockLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleMacDockLayout(props) {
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
        data-misty-layout="apple_macos_dock"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ paddingBottom: hasTicker ? '44px' : '14px', fontFamily: APPLE_FONT }}
      >
        {/* Full-width macOS translucent Menu Bar */}
        <header
          className="w-full h-[34px] px-[20px] flex items-center justify-between gap-[12px] shrink-0"
          style={{
            backgroundColor: a.surfaceSolid,
            borderBottom: `1px solid ${a.divider}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
          }}
        >
          <div className="flex items-center gap-[8px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[20px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[13px] font-semibold truncate max-w-[300px]" style={{ color: a.textPrimary }}>{masjidName}</h1>
          </div>
          <div data-testid="tv-header-calendar" className="flex items-center gap-[12px] text-[11.5px] font-medium tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textSecondary }}>
            <span>{gregText}</span>
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
            <span className="inline-flex items-center gap-[3px] font-semibold" style={{ color: a.textPrimary }}>
              <span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Wide Desktop Open Forest + Monumental Centered Clock */}
        <section className="relative flex-1 min-h-0 flex flex-col items-center justify-center px-[24px]">
          <span className="text-[13px] font-semibold tracking-wide mb-[4px]" style={{ color: a.mint, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`} · {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
          </span>
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[14px] leading-none" style={{ textShadow: '0 8px 34px rgba(0,0,0,0.72)' }}>
            <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '126px', lineHeight: '104px', color: a.textPrimary }}>
              {clockTimeStr}
            </span>
            <div className="flex flex-col items-start gap-[5px] pb-[10px] tracking-normal whitespace-nowrap">
              <span className="text-[23px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
              <span className="text-[28px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
            </div>
          </button>

          <div className="flex items-center gap-[16px] mt-[14px]">
            <span className="text-[14px] font-medium" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
              {nextEventPrayerName} {evType} <span className="text-[26px] font-bold tabular-nums ml-[6px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </span>
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Sculpted Floating macOS Dock */}
        <div className="px-[26px] flex justify-center shrink-0">
          <nav
            aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
            className="w-full max-w-[908px] grid grid-cols-5 gap-[10px] p-[10px]"
            style={{
              height: '112px',
              borderRadius: '30px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.dockShadow,
            }}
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
                  className="flex flex-col justify-between px-[12px] py-[9px]"
                  style={{
                    borderRadius: '20px',
                    backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'rgba(255,255,255,0.04)',
                    border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.divider}`,
                  }}
                >
                  <div className="flex items-baseline justify-between gap-[4px]">
                    <span className="text-[17px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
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
                      <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? 'A' : 'अ'}</span>
                      <span className="text-[17.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</span>
                      <span className="text-[23px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                        {jf.time} <span className="text-[8.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </nav>
        </div>
      </div>
    );
  }
);

/**
 * Concept 49 — "iOS Lock Screen"
 * Iconic iOS depth-effect Lock Screen composition: crisp date & Hijri line above
 * a bold centered display clock floating over the upper canopy, Live Activity pill,
 * and translucent horizontal prayer widget strip anchored cleanly at the bottom.
 */
export const MistyAppleLockScreenLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleLockScreenLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_ios_lockscreen"
        className="w-full h-full flex flex-col justify-between items-center relative z-10"
        style={{ padding: `20px 26px ${hasTicker ? '46px' : '20px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Centered Lock Screen Date + Time */}
        <header className="flex flex-col items-center shrink-0">
          <div data-testid="tv-header-calendar" className="flex items-center gap-[10px] text-[14px] font-semibold" style={{ color: a.textPrimary, textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}>
            <span>{gregText}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span style={{ color: a.gold }}>{hijriText}</span>
          </div>
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[12px] leading-none mt-[4px]" style={{ textShadow: '0 10px 36px rgba(0,0,0,0.72)' }}>
            <span className="font-bold tabular-nums tracking-[-0.04em]" style={{ fontSize: '120px', lineHeight: '98px', color: 'rgba(246, 251, 248, 0.94)' }}>
              {clockTimeStr}
            </span>
            <div className="flex flex-col items-start gap-[5px] pb-[8px] tracking-normal whitespace-nowrap">
              <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
              <span className="text-[26px] font-semibold tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
            </div>
          </button>

          {/* Compact Lock Screen Complication Row */}
          <div className="flex items-center gap-[14px] mt-[8px] text-[12.5px] font-medium tabular-nums" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            <h1 className="font-semibold" style={{ color: a.textPrimary }}>{masjidName}</h1>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="inline-flex items-center gap-[4px] font-semibold" style={{ color: a.textPrimary }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Live Activity Banner + Sehri/Iftar */}
        <section className="relative w-full flex flex-col items-center justify-center gap-[10px] flex-1 min-h-0">
          <div
            className="w-full max-w-[540px] px-[22px] py-[13px] flex flex-col gap-[8px]"
            style={{
              borderRadius: '26px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.glassShadow,
            }}
          >
            <div className="flex items-center justify-between gap-[12px]">
              <div className="flex items-center gap-[10px] min-w-0">
                <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-medium" style={{ color: a.textTertiary }}>{isEn ? 'Live Activity · Up Next' : 'लाइव · अगली नमाज़'}</div>
                  <div className="text-[17px] font-semibold truncate" style={{ color: a.textPrimary }}>{nextEventPrayerName} {evType}</div>
                </div>
              </div>
              <span className="text-[30px] font-bold tabular-nums leading-none shrink-0" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <div className="w-full h-[4px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${a.mint}, ${a.gold})`, transition: 'width 450ms ease' }} />
            </div>
          </div>

          <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          {ambientOverlaySlot}
        </section>

        {/* Bottom 5-Prayer Lock Screen Widget Strip */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="w-full grid grid-cols-5 gap-[9px] shrink-0 h-[96px]"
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
                  <span className="text-[17px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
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
                    <span className="text-[17px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="text-[9.5px] mb-[2px]" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</span>
                    <span className="text-[22px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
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
