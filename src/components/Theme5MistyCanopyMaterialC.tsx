import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { M3_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Concept 35 — "M3 Top App Bar"
 * Center-aligned Material 3 top app bar framing an airy forest clock & rounded-28px footer bar.
 */
export const MistyM3AppBarLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3AppBarLayout(props) {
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
        data-misty-layout="m3_app_bar"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `14px 22px ${hasTicker ? '46px' : '18px'}` }}
      >
        {/* Center-Aligned M3 Top App Bar */}
        <header
          className="h-[58px] rounded-[20px] px-[18px] flex items-center justify-between shrink-0"
          style={{
            backgroundColor: m.surfaceContainerLow,
            backdropFilter: m.scrimBlur,
            WebkitBackdropFilter: m.scrimBlur,
            boxShadow: m.elevation1,
          }}
        >
          <div className="flex items-center gap-[10px] w-[260px] shrink-0 text-[11.5px] tabular-nums" style={{ color: m.onSurfaceVariant }}>
            <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
            <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
            <span className="flex items-center gap-[3px] text-[12px]" style={{ color: m.onSurface }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>

          <div className="flex items-center justify-center gap-[9px] min-w-0 flex-1">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[32px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="text-center min-w-0">
              <h1 className="font-semibold text-[16.5px] leading-tight truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[10.5px] leading-tight truncate" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
              </div>
            </div>
          </div>

          <div className="w-[260px] shrink-0 flex items-center justify-end gap-[8px]">
            <span className="px-[11px] py-[4px] rounded-full text-[11px] font-semibold whitespace-nowrap" style={{ backgroundColor: m.tertiaryContainer, color: m.onTertiaryContainer }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </span>
            <span className="px-[11px] py-[4px] rounded-full text-[11px] font-semibold whitespace-nowrap" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
          </div>
        </header>

        {/* Airy Forest Clock */}
        <section className="flex-1 min-h-0 flex flex-col items-center justify-center text-center">
          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 8px 40px rgba(0,0,0,0.84)' }}>
            <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '132px', lineHeight: '108px', color: m.onSurface }}>{clockTimeStr}</span>
            <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal whitespace-nowrap">
              <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
              <span className="text-[27px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
            </div>
          </button>

          <div className="mt-[14px] w-[420px] flex flex-col gap-[6px]">
            <div className="flex items-baseline justify-between px-[6px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>
              <span className="text-[13px] font-semibold" style={{ color: m.onSurfaceVariant }}>
                {nextEventPrayerName} {evType}
              </span>
              <span className="text-[24px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${m.primary}, ${m.secondary})` }} />
            </div>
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

        {/* Rounded-28px Unified M3 Footer Prayer Bar */}
        <nav
          aria-label={isEn ? 'Prayer times' : 'नमाज़ समय'}
          className="rounded-[28px] px-[10px] py-[10px] grid grid-cols-5 gap-[8px] shrink-0"
          style={{
            height: '104px',
            backgroundColor: m.surfaceContainerLow,
            backdropFilter: m.scrimBlur,
            WebkitBackdropFilter: m.scrimBlur,
            boxShadow: m.elevation2,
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
                className="rounded-[20px] px-[14px] py-[8px] flex flex-col justify-between"
                style={{
                  backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : 'rgba(255,255,255,0.03)',
                  color: isNxt ? m.onSecondaryContainer : isCur ? m.onPrimaryContainer : m.onSurface,
                }}
              >
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[16px] font-bold truncate">{isEn ? item.en : item.name}</span>
                  {isNxt && <span className="text-[9.5px] font-bold shrink-0" style={{ color: m.secondary }}>{isEn ? 'NEXT' : 'अगली'}</span>}
                </div>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold opacity-85">{af.time}</span>
                  <span className="text-[23.5px] font-extrabold" style={{ color: isNxt ? m.secondary : undefined }}>
                    {jf.time} <span className="text-[9.5px] font-medium opacity-85">{jf.period}</span>
                  </span>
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
 * Concept 36 — "M3 Capsule Stack"
 * Display-large clock floating over left sunlit canopy beside 5 stacked full-pill tonal prayer capsules.
 */
export const MistyM3StackedPillsLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3StackedPillsLayout(props) {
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
        data-misty-layout="m3_stacked_pills"
        className="w-full h-full flex items-stretch justify-between gap-[24px] relative z-10"
        style={{ padding: `20px 26px ${hasTicker ? '46px' : '22px'}` }}
      >
        {/* Left Display-Large Clock Over Forest */}
        <section className="flex-1 min-w-0 flex flex-col justify-between py-[4px]">
          <header className="flex items-center gap-[10px]" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[38px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="font-semibold text-[19px] leading-tight truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[12px]" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
              </div>
            </div>
          </header>

          <div>
            <span className="inline-flex items-center px-[13px] py-[4px] rounded-full text-[11.5px] font-semibold mb-[10px]" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <button type="button" onClick={onClockClick} className="block text-left focus:outline-none">
              <div className="flex items-end gap-[12px] leading-none" style={{ textShadow: '0 10px 42px rgba(0,0,0,0.84)' }}>
                <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '124px', lineHeight: '102px', color: m.onSurface }}>{clockTimeStr}</span>
                <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal whitespace-nowrap">
                  <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                  <span className="text-[27px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
                </div>
              </div>
            </button>

            <div className="mt-[18px] max-w-[440px] rounded-full px-[18px] py-[9px] flex items-center justify-between gap-[14px]" style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}>
              <div className="min-w-0">
                <div className="text-[11.5px] font-semibold truncate" style={{ color: m.onSurfaceVariant }}>{nextEventPrayerName} {evType}</div>
                <div className="w-[150px] h-[4px] rounded-full overflow-hidden mt-[4px]" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${m.primary}, ${m.secondary})` }} />
                </div>
              </div>
              <span className="text-[28px] font-bold tabular-nums leading-none shrink-0" style={{ color: m.secondary }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="material"
              className="mt-[10px]"
            />
          </div>

          <div className="flex items-center gap-[10px] text-[12px] tabular-nums">
            <span className="px-[12px] py-[5px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainerLow, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <SunriseIcon className="w-[14px] h-[14px]" />{sr.time}
            </span>
            <span className="px-[12px] py-[5px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainerLow, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <SunsetIcon className="w-[14px] h-[14px]" />{ss.time}
            </span>
            <span className="px-[12px] py-[5px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainerLow, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
            <span className="px-[12px] py-[5px] rounded-full" style={{ backgroundColor: m.tertiaryContainer, color: m.onTertiaryContainer }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </span>
          </div>
        </section>

        {/* Right Full-Pill Tonal Prayer Capsules */}
        <aside aria-label={isEn ? 'Prayer capsules' : 'नमाज़ समय'} className="w-[402px] shrink-0 flex flex-col justify-center gap-[12px]">
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="h-[68px] rounded-full px-[22px] flex items-center justify-between gap-[10px]"
                style={{
                  backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : m.surfaceContainer,
                  color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: isNxt ? m.elevation2 : m.elevation1,
                }}
              >
                <div className="flex flex-col leading-tight min-w-0">
                  <span className="text-[20px] font-bold truncate">{isEn ? item.en : item.name}</span>
                  <span className="text-[10.5px] font-semibold opacity-75">
                    {isNxt ? (isEn ? 'Next Prayer' : 'अगली नमाज़') : isCur ? (isEn ? 'Current' : 'अभी') : isEn ? 'Adhan · Jamaat' : 'अज़ान · जमात'}
                  </span>
                </div>
                <div className="flex items-baseline gap-[14px] tabular-nums whitespace-nowrap shrink-0">
                  <span className="text-[18px] font-bold opacity-85">{af.time}</span>
                  <span className="text-[26px] font-extrabold">
                    {jf.time} <span className="text-[10px] font-semibold opacity-85">{jf.period}</span>
                  </span>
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
 * Concept 37 — "M3 Surface Pair"
 * Twin equal-height 32px tonal surfaces symmetrically framing an open sunlit mist corridor.
 */
export const MistyM3SplitSurfacesLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3SplitSurfacesLayout(props) {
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
        data-misty-layout="m3_split_surfaces"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 24px ${hasTicker ? '46px' : '20px'}` }}
      >
        <header className="flex items-center justify-between gap-[12px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
          <div className="flex items-center gap-[10px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="font-semibold text-[18px] leading-tight truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[11.5px] truncate" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
              </div>
            </div>
          </div>
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="material"
            compact
          />
          <div className="flex items-center gap-[10px] text-[12px] tabular-nums shrink-0">
            <span className="px-[12px] py-[5px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <SunriseIcon className="w-[14px] h-[14px]" />{sr.time}
              <span className="mx-[5px] opacity-30">|</span>
              <SunsetIcon className="w-[14px] h-[14px]" />{ss.time}
            </span>
            <span className="px-[12px] py-[5px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
          </div>
        </header>

        {/* Twin Equal-Height 32px Tonal Surfaces */}
        <section className="flex items-center justify-between gap-[16px] my-auto">
          {/* Left Surface: Live Clock & Countdown */}
          <div
            className="w-[368px] h-[346px] shrink-0 rounded-[32px] p-[26px] flex flex-col justify-between"
            style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
          >
            <div className="flex items-center justify-between">
              <span className="px-[12px] py-[4px] rounded-full text-[11.5px] font-semibold" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
                {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <span className="text-[11.5px] font-medium" style={{ color: m.tertiary }}>
                {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}
              </span>
            </div>

            <button type="button" onClick={onClockClick} className="text-left focus:outline-none my-auto">
              <div className="flex items-end gap-[10px] leading-none">
                <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '94px', lineHeight: '80px', color: m.onSurface }}>{clockTimeStr}</span>
                <div className="flex flex-col gap-[3px] pb-[6px] tracking-normal whitespace-nowrap">
                  <span className="text-[19px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                  <span className="text-[22px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
                </div>
              </div>
            </button>

            <div className="rounded-[22px] p-[16px]" style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer }}>
              <div className="flex items-baseline justify-between mb-[8px]">
                <span className="text-[12px] font-semibold opacity-85">{nextEventPrayerName} {evType}</span>
                <span className="text-[26px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              </div>
              <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.14)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.secondary }} />
              </div>
            </div>
          </div>

          {/* Open Sunlit Mist Center */}
          <div className="flex-1 min-w-0" aria-hidden="true" />

          {/* Right Surface: Daily Schedule */}
          <nav
            aria-label={isEn ? 'Daily schedule' : 'दैनिक समय'}
            className="w-[402px] h-[346px] shrink-0 rounded-[32px] p-[22px] flex flex-col justify-between"
            style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
          >
            <div className="flex items-center justify-between px-[6px]">
              <span className="text-[12px] font-semibold" style={{ color: m.onSurfaceVariant }}>
                {isEn ? 'Daily Prayers' : 'दैनिक नमाज़'}
              </span>
              <span className="text-[11px] tabular-nums" style={{ color: m.onSurfaceVariant }}>
                {isEn ? 'Adhan · Jamaat' : 'अज़ान · जमात'}
              </span>
            </div>
            <div className="flex flex-col gap-[8px]">
              {prayers.slice(0, 5).map((raw, idx) => {
                const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                const af = fmt12(item.adhan);
                const jf = fmt12(item.jamaat);
                return (
                  <div
                    key={item.en || idx}
                    className="h-[52px] rounded-[18px] px-[16px] flex items-center justify-between gap-[8px]"
                    style={{
                      backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : 'rgba(255,255,255,0.04)',
                      color: isNxt ? m.onSecondaryContainer : isCur ? m.onPrimaryContainer : m.onSurface,
                    }}
                  >
                    <span className="text-[17px] font-semibold truncate">{isEn ? item.en : item.name}</span>
                    <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                      <span className="text-[17.5px] font-bold opacity-85">{af.time}</span>
                      <span className="text-[23.5px] font-extrabold" style={{ color: isNxt ? m.secondary : undefined }}>
                        {jf.time} <span className="text-[9.5px] font-medium opacity-80">{jf.period}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </nav>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 38 — "M3 Spotlight FAB"
 * Wide-open canopy with a bold floating Material 3 Extended FAB countdown pill above a clean bottom prayer bar.
 */
export const MistyM3FabSpotlightLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3FabSpotlightLayout(props) {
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
        data-misty-layout="m3_fab_spotlight"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '20px'}` }}
      >
        <header className="flex items-start justify-between" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
          <div className="flex items-center gap-[10px]">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[36px] w-auto aspect-[0.827] object-contain" />
            <div>
              <h1 className="font-semibold text-[18.5px] leading-tight" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[12px]" style={{ color: m.onSurfaceVariant }}>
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

        {/* Open Canopy Clock + Floating M3 Extended FAB */}
        <section className="flex-1 min-h-0 flex items-end justify-between pb-[18px]">
          <div style={{ textShadow: '0 10px 42px rgba(0,0,0,0.84)' }}>
            <div className="text-[13px] font-semibold mb-[4px]" style={{ color: m.primary }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none">
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '122px', lineHeight: '100px', color: m.onSurface }}>{clockTimeStr}</span>
              <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal whitespace-nowrap">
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
              className="mt-[10px]"
            />
          </div>

          {/* Material 3 Extended Floating Action Button */}
          <div
            className="h-[72px] rounded-[22px] pl-[20px] pr-[26px] flex items-center gap-[14px] shrink-0"
            style={{
              backgroundColor: m.secondary,
              color: m.onSecondary,
              boxShadow: '0 16px 34px -6px rgba(0, 0, 0, 0.58), 0 0 24px rgba(244, 211, 114, 0.28)',
            }}
          >
            <div className="w-[40px] h-[40px] rounded-[14px] flex items-center justify-center shrink-0" style={{ backgroundColor: 'rgba(38,28,0,0.14)' }}>
              <svg viewBox="0 0 24 24" className="w-[22px] h-[22px]" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="9" />
                <path d="M12 7v5l3 2" />
              </svg>
            </div>
            <div className="leading-tight">
              <div className="text-[11px] font-bold opacity-80">{nextEventPrayerName} {evType}</div>
              <div className="text-[30px] font-extrabold tabular-nums leading-none mt-[2px]">{formatSecondsToHMS(nextEventSeconds)}</div>
            </div>
          </div>
        </section>

        {/* Bottom Rounded Prayer Strip */}
        <nav className="grid grid-cols-5 gap-[10px] shrink-0" style={{ height: '96px' }}>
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
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[16.5px] font-bold truncate" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurface }}>{isEn ? item.en : item.name}</span>
                  {isNxt && <span className="w-[7px] h-[7px] rounded-full shrink-0" style={{ backgroundColor: m.secondary }} />}
                </div>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold" style={{ color: m.onSurfaceVariant }}>{af.time}</span>
                  <span className="text-[23.5px] font-extrabold" style={{ color: isNxt ? m.onSecondaryContainer : m.onSurface }}>
                    {jf.time} <span className="text-[9.5px] font-medium" style={{ color: m.onSurfaceVariant }}>{jf.period}</span>
                  </span>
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
 * Concept 39 — "M3 Agenda Card"
 * Google Calendar Material 3 day/date/clock card left paired with clean color-coded agenda rows right.
 */
export const MistyM3CalendarAgendaLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3CalendarAgendaLayout(props) {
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
    const dayMatch = gregText.match(/\d{1,2}/);
    const bigDayNum = dayMatch ? dayMatch[0] : '';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_calendar_agenda"
        className="w-full h-full grid grid-cols-12 gap-[16px] relative z-10"
        style={{ padding: `18px 22px ${hasTicker ? '46px' : '20px'}` }}
      >
        {/* Left M3 Calendar Date + Clock Card */}
        <section
          className="col-span-5 rounded-[30px] p-[24px] flex flex-col justify-between"
          style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
        >
          <div className="flex items-start justify-between gap-[10px]">
            <div className="flex items-center gap-[9px] min-w-0">
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[32px] w-auto aspect-[0.827] object-contain shrink-0" />
              <div className="min-w-0">
                <h1 className="font-semibold text-[14px] leading-tight line-clamp-2" style={{ color: m.onSurface }}>{masjidName}</h1>
                <div className="text-[11px] truncate" style={{ color: m.secondary }}>{hijriText}</div>
              </div>
            </div>
            <div className="w-[46px] h-[46px] rounded-[16px] flex items-center justify-center shrink-0 font-bold text-[22px] tabular-nums" style={{ backgroundColor: m.secondary, color: m.onSecondary }}>
              {bigDayNum || '•'}
            </div>
          </div>

          <div data-testid="tv-header-calendar" className="text-[13px] font-medium mt-[8px]" style={{ color: m.onSurfaceVariant }}>
            {gregText}
          </div>

          <button type="button" onClick={onClockClick} className="text-left focus:outline-none my-auto">
            <div className="flex items-end gap-[10px] leading-none">
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '96px', lineHeight: '82px', color: m.onSurface }}>{clockTimeStr}</span>
              <div className="flex flex-col gap-[3px] pb-[6px] tracking-normal whitespace-nowrap">
                <span className="text-[19px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                <span className="text-[22px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
              </div>
            </div>
          </button>

          <div className="space-y-[10px]">
            <div className="rounded-[20px] px-[16px] py-[12px]" style={{ backgroundColor: m.primaryContainer, color: m.onPrimaryContainer }}>
              <div className="flex items-baseline justify-between mb-[6px]">
                <span className="text-[11.5px] font-semibold">{nextEventPrayerName} {evType}</span>
                <span className="text-[24px] font-bold tabular-nums leading-none" style={{ color: m.primary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              </div>
              <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}>
                <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.primary }} />
              </div>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="inline"
            />
            <div className="flex items-center justify-between px-[4px] text-[11.5px] tabular-nums" style={{ color: m.onSurfaceVariant }}>
              <span className="flex items-center gap-[3px]"><SunriseIcon className="w-[14px] h-[14px]" />{sr.time}</span>
              <span className="flex items-center gap-[3px]"><SunsetIcon className="w-[14px] h-[14px]" />{ss.time}</span>
              <span className="flex items-center gap-[3px]"><span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            </div>
          </div>
        </section>

        {/* Right Clean M3 Calendar Agenda */}
        <section
          className="col-span-7 rounded-[30px] p-[22px] flex flex-col justify-between"
          style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
        >
          <div className="flex items-center justify-between px-[8px] pb-[8px] border-b" style={{ borderColor: m.outlineVariant }}>
            <div>
              <div className="text-[15px] font-semibold" style={{ color: m.onSurface }}>{isEn ? "Today's Prayer Agenda" : 'आज का नमाज़ कार्यक्रम'}</div>
              <div className="text-[11px]" style={{ color: m.primary }}>{isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}</div>
            </div>
            <span className="px-[12px] py-[5px] rounded-full text-[11.5px] font-semibold" style={{ backgroundColor: m.tertiaryContainer, color: m.onTertiaryContainer }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </span>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-[9px] py-[8px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              const stripe = isNxt ? m.secondary : isCur ? m.primary : 'rgba(164,198,184,0.34)';
              return (
                <div
                  key={item.en || idx}
                  className="h-[62px] rounded-[18px] px-[16px] flex items-center gap-[14px]"
                  style={{
                    backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : 'rgba(255,255,255,0.035)',
                  }}
                >
                  <div className="w-[5px] h-[34px] rounded-full shrink-0" style={{ backgroundColor: stripe }} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[18px] font-semibold leading-tight truncate" style={{ color: isNxt ? m.onSecondaryContainer : isCur ? m.onPrimaryContainer : m.onSurface }}>
                      {isEn ? item.en : item.name}
                    </div>
                    <div className="text-[10.5px]" style={{ color: m.onSurfaceVariant }}>
                      {isNxt ? (isEn ? 'Up next' : 'अगली नमाज़') : isCur ? (isEn ? 'Active window' : 'वर्तमान समय') : isEn ? 'Scheduled' : 'नियत समय'}
                    </div>
                  </div>
                  <div className="flex items-center gap-[18px] tabular-nums shrink-0 whitespace-nowrap">
                    <div className="text-right">
                      <div className="text-[9.5px]" style={{ color: m.onSurfaceVariant }}>{isEn ? 'Adhan' : 'अज़ान'}</div>
                      <div className="text-[19px] font-bold leading-none" style={{ color: m.onSurface }}>{af.time}</div>
                    </div>
                    <div className="text-right min-w-[90px]">
                      <div className="text-[9.5px]" style={{ color: m.onSurfaceVariant }}>{isEn ? "Jama'at" : 'जमात'}</div>
                      <div className="text-[25px] font-extrabold leading-none" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurface }}>
                        {jf.time} <span className="text-[10px] font-medium" style={{ color: m.onSurfaceVariant }}>{jf.period}</span>
                      </div>
                    </div>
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
