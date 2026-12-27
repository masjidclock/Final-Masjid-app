import React from 'react';
import {
  APP_FEATURES,
  DEFAULT_POSTER_TEXT,
  INSTALL_STEPS,
  POSTER_LOGO_IMAGE_SRC,
  POSTER_PHONE_PREVIEW_SRC,
  POSTER_QR_IMAGE_SRC,
  WHATSAPP_BUBBLE_PATH,
  WHATSAPP_HANDSET_PATH,
  type PosterTextConfig,
  type PosterThemeMode,
} from './MobileAppPosterA4';

export const APP_SLIDE_W = 1280;
export const APP_SLIDE_H = 720;

export const APP_PROMO_SLIDE_META = [
  { id: 'hero', label: 'मुख्य स्लाइड' },
  { id: 'features', label: 'मुख्य सुविधाएं' },
  { id: 'steps', label: 'इंस्टॉल गाइड' },
  { id: 'qr', label: 'QR स्कैन' },
  { id: 'contact', label: 'संपर्क' },
] as const;

export const APP_PROMO_SLIDE_COUNT = APP_PROMO_SLIDE_META.length;

type SlideStyleVars = React.CSSProperties & { '--slide-delay'?: string };

function staggerStyle(delayMs: number): SlideStyleVars {
  return { '--slide-delay': `${delayMs}ms` };
}

export interface AppSlidePalette {
  bg: string;
  bgInner: string;
  borderOuter: string;
  borderInner: string;
  gold: string;
  accent: string;
  heading: string;
  body: string;
  muted: string;
  divider: string;
  qrBg: string;
  qrBorder: string;
  footerBg: string;
  footerText: string;
  phoneFrame: string;
  phoneRim: string;
  iconBg: string;
}

export function getAppSlidePalette(theme: PosterThemeMode): AppSlidePalette {
  if (theme === 'emerald') {
    return {
      bg: '#062B1F',
      bgInner: '#031B13',
      borderOuter: '#D9AE4E',
      borderInner: 'rgba(217, 174, 78, 0.42)',
      gold: '#E3B954',
      accent: '#E3B954',
      heading: '#FAF6EC',
      body: '#E2ECE7',
      muted: '#AFC5B9',
      divider: 'rgba(217, 174, 78, 0.3)',
      qrBg: '#FFFFFF',
      qrBorder: '#D9AE4E',
      footerBg: '#041B13',
      footerText: '#FAF6EC',
      phoneFrame: '#16211D',
      phoneRim: 'rgba(227, 185, 84, 0.55)',
      iconBg: 'rgba(227, 185, 84, 0.14)',
    };
  }
  return {
    bg: '#FFFDF8',
    bgInner: '#F4EFE2',
    borderOuter: '#0B4A34',
    borderInner: '#C3942A',
    gold: '#B68416',
    accent: '#0B4A34',
    heading: '#181236',
    body: '#2E2A42',
    muted: '#57546A',
    divider: 'rgba(11, 74, 52, 0.18)',
    qrBg: '#FFFFFF',
    qrBorder: '#0B4A34',
    footerBg: '#0B4A34',
    footerText: '#FAF6EC',
    phoneFrame: '#141726',
    phoneRim: 'rgba(255, 255, 255, 0.22)',
    iconBg: 'rgba(11, 74, 52, 0.08)',
  };
}

export interface AppPromoSlideStageProps {
  slideIndex: number;
  direction?: 'next' | 'prev';
  theme?: PosterThemeMode;
  text?: PosterTextConfig;
  scale: number;
  paused?: boolean;
  dataTestId?: string;
}

/**
 * Pure 1280×720 16:9 animated Hindi slide canvas scaled cleanly via transform.
 * Reused identically inside:
 * - Android TV Presentation Mode (704×396 exact 16:9 viewport, default slide)
 * - Presentation Studio live preview card
 * - Full-screen 16:9 Presentation Slide Deck (/?slides=1 & in-app Slides tab)
 */
export const AppPromoSlideStage: React.FC<AppPromoSlideStageProps> = ({
  slideIndex,
  direction = 'next',
  theme = 'cream',
  text = DEFAULT_POSTER_TEXT,
  scale,
  paused = false,
  dataTestId = 'active-presentation-slide',
}) => {
  const safeIndex =
    ((slideIndex % APP_PROMO_SLIDE_COUNT) + APP_PROMO_SLIDE_COUNT) % APP_PROMO_SLIDE_COUNT;
  const pal = getAppSlidePalette(theme);
  const isDark = theme === 'emerald';
  const enterClass = direction === 'next' ? 'masjid-slide-enter-next' : 'masjid-slide-enter-prev';
  const animKey = `${safeIndex}-${theme}`;
  const locLine = [text.masjidLocation, text.masjidRegion].filter(Boolean).join(' · ');

  return (
    <div
      className="relative shrink-0"
      style={{
        width: Math.round(APP_SLIDE_W * scale),
        height: Math.round(APP_SLIDE_H * scale),
      }}
    >
      {/* Exact 1280 × 720 logical 16:9 Slide Canvas (scaled separately from animated inner layer) */}
      <section
        data-testid={dataTestId}
        data-slide-index={safeIndex}
        data-paused={paused ? 'true' : 'false'}
        aria-label={`स्लाइड ${safeIndex + 1} / ${APP_PROMO_SLIDE_COUNT}: ${APP_PROMO_SLIDE_META[safeIndex].label}`}
        className={`origin-top-left relative overflow-hidden ${paused ? 'masjid-slide-paused' : ''}`}
        style={{
          width: APP_SLIDE_W,
          height: APP_SLIDE_H,
          transform: `scale(${scale})`,
          fontFamily: "'Noto Sans Devanagari', sans-serif",
          background: isDark
            ? 'radial-gradient(circle at 50% 42%, #083828 0%, #062B1F 60%, #031B13 100%)'
            : 'radial-gradient(circle at 50% 42%, #FFFDF8 0%, #FBF8F1 62%, #F4EFE2 100%)',
          color: pal.heading,
        }}
      >
        {/* Outer & Inner Archival Frame */}
        <div
          className="pointer-events-none absolute"
          style={{ inset: 20, border: `2px solid ${pal.borderOuter}` }}
        />
        <div
          className="pointer-events-none absolute"
          style={{ inset: 31, border: `1px solid ${pal.borderInner}` }}
        />
        <div
          className="pointer-events-none absolute left-1/2 -translate-x-1/2"
          style={{ top: 31, width: 184, height: 3.5, backgroundColor: pal.gold }}
        />

        {/* Geometric Corner Ornaments */}
        {(
          [
            { top: 31, left: 31, rot: 0 },
            { top: 31, right: 31, rot: 90 },
            { bottom: 31, right: 31, rot: 180 },
            { bottom: 31, left: 31, rot: 270 },
          ] as const
        ).map((pos, idx) => (
          <svg
            key={idx}
            viewBox="0 0 36 36"
            width="36"
            height="36"
            aria-hidden="true"
            className="pointer-events-none absolute"
            style={{
              ...pos,
              transform: `rotate(${pos.rot}deg)`,
              color: pal.gold,
            }}
          >
            <path
              d="M1 26V1h25M5 20V5h15"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.2"
            />
            <polygon points="5,1 8.5,5 5,9 1.5,5" fill="currentColor" />
          </svg>
        ))}

        {/* Animated Inner Slide Content (never conflicts with outer transform scale) */}
        <div
          key={animKey}
          className={`relative z-10 w-full h-full flex flex-col justify-between px-[64px] pt-[50px] pb-[32px] ${enterClass}`}
        >
          {/* Top Header Bar (Slides 1–4) */}
          {safeIndex < 4 && (
            <div
              className="flex items-center justify-between pb-3.5 masjid-slide-stagger"
              style={{
                ...staggerStyle(40),
                borderBottom: `1px solid ${pal.divider}`,
              }}
            >
              <div className="flex items-center gap-3.5">
                <div
                  className="w-[56px] h-[56px] rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0"
                  style={{ border: `2px solid ${pal.gold}` }}
                >
                  <img
                    src={POSTER_LOGO_IMAGE_SRC}
                    alt="जामा मस्जिद प्रतीक"
                    referrerPolicy="no-referrer"
                    className="w-[46px] h-[46px] object-contain"
                  />
                </div>
                <div>
                  <div
                    className="text-[25px] font-extrabold leading-tight"
                    style={{ color: pal.accent }}
                  >
                    {text.masjidName}
                  </div>
                  <div className="text-[13.5px] font-semibold" style={{ color: pal.muted }}>
                    {locLine}
                  </div>
                </div>
              </div>

              {safeIndex === 0 ? (
                <p
                  className="text-[31px] font-bold leading-none"
                  style={{ fontFamily: "'Amiri', serif", color: pal.gold }}
                >
                  بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                </p>
              ) : (
                <div
                  className="text-[15px] font-bold tabular-nums tracking-wide"
                  style={{ color: pal.gold }}
                >
                  {APP_PROMO_SLIDE_META[safeIndex].label} · 0{safeIndex + 1} / 0{APP_PROMO_SLIDE_COUNT}
                </div>
              )}
            </div>
          )}

          {/* === SLIDE 1: COMPLETE 16:9 HERO SHOWCASE === */}
          {safeIndex === 0 && (
            <div className="flex-1 flex items-center justify-between gap-7 py-2">
              <div className="w-[465px] shrink-0">
                <p
                  className="text-[14.5px] font-bold masjid-slide-stagger"
                  style={{ ...staggerStyle(110), color: pal.gold }}
                >
                  {text.kicker}
                </p>
                <h1
                  className="mt-2.5 text-[33px] font-black leading-[1.26] masjid-slide-stagger"
                  style={{ ...staggerStyle(180), color: pal.heading, textWrap: 'balance' }}
                >
                  <span className="block whitespace-nowrap">{text.headlineLine1}</span>
                  <span className="block mt-1 whitespace-nowrap" style={{ color: pal.accent }}>
                    {text.headlineLine2}
                  </span>
                </h1>
                <p
                  className="mt-4 text-[16.5px] font-medium leading-[1.52] masjid-slide-stagger"
                  style={{ ...staggerStyle(260), color: pal.body }}
                >
                  {text.subheadline}
                </p>

                <div
                  className="mt-6 h-px w-full masjid-slide-hairline"
                  style={{ ...staggerStyle(340), backgroundColor: pal.divider }}
                />

                <div
                  className="mt-4 grid grid-cols-3 gap-3 masjid-slide-stagger"
                  style={staggerStyle(400)}
                >
                  {INSTALL_STEPS.map((step) => (
                    <div key={step.num}>
                      <div
                        className="text-[15px] font-extrabold tabular-nums"
                        style={{ color: pal.gold }}
                      >
                        {step.num}.
                      </div>
                      <div
                        className="text-[16px] font-extrabold leading-snug mt-0.5"
                        style={{ color: pal.heading }}
                      >
                        {step.title}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Center: Real Smartphone Preview with calm ambient float */}
              <div
                className="flex flex-col items-center shrink-0 masjid-slide-pop"
                style={staggerStyle(220)}
              >
                <div className="masjid-slide-float" data-testid="slide-phone-float">
                  <div
                    className="relative rounded-[28px] p-[6.5px]"
                    style={{
                      backgroundColor: pal.phoneFrame,
                      border: `1.5px solid ${pal.phoneRim}`,
                      boxShadow: isDark
                        ? '0 22px 46px rgba(0,0,0,0.52)'
                        : '0 16px 36px rgba(18,22,44,0.22)',
                    }}
                  >
                    <div
                      className="relative w-[198px] overflow-hidden rounded-[22px] bg-[#071426]"
                      style={{ height: 428 }}
                    >
                      <img
                        src={POSTER_PHONE_PREVIEW_SRC}
                        alt="जामा मस्जिद ऐप होम स्क्रीन"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top block"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-[6px] left-1/2 -translate-x-1/2 w-[9px] h-[9px] rounded-full bg-[#0A0E17]"
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-[13.5px] font-bold" style={{ color: pal.accent }}>
                  ऐप का वास्तविक होम स्क्रीन
                </p>
              </div>

              {/* Right: QR Code Mat with gentle ambient halo */}
              <div
                className="flex flex-col items-center shrink-0 masjid-slide-pop"
                style={staggerStyle(310)}
              >
                <div className="relative p-3">
                  <span
                    aria-hidden="true"
                    data-testid="slide-qr-halo"
                    className="masjid-slide-qr-halo pointer-events-none absolute inset-0 rounded-[26px]"
                    style={{ border: `2px solid ${pal.gold}` }}
                  />
                  <div
                    className="relative w-[292px] h-[292px] rounded-[20px] bg-white p-2 flex items-center justify-center"
                    style={{
                      border: `2px solid ${pal.qrBorder}`,
                      boxShadow: isDark
                        ? '0 18px 42px rgba(0,0,0,0.48)'
                        : '0 14px 32px rgba(24,18,54,0.14)',
                    }}
                  >
                    <img
                      src={POSTER_QR_IMAGE_SRC}
                      alt="जामा मस्जिद ऐप डाउनलोड QR कोड"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-contain block"
                    />
                  </div>
                </div>
                <div className="mt-3 text-center">
                  <div
                    className="text-[24px] font-black leading-tight"
                    style={{ color: pal.heading }}
                  >
                    QR कोड स्कैन करें
                  </div>
                  <div
                    className="text-[20px] font-extrabold leading-tight mt-0.5"
                    style={{ color: pal.accent }}
                  >
                    और ऐप डाउनलोड करें
                  </div>
                  <p className="mt-1.5 text-[13px] font-semibold" style={{ color: pal.muted }}>
                    सीधा सुरक्षित Android (.APK) · कोई साइन-इन नहीं
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* === SLIDE 2: APP FEATURES & LIVE INTERFACE === */}
          {safeIndex === 1 && (
            <div className="flex-1 flex items-center justify-between gap-14 py-3 px-6">
              <div
                className="flex flex-col items-center shrink-0 masjid-slide-pop"
                style={staggerStyle(140)}
              >
                <div className="masjid-slide-float" data-testid="slide-phone-float">
                  <div
                    className="relative rounded-[30px] p-[7px]"
                    style={{
                      backgroundColor: pal.phoneFrame,
                      border: `1.5px solid ${pal.phoneRim}`,
                      boxShadow: isDark
                        ? '0 24px 50px rgba(0,0,0,0.52)'
                        : '0 18px 38px rgba(18,22,44,0.22)',
                    }}
                  >
                    <div
                      className="relative w-[206px] overflow-hidden rounded-[23px] bg-[#071426]"
                      style={{ height: 446 }}
                    >
                      <img
                        src={POSTER_PHONE_PREVIEW_SRC}
                        alt="जामा मस्जिद ऐप इंटरफ़ेस"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top block"
                      />
                    </div>
                  </div>
                </div>
                <p className="mt-2.5 text-[14px] font-bold" style={{ color: pal.accent }}>
                  ऐप का वास्तविक होम स्क्रीन
                </p>
              </div>

              <div className="flex-1">
                <h2
                  className="text-[36px] font-black leading-tight masjid-slide-stagger"
                  style={{ ...staggerStyle(160), color: pal.heading }}
                >
                  हर ज़रूरी जानकारी, एक ही ऐप में
                </h2>
                <div className="mt-6">
                  {APP_FEATURES.map(({ title, desc, Icon }, idx) => (
                    <div
                      key={title}
                      className="flex items-start gap-4 py-4 masjid-slide-stagger"
                      style={{
                        ...staggerStyle(240 + idx * 90),
                        borderTop: idx > 0 ? `1px solid ${pal.divider}` : undefined,
                      }}
                    >
                      <div
                        className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0"
                        style={{ backgroundColor: pal.iconBg, color: pal.accent }}
                      >
                        <Icon className="w-5 h-5" strokeWidth={2.2} />
                      </div>
                      <div>
                        <h3
                          className="text-[22px] font-extrabold leading-snug"
                          style={{ color: pal.heading }}
                        >
                          {title}
                        </h3>
                        <p
                          className="text-[16px] font-medium mt-0.5 leading-snug"
                          style={{ color: pal.muted }}
                        >
                          {desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* === SLIDE 3: 3-STEP INSTALLATION GUIDE === */}
          {safeIndex === 2 && (
            <div className="flex-1 flex flex-col justify-center items-center px-6">
              <h2
                className="text-[38px] font-black text-center masjid-slide-stagger"
                style={{ ...staggerStyle(140), color: pal.heading }}
              >
                सिर्फ़ 3 आसान स्टेप्स में ऐप इंस्टॉल करें
              </h2>
              <div className="mt-10 w-full grid grid-cols-3 gap-0">
                {INSTALL_STEPS.map((step, idx) => (
                  <div
                    key={step.num}
                    className="px-8 text-center flex flex-col items-center masjid-slide-stagger"
                    style={{
                      ...staggerStyle(240 + idx * 140),
                      borderLeft: idx > 0 ? `1px solid ${pal.divider}` : undefined,
                    }}
                  >
                    <div
                      className="text-[64px] font-black leading-none tabular-nums"
                      style={{ color: pal.gold }}
                    >
                      {step.num}
                    </div>
                    <h3
                      className="mt-5 text-[27px] font-extrabold leading-tight"
                      style={{ color: pal.accent }}
                    >
                      {step.title}
                    </h3>
                    <p
                      className="mt-3 text-[18px] font-medium leading-[1.5]"
                      style={{ color: pal.body }}
                    >
                      {step.desc}
                    </p>
                  </div>
                ))}
              </div>
              <p
                className="mt-10 text-[16px] font-semibold masjid-slide-stagger"
                style={{ ...staggerStyle(660), color: pal.muted }}
              >
                कोई Google साइन-इन ज़रूरी नहीं · सीधा सुरक्षित Android (.APK)
              </p>
            </div>
          )}

          {/* === SLIDE 4: GIANT QR SCAN SLIDE === */}
          {safeIndex === 3 && (
            <div className="flex-1 flex items-center justify-center gap-16 px-8">
              <div
                className="relative p-4 shrink-0 masjid-slide-pop"
                style={staggerStyle(160)}
              >
                <span
                  aria-hidden="true"
                  data-testid="slide-qr-halo"
                  className="masjid-slide-qr-halo pointer-events-none absolute inset-0 rounded-[34px]"
                  style={{ border: `3px solid ${pal.gold}` }}
                />
                <div
                  className="relative w-[392px] h-[392px] rounded-[26px] bg-white p-2.5 flex items-center justify-center"
                  style={{
                    border: `2.5px solid ${pal.qrBorder}`,
                    boxShadow: isDark
                      ? '0 22px 54px rgba(0,0,0,0.5)'
                      : '0 16px 38px rgba(24,18,54,0.16)',
                  }}
                >
                  <img
                    src={POSTER_QR_IMAGE_SRC}
                    alt="जामा मस्जिद ऐप QR कोड"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain block"
                  />
                </div>
              </div>

              <div className="max-w-[540px]">
                <p
                  className="text-[18px] font-bold masjid-slide-stagger"
                  style={{ ...staggerStyle(220), color: pal.gold }}
                >
                  निःशुल्क डाउनलोड · कोई साइन-इन नहीं
                </p>
                <h2
                  className="mt-3 text-[52px] font-black leading-[1.16] masjid-slide-stagger"
                  style={{ ...staggerStyle(300), color: pal.heading }}
                >
                  अभी QR कोड
                  <span className="block mt-1" style={{ color: pal.accent }}>
                    स्कैन करें
                  </span>
                </h2>
                <p
                  className="mt-5 text-[22px] font-semibold leading-[1.48] masjid-slide-stagger"
                  style={{ ...staggerStyle(380), color: pal.body }}
                >
                  फ़ोन का कैमरा या Google Lens खोलें और स्क्रीन पर दिए कोड को स्कैन करें।
                </p>
                <p
                  className="mt-5 text-[16px] font-semibold masjid-slide-stagger"
                  style={{ ...staggerStyle(460), color: pal.muted }}
                >
                  Android मोबाइल के लिए सीधा सुरक्षित .APK डाउनलोड
                </p>
              </div>
            </div>
          )}

          {/* === SLIDE 5: DEDICATED MASJID TV SETUP & CONTACT SLIDE === */}
          {safeIndex === 4 && (
            <div className="flex-1 flex flex-col items-center justify-center text-center px-8">
              <p
                className="text-[36px] font-bold leading-none masjid-slide-stagger"
                style={{
                  ...staggerStyle(60),
                  fontFamily: "'Amiri', serif",
                  color: pal.gold,
                }}
              >
                بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
              </p>

              <div
                className="mt-5 w-[104px] h-[104px] rounded-full bg-white flex items-center justify-center overflow-hidden masjid-slide-pop"
                style={{
                  ...staggerStyle(140),
                  border: `3px solid ${pal.gold}`,
                  boxShadow: isDark
                    ? '0 14px 36px rgba(0,0,0,0.45)'
                    : '0 10px 26px rgba(11,74,52,0.14)',
                }}
              >
                <img
                  src={POSTER_LOGO_IMAGE_SRC}
                  alt="जामा मस्जिद प्रतीक"
                  referrerPolicy="no-referrer"
                  className="w-[88px] h-[88px] object-contain"
                />
              </div>

              <h2
                className="mt-4 text-[38px] font-black leading-tight masjid-slide-stagger"
                style={{ ...staggerStyle(220), color: pal.accent }}
              >
                {text.masjidName}
              </h2>
              <p
                className="mt-1 text-[17px] font-semibold masjid-slide-stagger"
                style={{ ...staggerStyle(270), color: pal.muted }}
              >
                {locLine}
              </p>

              <div
                className="my-6 w-[520px] h-px masjid-slide-hairline"
                style={{ ...staggerStyle(320), backgroundColor: pal.divider }}
              />

              <p
                className="text-[29px] font-extrabold leading-snug masjid-slide-stagger"
                style={{ ...staggerStyle(380), color: pal.heading }}
              >
                {text.footerLeft}
              </p>

              <div
                className="mt-5 flex items-center justify-center gap-3.5 text-[34px] font-extrabold tabular-nums masjid-slide-stagger"
                style={{ ...staggerStyle(460), color: pal.gold }}
              >
                <svg
                  viewBox="0 0 24 24"
                  width="38"
                  height="38"
                  aria-hidden="true"
                  className="shrink-0 block"
                >
                  <path d={WHATSAPP_BUBBLE_PATH} fill="#25D366" />
                  <path d={WHATSAPP_HANDSET_PATH} fill="#FFFFFF" />
                </svg>
                <span>{text.footerRight}</span>
              </div>

              {text.attribution.trim() && (
                <p
                  className="mt-3 text-[25px] font-bold masjid-slide-stagger"
                  style={{ ...staggerStyle(540), color: pal.body }}
                >
                  {text.attribution.trim()}
                </p>
              )}

              <p
                className="mt-6 text-[16px] font-semibold masjid-slide-stagger"
                style={{ ...staggerStyle(620), color: pal.muted }}
              >
                जज़ाकल्लाह खैर
              </p>
            </div>
          )}

          {/* Bottom Green Contact Band (Slides 1–4) */}
          {safeIndex < 4 && (
            <footer
              className="-mx-[33px] px-8 h-[66px] flex items-center justify-between masjid-slide-stagger"
              style={{
                ...staggerStyle(460),
                backgroundColor: pal.footerBg,
                borderTop: `2.5px solid ${pal.gold}`,
              }}
            >
              <p className="text-[18.5px] font-extrabold" style={{ color: '#FAF6EC' }}>
                {text.footerLeft}
              </p>
              <div className="flex items-center gap-3 text-[17px] font-bold tabular-nums shrink-0">
                <span className="inline-flex items-center gap-2" style={{ color: '#E3B954' }}>
                  <svg
                    viewBox="0 0 24 24"
                    width="20"
                    height="20"
                    aria-hidden="true"
                    className="shrink-0 block"
                  >
                    <path d={WHATSAPP_BUBBLE_PATH} fill="#25D366" />
                    <path d={WHATSAPP_HANDSET_PATH} fill="#FFFFFF" />
                  </svg>
                  <span>{text.footerRight}</span>
                </span>
                {text.attribution.trim() && (
                  <>
                    <span aria-hidden="true" style={{ color: 'rgba(227, 185, 84, 0.65)' }}>
                      ·
                    </span>
                    <span style={{ color: '#FAF6EC' }}>{text.attribution.trim()}</span>
                  </>
                )}
              </div>
            </footer>
          )}
        </div>
      </section>
    </div>
  );
};
