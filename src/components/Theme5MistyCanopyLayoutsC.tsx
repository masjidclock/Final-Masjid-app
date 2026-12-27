import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { MISTY_CANOPY_PALETTE } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Concept 10 — "Mihrab Arch"
 * Pointed Islamic sanctuary arch framed centered over the glowing forest,
 * flanked symmetrically by Fajr/Dhuhr/Asr on the left and Maghrib/Isha/Jumu'ah on the right.
 */
export const MistyMihrabArchLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyMihrabArchLayout(props) {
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
      currentWindowStart,
      currentWindowEnd,
      ramadanSehriEnd,
      ramadanIftar,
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

    const renderPrayerCard = (idx: number) => {
      const raw = prayers[idx];
      if (!raw) return null;
      const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
      const isCur = idx === curIndex;
      const isNxt = idx === nxtIndex;
      const af = fmt12(pItem.adhan);
      const jf = fmt12(pItem.jamaat);
      return (
        <div
          key={pItem.en || idx}
          data-weather-surface="prayer-card"
          data-weather-surface-id={`misty-mihrab-${idx}`}
          className="flex-1 border px-[16px] py-[10px] flex flex-col justify-between"
          style={{
            borderRadius: '16px',
            backgroundColor: isNxt
              ? p.glassSurfaceNext
              : isCur
              ? p.glassSurfaceCurrent
              : p.glassSurfaceStrong,
            borderColor: isNxt
              ? p.nextCardBorder
              : isCur
              ? p.currentCardBorder
              : p.glassBorder,
            backdropFilter: p.backdropFilter,
            WebkitBackdropFilter: p.backdropFilter,
            boxShadow: isNxt ? p.nextCardShadow : p.cardShadow,
          }}
        >
          <div className="flex items-baseline justify-between">
            <span
              className="font-bold text-[19px]"
              style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
            >
              {isEn ? pItem.en : pItem.name}
            </span>
            {(isCur || isNxt) && (
              <span
                className="text-[10px] font-semibold"
                style={{ color: isNxt ? p.sunGold : p.mistMint }}
              >
                {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
              </span>
            )}
          </div>
          <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[8px]">
            <span className="text-[17.5px] font-bold" style={{ color: p.textMuted }}>
              {isEn ? 'A ' : 'अ '}
              {af.time}
            </span>
            <span
              className="text-[23.5px] font-extrabold"
              style={{ color: isNxt ? p.sunGold : p.textMain }}
            >
              {jf.time}
              <span className="text-[9.5px] font-medium ml-[2px]" style={{ color: p.textMuted }}>
                {jf.period}
              </span>
            </span>
          </div>
        </div>
      );
    };

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="mihrab_arch"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '14px',
          paddingBottom: hasTicker ? '46px' : '18px',
        }}
      >
        {/* Minimal floating header */}
        <header className="flex items-center justify-between h-[42px] shrink-0">
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[34px] w-auto aspect-[0.827] object-contain"
            />
            <h1
              className="font-bold text-[18px]"
              style={{ color: p.textMain, textShadow: '0 2px 12px rgba(0,0,0,0.8)' }}
            >
              {masjidName}
            </h1>
          </div>
          <div
            className="flex items-center gap-[14px] text-[12px] tabular-nums"
            style={{ color: p.textMuted, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
          >
            <span data-testid="tv-header-calendar">
              {gregText} · <span style={{ color: p.sunGold }}>{hijriText}</span>
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <SunriseIcon className="w-[15px] h-[15px]" />
              {sr.time}
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <SunsetIcon className="w-[15px] h-[15px]" />
              {ss.time}
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Split Flanking Prayers + Centered Pointed Mihrab Arch */}
        <section className="flex-1 min-h-0 flex items-stretch justify-between gap-[20px] pt-[8px]">
          <div className="w-[274px] shrink-0 flex flex-col gap-[12px] py-[16px]">
            {[0, 1, 2].map(renderPrayerCard)}
          </div>

          {/* Centered Pointed Islamic Mihrab Arch */}
          <div className="flex-1 min-w-0 flex items-center justify-center">
            <button
              type="button"
              onClick={onClockClick}
              className="relative w-full max-w-[360px] h-full flex flex-col items-center justify-center px-[26px] pt-[46px] pb-[20px] focus:outline-none"
            >
              <svg
                viewBox="0 0 360 390"
                className="absolute inset-0 w-full h-full pointer-events-none"
                preserveAspectRatio="none"
              >
                <defs>
                  <linearGradient id="mistyArchBg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="rgba(12, 40, 32, 0.72)" />
                    <stop offset="100%" stopColor="rgba(4, 15, 12, 0.84)" />
                  </linearGradient>
                  <linearGradient id="mistyArchStroke" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#F4D372" stopOpacity="0.92" />
                    <stop offset="50%" stopColor="#7CE8C6" stopOpacity="0.58" />
                    <stop offset="100%" stopColor="#F4D372" stopOpacity="0.68" />
                  </linearGradient>
                </defs>
                <path
                  d="M180 10 C130 58, 22 96, 22 182 L22 378 L338 378 L338 182 C338 96, 230 58, 180 10 Z"
                  fill="url(#mistyArchBg)"
                  stroke="url(#mistyArchStroke)"
                  strokeWidth="2.5"
                />
                <path
                  d="M180 26 C138 68, 38 102, 38 182 L38 366 L322 366 L322 182 C322 102, 222 68, 180 26 Z"
                  fill="none"
                  stroke="rgba(244, 211, 114, 0.22)"
                  strokeWidth="1"
                />
              </svg>

              <div className="relative z-10 flex flex-col items-center text-center">
                <span className="text-[11px] font-semibold tracking-[0.08em] mb-[4px]" style={{ color: p.mistMint }}>
                  {isEn ? `NOW · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
                </span>
                {cs && ce && (
                  <span className="text-[11.5px] tabular-nums mb-[10px]" style={{ color: p.textMuted }}>
                    {cs.time} {cs.period} – {ce.time} {ce.period}
                  </span>
                )}
                <span
                  className="font-semibold tabular-nums tracking-[-0.03em] leading-none"
                  style={{ fontSize: '78px', color: p.textMain, textShadow: '0 4px 20px rgba(0,0,0,0.65)' }}
                >
                  {clockTimeStr}
                </span>
                <div className="flex items-center gap-[10px] mt-[6px] tabular-nums">
                  <span className="text-[16px] font-bold" style={{ color: p.sunGold }}>
                    {clockPeriodStr}
                  </span>
                  <span className="text-[16px] font-semibold" style={{ color: p.mistMint }}>
                    :{clockSecStr}
                  </span>
                </div>
                <div
                  className="w-[150px] h-[4px] rounded-full overflow-hidden my-[16px]"
                  style={{ backgroundColor: 'rgba(244, 250, 246, 0.16)' }}
                >
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                    }}
                  />
                </div>
                <span className="text-[12.5px] font-medium" style={{ color: p.textMuted }}>
                  {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
                </span>
                <span className="text-[28px] font-bold tabular-nums leading-tight" style={{ color: p.sunGold }}>
                  {formatSecondsToHMS(nextEventSeconds)}
                </span>
                <MistySehriIftarStrip
                  ramadanSehriEnd={ramadanSehriEnd}
                  ramadanIftar={ramadanIftar}
                  fmt12={fmt12}
                  isEn={isEn}
                  variant="inline"
                  compact
                  className="mt-[8px]"
                />
              </div>
            </button>
          </div>

          <div className="w-[274px] shrink-0 flex flex-col gap-[12px] py-[16px]">
            {[3, 4].map(renderPrayerCard)}
            <div
              className="flex-1 border px-[16px] py-[10px] flex flex-col justify-between"
              style={{
                borderRadius: '16px',
                backgroundColor: 'rgba(14, 24, 18, 0.72)',
                borderColor: 'rgba(232, 137, 75, 0.50)',
                backdropFilter: p.backdropFilter,
                WebkitBackdropFilter: p.backdropFilter,
              }}
            >
              <span className="font-bold text-[17.5px]" style={{ color: p.autumnAmber }}>
                {isEn ? "Jumu'ah" : 'जुम्मा'}
              </span>
              <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[8px]">
                <span className="text-[17.5px] font-bold" style={{ color: p.textMuted }}>
                  {isEn ? 'A ' : 'अ '}
                  {jA.time}
                </span>
                <span className="text-[23.5px] font-extrabold" style={{ color: p.sunGold }}>
                  {jJ.time}
                  <span className="text-[9.5px] font-medium ml-[2px]" style={{ color: p.textMuted }}>
                    {jJ.period}
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 11 — "Sunbeam Cascade"
 * Dynamic stepped rhythm echoing the wallpaper's diagonal rays: hero clock top-left,
 * 5 sleek horizontal prayer pills cascading diagonally across the lower-right slope.
 */
export const MistyDiagonalCascadeLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyDiagonalCascadeLayout(props) {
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
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const stepOffsets = [0, 32, 64, 96, 128];

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="diagonal_cascade"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '28px',
          paddingRight: '26px',
          paddingTop: '18px',
          paddingBottom: hasTicker ? '46px' : '20px',
        }}
      >
        {/* Top Row: Hero Clock + Masjid Title on Left, Utility Chip Right */}
        <div className="flex items-start justify-between gap-[20px]">
          <div className="flex flex-col">
            <div
              className="flex items-center gap-[10px] mb-[6px]"
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}
            >
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                className="h-[34px] w-auto aspect-[0.827] object-contain"
              />
              <div>
                <h1 className="font-bold text-[19px] leading-tight" style={{ color: p.textMain }}>
                  {masjidName}
                </h1>
                <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: p.textMuted }}>
                  {gregText} · <span style={{ color: p.sunGold }}>{hijriText}</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClockClick}
              className="text-left focus:outline-none mt-[8px]"
              style={{ textShadow: '0 8px 34px rgba(0,0,0,0.75)' }}
            >
              <div className="flex items-end gap-[12px] leading-none">
                <span
                  className="font-semibold tabular-nums tracking-[-0.03em]"
                  style={{ fontSize: '96px', lineHeight: '80px', color: p.textMain }}
                >
                  {clockTimeStr}
                </span>
                <div className="flex flex-col gap-[3px] pb-[4px]">
                  <span className="font-bold text-[22px] leading-[20px]" style={{ color: p.sunGold }}>
                    {clockPeriodStr}
                  </span>
                  <span className="font-semibold text-[26px] leading-[24px] tabular-nums" style={{ color: p.mistMint }}>
                    :{clockSecStr}
                  </span>
                </div>
              </div>
            </button>
          </div>

          <div className="flex flex-col items-end gap-[10px]">
            <div
              className="flex items-center gap-[12px] px-[14px] h-[38px] rounded-full border text-[12px] tabular-nums"
              style={{
                backgroundColor: p.glassSurfaceStrong,
                borderColor: p.glassBorder,
                backdropFilter: p.backdropFilter,
                WebkitBackdropFilter: p.backdropFilter,
                color: p.textMain,
              }}
            >
              <span className="flex items-center gap-[4px]">
                <SunriseIcon className="w-[15px] h-[15px]" />
                {sr.time}
              </span>
              <span className="flex items-center gap-[4px]">
                <SunsetIcon className="w-[15px] h-[15px]" />
                {ss.time}
              </span>
              <span className="flex items-center gap-[4px]">
                <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
                {weatherTempText}
              </span>
            </div>

            <div
              className="border rounded-[16px] px-[16px] py-[10px] text-right"
              style={{
                backgroundColor: p.glassSurfaceNext,
                borderColor: p.nextCardBorder,
                backdropFilter: p.backdropFilter,
                WebkitBackdropFilter: p.backdropFilter,
                boxShadow: p.nextCardShadow,
              }}
            >
              <div className="text-[11px] font-semibold" style={{ color: p.mistMint }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </div>
              <div className="text-[30px] font-bold tabular-nums leading-tight" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </div>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
            />
          </div>
        </div>

        {/* Lower Diagonal Stepped Prayer Cascade */}
        <section className="flex flex-col gap-[8px] mt-[8px]">
          <div
            className="text-[12px] font-semibold mb-[2px]"
            style={{ color: p.mistMint, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}
          >
            {isEn ? `Current Window · ${currentPrayerName}` : `मौजूदा वक़्त · ${currentPrayerName}`}
          </div>
          {prayers.slice(0, 5).map((rawPrayer, idx) => {
            const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
            const isCur = idx === curIndex;
            const isNxt = idx === nxtIndex;
            const af = fmt12(pItem.adhan);
            const jf = fmt12(pItem.jamaat);
            return (
              <div
                key={pItem.en || idx}
                style={{
                  marginLeft: `${stepOffsets[idx]}px`,
                  width: '500px',
                  borderRadius: '14px',
                  backgroundColor: isNxt
                    ? p.glassSurfaceNext
                    : isCur
                    ? p.glassSurfaceCurrent
                    : p.glassSurfaceStrong,
                  borderColor: isNxt
                    ? p.nextCardBorder
                    : isCur
                    ? p.currentCardBorder
                    : p.glassBorder,
                  backdropFilter: p.backdropFilter,
                  WebkitBackdropFilter: p.backdropFilter,
                  boxShadow: isNxt ? p.nextCardShadow : p.cardShadow,
                }}
                className="border h-[50px] px-[18px] flex items-center justify-between"
              >
                <div className="flex items-center gap-[10px]">
                  <span
                    className="w-[7px] h-[7px] rounded-full"
                    style={{
                      backgroundColor: isNxt
                        ? p.sunGold
                        : isCur
                        ? p.mistMint
                        : 'rgba(190, 238, 220, 0.25)',
                    }}
                  />
                  <span
                    className="font-bold text-[18px]"
                    style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                </div>
                <div className="flex items-baseline gap-[22px] tabular-nums whitespace-nowrap">
                  <span className="text-[18px] font-bold" style={{ color: p.textMuted }}>
                    {af.time}{' '}
                    <span className="text-[10px] font-medium">{af.period}</span>
                  </span>
                  <span
                    className="text-[22px] font-extrabold"
                    style={{ color: isNxt ? p.sunGold : p.textMain }}
                  >
                    {jf.time}{' '}
                    <span className="text-[10px] font-medium" style={{ color: p.textMuted }}>
                      {jf.period}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 12 — "Swiss Ledger"
 * Sharp International Typographic Style: crisp zero-radius hairline planes pairing
 * a monumental clock beside a vertical rule and a clean 2-row architectural schedule grid.
 */
export const MistySwissLedgerLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistySwissLedgerLayout(props) {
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
        data-misty-layout="swiss_ledger"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '28px',
          paddingRight: '28px',
          paddingTop: '18px',
          paddingBottom: hasTicker ? '42px' : '18px',
        }}
      >
        {/* Top Sharp Hairline Rule Header */}
        <header
          className="flex items-center justify-between pb-[10px] border-b shrink-0"
          style={{ borderColor: 'rgba(244, 250, 246, 0.24)', textShadow: '0 2px 10px rgba(0,0,0,0.8)' }}
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[30px] w-auto aspect-[0.827] object-contain"
            />
            <h1 className="font-bold text-[17px] tracking-tight" style={{ color: p.textMain }}>
              {masjidName}
            </h1>
          </div>
          <div className="flex items-center gap-[16px] text-[12px] tabular-nums" style={{ color: p.textMuted }}>
            <span data-testid="tv-header-calendar">
              {gregText} — <span style={{ color: p.sunGold }}>{hijriText}</span>
            </span>
            <span style={{ color: p.textMain }}>
              {isEn ? 'SR' : 'तुलू'} {sr.time} · {isEn ? 'SS' : 'ग़ुरूब'} {ss.time}
            </span>
            <span className="flex items-center gap-[4px] font-bold" style={{ color: p.mistMint }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Middle Asymmetric Typographic Split */}
        <section className="flex-1 min-h-0 flex items-center justify-between">
          <button
            type="button"
            onClick={onClockClick}
            className="text-left focus:outline-none pr-[28px]"
            style={{ textShadow: '0 8px 34px rgba(0,0,0,0.75)' }}
          >
            <div className="text-[11px] font-bold tracking-[0.14em] uppercase mb-[8px]" style={{ color: p.mistMint }}>
              {isEn ? `NOW — ${currentPrayerName}` : `अभी — ${currentPrayerName}`}
            </div>
            <div className="flex items-end gap-[12px] leading-none">
              <span
                className="font-semibold tabular-nums tracking-[-0.04em]"
                style={{ fontSize: '122px', lineHeight: '98px', color: p.textMain }}
              >
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[4px] pb-[6px]">
                <span className="text-[24px] font-bold" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[26px] font-light tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </div>
          </button>

          <div className="w-px h-[150px] shrink-0" style={{ backgroundColor: 'rgba(244, 250, 246, 0.24)' }} />

          <div className="flex-1 pl-[28px] flex flex-col justify-center gap-[8px]" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}>
            <span className="text-[11px] font-bold tracking-[0.14em] uppercase" style={{ color: p.sunGold }}>
              {isEn ? 'NEXT CONGREGATION' : 'अगली जमात'}
            </span>
            <div className="text-[36px] font-bold leading-none" style={{ color: p.textMain }}>
              {nextEventPrayerName}{' '}
              <span className="font-light text-[26px]" style={{ color: p.textMuted }}>
                {evType}
              </span>
            </div>
            <div className="text-[48px] font-bold tabular-nums leading-none mt-[4px]" style={{ color: p.sunGold }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </div>
            <div className="w-full h-[3px] mt-[6px]" style={{ backgroundColor: 'rgba(244, 250, 246, 0.18)' }}>
              <div
                className="h-full"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                }}
              />
            </div>
            <div className="mt-[10px]">
              <MistySehriIftarStrip
                ramadanSehriEnd={ramadanSehriEnd}
                ramadanIftar={ramadanIftar}
                fmt12={fmt12}
                isEn={isEn}
                variant="glass"
              />
            </div>
          </div>
        </section>

        {/* Bottom Sharp 6-Column Swiss Hairline Table (zero rounded corners) */}
        <nav
          aria-label={isEn ? 'Daily prayer table' : 'नमाज़ तालिका'}
          className="grid grid-cols-6 border-t border-b shrink-0"
          style={{
            height: '112px',
            backgroundColor: 'rgba(3, 12, 10, 0.72)',
            borderColor: 'rgba(244, 250, 246, 0.26)',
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
                className="px-[12px] py-[9px] border-r flex flex-col justify-between"
                style={{
                  borderColor: 'rgba(244, 250, 246, 0.14)',
                  borderTop: isNxt
                    ? `3px solid ${p.sunGold}`
                    : isCur
                    ? `3px solid ${p.mistMint}`
                    : '3px solid transparent',
                }}
              >
                <span
                  className="font-bold text-[15px] tracking-wide uppercase"
                  style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                >
                  {isEn ? pItem.en : pItem.name}
                </span>
                <div className="tabular-nums leading-tight whitespace-nowrap">
                  <div className="text-[16.5px] font-bold" style={{ color: p.textMuted }}>
                    {af.time}{' '}
                    <span className="text-[9px] font-medium">{af.period}</span>
                  </div>
                  <div
                    className="text-[23px] font-extrabold"
                    style={{ color: isNxt ? p.sunGold : p.textMain }}
                  >
                    {jf.time} <span className="text-[9.5px] font-medium">{jf.period}</span>
                  </div>
                </div>
              </div>
            );
          })}
          <div className="px-[12px] py-[9px] flex flex-col justify-between" style={{ borderTop: '3px solid transparent' }}>
            <span className="font-bold text-[15px] tracking-wide uppercase" style={{ color: p.autumnAmber }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'}
            </span>
            <div className="tabular-nums leading-tight whitespace-nowrap">
              <div className="text-[16.5px] font-bold" style={{ color: p.textMuted }}>
                {jA.time}{' '}
                <span className="text-[9px] font-medium">{jA.period}</span>
              </div>
              <div className="text-[23px] font-extrabold" style={{ color: p.sunGold }}>
                {jJ.time} <span className="text-[9.5px] font-medium">{jJ.period}</span>
              </div>
            </div>
          </div>
        </nav>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 13 — "Panorama"
 * Extreme widescreen serenity: monumental centered floating clock straight inside
 * the sunlit misty forest, quiet top metadata, ultra-slender bottom prayer strip.
 */
export const MistySunbeamPanoramaLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistySunbeamPanoramaLayout(props) {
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
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="sunbeam_panorama"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '28px',
          paddingRight: '28px',
          paddingTop: '18px',
          paddingBottom: hasTicker ? '46px' : '22px',
        }}
      >
        {/* Ultra-quiet unboxed top strip */}
        <header
          className="flex items-center justify-between text-[13px]"
          style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}
        >
          <div className="flex items-center gap-[9px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[32px] w-auto aspect-[0.827] object-contain"
            />
            <h1 className="font-bold text-[17px]" style={{ color: p.textMain }}>
              {masjidName}
            </h1>
          </div>
          <div className="flex items-center gap-[14px] tabular-nums" style={{ color: p.textMuted }}>
            <span data-testid="tv-header-calendar">
              {gregText} · <span style={{ color: p.sunGold }}>{hijriText}</span>
            </span>
            <span style={{ color: p.textMain }}>
              {sr.time} / {ss.time}
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Centered Monumental Floating Clock in Open Forest Mist */}
        <section className="flex-1 min-h-0 flex flex-col items-center justify-center text-center">
          <div
            className="text-[12.5px] font-semibold tracking-[0.16em] uppercase mb-[8px]"
            style={{ color: p.mistMint, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
          >
            {isEn ? currentPrayerName : `अभी · ${currentPrayerName}`}
          </div>

          <button
            type="button"
            onClick={onClockClick}
            className="focus:outline-none flex items-end justify-center gap-[12px] leading-none"
            style={{ textShadow: '0 10px 46px rgba(0, 0, 0, 0.78)' }}
          >
            <span
              className="font-light tabular-nums tracking-[-0.03em]"
              style={{ fontSize: '136px', lineHeight: '112px', color: p.textMain }}
            >
              {clockTimeStr}
            </span>
            <div className="flex flex-col items-start gap-[6px] pb-[12px]">
              <span className="text-[24px] font-bold" style={{ color: p.sunGold }}>
                {clockPeriodStr}
              </span>
              <span className="text-[28px] font-medium tabular-nums" style={{ color: p.mistMint }}>
                :{clockSecStr}
              </span>
            </div>
          </button>

          <div
            className="mt-[18px] px-[20px] py-[7px] rounded-full border flex items-center gap-[10px]"
            style={{
              backgroundColor: 'rgba(4, 15, 12, 0.54)',
              borderColor: 'rgba(244, 211, 114, 0.44)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            <span className="text-[13px]" style={{ color: p.textMain }}>
              {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
            </span>
            <span className="text-[21px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </span>
          </div>

          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="glass"
            className="mt-[10px]"
          />
        </section>

        {/* Bottom glass prayer dots strip with larger Adhan & Jama'at */}
        <nav
          aria-label={isEn ? 'Daily prayer bar' : 'दैनिक नमाज़ पट्टी'}
          className="border rounded-[18px] h-[80px] px-[20px] flex items-center justify-between shrink-0"
          style={{
            backgroundColor: 'rgba(4, 15, 12, 0.74)',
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
              <div key={pItem.en || idx} className="flex items-center gap-[10px]">
                <span
                  className="w-[8px] h-[8px] rounded-full shrink-0"
                  style={{
                    backgroundColor: isNxt
                      ? p.sunGold
                      : isCur
                      ? p.mistMint
                      : 'rgba(190, 238, 220, 0.25)',
                    boxShadow: isNxt
                      ? '0 0 10px rgba(244, 211, 114, 0.9)'
                      : isCur
                      ? '0 0 10px rgba(124, 232, 198, 0.85)'
                      : 'none',
                  }}
                />
                <div className="flex flex-col leading-tight">
                  <span
                    className="font-bold text-[15.5px]"
                    style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  <div className="flex items-baseline gap-[7px] tabular-nums whitespace-nowrap">
                    <span className="text-[16px] font-semibold" style={{ color: p.textMuted }}>
                      {af.time}
                    </span>
                    <span className="text-[21px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                      {jf.time}
                    </span>
                  </div>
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
 * Concept 14 — "Control Deck"
 * Upper 52% of the glowing sunlit pine forest completely open and serene;
 * lower 48% houses a sleek 3-zone smoked-pine cockpit console deck.
 */
export const MistyControlDeckLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyControlDeckLayout(props) {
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
    const nextPrayerObj =
      isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
    const nAdhan = fmt12(nextPrayerObj.adhan);
    const nJamaat = fmt12(nextPrayerObj.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="control_deck"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '20px',
          paddingRight: '20px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '44px' : '18px',
        }}
      >
        {/* Open Upper Canopy (52%) with only minimal floating title */}
        <header
          className="flex items-start justify-between shrink-0"
          style={{ textShadow: '0 2px 14px rgba(0,0,0,0.85)' }}
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[40px] w-auto aspect-[0.827] object-contain"
            />
            <div>
              <h1 className="font-bold text-[20px] leading-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div data-testid="tv-header-calendar" className="text-[12px]" style={{ color: p.textMuted }}>
                {gregText} · <span className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col items-end gap-[8px]">
            <div
              className="flex items-center gap-[12px] text-[12.5px] tabular-nums"
              style={{ color: p.textMain }}
            >
              <span className="flex items-center gap-[4px]">
                <SunriseIcon className="w-[16px] h-[16px]" />
                {sr.time}
              </span>
              <span className="flex items-center gap-[4px]">
                <SunsetIcon className="w-[16px] h-[16px]" />
                {ss.time}
              </span>
              <span className="flex items-center gap-[4px]">
                <span className="w-[18px] h-[18px] flex items-center justify-center">{weatherIcon}</span>
                {weatherTempText} <span className="text-[11px]" style={{ color: p.mistMint }}>{weatherLabel}</span>
              </span>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
            />
          </div>
        </header>

        {/* Bottom 3-Zone Smoked-Pine Control Deck (238px tall) */}
        <section
          data-weather-surface="side-card"
          data-weather-surface-id="misty-control-deck"
          className="border grid grid-cols-12 overflow-hidden shrink-0"
          style={{
            height: '238px',
            borderRadius: '24px',
            backgroundColor: 'rgba(4, 15, 12, 0.80)',
            backgroundImage: p.surfaceGradient,
            borderColor: p.glassBorder,
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
            boxShadow: '0 22px 54px rgba(0, 0, 0, 0.68), inset 0 1px 0 rgba(220, 248, 235, 0.16)',
          }}
        >
          {/* Zone 1: Live Clock & Progress Bar */}
          <button
            type="button"
            onClick={onClockClick}
            className="col-span-4 px-[22px] py-[18px] border-r flex flex-col justify-between text-left focus:outline-none"
            style={{ borderColor: p.glassBorderSoft }}
          >
            <div className="text-[11.5px] font-semibold" style={{ color: p.mistMint }}>
              {isEn ? `NOW · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <div className="flex items-end gap-[8px] leading-none">
              <span
                className="font-semibold tabular-nums tracking-[-0.03em]"
                style={{ fontSize: '74px', lineHeight: '64px', color: p.textMain }}
              >
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[2px] pb-[4px]">
                <span className="text-[18px] font-bold leading-[17px]" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[20px] font-semibold leading-[19px] tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </div>
            <div className="w-full">
              <div className="text-[11px] tabular-nums mb-[6px]" style={{ color: p.textMuted }}>
                {cs && ce ? `${cs.time} ${cs.period} – ${ce.time} ${ce.period}` : ''}
              </div>
              <div
                className="w-full h-[5px] rounded-full overflow-hidden"
                style={{ backgroundColor: 'rgba(244, 250, 246, 0.16)' }}
              >
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                  }}
                />
              </div>
            </div>
          </button>

          {/* Zone 2: Next Prayer Spotlight + Jumu'ah */}
          <div
            className="col-span-4 px-[22px] py-[18px] border-r flex flex-col justify-between"
            style={{
              borderColor: p.glassBorderSoft,
              backgroundImage: p.nextCardGradient,
            }}
          >
            <div>
              <div className="text-[11px] font-semibold tracking-[0.06em]" style={{ color: p.sunGold }}>
                {isEn ? 'NEXT CONGREGATION' : 'अगली जमात'}
              </div>
              <div className="flex items-baseline justify-between mt-[4px]">
                <span className="text-[28px] font-bold" style={{ color: p.textMain }}>
                  {nextEventPrayerName}
                </span>
                <span className="text-[12px] font-semibold" style={{ color: p.mistMint }}>
                  {evType}
                </span>
              </div>
              <div className="text-[38px] font-bold tabular-nums leading-none mt-[6px]" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </div>
            </div>

            <div className="flex items-center justify-between pt-[10px] border-t text-[16px] tabular-nums whitespace-nowrap" style={{ borderColor: p.glassBorderSoft }}>
              <div>
                <div className="text-[10.5px]" style={{ color: p.textSubtle }}>
                  {isEn ? 'Adhan / Jamaat' : 'अज़ान / जमात'}
                </div>
                <div className="font-extrabold" style={{ color: p.textMain }}>
                  {nAdhan.time} / <span style={{ color: p.sunGold }}>{nJamaat.time}</span>
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10.5px]" style={{ color: p.autumnAmber }}>
                  {isEn ? "Jumu'ah" : 'जुम्मा'}
                </div>
                <div className="font-bold" style={{ color: p.textMain }}>
                  {jA.time} / {jJ.time}
                </div>
              </div>
            </div>
          </div>

          {/* Zone 3: Compact 5-Prayer Matrix */}
          <div className="col-span-4 px-[14px] py-[12px] flex flex-col justify-between gap-[3px]">
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="flex-1 px-[10px] rounded-[9px] flex items-center justify-between"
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
                    className="font-bold text-[15.5px] truncate"
                    style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  <div className="flex items-baseline gap-[11px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[17px] font-semibold" style={{ color: p.textMuted }}>
                      {af.time}
                    </span>
                    <span className="text-[21px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                      {jf.time}
                    </span>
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
