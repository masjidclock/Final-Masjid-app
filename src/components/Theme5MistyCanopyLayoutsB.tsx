import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { MISTY_CANOPY_PALETTE } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

function splitClock(clockTimeStr: string): [string, string] {
  const parts = clockTimeStr.split(':');
  return [parts[0] || '00', parts[1] || '00'];
}

/**
 * Concept 5 — "Left Monolith"
 * Reversed gallery layout: tall smoked-pine prayer rail anchored on the LEFT,
 * opening onto a sweeping right-aligned clock & sunlit forest canvas.
 */
export const MistyLeftMonolithLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyLeftMonolithLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
      sunrise,
      sunset,
      weatherIcon,
      weatherTempText,
      weatherLabel,
      isEn,
      clockTimeStr,
      clockSecStr,
      clockPeriodStr,
      prayers,
      curIndex,
      nxtIndex,
      isJumahActiveFriday,
      jumahPrayer,
      nextEventPrayerName,
      nextEventType,
      nextEventSeconds,
      nextEventProgressPct,
      currentPrayerName,
      currentWindowStart,
      currentWindowEnd,
      ramadanSehriEnd,
      ramadanIftar,
      isRamadanActive,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const cs = currentWindowStart ? fmt12(currentWindowStart) : null;
    const ce = currentWindowEnd ? fmt12(currentWindowEnd) : null;
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="left_monolith"
        className="w-full h-full flex relative z-10"
        style={{
          paddingLeft: '22px',
          paddingRight: '28px',
          paddingTop: '20px',
          paddingBottom: hasTicker ? '46px' : '20px',
          gap: '28px',
        }}
      >
        {/* Left Tall Prayer Rail */}
        <aside
          data-weather-surface="side-card"
          data-weather-surface-id="misty-left-monolith-rail"
          className="w-[330px] shrink-0 border flex flex-col overflow-hidden"
          style={{
            borderRadius: '22px',
            backgroundColor: p.glassSurfaceStrong,
            backgroundImage: p.surfaceGradient,
            borderColor: p.glassBorder,
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
            boxShadow: p.cardShadow,
          }}
        >
          <div
            className="flex items-center justify-between px-[16px] py-[11px] border-b text-[10.5px] font-semibold tracking-[0.06em]"
            style={{ borderColor: p.glassBorderSoft, color: p.textSubtle }}
          >
            <span>{isEn ? 'PRAYER' : 'नमाज़'}</span>
            <div className="flex items-center gap-[12px]">
              <span className="w-[70px] text-right">{isEn ? 'ADHAN' : 'अज़ान'}</span>
              <span className="w-[74px] text-right" style={{ color: p.sunGold }}>
                {isEn ? "JAMA'AT" : 'जमात'}
              </span>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-between px-[12px] py-[10px] gap-[6px]">
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="relative flex-1 flex items-center justify-between px-[12px]"
                  style={{
                    borderRadius: '14px',
                    backgroundColor: isNxt
                      ? 'rgba(244, 211, 114, 0.12)'
                      : isCur
                      ? 'rgba(124, 232, 198, 0.09)'
                      : 'transparent',
                    border: isNxt
                      ? `1px solid ${p.nextCardBorder}`
                      : isCur
                      ? `1px solid ${p.currentCardBorder}`
                      : '1px solid transparent',
                  }}
                >
                  <div className="flex flex-col min-w-0">
                    <span
                      className="font-bold truncate"
                      style={{
                        fontSize: '18.5px',
                        lineHeight: '22px',
                        color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain,
                      }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    {(isCur || isNxt) && (
                      <span
                        className="text-[10px] font-semibold"
                        style={{ color: isNxt ? p.sunGold : p.mistMint }}
                      >
                        {isNxt ? (isEn ? 'Next Prayer' : 'अगली नमाज़') : isEn ? 'Now' : 'अभी'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-[12px] tabular-nums shrink-0 whitespace-nowrap">
                    <div className="w-[70px] text-right leading-none">
                      <span className="text-[19px] font-bold" style={{ color: p.textMain }}>
                        {af.time}
                      </span>
                      <span className="text-[9px] ml-[1.5px]" style={{ color: p.textMuted }}>
                        {af.period}
                      </span>
                    </div>
                    <div className="w-[74px] text-right leading-none">
                      <span
                        className="text-[22.5px] font-extrabold"
                        style={{ color: isNxt ? p.sunGold : p.textMain }}
                      >
                        {jf.time}
                      </span>
                      <span className="text-[9px] ml-[1.5px]" style={{ color: p.textMuted }}>
                        {jf.period}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="flex items-center justify-between px-[18px] py-[12px] border-t"
            style={{ borderColor: p.glassBorder, backgroundColor: 'rgba(3, 12, 9, 0.45)' }}
          >
            <span className="text-[12px] font-semibold" style={{ color: p.sunGold }}>
              {isRamadanActive && ramadanSehriEnd && ramadanIftar
                ? isEn
                  ? 'Sehri / Iftar'
                  : 'सहरी / इफ़्तार'
                : isEn
                ? "Jumu'ah"
                : 'जुम्मा'}
            </span>
            <span className="text-[13.5px] font-bold tabular-nums" style={{ color: p.textMain }}>
              {isRamadanActive && ramadanSehriEnd && ramadanIftar
                ? `${fmt12(ramadanSehriEnd).time} / ${fmt12(ramadanIftar).time}`
                : `${jA.time} / ${jJ.time}`}
            </span>
          </div>
        </aside>

        {/* Right Open Sunbeam Canvas (right-aligned hierarchy) */}
        <div className="flex-1 min-w-0 flex flex-col justify-between items-end text-right">
          <header className="flex flex-col items-end gap-[10px] w-full">
            <div className="flex items-center gap-[12px] justify-end">
              <div className="min-w-0">
                <h1
                  className="font-bold tracking-tight truncate"
                  style={{
                    fontSize: '23px',
                    lineHeight: '26px',
                    color: p.textMain,
                    textShadow: '0 2px 16px rgba(0, 0, 0, 0.72)',
                  }}
                >
                  {masjidName}
                </h1>
                <div
                  data-testid="tv-header-calendar"
                  className="flex items-center justify-end gap-[8px] text-[13px] mt-[2px]"
                  style={{ color: p.textMuted, textShadow: '0 2px 10px rgba(0, 0, 0, 0.78)' }}
                >
                  <span>{gregText}</span>
                  <span style={{ color: p.mistMint }}>·</span>
                  <span className="font-semibold" style={{ color: p.sunGold }}>
                    {hijriText}
                  </span>
                </div>
              </div>
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                decoding="sync"
                loading="eager"
                className="h-[46px] w-auto aspect-[0.827] object-contain shrink-0"
                style={{ filter: 'drop-shadow(0 3px 12px rgba(0, 0, 0, 0.65))' }}
              />
            </div>

            <div
              className="flex items-center gap-[16px] text-[12.5px]"
              style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)' }}
            >
              <span className="flex items-center gap-[5px] tabular-nums" style={{ color: p.textMain }}>
                <SunriseIcon className="w-[17px] h-[17px]" />
                {sr.time}
              </span>
              <span className="flex items-center gap-[5px] tabular-nums" style={{ color: p.textMain }}>
                <SunsetIcon className="w-[17px] h-[17px]" />
                {ss.time}
              </span>
              <span className="flex items-center gap-[5px] tabular-nums" style={{ color: p.textMain }}>
                <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>
                {weatherTempText}
                <span className="text-[11px] font-medium" style={{ color: p.mistMint }}>
                  {weatherLabel}
                </span>
              </span>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
            />
          </header>

          <div className="flex flex-col items-end pb-[8px]">
            <div
              className="flex items-center gap-[8px] text-[13px] font-semibold mb-[6px]"
              style={{ color: p.mistMint, textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)' }}
            >
              {cs && ce && (
                <span className="tabular-nums font-medium" style={{ color: p.textMuted }}>
                  {cs.time} {cs.period} – {ce.time} {ce.period} ·
                </span>
              )}
              <span>{isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}</span>
            </div>

            <button
              type="button"
              onClick={onClockClick}
              className="focus:outline-none rounded-xl transition-transform hover:scale-[1.01]"
            >
              <div
                className="flex items-end gap-[12px] leading-none"
                style={{ textShadow: '0 8px 34px rgba(0, 0, 0, 0.72)' }}
              >
                <div className="flex flex-col items-end justify-end gap-[4px] pb-[5px]">
                  <span className="font-bold tabular-nums text-[24px] leading-[22px]" style={{ color: p.sunGold }}>
                    {clockPeriodStr}
                  </span>
                  <span className="font-semibold tabular-nums text-[30px] leading-[26px]" style={{ color: p.mistMint }}>
                    :{clockSecStr}
                  </span>
                </div>
                <span
                  className="font-semibold tabular-nums tracking-[-0.03em]"
                  style={{ fontSize: '108px', lineHeight: '90px', color: p.textMain }}
                >
                  {clockTimeStr}
                </span>
              </div>
            </button>

            <div className="mt-[20px] w-[420px]">
              <div
                className="w-full h-[5px] rounded-full overflow-hidden mb-[9px]"
                style={{ backgroundColor: 'rgba(244, 250, 246, 0.18)' }}
              >
                <div
                  className="h-full rounded-full ml-auto"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(270deg, ${p.mistMint} 0%, ${p.sunChartreuse} 55%, ${p.sunGold} 100%)`,
                    boxShadow: '0 0 12px rgba(124, 232, 198, 0.55)',
                  }}
                />
              </div>
              <div
                className="flex items-baseline justify-between gap-[12px]"
                style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)' }}
              >
                <span className="text-[28px] font-bold leading-none tabular-nums" style={{ color: p.sunGold }}>
                  {formatSecondsToHMS(nextEventSeconds)}
                </span>
                <span className="text-[15px] font-semibold" style={{ color: p.textMain }}>
                  {nextEventPrayerName} {evType}{' '}
                  <span className="font-normal" style={{ color: p.textMuted }}>
                    {isEn ? 'remaining' : 'बाक़ी'}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 6 — "Skyline Top"
 * Inverted composition: 5 prayer cards span across the top horizon,
 * leaving the central sunlit forest completely untouched above a bottom hero clock band.
 */
export const MistySkylineTopLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistySkylineTopLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
      sunrise,
      sunset,
      weatherIcon,
      weatherTempText,
      isEn,
      clockTimeStr,
      clockSecStr,
      clockPeriodStr,
      prayers,
      curIndex,
      nxtIndex,
      isJumahActiveFriday,
      jumahPrayer,
      nextEventPrayerName,
      nextEventType,
      nextEventSeconds,
      nextEventProgressPct,
      currentPrayerName,
      ramadanSehriEnd,
      ramadanIftar,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="top_cards_bottom_clock"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '22px',
          paddingRight: '22px',
          paddingTop: '14px',
          paddingBottom: hasTicker ? '44px' : '16px',
        }}
      >
        {/* Top Skyline: 5 Floating Prayer Cards */}
        <nav
          aria-label={isEn ? 'Daily prayers' : 'दैनिक नमाज़'}
          className="grid grid-cols-5 gap-[10px] shrink-0"
          style={{ height: '98px' }}
        >
          {prayers.slice(0, 5).map((rawPrayer, idx) => {
            const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(pItem.adhan);
            const jf = fmt12(pItem.jamaat);
            return (
              <div
                key={pItem.en || idx}
                data-weather-surface="prayer-card"
                data-weather-surface-id={`misty-skyline-${idx}`}
                className="relative border px-[13px] py-[10px] flex flex-col justify-between"
                style={{
                  borderRadius: '15px',
                  backgroundColor: isNxt
                    ? p.glassSurfaceNext
                    : isCur
                    ? p.glassSurfaceCurrent
                    : p.glassSurface,
                  borderColor: isNxt
                    ? p.nextCardBorder
                    : isCur
                    ? p.currentCardBorder
                    : p.glassBorder,
                  backdropFilter: p.dockBackdropFilter,
                  WebkitBackdropFilter: p.dockBackdropFilter,
                  boxShadow: isNxt ? p.nextCardShadow : p.cardShadow,
                }}
              >
                {(isCur || isNxt) && (
                  <div
                    className="absolute left-[14px] right-[14px] bottom-0 h-[2.5px] rounded-t-full"
                    style={{ backgroundColor: isNxt ? p.sunGold : p.mistMint }}
                  />
                )}
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span
                    className="font-bold text-[17.5px] leading-tight truncate"
                    style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  {(isCur || isNxt) && (
                    <span
                      className="text-[9.5px] font-semibold"
                      style={{ color: isNxt ? p.sunGold : p.mistMint }}
                    >
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline justify-between tabular-nums leading-none whitespace-nowrap">
                  <span className="text-[17.5px] font-bold" style={{ color: p.textMuted }}>
                    {af.time}
                  </span>
                  <span
                    className="text-[23px] font-extrabold"
                    style={{ color: isNxt ? p.sunGold : p.textMain }}
                  >
                    {jf.time}
                    <span className="text-[9px] ml-[1.5px] font-medium" style={{ color: p.textMuted }}>
                      {jf.period}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </nav>

        {/* Quiet Middle Forest Vista + subtle floating masjid title */}
        <div className="flex-1 min-h-0 flex items-end justify-between pb-[12px] px-[2px]">
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              decoding="sync"
              loading="eager"
              className="h-[36px] w-auto aspect-[0.827] object-contain shrink-0"
              style={{ filter: 'drop-shadow(0 2px 10px rgba(0,0,0,0.65))' }}
            />
            <div style={{ textShadow: '0 2px 14px rgba(0,0,0,0.8)' }}>
              <h1 className="font-bold text-[19px] leading-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div
                data-testid="tv-header-calendar"
                className="text-[12px] flex items-center gap-[6px]"
                style={{ color: p.textMuted }}
              >
                <span>{gregText}</span>
                <span style={{ color: p.mistMint }}>·</span>
                <span className="font-semibold" style={{ color: p.sunGold }}>
                  {hijriText}
                </span>
              </div>
            </div>
          </div>

          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="glass"
          />

          <div
            className="flex items-center gap-[14px] text-[12.5px] tabular-nums"
            style={{ textShadow: '0 2px 10px rgba(0,0,0,0.85)', color: p.textMain }}
          >
            <span className="flex items-center gap-[5px]">
              <SunriseIcon className="w-[16px] h-[16px]" />
              {sr.time}
            </span>
            <span className="flex items-center gap-[5px]">
              <SunsetIcon className="w-[16px] h-[16px]" />
              {ss.time}
            </span>
            <span className="flex items-center gap-[5px]">
              <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </div>

        {/* Bottom Hero Glass Band: Clock left, Countdown + Jumu'ah right */}
        <section
          className="border px-[22px] py-[16px] flex items-center justify-between gap-[24px] shrink-0"
          style={{
            height: '122px',
            borderRadius: '22px',
            backgroundColor: p.glassSurfaceStrong,
            backgroundImage: p.nextCardGradient,
            borderColor: p.glassBorder,
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
            boxShadow: p.cardShadow,
          }}
        >
          <button
            type="button"
            onClick={onClockClick}
            className="text-left focus:outline-none flex items-end gap-[10px] leading-none shrink-0"
          >
            <span
              className="font-semibold tabular-nums tracking-[-0.03em]"
              style={{ fontSize: '86px', lineHeight: '74px', color: p.textMain }}
            >
              {clockTimeStr}
            </span>
            <div className="flex flex-col gap-[3px] pb-[4px]">
              <span className="font-bold text-[20px] leading-[18px]" style={{ color: p.sunGold }}>
                {clockPeriodStr}
              </span>
              <span className="font-semibold text-[24px] leading-[22px] tabular-nums" style={{ color: p.mistMint }}>
                :{clockSecStr}
              </span>
            </div>
          </button>

          <div className="w-px h-[72px] shrink-0" style={{ backgroundColor: p.glassBorder }} />

          <div className="flex-1 min-w-0 flex flex-col justify-center gap-[8px]">
            <div className="flex items-baseline justify-between gap-[10px]">
              <span className="text-[14px] font-semibold truncate" style={{ color: p.textMain }}>
                {nextEventPrayerName} {evType}{' '}
                <span className="font-normal" style={{ color: p.textMuted }}>
                  {isEn ? 'in' : 'में'}
                </span>
              </span>
              <span className="text-[32px] font-bold leading-none tabular-nums" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <div
              className="w-full h-[5px] rounded-full overflow-hidden"
              style={{ backgroundColor: 'rgba(244, 250, 246, 0.16)' }}
            >
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${p.mistMint} 0%, ${p.sunChartreuse} 55%, ${p.sunGold} 100%)`,
                }}
              />
            </div>
            <div className="flex items-center justify-between text-[11.5px]" style={{ color: p.textMuted }}>
              <span style={{ color: p.mistMint }}>
                {isEn ? `Now: ${currentPrayerName}` : `अभी: ${currentPrayerName}`}
              </span>
              <span className="tabular-nums">
                {isEn ? "Jumu'ah" : 'जुम्मा'}: {jA.time} / {jJ.time}
              </span>
            </div>
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 7 — "Bento Grid"
 * Asymmetric smoked-pine glass bento mosaic arranged tightly around an open
 * sunlit forest peek window in the upper middle.
 */
export const MistyBentoGridLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyBentoGridLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
      sunrise,
      sunset,
      weatherIcon,
      weatherTempText,
      weatherLabel,
      isEn,
      clockTimeStr,
      clockSecStr,
      clockPeriodStr,
      prayers,
      curIndex,
      nxtIndex,
      isJumahActiveFriday,
      jumahPrayer,
      nextEventPrayerName,
      nextEventType,
      nextEventSeconds,
      nextEventProgressPct,
      currentPrayerName,
      ramadanSehriEnd,
      ramadanIftar,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    const tileStyle: React.CSSProperties = {
      borderRadius: '18px',
      backgroundColor: p.glassSurfaceStrong,
      backgroundImage: p.surfaceGradient,
      borderColor: p.glassBorder,
      backdropFilter: p.backdropFilter,
      WebkitBackdropFilter: p.backdropFilter,
      boxShadow: p.cardShadow,
    };

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="bento_grid"
        className="w-full h-full grid grid-cols-12 grid-rows-6 gap-[10px] relative z-10"
        style={{
          paddingLeft: '20px',
          paddingRight: '20px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '44px' : '16px',
        }}
      >
        {/* Top-Left: Masjid Identity Tile */}
        <div
          className="col-span-5 row-span-1 border px-[14px] flex items-center gap-[10px] min-w-0"
          style={tileStyle}
        >
          <img
            src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
            
            alt="Masjid logo"
            className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0"
          />
          <div className="min-w-0">
            <h1 className="font-bold text-[15px] leading-tight truncate" style={{ color: p.textMain }}>
              {masjidName}
            </h1>
            <div data-testid="tv-header-calendar" className="text-[11px] truncate" style={{ color: p.sunGold }}>
              {hijriText}
            </div>
          </div>
        </div>

        {/* Open Forest Peek Window (cols 6–8, rows 1–2) intentionally empty */}
        <div className="col-span-3 row-span-2 flex items-end justify-center pb-[8px]">
          <span
            className="text-[11.5px] font-semibold tracking-wide"
            style={{ color: p.textMuted, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
          >
            {gregText.replace(/^[A-Za-z]+,\s*/, '')}
          </span>
        </div>

        {/* Top-Right: Sun & Weather Tile */}
        <div
          className="col-span-4 row-span-1 border px-[14px] flex items-center justify-between text-[12px] tabular-nums"
          style={tileStyle}
        >
          <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
            <SunriseIcon className="w-[16px] h-[16px]" />
            {sr.time}
          </span>
          <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
            <SunsetIcon className="w-[16px] h-[16px]" />
            {ss.time}
          </span>
          <span className="flex items-center gap-[5px] font-bold" style={{ color: p.mistMint }}>
            <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>
            {weatherTempText}
          </span>
        </div>

        {/* Mid-Left: Big Clock Tile */}
        <button
          type="button"
          onClick={onClockClick}
          className="col-span-5 row-span-3 border px-[18px] flex flex-col justify-center text-left focus:outline-none"
          style={{ ...tileStyle, backgroundImage: p.nextCardGradient }}
        >
          <span className="text-[11.5px] font-semibold mb-[4px]" style={{ color: p.mistMint }}>
            {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
          </span>
          <div className="flex items-end gap-[10px] leading-none">
            <span
              className="font-semibold tabular-nums tracking-[-0.03em]"
              style={{ fontSize: '84px', lineHeight: '72px', color: p.textMain }}
            >
              {clockTimeStr}
            </span>
            <div className="flex flex-col gap-[3px] pb-[4px]">
              <span className="font-bold text-[19px] leading-[18px]" style={{ color: p.sunGold }}>
                {clockPeriodStr}
              </span>
              <span className="font-semibold text-[23px] leading-[21px] tabular-nums" style={{ color: p.mistMint }}>
                :{clockSecStr}
              </span>
            </div>
          </div>
          <span className="text-[11px] mt-[10px]" style={{ color: p.textSubtle }}>
            {weatherLabel} · {isEn ? 'Live Sanctuary Clock' : 'लाइव मस्जिद घड़ी'}
          </span>
        </button>

        {/* Right Tall Tile: 5 Prayers */}
        <aside
          data-weather-surface="side-card"
          data-weather-surface-id="misty-bento-prayers"
          className="col-span-4 row-span-4 border px-[12px] py-[10px] flex flex-col justify-between gap-[4px]"
          style={tileStyle}
        >
          {prayers.slice(0, 5).map((rawPrayer, idx) => {
            const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(pItem.adhan);
            const jf = fmt12(pItem.jamaat);
            return (
              <div
                key={pItem.en || idx}
                className="flex-1 flex items-center justify-between px-[10px] rounded-[11px]"
                style={{
                  backgroundColor: isNxt
                    ? 'rgba(244, 211, 114, 0.14)'
                    : isCur
                    ? 'rgba(124, 232, 198, 0.10)'
                    : 'transparent',
                  border: isNxt
                    ? `1px solid ${p.nextCardBorder}`
                    : isCur
                    ? `1px solid ${p.currentCardBorder}`
                    : '1px solid transparent',
                }}
              >
                <span
                  className="font-bold text-[16.5px] truncate"
                  style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                >
                  {isEn ? pItem.en : pItem.name}
                </span>
                <div className="flex items-baseline gap-[11px] tabular-nums whitespace-nowrap shrink-0">
                  <span className="text-[17.5px] font-bold" style={{ color: p.textMuted }}>
                    {af.time}
                  </span>
                  <span className="text-[21.5px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                    {jf.time}
                  </span>
                </div>
              </div>
            );
          })}
        </aside>

        {/* Center Peek Lower Window — subtle breathing room showing forest rays */}
        <div className="col-span-3 row-span-2" />

        {/* Bottom-Left: Next Countdown Tile */}
        <div
          className="col-span-8 row-span-2 border px-[20px] flex flex-col justify-center gap-[8px]"
          style={{ ...tileStyle, borderColor: p.nextCardBorder, boxShadow: p.nextCardShadow }}
        >
          <div className="flex items-baseline justify-between gap-[12px]">
            <div className="flex items-baseline gap-[8px]">
              <span className="text-[12px] font-semibold" style={{ color: p.sunGold }}>
                {isEn ? 'UP NEXT' : 'अगली नमाज़'}
              </span>
              <span className="text-[24px] font-bold" style={{ color: p.textMain }}>
                {nextEventPrayerName} {evType}
              </span>
            </div>
            <span className="text-[36px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </span>
          </div>
          <div
            className="w-full h-[6px] rounded-full overflow-hidden"
            style={{ backgroundColor: 'rgba(244, 250, 246, 0.16)' }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${pct}%`,
                background: `linear-gradient(90deg, ${p.mistMint} 0%, ${p.sunChartreuse} 55%, ${p.sunGold} 100%)`,
              }}
            />
          </div>
          <div className="flex items-center justify-between pt-[2px]">
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="inline"
            />
          </div>
        </div>

        {/* Bottom-Right: Jumu'ah Tile */}
        <div
          className="col-span-4 row-span-1 border px-[14px] flex items-center justify-between"
          style={tileStyle}
        >
          <span className="text-[12px] font-semibold" style={{ color: p.autumnAmber }}>
            {isEn ? "Jumu'ah" : 'जुम्मा'}
          </span>
          <span className="text-[14.5px] font-bold tabular-nums" style={{ color: p.textMain }}>
            {jA.time} / <span style={{ color: p.sunGold }}>{jJ.time}</span>
          </span>
        </div>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 8 — "Twin Wing"
 * Dramatic open central corridor pouring sunbeams down the middle of the TV,
 * framed by two slim symmetrical glass wings (stacked clock left, prayers right).
 */
export const MistyTwinWingLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyTwinWingLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
      sunrise,
      sunset,
      weatherIcon,
      weatherTempText,
      isEn,
      clockTimeStr,
      clockSecStr,
      clockPeriodStr,
      prayers,
      curIndex,
      nxtIndex,
      isJumahActiveFriday,
      jumahPrayer,
      nextEventPrayerName,
      nextEventType,
      nextEventSeconds,
      currentPrayerName,
      ramadanSehriEnd,
      ramadanIftar,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
    } = props;
    const [hh, mm] = splitClock(clockTimeStr);
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    const wingStyle: React.CSSProperties = {
      width: '278px',
      borderRadius: '22px',
      backgroundColor: p.glassSurfaceStrong,
      backgroundImage: p.surfaceGradient,
      borderColor: p.glassBorder,
      backdropFilter: p.dockBackdropFilter,
      WebkitBackdropFilter: p.dockBackdropFilter,
      boxShadow: p.cardShadow,
    };

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="twin_wing"
        className="w-full h-full flex justify-between relative z-10"
        style={{
          paddingLeft: '20px',
          paddingRight: '20px',
          paddingTop: '18px',
          paddingBottom: hasTicker ? '46px' : '18px',
        }}
      >
        {/* Left Wing: Mosque Identity + Monumental Stacked Clock */}
        <aside className="border p-[18px] flex flex-col justify-between shrink-0" style={wingStyle}>
          <div className="flex flex-col gap-[8px]">
            <div className="flex items-center gap-[9px]">
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                className="h-[36px] w-auto aspect-[0.827] object-contain shrink-0"
              />
              <h1 className="font-bold text-[14.5px] leading-snug" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
            </div>
            <div data-testid="tv-header-calendar" className="text-[11px] leading-snug" style={{ color: p.textMuted }}>
              <div>{gregText}</div>
              <div className="font-semibold" style={{ color: p.sunGold }}>
                {hijriText}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClockClick}
            className="flex flex-col items-center justify-center leading-none focus:outline-none my-[4px]"
          >
            <span
              className="font-semibold tabular-nums tracking-[-0.04em]"
              style={{ fontSize: '96px', lineHeight: '80px', color: p.textMain }}
            >
              {hh}
            </span>
            <span
              className="font-semibold tabular-nums tracking-[-0.04em]"
              style={{ fontSize: '96px', lineHeight: '80px', color: p.mistMint }}
            >
              {mm}
            </span>
            <div className="flex items-center gap-[8px] mt-[8px] tabular-nums">
              <span className="text-[16px] font-bold" style={{ color: p.sunGold }}>
                {clockPeriodStr}
              </span>
              <span className="text-[15px] font-semibold" style={{ color: p.textMuted }}>
                :{clockSecStr}
              </span>
            </div>
          </button>

          <div
            className="flex items-center justify-between pt-[10px] border-t text-[11.5px] tabular-nums"
            style={{ borderColor: p.glassBorderSoft, color: p.textMain }}
          >
            <span className="flex items-center gap-[3px]">
              <SunriseIcon className="w-[14px] h-[14px]" />
              {sr.time}
            </span>
            <span className="flex items-center gap-[3px]">
              <SunsetIcon className="w-[14px] h-[14px]" />
              {ss.time}
            </span>
            <span className="flex items-center gap-[3px]">
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </aside>

        {/* Central Open Sunbeam Corridor — Sehri/Iftar & slim countdown pill */}
        <div className="flex-1 min-w-0 flex flex-col justify-end items-center gap-[9px] px-[10px] pb-[4px]">
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="glass"
            compact
          />
          <div
            className="border px-[16px] py-[10px] rounded-full flex items-center gap-[10px]"
            style={{
              backgroundColor: 'rgba(4, 15, 12, 0.72)',
              borderColor: p.nextCardBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: p.nextCardShadow,
            }}
          >
            <span className="text-[12px] font-semibold whitespace-nowrap" style={{ color: p.mistMint }}>
              {currentPrayerName}
            </span>
            <span aria-hidden="true" style={{ color: p.textSubtle }}>
              →
            </span>
            <span className="text-[12.5px] font-semibold whitespace-nowrap" style={{ color: p.textMain }}>
              {nextEventPrayerName} {evType}
            </span>
            <span className="text-[20px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </span>
          </div>
        </div>

        {/* Right Wing: Stacked 5 Prayers + Jumu'ah */}
        <aside className="border p-[14px] flex flex-col justify-between shrink-0" style={wingStyle}>
          <div className="flex-1 flex flex-col justify-between gap-[6px]">
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="flex-1 flex flex-col justify-center px-[12px] rounded-[13px]"
                  style={{
                    backgroundColor: isNxt
                      ? 'rgba(244, 211, 114, 0.12)'
                      : isCur
                      ? 'rgba(124, 232, 198, 0.09)'
                      : 'transparent',
                    border: isNxt
                      ? `1px solid ${p.nextCardBorder}`
                      : isCur
                      ? `1px solid ${p.currentCardBorder}`
                      : '1px solid transparent',
                  }}
                >
                  <div className="flex items-baseline justify-between gap-[6px]">
                    <span
                      className="font-bold text-[17.5px] truncate"
                      style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    <span
                      className="text-[23px] font-extrabold tabular-nums whitespace-nowrap shrink-0"
                      style={{ color: isNxt ? p.sunGold : p.textMain }}
                    >
                      {jf.time}
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between text-[12px] tabular-nums" style={{ color: p.textSubtle }}>
                    <span>{isEn ? 'Adhan' : 'अज़ान'}</span>
                    <span className="text-[16px] font-bold whitespace-nowrap" style={{ color: p.textMain }}>
                      {af.time}
                      <span className="text-[9px] font-medium ml-[2px]" style={{ color: p.textMuted }}>
                        {af.period}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          <div
            className="flex items-center justify-between pt-[10px] mt-[8px] border-t text-[12px]"
            style={{ borderColor: p.glassBorderSoft }}
          >
            <span className="font-semibold" style={{ color: p.autumnAmber }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'}
            </span>
            <span className="font-bold tabular-nums" style={{ color: p.textMain }}>
              {jA.time} / {jJ.time}
            </span>
          </div>
        </aside>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 9 — "Cinema Poster"
 * Apple TV / film title-card aesthetic: monumental stacked ultra-light clock
 * floating directly over the misty pine scene, paired with a whisper-thin
 * single-row prayer schedule strip along the footer.
 */
export const MistyCinemaPosterLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyCinemaPosterLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
      sunrise,
      sunset,
      weatherIcon,
      weatherTempText,
      isEn,
      clockTimeStr,
      clockSecStr,
      clockPeriodStr,
      prayers,
      curIndex,
      nxtIndex,
      isJumahActiveFriday,
      jumahPrayer,
      nextEventPrayerName,
      nextEventType,
      nextEventSeconds,
      currentPrayerName,
      ramadanSehriEnd,
      ramadanIftar,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
    } = props;
    const [hh, mm] = splitClock(clockTimeStr);
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="cinema_poster"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '34px',
          paddingRight: '34px',
          paddingTop: '24px',
          paddingBottom: hasTicker ? '44px' : '22px',
        }}
      >
        {/* Subtle Top Metadata Line */}
        <header
          className="flex items-center justify-between text-[12.5px]"
          style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)' }}
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[30px] w-auto aspect-[0.827] object-contain"
            />
            <span className="font-semibold tracking-[0.06em] uppercase" style={{ color: p.textMain }}>
              {masjidName}
            </span>
          </div>
          <div className="flex items-center gap-[16px] tabular-nums" style={{ color: p.textMuted }}>
            <span data-testid="tv-header-calendar">
              {gregText} · <span style={{ color: p.sunGold }}>{hijriText}</span>
            </span>
            <span className="flex items-center gap-[4px]">
              <SunriseIcon className="w-[15px] h-[15px]" />
              {sr.time}
            </span>
            <span className="flex items-center gap-[4px]">
              <SunsetIcon className="w-[15px] h-[15px]" />
              {ss.time}
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Center-Left Cinema Title Clock */}
        <section className="flex-1 min-h-0 flex flex-col justify-center">
          <button
            type="button"
            onClick={onClockClick}
            className="text-left focus:outline-none w-fit"
            style={{ textShadow: '0 10px 44px rgba(0, 0, 0, 0.72)' }}
          >
            <div className="flex flex-col leading-none">
              <span
                className="font-extralight tabular-nums tracking-[-0.04em]"
                style={{ fontSize: '124px', lineHeight: '96px', color: p.textMain }}
              >
                {hh}
              </span>
              <div className="flex items-end gap-[14px]">
                <span
                  className="font-semibold tabular-nums tracking-[-0.04em]"
                  style={{ fontSize: '124px', lineHeight: '98px', color: p.mistMint }}
                >
                  {mm}
                </span>
                <div className="flex flex-col pb-[10px] gap-[4px]">
                  <span className="text-[22px] font-bold" style={{ color: p.sunGold }}>
                    {clockPeriodStr}
                  </span>
                  <span className="text-[26px] font-light tabular-nums" style={{ color: p.textMuted }}>
                    :{clockSecStr}
                  </span>
                </div>
              </div>
            </div>
          </button>

          <div
            className="mt-[18px] flex items-center gap-[14px] text-[15px]"
            style={{ textShadow: '0 2px 14px rgba(0, 0, 0, 0.85)' }}
          >
            <span className="font-semibold" style={{ color: p.mistMint }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <span style={{ color: p.textSubtle }}>|</span>
            <span style={{ color: p.textMain }}>
              {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}{' '}
              <strong className="tabular-nums text-[22px] ml-[4px]" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </strong>
            </span>
          </div>
          <div className="mt-[12px]">
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
            />
          </div>
        </section>

        {/* Sleek single-row footer prayer strip with larger Adhan & Jama'at */}
        <footer
          className="border rounded-[18px] px-[18px] h-[64px] flex items-center justify-between gap-[10px] shrink-0"
          style={{
            backgroundColor: 'rgba(4, 15, 12, 0.72)',
            borderColor: p.glassBorder,
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
          }}
        >
          {prayers.slice(0, 5).map((rawPrayer, idx) => {
            const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(pItem.adhan);
            const jf = fmt12(pItem.jamaat);
            return (
              <div
                key={pItem.en || idx}
                className="flex-1 flex items-center justify-between gap-[8px] px-[12px] py-[6px] rounded-[12px] tabular-nums"
                style={{
                  backgroundColor: isNxt
                    ? 'rgba(244, 211, 114, 0.20)'
                    : isCur
                    ? 'rgba(124, 232, 198, 0.14)'
                    : 'transparent',
                  border: isNxt
                    ? `1px solid ${p.nextCardBorder}`
                    : isCur
                    ? `1px solid ${p.currentCardBorder}`
                    : '1px solid transparent',
                }}
              >
                <span
                  className="font-bold text-[15.5px] truncate"
                  style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMuted }}
                >
                  {isEn ? pItem.en : pItem.name}
                </span>
                <div className="flex flex-col items-end leading-none whitespace-nowrap shrink-0 gap-[2px]">
                  <span className="text-[14px] font-semibold" style={{ color: p.textMuted }}>
                    {af.time}
                  </span>
                  <span
                    className="font-extrabold text-[20.5px]"
                    style={{ color: isNxt ? p.sunGold : p.textMain }}
                  >
                    {jf.time}
                    <span className="text-[9px] font-medium ml-[1.5px]" style={{ color: p.textMuted }}>
                      {jf.period}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </footer>

        {ambientOverlaySlot}
      </div>
    );
  }
);
