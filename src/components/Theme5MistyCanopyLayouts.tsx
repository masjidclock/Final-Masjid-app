import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { MISTY_CANOPY_PALETTE } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

function useDerivedMistyData(props: Theme5MistyCanopyMainScreenProps) {
  const {
    sunrise,
    sunset,
    prayers,
    curIndex,
    nxtIndex,
    isJumahActiveFriday,
    jumahPrayer,
    nextEventType,
    isEn,
    currentWindowStart,
    currentWindowEnd,
    activeSlideRows,
    ramadanSehriEnd,
    ramadanIftar,
    isRamadanActive = false,
    fmt12,
    nextEventProgressPct,
  } = props;

  const sunriseFmt = fmt12(sunrise);
  const sunsetFmt = fmt12(sunset);
  const nextPrayerObj =
    isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
  const curStartFmt = currentWindowStart ? fmt12(currentWindowStart) : null;
  const curEndFmt = currentWindowEnd ? fmt12(currentWindowEnd) : null;
  const clampedPct = Math.max(0, Math.min(100, nextEventProgressPct));
  const eventTypeText =
    nextEventType === 'ATHAN'
      ? isEn
        ? 'Adhan'
        : 'अज़ान'
      : isEn
      ? "Jama'at"
      : 'जमात';

  const secondaryInfoRows =
    activeSlideRows.length > 0
      ? activeSlideRows
      : isRamadanActive && ramadanSehriEnd && ramadanIftar
      ? [
          {
            label: isEn ? 'Sehri Ends' : 'सहरी ख़त्म',
            ...fmt12(ramadanSehriEnd),
            accent: 'mint' as const,
          },
          {
            label: isEn ? 'Iftar Time' : 'इफ़्तार',
            ...fmt12(ramadanIftar),
            accent: 'amber' as const,
          },
        ]
      : [
          {
            label: isEn ? "Jumu'ah Adhan" : 'जुम्मा अज़ान',
            ...fmt12(jumahPrayer.adhan),
            accent: 'gold' as const,
          },
          {
            label: isEn ? "Jumu'ah Jama'at" : 'जुम्मा जमात',
            ...fmt12(jumahPrayer.jamaat),
            accent: 'mint' as const,
          },
        ];

  const jumahAdhanFmt = fmt12(jumahPrayer.adhan);
  const jumahJamaatFmt = fmt12(jumahPrayer.jamaat);
  const sehriFmt = ramadanSehriEnd ? fmt12(ramadanSehriEnd) : null;
  const iftarFmt = ramadanIftar ? fmt12(ramadanIftar) : null;

  return {
    sunriseFmt,
    sunsetFmt,
    nextPrayerObj,
    curStartFmt,
    curEndFmt,
    clampedPct,
    eventTypeText,
    secondaryInfoRows,
    jumahAdhanFmt,
    jumahJamaatFmt,
    sehriFmt,
    iftarFmt,
  };
}

/**
 * Concept 1 — "Split Monolith"
 * Tall frosted-pine prayer rail on the right (31%), leaving the left 69%
 * wide open for the sunlit misty forest, clean unboxed header, and lower-left clock.
 */
export const MistySplitMonolithLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistySplitMonolithLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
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
      nextEventSeconds,
      currentPrayerName,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
      isRamadanActive,
    } = props;
    const d = useDerivedMistyData(props);

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="split_monolith"
        className="w-full h-full flex relative z-10"
        style={{
          paddingLeft: '28px',
          paddingRight: '22px',
          paddingTop: '20px',
          paddingBottom: hasTicker ? '46px' : '20px',
          gap: '28px',
        }}
      >
        {/* Open Left Forest Sanctuary (~68%) */}
        <div className="flex-1 min-w-0 flex flex-col justify-between relative">
          {/* Top-left unboxed masjid identity + inline quiet sunrise/sunset/weather */}
          <header className="flex flex-col gap-[12px]">
            <div className="flex items-center gap-[12px] min-w-0">
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                decoding="sync"
                loading="eager"
                className="h-[46px] w-auto aspect-[0.827] object-contain shrink-0"
                style={{ filter: 'drop-shadow(0 3px 12px rgba(0, 0, 0, 0.65))' }}
              />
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
                  className="flex items-center gap-[8px] text-[13px] mt-[2px] whitespace-nowrap"
                  style={{ color: p.textMuted, textShadow: '0 2px 10px rgba(0, 0, 0, 0.78)' }}
                >
                  <span className="font-medium">{gregText}</span>
                  <span aria-hidden="true" style={{ color: p.mistMint }}>
                    ·
                  </span>
                  <span className="font-semibold" style={{ color: p.sunGold }}>
                    {hijriText}
                  </span>
                </div>
              </div>
            </div>

            {/* Minimal unboxed sun/weather row floating straight over the forest */}
            <div
              className="flex items-center gap-[18px] text-[12.5px] pl-[2px]"
              style={{ textShadow: '0 2px 10px rgba(0, 0, 0, 0.85)' }}
            >
              <div className="flex items-center gap-[6px]">
                <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
                  <SunriseIcon className="w-[18px] h-[18px] block" />
                </span>
                <span className="font-semibold tabular-nums" style={{ color: p.textMain }}>
                  {d.sunriseFmt.time}
                  <span className="text-[9.5px] ml-[2px]" style={{ color: p.textMuted }}>
                    {d.sunriseFmt.period}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-[6px]">
                <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
                  <SunsetIcon className="w-[18px] h-[18px] block" />
                </span>
                <span className="font-semibold tabular-nums" style={{ color: p.textMain }}>
                  {d.sunsetFmt.time}
                  <span className="text-[9.5px] ml-[2px]" style={{ color: p.textMuted }}>
                    {d.sunsetFmt.period}
                  </span>
                </span>
              </div>
              <div className="flex items-center gap-[6px]">
                <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
                  {weatherIcon}
                </span>
                <span className="font-semibold tabular-nums" style={{ color: p.textMain }}>
                  {weatherTempText}
                </span>
                <span className="font-medium text-[11px]" style={{ color: p.mistMint }}>
                  {weatherLabel}
                </span>
              </div>
            </div>
            <div className="pt-[2px]">
              <MistySehriIftarStrip
                ramadanSehriEnd={props.ramadanSehriEnd}
                ramadanIftar={props.ramadanIftar}
                fmt12={fmt12}
                isEn={isEn}
                variant="glass"
              />
            </div>
          </header>

          {/* Lower-left focal clock & countdown ribbon */}
          <div className="pb-[8px]">
            <div
              className="flex items-center gap-[8px] text-[13px] font-semibold tracking-wide mb-[6px]"
              style={{ color: p.mistMint, textShadow: '0 2px 12px rgba(0, 0, 0, 0.82)' }}
            >
              <span>{isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}</span>
              {d.curStartFmt && d.curEndFmt && (
                <>
                  <span aria-hidden="true" style={{ color: p.textSubtle }}>
                    /
                  </span>
                  <span className="tabular-nums font-medium" style={{ color: p.textMuted }}>
                    {d.curStartFmt.time} {d.curStartFmt.period} – {d.curEndFmt.time}{' '}
                    {d.curEndFmt.period}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onClockClick}
              title={isEn ? 'Live clock' : 'लाइव घड़ी'}
              className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D372]/70 rounded-xl w-fit transition-transform duration-200 hover:scale-[1.01]"
            >
              <div
                className="flex items-end gap-[12px] leading-none"
                style={{ textShadow: '0 8px 34px rgba(0, 0, 0, 0.72)' }}
              >
                <span
                  className="font-semibold tabular-nums tracking-[-0.03em]"
                  style={{ fontSize: '108px', lineHeight: '90px', color: p.textMain }}
                >
                  {clockTimeStr}
                </span>
                <div className="flex flex-col items-start justify-end gap-[4px] pb-[5px] shrink-0">
                  <span
                    className="font-bold tabular-nums"
                    style={{ fontSize: '24px', lineHeight: '22px', color: p.sunGold }}
                  >
                    {clockPeriodStr}
                  </span>
                  <span
                    className="font-semibold tabular-nums"
                    style={{ fontSize: '30px', lineHeight: '26px', color: p.mistMint }}
                  >
                    :{clockSecStr}
                  </span>
                </div>
              </div>
            </button>

            <div className="mt-[20px] max-w-[430px]">
              <div
                className="w-full h-[5px] rounded-full overflow-hidden mb-[9px]"
                style={{ backgroundColor: 'rgba(244, 250, 246, 0.18)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${d.clampedPct}%`,
                    background: `linear-gradient(90deg, ${p.mistMint} 0%, ${p.sunChartreuse} 55%, ${p.sunGold} 100%)`,
                    boxShadow: '0 0 12px rgba(124, 232, 198, 0.55)',
                    transition: 'width 450ms ease',
                  }}
                />
              </div>
              <div
                className="flex items-baseline justify-between gap-[12px]"
                style={{ textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)' }}
              >
                <span className="text-[15px] font-semibold" style={{ color: p.textMain }}>
                  {nextEventPrayerName} {d.eventTypeText}{' '}
                  <span className="font-normal" style={{ color: p.textMuted }}>
                    {isEn ? 'in' : 'में'}
                  </span>
                </span>
                <span
                  className="text-[28px] font-bold leading-none tabular-nums"
                  style={{ color: p.sunGold }}
                >
                  {formatSecondsToHMS(nextEventSeconds)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Tall Right Smoked-Pine Vertical Prayer Monolith (~31%) */}
          <aside
          data-weather-surface="side-card"
          data-weather-surface-id="misty-split-monolith-rail"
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
          {/* Compact column header */}
          <div
            className="flex items-center justify-between px-[18px] py-[11px] border-b text-[10.5px] font-semibold tracking-[0.06em]"
            style={{ borderColor: p.glassBorderSoft, color: p.textSubtle }}
          >
            <span>{isEn ? 'PRAYER' : 'नमाज़'}</span>
            <div className="flex items-center gap-[14px]">
              <span className="w-[70px] text-right">{isEn ? 'ADHAN' : 'अज़ान'}</span>
              <span className="w-[74px] text-right" style={{ color: p.sunGold }}>
                {isEn ? "JAMA'AT" : 'जमात'}
              </span>
            </div>
          </div>

          {/* 5 Generous Stacked Prayer Rows */}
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
                  className="relative flex-1 flex items-center justify-between px-[12px] transition-all duration-300"
                  style={{
                    borderRadius: '14px',
                    backgroundColor: isNxt
                      ? 'rgba(244, 211, 114, 0.10)'
                      : isCur
                      ? 'rgba(124, 232, 198, 0.08)'
                      : 'transparent',
                    border: isNxt
                      ? `1px solid ${p.nextCardBorder}`
                      : isCur
                      ? `1px solid ${p.currentCardBorder}`
                      : '1px solid transparent',
                    boxShadow: isNxt ? '0 0 22px rgba(244, 211, 114, 0.22)' : 'none',
                  }}
                >
                  {/* Subtle vertical status hairline on left */}
                  {!isNxt && (
                    <span
                      aria-hidden="true"
                      className="absolute left-[4px] top-[14px] bottom-[14px] w-[3px] rounded-full"
                      style={{
                        backgroundColor: isCur ? p.mistMint : 'rgba(190, 238, 220, 0.18)',
                        boxShadow: isCur ? '0 0 10px rgba(124, 232, 198, 0.8)' : 'none',
                      }}
                    />
                  )}

                  <div className="flex flex-col pl-[6px] min-w-0">
                    <span
                      className="font-bold tracking-tight truncate"
                      style={{
                        fontSize: '20px',
                        lineHeight: '22px',
                        color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain,
                      }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    {(isCur || isNxt) && (
                      <span
                        className="text-[10px] font-semibold tracking-wide"
                        style={{ color: isNxt ? p.sunGold : p.mistMint }}
                      >
                        {isNxt ? (isEn ? 'Next Prayer' : 'अगली नमाज़') : isEn ? 'Current' : 'अभी'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-[12px] tabular-nums shrink-0 whitespace-nowrap">
                    <div className="w-[70px] text-right leading-none">
                      <span className="text-[20px] font-bold" style={{ color: p.textMain }}>
                        {af.time}
                      </span>
                      <span className="text-[8.5px] ml-[2px]" style={{ color: p.textMuted }}>
                        {af.period}
                      </span>
                    </div>
                    <div className="w-[76px] text-right leading-none">
                      <span
                        className="text-[23px] font-extrabold"
                        style={{ color: isNxt ? p.sunGold : p.textMain }}
                      >
                        {jf.time}
                      </span>
                      <span className="text-[8.5px] ml-[2px]" style={{ color: p.textMuted }}>
                        {jf.period}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Compact Footer inside rail (Jumu'ah or Ramadan Sehri/Iftar) */}
          <div
            className="flex items-center justify-between px-[20px] py-[12px] border-t"
            style={{
              borderColor: p.glassBorder,
              backgroundColor: 'rgba(3, 12, 9, 0.45)',
            }}
          >
            <span className="text-[12px] font-semibold" style={{ color: p.sunGold }}>
              {isRamadanActive && d.sehriFmt && d.iftarFmt
                ? isEn
                  ? 'Sehri / Iftar'
                  : 'सहरी / इफ़्तार'
                : isEn
                ? "Jumu'ah"
                : 'जुम्मा'}
            </span>
            <span className="text-[14px] font-bold tabular-nums" style={{ color: p.textMain }}>
              {isRamadanActive && d.sehriFmt && d.iftarFmt
                ? `${d.sehriFmt.time} / ${d.iftarFmt.time}`
                : `${d.jumahAdhanFmt.time} / ${d.jumahJamaatFmt.time}`}
            </span>
          </div>
        </aside>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 2 — "Zenith Center Stage"
 * Symmetrical sacred sanctuary centered on a luminous concentric ring dial
 * displaying the live time & next prayer countdown, flanked by balanced glass panels.
 */
export const MistyZenithDialLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyZenithDialLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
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
      nextEventSeconds,
      currentPrayerName,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
      activeSlideLabel,
    } = props;
    const d = useDerivedMistyData(props);

    // SVG ring geometry
    const size = 296;
    const cx = size / 2;
    const cy = size / 2;
    const r = 132;
    const circ = 2 * Math.PI * r;
    const pct = Math.max(0.03, Math.min(1, d.clampedPct / 100));
    const dashOffset = circ * (1 - pct);
    const angleRad = (-90 + pct * 360) * (Math.PI / 180);
    const beadX = cx + r * Math.cos(angleRad);
    const beadY = cy + r * Math.sin(angleRad);

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="zenith_dial"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '18px',
        }}
      >
        {/* Minimal floating top header */}
        <header className="relative flex items-center justify-between shrink-0 h-[48px]">
          {/* Left mosque identity with full room before utility strip */}
          <div className="flex items-center gap-[10px] min-w-0 flex-1 pr-[16px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              decoding="sync"
              loading="eager"
              className="h-[42px] w-auto aspect-[0.827] object-contain shrink-0"
              style={{ filter: 'drop-shadow(0 3px 10px rgba(0, 0, 0, 0.58))' }}
            />
            <div className="min-w-0">
              <h1
                className="font-bold tracking-tight truncate"
                style={{
                  fontSize: '18.5px',
                  lineHeight: '22px',
                  color: p.textMain,
                  textShadow: '0 2px 12px rgba(0, 0, 0, 0.72)',
                }}
              >
                {masjidName}
              </h1>
              <div
                data-testid="tv-header-calendar"
                className="text-[11.5px] font-medium truncate"
                style={{ color: p.textMuted, textShadow: '0 1px 8px rgba(0, 0, 0, 0.75)' }}
              >
                {gregText}
              </div>
            </div>
          </div>

          {/* Right compact Sunrise/Sunset/Weather strip */}
          <div
            data-weather-surface="header-pill"
            data-weather-surface-id="header-misty-zenith-strip"
            className="flex items-center shrink-0 border"
            style={{
              height: '42px',
              borderRadius: '14px',
              background: p.glassSurfaceStrong,
              borderColor: p.glassBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: '0 10px 26px -10px rgba(0, 0, 0, 0.52)',
            }}
          >
            <div className="flex items-center gap-[7px] px-[12px] h-full">
              <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
                <SunriseIcon className="w-[18px] h-[18px] block" />
              </span>
              <div className="flex flex-col justify-center">
                <span className="text-[9.5px] font-semibold leading-tight" style={{ color: p.sunGold }}>
                  {isEn ? 'Sunrise' : 'तुलू'}
                </span>
                <span className="text-[13px] font-bold leading-tight tabular-nums" style={{ color: p.textMain }}>
                  {d.sunriseFmt.time}
                </span>
              </div>
            </div>
            <div className="w-px h-[22px]" style={{ backgroundColor: p.glassBorder }} />
            <div className="flex items-center gap-[7px] px-[12px] h-full">
              <span className="w-[18px] h-[18px] flex items-center justify-center shrink-0">
                <SunsetIcon className="w-[18px] h-[18px] block" />
              </span>
              <div className="flex flex-col justify-center">
                <span className="text-[9.5px] font-semibold leading-tight" style={{ color: p.autumnAmber }}>
                  {isEn ? 'Sunset' : 'ग़ुरूब'}
                </span>
                <span className="text-[13px] font-bold leading-tight tabular-nums" style={{ color: p.textMain }}>
                  {d.sunsetFmt.time}
                </span>
              </div>
            </div>
            <div className="w-px h-[22px]" style={{ backgroundColor: p.glassBorder }} />
            <div className="flex items-center gap-[7px] px-[12px] h-full">
              <span className="w-[20px] h-[20px] flex items-center justify-center shrink-0">
                {weatherIcon}
              </span>
              <div className="flex flex-col justify-center">
                <span
                  className="text-[9.5px] font-semibold leading-tight truncate max-w-[68px]"
                  style={{ color: p.mistMint }}
                >
                  {weatherLabel}
                </span>
                <span className="text-[13px] font-bold leading-tight tabular-nums" style={{ color: p.textMain }}>
                  {weatherTempText}
                </span>
              </div>
            </div>
          </div>
        </header>

        {/* Symmetrical 3-Column Sanctuary Stage */}
        <section className="flex-1 min-h-0 flex items-center justify-between gap-[18px] py-[8px]">
          {/* Left Flank: Current Window + Hijri + Jumu'ah/Secondary */}
          <aside className="w-[258px] shrink-0 flex flex-col gap-[12px]">
            <div
              data-weather-surface="side-card"
              data-weather-surface-id="misty-zenith-current"
              className="border px-[18px] py-[16px]"
              style={{
                borderRadius: '18px',
                backgroundColor: p.glassSurfaceStrong,
                backgroundImage: p.surfaceGradient,
                borderColor: p.currentCardBorder,
                backdropFilter: p.backdropFilter,
                WebkitBackdropFilter: p.backdropFilter,
                boxShadow: p.cardShadow,
              }}
            >
              <div className="flex items-center justify-between mb-[4px]">
                <span className="text-[11px] font-semibold tracking-wide" style={{ color: p.mistMint }}>
                  {isEn ? 'Current Window' : 'मौजूदा वक़्त'}
                </span>
                <span className="text-[10.5px] font-semibold" style={{ color: p.sunGold }}>
                  {isEn ? 'Now' : 'अभी'}
                </span>
              </div>
              <div className="text-[24px] font-bold leading-tight" style={{ color: p.textMain }}>
                {currentPrayerName}
              </div>
              {d.curStartFmt && d.curEndFmt && (
                <div className="text-[13.5px] font-semibold tabular-nums mt-[4px]" style={{ color: p.textMuted }}>
                  {d.curStartFmt.time} {d.curStartFmt.period} – {d.curEndFmt.time}{' '}
                  {d.curEndFmt.period}
                </div>
              )}
            </div>

            <div
              data-weather-surface="side-card"
              data-weather-surface-id="misty-zenith-meta"
              className="border px-[18px] py-[16px] flex flex-col gap-[12px]"
              style={{
                borderRadius: '18px',
                backgroundColor: p.glassSurfaceStrong,
                backgroundImage: p.surfaceGradient,
                borderColor: p.glassBorder,
                backdropFilter: p.backdropFilter,
                WebkitBackdropFilter: p.backdropFilter,
                boxShadow: p.cardShadow,
              }}
            >
              <div>
                <div className="text-[10.5px] font-semibold mb-[2px]" style={{ color: p.textSubtle }}>
                  {isEn ? 'Hijri Date' : 'इस्लामी तारीख़'}
                </div>
                <div className="text-[18px] font-bold leading-snug" style={{ color: p.sunGold }}>
                  {hijriText}
                </div>
              </div>
              <div className="w-full h-px" style={{ backgroundColor: p.glassBorderSoft }} />
              <div className="flex flex-col gap-[6px]">
                <MistySehriIftarStrip
                  ramadanSehriEnd={props.ramadanSehriEnd}
                  ramadanIftar={props.ramadanIftar}
                  fmt12={fmt12}
                  isEn={isEn}
                  variant="inline"
                />
                <div className="text-[10.5px] font-semibold" style={{ color: p.mistMint }}>
                  {activeSlideLabel}
                </div>
                <div className="grid grid-cols-2 gap-[10px]">
                  {d.secondaryInfoRows.slice(0, 2).map((row) => (
                    <div key={row.label} className="min-w-0">
                      <div className="text-[10px] truncate" style={{ color: p.textSubtle }}>
                        {row.label}
                      </div>
                      <div
                        className="text-[17px] font-bold tabular-nums leading-tight"
                        style={{
                          color:
                            row.accent === 'amber'
                              ? p.autumnAmber
                              : row.accent === 'gold'
                              ? p.sunGold
                              : p.textMain,
                        }}
                      >
                        {row.time}
                        {row.period && (
                          <span className="text-[9px] ml-[2px]" style={{ color: p.textMuted }}>
                            {row.period}
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </aside>

          {/* Center Luminous Circular Ring Dial */}
          <button
            type="button"
            onClick={onClockClick}
            title={isEn ? 'Live clock' : 'लाइव घड़ी'}
            className="relative flex items-center justify-center shrink-0 rounded-full focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D372]/70 transition-transform duration-200 hover:scale-[1.015]"
            style={{ width: `${size}px`, height: `${size}px` }}
          >
            {/* Deep smoked-pine translucent disc */}
            <div
              className="absolute inset-[14px] rounded-full border"
              style={{
                background:
                  'radial-gradient(circle at 50% 35%, rgba(12, 40, 32, 0.72) 0%, rgba(4, 16, 13, 0.80) 75%)',
                borderColor: 'rgba(190, 238, 220, 0.16)',
                backdropFilter: 'blur(18px) saturate(135%)',
                WebkitBackdropFilter: 'blur(18px) saturate(135%)',
                boxShadow:
                  '0 24px 60px rgba(0, 0, 0, 0.62), inset 0 1px 0 rgba(255, 255, 255, 0.14)',
              }}
            />

            <svg
              width={size}
              height={size}
              viewBox={`0 0 ${size} ${size}`}
              className="absolute inset-0 pointer-events-none"
            >
              <defs>
                <linearGradient id="mistyZenithRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor={p.mistMint} />
                  <stop offset="55%" stopColor={p.sunChartreuse} />
                  <stop offset="100%" stopColor={p.sunGold} />
                </linearGradient>
                <filter id="mistyZenithGlow" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
              {/* Track ring */}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="rgba(190, 238, 220, 0.14)"
                strokeWidth="5"
              />
              {/* Fine inner decorative orbit */}
              <circle
                cx={cx}
                cy={cy}
                r={r - 12}
                fill="none"
                stroke="rgba(190, 238, 220, 0.08)"
                strokeWidth="1"
              />
              {/* Progress arc */}
              <circle
                cx={cx}
                cy={cy}
                r={r}
                fill="none"
                stroke="url(#mistyZenithRingGrad)"
                strokeWidth="5.5"
                strokeLinecap="round"
                strokeDasharray={circ}
                strokeDashoffset={dashOffset}
                transform={`rotate(-90 ${cx} ${cy})`}
                filter="url(#mistyZenithGlow)"
              />
              {/* Luminous comet bead at arc tip */}
              <circle
                cx={beadX}
                cy={beadY}
                r="6.5"
                fill="#FFFCE0"
                stroke={p.sunGold}
                strokeWidth="2"
                filter="url(#mistyZenithGlow)"
              />
            </svg>

            {/* Centered Clock & Countdown inside dial */}
            <div className="relative z-10 flex flex-col items-center justify-center text-center px-[20px]">
              <span
                className="text-[11px] font-semibold tracking-[0.08em] mb-[6px]"
                style={{ color: p.mistMint }}
              >
                {clockPeriodStr} · :{clockSecStr}
              </span>
              <span
                className="font-semibold tabular-nums tracking-[-0.03em] leading-none"
                style={{
                  fontSize: '72px',
                  color: p.textMain,
                  textShadow: '0 4px 20px rgba(0, 0, 0, 0.6)',
                }}
              >
                {clockTimeStr}
              </span>
              <div
                className="w-[84px] h-px my-[12px]"
                style={{ backgroundColor: 'rgba(190, 238, 220, 0.22)' }}
              />
              <span className="text-[12px] font-medium" style={{ color: p.textMuted }}>
                {nextEventPrayerName} {d.eventTypeText} {isEn ? 'in' : 'में'}
              </span>
              <span
                className="text-[22px] font-bold tabular-nums mt-[2px]"
                style={{ color: p.sunGold }}
              >
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
          </button>

          {/* Right Flank: Sleek Vertical 5-Prayer List */}
          <aside
            data-weather-surface="side-card"
            data-weather-surface-id="misty-zenith-prayers"
            className="w-[318px] shrink-0 border px-[12px] py-[12px] flex flex-col gap-[6px]"
            style={{
              height: '296px',
              borderRadius: '20px',
              backgroundColor: p.glassSurfaceStrong,
              backgroundImage: p.surfaceGradient,
              borderColor: p.glassBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: p.cardShadow,
            }}
          >
            <div
              className="flex items-center justify-between px-[10px] pb-[4px] border-b text-[10px] font-semibold tracking-[0.06em]"
              style={{ borderColor: p.glassBorderSoft, color: p.textSubtle }}
            >
              <span>{isEn ? 'PRAYER' : 'नमाज़'}</span>
              <div className="flex items-center gap-[10px]">
                <span className="w-[68px] text-right">{isEn ? 'ADHAN' : 'अज़ान'}</span>
                <span className="w-[74px] text-right" style={{ color: p.sunGold }}>
                  {isEn ? "JAMA'AT" : 'जमात'}
                </span>
              </div>
            </div>

            <div className="flex-1 flex flex-col justify-between gap-[4px]">
              {prayers.slice(0, 5).map((rawPrayer, idx) => {
                const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                const af = fmt12(pItem.adhan);
                const jf = fmt12(pItem.jamaat);

                return (
                  <div
                    key={pItem.en || idx}
                    className="flex-1 flex items-center justify-between px-[10px] rounded-[12px]"
                    style={{
                      backgroundColor: isNxt
                        ? 'rgba(244, 211, 114, 0.12)'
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
                    <div className="flex items-center gap-[7px] min-w-0">
                      <span
                        className="w-[7px] h-[7px] rounded-full shrink-0"
                        style={{
                          backgroundColor: isNxt
                            ? p.sunGold
                            : isCur
                            ? p.mistMint
                            : 'rgba(190, 238, 220, 0.24)',
                          boxShadow: isNxt
                            ? '0 0 8px rgba(244, 211, 114, 0.9)'
                            : isCur
                            ? '0 0 8px rgba(124, 232, 198, 0.85)'
                            : 'none',
                        }}
                      />
                      <span
                        className="font-bold truncate"
                        style={{
                          fontSize: '18px',
                          color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain,
                        }}
                      >
                        {isEn ? pItem.en : pItem.name}
                      </span>
                    </div>
                    <div className="flex items-center gap-[10px] tabular-nums shrink-0 whitespace-nowrap">
                      <div className="w-[68px] text-right leading-none">
                        <span className="text-[19px] font-bold" style={{ color: p.textMain }}>
                          {af.time}
                        </span>
                        <span className="text-[8px] ml-[1px]" style={{ color: p.textMuted }}>
                          {af.period}
                        </span>
                      </div>
                      <div className="w-[74px] text-right leading-none">
                        <span
                          className="text-[22px] font-extrabold"
                          style={{ color: isNxt ? p.sunGold : p.textMain }}
                        >
                          {jf.time}
                        </span>
                        <span className="text-[8px] ml-[1px]" style={{ color: p.textMuted }}>
                          {jf.period}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </aside>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 3 — "Horizon Editorial"
 * Museum-grade minimalism: middle 55% of the glowing forest is completely untouched.
 * Top frosted command strip + floating lower-left editorial clock + seamless
 * edge-to-edge 6-column prayer ledger band (5 prayers + Jumu'ah).
 */
export const MistyHorizonEditorialLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyHorizonEditorialLayout(props) {
    const p = MISTY_CANOPY_PALETTE;
    const {
      masjidName,
      gregText,
      hijriText,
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
      nextEventSeconds,
      currentPrayerName,
      fmt12,
      hasTicker,
      ambientOverlaySlot,
      onClockClick,
      isRamadanActive,
    } = props;
    const d = useDerivedMistyData(props);

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="horizon_editorial"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingBottom: hasTicker ? '36px' : '0px',
        }}
      >
        {/* Top Full-Width Sleek Command Strip */}
        <header className="px-[20px] pt-[14px] shrink-0">
          <div
            data-weather-surface="header-pill"
            data-weather-surface-id="header-misty-editorial-strip"
            className="w-full h-[46px] px-[12px] border flex items-center justify-between gap-[10px]"
            style={{
              borderRadius: '14px',
              backgroundColor: p.glassSurfaceStrong,
              borderColor: p.glassBorder,
              backdropFilter: p.dockBackdropFilter,
              WebkitBackdropFilter: p.dockBackdropFilter,
              boxShadow: '0 10px 30px -10px rgba(0, 0, 0, 0.56)',
            }}
          >
            <div className="flex items-center gap-[8px] min-w-0 shrink">
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                decoding="sync"
                loading="eager"
                className="h-[28px] w-auto aspect-[0.827] object-contain shrink-0"
              />
              <h1
                className="font-bold tracking-tight truncate max-w-[295px]"
                style={{ fontSize: '13.5px', color: p.textMain }}
              >
                {masjidName}
              </h1>
            </div>

            <div className="w-px h-[22px] shrink-0" style={{ backgroundColor: p.glassBorder }} />

            <div
              data-testid="tv-header-calendar"
              className="flex items-center gap-[5px] text-[11px] whitespace-nowrap shrink-0"
              style={{ color: p.textMuted }}
            >
              <span className="font-medium">{gregText.replace(/^[A-Za-z]+,\s*/, '')}</span>
              <span aria-hidden="true" style={{ color: p.mistMint }}>
                ·
              </span>
              <span className="font-semibold" style={{ color: p.sunGold }}>
                {hijriText}
              </span>
            </div>

            <div className="w-px h-[22px] shrink-0" style={{ backgroundColor: p.glassBorder }} />

            <div className="flex items-center gap-[10px] text-[11.5px] tabular-nums whitespace-nowrap shrink-0">
              <div className="flex items-center gap-[4px]">
                <span className="w-[15px] h-[15px] flex items-center justify-center shrink-0">
                  <SunriseIcon className="w-[15px] h-[15px] block" />
                </span>
                <span className="font-semibold" style={{ color: p.textMain }}>
                  {d.sunriseFmt.time}
                </span>
              </div>
              <div className="flex items-center gap-[4px]">
                <span className="w-[15px] h-[15px] flex items-center justify-center shrink-0">
                  <SunsetIcon className="w-[15px] h-[15px] block" />
                </span>
                <span className="font-semibold" style={{ color: p.textMain }}>
                  {d.sunsetFmt.time}
                </span>
              </div>
              <div className="flex items-center gap-[4px]">
                <span className="w-[16px] h-[16px] flex items-center justify-center shrink-0">
                  {weatherIcon}
                </span>
                <span className="font-semibold" style={{ color: p.textMain }}>
                  {weatherTempText}
                </span>
              </div>
            </div>

            {/* Gold countdown chip */}
            <div
              className="shrink-0 px-[12px] h-[30px] rounded-full border flex items-center gap-[6px] tabular-nums whitespace-nowrap"
              style={{
                background: 'linear-gradient(135deg, rgba(244, 211, 114, 0.24), rgba(217, 232, 121, 0.14))',
                borderColor: p.nextCardBorder,
                boxShadow: '0 0 18px rgba(244, 211, 114, 0.22)',
              }}
            >
              <span className="text-[11px] font-semibold" style={{ color: p.textMain }}>
                {nextEventPrayerName} {isEn ? 'in' : 'में'}
              </span>
              <span className="text-[13px] font-bold" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
          </div>
        </header>

        {/* Vast Untouched Forest Middle Canvas + Floating Lower-Left Editorial Clock */}
        <section className="flex-1 min-h-0 flex items-end justify-between px-[28px] pb-[18px] relative">
          <div className="flex flex-col">
            <button
              type="button"
              onClick={onClockClick}
              title={isEn ? 'Live clock' : 'लाइव घड़ी'}
              className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#F4D372]/70 rounded-xl w-fit transition-transform duration-200 hover:scale-[1.01]"
            >
              <div
                className="flex items-end gap-[12px] leading-none"
                style={{ textShadow: '0 8px 34px rgba(0, 0, 0, 0.72)' }}
              >
                <span
                  className="font-light tabular-nums tracking-[-0.03em]"
                  style={{ fontSize: '104px', lineHeight: '86px', color: p.textMain }}
                >
                  {clockTimeStr}
                </span>
                <div className="flex flex-col items-start justify-end gap-[4px] pb-[4px] shrink-0">
                  <span
                    className="font-bold tabular-nums"
                    style={{ fontSize: '24px', lineHeight: '22px', color: p.sunGold }}
                  >
                    {clockPeriodStr}
                  </span>
                  <span
                    className="font-medium tabular-nums"
                    style={{ fontSize: '28px', lineHeight: '25px', color: p.mistMint }}
                  >
                    :{clockSecStr}
                  </span>
                </div>
              </div>
            </button>
            <div
              className="flex items-center gap-[8px] text-[13px] mt-[8px]"
              style={{ color: p.textMuted, textShadow: '0 2px 12px rgba(0, 0, 0, 0.85)' }}
            >
              <span className="font-semibold" style={{ color: p.mistMint }}>
                {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              {d.curStartFmt && d.curEndFmt && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {d.curStartFmt.time} {d.curStartFmt.period} – {d.curEndFmt.time}{' '}
                    {d.curEndFmt.period}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="pb-[8px]">
            <MistySehriIftarStrip
              ramadanSehriEnd={props.ramadanSehriEnd}
              ramadanIftar={props.ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
            />
          </div>

          {ambientOverlaySlot}
        </section>

        {/* Continuous Edge-to-Edge Smoked-Glass Prayer Ledger Band (5 prayers + Jumu'ah) */}
        <nav
          aria-label={isEn ? 'Daily prayer ledger' : 'दैनिक नमाज़ समय-सारणी'}
          data-weather-surface="prayer-card"
          data-weather-surface-id="misty-editorial-ledger"
          className="w-full grid grid-cols-6 border-t shrink-0"
          style={{
            height: '112px',
            backgroundColor: 'rgba(4, 15, 12, 0.78)',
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
                className="relative flex flex-col justify-between px-[12px] py-[10px] border-r"
                style={{
                  borderColor: p.glassBorderSoft,
                  background: isNxt
                    ? 'linear-gradient(180deg, rgba(244, 211, 114, 0.16) 0%, rgba(4, 15, 12, 0.08) 100%)'
                    : isCur
                    ? 'linear-gradient(180deg, rgba(124, 232, 198, 0.12) 0%, rgba(4, 15, 12, 0.08) 100%)'
                    : 'transparent',
                }}
              >
                {(isCur || isNxt) && (
                  <div
                    className="absolute left-0 right-0 bottom-0 h-[2.5px]"
                    style={{
                      backgroundColor: isNxt ? p.sunGold : p.mistMint,
                      boxShadow: isNxt
                        ? '0 0 12px rgba(244, 211, 114, 0.85)'
                        : '0 0 10px rgba(124, 232, 198, 0.75)',
                    }}
                  />
                )}
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span
                    className="font-bold text-[18px] leading-tight truncate"
                    style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  {(isCur || isNxt) && (
                    <span
                      className="text-[9.5px] font-semibold shrink-0"
                      style={{ color: isNxt ? p.sunGold : p.mistMint }}
                    >
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-[3px] tabular-nums leading-none">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10.5px]" style={{ color: p.textSubtle }}>{isEn ? 'Adhan' : 'अज़ान'}</span>
                    <span className="text-[18px] font-bold whitespace-nowrap" style={{ color: p.textMain }}>
                      {af.time}
                      <span className="text-[8.5px] font-medium ml-[2px]" style={{ color: p.textMuted }}>
                        {af.period}
                      </span>
                    </span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10.5px]" style={{ color: p.textSubtle }}>{isEn ? "Jama'at" : 'जमात'}</span>
                    <span
                      className="text-[21px] font-extrabold whitespace-nowrap"
                      style={{ color: isNxt ? p.sunGold : p.textMain }}
                    >
                      {jf.time}
                      <span className="text-[8.5px] font-medium ml-[2px]" style={{ color: p.textMuted }}>
                        {jf.period}
                      </span>
                    </span>
                  </div>
                </div>
              </div>
            );
          })}

          {/* 6th Column: Jumu'ah or Ramadan Sehri/Iftar */}
          <div className="flex flex-col justify-between px-[12px] py-[10px]">
            <span className="font-bold text-[16px] leading-tight truncate" style={{ color: p.autumnAmber }}>
              {isRamadanActive && d.sehriFmt && d.iftarFmt
                ? isEn
                  ? 'Sehri / Iftar'
                  : 'सहरी / इफ़्तार'
                : isEn
                ? "Jumu'ah"
                : 'जुम्मा'}
            </span>
            <div className="flex flex-col gap-[3px] tabular-nums leading-none">
              <div className="flex items-baseline justify-between">
                <span className="text-[10.5px]" style={{ color: p.textSubtle }}>
                  {isRamadanActive && d.sehriFmt ? (isEn ? 'Sehri' : 'सहरी') : isEn ? 'Adhan' : 'अज़ान'}
                </span>
                <span className="text-[18px] font-bold" style={{ color: p.textMain }}>
                  {(isRamadanActive && d.sehriFmt ? d.sehriFmt : d.jumahAdhanFmt).time}
                </span>
              </div>
              <div className="flex items-baseline justify-between">
                <span className="text-[10.5px]" style={{ color: p.textSubtle }}>
                  {isRamadanActive && d.iftarFmt ? (isEn ? 'Iftar' : 'इफ़्तार') : isEn ? "Jama'at" : 'जमात'}
                </span>
                <span className="text-[21px] font-extrabold" style={{ color: p.sunGold }}>
                  {(isRamadanActive && d.iftarFmt ? d.iftarFmt : d.jumahJamaatFmt).time}
                </span>
              </div>
            </div>
          </div>
        </nav>
      </div>
    );
  }
);
