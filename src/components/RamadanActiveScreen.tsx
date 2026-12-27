import React from 'react';
import {
  fmt12,
  formatHindiRoza,
  type RamadanActivePageState,
} from '../utils/prayerLogic';

interface RamadanActiveScreenProps {
  visible: boolean;
  pageState: RamadanActivePageState;
  masjidName: string;
  gregText: string;
  hijriText: string;
  hijriColor?: string;
  currentTimeText: string;
  isEn: boolean;
  cardBgStyle: React.CSSProperties;
}

function formatMMSS(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  if (h > 0) {
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

/**
 * Dedicated full-screen Ramadan Sehri Ended Page and Iftar Active Page (960×540 DP)
 * Designed to match the Masjid TV Active Namaz Page visual system verbatim:
 * top Masjid branding header, central dark-emerald & gold glass container, pulsing
 * status halo, giant golden headline, authentic Arabic Dua calligraphy, dual info/next-event
 * cards, return progress bar, and bottom IST clock footer.
 */
export const RamadanActiveScreen: React.FC<RamadanActiveScreenProps> = React.memo(
  ({
    visible,
    pageState,
    masjidName,
    gregText,
    hijriText,
    hijriColor,
    currentTimeText,
    isEn,
    cardBgStyle,
  }) => {
    const isIftar = pageState.kind === 'IFTAR';
    const eventFmt = fmt12(pageState.eventHHMM);
    const nextFmt = fmt12(pageState.nextEventHHMM);
    const rozaBadge =
      pageState.rozaDay && pageState.rozaDay >= 1
        ? isEn
          ? `Ramadan Day ${pageState.rozaDay}`
          : formatHindiRoza(pageState.rozaDay)
        : isEn
        ? 'Ramadan Mubarak'
        : 'रमज़ान मुबारक';

    const progressPct = Math.min(
      100,
      Math.max(0, (pageState.remainingSecs / Math.max(1, pageState.durationSec)) * 100)
    );

    const statusLine = isIftar
      ? pageState.overlapsMaghribAdhan
        ? isEn
          ? 'IFTAR TIME & MAGHRIB ADHAN'
          : 'इफ़्तार का वक़्त व मग़रिब अज़ान • IFTAR & MAGHRIB ADHAN'
        : isEn
        ? 'IFTAR TIME HAS BEGUN'
        : 'इफ़्तार का वक़्त हो गया है • IFTAR TIME'
      : isEn
      ? 'SEHRI TIME HAS ENDED'
      : 'सेहरी का वक़्त समाप्त • SEHRI ENDED';

    const mainHeadline = isIftar
      ? isEn
        ? 'IFTAR MUBARAK'
        : 'इफ़्तार मुबारक (IFTAR)'
      : isEn
      ? 'SEHRI ENDED'
      : 'सेहरी ख़त्म (SEHRI ENDED)';

    const arabicDua = isIftar
      ? 'اللَّهُمَّ إِنِّي لَكَ صُمْتُ وَبِكَ آمَنْتُ وَعَلَيْكَ تَوَكَّلْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ'
      : 'وَبِصَوْمِ غَدٍ نَّوَيْتُ مِنْ شَهْرِ رَمَضَانَ';

    const duaTranslation = isIftar
      ? isEn
        ? 'O Allah! I fasted for You, believed in You, put my trust in You, and broke my fast with Your sustenance.'
        : 'ऐ अल्लाह! मैंने तेरे ही लिए रोज़ा रखा, तुझ पर ईमान लाया और तेरे ही रिज़्क़ से इफ़्तार किया।'
      : isEn
      ? 'I intend to keep the fast for tomorrow in the blessed month of Ramadan.'
      : 'मैं माह-ए-रमज़ान के कल के रोज़े की नीयत करता हूँ।';

    const leftCardIcon = isIftar ? '🌴' : '🌙';
    const leftCardTitle = isIftar
      ? isEn
        ? 'Break your fast with dates & water'
        : 'खजूर व पानी से इफ़्तार करें और दुआ मांगें'
      : isEn
      ? 'Stop eating & drinking — begin your fast'
      : 'खाना-पीना बंद करें और रोज़े की नीयत करें';
    const leftCardSubtitle = isIftar
      ? pageState.overlapsMaghribAdhan
        ? isEn
          ? `Iftar & Maghrib Adhan: ${eventFmt.time} ${eventFmt.period}`
          : `इफ़्तार व मग़रिब अज़ान: ${eventFmt.time} ${eventFmt.period}`
        : isEn
        ? `Iftar Time: ${eventFmt.time} ${eventFmt.period}`
        : `इफ़्तार वक़्त: ${eventFmt.time} ${eventFmt.period}`
      : isEn
      ? `Sehri Ended at ${eventFmt.time} ${eventFmt.period}`
      : `सेहरी समाप्त: ${eventFmt.time} ${eventFmt.period}`;

    const rightCardIcon = isIftar ? '🕌' : '📢';
    const rightCardLabel = isIftar
      ? isEn
        ? 'MAGHRIB JAMAAT NEXT'
        : 'अगली जमात • मग़रिब'
      : isEn
      ? 'FAJR ADHAN NEXT'
      : 'अगली अज़ान • फ़ज्र';
    const rightCardTimeLine = `${nextFmt.time} ${nextFmt.period}`;
    const rightCardCountdownText =
      pageState.nextEventInSecs > 0
        ? isEn
          ? `In ${formatMMSS(pageState.nextEventInSecs)}`
          : `${formatMMSS(pageState.nextEventInSecs)} में`
        : isEn
        ? 'Starting now'
        : 'अभी शुरू';

    return (
      <div
        data-testid={isIftar ? 'tv-iftar-active-page' : 'tv-sehri-active-page'}
        data-tv-display-screen="ramadan-active"
        data-ramadan-page={pageState.kind}
        className={`w-full h-full absolute inset-0 flex flex-col justify-between px-[18px] pt-[15px] pb-[10px] tv-screen-layer ${
          visible
            ? 'opacity-100 scale-100 translate-y-0 z-20 pointer-events-auto'
            : 'opacity-0 scale-[0.985] translate-y-[6px] z-10 pointer-events-none'
        }`}
      >
        {/* Header: Masjid Name, Dates & Ramadan Day Badge (Matches Active Namaz Page) */}
        <div className="flex items-center justify-between shrink-0 h-[48px]">
          <div className="flex items-center gap-[11px]">
            <img
              src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
              
              alt="Logo"
              decoding="sync"
              loading="eager"
              className="h-[58px] w-auto aspect-[0.827] object-contain"
            />
            <div className="flex flex-col text-left">
              <h1
                style={{ fontSize: '20px', lineHeight: '24px' }}
                className="text-white font-bold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]"
              >
                {masjidName}
              </h1>
              <div
                className="flex items-center gap-[7px] text-[12.5px] leading-tight text-left font-semibold drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]"
              >
                <span className={isIftar ? 'text-[#E6ECF8]' : 'text-[#ECE7F8]'}>{gregText}</span>
                <span data-tv-hijri-accent="true" style={{ color: hijriColor || '#F5C518' }} className="font-semibold">{hijriText}</span>
              </div>
            </div>
          </div>

          <div
            style={{ borderRadius: '11px' }}
            className={`px-3.5 py-1.5 border flex items-center gap-2 shadow-md ${
              isIftar
                ? 'bg-[#1B1133]/70 border-amber-400/55 text-[#FFF0A0]'
                : 'bg-[#101B3A]/70 border-[#2FE6A1]/50 text-[#9FF7D2]'
            }`}
          >
            <span className="text-base leading-none">{isIftar ? '🌅' : '🌙'}</span>
            <span className="text-[13px] font-extrabold tracking-wide whitespace-nowrap">
              {rozaBadge}
            </span>
          </div>
        </div>

        {/* Main Center Glass Container (Matches Active Namaz Page Geometry & Palette) */}
        <div
          style={{
            borderRadius: '20px',
            backgroundColor: isIftar ? 'rgba(22, 14, 42, 0.58)' : 'rgba(12, 20, 44, 0.60)',
          }}
          className={`flex-1 w-full ${isIftar ? 'border-amber-400/55' : 'border-[#2FE6A1]/45'} border px-6 py-4 flex flex-col items-center justify-evenly my-2 shadow-2xl relative overflow-hidden`}
        >
          {/* Top Pulsing Status Indicator */}
          <div className="flex items-center gap-2.5">
            <div className="relative flex items-center justify-center w-3.5 h-3.5">
              <span
                className={`absolute inset-0 rounded-full ${
                  isIftar ? 'bg-[#F5C518]/35' : 'bg-[#2FE6A1]/30'
                } ${visible ? 'animate-jamaat-halo' : ''}`}
              />
              <span
                className={`relative w-2.5 h-2.5 rounded-full ${
                  isIftar ? 'bg-[#F5C518]' : 'bg-[#2FE6A1]'
                } ${visible ? 'animate-jamaat-dot' : ''}`}
              />
            </div>
            <span
              className={`${
                isIftar ? 'text-[#FFF0A0]' : 'text-[#2FE6A1]'
              } font-black text-[17px] tracking-widest uppercase`}
            >
              {statusLine}
            </span>
          </div>

          {/* Big Golden Headline */}
          <div
            style={{ fontSize: '44px', lineHeight: '46px' }}
            className="text-[#F5C518] font-extrabold tracking-wide text-center"
          >
            {mainHeadline}
          </div>

          {/* Arabic Dua Strip with Translation */}
          <div
            style={{ borderRadius: '14px' }}
            className="w-full max-w-[850px] bg-white/[0.05] border border-amber-400/25 px-5 py-2.5 flex flex-col items-center text-center gap-1"
          >
            <div
              dir="rtl"
              style={{ fontFamily: "'Amiri', serif", fontSize: isIftar ? '23px' : '26px', lineHeight: '32px' }}
              className="text-[#FFF4C2] font-bold tracking-wide"
            >
              {arabicDua}
            </div>
            <div className="text-[#D9E8DF] text-[13.5px] font-medium leading-snug max-w-[780px]">
              {duaTranslation}
            </div>
          </div>

          {/* Two Side-by-Side Guidance & Next-Event Cards (Same layout cadence as Active Namaz Page) */}
          <div className="w-full flex items-center justify-center gap-5 h-[84px] px-2">
            {/* Left Card: Action / Etiquette */}
            <div
              style={{
                borderRadius: '15px',
                backgroundColor: isIftar ? '#3D2709' : '#4E1A18',
              }}
              className={`flex-[1.35] h-full border ${
                isIftar ? 'border-[#F5C518]/45' : 'border-[#FF7066]/45'
              } px-5 flex items-center gap-3.5 shadow-lg`}
            >
              <span className="text-[36px] leading-none select-none shrink-0">{leftCardIcon}</span>
              <div className="flex flex-col text-left min-w-0">
                <span className="text-white font-extrabold text-[19px] leading-tight">
                  {leftCardTitle}
                </span>
                <span className="text-[#FFE8A3] text-[13px] font-bold mt-0.5">
                  {leftCardSubtitle}
                </span>
              </div>
            </div>

            {/* Right Card: Next Prayer Event + Live Countdown */}
            <div
              style={{ borderRadius: '15px', backgroundColor: '#0F4630' }}
              className="flex-1 h-full bg-[#0F4630] border border-[#2FE6A1]/50 px-5 flex items-center justify-between gap-3 shadow-lg"
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="text-[34px] leading-none select-none shrink-0">{rightCardIcon}</span>
                <div className="flex flex-col text-left">
                  <span className="text-[#9FF7D2] font-black text-[12px] tracking-wider uppercase">
                    {rightCardLabel}
                  </span>
                  <span className="text-white font-extrabold text-[22px] leading-tight android-num">
                    {rightCardTimeLine}
                  </span>
                </div>
              </div>
              <div
                style={{ borderRadius: '10px' }}
                className="px-3 py-1.5 bg-[#07261A] border border-[#2FE6A1]/45 text-[#2FE6A1] font-black text-[16px] android-num shrink-0"
              >
                {rightCardCountdownText}
              </div>
            </div>
          </div>

          {/* Progress Bar & Returning Countdown */}
          <div className="flex flex-col items-center gap-1.5">
            <div className="w-[345px] h-[5px] rounded-full bg-white/15 overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-gradient-to-r from-[#2FE6A1] to-[#F5C518]"
              />
            </div>
            <span className="text-[#D3DCD7] text-xs font-medium tracking-wide">
              {isEn
                ? `Returning to schedule in ${formatMMSS(pageState.remainingSecs)}`
                : `अगली स्क्रीन पर लौट रहे हैं: ${formatMMSS(pageState.remainingSecs)}`}
            </span>
          </div>
        </div>

        {/* Bottom Bar with Current Time (Matches Active Namaz Page) */}
        <div
          style={{
            borderRadius: '12px',
            backgroundColor: isIftar ? 'rgba(18, 12, 38, 0.76)' : 'rgba(10, 17, 38, 0.76)',
          }}
          className="w-full h-[32px] rounded-[12px] border border-white/15 flex items-center justify-between px-6 shrink-0"
        >
          <span className="text-white font-bold text-sm flex items-center gap-1.5">
            <span>🕒</span>
            <span>{currentTimeText}</span>
          </span>
          <span className="text-[#D9E8DF] text-xs font-medium tracking-[0.5px]">
            Made with ❤️ for Jama Masjid Kodwatand.
          </span>
        </div>
      </div>
    );
  }
);
