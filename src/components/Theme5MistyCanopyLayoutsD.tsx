import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { MISTY_CANOPY_PALETTE } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Concept 15 — "Timeline Spine"
 * Sleek vertical glowing prayer timeline spine along the left edge;
 * right 66% stays open over the sunlit forest with a calm gallery clock & countdown bar.
 */
export const MistyVerticalTimelineLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyVerticalTimelineLayout(props) {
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

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="vertical_timeline"
        className="w-full h-full flex relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '28px',
          paddingTop: '18px',
          paddingBottom: hasTicker ? '46px' : '18px',
          gap: '32px',
        }}
      >
        {/* Left Vertical Timeline Spine */}
        <aside
          className="w-[348px] shrink-0 border px-[18px] py-[16px] flex flex-col justify-between"
          style={{
            borderRadius: '20px',
            backgroundColor: 'rgba(4, 15, 12, 0.78)',
            borderColor: p.glassBorder,
            backdropFilter: p.backdropFilter,
            WebkitBackdropFilter: p.backdropFilter,
            boxShadow: p.cardShadow,
          }}
        >
          <div className="flex items-center justify-between text-[10.5px] font-semibold pb-[8px] border-b" style={{ borderColor: p.glassBorderSoft }}>
            <span style={{ color: p.mistMint }}>{isEn ? 'Daily Timeline' : 'दैनिक समय-रेखा'}</span>
            <span className="tabular-nums" style={{ color: p.textSubtle }}>
              {isEn ? 'Adhan / Jamaat' : 'अज़ान / जमात'}
            </span>
          </div>

          <div className="relative flex-1 flex flex-col justify-between py-[12px]">
            {/* Continuous vertical spine line */}
            <div
              aria-hidden="true"
              className="absolute top-[22px] bottom-[22px] left-[9px] w-[2px]"
              style={{
                background: 'linear-gradient(180deg, rgba(124,232,198,0.28) 0%, rgba(244,211,114,0.52) 55%, rgba(124,232,198,0.22) 100%)',
              }}
            />

            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div key={pItem.en || idx} className="relative flex items-center gap-[14px]">
                  <span
                    aria-hidden="true"
                    className="relative z-10 w-[20px] h-[20px] rounded-full shrink-0 flex items-center justify-center border"
                    style={{
                      backgroundColor: isNxt
                        ? p.sunGold
                        : isCur
                        ? p.pineMid
                        : 'rgba(5, 20, 16, 0.92)',
                      borderColor: isNxt
                        ? p.sunGold
                        : isCur
                        ? p.mistMint
                        : 'rgba(190, 238, 220, 0.30)',
                      boxShadow: isNxt
                        ? '0 0 14px rgba(244, 211, 114, 0.75)'
                        : isCur
                        ? '0 0 12px rgba(124, 232, 198, 0.55)'
                        : 'none',
                    }}
                  >
                    {(isNxt || isCur) && (
                      <span
                        className="w-[6px] h-[6px] rounded-full"
                        style={{ backgroundColor: isNxt ? p.badgeDarkText : p.mistMint }}
                      />
                    )}
                  </span>

                  <div className="flex-1 min-w-0 flex items-baseline justify-between gap-[8px]">
                    <div className="flex items-baseline gap-[6px] min-w-0">
                      <span
                        className="font-bold text-[19px] truncate"
                        style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                      >
                        {isEn ? pItem.en : pItem.name}
                      </span>
                      {isNxt && (
                        <span className="text-[9.5px] font-semibold shrink-0" style={{ color: p.sunGold }}>
                          {isEn ? 'Next' : 'अगली'}
                        </span>
                      )}
                    </div>
                    <div className="flex items-baseline gap-[10px] tabular-nums shrink-0 whitespace-nowrap">
                      <span className="text-[18px] font-bold" style={{ color: p.textMuted }}>
                        {af.time}
                      </span>
                      <span
                        className="text-[22.5px] font-extrabold"
                        style={{ color: isNxt ? p.sunGold : p.textMain }}
                      >
                        {jf.time}
                        <span className="text-[9.5px] font-medium ml-[1.5px]" style={{ color: p.textMuted }}>
                          {jf.period}
                        </span>
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          <div
            className="flex items-center justify-between pt-[10px] border-t text-[13px] tabular-nums"
            style={{ borderColor: p.glassBorderSoft }}
          >
            <span className="font-semibold" style={{ color: p.autumnAmber }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'}
            </span>
            <span className="font-bold" style={{ color: p.textMain }}>
              {jA.time} / <span style={{ color: p.sunGold }}>{jJ.time} {jJ.period}</span>
            </span>
          </div>
        </aside>

        {/* Right Open Gallery Column */}
        <section className="flex-1 min-w-0 flex flex-col justify-between py-[6px]">
          <header className="flex flex-col items-end text-right" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
            <div className="flex items-center gap-[10px]">
              <h1 className="font-bold text-[22px] tracking-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                className="h-[38px] w-auto aspect-[0.827] object-contain shrink-0"
              />
            </div>
            <div data-testid="tv-header-calendar" className="text-[12.5px] mt-[2px]" style={{ color: p.textMuted }}>
              {gregText} · <span className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</span>
            </div>
            <div className="flex items-center gap-[14px] mt-[8px] text-[12.5px] tabular-nums" style={{ color: p.textMain }}>
              <span className="flex items-center gap-[4px]">
                <SunriseIcon className="w-[15px] h-[15px]" />
                {sr.time} {sr.period}
              </span>
              <span className="flex items-center gap-[4px]">
                <SunsetIcon className="w-[15px] h-[15px]" />
                {ss.time} {ss.period}
              </span>
              <span className="flex items-center gap-[4px]">
                <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
                {weatherTempText}
              </span>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
              className="mt-[8px]"
            />
          </header>

          <div className="flex flex-col items-start">
            <div
              className="text-[13px] font-semibold mb-[6px]"
              style={{ color: p.mistMint, textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
            >
              {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              {cs && ce ? (
                <span className="ml-[10px] font-normal tabular-nums" style={{ color: p.textMuted }}>
                  {cs.time} {cs.period} – {ce.time} {ce.period}
                </span>
              ) : null}
            </div>

            <button
              type="button"
              onClick={onClockClick}
              className="text-left focus:outline-none flex items-end gap-[12px] leading-none"
              style={{ textShadow: '0 10px 40px rgba(0,0,0,0.78)' }}
            >
              <span
                className="font-light tabular-nums tracking-[-0.03em]"
                style={{ fontSize: '118px', lineHeight: '96px', color: p.textMain }}
              >
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[4px] pb-[8px]">
                <span className="text-[24px] font-bold leading-none" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[28px] font-semibold leading-none tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </button>

            <div className="w-full max-w-[460px] mt-[24px]">
              <div className="flex items-baseline justify-between mb-[8px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}>
                <span className="text-[15px] font-semibold" style={{ color: p.textMain }}>
                  {nextEventPrayerName} {evType}{' '}
                  <span className="font-normal" style={{ color: p.textMuted }}>
                    {isEn ? 'in' : 'में'}
                  </span>
                </span>
                <span className="text-[32px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                  {formatSecondsToHMS(nextEventSeconds)}
                </span>
              </div>
              <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(244,250,246,0.18)' }}>
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunChartreuse}, ${p.sunGold})`,
                    boxShadow: '0 0 12px rgba(124,232,198,0.6)',
                  }}
                />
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
 * Concept 16 — "Horizon Arc"
 * Sweeping luminous SVG orbital horizon arc arching across the forest,
 * plotting all 5 daily prayers along the curve above a clean centered clock.
 */
export const MistyCrescentOrbitLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyCrescentOrbitLayout(props) {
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
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    // Arc geometry in a 900 x 260 coordinate box (smooth dome rising upward)
    const nodePositions = [
      { x: 96, y: 204 },
      { x: 266, y: 112 },
      { x: 450, y: 74 },
      { x: 634, y: 112 },
      { x: 804, y: 204 },
    ];

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="crescent_orbit"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '28px',
          paddingRight: '28px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '18px',
        }}
      >
        {/* Unboxed top bar */}
        <header
          className="flex items-center justify-between shrink-0"
          style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[34px] w-auto aspect-[0.827] object-contain"
            />
            <div>
              <h1 className="font-bold text-[18px] leading-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: p.textMuted }}>
                {gregText} · <span className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[14px] text-[12px] tabular-nums" style={{ color: p.textMain }}>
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
            <span style={{ color: p.textSubtle }}>·</span>
            <span style={{ color: p.autumnAmber }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}
            </span>
          </div>
        </header>

        {/* Orbital Arc Stage */}
        <section className="relative flex-1 min-h-0 flex flex-col items-center justify-end pb-[6px]">
          {/* SVG Sweeping Luminous Arc + Plotted Prayer Nodes */}
          <div className="relative w-full h-[250px]">
            <svg viewBox="0 0 900 260" className="absolute inset-0 w-full h-full pointer-events-none">
              <defs>
                <linearGradient id="mistyOrbitStroke" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#7CE8C6" stopOpacity="0.22" />
                  <stop offset="50%" stopColor="#F4D372" stopOpacity="0.88" />
                  <stop offset="100%" stopColor="#7CE8C6" stopOpacity="0.22" />
                </linearGradient>
              </defs>
              <path
                d="M 42 246 Q 450 -78 858 246"
                fill="none"
                stroke="url(#mistyOrbitStroke)"
                strokeWidth="2.5"
              />
              <path
                d="M 78 246 Q 450 -46 822 246"
                fill="none"
                stroke="rgba(190, 238, 220, 0.14)"
                strokeWidth="1"
                strokeDasharray="4 7"
              />
            </svg>

            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pos = nodePositions[idx];
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
                  style={{
                    left: `${(pos.x / 900) * 100}%`,
                    top: `${(pos.y / 260) * 100}%`,
                  }}
                >
                  <div
                    className="border px-[12px] py-[7px] text-center mb-[8px]"
                    style={{
                      borderRadius: '14px',
                      minWidth: '148px',
                      backgroundColor: isNxt
                        ? p.glassSurfaceNext
                        : isCur
                        ? p.glassSurfaceCurrent
                        : 'rgba(4, 15, 12, 0.78)',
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
                    <div
                      className="text-[14.5px] font-bold leading-tight"
                      style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </div>
                    <div className="text-[22px] font-extrabold tabular-nums leading-tight mt-[1px] whitespace-nowrap" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                      {jf.time} <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>{jf.period}</span>
                    </div>
                    <div className="text-[15.5px] font-bold tabular-nums leading-tight whitespace-nowrap" style={{ color: p.textMuted }}>
                      {isEn ? 'A ' : 'अ '}
                      {af.time}
                    </div>
                  </div>
                  <span
                    aria-hidden="true"
                    className="w-[10px] h-[10px] rounded-full"
                    style={{
                      backgroundColor: isNxt ? p.sunGold : isCur ? p.mistMint : 'rgba(244,250,246,0.45)',
                      boxShadow: isNxt
                        ? '0 0 14px rgba(244, 211, 114, 0.95)'
                        : isCur
                        ? '0 0 12px rgba(124, 232, 198, 0.85)'
                        : 'none',
                    }}
                  />
                </div>
              );
            })}
          </div>

          {/* Centered Hero Clock Anchored Beneath the Arch Apex */}
          <div className="relative z-10 flex flex-col items-center -mt-[64px]">
            <span
              className="text-[11.5px] font-semibold tracking-[0.12em] mb-[4px]"
              style={{ color: p.mistMint, textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}
            >
              {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <button
              type="button"
              onClick={onClockClick}
              className="focus:outline-none flex items-end gap-[10px] leading-none"
              style={{ textShadow: '0 8px 34px rgba(0,0,0,0.85)' }}
            >
              <span
                className="font-semibold tabular-nums tracking-[-0.03em]"
                style={{ fontSize: '96px', lineHeight: '80px', color: p.textMain }}
              >
                {clockTimeStr}
              </span>
              <div className="flex flex-col items-start gap-[3px] pb-[4px]">
                <span className="text-[20px] font-bold leading-none" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[24px] font-semibold leading-none tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </button>
            <div
              className="mt-[8px] flex items-center gap-[10px] text-[14px]"
              style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
            >
              <span style={{ color: p.textMuted }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </span>
              <span className="text-[24px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
              className="mt-[8px]"
            />
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 17 — "Floating Island"
 * Top centered Dynamic-Island clock capsule, vast unobstructed forest across the middle,
 * and a single sculpted floating island bar at the bottom housing countdown + all 5 prayers.
 */
export const MistyFloatingIslandLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyFloatingIslandLayout(props) {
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
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="floating_island"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '20px',
        }}
      >
        {/* Top Row: Quiet Left Masjid, Centered Dynamic-Island Clock Capsule, Quiet Right Sun/Weather */}
        <header className="grid grid-cols-12 items-start gap-[12px] shrink-0">
          <div className="col-span-4 flex items-center gap-[9px] pt-[6px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0"
            />
            <div className="min-w-0">
              <h1 className="font-bold text-[15.5px] leading-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div data-testid="tv-header-calendar" className="text-[11px]" style={{ color: p.textMuted }}>
                {gregText}
              </div>
            </div>
          </div>

          {/* Centered Floating Capsule Clock */}
          <div className="col-span-4 flex justify-center">
            <button
              type="button"
              onClick={onClockClick}
              className="border px-[26px] py-[10px] rounded-full flex items-center gap-[10px] focus:outline-none"
              style={{
                backgroundColor: 'rgba(4, 15, 12, 0.80)',
                borderColor: 'rgba(190, 238, 220, 0.24)',
                backdropFilter: p.dockBackdropFilter,
                WebkitBackdropFilter: p.dockBackdropFilter,
                boxShadow: '0 18px 44px rgba(0,0,0,0.62), inset 0 1px 0 rgba(255,255,255,0.12)',
              }}
            >
              <span className="text-[44px] font-semibold tabular-nums leading-none tracking-[-0.03em]" style={{ color: p.textMain }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col items-start leading-tight">
                <span className="text-[12px] font-bold" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[14px] font-semibold tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </button>
          </div>

          <div
            className="col-span-4 flex flex-col items-end pt-[6px] text-right text-[11.5px] tabular-nums"
            style={{ color: p.textMuted, textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}
          >
            <span className="font-semibold" style={{ color: p.sunGold }}>
              {hijriText}
            </span>
            <div className="flex items-center gap-[10px] mt-[3px]" style={{ color: p.textMain }}>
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
          </div>
        </header>

        {/* Middle unobstructed sunlit canopy with Sehri/Iftar & status line */}
        <div className="flex-1 min-h-0 flex flex-col items-center justify-end gap-[7px] pb-[10px]">
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="glass"
          />
          <div
            className="text-[12px] font-semibold tracking-[0.06em]"
            style={{ color: p.mistMint, textShadow: '0 2px 12px rgba(0,0,0,0.92)' }}
          >
            {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            <span className="mx-[8px]" style={{ color: p.textSubtle }}>
              ·
            </span>
            <span style={{ color: p.textMain }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time} {jJ.period}
            </span>
          </div>
        </div>

        {/* Sculpted Unified Bottom Island Bar */}
        <nav
          aria-label={isEn ? 'Prayer island' : 'नमाज़ आइलैंड'}
          className="border rounded-[26px] px-[20px] py-[10px] flex items-center justify-between gap-[14px] shrink-0"
          style={{
            height: '104px',
            backgroundColor: 'rgba(4, 15, 12, 0.82)',
            backgroundImage: p.surfaceGradient,
            borderColor: p.glassBorder,
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
            boxShadow: '0 22px 54px rgba(0,0,0,0.68), inset 0 1px 0 rgba(220,248,235,0.16)',
          }}
        >
          {/* Countdown anchor inside the island */}
          <div className="pr-[18px] border-r shrink-0" style={{ borderColor: p.glassBorderSoft }}>
            <div className="text-[10.5px] font-semibold whitespace-nowrap" style={{ color: p.mistMint }}>
              {nextEventPrayerName} {evType}
            </div>
            <div className="text-[28px] font-bold tabular-nums leading-none mt-[3px]" style={{ color: p.sunGold }}>
              {formatSecondsToHMS(nextEventSeconds)}
            </div>
          </div>

          {/* Five balanced prayer columns */}
          <div className="flex-1 grid grid-cols-5 gap-[8px]">
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="px-[10px] py-[6px] rounded-[14px] flex flex-col items-center justify-center text-center"
                  style={{
                    backgroundColor: isNxt
                      ? 'rgba(244, 211, 114, 0.14)'
                      : isCur
                      ? 'rgba(124, 232, 198, 0.08)'
                      : 'transparent',
                    border: isNxt
                      ? `1px solid ${p.nextCardBorder}`
                      : isCur
                      ? `1px solid ${p.currentCardBorder}`
                      : '1px solid transparent',
                  }}
                >
                  <span
                    className="text-[14.5px] font-bold leading-tight"
                    style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  <span
                    className="text-[23px] font-extrabold tabular-nums leading-tight mt-[2px] whitespace-nowrap"
                    style={{ color: isNxt ? p.sunGold : p.textMain }}
                  >
                    {jf.time}
                  </span>
                  <span className="text-[15.5px] font-bold tabular-nums leading-tight whitespace-nowrap" style={{ color: p.textMuted }}>
                    {af.time}{' '}
                    <span className="text-[9px] font-medium">{af.period}</span>
                  </span>
                </div>
              );
            })}
          </div>
        </nav>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 18 — "Editorial Spread"
 * Dramatic two-page print spread: deep tinted left margin column holding oversized
 * stacked clock & date ledger; airy right column floating numbered prayer index rows.
 */
export const MistyMagazineSpreadLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyMagazineSpreadLayout(props) {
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
    const [hr, min] = clockTimeStr.split(':');
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="magazine_spread"
        className="w-full h-full grid grid-cols-12 relative z-10"
        style={{ paddingBottom: hasTicker ? '34px' : '0px' }}
      >
        {/* Left Folio Page — Deep Smoked Pine Editorial Margin */}
        <section
          className="col-span-5 h-full px-[28px] py-[22px] border-r flex flex-col justify-between"
          style={{
            backgroundColor: 'rgba(3, 13, 10, 0.80)',
            borderColor: 'rgba(244, 211, 114, 0.24)',
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
          }}
        >
          <div className="flex items-start gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0"
            />
            <div>
              <h1 className="font-bold text-[16.5px] leading-snug" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div data-testid="tv-header-calendar" className="text-[11px] mt-[2px]" style={{ color: p.textMuted }}>
                {gregText}
              </div>
              <div className="text-[11.5px] font-semibold" style={{ color: p.sunGold }}>
                {hijriText}
              </div>
            </div>
          </div>

          <button type="button" onClick={onClockClick} className="text-left focus:outline-none my-auto">
            <div className="text-[11px] font-semibold tracking-[0.1em] mb-[6px]" style={{ color: p.mistMint }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <div className="font-light tabular-nums leading-[0.88]" style={{ fontSize: '112px', color: p.textMain }}>
              <div className="tracking-[-0.04em]">{hr}</div>
              <div className="flex items-end gap-[14px]" style={{ color: p.mistMint }}>
                <span className="tracking-[-0.04em]">{min}</span>
                <div className="flex flex-col gap-[3px] text-[20px] leading-[1.1] pb-[10px] tracking-normal">
                  <span className="font-bold" style={{ color: p.sunGold }}>
                    {clockPeriodStr}
                  </span>
                  <span className="font-semibold tabular-nums whitespace-nowrap" style={{ color: p.textMain }}>
                    :{clockSecStr}
                  </span>
                </div>
              </div>
            </div>
          </button>

          <div
            className="pt-[12px] border-t flex items-center justify-between text-[12px] tabular-nums"
            style={{ borderColor: p.glassBorderSoft }}
          >
            <div className="flex items-center gap-[12px]" style={{ color: p.textMain }}>
              <span className="flex items-center gap-[4px]">
                <SunriseIcon className="w-[15px] h-[15px]" />
                {sr.time}
              </span>
              <span className="flex items-center gap-[4px]">
                <SunsetIcon className="w-[15px] h-[15px]" />
                {ss.time}
              </span>
            </div>
            <span className="flex items-center gap-[4px] font-semibold" style={{ color: p.mistMint }}>
              <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </section>

        {/* Right Folio Page — Floating Numbered Prayer Index Over Open Forest */}
        <section
          className="col-span-7 h-full px-[34px] py-[26px] flex flex-col justify-between"
          style={{
            background: 'linear-gradient(90deg, rgba(3, 13, 10, 0.56) 0%, rgba(3, 13, 10, 0.28) 100%)',
            textShadow: '0 2px 14px rgba(0,0,0,0.88)',
          }}
        >
          <div className="flex items-center justify-between gap-[12px] border-b pb-[10px]" style={{ borderColor: 'rgba(244,250,246,0.22)' }}>
            <div>
              <div className="text-[11px] font-semibold tracking-[0.08em]" style={{ color: p.sunGold }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </div>
              <div className="text-[34px] font-bold tabular-nums leading-tight" style={{ color: p.sunGold }}>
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

          <div className="flex-1 flex flex-col justify-center gap-[4px] my-[8px]">
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(pItem.adhan);
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="flex items-center justify-between py-[11px] px-[12px] border-b"
                  style={{
                    borderColor: isNxt ? p.sunGold : 'rgba(244,250,246,0.16)',
                    backgroundColor: isNxt
                      ? 'rgba(244, 211, 114, 0.12)'
                      : isCur
                      ? 'rgba(124, 232, 198, 0.08)'
                      : 'transparent',
                  }}
                >
                  <div className="flex items-baseline gap-[16px]">
                    <span className="text-[12px] font-mono tabular-nums" style={{ color: isNxt ? p.sunGold : p.textSubtle }}>
                      0{idx + 1}.
                    </span>
                    <span
                      className="font-bold text-[24px] leading-none"
                      style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    {isNxt && (
                      <span className="text-[11px] font-semibold" style={{ color: p.sunGold }}>
                        {isEn ? 'Next' : 'अगली'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-[22px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[20px] font-bold" style={{ color: p.textMuted }}>
                      {af.time}{' '}
                      <span className="text-[10px] font-medium">{af.period}</span>
                    </span>
                    <span className="text-[28px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                      {jf.time}{' '}
                      <span className="text-[10.5px] font-medium" style={{ color: p.textMuted }}>
                        {jf.period}
                      </span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex items-center justify-between text-[13.5px] tabular-nums">
            <span className="font-semibold" style={{ color: p.autumnAmber }}>
              {isEn ? "06. Jumu'ah Prayer" : '06. जुम्मा नमाज़'}
            </span>
            <span className="font-bold" style={{ color: p.textMain }}>
              {jA.time} {jA.period} — <span style={{ color: p.sunGold }}>{jJ.time} {jJ.period}</span>
            </span>
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 19 — "Analog Dial"
 * Authentic precision minimalist SVG analog watch face synchronized to live time,
 * paired with a clean Next Prayer spotlight card and a compact 5-prayer bottom dock.
 */
export const MistyAnalogSanctuaryLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAnalogSanctuaryLayout(props) {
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

    const nextPrayerObj =
      isJumahActiveFriday && nxtIndex === 1 ? jumahPrayer : prayers[nxtIndex] ?? prayers[0];
    const nA = fmt12(nextPrayerObj.adhan);
    const nJ = fmt12(nextPrayerObj.jamaat);

    // Compute exact SVG hand rotations from the live formatted clock strings
    const [hrRaw, minRaw] = clockTimeStr.split(':');
    const hr12 = (parseInt(hrRaw || '12', 10) % 12) || 0;
    const minVal = parseInt(minRaw || '0', 10) || 0;
    const secVal = parseInt(clockSecStr || '0', 10) || 0;
    const secDeg = secVal * 6;
    const minDeg = minVal * 6 + secVal * 0.1;
    const hrDeg = hr12 * 30 + minVal * 0.5;

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="analog_sanctuary"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '18px',
        }}
      >
        <header
          className="flex items-center justify-between shrink-0"
          style={{ textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[36px] w-auto aspect-[0.827] object-contain"
            />
            <div>
              <h1 className="font-bold text-[19px] leading-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div data-testid="tv-header-calendar" className="text-[11.5px]" style={{ color: p.textMuted }}>
                {gregText} · <span className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</span>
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

          <div className="flex items-center gap-[14px] text-[12px] tabular-nums" style={{ color: p.textMain }}>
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
        </header>

        {/* Center Row: Precision Analog Dial + Spotlight Card */}
        <section className="flex-1 min-h-0 flex items-center justify-center gap-[44px] py-[8px]">
          <button
            type="button"
            onClick={onClockClick}
            className="flex flex-col items-center focus:outline-none"
            title={isEn ? 'Analog clock' : 'एनालॉग घड़ी'}
          >
            <svg viewBox="0 0 240 240" className="w-[232px] h-[232px] drop-shadow-[0_18px_40px_rgba(0,0,0,0.68)]">
              <defs>
                <radialGradient id="mistyWatchBg" cx="50%" cy="40%" r="60%">
                  <stop offset="0%" stopColor="rgba(14, 42, 34, 0.84)" />
                  <stop offset="100%" stopColor="rgba(3, 12, 10, 0.90)" />
                </radialGradient>
              </defs>
              <circle cx="120" cy="120" r="110" fill="url(#mistyWatchBg)" stroke="rgba(190, 238, 220, 0.28)" strokeWidth="2" />
              <circle cx="120" cy="120" r="102" fill="none" stroke="rgba(244, 211, 114, 0.20)" strokeWidth="1" />

              {/* 60 subtle minute / hour tick marks */}
              {Array.from({ length: 60 }).map((_, i) => {
                const isMajor = i % 5 === 0;
                return (
                  <line
                    key={i}
                    x1="120"
                    y1={isMajor ? '22' : '24'}
                    x2="120"
                    y2={isMajor ? '34' : '29'}
                    stroke={isMajor ? (i % 15 === 0 ? '#F4D372' : '#E8F4EE') : 'rgba(190, 238, 220, 0.30)'}
                    strokeWidth={isMajor ? (i % 15 === 0 ? '2.6' : '1.8') : '1'}
                    strokeLinecap="round"
                    transform={`rotate(${i * 6} 120 120)`}
                  />
                );
              })}

              <text x="120" y="64" textAnchor="middle" fill="#7CE8C6" fontSize="10" fontWeight="600" letterSpacing="1.2">
                {clockPeriodStr}
              </text>
              <text x="120" y="176" textAnchor="middle" fill="rgba(244,250,246,0.72)" fontSize="12" fontWeight="600">
                {clockTimeStr}:{clockSecStr}
              </text>

              {/* Hour Hand */}
              <line
                x1="120"
                y1="126"
                x2="120"
                y2="68"
                stroke="#F4FAF6"
                strokeWidth="5"
                strokeLinecap="round"
                transform={`rotate(${hrDeg} 120 120)`}
              />
              {/* Minute Hand */}
              <line
                x1="120"
                y1="128"
                x2="120"
                y2="46"
                stroke="#F4D372"
                strokeWidth="3.2"
                strokeLinecap="round"
                transform={`rotate(${minDeg} 120 120)`}
              />
              {/* Second Hand */}
              <line
                x1="120"
                y1="138"
                x2="120"
                y2="34"
                stroke="#7CE8C6"
                strokeWidth="1.6"
                strokeLinecap="round"
                transform={`rotate(${secDeg} 120 120)`}
              />
              <circle cx="120" cy="120" r="5" fill="#F4D372" stroke="#04110E" strokeWidth="1.5" />
            </svg>
          </button>

          {/* Right Spotlight Glass Panel */}
          <aside
            className="w-[410px] border px-[26px] py-[22px] flex flex-col justify-between"
            style={{
              height: '226px',
              borderRadius: '22px',
              backgroundColor: p.glassSurfaceStrong,
              backgroundImage: p.nextCardGradient,
              borderColor: p.nextCardBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: p.nextCardShadow,
            }}
          >
            <div className="flex items-center justify-between text-[11.5px] font-semibold">
              <span style={{ color: p.mistMint }}>
                {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <span style={{ color: p.sunGold }}>
                {nextEventPrayerName} {evType}
              </span>
            </div>

            <div className="flex items-baseline justify-between gap-[12px]">
              <span className="text-[44px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
              <div className="text-right tabular-nums whitespace-nowrap">
                <div className="text-[11px]" style={{ color: p.textSubtle }}>
                  {isEn ? 'Adhan / Jamaat' : 'अज़ान / जमात'}
                </div>
                <div className="text-[21px] font-extrabold" style={{ color: p.textMain }}>
                  {nA.time} / <span style={{ color: p.sunGold }}>{nJ.time}</span>
                </div>
              </div>
            </div>

            <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(244,250,246,0.16)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                }}
              />
            </div>

            <div className="flex items-center justify-between text-[12px] pt-[8px] border-t tabular-nums" style={{ borderColor: p.glassBorderSoft }}>
              <span style={{ color: p.autumnAmber }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
              <span className="font-bold" style={{ color: p.textMain }}>
                {jA.time} {jA.period} · <span style={{ color: p.sunGold }}>{jJ.time} {jJ.period}</span>
              </span>
            </div>
          </aside>
        </section>

        {/* Bottom 5-Prayer Strip */}
        <nav
          aria-label={isEn ? 'Prayer schedule' : 'नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[10px] shrink-0"
          style={{ height: '92px' }}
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
                className="border px-[13px] py-[9px] flex flex-col justify-between"
                style={{
                  borderRadius: '14px',
                  backgroundColor: isNxt ? p.glassSurfaceNext : isCur ? p.glassSurfaceCurrent : p.glassSurfaceStrong,
                  borderColor: isNxt ? p.nextCardBorder : isCur ? p.currentCardBorder : p.glassBorder,
                  backdropFilter: p.dockBackdropFilter,
                  WebkitBackdropFilter: p.dockBackdropFilter,
                }}
              >
                <span
                  className="font-bold text-[15.5px] truncate"
                  style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                >
                  {isEn ? pItem.en : pItem.name}
                </span>
                <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap gap-[6px]">
                  <span className="text-[17px] font-bold" style={{ color: p.textMuted }}>
                    {af.time}
                  </span>
                  <span className="text-[23px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                    {jf.time} <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>{jf.period}</span>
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
