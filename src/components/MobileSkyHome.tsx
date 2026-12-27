import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  BatteryCharging,
  BellRing,
  ChevronDown,
  Delete,
  Lock,
  ShieldCheck,
  Smartphone,
  Volume2,
} from 'lucide-react';
import { MasjidLineArtEmblem } from './MasjidLineArtEmblem';
import { InteractiveCalendar } from './InteractiveCalendar';
import {
  fmt12,
  formatSecondsToHMS,
  getIstDateKey,
  getRamadanAndIslamicEventsCompanion,
  scheduleNativeClosedAppAlert,
  type MasjidConfig,
  type MobileSehriIftarState,
  type PrayerTime,
  type SehriIftarNotificationPrefs,
  type UserReminderPrefs,
  type WeatherData,
} from '../utils/prayerLogic';
import { getIstWallClockNoonDate } from '../utils/calendarLogic';
import {
  computeMobilePrayerArcWindow,
  computeRozaProgressPct,
  computeSkyAtmosphereState,
  computeUrgentSpotlight,
  formatShortCityLabel,
  formatTime12FromHHMM,
  formatTime12FromMinutes,
  getMobileWeatherDescription,
} from '../utils/mobileSkyLogic';
import type { BackgroundAlertReadiness, DeviceBrandInfo } from '../utils/mobileNotificationHelper';
import {
  useAnimatedPresence,
  useStickySnapshot,
  useSwipeToDismissSheet,
} from '../utils/mobileTransitions';

export type MobileHomeSheetType = 'islamic_dates' | 'alerts' | 'admin' | null;

export interface MobileSkyHomeProps {
  cfg: MasjidConfig;
  activeMasjidId: string;
  isStandaloneMobile: boolean;
  liveDate: Date;
  nowSec: number;
  isFriday: boolean;
  isJumahActiveFriday: boolean;
  pubCurIndex: number;
  pubNxtIndex: number;
  hijriText: string;
  weather: WeatherData | null;
  logoSrc: string;
  mobileSehriIftarState: MobileSehriIftarState;
  publicNextEvent: {
    prayer: PrayerTime;
    seconds: number;
    type: 'ATHAN' | 'JAMAAT';
    timeStr: string;
  };
  reminderPrefs: UserReminderPrefs;
  sehriIftarPrefs: SehriIftarNotificationPrefs;
  onToggleMasterAlerts: () => void;
  onOpenSehriIftarSheet: () => void;
  onOpenWorkspaceModal: (tab?: 'switch' | 'create' | 'access') => void;
  // Native Android closed-app alert props
  isNativeAndroidApk: boolean;
  deviceBrandInfo: DeviceBrandInfo;
  batteryOptIgnored: boolean | null;
  bgAlertReadiness: BackgroundAlertReadiness;
  showOptionalAlertTroubleshooting: boolean;
  onToggleOptionalTroubleshooting: () => void;
  onRefreshNativeAlertStatus: () => void;
  showToast: (msg: string) => void;
  // Active bottom sheet state (syncs with unauthViewMode in MobileSettingsWeb)
  activeSheet: MobileHomeSheetType;
  onChangeActiveSheet: (sheet: MobileHomeSheetType) => void;
  // Admin Login & Access Key verification props
  isOwnerGoogleVerified: boolean;
  isOwnerOnlyVerified?: boolean;
  verifiedAdminUnlockLabel?: string;
  onOwnerGoogleUnlock: () => void;
  signedInUser?: {
    email: string;
    displayName: string;
    photoURL?: string;
    isApkSession?: boolean;
  } | null;
  activeDelegatedKeyLabel?: string | null;
  googleAuthBusy?: boolean;
  apkAuthPendingUrl?: string | null;
  googleAuthError?: string | null;
  onSignInWithGoogle?: () => Promise<void>;
  onCancelApkAuth?: () => void;
  onSignOutAdmin?: () => Promise<void>;
  onVerifyAccessKey?: (rawKey: string) => Promise<{ ok: boolean; message: string }>;
  // Legacy PIN props retained for backward compatibility with callers
  pinDigits?: string[];
  pinError?: string | null;
  pinBoxRefs?: React.MutableRefObject<(HTMLInputElement | null)[]>;
  onBoxChange?: (idx: number, rawVal: string) => void;
  onBoxKeyDown?: (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => void;
  onPinDigit?: (digit: string) => void;
  onPinBackspace?: () => void;
  onPinClear?: () => void;
  onVerifyPin?: (candidate: string) => void;
  showForgotPassword?: boolean;
  onSetShowForgotPassword?: (show: boolean) => void;
  recoveryEmail?: string;
  onChangeRecoveryEmail?: (email: string) => void;
  isSendingReset?: boolean;
  forgotFeedback?: { type: 'success' | 'error'; message: string } | null;
  onSendPasswordReset?: () => Promise<void>;
  canSetNewPinFromReset?: boolean;
  onGoogleVerifyReset?: () => Promise<void>;
  resetPinValue?: string;
  onChangeResetPinValue?: (val: string) => void;
  onSaveResetPin?: () => void;
}

const STARFIELD_COORDS = [
  { cx: 48, cy: 44, r: 1.4, delay: '0s' },
  { cx: 96, cy: 28, r: 1.8, delay: '0.5s' },
  { cx: 155, cy: 52, r: 1.2, delay: '1.1s' },
  { cx: 242, cy: 34, r: 1.6, delay: '0.3s' },
  { cx: 312, cy: 48, r: 1.3, delay: '1.5s' },
  { cx: 356, cy: 84, r: 1.7, delay: '0.8s' },
  { cx: 72, cy: 96, r: 1.2, delay: '1.9s' },
  { cx: 288, cy: 102, r: 1.4, delay: '0.6s' },
];

export const MobileSkyHome: React.FC<MobileSkyHomeProps> = ({
  cfg,
  isStandaloneMobile,
  liveDate,
  nowSec,
  isFriday,
  isJumahActiveFriday,
  pubCurIndex,
  pubNxtIndex,
  hijriText,
  weather,
  logoSrc,
  mobileSehriIftarState,
  publicNextEvent,
  reminderPrefs,
  sehriIftarPrefs,
  onToggleMasterAlerts,
  onOpenSehriIftarSheet,
  isNativeAndroidApk,
  deviceBrandInfo,
  batteryOptIgnored,
  bgAlertReadiness,
  showOptionalAlertTroubleshooting,
  onToggleOptionalTroubleshooting,
  onRefreshNativeAlertStatus,
  showToast,
  activeSheet,
  onChangeActiveSheet,
  pinDigits = ['', '', '', ''],
  pinError = null,
  pinBoxRefs,
  onBoxChange,
  onBoxKeyDown,
  onPinDigit,
  onPinBackspace,
  onPinClear,
  onVerifyPin,
}) => {
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const [logoFailed, setLogoFailed] = useState(false);

  const nowMinutes = Math.floor(nowSec / 60);
  const sky = useMemo(
    () => computeSkyAtmosphereState(nowMinutes, cfg.sunrise, cfg.sunset),
    [nowMinutes, cfg.sunrise, cfg.sunset]
  );

  const prayerArc = useMemo(
    () => computeMobilePrayerArcWindow(cfg, nowSec, isFriday),
    [cfg, nowSec, isFriday]
  );

  const urgentSpotlight = useMemo(
    () =>
      computeUrgentSpotlight({
        sehriState: mobileSehriIftarState,
        nextPrayerNameHi: publicNextEvent.prayer.name,
        nextPrayerEn: publicNextEvent.prayer.en,
        nextPrayerType: publicNextEvent.type,
        nextPrayerTimeHHMM: publicNextEvent.timeStr,
        nextPrayerSec: publicNextEvent.seconds,
      }),
    [mobileSehriIftarState, publicNextEvent]
  );

  const rozaProgressPct = useMemo(
    () =>
      computeRozaProgressPct(
        nowSec,
        mobileSehriIftarState.sehri.targetHHMM,
        mobileSehriIftarState.iftar.targetHHMM
      ),
    [nowSec, mobileSehriIftarState.sehri.targetHHMM, mobileSehriIftarState.iftar.targetHHMM]
  );

  const featureSheetRef = useRef<HTMLDivElement | null>(null);
  const featureSheetActive = activeSheet === 'islamic_dates' || activeSheet === 'alerts';
  const featurePresence = useAnimatedPresence(featureSheetActive, 280);
  const adminPresence = useAnimatedPresence(activeSheet === 'admin', 290);
  const displayFeatureSheet = useStickySnapshot<'islamic_dates' | 'alerts'>(
    featureSheetActive ? activeSheet : null
  );
  const featureSwipe = useSwipeToDismissSheet({
    isOpen: featureSheetActive,
    onClose: () => onChangeActiveSheet(null),
    scrollContainerRef: featureSheetRef,
  });

  const activeDockIndex =
    activeSheet === 'islamic_dates'
      ? 1
      : activeSheet === 'alerts'
      ? 2
      : activeSheet === 'admin'
      ? 3
      : 0;

  const istTodayIso = useMemo(() => getIstDateKey(liveDate), [liveDate]);

  const ramadanCompanion = useMemo(
    () =>
      displayFeatureSheet === 'islamic_dates'
        ? getRamadanAndIslamicEventsCompanion(getIstWallClockNoonDate(liveDate), cfg.hijriOffset)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [displayFeatureSheet, istTodayIso, cfg.hijriOffset]
  );

  const isNight = sky.isNight;
  const isGolden = sky.isGolden;

  const skyGradient = isNight
    ? 'linear-gradient(180deg, #060B19 0%, #102045 58%, rgba(9, 17, 30, 0) 100%)'
    : isGolden
    ? 'linear-gradient(180deg, #1E4E8C 0%, #DF864C 58%, rgba(244, 240, 236, 0) 100%)'
    : 'linear-gradient(180deg, #1767B4 0%, #4EA2DE 58%, rgba(232, 243, 252, 0) 100%)';

  const phoneAmbientBackdrop = isNight
    ? 'radial-gradient(circle at 16% 52%, rgba(37, 99, 235, 0.28), transparent 48%), radial-gradient(circle at 86% 74%, rgba(16, 185, 129, 0.2), transparent 46%), radial-gradient(circle at 50% 96%, rgba(56, 189, 248, 0.16), transparent 44%), linear-gradient(180deg, #060B19 0%, #0C1830 52%, #07101F 100%)'
    : isGolden
    ? 'radial-gradient(circle at 18% 54%, rgba(251, 146, 60, 0.28), transparent 50%), radial-gradient(circle at 84% 78%, rgba(56, 189, 248, 0.26), transparent 50%), radial-gradient(circle at 50% 96%, rgba(245, 158, 11, 0.18), transparent 45%), linear-gradient(180deg, #E8F0F8 0%, #F6ECE4 54%, #E8F1FA 100%)'
    : 'radial-gradient(circle at 14% 52%, rgba(56, 189, 248, 0.3), transparent 50%), radial-gradient(circle at 86% 76%, rgba(52, 211, 153, 0.22), transparent 48%), radial-gradient(circle at 48% 96%, rgba(96, 165, 250, 0.22), transparent 45%), linear-gradient(180deg, #DDF0FD 0%, #EEF6FC 54%, #E2EFFB 100%)';

  const displayTemp =
    weather && typeof weather.temp === 'number'
      ? `${Math.round(weather.temp)}°`
      : isNight
      ? '13°'
      : isGolden
      ? '16°'
      : '18°';

  const displayWeatherDesc = getMobileWeatherDescription(
    weather?.weatherCode,
    isNight,
    isGolden
  );

  const istDateLabel = useMemo(() => {
    try {
      return new Intl.DateTimeFormat('en-US', {
        timeZone: 'Asia/Kolkata',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(liveDate);
    } catch {
      return liveDate.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });
    }
  }, [liveDate]);

  const shortCityLabel = useMemo(() => formatShortCityLabel(cfg), [cfg]);

  const rozaAlertButtonLabel = useMemo(() => {
    if (!reminderPrefs.enabled || (!sehriIftarPrefs.sehriEnabled && !sehriIftarPrefs.iftarEnabled)) {
      return 'बंद';
    }
    const sPart = sehriIftarPrefs.sehriEnabled ? `${sehriIftarPrefs.sehriAdvanceMin}` : '0';
    const iPart = sehriIftarPrefs.iftarEnabled ? `${sehriIftarPrefs.iftarAdvanceMin}` : '0';
    return `${sPart}/${iPart}m`;
  }, [
    reminderPrefs.enabled,
    sehriIftarPrefs.sehriEnabled,
    sehriIftarPrefs.sehriAdvanceMin,
    sehriIftarPrefs.iftarEnabled,
    sehriIftarPrefs.iftarAdvanceMin,
  ]);

  const scrollToHome = () => {
    onChangeActiveSheet(null);
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    } else if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const nextPrayerTime12 = formatTime12FromHHMM(publicNextEvent.timeStr);
  const sehriTime12 = formatTime12FromHHMM(mobileSehriIftarState.sehri.targetHHMM);
  const iftarTime12 = formatTime12FromHHMM(mobileSehriIftarState.iftar.targetHHMM);

  const isSehriNextBadge = mobileSehriIftarState.activeEvent === 'SEHRI';
  const noticeDateMatch = (cfg.annText || '').match(/\b\d{1,2}\/\d{1,2}\/\d{4}\b/);
  const noticeDateBadge = noticeDateMatch ? noticeDateMatch[0] : istDateLabel;

  const wrapperClass = isStandaloneMobile
    ? 'relative w-full max-w-[440px] mx-auto min-h-[100dvh] flex flex-col transition-colors duration-700 shadow-2xl overflow-x-clip'
    : 'relative w-full max-w-[440px] mx-auto my-5 rounded-[36px] border border-white/15 h-[820px] max-h-[86vh] overflow-hidden flex flex-col transition-colors duration-700 shadow-[0_28px_70px_rgba(0,0,0,0.6)]';

  const scrollClass = isStandaloneMobile
    ? 'flex-1 relative pb-24'
    : 'flex-1 overflow-y-auto mobile-no-scrollbar relative pb-24';

  const dockPositionClass = isStandaloneMobile
    ? 'fixed bottom-[calc(10px+env(safe-area-inset-bottom,0px))] left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[416px]'
    : 'absolute bottom-3 left-3 right-3';

  const sheetOverlayPositionClass = isStandaloneMobile ? 'fixed inset-0' : 'absolute inset-0';

  return (
    <div
      className={
        isStandaloneMobile
          ? 'min-h-[100dvh] w-full flex justify-center bg-[#080C16]'
          : 'w-full flex justify-center px-3 py-2 bg-[#080C16]'
      }
      style={{
        fontFamily:
          '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Noto Sans Devanagari", sans-serif',
      }}
    >
      <div
        id="phone-screen"
        data-testid="mobile-sky-home"
        data-theme-mode={isNight ? 'night' : isGolden ? 'golden' : 'day'}
        data-glass-style="apple-liquid-glass"
        className={`${wrapperClass} mobile-app-shell`}
        style={{ background: phoneAmbientBackdrop }}
      >
        {/* SCROLLABLE APP CONTENT */}
        <div
          ref={scrollContainerRef}
          id="app-scroll"
          className={`${scrollClass} mobile-bg-depth-scale ${
            featurePresence.isEntered ? 'scale-[0.972] rounded-[28px] overflow-hidden' : ''
          }`}
        >
          {/* ===============================================================
              1. ATMOSPHERIC SKY HERO (Day/Night Sky + Prayer Progress Arc)
          ================================================================ */}
          <div
            id="sky-hero"
            data-testid="mobile-sky-hero"
            className="relative pt-6 pb-16 px-4 transition-all duration-700 overflow-hidden"
            style={{ background: skyGradient }}
          >
            {/* Starfield Layer (Night) */}
            <svg
              id="starfield-svg"
              aria-hidden="true"
              className={`absolute inset-0 w-full h-[280px] pointer-events-none transition-opacity duration-700 ${
                isNight ? 'opacity-100' : 'opacity-0'
              }`}
              viewBox="0 0 400 280"
              fill="none"
            >
              {STARFIELD_COORDS.map((star, i) => (
                <circle
                  key={i}
                  cx={star.cx}
                  cy={star.cy}
                  r={star.r}
                  fill="#FFFFFF"
                  className="mobile-star-twinkle"
                  style={{ animationDelay: star.delay }}
                />
              ))}
            </svg>

            {/* Moving Celestial Sun / Moon Orb in Upper Sky */}
            <div
              id="celestial-body"
              aria-hidden="true"
              className="absolute pointer-events-none z-0 transition-all duration-1000 ease-out"
              style={{
                left: `${sky.skyOrbX.toFixed(1)}px`,
                top: `${sky.skyOrbY.toFixed(1)}px`,
              }}
            >
              {!isNight ? (
                <>
                  <div
                    id="sun-beam"
                    className="w-[210px] h-[95px] origin-left blur-2xl opacity-55 transition-transform duration-1000"
                    style={{
                      background: 'linear-gradient(90deg, rgba(255,222,115,0.85), transparent)',
                      transform: `rotate(${sky.sunBeamRotateDeg.toFixed(1)}deg)`,
                    }}
                  />
                  <div
                    id="sun-orb"
                    className="absolute -top-2 left-2 w-[54px] h-[54px] rounded-full opacity-70 shadow-[0_0_38px_rgba(255,204,77,0.85)]"
                    style={{
                      background:
                        'radial-gradient(circle at 35% 35%, #FFF4B8, #FFB72B 70%, #F59E0B 100%)',
                    }}
                  />
                </>
              ) : (
                <div
                  id="moon-orb"
                  className="absolute -top-2 left-2 w-[48px] h-[48px] rounded-full opacity-45 bg-slate-100/90 shadow-[0_0_28px_rgba(186,230,253,0.65)] flex items-center justify-center"
                >
                  <div className="w-[36px] h-[36px] rounded-full bg-[#0E1832] translate-x-2.5 -translate-y-1.5" />
                </div>
              )}
            </div>

            {/* TOP HEADER BAR */}
            <div className="relative z-10 flex items-center gap-3 mt-0.5 mobile-animate-enter">
              <div className="w-14 h-14 flex items-center justify-center text-amber-300 shrink-0">
                {!logoFailed ? (
                  <img
                    src={logoSrc}
                    alt="Masjid Logo"
                    data-testid="public-header-logo"
                    onError={() => setLogoFailed(true)}
                    className="w-14 h-14 object-contain drop-shadow-[0_3px_10px_rgba(0,0,0,0.45)]"
                  />
                ) : (
                  <svg width="42" height="42" viewBox="0 0 64 64" fill="none">
                    <path
                      d="M16 48V34C16 24 32 16 32 16C32 16 48 24 48 34V48H16Z"
                      fill="currentColor"
                      fillOpacity="0.3"
                      stroke="currentColor"
                      strokeWidth="3"
                    />
                    <rect x="10" y="22" width="4" height="26" rx="1.5" fill="currentColor" />
                    <rect x="50" y="22" width="4" height="26" rx="1.5" fill="currentColor" />
                    <path
                      d="M32 8V15"
                      stroke="currentColor"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  </svg>
                )}
              </div>
              <div className="min-w-0 flex-1 text-white">
                <h1 className="text-[15px] font-extrabold leading-snug truncate drop-shadow-[0_1px_4px_rgba(0,0,0,0.65)]">
                  {cfg.masjid || 'Jama Masjid Kodwatand, Lalpania'}
                </h1>
                <div className="text-[10.5px] font-medium text-white/95 truncate mt-0.5 drop-shadow-[0_1px_3px_rgba(0,0,0,0.65)]">
                  {hijriText} • {cfg.masjidAddr || 'Bokaro, Jharkhand'}
                </div>
              </div>
            </div>

            {/* ALIGNED 3-COLUMN METRICS ROW: WEATHER | BIG CLOCK + PRAYER NAME | DATE */}
            <div className="relative z-10 flex items-center justify-between text-white mt-3.5 px-0.5 gap-2 mobile-animate-enter">
              {/* Left: Live Temperature */}
              <div className="w-[78px] shrink-0">
                <div
                  id="weather-temp"
                  className="text-[32px] font-extrabold leading-none tracking-tight tabular-nums drop-shadow-sm"
                >
                  {displayTemp}
                </div>
                <div
                  id="weather-desc"
                  className="text-[10.5px] font-semibold text-white/90 mt-1 truncate"
                >
                  {displayWeatherDesc}
                </div>
              </div>

              {/* Center: Current Live IST Clock + Enlarged Active Prayer Window Name */}
              <div className="flex-1 text-center min-w-0">
                <div
                  id="hero-live-clock"
                  className="text-[22px] font-black tabular-nums tracking-tight leading-none text-white whitespace-nowrap drop-shadow-sm"
                >
                  {formatTime12FromMinutes(nowMinutes)}
                </div>
                <div
                  id="hero-arc-prayer-name"
                  className="text-[21px] font-black text-amber-200 leading-[1.45] pt-0.5 whitespace-nowrap drop-shadow-sm"
                >
                  {prayerArc.hi}
                </div>
              </div>

              {/* Right: Date & Location */}
              <div className="w-[84px] shrink-0 text-right">
                <div
                  id="hero-date-label"
                  className="text-[11.5px] font-bold leading-tight whitespace-nowrap"
                >
                  {istDateLabel}
                </div>
                <div className="text-[10px] font-medium text-white/85 mt-1 truncate">
                  {shortCityLabel}
                </div>
              </div>
            </div>

            {/* PRAYER-BASED PROGRESS BELL-CURVE & START / END ENDPOINT PILLS */}
            <div className="relative z-10 mt-1">
              <svg className="w-full h-[96px] overflow-visible" viewBox="0 0 380 96" fill="none">
                <path
                  d="M 24 82 C 95 82, 112 10, 190 10 C 268 10, 285 82, 356 82"
                  stroke="rgba(255,255,255,0.42)"
                  strokeWidth="2"
                  strokeDasharray="5 6"
                  strokeLinecap="round"
                  className="mobile-curve-dash-flow"
                />
                <path
                  id="prayer-progress-arc"
                  d="M 24 82 C 95 82, 112 10, 190 10 C 268 10, 285 82, 356 82"
                  stroke="#FDE68A"
                  strokeWidth="3"
                  strokeLinecap="round"
                  pathLength={100}
                  strokeDasharray={100}
                  strokeDashoffset={(100 - prayerArc.progress * 100).toFixed(2)}
                />
                <g
                  id="curve-orb-group"
                  transform={`translate(${prayerArc.orbPoint.x.toFixed(1)}, ${prayerArc.orbPoint.y.toFixed(1)})`}
                >
                  <circle cx="0" cy="0" r="13" fill="rgba(253,230,138,0.28)" />
                  <circle cx="0" cy="0" r="8" fill="#FDE68A" stroke="#FFFFFF" strokeWidth="2.2" />
                </g>
              </svg>

              {/* Dynamic Prayer Start & Next Prayer End Liquid Glass Capsules at Curve Base */}
              <div className="flex items-center justify-between -mt-2 px-0.5 gap-2">
                <div
                  id="prayer-start-pill"
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-2xl transition-colors duration-500 ${
                    isNight
                      ? 'apple-liquid-glass-pill-dark text-slate-50'
                      : 'apple-liquid-glass-pill text-slate-900'
                  }`}
                >
                  <span className="w-5 h-5 rounded-lg bg-emerald-500/20 flex items-center justify-center text-[11px] shrink-0">
                    🕌
                  </span>
                  <div>
                    <div className="text-[9.5px] font-black uppercase tracking-wider opacity-80 leading-[1.35]">
                      शुरू • {prayerArc.hi}
                    </div>
                    <div className="text-[12px] font-black tabular-nums leading-tight mt-0.5">
                      {prayerArc.startStr}
                    </div>
                  </div>
                </div>

                <div
                  id="prayer-end-pill"
                  className={`flex items-center gap-2 px-2.5 py-1.5 rounded-2xl transition-colors duration-500 ${
                    isNight
                      ? 'apple-liquid-glass-pill-dark text-slate-50'
                      : 'apple-liquid-glass-pill text-slate-900'
                  }`}
                >
                  <span className="w-5 h-5 rounded-lg bg-amber-500/20 flex items-center justify-center text-[11px] shrink-0">
                    ⏳
                  </span>
                  <div className="text-right">
                    <div className="text-[9.5px] font-black uppercase tracking-wider opacity-80 leading-[1.35]">
                      आख़िरी • {prayerArc.nextLabel}
                    </div>
                    <div className="text-[12px] font-black tabular-nums leading-tight mt-0.5">
                      {prayerArc.endStr}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ===============================================================
              2. LAST 10-MINUTE URGENT NOTIFIER SPOTLIGHT CARD
          ================================================================ */}
          {urgentSpotlight && (
            <div
              id="urgent-spotlight-wrapper"
              data-testid="mobile-urgent-spotlight"
              className="relative z-30 -mt-11 px-3.5 mb-2.5 mobile-animate-enter"
            >
              <div
                id="urgent-spotlight-card"
                className={`mobile-urgent-spotlight rounded-[26px] p-4 border-2 backdrop-blur-2xl relative overflow-hidden ${
                  isNight ? 'apple-liquid-sheen-dark' : 'apple-liquid-sheen'
                }`}
                style={{
                  background: isNight ? urgentSpotlight.bgDark : urgentSpotlight.bgLight,
                  borderColor: urgentSpotlight.accent,
                  color: isNight ? '#F8FAFC' : '#0F172A',
                }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black tracking-wider uppercase shadow-sm"
                    style={{
                      background: `${urgentSpotlight.accent}26`,
                      color: isNight ? urgentSpotlight.accent : '#0F172A',
                    }}
                  >
                    <span className="w-2 h-2 rounded-full bg-current mobile-live-dot" />
                    <span>{urgentSpotlight.badge}</span>
                  </div>
                  <span
                    className="text-[12px] font-black tabular-nums"
                    style={{ color: urgentSpotlight.accent }}
                  >
                    {urgentSpotlight.timeStr}
                  </span>
                </div>

                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="text-[24px] font-black leading-[1.4] pt-0.5 tracking-tight">
                      {urgentSpotlight.title}
                    </div>
                    <div className="text-[11.5px] font-bold opacity-85 mt-0.5">
                      {urgentSpotlight.subtitle}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <div
                      className="text-[46px] font-black tabular-nums leading-none tracking-tight"
                      style={{ color: urgentSpotlight.accent }}
                    >
                      {urgentSpotlight.mmss}
                    </div>
                    <div className="text-[9.5px] font-extrabold tracking-[0.2em] uppercase opacity-75 mt-1">
                      MIN : SEC
                    </div>
                  </div>
                </div>

                <div className="w-full h-2 rounded-full bg-black/15 mt-2.5 overflow-hidden p-[1px]">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${urgentSpotlight.pct}%`,
                      background: urgentSpotlight.accent,
                    }}
                  />
                </div>

                <div className="mt-2 text-[11px] font-extrabold flex items-center justify-between gap-2">
                  <span className="truncate">{urgentSpotlight.note}</span>
                  <span className="tabular-nums opacity-80 shrink-0">{urgentSpotlight.pct}%</span>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              3. STANDARD OVERLAPPING TWIN LIQUID GLASS CARDS (Next Prayer + Sehri & Iftar)
          ================================================================ */}
          <div
            id="standard-twin-cards"
            className={`relative z-20 ${
              urgentSpotlight ? 'mt-0' : '-mt-11'
            } px-3.5 grid grid-cols-2 gap-2.5 items-stretch mobile-animate-enter`}
          >
            {/* Left Card: Next Prayer (Apple Liquid Glass) */}
            <div
              id="card-next-prayer"
              className={`mobile-spring-card rounded-[26px] p-3.5 flex flex-col justify-between overflow-hidden ${
                isNight
                  ? 'apple-liquid-glass-dark apple-liquid-sheen-dark'
                  : 'apple-liquid-glass apple-liquid-sheen'
              }`}
            >
              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 text-[9.5px] font-extrabold tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-500 mobile-live-dot" />
                  <span>अगली नमाज़ • NEXT</span>
                </div>
                <div className="mt-2 space-y-0.5">
                  <div
                    data-testid="next-prayer-name"
                    className={`text-[22px] font-black leading-[1.45] pt-0.5 whitespace-nowrap ${
                      isNight ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {publicNextEvent.prayer.name}
                  </div>
                  <div className="text-[14px] font-extrabold text-amber-500 tabular-nums whitespace-nowrap leading-[1.25] tracking-tight">
                    {publicNextEvent.type === 'ATHAN' ? 'अज़ान' : 'जमात'} {nextPrayerTime12}
                  </div>
                </div>
              </div>

              <div
                className={`mt-3 pt-2 border-t ${
                  isNight ? 'border-white/10' : 'border-slate-900/10'
                }`}
              >
                <div
                  className={`text-[10.5px] font-bold ${
                    isNight ? 'text-slate-300' : 'text-slate-600'
                  }`}
                >
                  बाक़ी वक़्त (Remaining)
                </div>
                <div
                  id="next-countdown"
                  data-testid="public-remaining-time"
                  className="text-[24px] font-black tabular-nums text-emerald-500 leading-tight mt-0.5"
                >
                  {formatSecondsToHMS(publicNextEvent.seconds)}
                </div>
              </div>
            </div>

            {/* Right Card: Enlarged Sehri & Iftar Card (Apple Liquid Glass) */}
            <div
              id="card-roza"
              data-testid="mobile-roza-card"
              className={`mobile-spring-card rounded-[26px] p-3.5 flex flex-col justify-between relative ${
                isNight
                  ? 'apple-liquid-glass-dark apple-liquid-sheen-dark'
                  : 'apple-liquid-glass apple-liquid-sheen'
              }`}
              style={{
                borderColor: isNight
                  ? 'rgba(251, 191, 36, 0.45)'
                  : 'rgba(251, 191, 36, 0.65)',
              }}
            >
              <div className="absolute -top-2.5 right-3 z-10 px-2.5 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9.5px] font-black shadow-sm">
                अगला • {isSehriNextBadge ? 'SEHRI' : 'IFTAR'}
              </div>

              <div className="flex items-center justify-between gap-1 mt-0.5">
                <span
                  className={`text-[12.5px] min-[410px]:text-[14px] font-black leading-tight whitespace-nowrap ${
                    isNight ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  सेहरी व इफ़्तार
                </span>
                <button
                  type="button"
                  data-testid="sehri-iftar-alerts-btn"
                  onClick={onOpenSehriIftarSheet}
                  className={`px-1.5 py-0.5 rounded-lg text-[9px] font-extrabold shrink-0 whitespace-nowrap cursor-pointer touch-manipulation ${
                    isNight
                      ? 'bg-white/10 text-amber-300 hover:bg-white/15'
                      : 'bg-slate-900/10 text-slate-700 hover:bg-slate-900/15'
                  }`}
                >
                  🔔 {rozaAlertButtonLabel}
                </button>
              </div>

              <div className="mt-2 space-y-2">
                {/* Sehri Row */}
                <div className="flex items-center justify-between gap-1">
                  <div className="min-w-0">
                    <div
                      className={`text-[12px] font-extrabold leading-[1.35] whitespace-nowrap ${
                        isNight ? 'text-slate-300' : 'text-slate-600'
                      }`}
                    >
                      सेहरी आख़िरी
                    </div>
                    <div className="text-[10.5px] font-extrabold tabular-nums text-sky-500 leading-tight mt-0.5">
                      बाक़ी {formatSecondsToHMS(mobileSehriIftarState.sehri.remainingSecs)}
                    </div>
                  </div>
                  <span
                    className={`text-[14px] font-black tabular-nums whitespace-nowrap ${
                      isNight ? 'text-white' : 'text-slate-900'
                    }`}
                  >
                    {sehriTime12}
                  </span>
                </div>

                {/* Iftar Row */}
                <div
                  className={`flex items-center justify-between gap-1 pt-1.5 border-t ${
                    isNight ? 'border-white/10' : 'border-slate-900/10'
                  }`}
                >
                  <div className="min-w-0">
                    <div
                      className={`text-[12px] font-extrabold leading-[1.35] whitespace-nowrap ${
                        isNight ? 'text-amber-300' : 'text-amber-700'
                      }`}
                    >
                      {mobileSehriIftarState.iftar.isNextDayTarget ? 'इफ़्तार कल' : 'इफ़्तार आज'}
                    </div>
                    <div className="text-[10.5px] font-extrabold tabular-nums text-amber-500 leading-tight mt-0.5">
                      बाक़ी {formatSecondsToHMS(mobileSehriIftarState.iftar.remainingSecs)}
                    </div>
                  </div>
                  <span className="text-[14px] font-black tabular-nums text-amber-500 whitespace-nowrap">
                    {iftarTime12}
                  </span>
                </div>
              </div>

              <div
                className={`w-full h-1.5 rounded-full mt-2 overflow-hidden ${
                  isNight ? 'bg-slate-700/80' : 'bg-slate-200'
                }`}
              >
                <div
                  className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-amber-400 transition-all duration-700"
                  style={{ width: `${rozaProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          {/* ===============================================================
              4. LIQUID GLASS BOTTOM SHEET (6-Prayer Live Schedule + Masjid Notice)
          ================================================================ */}
          <div
            id="bottom-sheet"
            className={`relative z-10 mt-3 px-3.5 pt-3.5 pb-5 rounded-t-[32px] transition-colors duration-500 ${
              isNight ? 'apple-liquid-glass-sheet-dark' : 'apple-liquid-glass-sheet'
            }`}
          >
            {/* Section Header */}
            <div className="flex items-center justify-between px-1 mb-2.5 gap-2">
              <div
                className={`text-[12.5px] font-black tracking-tight truncate ${
                  isNight ? 'text-amber-300' : 'text-slate-900'
                }`}
              >
                🕌 नमाज़ के औक़ात • LIVE SCHEDULE
              </div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 text-[10px] font-extrabold shrink-0 backdrop-blur-md border border-emerald-500/20">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 mobile-live-dot" />
                <span>Firebase Sync</span>
              </div>
            </div>

            {/* 6-CARD LIQUID GLASS PRAYER GRID */}
            <div id="prayer-grid" className="grid grid-cols-2 gap-2.5">
              {cfg.prayers.map((p, idx) => {
                const isDhuhrFriday = isJumahActiveFriday && idx === 1;
                const isNext = !isDhuhrFriday && idx === pubNxtIndex;
                const isCurrentWindow = !isDhuhrFriday && idx === pubCurIndex;
                const a12 = fmt12(p.adhan);
                const j12 = fmt12(p.jamaat);

                const cardGlassClass = isNight
                  ? 'apple-liquid-glass-dark apple-liquid-sheen-dark'
                  : 'apple-liquid-glass apple-liquid-sheen';

                const cardCustomStyle: React.CSSProperties = isNext
                  ? {
                      background: isNight
                        ? 'linear-gradient(145deg, rgba(64, 46, 18, 0.72) 0%, rgba(28, 36, 58, 0.62) 100%)'
                        : 'linear-gradient(145deg, rgba(255, 251, 235, 0.86) 0%, rgba(254, 243, 199, 0.62) 100%)',
                      borderColor: isNight ? 'rgba(251, 191, 36, 0.72)' : 'rgba(245, 158, 11, 0.72)',
                    }
                  : isCurrentWindow
                  ? {
                      background: isNight
                        ? 'linear-gradient(145deg, rgba(12, 60, 50, 0.72) 0%, rgba(16, 34, 56, 0.62) 100%)'
                        : 'linear-gradient(145deg, rgba(236, 253, 245, 0.86) 0%, rgba(209, 250, 229, 0.62) 100%)',
                      borderColor: isNight ? 'rgba(52, 211, 153, 0.7)' : 'rgba(16, 185, 129, 0.7)',
                    }
                  : {};

                return (
                  <div
                    key={p.en}
                    data-testid={`mobile-prayer-card-${p.en.toLowerCase()}`}
                    data-prayer-state={isNext ? 'next' : isCurrentWindow ? 'current' : 'idle'}
                    className={`mobile-spring-card relative rounded-[22px] px-3 py-2.5 ${cardGlassClass}`}
                    style={cardCustomStyle}
                  >
                    {isNext && (
                      <span className="absolute -top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black shadow-sm">
                        अगली
                      </span>
                    )}
                    {!isNext && isCurrentWindow && (
                      <span className="absolute -top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-black shadow-sm">
                        मौजूदा
                      </span>
                    )}
                    <div className="flex items-baseline justify-between gap-1">
                      <span
                        className={`text-[17px] font-black leading-[1.45] pt-0.5 whitespace-nowrap ${
                          isNext
                            ? 'text-amber-500'
                            : isCurrentWindow
                            ? 'text-emerald-500'
                            : isNight
                            ? 'text-white'
                            : 'text-slate-900'
                        }`}
                      >
                        {p.name}
                      </span>
                      <span
                        className={`text-[9.5px] font-extrabold tracking-wider uppercase shrink-0 ${
                          isNight ? 'text-slate-300/75' : 'text-slate-500'
                        }`}
                      >
                        {p.en}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-baseline justify-between gap-1.5 leading-[1.18]">
                        <span
                          className={`text-[11.5px] shrink-0 ${
                            isNight ? 'text-slate-300/80' : 'text-slate-600'
                          } font-semibold`}
                        >
                          अज़ान
                        </span>
                        <span
                          data-testid={`mobile-prayer-athan-${p.en.toLowerCase()}`}
                          className={`text-[16px] font-extrabold tabular-nums tracking-tight whitespace-nowrap ${
                            isNight ? 'text-slate-100' : 'text-slate-800'
                          }`}
                        >
                          {a12.time}
                          <span className="text-[11px] font-extrabold ml-0.5 opacity-90">{a12.period}</span>
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-1.5 leading-[1.18]">
                        <span
                          className={`text-[11.5px] shrink-0 ${
                            isNight ? 'text-slate-300/80' : 'text-slate-600'
                          } font-semibold`}
                        >
                          जमात
                        </span>
                        <span
                          data-testid={`mobile-prayer-jamaat-${p.en.toLowerCase()}`}
                          className={`text-[16px] font-black tabular-nums tracking-tight whitespace-nowrap ${
                            isNext ? 'text-amber-500' : 'text-emerald-500'
                          }`}
                        >
                          {j12.time}
                          <span className="text-[11px] font-extrabold ml-0.5 opacity-90">{j12.period}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* 6th Card: Jumu'ah (Apple Liquid Glass) */}
              {cfg.jumah.on !== false && (() => {
                const isNext = isJumahActiveFriday && pubNxtIndex === 1;
                const isCurrentWindow = isJumahActiveFriday && pubCurIndex === 1;
                const a12 = fmt12(cfg.jumah.adhan);
                const j12 = fmt12(cfg.jumah.jamaat);

                const cardGlassClass = isNight
                  ? 'apple-liquid-glass-dark apple-liquid-sheen-dark'
                  : 'apple-liquid-glass apple-liquid-sheen';

                const cardCustomStyle: React.CSSProperties = isNext
                  ? {
                      background: isNight
                        ? 'linear-gradient(145deg, rgba(64, 46, 18, 0.72) 0%, rgba(28, 36, 58, 0.62) 100%)'
                        : 'linear-gradient(145deg, rgba(255, 251, 235, 0.86) 0%, rgba(254, 243, 199, 0.62) 100%)',
                      borderColor: isNight ? 'rgba(251, 191, 36, 0.72)' : 'rgba(245, 158, 11, 0.72)',
                    }
                  : isCurrentWindow
                  ? {
                      background: isNight
                        ? 'linear-gradient(145deg, rgba(12, 60, 50, 0.72) 0%, rgba(16, 34, 56, 0.62) 100%)'
                        : 'linear-gradient(145deg, rgba(236, 253, 245, 0.86) 0%, rgba(209, 250, 229, 0.62) 100%)',
                      borderColor: isNight ? 'rgba(52, 211, 153, 0.7)' : 'rgba(16, 185, 129, 0.7)',
                    }
                  : {};

                return (
                  <div
                    data-testid="mobile-prayer-card-jumuah"
                    data-prayer-state={isNext ? 'next' : isCurrentWindow ? 'current' : 'idle'}
                    className={`mobile-spring-card relative rounded-[22px] px-3 py-2.5 ${cardGlassClass}`}
                    style={cardCustomStyle}
                  >
                    {isNext && (
                      <span className="absolute -top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-amber-400 text-slate-950 text-[9px] font-black shadow-sm">
                        अगली
                      </span>
                    )}
                    {!isNext && isCurrentWindow && (
                      <span className="absolute -top-2.5 right-2.5 z-10 px-2 py-0.5 rounded-full bg-emerald-500 text-white text-[9px] font-black shadow-sm">
                        मौजूदा
                      </span>
                    )}
                    <div className="flex items-baseline justify-between gap-1">
                      <span
                        className={`text-[17px] font-black leading-[1.45] pt-0.5 whitespace-nowrap ${
                          isNext
                            ? 'text-amber-500'
                            : isCurrentWindow
                            ? 'text-emerald-500'
                            : isNight
                            ? 'text-white'
                            : 'text-slate-900'
                        }`}
                      >
                        {cfg.jumah.name || 'जुम्मा'}
                      </span>
                      <span
                        className={`text-[9.5px] font-extrabold tracking-wider uppercase shrink-0 ${
                          isNight ? 'text-slate-300/75' : 'text-slate-500'
                        }`}
                      >
                        FRIDAY
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <div className="flex items-baseline justify-between gap-1.5 leading-[1.18]">
                        <span
                          className={`text-[11.5px] shrink-0 ${
                            isNight ? 'text-slate-300/80' : 'text-slate-600'
                          } font-semibold`}
                        >
                          अज़ान
                        </span>
                        <span
                          data-testid="mobile-prayer-athan-jumuah"
                          className={`text-[16px] font-extrabold tabular-nums tracking-tight whitespace-nowrap ${
                            isNight ? 'text-slate-100' : 'text-slate-800'
                          }`}
                        >
                          {a12.time}
                          <span className="text-[11px] font-extrabold ml-0.5 opacity-90">{a12.period}</span>
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between gap-1.5 leading-[1.18]">
                        <span
                          className={`text-[11.5px] shrink-0 ${
                            isNight ? 'text-slate-300/80' : 'text-slate-600'
                          } font-semibold`}
                        >
                          जमात
                        </span>
                        <span
                          data-testid="mobile-prayer-jamaat-jumuah"
                          className={`text-[16px] font-black tabular-nums tracking-tight whitespace-nowrap ${
                            isNext ? 'text-amber-500' : 'text-emerald-500'
                          }`}
                        >
                          {j12.time}
                          <span className="text-[11px] font-extrabold ml-0.5 opacity-90">{j12.period}</span>
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* MASJID NOTICE CARD (Highlighted Warm Luminous Announcement Card) */}
            {cfg.annEnabled && cfg.annText && (
              <div
                id="notice-card"
                data-testid="mobile-notice-card"
                className={`mobile-spring-card mt-3 rounded-[24px] p-4 transition-colors duration-500 overflow-hidden border ${
                  isNight
                    ? 'apple-liquid-glass-dark apple-liquid-sheen-dark shadow-[0_14px_32px_-12px_rgba(245,158,11,0.34)]'
                    : 'apple-liquid-glass apple-liquid-sheen shadow-[0_14px_30px_-12px_rgba(217,119,6,0.24)]'
                }`}
                style={{
                  background: isNight
                    ? 'linear-gradient(145deg, rgba(66, 46, 16, 0.78) 0%, rgba(28, 32, 54, 0.76) 100%)'
                    : 'linear-gradient(145deg, rgba(255, 251, 235, 0.96) 0%, rgba(254, 243, 199, 0.80) 100%)',
                  borderColor: isNight
                    ? 'rgba(251, 191, 36, 0.56)'
                    : 'rgba(245, 158, 11, 0.62)',
                }}
              >
                <div className="flex items-center justify-between gap-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                        isNight
                          ? 'bg-amber-400/20 text-amber-300 border-amber-300/35'
                          : 'bg-amber-500/15 text-amber-700 border-amber-500/30'
                      }`}
                    >
                      <Volume2 className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div
                        className={`text-[13.5px] font-extrabold leading-tight tracking-tight ${
                          isNight ? 'text-amber-200' : 'text-amber-950'
                        }`}
                      >
                        मस्जिद ऐलान
                      </div>
                      <div
                        className={`text-[11px] font-medium leading-tight mt-0.5 ${
                          isNight ? 'text-amber-200/75' : 'text-amber-800/80'
                        }`}
                      >
                        Masjid Notice
                      </div>
                    </div>
                  </div>
                  <span
                    className={`text-[11px] font-bold tabular-nums shrink-0 self-start pt-0.5 ${
                      isNight ? 'text-amber-300/85' : 'text-amber-800/85'
                    }`}
                  >
                    {noticeDateBadge}
                  </span>
                </div>
                <p
                  className={`text-[13.5px] font-semibold leading-relaxed mt-2.5 pt-2.5 border-t ${
                    isNight
                      ? 'text-amber-50 border-amber-300/18'
                      : 'text-slate-900 border-amber-500/20'
                  }`}
                >
                  {cfg.annText}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* =================================================================
            5. FLOATING APPLE iOS 26 LIQUID GLASS CAPSULE DOCK
               Home | Calendar | Alerts | Admin
        ================================================================== */}
        <nav
          id="bottom-dock"
          data-testid="mobile-public-bottom-dock"
          aria-label="Mobile Primary Navigation"
          className={`${dockPositionClass} h-[64px] rounded-[28px] p-1.5 flex items-center z-30 transition-all duration-500 ${
            isNight ? 'apple-liquid-glass-dock-dark' : 'apple-liquid-glass-dock'
          }`}
        >
          <div className="relative w-full h-full grid grid-cols-4 items-center">
            <div
              aria-hidden="true"
              className={`mobile-dock-glider pointer-events-none absolute inset-y-0 left-0 w-1/4 rounded-[22px] ${
                isNight ? 'apple-liquid-dock-active-dark' : 'apple-liquid-dock-active'
              }`}
              style={{ transform: `translate3d(${activeDockIndex * 100}%, 0, 0)` }}
            />

            <button
              type="button"
              data-testid="dock-home-btn"
              onClick={scrollToHome}
              className={`relative z-10 h-full rounded-[22px] flex flex-col items-center justify-center gap-0.5 mobile-tap-press cursor-pointer touch-manipulation ${
                activeSheet === null
                  ? isNight
                    ? 'text-white'
                    : 'text-slate-950'
                  : isNight
                  ? 'text-slate-300/80 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 3.2L3 10.4V20a1 1 0 0 0 1 1h5.5v-6h5v6H20a1 1 0 0 0 1-1v-9.6L12 3.2z" />
              </svg>
              <span className="text-[9.5px] font-extrabold leading-none">Home</span>
            </button>

            <button
              type="button"
              data-testid="dock-calendar-btn"
              onClick={() => onChangeActiveSheet('islamic_dates')}
              className={`relative z-10 h-full rounded-[22px] flex flex-col items-center justify-center gap-0.5 mobile-tap-press cursor-pointer touch-manipulation ${
                activeSheet === 'islamic_dates'
                  ? isNight
                    ? 'text-amber-300'
                    : 'text-amber-600'
                  : isNight
                  ? 'text-slate-300/80 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="4" width="18" height="18" rx="4" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              <span className="text-[9.5px] font-bold leading-none">Calendar</span>
            </button>

            <button
              type="button"
              data-testid="dock-alerts-btn"
              onClick={() => onChangeActiveSheet('alerts')}
              className={`relative z-10 h-full rounded-[22px] flex flex-col items-center justify-center gap-0.5 mobile-tap-press cursor-pointer touch-manipulation ${
                activeSheet === 'alerts'
                  ? isNight
                    ? 'text-amber-300'
                    : 'text-amber-600'
                  : isNight
                  ? 'text-slate-300/80 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              {reminderPrefs.enabled && (
                <span className="absolute top-2 right-5 w-2 h-2 rounded-full bg-emerald-500 ring-2 ring-white/40" />
              )}
              <span className="text-[9.5px] font-bold leading-none">Alerts</span>
            </button>

            <button
              type="button"
              data-testid="dock-admin-btn"
              onClick={() => {
                onChangeActiveSheet('admin');
              }}
              className={`relative z-10 h-full rounded-[22px] flex flex-col items-center justify-center gap-0.5 mobile-tap-press cursor-pointer touch-manipulation ${
                activeSheet === 'admin'
                  ? isNight
                    ? 'text-sky-300'
                    : 'text-[#1767B4]'
                  : isNight
                  ? 'text-slate-300/80 hover:text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="4" y="11" width="16" height="10" rx="3" />
                <path d="M8 11V7a4 4 0 0 1 8 0v4" />
              </svg>
              <span className="text-[9.5px] font-bold leading-none">Admin</span>
            </button>
          </div>
        </nav>

        {/* =================================================================
            6. LIQUID GLASS SPRING BOTTOM SHEET MODAL (Calendar & Alerts)
        ================================================================== */}
        {featurePresence.shouldRender && displayFeatureSheet && (
          <div
            id="feature-modal"
            data-testid={`mobile-sheet-${displayFeatureSheet}`}
            onClick={() => onChangeActiveSheet(null)}
            className={`${sheetOverlayPositionClass} z-50 bg-slate-950/50 backdrop-blur-md flex items-end justify-center mobile-sheet-backdrop ${
              featurePresence.isEntered ? '' : 'pointer-events-none'
            }`}
            style={{
              opacity: featurePresence.isEntered ? featureSwipe.backdropOpacityFactor : 0,
            }}
          >
            <div
              ref={featureSheetRef}
              id="modal-sheet"
              onClick={(e) => e.stopPropagation()}
              {...featureSwipe.sheetTouchHandlers}
              className={`apple-liquid-glass-modal w-full max-w-[440px] rounded-t-[34px] max-h-[88dvh] overflow-y-auto mobile-no-scrollbar mobile-sheet-panel text-white p-5 pb-[calc(20px+env(safe-area-inset-bottom,0px))] ${
                featureSwipe.isDragging ? 'mobile-sheet-panel-dragging' : ''
              }`}
              style={{
                transform: featureSwipe.isDragging
                  ? `translate3d(0, ${featureSwipe.dragOffsetY}px, 0)`
                  : featurePresence.isEntered
                  ? 'translate3d(0, 0, 0)'
                  : 'translate3d(0, 100%, 0)',
                opacity: featurePresence.isEntered ? 1 : 0.88,
              }}
            >
              <div
                data-sheet-drag-handle="true"
                className="pt-0.5 pb-3 -mx-2 px-2 cursor-grab active:cursor-grabbing touch-none"
              >
                <div className="w-11 h-1.5 rounded-full mx-auto mb-3 bg-white/35" />

                <div className="flex items-center justify-between pb-3 border-b gap-2 border-white/15">
                  <h3 className="text-[15px] font-black text-amber-300 truncate">
                    {displayFeatureSheet === 'islamic_dates'
                      ? '📅 कैलेंडर व इस्लामी तारीख़ें • Calendar'
                      : '🔔 Notification & Closed-App Alerts'}
                  </h3>
                  <button
                    type="button"
                    onClick={() => onChangeActiveSheet(null)}
                    aria-label="Close"
                    className="w-9 h-9 rounded-full flex items-center justify-center text-xs shrink-0 cursor-pointer mobile-tap-press bg-white/15 hover:bg-white/25 border border-white/20 text-white backdrop-blur-xl"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div key={displayFeatureSheet} className="py-4 text-xs space-y-3 mobile-sheet-content-fade">
                {/* CALENDAR SHEET */}
                {displayFeatureSheet === 'islamic_dates' && ramadanCompanion && (
                  <div data-testid="upcoming-islamic-dates-view" className="space-y-3">
                    <InteractiveCalendar
                      variant="sheet"
                      todayIso={istTodayIso}
                      hijriOffset={cfg.hijriOffset ?? 0}
                      testIdPrefix="home-cal"
                    />

                    <div className="p-2.5 rounded-2xl bg-amber-400/10 border border-amber-400/30 flex items-center justify-between gap-2">
                      <span className="font-extrabold text-amber-300 text-[11px]">
                        हिजरी तारीख़ • Hijri Today
                      </span>
                      <span className="font-bold text-white text-[11px]">
                        {ramadanCompanion.hijriInfo.text}
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-white/60 px-1">
                        आगामी इस्लामी त्योहार व मुबारक तारीख़ें • Upcoming Events
                      </div>
                      {ramadanCompanion.upcomingEvents.map((ev, idx) => {
                        const badgeTone =
                          idx % 3 === 0
                            ? 'bg-amber-400/20 text-amber-300'
                            : idx % 3 === 1
                            ? 'bg-emerald-400/20 text-emerald-300'
                            : 'bg-sky-400/20 text-sky-300';
                        return (
                          <div
                            key={ev.id}
                            data-testid={`islamic-event-${ev.id}`}
                            className="p-3 rounded-2xl bg-white/5 border border-white/10 space-y-1.5"
                          >
                            <div className="flex justify-between items-center gap-2">
                              <div className="min-w-0">
                                <div className="font-extrabold text-white truncate">
                                  {ev.nameEn} ({ev.nameHi})
                                </div>
                                <div className="text-white/60 text-[11px]">
                                  {ev.hijriDateLabel}
                                  {ev.gregorianDateLabel ? ` • ${ev.gregorianDateLabel}` : ''}
                                </div>
                              </div>
                              <span
                                className={`px-2.5 py-1 rounded-full font-bold shrink-0 tabular-nums ${badgeTone}`}
                              >
                                {ev.daysRemaining === 0
                                  ? 'आज मुबारक!'
                                  : `${ev.daysRemaining} Days`}
                              </span>
                            </div>
                            <p className="text-[11px] text-white/70 leading-relaxed">
                              {ev.explanationHi}
                            </p>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* ALERTS SHEET */}
                {displayFeatureSheet === 'alerts' && (
                  <div className="space-y-3">
                    <div className="p-3 rounded-2xl bg-white/5 border border-white/10 flex justify-between items-center gap-2">
                      <div className="min-w-0">
                        <div className="font-extrabold text-white">
                          {reminderPrefs.enabled
                            ? 'अलर्ट चालू हैं (Alerts Active)'
                            : 'अलर्ट बंद हैं (Alerts Muted)'}
                        </div>
                        <div className="text-white/60 text-[10.5px]">
                          अज़ान, जमात, सेहरी ({sehriIftarPrefs.sehriAdvanceMin}m) व इफ़्तार (
                          {sehriIftarPrefs.iftarAdvanceMin}m)
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="menu-item-toggle-alerts"
                        onClick={onToggleMasterAlerts}
                        className={`px-3 py-1.5 rounded-xl font-black shrink-0 cursor-pointer touch-manipulation ${
                          reminderPrefs.enabled
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/15 text-white'
                        }`}
                      >
                        {reminderPrefs.enabled ? 'Disable' : 'Enable'}
                      </button>
                    </div>

                    <button
                      type="button"
                      data-testid="menu-item-sehri-iftar-alerts"
                      onClick={() => {
                        onChangeActiveSheet(null);
                        onOpenSehriIftarSheet();
                      }}
                      className="w-full p-3 rounded-2xl bg-sky-500/10 hover:bg-sky-500/15 border border-sky-400/30 flex items-center justify-between gap-2 text-left cursor-pointer touch-manipulation"
                    >
                      <div>
                        <div className="font-extrabold text-sky-200">
                          🌙 Sehri &amp; Iftar Alerts Customize
                        </div>
                        <div className="text-[10.5px] text-white/65 mt-0.5">
                          Sehri:{' '}
                          {sehriIftarPrefs.sehriEnabled
                            ? `${sehriIftarPrefs.sehriAdvanceMin}m early`
                            : 'Off'}{' '}
                          • Iftar:{' '}
                          {sehriIftarPrefs.iftarEnabled
                            ? `${sehriIftarPrefs.iftarAdvanceMin}m early`
                            : 'Off'}
                        </div>
                      </div>
                      <span className="px-2.5 py-1 rounded-lg bg-sky-400/20 text-sky-200 font-bold text-[10.5px] shrink-0">
                        Edit →
                      </span>
                    </button>

                    <div
                      data-testid="bg-alerts-setup-card"
                      className="p-3 rounded-2xl bg-emerald-950/70 border border-emerald-400/30 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-emerald-300">
                          🛡️ बंद ऐप अलर्ट (AlarmClock)
                        </span>
                        <span
                          data-testid="bg-alerts-status-badge"
                          className="text-[10px] font-bold text-emerald-300"
                        >
                          {bgAlertReadiness.badgeText}
                        </span>
                      </div>
                      <p className="text-[10.5px] text-white/75 leading-relaxed">
                        {isNativeAndroidApk
                          ? bgAlertReadiness.summaryHi
                          : 'सामान्य Battery Optimization के साथ भी लॉक स्क्रीन पर अलर्ट काम करते हैं।'}
                      </p>

                      {isNativeAndroidApk && (
                        <div className="space-y-1.5 pt-1">
                          <button
                            type="button"
                            data-testid="drawer-test-closed-alert-btn"
                            onClick={() => {
                              const testTitle = '🔔 Jama Masjid Closed-App Test';
                              const testBody =
                                'यह टेस्ट अलर्ट है। अब ऐप बंद करें (Recent Apps से हटाएँ) — 5 सेकंड में अलर्ट आएगा।';
                              scheduleNativeClosedAppAlert(testTitle, testBody);
                              try {
                                const bridge = (window as any).AndroidStorage;
                                if (typeof bridge?.scheduleAlarmsNow === 'function') {
                                  bridge.scheduleAlarmsNow();
                                }
                              } catch {
                                // ignore
                              }
                              showToast(
                                '🔔 5s Closed-App Alert सेट! अब ऐप क्लोज़ करके टेस्ट करें।'
                              );
                            }}
                            className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-left text-[11px] font-extrabold text-white flex items-center gap-2 cursor-pointer"
                          >
                            <BellRing className="w-4 h-4 shrink-0 text-emerald-300" />
                            <span>Test Closed-App Alert (5s)</span>
                          </button>

                          {bgAlertReadiness.showOptionalTroubleshooting && (
                            <div className="pt-1 border-t border-white/10">
                              <button
                                type="button"
                                data-testid="drawer-optional-troubleshooting-toggle"
                                aria-expanded={showOptionalAlertTroubleshooting}
                                onClick={onToggleOptionalTroubleshooting}
                                className="w-full min-h-[34px] px-2 py-1.5 rounded-lg hover:bg-white/5 text-left text-[10.5px] font-bold text-white/75 flex items-center justify-between gap-2 cursor-pointer"
                              >
                                <span>वैकल्पिक: अलर्ट देर से आएँ? (Optional)</span>
                                <ChevronDown
                                  className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                                    showOptionalAlertTroubleshooting ? 'rotate-180' : ''
                                  }`}
                                />
                              </button>
                              {showOptionalAlertTroubleshooting && (
                                <div className="mt-1.5 space-y-1.5">
                                  <p className="text-[10px] text-white/65 leading-snug px-1">
                                    {deviceBrandInfo.oemSettingsHintHi}
                                  </p>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      try {
                                        const bridge = (window as any).AndroidStorage;
                                        if (
                                          typeof bridge?.requestIgnoreBatteryOptimizations ===
                                          'function'
                                        ) {
                                          bridge.requestIgnoreBatteryOptimizations();
                                          showToast('वैकल्पिक Battery सेटिंग खुल रही है…');
                                          setTimeout(onRefreshNativeAlertStatus, 1200);
                                        }
                                      } catch {
                                        showToast('Android Settings > Battery (वैकल्पिक)');
                                      }
                                    }}
                                    className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-left text-[10.5px] font-bold text-emerald-200 flex items-center gap-2 cursor-pointer"
                                  >
                                    <BatteryCharging className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                                    <span>
                                      {batteryOptIgnored === true
                                        ? 'Battery: Unrestricted (वैकल्पिक • चालू)'
                                        : 'Battery Settings (Optional)'}
                                    </span>
                                  </button>
                                  {(deviceBrandInfo.requiresOemAutoStart ||
                                    deviceBrandInfo.manufacturer === '') && (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        try {
                                          const bridge = (window as any).AndroidStorage;
                                          if (typeof bridge?.openAutoStartSettings === 'function') {
                                            bridge.openAutoStartSettings();
                                            showToast('वैकल्पिक Autostart सेटिंग खुल रही है…');
                                          }
                                        } catch {
                                          showToast('App Info > Autostart (वैकल्पिक)');
                                        }
                                      }}
                                      className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-left text-[10.5px] font-bold text-emerald-200 flex items-center gap-2 cursor-pointer"
                                    >
                                      <Smartphone className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                                      <span>Autostart Settings (Optional)</span>
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )}

              </div>
            </div>
          </div>
        )}

        {/* =================================================================
            7. FULL-SCREEN LIQUID GLASS ADMIN PASSWORD LOGIN (Blue Theme, 4-Digit PIN)
        ================================================================== */}
        {adminPresence.shouldRender && (
          <div
            id="admin-login-screen"
            data-testid="mobile-sheet-admin"
            className={`${sheetOverlayPositionClass} z-50 overflow-y-auto mobile-no-scrollbar mobile-admin-push-panel backdrop-blur-3xl ${
              adminPresence.isEntered ? 'opacity-100' : 'opacity-0 pointer-events-none'
            } ${isNight ? 'text-[#F8FAFC]' : 'text-[#0F172A]'}`}
            style={{
              transform: adminPresence.isEntered
                ? 'translate3d(0, 0, 0) scale(1)'
                : 'translate3d(0, 34px, 0) scale(0.98)',
              background: isNight
                ? 'radial-gradient(circle at 22% 18%, rgba(56, 189, 248, 0.24), transparent 46%), radial-gradient(circle at 82% 80%, rgba(37, 99, 235, 0.28), transparent 48%), linear-gradient(180deg, rgba(10, 20, 40, 0.92) 0%, rgba(7, 14, 30, 0.96) 100%)'
                : 'radial-gradient(circle at 20% 18%, rgba(56, 189, 248, 0.3), transparent 48%), radial-gradient(circle at 84% 78%, rgba(37, 99, 235, 0.2), transparent 50%), linear-gradient(180deg, rgba(232, 244, 253, 0.92) 0%, rgba(244, 249, 255, 0.96) 100%)',
            }}
          >
            <div
              data-testid="admin-login-sheet"
              className="min-h-full w-full max-w-[420px] mx-auto flex flex-col justify-between px-6 pt-5 pb-8"
            >
              {/* Top Minimal Bar: Glass Back + Centered Brand Lockup */}
              <div className="flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => {
                    onPinClear?.();
                    onChangeActiveSheet(null);
                  }}
                  aria-label="Close Admin Login"
                  className={`min-h-[44px] min-w-[44px] -ml-1 rounded-full flex items-center justify-center cursor-pointer transition active:scale-95 ${
                    isNight
                      ? 'apple-liquid-glass-pill-dark text-sky-200 hover:text-white'
                      : 'apple-liquid-glass-pill text-[#1767B4] hover:text-[#0F4C8A]'
                  }`}
                >
                  <ArrowLeft className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-2">
                  <img
                    src={logoSrc || 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E'}
                    alt="Jama Masjid Logo"
                    referrerPolicy="no-referrer"
                    className="w-6 h-6 object-contain"
                  />
                  <span className="font-serif text-[19px] font-semibold tracking-tight whitespace-nowrap">
                    Jama Masjid
                  </span>
                </div>
                <div className="w-11 shrink-0" aria-hidden="true" />
              </div>

              {/* Center Liquid Glass Card: Emblem, Heading, 4-Digit Password Boxes & Unlock Button */}
              <div className="flex-1 flex flex-col items-center justify-center py-6 text-center">
                <div
                  className={`w-full rounded-[32px] px-6 py-7 flex flex-col items-center overflow-hidden ${
                    isNight
                      ? 'apple-liquid-glass-dark apple-liquid-sheen-dark'
                      : 'apple-liquid-glass apple-liquid-sheen'
                  }`}
                >
                  <div
                    className={`rounded-full p-2 mb-2 ${
                      isNight ? 'bg-sky-400/12 border border-sky-300/20' : 'bg-[#1767B4]/[0.08] border border-white/70'
                    }`}
                  >
                    <MasjidLineArtEmblem
                      skyTheme={isNight ? 'night' : 'day'}
                      className="w-28 h-20"
                    />
                  </div>
                  <h2 className="font-serif text-[27px] leading-[1.2] tracking-[-0.02em] font-normal">
                    Admin Login
                  </h2>
                  <p
                    className={`text-[13px] font-medium mt-1.5 ${
                      isNight ? 'text-sky-200/85' : 'text-slate-600'
                    }`}
                  >
                    {cfg.masjidShort || 'Jama Masjid Kodwatand'}
                  </p>
                  <p
                    className={`text-xs mt-1 ${
                      isNight ? 'text-slate-300/80' : 'text-slate-500'
                    }`}
                  >
                    Enter 4-digit Admin Password
                  </p>

                  {/* 4 Masked Liquid Glass PIN Digit Boxes (Native Keyboard Only) */}
                  <div className="flex items-center justify-center gap-3 mt-6">
                    {[0, 1, 2, 3].map((idx) => {
                      const digitVal = pinDigits[idx] || '';
                      return (
                        <div key={idx} className="relative">
                          <input
                            ref={(el) => {
                              if (pinBoxRefs?.current) {
                                pinBoxRefs.current[idx] = el;
                              }
                            }}
                            type="password"
                            inputMode="numeric"
                            pattern="[0-9]*"
                            maxLength={1}
                            autoFocus={idx === 0}
                            autoComplete="one-time-code"
                            aria-label={`Admin password digit ${idx + 1}`}
                            data-testid={`admin-pin-box-${idx}`}
                            value={digitVal}
                            onChange={(e) => {
                              if (onBoxChange) {
                                onBoxChange(idx, e.target.value);
                              } else {
                                const d = (e.target.value || '').replace(/\D/g, '').slice(-1);
                                if (d) onPinDigit?.(d);
                              }
                            }}
                            onKeyDown={(e) => onBoxKeyDown?.(idx, e)}
                            className={`w-13 h-14 rounded-2xl border-2 text-center text-2xl font-extrabold outline-none transition backdrop-blur-xl ${
                              digitVal
                                ? isNight
                                  ? 'bg-sky-500/22 border-sky-300 text-sky-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.3),0_0_0_3px_rgba(56,189,248,0.2)]'
                                  : 'bg-white/85 border-[#1767B4] text-[#0F172A] shadow-[inset_0_1px_0_rgba(255,255,255,1),0_0_0_3px_rgba(23,103,180,0.14)]'
                                : isNight
                                ? 'bg-white/[0.08] border-white/25 text-white focus:border-sky-300 focus:ring-2 focus:ring-sky-400/30'
                                : 'bg-white/65 border-white/90 text-[#0F172A] shadow-sm focus:border-[#1767B4] focus:ring-2 focus:ring-[#1767B4]/20'
                            }`}
                          />
                        </div>
                      );
                    })}
                  </div>

                  {/* Inline Status / Error Feedback (Blue Theme) */}
                  {pinError && (
                    <div
                      role="alert"
                      data-testid="admin-pin-error"
                      className={`mt-5 w-full rounded-2xl px-4 py-2.5 text-xs font-semibold flex items-center justify-center gap-2 border backdrop-blur-xl ${
                        isNight
                          ? 'bg-sky-500/18 border-sky-300/40 text-sky-100'
                          : 'bg-sky-50/85 border-sky-200 text-[#1767B4]'
                      }`}
                    >
                      <AlertCircle
                        className={`w-4 h-4 shrink-0 ${
                          isNight ? 'text-sky-300' : 'text-[#1767B4]'
                        }`}
                      />
                      <span>{pinError}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    data-testid="admin-pin-submit-btn"
                    onClick={() => onVerifyPin?.(pinDigits.join(''))}
                    className={`mt-6 w-full min-h-[52px] px-5 rounded-2xl font-semibold text-[15px] flex items-center justify-center gap-2 cursor-pointer transition active:scale-[0.98] border border-white/25 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_12px_28px_-6px_rgba(23,103,180,0.45)] ${
                      isNight
                        ? 'bg-gradient-to-b from-[#3B82F6] to-[#1D4ED8] hover:from-[#60A5FA] hover:to-[#2563EB] text-white'
                        : 'bg-gradient-to-b from-[#2479CA] to-[#13589B] hover:from-[#2B86DC] hover:to-[#1767B4] text-white'
                    }`}
                  >
                    <Lock className="w-4 h-4 shrink-0" />
                    <span>Unlock Admin Panel</span>
                  </button>
                </div>
              </div>

              <div className="h-4 shrink-0 pb-[env(safe-area-inset-bottom,0px)]" aria-hidden="true" />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
