import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { MISTY_CANOPY_PALETTE } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

/**
 * Concept 20 — "Sunbeam Split"
 * Diagonal frosted curtain angled along the wallpaper's natural light rays,
 * leaving the left forest side completely open with a monumental clock & countdown.
 */
export const MistySunbeamSplitLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistySunbeamSplitLayout(props) {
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
        data-misty-layout="sunbeam_split"
        className="w-full h-full relative z-10 overflow-hidden"
      >
        {/* Angled Smoked-Pine Curtain on Right (SVG polygon avoids clipPath+backdropFilter rectangular box artifact) */}
        <svg
          viewBox="0 0 960 540"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full pointer-events-none"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="mistySplitCurtain" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="rgba(4, 16, 13, 0.84)" />
              <stop offset="100%" stopColor="rgba(3, 12, 9, 0.93)" />
            </linearGradient>
          </defs>
          <polygon points="574,0 960,0 960,540 452,540" fill="url(#mistySplitCurtain)" />
          <line x1="574" y1="0" x2="452" y2="540" stroke="rgba(244, 211, 114, 0.48)" strokeWidth="1.75" />
        </svg>

        <div
          className="relative z-10 w-full h-full flex justify-between"
          style={{
            paddingLeft: '28px',
            paddingRight: '26px',
            paddingTop: '18px',
            paddingBottom: hasTicker ? '46px' : '22px',
          }}
        >
          {/* Left Open Sunbeam Hero Stage */}
          <section className="w-[445px] shrink-0 flex flex-col justify-between" style={{ textShadow: '0 2px 14px rgba(0,0,0,0.88)' }}>
            <div>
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
              <div className="flex items-center gap-[14px] mt-[10px] text-[12px] tabular-nums" style={{ color: p.textMain }}>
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
              <MistySehriIftarStrip
                ramadanSehriEnd={ramadanSehriEnd}
                ramadanIftar={ramadanIftar}
                fmt12={fmt12}
                isEn={isEn}
                variant="glass"
                className="mt-[10px]"
              />
            </div>

            <div>
              <div className="text-[12.5px] font-semibold mb-[6px]" style={{ color: p.mistMint }}>
                {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </div>
              <button
                type="button"
                onClick={onClockClick}
                className="text-left focus:outline-none flex items-end gap-[10px] leading-none"
                style={{ textShadow: '0 8px 36px rgba(0,0,0,0.82)' }}
              >
                <span className="font-semibold tabular-nums tracking-[-0.03em]" style={{ fontSize: '104px', lineHeight: '86px', color: p.textMain }}>
                  {clockTimeStr}
                </span>
                <div className="flex flex-col gap-[3px] pb-[6px]">
                  <span className="text-[22px] font-bold leading-none" style={{ color: p.sunGold }}>
                    {clockPeriodStr}
                  </span>
                  <span className="text-[26px] font-semibold leading-none tabular-nums" style={{ color: p.mistMint }}>
                    :{clockSecStr}
                  </span>
                </div>
              </button>

              <div className="mt-[22px] max-w-[390px]">
                <div className="flex items-baseline justify-between mb-[7px]">
                  <span className="text-[14px] font-semibold" style={{ color: p.textMain }}>
                    {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
                  </span>
                  <span className="text-[30px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                    {formatSecondsToHMS(nextEventSeconds)}
                  </span>
                </div>
                <div className="w-full h-[5px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(244,250,246,0.18)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                    }}
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Right Angled Curtain Prayer Stack */}
          <aside className="w-[366px] shrink-0 flex flex-col justify-between pl-[22px] py-[8px]">
            <div className="text-right text-[11px] font-semibold tracking-[0.06em]" style={{ color: p.mistMint }}>
              {isEn ? 'DAILY SCHEDULE' : 'दैनिक समय-सारणी'}
            </div>

            <div className="flex flex-col gap-[10px] my-auto">
              {prayers.slice(0, 5).map((rawPrayer, idx) => {
                const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                const af = fmt12(pItem.adhan);
                const jf = fmt12(pItem.jamaat);
                return (
                  <div
                    key={pItem.en || idx}
                    className="flex items-center justify-between px-[14px] py-[10px] border"
                    style={{
                      borderRadius: '14px',
                      backgroundColor: isNxt
                        ? 'rgba(244, 211, 114, 0.14)'
                        : isCur
                        ? 'rgba(124, 232, 198, 0.09)'
                        : 'rgba(255, 255, 255, 0.025)',
                      borderColor: isNxt
                        ? p.nextCardBorder
                        : isCur
                        ? p.currentCardBorder
                        : p.glassBorderSoft,
                    }}
                  >
                    <span
                      className="font-bold text-[19px]"
                      style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                      <span className="text-[17.5px] font-bold" style={{ color: p.textMuted }}>
                        {af.time}
                      </span>
                      <span className="text-[24px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                        {jf.time} <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>{jf.period}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between pt-[10px] border-t text-[13px] tabular-nums" style={{ borderColor: p.glassBorderSoft }}>
              <span className="font-semibold" style={{ color: p.autumnAmber }}>
                {isEn ? "Jumu'ah" : 'जुम्मा'}
              </span>
              <span className="font-bold" style={{ color: p.textMain }}>
                {jA.time} / <span style={{ color: p.sunGold }}>{jJ.time} {jJ.period}</span>
              </span>
            </div>
          </aside>
        </div>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 21 — "Corner Minimal"
 * Maximum photography mode (~75% pure wallpaper): whisper-small top-left title,
 * bottom-left floating clock + countdown, compact bottom-right 5-prayer grid.
 */
export const MistyMinimalCornerLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyMinimalCornerLayout(props) {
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
        data-misty-layout="minimal_corner"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '20px',
        }}
      >
        {/* Tiny quiet top-left anchor leaving upper-right forest wide open */}
        <header
          className="flex items-center gap-[10px] w-fit"
          style={{ textShadow: '0 2px 14px rgba(0,0,0,0.92)' }}
        >
          <img
            src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
            
            alt="Masjid logo"
            className="h-[30px] w-auto aspect-[0.827] object-contain"
          />
          <div>
            <h1 className="font-bold text-[15.5px] leading-tight" style={{ color: p.textMain }}>
              {masjidName}
            </h1>
            <div data-testid="tv-header-calendar" className="flex items-center gap-[8px] text-[11px] tabular-nums" style={{ color: p.textMuted }}>
              <span>{gregText}</span>
              <span>·</span>
              <span style={{ color: p.sunGold }}>{hijriText}</span>
              <span>·</span>
              <span>{sr.time}/{ss.time}</span>
              <span className="flex items-center gap-[3px]" style={{ color: p.textMain }}>
                <span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>
                {weatherTempText}
              </span>
            </div>
          </div>
        </header>

        {/* Opposite Bottom Corners Only */}
        <section className="flex items-end justify-between gap-[24px]">
          {/* Bottom-left Clock & Countdown */}
          <div style={{ textShadow: '0 8px 34px rgba(0,0,0,0.88)' }}>
            <div className="text-[11.5px] font-semibold mb-[4px]" style={{ color: p.mistMint }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <button type="button" onClick={onClockClick} className="focus:outline-none flex items-end gap-[9px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.03em]" style={{ fontSize: '92px', lineHeight: '76px', color: p.textMain }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col items-start gap-[2px] pb-[4px]">
                <span className="text-[19px] font-bold leading-none" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[22px] font-semibold leading-none tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </button>
            <div className="flex items-baseline gap-[10px] mt-[8px]">
              <span className="text-[13.5px]" style={{ color: p.textMuted }}>
                {nextEventPrayerName} {evType}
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
              className="mt-[10px]"
            />
          </div>

          {/* Bottom-right Compact Prayer Cluster */}
          <div
            className="w-[372px] border px-[16px] py-[12px] shrink-0"
            style={{
              borderRadius: '18px',
              backgroundColor: 'rgba(4, 15, 12, 0.78)',
              borderColor: p.glassBorder,
              backdropFilter: p.dockBackdropFilter,
              WebkitBackdropFilter: p.dockBackdropFilter,
              boxShadow: p.cardShadow,
            }}
          >
            <div className="flex flex-col gap-[4px]">
              {prayers.slice(0, 5).map((rawPrayer, idx) => {
                const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                const af = fmt12(pItem.adhan);
                const jf = fmt12(pItem.jamaat);
                return (
                  <div
                    key={pItem.en || idx}
                    className="flex items-center justify-between px-[8px] py-[3px] rounded-[8px]"
                    style={{
                      backgroundColor: isNxt ? 'rgba(244,211,114,0.14)' : 'transparent',
                    }}
                  >
                    <span
                      className="text-[16px] font-bold truncate"
                      style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}
                    >
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    <div className="flex items-baseline gap-[12px] tabular-nums whitespace-nowrap shrink-0">
                      <span className="text-[17px] font-bold" style={{ color: p.textMuted }}>
                        {af.time}
                      </span>
                      <span className="text-[21.5px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                        {jf.time} <span className="text-[9px] font-medium" style={{ color: p.textMuted }}>{jf.period}</span>
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex items-center justify-between mt-[6px] pt-[6px] border-t text-[11px] tabular-nums px-[8px]" style={{ borderColor: p.glassBorderSoft }}>
              <span style={{ color: p.autumnAmber }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
              <span className="font-bold" style={{ color: p.sunGold }}>{jJ.time} {jJ.period}</span>
            </div>
          </div>
        </section>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 22 — "Ribbon Canopy"
 * Triple horizontal frosted ribbon architecture: slim top command ribbon,
 * open forest middle with floating clock card on right, bold double-tier prayer ribbon below.
 */
export const MistyRibbonCanopyLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyRibbonCanopyLayout(props) {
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
        data-misty-layout="ribbon_canopy"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ paddingBottom: hasTicker ? '34px' : '0px' }}
      >
        {/* Ribbon 1: Full-width Slim Top Header Ribbon */}
        <header
          className="w-full h-[52px] px-[26px] border-b flex items-center justify-between shrink-0"
          style={{
            backgroundColor: 'rgba(4, 15, 12, 0.78)',
            borderColor: p.glassBorder,
            backdropFilter: p.backdropFilter,
            WebkitBackdropFilter: p.backdropFilter,
          }}
        >
          <div className="flex items-center gap-[10px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[32px] w-auto aspect-[0.827] object-contain"
            />
            <h1 className="font-bold text-[17.5px]" style={{ color: p.textMain }}>
              {masjidName}
            </h1>
          </div>
          <div className="flex items-center gap-[14px] text-[12px] tabular-nums" style={{ color: p.textMuted }}>
            <span data-testid="tv-header-calendar">
              {gregText} · <span className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</span>
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <SunriseIcon className="w-[15px] h-[15px]" />
              {sr.time}
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
              <SunsetIcon className="w-[15px] h-[15px]" />
              {ss.time}
            </span>
            <span className="flex items-center gap-[4px]" style={{ color: p.mistMint }}>
              <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Open Mid-Forest Holding a Crisp Right-Aligned Clock Ribbon & Sehri/Iftar */}
        <section className="flex-1 min-h-0 flex items-end justify-between px-[28px] pb-[18px]">
          <MistySehriIftarStrip
            ramadanSehriEnd={ramadanSehriEnd}
            ramadanIftar={ramadanIftar}
            fmt12={fmt12}
            isEn={isEn}
            variant="glass"
          />
          <button
            type="button"
            onClick={onClockClick}
            className="border px-[28px] py-[18px] text-right focus:outline-none"
            style={{
              borderRadius: '22px',
              backgroundColor: 'rgba(4, 15, 12, 0.72)',
              borderColor: p.glassBorder,
              backdropFilter: p.backdropFilter,
              WebkitBackdropFilter: p.backdropFilter,
              boxShadow: p.cardShadow,
            }}
          >
            <div className="text-[11.5px] font-semibold mb-[4px]" style={{ color: p.mistMint }}>
              {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </div>
            <div className="flex items-end justify-end gap-[10px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.03em]" style={{ fontSize: '94px', lineHeight: '78px', color: p.textMain }}>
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
            </div>
            <div className="flex items-center justify-end gap-[14px] mt-[12px]">
              <span className="text-[13px]" style={{ color: p.textMuted }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </span>
              <span className="text-[28px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <div className="w-full h-[4px] rounded-full overflow-hidden mt-[10px]" style={{ backgroundColor: 'rgba(244,250,246,0.16)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                }}
              />
            </div>
          </button>
        </section>

        {/* Ribbon 3: Bold Double-Tier Bottom Prayer Ribbon */}
        <nav
          aria-label={isEn ? 'Prayer ribbon' : 'नमाज़ रिबन'}
          className="w-full border-t shrink-0"
          style={{
            backgroundColor: 'rgba(4, 15, 12, 0.84)',
            borderColor: p.glassBorder,
            backdropFilter: p.dockBackdropFilter,
            WebkitBackdropFilter: p.dockBackdropFilter,
          }}
        >
          {/* Upper tier: 5 Large Jamaat times */}
          <div className="grid grid-cols-5 px-[24px] pt-[12px] pb-[10px] gap-[10px]">
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const jf = fmt12(pItem.jamaat);
              return (
                <div
                  key={pItem.en || idx}
                  className="flex items-baseline justify-between px-[12px] py-[4px] rounded-[10px]"
                  style={{
                    backgroundColor: isNxt ? 'rgba(244,211,114,0.14)' : isCur ? 'rgba(124,232,198,0.08)' : 'transparent',
                    border: isNxt ? `1px solid ${p.nextCardBorder}` : '1px solid transparent',
                  }}
                >
                  <span className="font-bold text-[17px] truncate" style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}>
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  <span className="text-[26px] font-extrabold tabular-nums whitespace-nowrap shrink-0" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                    {jf.time} <span className="text-[9.5px] font-medium" style={{ color: p.textMuted }}>{jf.period}</span>
                  </span>
                </div>
              );
            })}
          </div>
          {/* Lower tier: Bold Azan row + Jumu'ah */}
          <div
            className="grid grid-cols-6 px-[24px] py-[8px] border-t text-[15.5px] tabular-nums whitespace-nowrap items-center"
            style={{ borderColor: p.glassBorderSoft, backgroundColor: 'rgba(2, 10, 8, 0.55)' }}
          >
            {prayers.slice(0, 5).map((rawPrayer, idx) => {
              const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
              const af = fmt12(pItem.adhan);
              return (
                <div key={pItem.en || idx} className="px-[10px] font-bold" style={{ color: p.textMuted }}>
                  <span className="text-[11px] font-medium mr-[4px]" style={{ color: p.textSubtle }}>
                    {isEn ? 'A' : 'अ'}
                  </span>
                  {af.time}{' '}
                  <span className="text-[9px] font-medium">{af.period}</span>
                </div>
              );
            })}
            <div className="px-[10px] text-right font-bold text-[15px]" style={{ color: p.autumnAmber }}>
              {isEn ? 'Jumu ' : 'जुम्मा '}
              <span style={{ color: p.sunGold }}>{jA.time}/{jJ.time}</span>
            </div>
          </div>
        </nav>

        {ambientOverlaySlot}
      </div>
    );
  }
);

/**
 * Concept 23 — "Raised Deck"
 * Architectural card shelf along the bottom where the NEXT prayer rises dramatically forward
 * in tall sunlit gold glass, beneath a calm centered clock & hairline progress strip.
 */
export const MistyLayeredDeckLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyLayeredDeckLayout(props) {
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
    const jJ = fmt12(jumahPrayer.jamaat);
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="layered_deck"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{
          paddingLeft: '24px',
          paddingRight: '24px',
          paddingTop: '16px',
          paddingBottom: hasTicker ? '46px' : '20px',
        }}
      >
        <header className="flex items-center justify-between text-[12.5px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.88)' }}>
          <div className="flex items-center gap-[9px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Masjid logo"
              className="h-[34px] w-auto aspect-[0.827] object-contain"
            />
            <div>
              <h1 className="font-bold text-[17.5px] leading-tight" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
              <div data-testid="tv-header-calendar" className="text-[11px]" style={{ color: p.textMuted }}>
                {gregText} · <span className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-[14px] tabular-nums" style={{ color: p.textMain }}>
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
            <span style={{ color: p.autumnAmber }}>
              {isEn ? "Jumu'ah" : 'जुम्मा'} {jJ.time}
            </span>
          </div>
        </header>

        {/* Centered Hero Clock + Progress */}
        <section className="flex flex-col items-center text-center my-auto pb-[10px]">
          <div
            className="text-[11.5px] font-semibold tracking-[0.1em] mb-[4px]"
            style={{ color: p.mistMint, textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}
          >
            {isEn ? `Current · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
          </div>
          <button
            type="button"
            onClick={onClockClick}
            className="focus:outline-none flex items-end gap-[10px] leading-none"
            style={{ textShadow: '0 8px 34px rgba(0,0,0,0.82)' }}
          >
            <span className="font-semibold tabular-nums tracking-[-0.03em]" style={{ fontSize: '108px', lineHeight: '90px', color: p.textMain }}>
              {clockTimeStr}
            </span>
            <div className="flex flex-col items-start gap-[3px] pb-[6px]">
              <span className="text-[22px] font-bold leading-none" style={{ color: p.sunGold }}>
                {clockPeriodStr}
              </span>
              <span className="text-[26px] font-semibold leading-none tabular-nums" style={{ color: p.mistMint }}>
                :{clockSecStr}
              </span>
            </div>
          </button>

          <div className="w-[380px] mt-[14px]">
            <div className="flex items-baseline justify-between mb-[6px]" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}>
              <span className="text-[13px] font-semibold" style={{ color: p.textMain }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </span>
              <span className="text-[24px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <div className="w-full h-[4px] rounded-full overflow-hidden" style={{ backgroundColor: 'rgba(244,250,246,0.18)' }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${pct}%`,
                  background: `linear-gradient(90deg, ${p.mistMint}, ${p.sunGold})`,
                }}
              />
            </div>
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
        </section>

        {/* Elevated Card Shelf (Next Prayer rises taller and forward) */}
        <nav
          aria-label={isEn ? 'Prayer card deck' : 'नमाज़ कार्ड डेक'}
          className="grid grid-cols-5 gap-[12px] items-end shrink-0"
          style={{ height: '162px' }}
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
                className="border px-[15px] py-[12px] flex flex-col justify-between transition-transform duration-300"
                style={{
                  height: isNxt ? '156px' : isCur ? '128px' : '116px',
                  borderRadius: isNxt ? '20px' : '16px',
                  backgroundColor: isNxt ? p.glassSurfaceNext : isCur ? p.glassSurfaceCurrent : p.glassSurfaceStrong,
                  backgroundImage: isNxt ? p.nextCardGradient : p.surfaceGradient,
                  borderColor: isNxt ? p.nextCardBorder : isCur ? p.currentCardBorder : p.glassBorder,
                  backdropFilter: p.dockBackdropFilter,
                  WebkitBackdropFilter: p.dockBackdropFilter,
                  boxShadow: isNxt ? p.nextCardShadow : p.cardShadow,
                  zIndex: isNxt ? 10 : 1,
                }}
              >
                <div className="flex items-baseline justify-between">
                  <span
                    className="font-bold"
                    style={{
                      fontSize: isNxt ? '24px' : '18px',
                      color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain,
                    }}
                  >
                    {isEn ? pItem.en : pItem.name}
                  </span>
                  {isNxt && (
                    <span className="text-[10px] font-bold" style={{ color: p.sunGold }}>
                      {isEn ? 'Next' : 'अगली'}
                    </span>
                  )}
                </div>

                <div className="tabular-nums whitespace-nowrap">
                  <div className="text-[16.5px] font-bold" style={{ color: p.textMuted }}>
                    <span className="text-[11px] font-medium mr-[4px]" style={{ color: p.textSubtle }}>
                      {isEn ? 'A' : 'अ'}
                    </span>
                    {af.time}{' '}
                    <span className="text-[9.5px] font-medium">{af.period}</span>
                  </div>
                  <div
                    className="font-extrabold leading-tight mt-[2px]"
                    style={{
                      fontSize: isNxt ? '30px' : '25px',
                      color: isNxt ? p.sunGold : p.textMain,
                    }}
                  >
                    {jf.time} <span className="text-[10px] font-medium" style={{ color: p.textMuted }}>{jf.period}</span>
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
 * Concept 24 — "Gallery Frame"
 * Museum exhibition passe-partout hairline border floating inside the canopy,
 * with crisp typographic corner anchors, centered serene clock, and slender bottom prayer index.
 */
export const MistyGalleryFrameLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyGalleryFrameLayout(props) {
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
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="gallery_frame"
        className="w-full h-full relative z-10"
        style={{
          paddingLeft: '16px',
          paddingRight: '16px',
          paddingTop: '14px',
          paddingBottom: hasTicker ? '42px' : '14px',
        }}
      >
        {/* Crisp Floating Museum Hairline Frame */}
        <div
          className="w-full h-full border px-[26px] py-[18px] flex flex-col justify-between"
          style={{
            borderColor: 'rgba(244, 211, 114, 0.34)',
            background: 'radial-gradient(ellipse 75% 65% at 50% 48%, rgba(4,15,12,0.44) 0%, rgba(4,15,12,0.22) 100%)',
            boxShadow: 'inset 0 0 0 4px rgba(4,15,12,0.18)',
          }}
        >
          {/* Top Anchored Corners */}
          <header
            className="flex items-start justify-between shrink-0"
            style={{ textShadow: '0 2px 12px rgba(0,0,0,0.9)' }}
          >
            <div className="flex items-center gap-[9px]">
              <img
                src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                
                alt="Masjid logo"
                className="h-[32px] w-auto aspect-[0.827] object-contain"
              />
              <h1 className="font-bold text-[17.5px]" style={{ color: p.textMain }}>
                {masjidName}
              </h1>
            </div>
            <div data-testid="tv-header-calendar" className="text-right text-[12px]">
              <div style={{ color: p.textMuted }}>{gregText}</div>
              <div className="font-semibold" style={{ color: p.sunGold }}>{hijriText}</div>
            </div>
          </header>

          {/* Serene Centered Exhibition Clock */}
          <section className="flex-1 min-h-0 flex flex-col items-center justify-center text-center">
            <div
              className="text-[11.5px] font-semibold tracking-[0.14em] mb-[6px]"
              style={{ color: p.mistMint, textShadow: '0 2px 10px rgba(0,0,0,0.92)' }}
            >
              {isEn ? currentPrayerName : `अभी · ${currentPrayerName}`}
            </div>
            <button
              type="button"
              onClick={onClockClick}
              className="focus:outline-none flex items-end justify-center gap-[10px] leading-none"
              style={{ textShadow: '0 8px 40px rgba(0,0,0,0.85)' }}
            >
              <span className="font-light tabular-nums tracking-[-0.03em]" style={{ fontSize: '126px', lineHeight: '104px', color: p.textMain }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col items-start gap-[5px] pb-[10px]">
                <span className="text-[22px] font-bold" style={{ color: p.sunGold }}>
                  {clockPeriodStr}
                </span>
                <span className="text-[26px] font-normal tabular-nums" style={{ color: p.mistMint }}>
                  :{clockSecStr}
                </span>
              </div>
            </button>
            <div className="mt-[14px] flex items-center gap-[10px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.92)' }}>
              <span className="text-[13.5px]" style={{ color: p.textMuted }}>
                {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}
              </span>
              <span className="text-[26px] font-bold tabular-nums leading-none" style={{ color: p.sunGold }}>
                {formatSecondsToHMS(nextEventSeconds)}
              </span>
            </div>
            <MistySehriIftarStrip
              ramadanSehriEnd={ramadanSehriEnd}
              ramadanIftar={ramadanIftar}
              fmt12={fmt12}
              isEn={isEn}
              variant="glass"
              className="mt-[11px]"
            />
          </section>

          {/* Bottom Rule: 5-Prayer Index + Corner Anchors */}
          <footer className="border-t pt-[10px] shrink-0" style={{ borderColor: 'rgba(244, 211, 114, 0.24)' }}>
            <div className="grid grid-cols-5 gap-[12px] mb-[9px]">
              {prayers.slice(0, 5).map((rawPrayer, idx) => {
                const pItem = isJumahActiveFriday && idx === 1 ? jumahPrayer : rawPrayer;
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                const af = fmt12(pItem.adhan);
                const jf = fmt12(pItem.jamaat);
                return (
                  <div
                    key={pItem.en || idx}
                    className="flex flex-col px-[8px] pb-[4px]"
                    style={{
                      borderBottom: isNxt ? `2px solid ${p.sunGold}` : isCur ? `2px solid ${p.mistMint}` : '2px solid transparent',
                      textShadow: '0 2px 10px rgba(0,0,0,0.9)',
                    }}
                  >
                    <span className="font-bold text-[15px] leading-tight" style={{ color: isNxt ? p.sunGold : isCur ? p.mistMint : p.textMain }}>
                      {isEn ? pItem.en : pItem.name}
                    </span>
                    <div className="flex items-baseline justify-between tabular-nums whitespace-nowrap mt-[1px]">
                      <span className="text-[16px] font-bold" style={{ color: p.textMuted }}>
                        {af.time}
                      </span>
                      <span className="text-[22px] font-extrabold" style={{ color: isNxt ? p.sunGold : p.textMain }}>
                        {jf.time}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="flex items-center justify-between text-[11.5px] tabular-nums" style={{ color: p.textMuted, textShadow: '0 2px 10px rgba(0,0,0,0.9)' }}>
              <div className="flex items-center gap-[12px]">
                <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
                  <SunriseIcon className="w-[14px] h-[14px]" />
                  {sr.time} {sr.period}
                </span>
                <span className="flex items-center gap-[4px]" style={{ color: p.textMain }}>
                  <SunsetIcon className="w-[14px] h-[14px]" />
                  {ss.time} {ss.period}
                </span>
                <span className="flex items-center gap-[4px]" style={{ color: p.mistMint }}>
                  <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
                  {weatherTempText}
                </span>
              </div>
              <div style={{ color: p.autumnAmber }}>
                {isEn ? "Jumu'ah " : 'जुम्मा '}
                <span className="font-bold" style={{ color: p.sunGold }}>
                  {jA.time} / {jJ.time} {jJ.period}
                </span>
              </div>
            </div>
          </footer>
        </div>

        {ambientOverlaySlot}
      </div>
    );
  }
);
