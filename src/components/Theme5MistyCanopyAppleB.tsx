import React from 'react';
import { formatSecondsToHMS } from '../utils/prayerLogic';
import { APPLE_MISTY_TOKENS } from '../utils/theme5MistyCanopy';
import { SunriseIcon, SunsetIcon } from './TvIcons';
import { MistySehriIftarStrip } from './MistySehriIftarStrip';
import type { Theme5MistyCanopyMainScreenProps } from './Theme5MistyCanopyMainScreen';

const APPLE_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Display", "SF Pro Text", system-ui, sans-serif';

/**
 * Concept 50 — "Control Center"
 * Frosted iOS/macOS Control Center squircle modules framing a bright open forest center.
 */
export const MistyAppleControlCenterLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleControlCenterLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      currentPrayerName, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jA = fmt12(jumahPrayer.adhan);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';

    const modStyle = (accent?: 'gold' | 'mint'): React.CSSProperties => ({
      borderRadius: '26px',
      backgroundColor: accent === 'gold' ? a.surfaceNext : accent === 'mint' ? a.surfaceActive : a.surfaceElevated,
      backgroundImage: a.sheen,
      border: `1px solid ${accent === 'gold' ? a.borderNext : accent === 'mint' ? a.borderActive : a.border}`,
      backdropFilter: a.blur,
      WebkitBackdropFilter: a.blur,
      boxShadow: accent === 'gold' ? a.nextShadow : a.glassShadow,
    });

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_control_center"
        className="w-full h-full flex flex-col justify-between gap-[14px] relative z-10"
        style={{ padding: `18px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <section className="relative flex-1 min-h-0 grid grid-cols-12 gap-[14px]">
          {/* Left Control Cluster */}
          <div className="col-span-5 flex flex-col gap-[12px]">
            <div className="p-[18px] flex items-center gap-[12px]" style={modStyle()}>
              <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[40px] w-auto aspect-[0.827] object-contain shrink-0" />
              <div className="min-w-0">
                <h1 className="text-[17px] font-semibold truncate" style={{ color: a.textPrimary }}>{masjidName}</h1>
                <div data-testid="tv-header-calendar" className="text-[11.5px] truncate" style={{ color: a.textSecondary }}>
                  {gregText} · <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
                </div>
              </div>
            </div>

            <div className="flex-1 p-[20px] flex flex-col justify-between" style={modStyle()}>
              <span className="text-[12px] font-semibold" style={{ color: a.mint }}>
                {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
              </span>
              <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[8px] leading-none">
                <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '94px', lineHeight: '80px', color: a.textPrimary }}>
                  {clockTimeStr}
                </span>
                <div className="flex flex-col gap-[3px] pb-[6px] tracking-normal whitespace-nowrap">
                  <span className="text-[19px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                  <span className="text-[23px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
                </div>
              </button>
              <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" compact />
            </div>

            <div className="grid grid-cols-3 gap-[10px] h-[74px]">
              <div className="p-[12px] flex flex-col justify-between" style={modStyle()}>
                <span className="inline-flex items-center gap-[4px] text-[10.5px]" style={{ color: a.gold }}><SunriseIcon className="w-[13px] h-[13px]" />{isEn ? 'Rise' : 'तुलू'}</span>
                <span className="text-[18px] font-bold tabular-nums" style={{ color: a.textPrimary }}>{sr.time}</span>
              </div>
              <div className="p-[12px] flex flex-col justify-between" style={modStyle()}>
                <span className="inline-flex items-center gap-[4px] text-[10.5px]" style={{ color: a.amber }}><SunsetIcon className="w-[13px] h-[13px]" />{isEn ? 'Set' : 'ग़ुरूब'}</span>
                <span className="text-[18px] font-bold tabular-nums" style={{ color: a.textPrimary }}>{ss.time}</span>
              </div>
              <div className="p-[12px] flex flex-col justify-between" style={modStyle()}>
                <span className="inline-flex items-center gap-[4px] text-[10.5px]" style={{ color: a.mint }}>
                  <span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>
                  {isEn ? 'Temp' : 'मौसम'}
                </span>
                <span className="text-[18px] font-bold tabular-nums" style={{ color: a.textPrimary }}>{weatherTempText}</span>
              </div>
            </div>
          </div>

          {/* Center Forest Window + Countdown Module */}
          <div className="col-span-3 flex flex-col justify-end gap-[10px]">
            <div className="p-[16px] flex flex-col gap-[4px]" style={modStyle('gold')}>
              <span className="text-[11px] font-semibold" style={{ color: a.gold }}>{nextEventPrayerName} {evType}</span>
              <span className="text-[30px] font-bold tabular-nums leading-none" style={{ color: a.textPrimary }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
            <div className="p-[14px] flex items-center justify-between text-[12px]" style={modStyle()}>
              <span className="font-semibold" style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</span>
              <span className="font-bold tabular-nums" style={{ color: a.textPrimary }}>{jA.time} / {jJ.time}</span>
            </div>
          </div>

          {/* Right Prayer Modules */}
          <div className="col-span-4 flex flex-col justify-between gap-[8px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="flex-1 px-[18px] flex items-center justify-between gap-[8px]"
                  style={modStyle(isNxt ? 'gold' : isCur ? 'mint' : undefined)}
                >
                  <div className="min-w-0">
                    <div className="text-[19px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                      {isEn ? item.en : item.name}
                    </div>
                    {(isNxt || isCur) && (
                      <div className="text-[10px] font-semibold" style={{ color: isNxt ? a.gold : a.mint }}>
                        {isNxt ? (isEn ? 'Next Prayer' : 'अगली नमाज़') : isEn ? 'Current' : 'अभी'}
                      </div>
                    )}
                  </div>
                  <div className="flex items-baseline gap-[10px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[17.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[24px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);

/**
 * Concept 51 — "Watch Ultra Dial"
 * Precision Apple Watch Ultra inspired dark bezel ring with crisp tick marks and corner
 * complications paired with a bold 5-prayer stack on the right.
 */
export const MistyAppleWatchUltraLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleWatchUltraLayout(props) {
    const a = APPLE_MISTY_TOKENS;
    const {
      masjidName, gregText, hijriText, sunrise, sunset, weatherIcon, weatherTempText,
      isEn, clockTimeStr, clockSecStr, clockPeriodStr, prayers, curIndex, nxtIndex,
      isJumahActiveFriday, jumahPrayer, nextEventPrayerName, nextEventType, nextEventSeconds,
      nextEventProgressPct, ramadanSehriEnd, ramadanIftar, fmt12, hasTicker, ambientOverlaySlot, onClockClick,
    } = props;
    const sr = fmt12(sunrise);
    const ss = fmt12(sunset);
    const jJ = fmt12(jumahPrayer.jamaat);
    const evType = nextEventType === 'ATHAN' ? (isEn ? 'Adhan' : 'अज़ान') : isEn ? "Jama'at" : 'जमात';
    const pct = Math.max(0, Math.min(100, nextEventProgressPct));
    const r = 132;
    const circ = 2 * Math.PI * r;
    const offset = circ * (1 - pct / 100);

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_watch_ultra"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `16px 26px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        <header className="flex items-center justify-between gap-[12px] h-[34px] shrink-0">
          <div className="flex items-center gap-[9px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[26px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[16.5px] font-semibold truncate max-w-[380px]" style={{ color: a.textPrimary, textShadow: '0 2px 10px rgba(0,0,0,0.7)' }}>{masjidName}</h1>
          </div>
          <div data-testid="tv-header-calendar" className="text-[12px] font-medium whitespace-nowrap" style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.75)' }}>
            {gregText} · <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
          </div>
        </header>

        <section className="relative flex-1 min-h-0 flex items-center justify-between gap-[24px] py-[6px]">
          {/* Precision Ultra Bezel Clock */}
          <div className="flex-1 h-full flex flex-col items-center justify-center relative">
            <div className="relative flex items-center justify-center" style={{ width: '304px', height: '304px' }}>
              <svg viewBox="0 0 304 304" className="absolute inset-0 w-full h-full">
                <circle cx="152" cy="152" r="144" fill="rgba(8, 16, 13, 0.62)" stroke="rgba(240,250,246,0.22)" strokeWidth="1.5" />
                {Array.from({ length: 60 }).map((_, i) => {
                  const ang = (i * 6 - 90) * (Math.PI / 180);
                  const major = i % 5 === 0;
                  const x1 = 152 + Math.cos(ang) * (major ? 120 : 126);
                  const y1 = 152 + Math.sin(ang) * (major ? 120 : 126);
                  const x2 = 152 + Math.cos(ang) * 134;
                  const y2 = 152 + Math.sin(ang) * 134;
                  return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={major ? a.gold : 'rgba(240,250,246,0.28)'} strokeWidth={major ? 2.2 : 1} strokeLinecap="round" />;
                })}
                <circle cx="152" cy="152" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="5" />
                <circle
                  cx="152" cy="152" r={r} fill="none" stroke={a.amber} strokeWidth="5" strokeLinecap="round"
                  strokeDasharray={circ} strokeDashoffset={offset} transform="rotate(-90 152 152)"
                />
              </svg>

              <div className="relative z-10 flex flex-col items-center">
                <span className="text-[11px] font-semibold tracking-wide" style={{ color: a.amber }}>{nextEventPrayerName} {evType}</span>
                <button type="button" onClick={onClockClick} className="focus:outline-none flex items-baseline gap-[4px] leading-none mt-[4px]">
                  <span className="font-bold tabular-nums tracking-[-0.04em]" style={{ fontSize: '64px', color: a.textPrimary }}>{clockTimeStr}</span>
                  <span className="text-[17px] font-semibold tabular-nums tracking-normal" style={{ color: a.mint }}>:{clockSecStr}</span>
                </button>
                <span className="text-[12px] font-bold mt-[2px]" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[22px] font-bold tabular-nums mt-[10px]" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
              </div>
            </div>

            {/* Corner Complications Strip */}
            <div className="flex items-center gap-[12px] mt-[10px]">
              <div className="px-[12px] py-[5px] rounded-full flex items-center gap-[8px] text-[12px] tabular-nums" style={{ backgroundColor: a.surfaceElevated, border: `1px solid ${a.border}`, backdropFilter: a.blur, WebkitBackdropFilter: a.blur, color: a.textPrimary }}>
                <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
                <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
                <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
                <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
                <span className="inline-flex items-center gap-[3px]"><span className="w-[14px] h-[14px] flex items-center justify-center">{weatherIcon}</span>{weatherTempText}</span>
              </div>
              <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" compact />
            </div>
          </div>

          {/* Right High-Contrast Prayer Stack */}
          <aside className="w-[396px] shrink-0 flex flex-col gap-[9px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="px-[20px] h-[64px] flex items-center justify-between gap-[10px]"
                  style={{
                    borderRadius: '20px',
                    backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                    backgroundImage: a.sheen,
                    border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                    backdropFilter: a.blur,
                    WebkitBackdropFilter: a.blur,
                    boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                  }}
                >
                  <div className="flex items-baseline gap-[8px] min-w-0">
                    <span className="text-[20px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                      {isEn ? item.en : item.name}
                    </span>
                    {(isNxt || isCur) && (
                      <span className="text-[10.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                        {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-baseline gap-[14px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[18.5px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[25px] font-extrabold min-w-[84px] text-right" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
            <div className="flex justify-between px-[8px] pt-[2px] text-[12px] font-medium" style={{ color: a.textSecondary, textShadow: '0 1px 8px rgba(0,0,0,0.8)' }}>
              <span>{isEn ? "Jumu'ah Jama'at" : 'जुम्मा जमात'}</span>
              <span className="font-bold tabular-nums" style={{ color: a.amber }}>{jJ.time} {jJ.period}</span>
            </div>
          </aside>
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);

/**
 * Concept 52 — "tvOS Top Shelf"
 * Apple TV home-screen inspired layout: spacious Top Shelf hero title/clock on the left
 * over open forest photography above a raised 5-across rounded shelf of prayer tiles.
 */
export const MistyAppleTvosShelfLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleTvosShelfLayout(props) {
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
        data-misty-layout="apple_tvos_shelf"
        className="w-full h-full flex flex-col justify-between relative z-10"
        style={{ padding: `20px 28px ${hasTicker ? '48px' : '20px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Top Shelf Header */}
        <header className="flex items-center justify-between gap-[12px] shrink-0">
          <div className="flex items-center gap-[10px] min-w-0">
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[30px] w-auto aspect-[0.827] object-contain shrink-0" />
            <h1 className="text-[18px] font-semibold tracking-tight truncate max-w-[400px]" style={{ color: a.textPrimary, textShadow: '0 2px 12px rgba(0,0,0,0.8)' }}>{masjidName}</h1>
          </div>
          <div data-testid="tv-header-calendar" className="flex items-center gap-[12px] text-[12.5px] font-medium tabular-nums whitespace-nowrap shrink-0" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            <span>{gregText}</span>
            <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
            <span className="inline-flex items-center gap-[4px]" style={{ color: a.textPrimary }}>
              <span className="w-[15px] h-[15px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>
        </header>

        {/* Cinematic Top Shelf Hero */}
        <section className="relative flex-1 min-h-0 flex items-end justify-between gap-[24px] pb-[20px]">
          <div className="flex flex-col justify-end">
            <span className="text-[14px] font-semibold mb-[4px]" style={{ color: a.mint, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`} · {nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}{' '}
              <span className="font-bold tabular-nums" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </span>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 10px 36px rgba(0,0,0,0.72)' }}>
              <span className="font-bold tabular-nums tracking-[-0.04em]" style={{ fontSize: '116px', lineHeight: '96px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col items-start gap-[5px] pb-[8px] tracking-normal whitespace-nowrap">
                <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[27px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
          </div>

          <div className="flex flex-col items-end gap-[10px] pb-[4px]">
            <div className="flex items-center gap-[12px] text-[13px] font-medium tabular-nums" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
              <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[15px] h-[15px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[15px] h-[15px]" />{ss.time}</span>
              <span aria-hidden="true" style={{ color: a.textTertiary }}>·</span>
              <span>{isEn ? "Jumu'ah" : 'जुम्मा'} <span className="font-bold" style={{ color: a.amber }}>{jJ.time}</span></span>
            </div>
            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Elevated tvOS 5-Tile Shelf */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="grid grid-cols-5 gap-[14px] shrink-0 h-[138px] items-end"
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
                className="flex flex-col justify-between p-[16px]"
                style={{
                  height: isNxt ? '138px' : '122px',
                  borderRadius: '22px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : a.surfaceElevated,
                  backgroundImage: a.sheen,
                  border: `1.5px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.border}`,
                  backdropFilter: a.blur,
                  WebkitBackdropFilter: a.blur,
                  boxShadow: isNxt ? a.nextShadow : a.glassShadow,
                  transition: 'transform 260ms cubic-bezier(0.16,1,0.3,1)',
                }}
              >
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[20px] font-bold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span className="text-[10.5px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-[4px] tabular-nums leading-none whitespace-nowrap">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] font-medium" style={{ color: a.textTertiary }}>{isEn ? 'Adhan' : 'अज़ान'}</span>
                    <span className="text-[18px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[11px] font-medium" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</span>
                    <span className="text-[25px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9.5px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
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

/**
 * Concept 53 — "macOS Sidebar"
 * Finder/Mail inspired frosted translucent left sidebar listing masjid identity and all
 * 5 prayers, opening onto an expansive right canvas showing the glowing forest & hero clock.
 */
export const MistyAppleMacSidebarLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleMacSidebarLayout(props) {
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
        data-misty-layout="apple_macos_sidebar"
        className="w-full h-full flex gap-[20px] relative z-10"
        style={{ padding: `16px 24px ${hasTicker ? '46px' : '16px'} 16px`, fontFamily: APPLE_FONT }}
      >
        {/* Translucent Floating macOS Sidebar */}
        <aside
          className="w-[366px] shrink-0 h-full flex flex-col justify-between p-[18px]"
          style={{
            borderRadius: '26px',
            backgroundColor: a.surfaceSolid,
            backgroundImage: a.sheen,
            border: `1px solid ${a.borderStrong}`,
            backdropFilter: a.blur,
            WebkitBackdropFilter: a.blur,
            boxShadow: a.dockShadow,
          }}
        >
          <div className="flex items-center gap-[10px] pb-[12px] border-b" style={{ borderColor: a.divider }}>
            <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[34px] w-auto aspect-[0.827] object-contain shrink-0" />
            <div className="min-w-0">
              <h1 className="text-[16px] font-semibold truncate" style={{ color: a.textPrimary }}>{masjidName}</h1>
              <div data-testid="tv-header-calendar" className="text-[11px] truncate" style={{ color: a.textSecondary }}>{hijriText}</div>
            </div>
          </div>

          <div className="flex-1 flex flex-col justify-center gap-[6px] my-[10px]">
            {prayers.slice(0, 5).map((raw, idx) => {
              const item = isJumahActiveFriday && idx === 1 ? jumahPrayer : raw;
              const isCur = idx === curIndex;
              const isNxt = idx === nxtIndex;
              const af = fmt12(item.adhan);
              const jf = fmt12(item.jamaat);
              return (
                <div
                  key={item.en || idx}
                  className="flex items-center justify-between px-[14px] h-[54px] rounded-[14px]"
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
                  <div className="flex items-baseline gap-[10px] tabular-nums whitespace-nowrap shrink-0">
                    <span className="text-[17px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                    <span className="text-[23px] font-extrabold min-w-[78px] text-right" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-[10px] border-t flex items-center justify-between text-[12px] tabular-nums" style={{ borderColor: a.divider, color: a.textSecondary }}>
            <span>{isEn ? "Jumu'ah" : 'जुम्मा'} <span className="font-bold ml-[4px]" style={{ color: a.amber }}>{jJ.time} {jJ.period}</span></span>
            <span className="inline-flex items-center gap-[8px]">
              <span className="inline-flex items-center gap-[3px]"><SunriseIcon className="w-[13px] h-[13px]" />{sr.time}</span>
              <span className="inline-flex items-center gap-[3px]"><SunsetIcon className="w-[13px] h-[13px]" />{ss.time}</span>
            </span>
          </div>
        </aside>

        {/* Expansive Right Sunlit Canvas */}
        <section className="relative flex-1 min-w-0 flex flex-col justify-between py-[12px]">
          <div className="flex items-center justify-between text-[13px] font-medium" style={{ color: a.textSecondary, textShadow: '0 2px 10px rgba(0,0,0,0.85)' }}>
            <span>{gregText}</span>
            <span className="inline-flex items-center gap-[5px] font-semibold" style={{ color: a.textPrimary }}>
              <span className="w-[16px] h-[16px] flex items-center justify-center">{weatherIcon}</span>
              {weatherTempText}
            </span>
          </div>

          <div className="flex flex-col items-start">
            <span className="text-[14px] font-semibold mb-[6px]" style={{ color: a.mint, textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}>
              {isEn ? `Now · ${currentPrayerName}` : `अभी · ${currentPrayerName}`}
            </span>
            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none" style={{ textShadow: '0 10px 36px rgba(0,0,0,0.72)' }}>
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '124px', lineHeight: '102px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[5px] pb-[8px] tracking-normal whitespace-nowrap">
                <span className="text-[22px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[28px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>
            <div className="flex items-baseline gap-[10px] mt-[18px]" style={{ textShadow: '0 2px 12px rgba(0,0,0,0.85)' }}>
              <span className="text-[14.5px] font-medium" style={{ color: a.textSecondary }}>{nextEventPrayerName} {evType} {isEn ? 'in' : 'में'}</span>
              <span className="text-[36px] font-bold tabular-nums leading-none" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>
          </div>

          <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="apple" />
          {ambientOverlaySlot}
        </section>
      </div>
    );
  }
);

/**
 * Concept 54 — "iOS Widgets"
 * Curated iOS Home Screen widget composition: square clock widget, medium countdown/sun
 * widget, weather pill, and a wide daily prayer widget spanning the bottom half.
 */
export const MistyAppleIosWidgetsLayout: React.FC<Theme5MistyCanopyMainScreenProps> = React.memo(
  function MistyAppleIosWidgetsLayout(props) {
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

    const widgetBase: React.CSSProperties = {
      borderRadius: '28px',
      backgroundColor: a.surfaceElevated,
      backgroundImage: a.sheen,
      border: `1px solid ${a.border}`,
      backdropFilter: a.blur,
      WebkitBackdropFilter: a.blur,
      boxShadow: a.glassShadow,
    };

    return (
      <div
        data-testid="theme5-misty-canopy-main"
        data-misty-layout="apple_ios_widgets"
        className="w-full h-full flex flex-col justify-between gap-[14px] relative z-10"
        style={{ padding: `18px 24px ${hasTicker ? '46px' : '18px'}`, fontFamily: APPLE_FONT }}
      >
        {/* Top Widget Row */}
        <section className="relative flex-1 min-h-0 grid grid-cols-12 gap-[14px]">
          {/* Large Clock + Masjid Widget */}
          <div className="col-span-7 p-[24px] flex flex-col justify-between" style={widgetBase}>
            <div className="flex items-center justify-between gap-[10px]">
              <div className="flex items-center gap-[9px] min-w-0">
                <img src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"  alt="Masjid logo" className="h-[30px] w-auto aspect-[0.827] object-contain shrink-0" />
                <div className="min-w-0">
                  <h1 className="text-[16.5px] font-semibold truncate" style={{ color: a.textPrimary }}>{masjidName}</h1>
                  <div data-testid="tv-header-calendar" className="text-[11px] truncate" style={{ color: a.textSecondary }}>
                    {gregText} · <span className="font-semibold" style={{ color: a.gold }}>{hijriText}</span>
                  </div>
                </div>
              </div>
              <span className="text-[12px] font-semibold shrink-0" style={{ color: a.mint }}>{currentPrayerName}</span>
            </div>

            <button type="button" onClick={onClockClick} className="text-left focus:outline-none flex items-end gap-[12px] leading-none">
              <span className="font-semibold tabular-nums tracking-[-0.04em]" style={{ fontSize: '112px', lineHeight: '94px', color: a.textPrimary }}>
                {clockTimeStr}
              </span>
              <div className="flex flex-col gap-[4px] pb-[8px] tracking-normal whitespace-nowrap">
                <span className="text-[21px] font-semibold" style={{ color: a.gold }}>{clockPeriodStr}</span>
                <span className="text-[26px] font-medium tabular-nums" style={{ color: a.mint }}>:{clockSecStr}</span>
              </div>
            </button>

            <MistySehriIftarStrip ramadanSehriEnd={ramadanSehriEnd} ramadanIftar={ramadanIftar} fmt12={fmt12} isEn={isEn} variant="inline" />
          </div>

          {/* Right Stacked Widgets */}
          <div className="col-span-5 flex flex-col gap-[14px]">
            <div className="flex-1 p-[22px] flex flex-col justify-between" style={{ ...widgetBase, backgroundColor: a.surfaceNext, borderColor: a.borderNext, boxShadow: a.nextShadow }}>
              <span className="text-[12px] font-semibold" style={{ color: a.gold }}>{isEn ? 'Next Prayer Countdown' : 'अगली नमाज़ शेष समय'}</span>
              <div className="flex items-baseline justify-between gap-[8px]">
                <span className="text-[24px] font-bold truncate" style={{ color: a.textPrimary }}>{nextEventPrayerName}</span>
                <span className="text-[12.5px] font-medium shrink-0" style={{ color: a.textSecondary }}>{evType}</span>
              </div>
              <span className="text-[44px] font-bold tabular-nums leading-none" style={{ color: a.gold }}>{formatSecondsToHMS(nextEventSeconds)}</span>
            </div>

            <div className="h-[88px] px-[20px] flex items-center justify-between gap-[10px] tabular-nums" style={widgetBase}>
              <div className="flex items-center gap-[6px]">
                <span className="w-[22px] h-[22px] flex items-center justify-center">{weatherIcon}</span>
                <span className="text-[24px] font-bold" style={{ color: a.textPrimary }}>{weatherTempText}</span>
              </div>
              <div className="flex items-center gap-[14px] text-[13px]" style={{ color: a.textSecondary }}>
                <span className="inline-flex items-center gap-[4px]"><SunriseIcon className="w-[15px] h-[15px]" />{sr.time}</span>
                <span className="inline-flex items-center gap-[4px]"><SunsetIcon className="w-[15px] h-[15px]" />{ss.time}</span>
              </div>
              <div className="text-right">
                <div className="text-[10px]" style={{ color: a.amber }}>{isEn ? "Jumu'ah" : 'जुम्मा'}</div>
                <div className="text-[16px] font-bold" style={{ color: a.textPrimary }}>{jJ.time}</div>
              </div>
            </div>
          </div>
          {ambientOverlaySlot}
        </section>

        {/* Bottom Wide Prayer Widget */}
        <nav
          aria-label={isEn ? 'Daily prayer schedule' : 'दैनिक नमाज़ समय-सारणी'}
          className="h-[132px] p-[12px] grid grid-cols-5 gap-[10px] shrink-0"
          style={widgetBase}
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
                  borderRadius: '18px',
                  backgroundColor: isNxt ? a.surfaceNext : isCur ? a.surfaceActive : 'rgba(255,255,255,0.035)',
                  border: `1px solid ${isNxt ? a.borderNext : isCur ? a.borderActive : a.divider}`,
                }}
              >
                <div className="flex items-baseline justify-between gap-[4px]">
                  <span className="text-[19px] font-semibold truncate" style={{ color: isNxt ? a.gold : isCur ? a.mint : a.textPrimary }}>
                    {isEn ? item.en : item.name}
                  </span>
                  {(isNxt || isCur) && (
                    <span className="text-[10px] font-semibold shrink-0" style={{ color: isNxt ? a.gold : a.mint }}>
                      {isNxt ? (isEn ? 'Next' : 'अगली') : isEn ? 'Now' : 'अभी'}
                    </span>
                  )}
                </div>
                <div className="flex flex-col gap-[3px] tabular-nums leading-none whitespace-nowrap">
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10.5px]" style={{ color: a.textTertiary }}>{isEn ? 'Adhan' : 'अज़ान'}</span>
                    <span className="text-[18px] font-bold" style={{ color: a.textSecondary }}>{af.time}</span>
                  </div>
                  <div className="flex items-baseline justify-between">
                    <span className="text-[10.5px]" style={{ color: a.textTertiary }}>{isEn ? "Jama'at" : 'जमात'}</span>
                    <span className="text-[24px] font-extrabold" style={{ color: isNxt ? a.gold : a.textPrimary }}>
                      {jf.time} <span className="text-[9px] font-semibold" style={{ color: a.textSecondary }}>{jf.period}</span>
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
