import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { M3_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Concept 30 — "M3 Segmented"
 * Centered hero clock floating over the canopy above a seamlessly joined
 * Material 3 connected segmented prayer bar.
 */
export const MistyM3SegmentedBarLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3SegmentedBarLayout(props) {
    const m = M3_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType,
      nextEventSeconds, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_segmented_bar"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '22px'}` }}
      >
        <header className="flex items-center justify-between" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
          <div className="flex items-center gap-[10px]">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain" />
            <div>
              <h1 className="font-semibold text-[18px] leading-tight" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-[12px] text-[12px] tabular-nums" style={{ color: m.onSurface }}>
            <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="flex items-center gap-[3px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            <span style={{ color: m.tertiary }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}</span>
          </div>
        </header>

        <section className="flex-1 min-h-0 flex flex-col items-center justify-center text-center">
          <div className="px-[14px] py-[4px] rounded-full text-[11.5px] font-semibold mb-[8px]" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
            {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
          </div>
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 8px 38px rgba(0,0,0,0.82)' }}>
            <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '126px', lineHeight: '104px', color: m.onSurface }}>{clockTimeStr}</span>
            <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal">
              <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
              <span className="text-[26px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
            </div>
          </button>
          <div className="mt-[14px] px-[20px] py-[7px] rounded-full flex items-center gap-[10px]" style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
            <span className="text-[13px]" style={{ color: m.onSurfaceVariant }}>{nextEventPrayerName} {evType}</span>
            <span className="text-[22px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
          </div>
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="material"
            className="mt-[10px]"
          />
        </section>

        {/* M3 Connected Segmented Button Group */}
        <nav aria-label={isEn ? 'Segmented schedule' : 'सेगमेंटेड समय'} className="grid grid-cols-5 gap-[3px] shrink-0" style={{ height: '100px' }}>
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            const leftRad = idx === 0 || isNxt || isCur ? '28px' : '8px';
            const rightRad = idx === 4 || isNxt || isCur ? '28px' : '8px';
            return (
              <div
                key={item.en || idx}
                className="px-[14px] py-[11px] flex flex-col justify-between"
                style={{
                  borderRadius: `${leftRad} ${rightRad} ${rightRad} ${leftRad}`,
                  backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : m.surfaceContainer,
                  color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: m.elevation1,
                }}
              >
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[17px] font-bold truncate">{isEn ? item.en : item.name}</span>
                  {isNxt && <span className="text-[10px] font-bold shrink-0">{isEn ? 'NEXT' : 'अगली'}</span>}
                </div>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold opacity-85">{af.time}</span>
                  <span className="text-[24px] font-extrabold">{jf.time} <span className="text-[9.5px] font-medium opacity-85">{jf.period}</span></span>
                </div>
              </div>
            );
          })}
        </nav>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 31 — "M3 Hero Surface"
 * Monumental 32px rounded M3 Surface Card anchored left beside crisp slim right tiles.
 */
export const MistyM3HeroCardLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3HeroCardLayout(props) {
    const m = M3_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType,
      nextEventSeconds, nextEventProgressPct, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_hero_card"
        className="w-full h-full flex items-end justify-between gap-[18px] relative z-10"
        style={{ padding: `20px 24px ${hasTicker ? '46px' : '22px'}` }}
      >
        {/* Left Monumental 32px M3 Hero Card */}
        <section
          className="w-[500px] shrink-0 rounded-[32px] p-[24px] flex flex-col justify-between"
          style={{
            height: '364px',
            backgroundColor: m.surfaceContainerLow,
            backdropFilter: m.scrimBlur,
            WebkitBackdropFilter: m.scrimBlur,
            boxShadow: m.elevation2,
          }}
        >
          <div className="flex items-start justify-between gap-[12px]">
            <div className="flex items-center gap-[10px] min-w-0">
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0" />
              <div className="min-w-0">
                <h1 className="font-semibold text-[18px] truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: m.onSurfaceVariant }}>
                  {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
                </div>
              </div>
            </div>
            <div className="px-[10px] py-[4px] rounded-full text-[11.5px] font-bold flex items-center gap-[4px] shrink-0" style={{ backgroundColor: m.surfaceContainerHigh, color: m.onSurface }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </div>
          </div>

          <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none my-auto">
            <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '108px', lineHeight: '90px', color: m.onSurface }}>{clockTimeStr}</span>
            <div className="flex flex-col gap-[3px] pb-[8px] tracking-normal">
              <span className="text-[21px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
              <span className="text-[24px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
            </div>
          </button>

          <div>
            <div className="flex items-baseline justify-between mb-[8px]">
              <span className="text-[13px] font-semibold" style={{ color: m.primary }}>
                {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
                <span className="mx-[8px] opacity-40">·</span>
                <span style={{ color: m.onSurfaceVariant }}>{nextEventPrayerName} {evType}</span>
              </span>
              <span className="text-[28px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <div className="w-full h-[6px] rounded-full overflow-hidden mb-[10px]" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${m.primary}, ${m.secondary})` }} />
            </div>
            <div className="mb-[9px]">
              <MistySehriIftarStrip
                ramadanSehriEnd={ramadanSehriEnd}
                ramadanIftar={ramadanIftar}
                fmt12={fmt12}
                isEn={isEn}
                variant="inline"
              />
            </div>
            <div className="flex items-center justify-between text-[11.5px] tabular-nums" style={{ color: m.onSurfaceVariant }}>
              <div className="flex items-center gap-[12px]">
                <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
                <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              </div>
              <span style={{ color: m.tertiary }}>{isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}</span>
            </div>
          </div>
        </section>

        {/* Right Slim Tonal Prayer Tile Stack */}
        <aside className="flex-1 max-w-[392px] flex flex-col gap-[8px]">
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="h-[62px] rounded-[22px] px-[18px] flex items-center justify-between gap-[8px]"
                style={{
                  backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : m.surfaceContainer,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: m.elevation1,
                }}
              >
                <span className="text-[19px] font-semibold truncate" style={{ color: isNxt ? m.onSecondaryContainer : isCur ? m.primary : m.onSurface }}>
                  {isEn ? item.en : item.name}
                </span>
                <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                  <span className="text-[17.5px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                  <span className="text-[24px] font-extrabold" style={{ color: isNxt ? m.secondary : m.onSurface }}>{jf.time} <span className="text-[9.5px] font-medium" style={{ color: m.onSurfaceVariant }}>{jf.period}</span></span>
                </div>
              </div>
            );
          })}
        </aside>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 32 — "M3 Progress Ring"
 * Authentic Material 3 Circular Progress Indicator (thick rounded stroke cap)
 * framing the next-prayer countdown beside the digital clock & 5-card tonal dock.
 */
export const MistyM3RingGaugeLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3RingGaugeLayout(props) {
    const m = M3_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType,
      nextEventSeconds, nextEventProgressPct, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const r = 92;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - pct / 100);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_ring_gauge"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 24px ${hasTicker ? '46px' : '20px'}` }}
      >
        <header className="flex items-center justify-between" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
          <div className="flex items-center gap-[10px]">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain" />
            <div>
              <h1 className="font-semibold text-[18px] leading-tight" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-[12px] px-[14px] py-[6px] rounded-full text-[12px] tabular-nums" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
            <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="flex items-center gap-[3px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
          </div>
        </header>

        <section className="flex-1 min-h-0 flex items-center justify-center gap-[48px]">
          {/* M3 Circular Progress Gauge */}
          <div
            className="relative w-[224px] h-[224px] rounded-full flex items-center justify-center shrink-0"
            style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
          >
            <svg viewBox="0 0 220 220" className="w-full h-full -rotate-90">
              <circle cx="110" cy="110" r={r} fill="none" stroke="rgba(164,198,184,0.16)" strokeWidth="14" />
              <circle
                cx="110"
                cy="110"
                r={r}
                fill="none"
                stroke={m.secondary}
                strokeWidth="14"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-semibold" style={{ color: m.primary }}>{nextEventPrayerName} {evType}</span>
              <span className="text-[32px] font-bold tabular-nums leading-tight mt-[2px]" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              <span className="text-[10.5px] font-medium mt-[2px]" style={{ color: m.onSurfaceVariant }}>{Math.round(pct)}%</span>
            </div>
          </div>

          {/* Live Digital Clock */}
          <div className="flex flex-col" style={{ textShadow: '0 8px 34px rgba(0,0,0,0.85)' }}>
            <span className="text-[12.5px] font-semibold mb-[6px]" style={{ color: m.primary }}>
              {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none">
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '116px', lineHeight: '96px', color: m.onSurface }}>{clockTimeStr}</span>
              <div className="flex flex-col gap-[4px] pb-[8px] tracking-normal">
                <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                <span className="text-[26px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
              </div>
            </button>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="material"
              className="mt-[14px] w-fit"
            />
          </div>
        </section>

        <nav className="grid grid-cols-5 gap-[10px] shrink-0" style={{ height: '98px' }}>
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="rounded-[24px] px-[14px] py-[10px] flex flex-col justify-between"
                style={{
                  backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : m.surfaceContainer,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: m.elevation1,
                }}
              >
                <span className="text-[16px] font-semibold truncate" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurface }}>{isEn ? item.en : item.name}</span>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                  <span className="text-[23.5px] font-extrabold" style={{ color: isNxt ? m.onSecondaryContainer : m.onSurface }}>{jf.time} <span className="text-[9.5px] font-medium" style={{ color: m.onSurfaceVariant }}>{jf.period}</span></span>
                </div>
              </div>
            );
          })}
        </nav>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 33 — "M3 Tonal Chips"
 * Airy Pixel lock-screen clock with a horizontal M3 Assist Chip strip & bold rounded-2xl prayer deck.
 */
export const MistyM3ChipCloudLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3ChipCloudLayout(props) {
    const m = M3_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType,
      nextEventSeconds, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_chip_cloud"
        className="w-full h-full flex flex-col justify-between items-center relative z-10"
        style={{ padding: `20px 26px ${hasTicker ? '46px' : '20px'}` }}
      >
        <header className="flex items-center gap-[10px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
          <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[30px] w-auto aspect-[0.827] object-contain" />
          <h1 className="font-semibold text-[18px]" style={{ color: m.onSurface }}>{masjidName}</h1>
        </header>

        <section className="flex flex-col items-center">
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 10px 42px rgba(0,0,0,0.82)' }}>
            <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '124px', lineHeight: '102px', color: m.onSurface }}>{clockTimeStr}</span>
            <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal">
              <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
              <span className="text-[26px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
            </div>
          </button>

          {/* Horizontal M3 Assist Chip Bar */}
          <div className="flex flex-wrap items-center justify-center gap-[8px] mt-[18px] text-[12px] font-medium tabular-nums">
            <span data-testid="tv-header-calendar" className="px-[14px] py-[6px] rounded-[12px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              {gregText}
            </span>
            <span className="px-[14px] py-[6px] rounded-[12px]" style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer }}>
              {hijriText}
            </span>
            <span className="px-[14px] py-[6px] rounded-[12px]" style={{ backgroundColor: m.primaryContainer, color: m.onPrimaryContainer }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <span className="px-[14px] py-[6px] rounded-[12px] flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <SunriseIcon className="w-[14px] h-[14px]" />{sr.time}
            </span>
            <span className="px-[14px] py-[6px] rounded-[12px] flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <SunsetIcon className="w-[14px] h-[14px]" />{ss.time}
            </span>
            <span className="px-[14px] py-[6px] rounded-[12px] flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
            <span className="px-[14px] py-[6px] rounded-[12px]" style={{ backgroundColor: m.tertiaryContainer, color: m.onTertiaryContainer }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}
            </span>
          </div>

          <div className="mt-[12px] text-[14px] font-semibold" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)', color: m.onSurfaceVariant }}>
            {nextEventPrayerName} {evType} · <span className="text-[22px] font-bold tabular-nums" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
          </div>
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="material"
            className="mt-[10px]"
          />
        </section>

        <nav className="w-full grid grid-cols-5 gap-[10px] shrink-0" style={{ height: '96px' }}>
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="rounded-[24px] px-[14px] py-[10px] flex flex-col justify-between"
                style={{
                  backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : m.surfaceContainer,
                  color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: m.elevation1,
                }}
              >
                <span className="text-[16px] font-bold truncate">{isEn ? item.en : item.name}</span>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold opacity-85">{af.time}</span>
                  <span className="text-[23.5px] font-extrabold">{jf.time} <span className="text-[9.5px] font-medium opacity-85">{jf.period}</span></span>
                </div>
              </div>
            );
          })}
        </nav>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 34 — "M3 List-Detail"
 * Canonical Material Design 3 two-pane list-detail fold layout.
 */
export const MistyM3DualPaneLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3DualPaneLayout(props) {
    const m = M3_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType,
      nextEventSeconds, nextEventProgressPct, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const nextObj = isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
    const nA = fmt12(nextObj.adhan);
    const nJ = fmt12(nextObj.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_dual_pane"
        className="w-full h-full grid grid-cols-12 gap-[14px] relative z-10"
        style={{ padding: `16px 20px ${hasTicker ? '46px' : '18px'}` }}
      >
        {/* Left List Pane */}
        <aside
          className="col-span-5 rounded-[28px] p-[16px] flex flex-col justify-between"
          style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
        >
          <div className="flex items-center gap-[10px] pb-[10px] px-[6px]">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[32px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="font-semibold text-[15.5px] truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[10.5px] truncate" style={{ color: m.onSurfaceVariant }}>{gregText}</div>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-[6px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="px-[15px] py-[10px] rounded-full flex items-center justify-between gap-[8px]"
                  style={{
                    backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : 'transparent',
                    color: isNxt ? m.onSecondaryContainer : isCur ? m.onPrimaryContainer : m.onSurface,
                  }}
                >
                  <span className="text-[17px] font-semibold truncate">{isEn ? item.en : item.name}</span>
                  <div className="flex items-baseline gap-[11px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[17.5px] font-bold opacity-85">{af.time}</span>
                    <span className="text-[23px] font-extrabold" style={{ color: isNxt ? m.secondary : undefined }}>{jf.time} <span className="text-[9.5px] font-medium opacity-80">{jf.period}</span></span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="px-[14px] pt-[10px] border-t flex items-center justify-between text-[12px] tabular-nums" style={{ borderColor: m.outlineVariant, color: m.onSurfaceVariant }}>
            <span style={{ color: m.tertiary }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
            <span className="font-semibold" style={{ color: m.onSurface }}>{jA.time} / {jJ.time} {jJ.period}</span>
          </div>
        </aside>

        {/* Right Detail Pane */}
        <section
          className="col-span-7 rounded-[28px] p-[28px] flex flex-col justify-between"
          style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
        >
          <div className="flex items-center justify-between text-[12px] tabular-nums">
            <span className="px-[12px] py-[4px] rounded-full font-semibold" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
              {hijriText}
            </span>
            <div className="flex items-center gap-[12px]" style={{ color: m.onSurface }}>
              <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
              <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              <span className="flex items-center gap-[3px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            </div>
          </div>

          <button type="button" onClick={onClockClick} className="text-left focus:outline-none my-auto">
            <div className="text-[12.5px] font-semibold mb-[6px]" style={{ color: m.primary }}>
              {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <div className="flex items-end gap-[12px] leading-none">
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '112px', lineHeight: '92px', color: m.onSurface }}>{clockTimeStr}</span>
              <div className="flex flex-col gap-[4px] pb-[8px] tracking-normal">
                <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                <span className="text-[26px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
              </div>
            </div>
          </button>

          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="inline"
            className="mb-[12px]"
          />

          <div className="rounded-[24px] p-[18px]" style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer }}>
            <div className="flex items-baseline justify-between mb-[10px]">
              <div>
                <div className="text-[11px] font-semibold opacity-80">{nextEventPrayerName} {evType}</div>
                <div className="text-[36px] font-bold tabular-nums leading-none mt-[2px]" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</div>
              </div>
              <div className="text-right tabular-nums text-[12.5px] whitespace-nowrap">
                <div className="opacity-75">{isEn ? 'Adhan / Jamaat' : 'अज़ान / जमात'}</div>
                <div className="text-[21px] font-extrabold">{nA.time} / <span style={{ color: m.secondary }}>{nJ.time}</span></div>
              </div>
            </div>
            <div className="w-full h-[6px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.secondary }} />
            </div>
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);
