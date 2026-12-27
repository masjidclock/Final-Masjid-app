import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { M3_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Concept 25 — "M3 Pixel Home"
 * Google Pixel / Android TV Material You layout: At-a-Glance tonal header pill,
 * monumental two-tone clock on left, and rounded-24px tonal prayer cards stacked right.
 */
export const MistyM3PixelClockLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3PixelClockLayout(props) {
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
        data-misty-layout="m3_pixel_clock"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '20px'}` }}
      >
        {/* At-a-Glance top row */}
        <header className="flex items-center justify-between gap-[12px]">
          <div
            className="flex items-center gap-[10px] px-[14px] py-[7px] rounded-full"
            style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
          >
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[28px] w-auto aspect-[0.827] object-contain" />
            <h1 className="font-semibold text-[16px] whitespace-nowrap" style={{ color: m.onSurface }}>{masjidName}</h1>
          </div>

          <div
            data-testid="tv-header-calendar"
            className="flex items-center gap-[12px] px-[16px] py-[7px] rounded-full text-[12px] tabular-nums"
            style={{ backgroundColor: m.surfaceContainerHigh, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, color: m.onSurfaceVariant }}
          >
            <span>{gregText}</span>
            <span style={{ color: m.secondary, fontWeight: 600 }}>{hijriText}</span>
            <span className="flex items-center gap-[4px]" style={{ color: m.onSurface }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Main 2-column Pixel split */}
        <section className="flex-1 min-h-0 flex items-center justify-between gap-[28px] py-[8px]">
          <div className="flex-1 flex flex-col justify-center">
            <div
              className="w-fit px-[14px] py-[5px] rounded-full text-[12px] font-semibold mb-[10px]"
              style={{ backgroundColor: m.primaryContainer, color: m.onPrimaryContainer }}
            >
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>

            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 8px 34px rgba(0,0,0,0.75)' }}>
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '120px', lineHeight: '98px', color: m.onSurface }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[4px] pb-[10px] tracking-normal">
                <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                <span className="text-[26px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
              </div>
            </button>

            <div className="flex items-center gap-[10px] mt-[18px]">
              <div
                className="px-[18px] py-[10px] rounded-full flex items-center gap-[10px]"
                style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer, boxShadow: m.elevation1 }}
              >
                <span className="text-[12.5px] font-medium">{nextEventPrayerName} {evType}</span>
                <span className="text-[24px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              </div>
              <div
                className="px-[14px] py-[10px] rounded-full flex items-center gap-[10px] text-[12px] tabular-nums"
                style={{ backgroundColor: m.surfaceContainer, color: m.onSurfaceVariant, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}
              >
                <span className="flex items-center gap-[3px]" style={{ color: m.onSurface }}><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
                <span className="flex items-center gap-[3px]" style={{ color: m.onSurface }}><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              </div>
            </div>
            <div className="mt-[10px]">
              <MistySehriIftarStrip
                ramadanSehriEnd={ramadanSehriEnd}
                ramadanIftar={ramadanIftar}
                fmt12={fmt12}
                isEn={isEn}
                variant="material"
              />
            </div>
          </div>

          {/* Right stacked M3 tonal prayer cards */}
          <aside className="w-[368px] shrink-0 flex flex-col gap-[8px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="px-[18px] py-[11px] flex items-center justify-between gap-[8px]"
                  style={{
                    borderRadius: isNxt ? '28px' : '20px',
                    backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : m.surfaceContainer,
                    backdropFilter: m.scrimBlur,
                    WebkitBackdropFilter: m.scrimBlur,
                    boxShadow: m.elevation1,
                  }}
                >
                  <div className="flex items-center gap-[7px] min-w-0">
                    <span className="text-[18px] font-semibold truncate" style={{ color: isNxt ? m.onSecondaryContainer : isCur ? m.onPrimaryContainer : m.onSurface }}>
                      {isEn ? item.en : item.name}
                    </span>
                    {isNxt && <span className="text-[10px] font-bold shrink-0" style={{ color: m.secondary }}>{isEn ? 'Next' : 'अगली'}</span>}
                  </div>
                  <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[17.5px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                    <span className="text-[23.5px] font-extrabold" style={{ color: isNxt ? m.secondary : m.onSurface }}>
                      {jf.time} <span className="text-[9.5px] font-medium" style={{ color: m.onSurfaceVariant }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="flex items-center justify-between px-[18px] py-[6px] text-[12px] tabular-nums" style={{ color: m.onSurfaceVariant }}>
              <span style={{ color: m.tertiary }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
              <span className="font-semibold" style={{ color: m.onSurface }}>{jJ.time} {jJ.period}</span>
            </div>
          </aside>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 26 — "M3 Nav Rail"
 * Canonical Material Design 3 Navigation Rail on the left showing prayer indicators
 * with active stadium pill, opening into an expansive rounded-28px tonal sheet on the right.
 */
export const MistyM3NavRailLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3NavRailLayout(props) {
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
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const shortLabels = ['FJR', 'ZHR', 'ASR', 'MGB', 'ISH'];

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_nav_rail"
        className="w-full h-full flex gap-[14px] relative z-10"
        style={{ padding: `14px 18px ${hasTicker ? '44px' : '16px'}` }}
      >
        {/* Left Material 3 Navigation Rail */}
        <nav
          aria-label={isEn ? 'Prayer rail' : 'नमाज़ रेल'}
          className="w-[82px] shrink-0 rounded-[28px] py-[14px] px-[8px] flex flex-col items-center justify-between"
          style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
        >
          <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain" />
          <div className="flex flex-col gap-[8px] w-full items-center">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              return (
                <div key={item.en || idx} className="flex flex-col items-center gap-[2px] w-full">
                  <div
                    className="w-[54px] h-[28px] rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums"
                    style={{
                      backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : 'transparent',
                      color: isNxt ? m.secondary : isCur ? m.primary : m.onSurfaceVariant,
                    }}
                  >
                    {fmt12(item.jamaat).time}
                  </div>
                  <span className="text-[9.5px] font-semibold" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurfaceVariant }}>
                    {isEn ? shortLabels[idx] : item.name}
                  </span>
                </div>
              );
            })}
          </div>
          <div className="text-[10px] font-semibold tabular-nums" style={{ color: m.onSurface }}>
            {weatherTempText}
          </div>
        </nav>

        {/* Right Expansive Workspace */}
        <section className="flex-1 min-w-0 flex flex-col justify-between gap-[12px]">
          <header className="flex items-center justify-between px-[6px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}>
            <div>
              <h1 className="font-semibold text-[20px] leading-tight" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[12px]" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary, fontWeight: 600 }}>{hijriText}</span>
              </div>
            </div>
            <div className="flex items-center gap-[10px] text-[12px] tabular-nums px-[14px] py-[6px] rounded-full" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
              <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              <span className="flex items-center gap-[3px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            </div>
          </header>

          {/* Center Hero Clock & Tonal Countdown Surface */}
          <div className="flex-1 min-h-0 flex items-center justify-between gap-[20px]">
            <div className="flex flex-col gap-[12px]">
              <button type="button" onClick={onClockClick} className="text-left focus:outline-none" style={{ textShadow: '0 8px 34px rgba(0,0,0,0.8)' }}>
                <div className="text-[12px] font-semibold mb-[4px]" style={{ color: m.primary }}>
                  {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
                </div>
                <div className="flex items-end gap-[10px] leading-none">
                  <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '108px', lineHeight: '90px', color: m.onSurface }}>
                    {clockTimeStr}
                  </span>
                  <div className="flex flex-col gap-[3px] pb-[8px] tracking-normal">
                    <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                    <span className="text-[24px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
                  </div>
                </div>
              </button>
              <MistySehriIftarStrip
                ramadanSehriEnd={ramadanSehriEnd}
                ramadanIftar={ramadanIftar}
                fmt12={fmt12}
                isEn={isEn}
                variant="material"
              />
            </div>

            <div
              className="w-[290px] shrink-0 rounded-[28px] p-[20px] flex flex-col justify-between"
              style={{ backgroundColor: m.secondaryContainer, boxShadow: m.elevation2, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}
            >
              <span className="text-[11.5px] font-semibold" style={{ color: m.onSecondaryContainer }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</span>
              <span className="text-[40px] font-bold tabular-nums leading-none my-[10px]" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              <div className="w-full h-[6px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.secondary }} />
              </div>
              <div className="flex items-center justify-between text-[11.5px] mt-[12px] tabular-nums" style={{ color: m.onSecondaryContainer }}>
                <span>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
                <span className="font-bold">{jA.time} / {jJ.time}</span>
              </div>
            </div>
          </div>

          {/* Bottom 5-Tile M3 Schedule */}
          <div className="grid grid-cols-5 gap-[10px] shrink-0" style={{ height: '98px' }}>
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="rounded-[22px] px-[14px] py-[10px] flex flex-col justify-between"
                  style={{
                    backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : m.surfaceContainer,
                    backdropFilter: m.scrimBlur,
                    WebkitBackdropFilter: m.scrimBlur,
                    boxShadow: m.elevation1,
                  }}
                >
                  <span className="text-[15px] font-semibold truncate" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurface }}>
                    {isEn ? item.en : item.name}
                  </span>
                  <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                    <span className="text-[17px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                    <span className="text-[23px] font-extrabold" style={{ color: isNxt ? m.onSecondaryContainer : m.onSurface }}>{jf.time}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 27 — "M3 Tonal Bento"
 * Color-seeded Material You 28px rounded tonal bento tiles wrapping a clear canopy window.
 */
export const MistyM3TonalBentoLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3TonalBentoLayout(props) {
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
        data-misty-layout="m3_tonal_bento"
        className="w-full h-full grid grid-cols-12 grid-rows-6 gap-[12px] relative z-10"
        style={{ padding: `16px 20px ${hasTicker ? '44px' : '16px'}` }}
      >
        {/* Masjid Title Tile */}
        <div
          className="col-span-5 row-span-1 rounded-[24px] px-[18px] flex items-center gap-[10px]"
          style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
        >
          <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0" />
          <div className="min-w-0">
            <h1 className="font-semibold text-[16px] truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
            <div data-testid="tv-header-calendar" className="text-[11px] truncate" style={{ color: m.onSurfaceVariant }}>
              {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
            </div>
          </div>
        </div>

        {/* Open Forest Peek with floating Sehri/Iftar pill anchored at base */}
        <div className="col-span-4 row-span-4 rounded-[28px] flex items-end justify-center pb-[6px]">
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="material"
            compact
          />
        </div>

        {/* Weather / Sun Pill Tile */}
        <div
          className="col-span-3 row-span-1 rounded-[24px] px-[16px] flex items-center justify-between text-[12px] tabular-nums"
          style={{ backgroundColor: m.tertiaryContainer, color: m.onTertiaryContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}
        >
          <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
          <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
          <span className="flex items-center gap-[3px] font-bold"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
        </div>

        {/* Hero Clock Block */}
        <button
          type="button"
          onClick={onClockClick}
          className="col-span-5 row-span-3 rounded-[30px] p-[22px] flex flex-col justify-between text-left focus:outline-none"
          style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
        >
          <span className="self-start px-[12px] py-[3px] rounded-full text-[11px] font-semibold" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
            {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
          </span>
          <div className="flex items-end gap-[10px] leading-none">
            <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '94px', lineHeight: '80px', color: m.onSurface }}>
              {clockTimeStr}
            </span>
            <div className="flex flex-col gap-[3px] pb-[6px] tracking-normal whitespace-nowrap">
              <span className="text-[20px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
              <span className="text-[24px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
            </div>
          </div>
          <div className="w-full h-[6px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
            <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.primary }} />
          </div>
        </button>

        {/* Next Prayer Golden Bento */}
        <div
          className="col-span-3 row-span-3 rounded-[30px] p-[18px] flex flex-col justify-between"
          style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
        >
          <div className="text-[11px] font-semibold">{nextEventPrayerName} {evType}</div>
          <div className="text-[36px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</div>
          <div className="flex items-center justify-between pt-[10px] border-t text-[11.5px] tabular-nums" style={{ borderColor: 'rgba(253,234,168,0.18)' }}>
            <span>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
            <span className="font-bold">{jJ.time} {jJ.period}</span>
          </div>
        </div>

        {/* Full-width bottom 5-prayer pill row */}
        <div className="col-span-12 row-span-2 grid grid-cols-5 gap-[10px]">
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="rounded-[24px] px-[16px] py-[12px] flex flex-col justify-between"
                style={{
                  backgroundColor: isNxt ? m.primaryContainer : isCur ? m.surfaceContainerHighest : m.surfaceContainer,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: m.elevation1,
                }}
              >
                <div className="flex items-baseline justify-between">
                  <span className="text-[17px] font-semibold" style={{ color: isNxt ? m.onPrimaryContainer : isCur ? m.secondary : m.onSurface }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {isNxt && <span className="text-[10px] font-bold" style={{ color: m.primary }}>{isEn ? 'Next' : 'अगली'}</span>}
                </div>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                  <span className="text-[24px] font-extrabold" style={{ color: isNxt ? m.primary : m.onSurface }}>
                    {jf.time} <span className="text-[9.5px] font-medium" style={{ color: m.onSurfaceVariant }}>{jf.period}</span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 28 — "M3 Expressive"
 * Android 16 Material 3 Expressive: oversized soft squircle clock tile left,
 * stadium countdown badge, and stacked rounded-full horizontal prayer capsules right.
 */
export const MistyM3SquircleClockLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3SquircleClockLayout(props) {
    const m = M3_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType,
      nextEventSeconds, currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const [hr, min] = clockTimeStr.split(':');
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_squircle_clock"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 26px ${hasTicker ? '46px' : '20px'}` }}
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
          <div className="flex items-center gap-[10px] text-[12px] tabular-nums" style={{ color: m.onSurface }}>
            <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="flex items-center gap-[3px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
          </div>
        </header>

        <section className="flex-1 min-h-0 flex items-center justify-between gap-[34px]">
          {/* Oversized M3 Expressive Squircle Clock Badge */}
          <div className="flex flex-col items-center gap-[10px] ml-[12px]">
            <button
              type="button"
              onClick={onClockClick}
              className="w-[252px] h-[252px] flex flex-col items-center justify-center focus:outline-none"
              style={{
                borderRadius: '70px',
                backgroundColor: m.primaryContainer,
                backdropFilter: m.scrimBlur,
                WebkitBackdropFilter: m.scrimBlur,
                boxShadow: '0 24px 56px -12px rgba(0,0,0,0.62)',
              }}
            >
              <span className="text-[11.5px] font-semibold mb-[4px]" style={{ color: m.primary }}>
                {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <div className="font-bold tabular-nums leading-[0.9] tracking-[-0.04em]" style={{ fontSize: '84px', color: m.onPrimaryContainer }}>
                <div>{hr}</div>
                <div style={{ color: m.primary }}>{min}</div>
              </div>
              <div className="flex items-center gap-[8px] mt-[8px] text-[15px] font-bold tracking-normal">
                <span style={{ color: m.secondary }}>{clockPeriodStr}</span>
                <span className="tabular-nums" style={{ color: m.onPrimaryContainer }}>:{clockSecStr}</span>
              </div>
            </button>

            <div
              className="px-[22px] py-[7px] rounded-full flex items-center gap-[10px]"
              style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer, boxShadow: m.elevation1 }}
            >
              <span className="text-[12.5px] font-semibold">{nextEventPrayerName} {evType}</span>
              <span className="text-[22px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>

            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="material"
              compact
            />
          </div>

          {/* Right Stacked Rounded-Full Prayer Capsules */}
          <div className="flex-1 max-w-[500px] flex flex-col gap-[10px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="h-[62px] rounded-full px-[22px] flex items-center justify-between gap-[10px]"
                  style={{
                    backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : m.surfaceContainer,
                    color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                    backdropFilter: m.scrimBlur,
                    WebkitBackdropFilter: m.scrimBlur,
                    boxShadow: m.elevation1,
                  }}
                >
                  <span className="text-[20px] font-bold truncate">{isEn ? item.en : item.name}</span>
                  <div className="flex items-baseline gap-[16px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[18px] font-bold opacity-85">{af.time} <span className="text-[9.5px] font-medium">{af.period}</span></span>
                    <span className="text-[25px] font-extrabold">{jf.time} <span className="text-[10px] font-semibold opacity-85">{jf.period}</span></span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 29 — "M3 Bottom Sheet"
 * Authentic Material 3 persistent bottom sheet with rounded drag-handle pill
 * sliding gently over the lower canopy; upper half left wide open with floating clock.
 */
export const MistyM3SheetDrawerLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3SheetDrawerLayout(props) {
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
        data-misty-layout="m3_sheet_drawer"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ paddingBottom: hasTicker ? '34px' : '0px' }}
      >
        {/* Upper Open Forest Canvas (58%) */}
        <div className="flex-1 min-h-0 px-[28px] pt-[18px] pb-[14px] flex flex-col justify-between">
          <header className="flex items-start justify-between">
            <div className="flex items-center gap-[10px]" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[36px] w-auto aspect-[0.827] object-contain" />
              <div>
                <h1 className="font-semibold text-[19px] leading-tight" style={{ color: m.onSurface }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: m.onSurfaceVariant }}>
                  {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-[10px] px-[14px] py-[6px] rounded-full text-[12px] tabular-nums" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
              <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              <span className="flex items-center gap-[3px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            </div>
          </header>

          <div className="flex items-end justify-between gap-[16px]">
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 8px 36px rgba(0,0,0,0.85)' }}>
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '112px', lineHeight: '92px', color: m.onSurface }}>
                {clockTimeStr}
              </span>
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
              className="mb-[8px]"
            />
          </div>
        </div>

        {/* Material 3 Persistent Bottom Sheet */}
        <section
          className="w-full rounded-t-[32px] px-[26px] pt-[10px] pb-[18px] shrink-0"
          style={{
            backgroundColor: m.surfaceContainerLow,
            backdropFilter: m.scrimBlur,
            WebkitBackdropFilter: m.scrimBlur,
            boxShadow: '0 -12px 44px rgba(0,0,0,0.55)',
          }}
        >
          {/* Sheet Drag Handle */}
          <div className="w-[44px] h-[4px] rounded-full mx-auto mb-[12px]" style={{ backgroundColor: 'rgba(236,244,240,0.28)' }} />

          <div className="flex items-center justify-between gap-[18px] mb-[12px]">
            <div className="flex items-center gap-[12px]">
              <span className="px-[12px] py-[4px] rounded-full text-[11px] font-semibold" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
                {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <span className="text-[13px]" style={{ color: m.onSurfaceVariant }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </span>
              <span className="text-[26px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <div className="flex items-center gap-[12px]">
              <div className="w-[150px] h-[6px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.12)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.secondary }} />
              </div>
              <span className="text-[11.5px] font-semibold tabular-nums" style={{ color: m.tertiary }}>
                {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-5 gap-[10px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="rounded-[20px] px-[14px] py-[10px] flex flex-col justify-between"
                  style={{
                    height: '90px',
                    backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : m.surfaceContainerHigh,
                  }}
                >
                  <span className="text-[15.5px] font-semibold truncate" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurface }}>
                    {isEn ? item.en : item.name}
                  </span>
                  <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                    <span className="text-[17px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                    <span className="text-[24px] font-extrabold" style={{ color: isNxt ? m.onSecondaryContainer : m.onSurface }}>{jf.time}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);
