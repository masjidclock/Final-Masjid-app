import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { APPLE_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

/**
 * Concept 60 — "Spatial Ornament"
 * visionOS inspired detached vertical glass clock ornament beside an airy forest vista
 * and a wide floating bottom prayer toolbar pill.
 */
export const MistyAppleVisionOrnamentLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleVisionOrnamentLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const [hh, mm] = clockTimeStr.split(':');

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_vision_ornament"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <section className="relative flex-1 min-h-0 flex items-center gap-[22px] pb-[14px]">
          {/* Detached Vertical Glass Clock Ornament */}
          <aside
            className="w-[152px] h-full shrink-0 flex flex-col items-center justify-between py-[22px] px-[14px]"
            style={{
              borderRadius: '44px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.dockShadow,
            }}
          >
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[36px] w-auto aspect-[0.827] object-contain" />
            <button type="button" onClick={onClockClick} className="focus:outline-none flex flex-col items-center leading-none gap-[2px]">
              <span className="font-bold tabular-nums tracking-[-0.04em]" style={{ fontSize: '64px', lineHeight: '56px', color: a.textPrimary }}>{hh}</span>
              <span className="font-bold tabular-nums tracking-[-0.04em]" style={{ fontSize: '64px', lineHeight: '56px', color: a.mint }}>{mm}</span>
              <span className="text-[14px] font-semibold mt-[6px] tabular-nums" style={{ color: a.gold }}>{clockPeriodStr} :{clockSecStr}</span>
            </button>
            <div className="flex flex-col items-center gap-[4px] text-[11px] tabular-nums" style={{ color: a.textSecondary }}>
              <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
            </div>
          </aside>

          {/* Spacious Forest Identity + Countdown */}
          <div className="flex-1 h-full flex flex-col justify-between py-[12px]">
            <div className="flex items-start justify-between gap-[12px]">
              <div className="min-w-0">
                <h1 className="text-[28px] font-bold tracking-tight truncate" style={{ color: a.textPrimary, textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[14px] font-medium mt-[2px]" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
                  {gregText} · <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
                </div>
              </div>
              <div className="px-[16px] py-[8px] rounded-full flex items-center gap-[6px] text-[15px] font-semibold tabular-nums" style={{ backgroundColor: a.surfaceElevated, border: `1px solid ${a.border}`, backdropFilter: a.blur, WebkitBackdropFilter: a.blur, color: a.textPrimary }}>
                <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
              </div>
            </div>

            <div className="flex items-end justify-between gap-[16px]">
              <div style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
                <div className="text-[14px] font-medium" style={{ color: a.mint }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</div>
                <div className="text-[54px] font-bold tabular-nums leading-none mt-[2px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</div>
              </div>
              <div className="flex flex-col items-end gap-[8px]">
                <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
                <span className="text-[12.5px] font-semibold tabular-nums" style={{ color: a.amber, textShadow: '0 1px 8px rgba(0,0,0,0.85)' }}>
                  {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
                </span>
              </div>
            </div>
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Floating Wide Bottom Prayer Ornament */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="w-full h-[100px] px-[10px] py-[10px] grid grid-cols-5 gap-[8px] shrink-0"
          style={{
            borderRadius: '34px',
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
                className="flex flex-col justify-between px-[14px] py-[8px]"
                style={{
                  borderRadius: '24px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'rgba(255,255,255,0.03)',
                  border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : 'transparent'}`,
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
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap leading-none">
                  <span className="text-[17px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  <span className="text-[23px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                    {jf.time} <span className="text-[8.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                  </span>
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
 * Concept 61 — "Stage Manager"
 * iPadOS Stage Manager aesthetic: crisp stacked mini prayer windows on the left framing
 * a prominent centered-right frosted hero clock window.
 */
export const MistyAppleIpadStageLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleIpadStageLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_ipad_stage"
        className="w-full h-full flex items-stretch gap-[24px] relative z-10"
        style={{ padding: `20px 26px ${hasTicker ? '48px' : '20px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Left Stage Manager Mini Window Strip */}
        <aside className="w-[272px] shrink-0 flex flex-col justify-between gap-[10px]">
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="flex-1 px-[16px] py-[10px] flex flex-col justify-between"
                style={{
                  borderRadius: '20px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                  backgroundImage: a.sheen,
                  border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                  backdropFilter: a.blur,
                  WebkitBackdropFilter: a.blur,
                  boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                  transform: isNxt ? 'translateX(6px) scale(1.02)' : 'none',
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
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap leading-none">
                  <span className="text-[17px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  <span className="text-[23px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                    {jf.time} <span className="text-[8.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </aside>

        {/* Main Center-Right Hero Stage Window */}
        <section
          className="relative flex-1 min-w-0 flex flex-col justify-between p-[28px]"
          style={{
            borderRadius: '34px',
            backgroundColor: a.surface,
            backgroundImage: a.sheen,
            border: `1px solid ${a.borderStrong}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.dockShadow,
          }}
        >
          <div className="flex items-center justify-between gap-[12px]">
            <div className="flex items-center gap-[10px] min-w-0">
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0" />
              <div className="min-w-0">
                <h1 className="text-[19px] font-semibold truncate" style={{ color: a.textPrimary }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[12px] whitespace-nowrap" style={{ color: a.textSecondary }}>
                  {gregText} · <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-[6px] text-[15px] font-semibold tabular-nums shrink-0" style={{ color: a.textPrimary }}>
              <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </div>
          </div>

          <div className="flex flex-col items-start">
            <span className="text-[13.5px] font-semibold mb-[6px]" style={{ color: a.mint }}>
              {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '126px', lineHeight: '104px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[5px] pb-[8px] tracking-normal whitespace-nowrap">
                <span className="text-[23px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[29px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>

            <div className="w-full max-w-[480px] mt-[18px]">
              <div className="flex items-baseline justify-between mb-[6px]">
                <span className="text-[14px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</span>
                <span className="text-[32px] font-bold tabular-nums leading-none" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              </div>
              <div className="w-full h-[4px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${a.mint}, ${a.gold})`, transition: 'width 450ms ease' }} />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between gap-[12px] pt-[12px] border-t" style={{ borderColor: a.divider }}>
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
            <div className="flex items-center gap-[14px] text-[12.5px] tabular-nums" style={{ color: a.textSecondary }}>
              <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              <span style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}</span>
            </div>
          </div>
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);

/**
 * Concept 62 — "Keynote Minimal"
 * Pure Apple Keynote slide composition: vast uncluttered sunlit forest canvas, refined
 * left-aligned typography, single razor-thin hairline rule, and unboxed 5-column prayer row.
 */
export const MistyAppleKeynoteHeroLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleKeynoteHeroLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_keynote_hero"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `24px 36px ${hasTicker ? '48px' : '24px'}`, fontFamily: APPLE_FONT }}
      >
        <header className="flex items-center justify-between gap-[14px] shrink-0">
          <div className="flex items-center gap-[10px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[17px] font-medium tracking-tight truncate" style={{ color: a.textPrimary, textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>{masjidName}</h1>
          </div>
          <div data-testid="tv-header-calendar" className="flex items-center gap-[12px] text-[12.5px] font-medium tabular-nums shrink-0" style={{ color: a.textSecondary, textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
            <span>{gregText}</span>
            <span style={{ color: a.gold }}>{hijriText}</span>
            <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="inline-flex items-center gap-[3px]" style={{ color: a.textPrimary }}>{weatherIcon}{weatherTempText}</span>
          </div>
        </header>

        <section className="relative flex-1 min-h-0 flex items-end justify-between gap-[24px] pb-[24px]">
          <div className="flex flex-col">
            <div className="text-[15px] font-medium mb-[6px]" style={{ color: a.textSecondary, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>
              {nextEventPrayerName} {evType} {isEn ? 'begins in' : 'में शेष'}{' '}
              <span className="font-semibold tabular-nums ml-[4px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[14px] leading-none" style={{ textShadow: '0 10px 38px rgba(0,0,0,0.78)' }}>
              <span className="font-semibold tabular-nums tracking-[-0.045em]" style={{ fontSize: '132px', lineHeight: '108px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[5px] pb-[10px] tracking-normal whitespace-nowrap">
                <span className="text-[24px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[30px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
          </div>

          <div className="flex flex-col items-end gap-[8px] pb-[8px]">
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="bare" />
            <span className="text-[13px] font-medium tabular-nums" style={{ color: a.amber, textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </span>
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Minimal Hairline Unboxed 5-Column Prayer Row */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="w-full pt-[14px] border-t grid grid-cols-5 gap-[20px] shrink-0"
          style={{ borderColor: 'rgba(255,255,255,0.22)', textShadow: '0 2px 12px rgba(0,0,0,0.92)' }}
        >
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div key={item.en || idx} className="flex flex-col gap-[6px]">
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[19px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span className="text-[10.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap leading-none">
                  <span className="text-[18px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  <span className="text-[25px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                    {jf.time} <span className="text-[9.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                  </span>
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
 * Concept 63 — "Floating Menu"
 * Pinned top-center frosted capsule menu bar above wide open sunlit canopy and
 * twin elevated Liquid Glass cards (Left: Clock & Countdown · Right: 5 Prayers).
 */
export const MistyAppleMenuBarFloatLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleMenuBarFloatLayout(props) {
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
        data-misty-layout="apple_menubar_float"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 26px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Pinned Top-Center Floating Menu Bar */}
        <div className="flex justify-center shrink-0">
          <header
            className="inline-flex items-center gap-[16px] px-[20px] h-[42px] rounded-full max-w-full"
            style={{
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.glassShadow,
            }}
          >
            <div className="flex items-center gap-[8px] min-w-0">
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[22px] w-auto aspect-[0.827] object-contain shrink-0" />
              <h1 className="text-[14.5px] font-semibold truncate max-w-[260px]" style={{ color: a.textPrimary }}>{masjidName}</h1>
            </div>
            <div className="w-px h-[16px]" style={{ backgroundColor: a.divider }} />
            <div data-testid="tv-header-calendar" className="flex items-center gap-[10px] text-[12px] tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textSecondary }}>
              <span>{gregText}</span>
              <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            </div>
            <div className="w-px h-[16px]" style={{ backgroundColor: a.divider }} />
            <div className="flex items-center gap-[10px] text-[12px] tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textPrimary }}>
              <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
              <span className="inline-flex items-center gap-[3px] font-semibold"><span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            </div>
          </header>
        </div>

        {/* Twin Floating Bottom Liquid Glass Cards */}
        <section className="relative flex-1 min-h-0 flex items-end justify-between gap-[20px]">
          {/* Left Floating Clock Card */}
          <div
            className="w-[412px] shrink-0 p-[22px] flex flex-col gap-[12px]"
            style={{
              borderRadius: '28px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.dockShadow,
            }}
          >
            <div className="flex items-center justify-between text-[12.5px] font-semibold">
              <span style={{ color: a.mint }}>{isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}</span>
              <span className="tabular-nums" style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}</span>
            </div>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[10px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '96px', lineHeight: '82px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[4px] pb-[6px] tracking-normal whitespace-nowrap">
                <span className="text-[20px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[24px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
            <div className="flex items-baseline justify-between pt-[8px] border-t" style={{ borderColor: a.divider }}>
              <span className="text-[12.5px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType}</span>
              <span className="text-[28px] font-bold tabular-nums leading-none" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
          </div>

          {/* Right Floating Prayer Card */}
          <aside
            className="w-[388px] shrink-0 p-[14px] flex flex-col gap-[6px]"
            style={{
              borderRadius: '28px',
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
                  className="px-[16px] h-[52px] rounded-[18px] flex items-center justify-between gap-[8px]"
                  style={{
                    backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'transparent',
                    border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : 'transparent'}`,
                  }}
                >
                  <div className="flex items-baseline gap-[6px] min-w-0">
                    <span className="text-[18.5px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                      {isEn ? item.en : item.name}
                    </span>
                    {(isNxt || isCur) && (
                      <span className="text-[9.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                        {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[17.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[23px] font-extrabold min-w-[80px] text-right" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </aside>
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);

/**
 * Concept 64 — "Tahoe Liquid"
 * macOS Tahoe / iOS Liquid Glass grand finale: refractive capsule header, softly framed
 * floating bezel clock paired with a clean next-prayer capsule, and elevated 5-across capsules.
 */
export const MistyAppleTahoeZenLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleTahoeZenLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_tahoe_zen"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Refractive Split Capsule Header */}
        <header className="flex items-center justify-between gap-[12px] shrink-0">
          <div
            className="flex items-center gap-[10px] px-[16px] h-[44px] rounded-full min-w-0"
            style={{
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.glassShadow,
            }}
          >
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[24px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[15.5px] font-semibold truncate max-w-[300px]" style={{ color: a.textPrimary }}>{masjidName}</h1>
          </div>

          <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" compact />

          <div
            data-testid="tv-header-calendar"
            className="flex items-center gap-[10px] px-[16px] h-[44px] rounded-full text-[12px] tabular-nums whitespace-nowrap shrink-0"
            style={{
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.glassShadow,
              color: a.textSecondary,
            }}
          >
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
            <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
            <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
            <span className="inline-flex items-center gap-[3px] font-semibold" style={{ color: a.textPrimary }}>
              <span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
          </div>
        </header>

        {/* Center Bezel Clock + Countdown Capsule */}
        <section className="relative flex-1 min-h-0 flex items-center justify-between gap-[24px] py-[12px]">
          <div
            className="flex items-center gap-[18px] px-[30px] py-[20px]"
            style={{
              borderRadius: '40px',
              backgroundColor: a.surface,
              backgroundImage: a.sheen,
              border: `1.5px solid ${a.borderStrong}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.dockShadow,
            }}
          >
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '122px', lineHeight: '100px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[5px] pb-[8px] tracking-normal whitespace-nowrap">
                <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[28px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
          </div>

          <div
            className="w-[310px] shrink-0 p-[22px] flex flex-col gap-[12px]"
            style={{
              borderRadius: '34px',
              backgroundColor: a.surfaceElevated,
              backgroundImage: a.sheen,
              border: `1px solid ${a.borderNext}`,
              backdropFilter: a.blur,
              WebkitBackdropFilter: a.blur,
              boxShadow: a.nextShadow,
            }}
          >
            <div className="flex items-center justify-between text-[12px] font-semibold">
              <span style={{ color: a.mint }}>{currentPrayerName}</span>
              <span style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}</span>
            </div>
            <div>
              <div className="text-[12.5px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</div>
              <div className="text-[44px] font-bold tabular-nums leading-none mt-[2px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</div>
            </div>
            <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${a.mint}, ${a.gold})`, transition: 'width 450ms ease' }} />
            </div>
            <div className="text-[11px] font-medium" style={{ color: a.textTertiary }}>{gregText}</div>
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Bottom Elevated Liquid Glass Prayer Capsules */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[10px] shrink-0 h-[100px]"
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
                  borderRadius: '26px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                  backgroundImage: a.sheen,
                  border: `1.5px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                  backdropFilter: a.blur,
                  WebkitBackdropFilter: a.blur,
                  boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                  transform: isNxt ? 'translateY(-4px)' : 'none',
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
