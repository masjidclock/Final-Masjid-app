import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { M3_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Generates an expressive Material 3 wavy linear progress SVG path.
 */
function buildWavyPath(startX: number, endX: number, centerY: number, amp: number, waveLen: number): string {
  const span = Math.max(0, endX - startX);
  if (span <= 0) return '';
  const step = 4;
  const pts: string[] = [];
  for (let dx = 0; dx <= span; dx += step) {
    const x = startX + dx;
    const y = centerY + Math.sin((dx / waveLen) * Math.PI * 2) * amp;
    pts.push(`${dx === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
}

/**
 * Concept 40 — "M3 Wavy Bar"
 * Material 3 Expressive wavy linear progress indicator under a monumental centered clock.
 */
export const MistyM3WavyProgressLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3WavyProgressLayout(props) {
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
    const pct = Math.max(4, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const trackW = 540;
    const activeEnd = Math.max(24, Math.round((trackW - 24) * (pct / 100)));
    const wavyD = buildWavyPath(12, activeEnd, 14, 5.2, 42);

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_wavy_progress"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 26px ${hasTicker ? '46px' : '20px'}` }}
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
          <span className="px-[14px] py-[4px] rounded-full text-[11.5px] font-semibold mb-[8px]" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
            {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
          </span>

          <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 10px 42px rgba(0,0,0,0.84)' }}>
            <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '128px', lineHeight: '104px', color: m.onSurface }}>{clockTimeStr}</span>
            <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal whitespace-nowrap">
              <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
              <span className="text-[27px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
            </div>
          </button>

          {/* M3 Expressive Wavy Linear Progress */}
          <div className="mt-[18px] w-[540px]">
            <div className="flex items-baseline justify-between px-[8px] mb-[2px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>
              <span className="text-[13px] font-semibold" style={{ color: m.onSurface }}>{nextEventPrayerName} {evType}</span>
              <span className="text-[26px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <svg viewBox={`0 0 ${trackW} 28`} className="w-full h-[28px] overflow-visible">
              <line x1={Math.min(trackW - 12, activeEnd + 10)} y1="14" x2={trackW - 12} y2="14" stroke="rgba(255,255,255,0.22)" strokeWidth="6" strokeLinecap="round" />
              <path d={wavyD} fill="none" stroke={m.secondary} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={trackW - 12} cy="14" r="3" fill={m.primary} />
            </svg>
          </div>
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="material"
            className="mt-[8px]"
          />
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
                <span className="text-[16.5px] font-bold truncate" style={{ color: isNxt ? m.secondary : isCur ? m.primary : m.onSurface }}>{isEn ? item.en : item.name}</span>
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
 * Concept 41 — "M3 Toolbar Dock"
 * Five bold prayer gallery cards floating above an iconic bottom Material 3 pill toolbar (clock + countdown + weather).
 */
export const MistyM3FloatingToolbarLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3FloatingToolbarLayout(props) {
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
        data-misty-layout="m3_floating_toolbar"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `18px 24px ${hasTicker ? '46px' : '20px'}` }}
      >
        {/* Minimal Floating Identity */}
        <header className="flex items-center justify-between gap-[10px]" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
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
          <div className="flex items-center gap-[8px] shrink-0">
            <span className="px-[12px] py-[4px] rounded-full text-[11.5px] font-semibold whitespace-nowrap" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <span className="px-[12px] py-[4px] rounded-full text-[11.5px] font-semibold whitespace-nowrap" style={{ backgroundColor: m.tertiaryContainer, color: m.onTertiaryContainer }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </span>
          </div>
        </header>

        {/* Bold 5-Across Material 3 Gallery Cards */}
        <nav aria-label={isEn ? 'Prayer cards' : 'नमाज़ कार्ड'} className="grid grid-cols-5 gap-[12px] my-auto">
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            return (
              <div
                key={item.en || idx}
                className="rounded-[28px] p-[17px] flex flex-col justify-between"
                style={{
                  height: '198px',
                  backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : m.surfaceContainer,
                  color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: isNxt ? m.elevation2 : m.elevation1,
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold opacity-80">0{idx + 1}</span>
                  {(isNxt || isCur) && (
                    <span
                      className="px-[9px] py-[2px] rounded-full text-[10px] font-bold"
                      style={{ backgroundColor: isNxt ? 'rgba(38,28,0,0.16)' : 'rgba(124,232,198,0.18)' }}
                    >
                      {isNxt ? (isEn ? 'NEXT' : 'अगली') : isEn ? 'NOW' : 'अभी'}
                    </span>
                  )}
                </div>

                <div className="text-[24px] font-bold leading-tight">{isEn ? item.en : item.name}</div>

                <div className="tabular-nums space-y-[3px] whitespace-nowrap">
                  <div className="text-[17px] font-bold opacity-85">
                    <span className="text-[11px] font-medium mr-[4px] opacity-80">{isEn ? 'A' : 'अ'}</span>
                    {af.time} <span className="text-[9.5px] font-medium opacity-80">{af.period}</span>
                  </div>
                  <div className="text-[30px] font-extrabold leading-none">
                    {jf.time} <span className="text-[11px] font-semibold opacity-80">{jf.period}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Bottom Floating M3 Expressive Pill Toolbar */}
        <section className="flex justify-center shrink-0">
          <div
            className="h-[88px] rounded-full px-[30px] flex items-center gap-[28px]"
            style={{
              backgroundColor: m.surfaceContainerLow,
              backdropFilter: m.scrimBlur,
              WebkitBackdropFilter: m.scrimBlur,
              boxShadow: m.elevation2,
            }}
          >
            <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[7px] leading-none">
              <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '56px', lineHeight: '50px', color: m.onSurface }}>{clockTimeStr}</span>
              <div className="flex flex-col items-start gap-[2px] pb-[4px] tracking-normal whitespace-nowrap">
                <span className="text-[12px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                <span className="text-[14px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
              </div>
            </button>

            <div className="w-px h-[42px]" style={{ backgroundColor: m.outlineVariant }} />

            <div className="text-center leading-tight">
              <div className="text-[11px] font-semibold" style={{ color: m.onSurfaceVariant }}>{nextEventPrayerName} {evType}</div>
              <div className="text-[30px] font-bold tabular-nums leading-none mt-[2px]" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</div>
            </div>

            <div className="w-px h-[42px]" style={{ backgroundColor: m.outlineVariant }} />

            <div className="flex items-center gap-[14px] text-[12.5px] font-medium tabular-nums" style={{ color: m.onSurface }}>
              <span className="flex items-center gap-[4px]"><SunriseIcon className="w-[16px] h-[16px]" />{sr.time}</span>
              <span className="flex items-center gap-[4px]"><SunsetIcon className="w-[16px] h-[16px]" />{ss.time}</span>
              <span className="flex items-center gap-[4px]"><span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
            </div>
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 42 — "M3 Widget Wall"
 * Curated Android Material You home-screen widget composition over the misty forest.
 */
export const MistyM3WidgetGridLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3WidgetGridLayout(props) {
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
    const r = 46;
    const circ = 2 * Math.PI * r;
    const dashOffset = circ * (1 - pct / 100);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_widget_grid"
        className="w-full h-full grid grid-cols-12 grid-rows-6 gap-[12px] relative z-10"
        style={{ padding: `16px 20px ${hasTicker ? '46px' : '18px'}` }}
      >
        {/* Widget 1: Wide Clock + Identity */}
        <section
          className="col-span-7 row-span-3 rounded-[30px] p-[22px] flex flex-col justify-between"
          style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
        >
          <div className="flex items-center justify-between gap-[10px]">
            <div className="flex items-center gap-[9px] min-w-0">
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[30px] w-auto aspect-[0.827] object-contain shrink-0" />
              <div className="min-w-0">
                <h1 className="font-semibold text-[16px] truncate" style={{ color: m.onSurface }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[11px] truncate" style={{ color: m.onSurfaceVariant }}>
                  {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
                </div>
              </div>
            </div>
            <span className="px-[11px] py-[4px] rounded-full text-[11px] font-semibold shrink-0" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
              {currentPrayerName}
            </span>
          </div>

          <div className="flex items-end justify-between gap-[12px] mt-auto">
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none">
              <div className="flex items-end gap-[12px] leading-none">
                <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '104px', lineHeight: '86px', color: m.onSurface }}>{clockTimeStr}</span>
                <div className="flex flex-col gap-[3px] pb-[6px] tracking-normal whitespace-nowrap">
                  <span className="text-[20px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                  <span className="text-[24px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
                </div>
              </div>
            </button>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="inline"
              compact
              className="mb-[8px]"
            />
          </div>
        </section>

        {/* Widget 2: Countdown Ring Tile */}
        <section
          className="col-span-5 row-span-3 rounded-[30px] p-[18px] flex items-center justify-between gap-[14px]"
          style={{ backgroundColor: m.secondaryContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
        >
          <div className="min-w-0 flex-1 pl-[4px]">
            <div className="text-[11.5px] font-semibold opacity-85" style={{ color: m.onSecondaryContainer }}>{isEn ? 'Next Event' : 'अगला समय'}</div>
            <div className="text-[26px] font-bold leading-tight truncate" style={{ color: m.onSecondaryContainer }}>{nextEventPrayerName}</div>
            <div className="text-[12px] mb-[8px]" style={{ color: m.secondary }}>{evType}</div>
            <div className="text-[32px] font-extrabold tabular-nums leading-none" style={{ color: m.secondary }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </div>
          </div>
          <div className="relative w-[114px] h-[114px] shrink-0">
            <svg viewBox="0 0 110 110" className="w-full h-full -rotate-90">
              <circle cx="55" cy="55" r={r} fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="10" />
              <circle cx="55" cy="55" r={r} fill="none" stroke={m.secondary} strokeWidth="10" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={dashOffset} />
            </svg>
            <div className="absolute inset-0 flex items-center justify-center text-[18px] font-bold tabular-nums" style={{ color: m.onSecondaryContainer }}>
              {Math.round(pct)}%
            </div>
          </div>
        </section>

        {/* Widget 3: Weather + Sun & Jumu'ah */}
        <section
          className="col-span-4 row-span-3 rounded-[30px] p-[18px] flex flex-col justify-between"
          style={{ backgroundColor: m.surfaceContainer, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-[10px]">
              <span className="w-[34px] h-[34px] rounded-[12px] flex items-center justify-center" style={{ backgroundColor: m.primaryContainer }}>
                <span className="w-[22px] h-[22px] flex items-center justify-center">{weatherIcon}</span>
              </span>
              <div>
                <div className="text-[28px] font-bold tabular-nums leading-none" style={{ color: m.onSurface }}>{weatherTempText}</div>
                <div className="text-[11px]" style={{ color: m.onSurfaceVariant }}>{isEn ? 'Live Weather' : 'मौसम'}</div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] font-semibold" style={{ color: m.tertiary }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</div>
              <div className="text-[19px] font-bold tabular-nums" style={{ color: m.onTertiaryContainer }}>{jJ.time}</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-[10px] tabular-nums">
            <div className="rounded-[18px] p-[12px]" style={{ backgroundColor: m.surfaceContainerHigh }}>
              <div className="flex items-center gap-[4px] text-[10.5px]" style={{ color: m.onSurfaceVariant }}>
                <SunriseIcon className="w-[14px] h-[14px]" />{isEn ? 'Sunrise' : 'तुलू'}
              </div>
              <div className="text-[19px] font-bold mt-[2px]" style={{ color: m.onSurface }}>{sr.time} <span className="text-[9.5px] font-normal" style={{ color: m.onSurfaceVariant }}>{sr.period}</span></div>
            </div>
            <div className="rounded-[18px] p-[12px]" style={{ backgroundColor: m.surfaceContainerHigh }}>
              <div className="flex items-center gap-[4px] text-[10.5px]" style={{ color: m.onSurfaceVariant }}>
                <SunsetIcon className="w-[14px] h-[14px]" />{isEn ? 'Sunset' : 'ग़ुरूब'}
              </div>
              <div className="text-[19px] font-bold mt-[2px]" style={{ color: m.onSurface }}>{ss.time} <span className="text-[9.5px] font-normal" style={{ color: m.onSurfaceVariant }}>{ss.period}</span></div>
            </div>
          </div>
        </section>

        {/* Widget 4: Compact Prayer Agenda */}
        <nav
          aria-label={isEn ? 'Prayer widget' : 'नमाज़ विजेट'}
          className="col-span-8 row-span-3 rounded-[30px] p-[14px] grid grid-cols-5 gap-[8px]"
          style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation1 }}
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
                className="rounded-[22px] p-[12px] flex flex-col justify-between text-center"
                style={{
                  backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : m.surfaceContainerHigh,
                  color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                }}
              >
                <span className="text-[14.5px] font-bold truncate">{isEn ? item.en : item.name}</span>
                <div className="tabular-nums whitespace-nowrap">
                  <div className="text-[10.5px] opacity-75">{isEn ? 'Adhan' : 'अज़ान'}</div>
                  <div className="text-[19px] font-bold leading-tight">{af.time}</div>
                </div>
                <div className="tabular-nums whitespace-nowrap">
                  <div className="text-[10px] opacity-75">{isEn ? "Jama'at" : 'जमात'}</div>
                  <div className="text-[24px] font-extrabold leading-none">{jf.time}</div>
                  <div className="text-[9.5px] font-semibold opacity-80">{jf.period}</div>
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
 * Concept 43 — "M3 Side Sheet"
 * Docked rounded-left Material 3 side sheet on right leaving the entire sunlit left forest unobstructed.
 */
export const MistyM3SideSheetLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3SideSheetLayout(props) {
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
        data-misty-layout="m3_side_sheet"
        className="w-full h-full flex items-stretch justify-between relative z-10 overflow-hidden"
        style={{ paddingBottom: hasTicker ? '32px' : '0px' }}
      >
        {/* Left Wide-Open Sunlit Forest */}
        <section className="flex-1 min-w-0 p-[26px] flex flex-col justify-between">
          <header className="flex items-center gap-[10px]" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[38px] w-auto aspect-[0.827] object-contain" />
            <div>
              <h1 className="font-semibold text-[19px] leading-tight" style={{ color: m.onSurface }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[12px]" style={{ color: m.onSurfaceVariant }}>
                {gregText} · <span style={{ color: m.secondary }}>{hijriText}</span>
              </div>
            </div>
          </header>

          <div style={{ textShadow: '0 10px 42px rgba(0,0,0,0.85)' }}>
            <div className="inline-flex items-center px-[12px] py-[4px] rounded-full text-[11.5px] font-semibold mb-[10px]" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <button type="button" onClick={onClockClick} className="block text-left focus:outline-none">
              <div className="flex items-end gap-[12px] leading-none">
                <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '126px', lineHeight: '104px', color: m.onSurface }}>{clockTimeStr}</span>
                <div className="flex flex-col items-start gap-[4px] pb-[10px] tracking-normal whitespace-nowrap">
                  <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                  <span className="text-[27px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
                </div>
              </div>
            </button>
            <div className="mt-[14px] flex items-center gap-[14px] text-[12.5px] tabular-nums" style={{ color: m.onSurface }}>
              <span className="flex items-center gap-[4px]"><SunriseIcon className="w-[15px] h-[15px]" />{sr.time}</span>
              <span className="flex items-center gap-[4px]"><SunsetIcon className="w-[15px] h-[15px]" />{ss.time}</span>
              <span className="flex items-center gap-[4px]"><span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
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
        </section>

        {/* Right Docked Rounded-L-32px M3 Side Sheet */}
        <aside
          aria-label={isEn ? 'Prayer side sheet' : 'नमाज़ साइड शीट'}
          className="w-[392px] shrink-0 rounded-l-[32px] p-[22px] flex flex-col justify-between"
          style={{
            backgroundColor: m.surfaceContainerLow,
            backdropFilter: m.scrimBlur,
            WebkitBackdropFilter: m.scrimBlur,
            boxShadow: '-12px 0 40px rgba(0,0,0,0.5)',
          }}
        >
          <div className="rounded-[22px] p-[16px]" style={{ backgroundColor: m.secondaryContainer, color: m.onSecondaryContainer }}>
            <div className="flex items-baseline justify-between mb-[6px]">
              <span className="text-[11.5px] font-semibold opacity-85">{nextEventPrayerName} {evType}</span>
              <span className="text-[26px] font-bold tabular-nums leading-none" style={{ color: m.secondary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(255,255,255,0.16)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.secondary }} />
            </div>
          </div>

          <div className="flex flex-col gap-[8px] my-auto py-[10px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="h-[58px] rounded-[18px] px-[16px] flex items-center justify-between gap-[8px]"
                  style={{
                    backgroundColor: isNxt ? m.secondary : isCur ? m.primaryContainer : 'rgba(255,255,255,0.035)',
                    color: isNxt ? m.onSecondary : isCur ? m.onPrimaryContainer : m.onSurface,
                  }}
                >
                  <span className="text-[18px] font-semibold truncate">{isEn ? item.en : item.name}</span>
                  <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[18px] font-bold opacity-85">{af.time}</span>
                    <span className="text-[24px] font-extrabold">
                      {jf.time} <span className="text-[10px] font-medium opacity-80">{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-[10px] border-t flex items-center justify-between text-[12px] tabular-nums" style={{ borderColor: m.outlineVariant }}>
            <span style={{ color: m.tertiary }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
            <span className="font-semibold" style={{ color: m.onSurface }}>{jJ.time} {jJ.period}</span>
          </div>
        </aside>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 44 — "M3 Grand Hero"
 * Expressive Material 3 stadium clock top-left, squircle next-prayer spotlight top-right & connected bottom dock.
 */
export const MistyM3ExpressiveHeroLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyM3ExpressiveHeroLayout(props) {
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
    const nextObj = isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
    const nJ = fmt12(nextObj.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="m3_expressive_hero"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 22px ${hasTicker ? '46px' : '20px'}` }}
      >
        <header className="flex items-center justify-between gap-[10px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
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
            <span className="px-[12px] py-[4px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <SunriseIcon className="w-[14px] h-[14px]" />{sr.time}
              <span className="mx-[4px] opacity-30">·</span>
              <SunsetIcon className="w-[14px] h-[14px]" />{ss.time}
            </span>
            <span className="px-[12px] py-[4px] rounded-full flex items-center gap-[4px]" style={{ backgroundColor: m.surfaceContainer, color: m.onSurface, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}
            </span>
          </div>
        </header>

        {/* Hero Stadium Clock + Squircle Spotlight */}
        <section className="flex items-center justify-between gap-[18px] my-auto">
          <div
            className="flex-1 h-[228px] rounded-[44px] px-[34px] py-[24px] flex flex-col justify-between"
            style={{ backgroundColor: m.surfaceContainerLow, backdropFilter: m.scrimBlur, WebkitBackdropFilter: m.scrimBlur, boxShadow: m.elevation2 }}
          >
            <div className="flex items-center justify-between">
              <span className="px-[12px] py-[4px] rounded-full text-[11.5px] font-semibold" style={{ backgroundColor: m.primaryContainer, color: m.primary }}>
                {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <span className="text-[11.5px] font-semibold" style={{ color: m.tertiary }}>
                {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
              </span>
            </div>

            <button type="button" onClick={onClockClick} className="text-left focus:outline-none">
              <div className="flex items-end gap-[12px] leading-none">
                <span className="font-medium tabular-nums tracking-[-0.03em]" style={{ fontSize: '116px', lineHeight: '96px', color: m.onSurface }}>{clockTimeStr}</span>
                <div className="flex flex-col gap-[4px] pb-[8px] tracking-normal whitespace-nowrap">
                  <span className="text-[22px] font-bold" style={{ color: m.secondary }}>{clockPeriodStr}</span>
                  <span className="text-[26px] font-semibold tabular-nums" style={{ color: m.primary }}>:{clockSecStr}</span>
                </div>
              </div>
            </button>
          </div>

          <div
            className="w-[310px] h-[228px] shrink-0 rounded-[40px] p-[24px] flex flex-col justify-between"
            style={{ backgroundColor: m.secondary, color: m.onSecondary, boxShadow: m.elevation2 }}
          >
            <div className="flex items-center justify-between">
              <span className="px-[11px] py-[3px] rounded-full text-[10.5px] font-bold" style={{ backgroundColor: 'rgba(38,28,0,0.14)' }}>
                {evType}
              </span>
              <span className="text-[13px] font-bold tabular-nums opacity-85">{nJ.time} {nJ.period}</span>
            </div>

            <div>
              <div className="text-[30px] font-extrabold leading-tight truncate">{nextEventPrayerName}</div>
              <div className="text-[40px] font-extrabold tabular-nums leading-none mt-[4px]">{formatSecondsToHMS(nextEventSeconds)}</div>
            </div>

            <div className="w-full h-[7px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(38,28,0,0.16)' }}>
              <div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: m.onSecondary }} />
            </div>
          </div>
        </section>

        {/* Connected Tonal Bottom Dock */}
        <nav className="grid grid-cols-5 gap-[4px] shrink-0" style={{ height: '100px' }}>
          {prayers.slice(0, 5).map((raw, idx) => {
            const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(item.adhan);
            const jf = fmt12(item.jamaat);
            const leftR = idx === 0 || isNxt ? '28px' : '10px';
            const rightR = idx === 4 || isNxt ? '28px' : '10px';
            return (
              <div
                key={item.en || idx}
                className="px-[14px] py-[10px] flex flex-col justify-between"
                style={{
                  borderRadius: `${leftR} ${rightR} ${rightR} ${leftR}`,
                  backgroundColor: isNxt ? m.secondaryContainer : isCur ? m.primaryContainer : m.surfaceContainer,
                  color: isNxt ? m.onSecondaryContainer : isCur ? m.onPrimaryContainer : m.onSurface,
                  backdropFilter: m.scrimBlur,
                  WebkitBackdropFilter: m.scrimBlur,
                  boxShadow: m.elevation1,
                }}
              >
                <span className="text-[16.5px] font-bold truncate">{isEn ? item.en : item.name}</span>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold opacity-85">{af.time}</span>
                  <span className="text-[24px] font-extrabold" style={{ color: isNxt ? m.secondary : undefined }}>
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
