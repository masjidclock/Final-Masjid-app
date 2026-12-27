import React, { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import {
  MasjidConfig,
  DEFAULT_TICK_VOLUMES,
  normalizeTickVolumes,
  normalizeRamadanMaghribAthanTickSettings,
  minToHHMM,
  toMin,
  fmt12,
  saveConfigToStorage,
  syncConfigToServer,
  fetchConfigFromServer,
  fetchSunriseSunset,
  fetchOpenMeteoWeather,
  type WeatherData,
  computeAdjustedSunrise,
  computeAdjustedSunset,
  clone,
  computeHijriAndRamadan,
  formatHindiRoza,
  SYNC_URL_STORAGE_KEY,
  getIstClockParts,
  getIstDateKey,
  getPrayerIndices,
  getEffectiveJamaatMin,
  formatSecondsToHMS,
  UserReminderPrefs,
  loadUserReminderPrefs,
  saveUserReminderPrefs,
  toggleUserReminderEnabled,
  checkAllDuePrayerReminders,
  DuePrayerReminder,
  MASTER_ADMIN_PIN,
  LAST_SEEN_NOTICE_STORAGE_KEY,
  LAST_SEEN_PRAYERS_STORAGE_KEY,
  PrayerSnapshotEntry,
  loadFiredAlertKeys,
  persistFiredAlertKey,
  getCurrentWeeklyIstMinute,
  serializePrayerScheduleSnapshot,
  checkPrayerTimeChanges,
  evaluateAutoMaghribSunSync,
  buildNoticeNotification,
  checkNewNoticePosted,
  getRamadanAndIslamicEventsCompanion,
  syncNativeAndroidPrayerSchedule,
  scheduleNativeClosedAppAlert,
  AppLanguage,
  BackgroundLogCategory,
  appendBackgroundServiceLog,
  detectPrayerTimeChanges,
  clearFiredAlertKeysForPrayers,
  DEFAULT_CLOUD_SYNC_URL,
  hasConfigChangedSinceLastSave,
  MIN_ANN_SPEED,
  MAX_ANN_SPEED,
  normalizeAnnSpeed,
  getMobileSehriIftarState,
  resolveDailySehriIftar,
  checkDueSehriIftarAlerts,
  normalizeSehriIftarNotificationPrefs,
  type SehriIftarNotificationPrefs,
} from '../utils/prayerLogic';
import { persistManualPrayerTimeChangesToStorage } from '../utils/ambientCardLogic';
import {
  resolveAnnouncementAiEndpoint,
  type AnnouncementAiAction,
} from '../utils/aiAnnouncementLogic';
import {
  parseDeviceBrandInfo,
  evaluateBackgroundAlertReadiness,
  type DeviceBrandInfo,
} from '../utils/mobileNotificationHelper';
import { tvAudio } from '../utils/audioEngine';
import { SehriIftarSettingsPanel } from './SehriIftarSettingsPanel';
import { MobileSehriIftarCards } from './MobileSehriIftarCards';
import { MobileSkyHome, type MobileHomeSheetType } from './MobileSkyHome';
import { MobilePresentationPanel } from './MobilePresentationPanel';
import { MasjidWorkspaceModal } from './MasjidWorkspaceModal';
import { ApkAuthHandoffScreen } from './ApkAuthHandoffScreen';
import { AdminAccessKeyManager } from './AdminAccessKeyManager';
import { computeSkyAtmosphereState } from '../utils/mobileSkyLogic';
import {
  DEFAULT_MASJID_ID,
  normalizeMasjidId,
  getActiveMasjidIdFromEnv,
  setActiveMasjidIdInStorage,
  isWorkspaceOwnerOrAdmin,
  canUserEditMasjidWorkspace,
} from '../utils/multiUserLogic';
import {
  isGooglePopupBlockedEnvironment,
  isValidApkAuthSessionId,
  openExternalBrowserUrl,
  subscribeApkGoogleSession,
  subscribeDelegatedAccessSession,
  type ApkGoogleSession,
  type DelegatedAccessSession,
} from '../utils/delegatedAccessLogic';
import {
  signInWithGoogleAdmin,
  signOutFirebaseAdmin,
  subscribeToFirebaseAuth,
  startApkGoogleSignInHandoff,
  pollApkGoogleSignInHandoff,
  verifyAndActivateDelegatedAccessKey,
  saveMasjidConfigToFirestore,
  subscribeToFirestoreMasjidConfig,
  sendFirebasePasswordResetLink,
  syncWebFcmRegistration,
  subscribeForegroundFcmMessages,
  checkIsCurrentUserCoAdmin,
  type WebFcmSyncStatus,
} from '../firebase';
import type { User } from 'firebase/auth';
import {
  MobileSplashScreen,
  MOBILE_SPLASH_AUTO_DISMISS_MS,
  MOBILE_SPLASH_DASHBOARD_PREMOUNT_MS,
  MOBILE_SPLASH_FADE_MS,
} from './MobileSplashScreen';
import {
  Clock,
  Calendar,
  Building2,
  MapPin,
  Flame,
  Volume2,
  Save,
  Check,
  Smartphone,
  Globe,
  Download,
  Copy,
  ExternalLink,
  RefreshCw,
  Cloud,
  Navigation,
  Share2,
  Lock,
  KeyRound,
  Delete,
  LogIn,
  LogOut,
  Mail,
  ArrowLeft,
  Home,
  Bell,
  BellOff,
  BellRing,
  Menu,
  X,
  Sparkles,
  RotateCcw,
  AlertCircle,
  ShieldCheck,
  BatteryCharging,
  ChevronDown,
  Moon,
  Users,
  Presentation,
} from 'lucide-react';
import { getIstWallClockNoonDate } from '../utils/calendarLogic';
import {
  resolveMobileTabTransitionDirection,
  useAnimatedPresence,
  type MobilePageDirection,
} from '../utils/mobileTransitions';

import { MASJID_LOGO_SVG_URI, SPLASH_POSTER_SVG_URI } from '../utils/inlineSvgAssets';

const resolveMobileAssetPath = (fileName: string): string => {
  if (fileName === 'logo.png' || fileName === 'logo-hd.png') return MASJID_LOGO_SVG_URI;
  if (fileName === 'splash.jpg') return SPLASH_POSTER_SVG_URI;
  return MASJID_LOGO_SVG_URI;
};


interface MobileSettingsWebProps {
  config: MasjidConfig;
  masjidId?: string;
  ownerId?: string | null;
  onSwitchMasjid?: (params: {
    masjidId: string;
    config?: MasjidConfig;
    ownerId?: string;
    isNewlyCreated?: boolean;
  }) => void;
  onSave: (newConfig: MasjidConfig) => void;
  isStandaloneMobile?: boolean;
  onExitStandalone?: () => void;
}

const MOBILE_TABS = [
  { id: 'prayer', shortLabel: 'Prayers', shortLabelHi: 'नमाज़', fullLabel: 'Prayer Schedule Time', icon: Clock },
  { id: 'other', shortLabel: 'Ramadan', shortLabelHi: 'रमज़ान', fullLabel: 'Other Prayers & Ramadan', icon: Calendar },
  { id: 'masjid', shortLabel: 'Masjid', shortLabelHi: 'मस्जिद', fullLabel: 'Masjid Information', icon: Building2 },
  { id: 'loc', shortLabel: 'Location', shortLabelHi: 'लोकेशन', fullLabel: 'Location & APIs', icon: MapPin },
  { id: 'namaz', shortLabel: 'Duration', shortLabelHi: 'जमात वक़्त', fullLabel: 'Active Namaz Settings', icon: Flame },
  { id: 'ann', shortLabel: 'Notice', shortLabelHi: 'ऐलान', fullLabel: 'Announcements', icon: Volume2 },
  { id: 'presentation', shortLabel: 'Slides', shortLabelHi: 'स्लाइड्स', fullLabel: 'Presentation Mode (PPT & Images)', icon: Presentation },
] as const;

type MobileTabId = (typeof MOBILE_TABS)[number]['id'];

function fastCopyConfig(prev: MasjidConfig): MasjidConfig {
  return {
    ...prev,
    prayers: prev.prayers.map((p) => ({ ...p })),
    jumah: { ...prev.jumah },
    sp: {
      tar: { ...prev.sp.tar },
      fitr: { ...prev.sp.fitr },
      adha: { ...prev.sp.adha },
    },
    ram: { ...prev.ram },
    cd: { ...prev.cd },
    loc: { ...prev.loc },
    api: { ...prev.api },
    dur: { ...prev.dur },
    tickVolumes: { ...(prev.tickVolumes || DEFAULT_TICK_VOLUMES) },
    presentationMeta: prev.presentationMeta ? { ...prev.presentationMeta } : undefined,
  };
}

interface MobileStepperRowProps {
  stepKey: string;
  label: string;
  displayValue: React.ReactNode;
  timeValue?: string;
  disabled?: boolean;
  isNight?: boolean;
  isGolden?: boolean;
  onAdjust: (stepKey: string, delta: number) => void;
  onSetDirectTime: (stepKey: string, hhmm: string) => void;
}

const MobileStepperRow = React.memo<MobileStepperRowProps>(
  ({
    stepKey,
    label,
    displayValue,
    timeValue,
    disabled = false,
    isNight = false,
    isGolden = false,
    onAdjust,
    onSetDirectTime,
  }) => {
    const rowBg = isNight
      ? 'bg-[#081020] border-white/10'
      : 'bg-[#F4F7FB] border-slate-200/90';
    const labelColor = isNight ? 'text-slate-100' : 'text-[#0F172A]';
    const clockChip = isNight
      ? 'text-amber-300 bg-[#0F1B33] border-amber-400/30 hover:bg-[#162749]'
      : isGolden
      ? 'text-[#1E4E8C] bg-white border-amber-200 hover:bg-amber-50'
      : 'text-[#1767B4] bg-white border-sky-200 hover:bg-sky-50';
    const pillTray = isNight
      ? 'bg-[#050B16] border-white/10'
      : 'bg-white border-slate-200/90 shadow-xs';
    const stepBtn = isNight
      ? 'bg-[#152440] hover:bg-amber-400 hover:text-[#1F1400] active:scale-95 active:bg-amber-400 active:text-[#1F1400] text-white'
      : isGolden
      ? 'bg-[#F1F5F9] hover:bg-[#1E4E8C] hover:text-white active:scale-95 active:bg-[#1E4E8C] active:text-white text-[#0F172A]'
      : 'bg-[#F1F5F9] hover:bg-[#1767B4] hover:text-white active:scale-95 active:bg-[#1767B4] active:text-white text-[#0F172A]';

    return (
      <div
        className={`rounded-xl px-3 py-2 border flex flex-wrap items-center justify-between gap-2 transition-colors ${
          disabled ? 'opacity-45 pointer-events-none border-transparent' : rowBg
        }`}
      >
        <div className="min-w-[130px] flex-1">
          <div className={`text-xs font-bold leading-snug ${labelColor}`}>{label}</div>
          {timeValue && !disabled && (
            <label
              className={`mt-1 inline-flex items-center gap-1 text-[10.5px] font-bold px-2 py-0.5 rounded-md border cursor-pointer touch-manipulation transition-colors ${clockChip}`}
            >
              <span>⌚ Tap Clock</span>
              <input
                type="time"
                value={timeValue}
                onChange={(e) => onSetDirectTime(stepKey, e.target.value)}
                className="sr-only"
                aria-label={`Pick time for ${label}`}
              />
            </label>
          )}
        </div>
        <div className={`flex items-center gap-1.5 p-1 rounded-xl border shrink-0 ml-auto ${pillTray}`}>
          <button
            type="button"
            onClick={() => onAdjust(stepKey, -1)}
            aria-label={`Decrease ${label}`}
            className={`w-[40px] h-[40px] rounded-lg flex items-center justify-center text-lg font-black shrink-0 cursor-pointer shadow-xs select-none touch-manipulation transition ${stepBtn}`}
          >
            −
          </button>
          <div className="min-w-[88px] px-1.5 text-center tabular-nums">{displayValue}</div>
          <button
            type="button"
            onClick={() => onAdjust(stepKey, 1)}
            aria-label={`Increase ${label}`}
            className={`w-[40px] h-[40px] rounded-lg flex items-center justify-center text-lg font-black shrink-0 cursor-pointer shadow-xs select-none touch-manipulation transition ${stepBtn}`}
          >
            +
          </button>
        </div>
      </div>
    );
  }
);

export const MobileSettingsWeb: React.FC<MobileSettingsWebProps> = ({
  config,
  masjidId: propMasjidId,
  ownerId: propOwnerId,
  onSwitchMasjid,
  onSave,
  isStandaloneMobile = false,
  onExitStandalone,
}) => {
  const [internalMasjidId, setInternalMasjidId] = useState<string>(DEFAULT_MASJID_ID);
  const activeMasjidId = DEFAULT_MASJID_ID;
  const activeMasjidIdRef = useRef<string>(DEFAULT_MASJID_ID);
  activeMasjidIdRef.current = DEFAULT_MASJID_ID;
  const [activeOwnerId, setActiveOwnerId] = useState<string | null>('masjid_pin_admin');
  const [showWorkspaceModal, setShowWorkspaceModal] = useState<boolean>(false);
  const [workspaceModalTab, setWorkspaceModalTab] = useState<'switch' | 'create' | 'access'>('switch');
  const [isCoAdminVerified, setIsCoAdminVerified] = useState<boolean>(false);
  const [delegatedAccessSession, setDelegatedAccessSession] = useState<DelegatedAccessSession | null>(null);

  const openWorkspaceModal = useCallback((tab?: unknown) => {
    const safeTab = tab === 'create' || tab === 'access' ? tab : 'switch';
    setWorkspaceModalTab(safeTab);
    setShowWorkspaceModal(true);
  }, []);

  useEffect(() => {
    if (propMasjidId) {
      setInternalMasjidId(normalizeMasjidId(propMasjidId));
    }
  }, [propMasjidId]);

  useEffect(() => {
    if (propOwnerId !== undefined) {
      setActiveOwnerId(propOwnerId);
    }
  }, [propOwnerId]);

  const [cfg, setCfg] = useState<MasjidConfig>(() => clone(config));
  const [activeTab, setActiveTab] = useState<MobileTabId>('prayer');
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [toastExiting, setToastExiting] = useState<boolean>(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const toastExitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isPostingNotice, setIsPostingNotice] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string>('Just now');
  const [copiedUrl, setCopiedUrl] = useState<boolean>(false);
  const [showHostingModal, setShowHostingModal] = useState<boolean>(false);
  const [customSyncUrl, setCustomSyncUrl] = useState<string>(() => {
    if (typeof window === 'undefined') return '';
    return localStorage.getItem(SYNC_URL_STORAGE_KEY) || '';
  });
  const isNativeAndroidApk =
    typeof window !== 'undefined' &&
    (Boolean((window as any).AndroidStorage) ||
      Boolean((window as any).__MASJID_TV_APK__) ||
      window.location.protocol === 'file:' ||
      window.location.href.includes('android_asset'));
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return sessionStorage.getItem('masjid-mobile-pin-unlocked') === '1';
  });
  const [pinDigits, setPinDigits] = useState<string[]>(['', '', '', '']);
  const pinDigitsRef = useRef<string[]>(['', '', '', '']);
  const pinBoxRefs = useRef<(HTMLInputElement | null)[]>([null, null, null, null]);
  const [pinError, setPinError] = useState<string | null>(null);
  const [failedPinAttempts, setFailedPinAttempts] = useState<number>(0);
  const [lockoutUntilMs, setLockoutUntilMs] = useState<number>(0);
  const [showLeftMenuDrawer, setShowLeftMenuDrawer] = useState<boolean>(false);
  const [newPinDraft, setNewPinDraft] = useState<string>('');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [apkGoogleSession, setApkGoogleSession] = useState<ApkGoogleSession | null>(null);
  const [googleAuthBusy, setGoogleAuthBusy] = useState<boolean>(false);
  const [apkAuthPendingUrl, setApkAuthPendingUrl] = useState<string | null>(null);
  const [googleAuthError, setGoogleAuthError] = useState<string | null>(null);
  const apkPollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const apkPollCleanupRef = useRef<(() => void) | null>(null);
  const apkAuthSessionId = useMemo(() => {
    if (typeof window === 'undefined') return null;
    const raw = new URLSearchParams(window.location.search).get('apkAuth') || '';
    return isValidApkAuthSessionId(raw) ? raw.trim().toLowerCase() : null;
  }, []);
  const [showForgotPassword, setShowForgotPassword] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.search.includes('resetPin=1') ||
      window.location.search.includes('mode=resetPassword')
    );
  });
  const [recoveryEmail, setRecoveryEmail] = useState<string>('egsk2026@gmail.com');
  const [isSendingReset, setIsSendingReset] = useState<boolean>(false);
  const [forgotFeedback, setForgotFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);
  const [canSetNewPinFromReset, setCanSetNewPinFromReset] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return (
      window.location.search.includes('resetPin=1') ||
      window.location.search.includes('mode=resetPassword')
    );
  });
  const [resetPinValue, setResetPinValue] = useState<string>('');
  const [unauthViewMode, setUnauthViewMode] = useState<'public' | 'dates' | 'admin'>(() =>
    showForgotPassword ? 'admin' : 'public'
  );
  const [activeHomeSheet, setActiveHomeSheet] = useState<MobileHomeSheetType>(() =>
    showForgotPassword ? 'admin' : null
  );
  const [liveWeather, setLiveWeather] = useState<WeatherData | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const qs = new URLSearchParams(window.location.search);
    return !qs.has('autostart') && !qs.has('apkAuth');
  });
  const [splashFadingOut, setSplashFadingOut] = useState<boolean>(false);
  const [liveDate, setLiveDate] = useState<Date>(() => new Date());
  const [reminderPrefs, setReminderPrefs] = useState<UserReminderPrefs>(() => loadUserReminderPrefs());
  const [showSehriIftarAlertsSheet, setShowSehriIftarAlertsSheet] = useState<boolean>(false);
  const [browserNotifPerm, setBrowserNotifPerm] = useState<NotificationPermission | 'unsupported'>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return 'unsupported';
    return Notification.permission;
  });
  const [activeAlertBanner, setActiveAlertBanner] = useState<DuePrayerReminder | null>(null);
  const firedReminderKeysRef = useRef<Set<string>>(loadFiredAlertKeys());
  const lastSeenNoticeRef = useRef<string | null>(
    typeof window !== 'undefined' ? localStorage.getItem(LAST_SEEN_NOTICE_STORAGE_KEY) : null
  );
  const lastSeenPrayersRef = useRef<Record<string, PrayerSnapshotEntry> | null>((() => {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(LAST_SEEN_PRAYERS_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (parsed && typeof parsed === 'object') return parsed;
        }
      } catch {
        // ignore
      }
    }
    return null;
  })());
  const committedCfgRef = useRef<MasjidConfig>(clone(config));
  const adminCardRef = useRef<HTMLDivElement | null>(null);

  const hasUnsavedChangesRef = useRef<boolean>(false);
  const [aiTopic, setAiTopic] = useState<string>('');
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiActiveAction, setAiActiveAction] = useState<AnnouncementAiAction | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiVariants, setAiVariants] = useState<string[]>([]);
  const [aiPrevText, setAiPrevText] = useState<string | null>(null);
  const aiLoadingRef = useRef<boolean>(false);

  const [deviceBrandInfo, setDeviceBrandInfo] = useState<DeviceBrandInfo>(() => {
    if (typeof window === 'undefined') return parseDeviceBrandInfo('');
    try {
      const bridge = (window as any).AndroidStorage;
      const raw = typeof bridge?.getDeviceBrand === 'function' ? bridge.getDeviceBrand() : '';
      return parseDeviceBrandInfo(raw);
    } catch {
      return parseDeviceBrandInfo('');
    }
  });
  const [batteryOptIgnored, setBatteryOptIgnored] = useState<boolean | null>(() => {
    if (typeof window === 'undefined') return null;
    try {
      const bridge = (window as any).AndroidStorage;
      if (typeof bridge?.isBatteryOptimizationIgnored === 'function') {
        const res = String(bridge.isBatteryOptimizationIgnored());
        if (res === 'true') return true;
        if (res === 'false') return false;
      }
    } catch {
      // ignore
    }
    return null;
  });

  const refreshNativeAlertStatus = useCallback(() => {
    if (typeof window === 'undefined') return;
    try {
      const bridge = (window as any).AndroidStorage;
      if (!bridge) return;
      if (typeof bridge.getDeviceBrand === 'function') {
        setDeviceBrandInfo(parseDeviceBrandInfo(bridge.getDeviceBrand()));
      }
      if (typeof bridge.isBatteryOptimizationIgnored === 'function') {
        const res = String(bridge.isBatteryOptimizationIgnored());
        setBatteryOptIgnored(res === 'true' ? true : res === 'false' ? false : null);
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshNativeAlertStatus();
    if (typeof window === 'undefined') return;
    const onResume = () => refreshNativeAlertStatus();
    const onVis = () => {
      if (document.visibilityState === 'visible') refreshNativeAlertStatus();
    };
    window.addEventListener('focus', onResume);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      window.removeEventListener('focus', onResume);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [refreshNativeAlertStatus]);

  useEffect(() => {
    if (showLeftMenuDrawer) {
      refreshNativeAlertStatus();
    }
  }, [showLeftMenuDrawer, refreshNativeAlertStatus]);

  const [fcmSyncStatus, setFcmSyncStatus] = useState<WebFcmSyncStatus | null>(null);
  const [showOptionalAlertTroubleshooting, setShowOptionalAlertTroubleshooting] = useState<boolean>(false);

  const bgAlertReadiness = useMemo(
    () =>
      evaluateBackgroundAlertReadiness({
        brandInfo: deviceBrandInfo,
        batteryOptimizationIgnored: batteryOptIgnored,
        alertsEnabled: reminderPrefs.enabled,
        nativeBridgeAvailable: isNativeAndroidApk,
        fcmStatus: fcmSyncStatus,
      }),
    [deviceBrandInfo, batteryOptIgnored, reminderPrefs.enabled, isNativeAndroidApk, fcmSyncStatus]
  );

  const [splashAnimReady, setSplashAnimReady] = useState<boolean>(false);
  const [splashDashboardMounted, setSplashDashboardMounted] = useState<boolean>(() => !showSplash);
  const handleSplashAnimReady = useCallback(() => {
    setSplashAnimReady(true);
  }, []);

  const dismissSplash = useCallback(() => {
    setSplashDashboardMounted(true);
    setSplashFadingOut(true);
  }, []);

  useEffect(() => {
    if (!showSplash) {
      setSplashDashboardMounted(true);
      return;
    }
    if (!splashAnimReady) {
      const fallbackTimer = setTimeout(() => {
        setSplashDashboardMounted(true);
        setSplashFadingOut(true);
      }, MOBILE_SPLASH_AUTO_DISMISS_MS + 6000);
      return () => clearTimeout(fallbackTimer);
    }
    // Mount dashboard quietly AFTER all splash animations settle, ~550ms before fade-out
    const premountTimer = setTimeout(() => {
      setSplashDashboardMounted(true);
    }, MOBILE_SPLASH_DASHBOARD_PREMOUNT_MS);
    const autoDismissTimer = setTimeout(() => {
      setSplashDashboardMounted(true);
      setSplashFadingOut(true);
    }, MOBILE_SPLASH_AUTO_DISMISS_MS);
    return () => {
      clearTimeout(premountTimer);
      clearTimeout(autoDismissTimer);
    };
  }, [showSplash, splashAnimReady]);

  useEffect(() => {
    if (!splashFadingOut) return;
    const hideTimer = setTimeout(() => {
      setShowSplash(false);
    }, MOBILE_SPLASH_FADE_MS);
    return () => clearTimeout(hideTimer);
  }, [splashFadingOut]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;
    const onSwMessage = (ev: MessageEvent) => {
      if (ev.data && ev.data.type === 'SW_BG_LOG_ENTRY' && ev.data.entry) {
        appendBackgroundServiceLog(ev.data.entry, false);
      }
    };
    navigator.serviceWorker.addEventListener('message', onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener('message', onSwMessage);
    };
  }, []);

  const showSafeBrowserNotification = useCallback(
    async (title: string, options: NotificationOptions) => {
      const tagKey = typeof options.tag === 'string' ? options.tag : '';
      const cleanBody = String(options.body || '');
      if (tagKey) {
        persistFiredAlertKey(tagKey, firedReminderKeysRef.current);
        try {
          if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: 'MARK_ALERT_FIRED',
              key: tagKey,
            });
          }
        } catch {
          // ignore
        }
      }
      try {
        const androidBridge = (window as any)?.AndroidStorage;
        if (androidBridge && typeof androidBridge.setItem === 'function') {
          if (tagKey) {
            androidBridge.setItem('__LAST_ALERT_ID__', tagKey);
          }
          const nowWeekMin = getCurrentWeeklyIstMinute();
          const scheduledMsg =
            typeof androidBridge.getItem === 'function'
              ? androidBridge.getItem(String(nowWeekMin))
              : null;
          const pendingReady =
            typeof androidBridge.getItem === 'function'
              ? androidBridge.getItem('__PENDING_READY__')
              : null;
          const stripEmoji = (s: string) => s.replace(/^[🔔🕌📢]\s*/u, '').trim();
          const isScheduledPrayer =
            tagKey.includes('-ATHAN-') || tagKey.includes('-JAMAAT-') || tagKey.includes('-JUMUAH-');
          const timeMatch = cleanBody.match(/\(\d{2}:\d{2}\s*[AP]M\)/i);
          const timeToken = timeMatch ? timeMatch[0] : '';
          if (
            pendingReady &&
            (pendingReady === cleanBody ||
              stripEmoji(pendingReady) === stripEmoji(cleanBody) ||
              (isScheduledPrayer && scheduledMsg && pendingReady === scheduledMsg) ||
              (isScheduledPrayer && timeToken && pendingReady.includes(timeToken)))
          ) {
            return;
          }
          const logCat: BackgroundLogCategory = tagKey.startsWith('timechange-')
            ? 'TIME_CHANGE'
            : tagKey.startsWith('notice-')
            ? 'NOTICE'
            : 'TRIGGER';
          appendBackgroundServiceLog(
            {
              source: 'NATIVE_BOOT_RECEIVER',
              category: logCat,
              status: 'FIRED',
              key: tagKey || `trigger-${Date.now()}`,
              title,
              detail: cleanBody,
            },
            false
          );
          androidBridge.setItem('__NOTIFY_TITLE__', title);
          androidBridge.setItem(
            '__PENDING_READY__',
            isScheduledPrayer && scheduledMsg ? scheduledMsg : cleanBody
          );
          androidBridge.setItem('__NOTIFY_NOW__', cleanBody);
          // Return immediately inside Native Android APK so WebView does not fire a second duplicate notification on top of Native NotificationManager
          return;
        }
      } catch {
        // ignore
      }
      const logCat: BackgroundLogCategory = tagKey.startsWith('timechange-')
        ? 'TIME_CHANGE'
        : tagKey.startsWith('notice-')
        ? 'NOTICE'
        : 'TRIGGER';
      appendBackgroundServiceLog(
        {
          source: isNativeAndroidApk ? 'NATIVE_BOOT_RECEIVER' : 'MOBILE_WEB',
          category: logCat,
          status: 'FIRED',
          key: tagKey || `trigger-${Date.now()}`,
          title,
          detail: cleanBody,
        },
        false
      );
      if (
        typeof window === 'undefined' ||
        !('Notification' in window) ||
        Notification.permission !== 'granted'
      ) {
        return;
      }
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        try {
          let reg = await navigator.serviceWorker.getRegistration();
          if (!reg) {
            reg = await navigator.serviceWorker.register('/sw.js').catch(() => undefined);
          }
          if (reg && typeof reg.showNotification === 'function') {
            await reg.showNotification(title, options);
            return;
          }
        } catch {
          // Fall through to safe desktop Notification constructor check
        }
      }
      try {
        new Notification(title, options);
      } catch {
        // Mobile browsers block direct Notification constructor without ServiceWorkerRegistration; in-app banner is already shown
      }
    },
    []
  );

  // Register Service Worker & Firebase Cloud Messaging (FCM) right after splash completes (zero main-thread jank during launch animation)
  useEffect(() => {
    if (typeof window === 'undefined' || showSplash) return;
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker
        .register('/sw.js')
        .then((reg) => {
          reg?.active?.postMessage({
            type: 'SET_ALERTS_ENABLED',
            alertsEnabled: reminderPrefs.enabled,
          });
          reg?.active?.postMessage({
            type: 'SET_SEHRI_IFTAR_PREFS',
            prefs: normalizeSehriIftarNotificationPrefs(reminderPrefs),
          });
        })
        .catch(() => {});
    }

    const runFcmSync = () => {
      void syncWebFcmRegistration({
        alertsEnabled: reminderPrefs.enabled,
        brand: deviceBrandInfo.brandDisplayName,
      }).then((res) => {
        setFcmSyncStatus(res.status);
      });
    };

    const askPermAndSync = () => {
      if ('Notification' in window && Notification.permission === 'default') {
        try {
          Notification.requestPermission()
            .then((perm) => {
              setBrowserNotifPerm(perm);
              runFcmSync();
            })
            .catch(() => {});
        } catch {
          // ignore
        }
      } else {
        if ('Notification' in window) {
          setBrowserNotifPerm(Notification.permission);
        }
        runFcmSync();
      }
    };

    askPermAndSync();

    const onVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        runFcmSync();
      }
    };
    const onFirstInteraction = () => {
      tvAudio.unlock();
      askPermAndSync();
    };
    window.addEventListener('pointerdown', onFirstInteraction, { once: true, passive: true });
    window.addEventListener('touchstart', onFirstInteraction, { once: true, passive: true });
    window.addEventListener('click', onFirstInteraction, { once: true, passive: true });
    window.addEventListener('focus', onVisibilityOrFocus);
    document.addEventListener('visibilitychange', onVisibilityOrFocus);

    const unsubFcmForeground = subscribeForegroundFcmMessages((payload) => {
      if (!reminderPrefs.enabled) return;
      void showSafeBrowserNotification(payload.title, {
        body: payload.body,
        icon: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
        badge: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
        tag: payload.tag,
      });
    });

    return () => {
      window.removeEventListener('pointerdown', onFirstInteraction);
      window.removeEventListener('touchstart', onFirstInteraction);
      window.removeEventListener('click', onFirstInteraction);
      window.removeEventListener('focus', onVisibilityOrFocus);
      document.removeEventListener('visibilitychange', onVisibilityOrFocus);
      unsubFcmForeground();
    };
  }, [showSplash, reminderPrefs.enabled, deviceBrandInfo.brandDisplayName, showSafeBrowserNotification]);

  const lastNativeSyncSigRef = useRef<string>('');
  useEffect(() => {
    if (hasUnsavedChangesRef.current) return;
    if (showSplash) return;
    const snap = serializePrayerScheduleSnapshot(cfg);
    const siNorm = normalizeSehriIftarNotificationPrefs(reminderPrefs);
    const sig = `${reminderPrefs.enabled ? '1' : '0'}|hi|${JSON.stringify(snap)}|${cfg.ram?.sehriAdjustmentMin ?? 0}|${cfg.ram?.iftarAdjustmentMin ?? 0}|${cfg.ram?.manualTimetable?.updatedAt ?? 0}|${JSON.stringify(siNorm)}`;
    if (lastNativeSyncSigRef.current === sig) return;
    lastNativeSyncSigRef.current = sig;
    const timer = setTimeout(() => {
      syncNativeAndroidPrayerSchedule(cfg, reminderPrefs.enabled, 'hi', reminderPrefs);
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
        navigator.serviceWorker.ready
          .then((reg) => {
            reg?.active?.postMessage({
              type: 'SET_SEHRI_IFTAR_PREFS',
              prefs: siNorm,
            });
          })
          .catch(() => {});
      }
    }, 0);
    return () => clearTimeout(timer);
  }, [showSplash, cfg, reminderPrefs]);

  // Live 1-second IST clock ONLY when viewing Public Live Timings (zero background ticks while editing Admin times!)
  useEffect(() => {
    if (isUnlocked || unauthViewMode !== 'public' || showSplash) return;
    setLiveDate(new Date());
    const timer = setInterval(() => {
      setLiveDate(new Date());
    }, 1000);
    const onResume = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        setLiveDate(new Date());
      }
    };
    window.addEventListener('focus', onResume);
    document.addEventListener('visibilitychange', onResume);
    return () => {
      clearInterval(timer);
      window.removeEventListener('focus', onResume);
      document.removeEventListener('visibilitychange', onResume);
    };
  }, [isUnlocked, unauthViewMode, showSplash]);

  const istClock = getIstClockParts(liveDate);
  const nowSec = istClock.nowSec;
  const nowMin = nowSec / 60;
  const isFriday = istClock.weekday === 5;
  const isJumahActiveFriday = isFriday && cfg.jumah.on !== false;
  const { currentIndex: pubCurIndex, nextIndex: pubNxtIndex } = getPrayerIndices(
    cfg.prayers,
    nowMin,
    isJumahActiveFriday,
    cfg.jumah,
    cfg.sunrise,
    cfg.sunset
  );
  const hijriLive = useMemo(
    () => computeHijriAndRamadan(getIstWallClockNoonDate(liveDate), cfg.hijriOffset),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [istClock.dateKey, cfg.hijriOffset]
  );

  const mobileSehriIftarState = useMemo(
    () => getMobileSehriIftarState(cfg, liveDate),
    [cfg, liveDate]
  );
  const sehriIftarPrefs = useMemo(
    () => normalizeSehriIftarNotificationPrefs(reminderPrefs),
    [reminderPrefs]
  );

  // Next prayer event (Athan or Jamaat) for Public Worshipper View countdown banner
  const publicNextEvent = (() => {
    const list = (
      isJumahActiveFriday
        ? cfg.prayers.map((p, idx) => (idx === 1 ? cfg.jumah : p))
        : cfg.prayers
    ).filter((p) => p.on !== false);
    const activeList = list.length > 0 ? list : cfg.prayers;
    let bestJamaat = activeList[0];
    let bestAthan = activeList[0];
    let minJ = Infinity;
    let minA = Infinity;
    activeList.forEach((p) => {
      const athanSec = toMin(p.adhan) * 60;
      const jamaatSec = getEffectiveJamaatMin(p) * 60;
      const dj = (jamaatSec - nowSec + 86400) % 86400;
      if (dj < minJ) {
        minJ = dj;
        bestJamaat = p;
      }
      const da = (athanSec - nowSec + 86400) % 86400;
      if (da < minA) {
        minA = da;
        bestAthan = p;
      }
    });
    const useAthan = minA > 0 && minA <= cfg.cd.beforeAthanShow * 60 && minA < minJ;
    return {
      prayer: useAthan ? bestAthan : bestJamaat,
      seconds: useAthan ? minA : minJ,
      type: useAthan ? ('ATHAN' as const) : ('JAMAAT' as const),
      timeStr: useAthan ? bestAthan.adhan : bestJamaat.jamaat,
    };
  })();

  const fireBrowserAndInAppReminder = useCallback(
    (reminder: DuePrayerReminder) => {
      setActiveAlertBanner(reminder);
      const hasUserActivated =
        typeof navigator === 'undefined' ||
        !(navigator as any).userActivation ||
        Boolean((navigator as any).userActivation.hasBeenActive);
      if (reminderPrefs.playSound && hasUserActivated) {
        tvAudio.unlock();
        tvAudio.playBell();
      }
      if (
        reminderPrefs.vibrate &&
        hasUserActivated &&
        typeof navigator !== 'undefined' &&
        'vibrate' in navigator
      ) {
        try {
          navigator.vibrate([250, 120, 250, 120, 400]);
        } catch {
          // ignore vibrate restrictions
        }
      }
      void showSafeBrowserNotification(reminder.title, {
        body: reminder.body,
        icon: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
        badge: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
        tag: reminder.key,
      });
    },
    [reminderPrefs.playSound, reminderPrefs.vibrate, showSafeBrowserNotification]
  );

  const latestCfgRef = useRef(cfg);
  latestCfgRef.current = cfg;
  const latestReminderPrefsRef = useRef(reminderPrefs);
  latestReminderPrefsRef.current = reminderPrefs;
  const fireReminderRef = useRef(fireBrowserAndInAppReminder);
  fireReminderRef.current = fireBrowserAndInAppReminder;
  const lastCheckedIstMinKeyRef = useRef<string>('');

  // Check due prayer reminders at minute boundaries against the SAVED schedule (never against unsaved + / - edits)
  useEffect(() => {
    if (!reminderPrefs.enabled) return;
    const runCheck = (force: boolean) => {
      if (hasUnsavedChangesRef.current) return;
      const now = new Date();
      const ist = getIstClockParts(now);
      const dateKey = getIstDateKey(now);
      const minKey = `${dateKey}:${Math.floor(ist.nowSec / 60)}`;
      if (!force && lastCheckedIstMinKeyRef.current === minKey) return;
      lastCheckedIstMinKeyRef.current = minKey;
      const c = committedCfgRef.current;
      const masjidTitle = c.masjid || c.masjidShort || 'Jama Masjid Kodwatand, Lalpania';
      const dueList = checkAllDuePrayerReminders(
        c.prayers,
        c.jumah,
        latestReminderPrefsRef.current,
        ist.nowSec,
        ist.weekday === 5,
        masjidTitle,
        dateKey,
        firedReminderKeysRef.current,
        'hi'
      );

      // Also check separate customizable Sehri & Iftar alerts
      const todayHijri = computeHijriAndRamadan(now, c.hijriOffset);
      const dailySI = resolveDailySehriIftar(c, todayHijri, dateKey);
      const dueSI = checkDueSehriIftarAlerts({
        sehriEndHHMM: dailySI.sehriEnd,
        iftarHHMM: dailySI.iftar,
        alertsMasterEnabled: latestReminderPrefsRef.current.enabled,
        prefs: normalizeSehriIftarNotificationPrefs(latestReminderPrefsRef.current),
        nowSec: ist.nowSec,
        dateKey,
        alreadyFiredKeys: firedReminderKeysRef.current,
        lang: 'hi',
      });
      const combinedDue: DuePrayerReminder[] = [
        ...dueList,
        ...dueSI.map((si) => ({
          key: si.key,
          prayerName: si.eventKind === 'SEHRI' ? 'सेहरी' : 'इफ़्तार',
          prayerEn: si.eventKind,
          type: si.eventKind,
          leadMin: si.leadMin,
          targetTime12: si.targetTime12,
          masjidName: masjidTitle,
          logoUrl: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
          title: si.title,
          body: si.body,
        })),
      ];

      combinedDue.forEach((due, idx) => {
        if (!firedReminderKeysRef.current.has(due.key)) {
          persistFiredAlertKey(due.key, firedReminderKeysRef.current);
          if (idx === 0) {
            fireReminderRef.current(due);
          } else {
            // Stagger multiple due reminders by 350ms so Android NotificationManager.notify((int) System.currentTimeMillis(), ...) never overwrites two simultaneous notifications
            setTimeout(() => {
              fireReminderRef.current(due);
            }, idx * 350);
          }
        }
      });
    };
    runCheck(true);
    const id = setInterval(() => runCheck(false), 10000);
    const onVis = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        runCheck(true);
      }
    };
    window.addEventListener('focus', onVis);
    document.addEventListener('visibilitychange', onVis);
    return () => {
      clearInterval(id);
      window.removeEventListener('focus', onVis);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [reminderPrefs.enabled]);

  const checkAndFireNewNotice = useCallback(
    (incomingCfg: MasjidConfig) => {
      const mName = incomingCfg.masjid || incomingCfg.masjidShort || 'Jama Masjid Kodwatand, Lalpania';

      // 1. Check if any Prayer Time (Athan or Jamaat) changed
      const prevPrayers = lastSeenPrayersRef.current;
      const activeLang: AppLanguage = 'hi';
      const changedPrayerItems = detectPrayerTimeChanges(prevPrayers, incomingCfg);
      if (changedPrayerItems.length > 0) {
        const changedEns = changedPrayerItems.map((c) => c.en);
        clearFiredAlertKeysForPrayers(changedEns, firedReminderKeysRef.current);
        try {
          if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
            navigator.serviceWorker.controller.postMessage({
              type: 'CLEAR_PRAYER_FIRED_KEYS',
              prayers: changedEns,
            });
          }
        } catch {
          // ignore
        }
      }
      const timeChangeAlert = checkPrayerTimeChanges(prevPrayers, incomingCfg, mName, activeLang);
      const nextPrayersSnap = serializePrayerScheduleSnapshot(incomingCfg);
      lastSeenPrayersRef.current = nextPrayersSnap;
      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(LAST_SEEN_PRAYERS_STORAGE_KEY, JSON.stringify(nextPrayersSnap));
        } catch {
          // ignore storage error
        }
      }
      if (reminderPrefs.enabled && timeChangeAlert && !firedReminderKeysRef.current.has(timeChangeAlert.key)) {
        persistFiredAlertKey(timeChangeAlert.key, firedReminderKeysRef.current);
        fireBrowserAndInAppReminder(timeChangeAlert);
      }

      // 2. Check if Masjid Notice / Announcement changed
      const nextText = (incomingCfg.annText || '').trim();
      const prevText = lastSeenNoticeRef.current;
      const noticeAlert = checkNewNoticePosted(
        prevText,
        nextText,
        incomingCfg.annEnabled,
        mName,
        activeLang
      );
      if (nextText) {
        lastSeenNoticeRef.current = nextText;
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LAST_SEEN_NOTICE_STORAGE_KEY, nextText);
          } catch {
            // ignore storage error
          }
        }
      }
      if (reminderPrefs.enabled && noticeAlert && !firedReminderKeysRef.current.has(noticeAlert.key)) {
        persistFiredAlertKey(noticeAlert.key, firedReminderKeysRef.current);
        fireBrowserAndInAppReminder(noticeAlert);
      }
    },
    [reminderPrefs.enabled, cfg.language, fireBrowserAndInAppReminder]
  );

  const hasHydratedFromCloudRef = useRef<boolean>(false);
  const lastLocalSaveMsRef = useRef<number>(0);
  const [cloudHydrationTick, setCloudHydrationTick] = useState<number>(0);

  useEffect(() => {
    if (typeof document !== 'undefined' && isStandaloneMobile) {
      document.title = `Jama Masjid App — ${cfg.masjid || 'Jama Masjid Kodwatand'}`;
    }
  }, [isStandaloneMobile, cfg.masjid]);

  const checkAndFireNewNoticeRef = useRef(checkAndFireNewNotice);
  checkAndFireNewNoticeRef.current = checkAndFireNewNotice;

  useEffect(() => {
    if (showSplash) return;
    const unsubAuth = subscribeToFirebaseAuth((user) => {
      setFirebaseUser(user);
      if (user?.email) {
        setRecoveryEmail(user.email);
      }
    });
    return () => unsubAuth();
  }, [showSplash]);

  useEffect(() => {
    if (showSplash) return;
    hasHydratedFromCloudRef.current = false;
    const unsubFirestore = subscribeToFirestoreMasjidConfig((firestoreCfg, rawSchema, meta) => {
      if (meta?.ownerId) {
        setActiveOwnerId(meta.ownerId);
      }
      const incomingTs = Number(rawSchema?.updatedAt) || 0;
      if (
        lastLocalSaveMsRef.current > 0 &&
        incomingTs > 0 &&
        incomingTs < lastLocalSaveMsRef.current
      ) {
        return;
      }
      const wasHydrated = hasHydratedFromCloudRef.current;
      hasHydratedFromCloudRef.current = true;
      const isOutsidePostSaveCooldown = Date.now() - lastLocalSaveMsRef.current > 3500;
      if (isOutsidePostSaveCooldown) {
        checkAndFireNewNoticeRef.current(firestoreCfg);
      }
      if (!hasUnsavedChangesRef.current && isOutsidePostSaveCooldown) {
        committedCfgRef.current = clone(firestoreCfg);
        latestCfgRef.current = firestoreCfg;
        setCfg(firestoreCfg);
        saveConfigToStorage(firestoreCfg, false, { masjidId: activeMasjidId });
        if (firestoreCfg.mobilePin) {
          setNewPinDraft(firestoreCfg.mobilePin);
        }
      }
      setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
      if (!wasHydrated) {
        setCloudHydrationTick((n) => n + 1);
      }
    }, activeMasjidId);
    return () => {
      unsubFirestore();
    };
  }, [showSplash, activeMasjidId]);

  useEffect(() => {
    if (!hasUnsavedChangesRef.current && Date.now() - lastLocalSaveMsRef.current > 3500) {
      const nextClone = clone(config);
      committedCfgRef.current = clone(config);
      latestCfgRef.current = nextClone;
      setCfg(nextClone);
    }
    if (config.mobilePin) {
      setNewPinDraft(config.mobilePin);
    }
  }, [config]);

  useEffect(() => {
    if (!hasHydratedFromCloudRef.current) return;
    let active = true;
    const syncSunAndMaghrib = () => {
      if (!hasHydratedFromCloudRef.current || hasUnsavedChangesRef.current) return;
      fetchSunriseSunset(
        cfg.loc.lat,
        cfg.loc.lng,
        cfg.loc.sunriseOffsetMin,
        cfg.loc.sunsetOffsetMin
      ).then((sun) => {
        if (!active || !sun || !hasHydratedFromCloudRef.current || hasUnsavedChangesRef.current) return;
        const prev = latestCfgRef.current;
        const result = evaluateAutoMaghribSunSync(
          prev,
          lastSeenPrayersRef.current,
          sun.rawSunrise,
          sun.rawSunset,
          'hi'
        );
        if (!result) return;
        const { nextCfg: next, nextSnap: snap, maghribChanged, timeChangeAlert } = result;
        lastSeenPrayersRef.current = snap;
        committedCfgRef.current = clone(next);
        latestCfgRef.current = next;
        if (typeof window !== 'undefined') {
          try {
            localStorage.setItem(LAST_SEEN_PRAYERS_STORAGE_KEY, JSON.stringify(snap));
          } catch {
            // ignore
          }
        }
        // Save locally only — never write to Firebase from background sun calculation
        saveConfigToStorage(next, false, { masjidId: activeMasjidIdRef.current });
        setCfg(next);
        if (maghribChanged) {
          clearFiredAlertKeysForPrayers(['MAGHRIB'], firedReminderKeysRef.current);
          try {
            if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
              navigator.serviceWorker.controller.postMessage({
                type: 'CLEAR_PRAYER_FIRED_KEYS',
                prayers: ['MAGHRIB'],
              });
            }
          } catch {
            // ignore
          }
          if (
            timeChangeAlert &&
            latestReminderPrefsRef.current.enabled &&
            !firedReminderKeysRef.current.has(timeChangeAlert.key)
          ) {
            persistFiredAlertKey(timeChangeAlert.key, firedReminderKeysRef.current);
            fireReminderRef.current(timeChangeAlert);
          }
        }
      });
    };
    syncSunAndMaghrib();
    const sunInterval = setInterval(syncSunAndMaghrib, 30 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(sunInterval);
    };
  }, [cfg.loc.lat, cfg.loc.lng, cfg.loc.sunriseOffsetMin, cfg.loc.sunsetOffsetMin, istClock.dateKey, cloudHydrationTick]);

  // Live Open-Meteo weather for the atmospheric Mobile Sky Hero (deferred until splash completes)
  useEffect(() => {
    if (isUnlocked || showSplash) return;
    let active = true;
    const pullWeather = () => {
      fetchOpenMeteoWeather(cfg.loc.lat, cfg.loc.lng)
        .then((wx) => {
          if (active && wx) setLiveWeather(wx);
        })
        .catch(() => {});
    };
    pullWeather();
    const wxTimer = setInterval(pullWeather, 30 * 60 * 1000);
    return () => {
      active = false;
      clearInterval(wxTimer);
    };
  }, [isUnlocked, showSplash, cfg.loc.lat, cfg.loc.lng]);

  const activePin =
    cfg.mobilePin &&
    /^\d{4}$/.test(cfg.mobilePin) &&
    cfg.mobilePin !== '1234' &&
    cfg.mobilePin !== '7860'
      ? cfg.mobilePin
      : MASTER_ADMIN_PIN;

  const verifyPinAttempt = useCallback(
    (candidate: string) => {
      const nowMs = Date.now();
      if (lockoutUntilMs > nowMs) {
        const waitSec = Math.ceil((lockoutUntilMs - nowMs) / 1000);
        setPinError(`Too many failed attempts. Please wait ${waitSec}s.`);
        return;
      }
      const clean = (candidate || '').replace(/\D/g, '');
      if (clean.length < 4) {
        setPinError('Please enter all 4 digits.');
        return;
      }
      // Explicitly block legacy 1234 / 7860 and allow 1995 master password or active custom PIN
      const isMatch =
        clean !== '1234' &&
        clean !== '7860' &&
        (clean === MASTER_ADMIN_PIN || clean === activePin);
      if (isMatch) {
        setIsUnlocked(true);
        setActiveHomeSheet(null);
        setUnauthViewMode('public');
        setPinError(null);
        setFailedPinAttempts(0);
        setLockoutUntilMs(0);
        pinDigitsRef.current = ['', '', '', ''];
        setPinDigits(['', '', '', '']);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
        }
        showToast('Admin Panel unlocked!');
      } else {
        const nextFails = failedPinAttempts + 1;
        setFailedPinAttempts(nextFails);
        pinDigitsRef.current = ['', '', '', ''];
        setPinDigits(['', '', '', '']);
        pinBoxRefs.current[0]?.focus();
        if (nextFails >= 5) {
          setLockoutUntilMs(Date.now() + 30000);
          setPinError('Security Lockout: 5 failed attempts. Wait 30 seconds.');
        } else {
          setPinError('Incorrect password. Access denied.');
        }
      }
    },
    [activePin, failedPinAttempts, lockoutUntilMs]
  );

  const updateDigitsState = useCallback(
    (nextArr: string[], focusIdx?: number) => {
      pinDigitsRef.current = nextArr;
      setPinDigits([...nextArr]);
      if (typeof focusIdx === 'number' && focusIdx >= 0 && focusIdx <= 3) {
        pinBoxRefs.current[focusIdx]?.focus();
      }
      const joined = nextArr.join('');
      if (nextArr.every((d) => d.length === 1) && joined.length === 4) {
        setTimeout(() => verifyPinAttempt(joined), 180);
      }
    },
    [verifyPinAttempt]
  );

  const handleBoxChange = useCallback(
    (idx: number, rawVal: string) => {
      setPinError(null);
      const digitsOnly = (rawVal || '').replace(/\D/g, '');
      if (digitsOnly.length > 1) {
        // Handle multi-digit paste or fast mobile keyboard input across boxes
        const nextArr = [...pinDigitsRef.current];
        for (let i = 0; i < digitsOnly.length && idx + i < 4; i++) {
          nextArr[idx + i] = digitsOnly[i];
        }
        const nextFocus = Math.min(3, idx + digitsOnly.length);
        updateDigitsState(nextArr, nextFocus);
        return;
      }
      const nextArr = [...pinDigitsRef.current];
      nextArr[idx] = digitsOnly;
      const nextFocus = digitsOnly && idx < 3 ? idx + 1 : idx;
      updateDigitsState(nextArr, nextFocus);
    },
    [updateDigitsState]
  );

  const handleBoxKeyDown = useCallback(
    (idx: number, e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === 'Backspace') {
        e.preventDefault();
        setPinError(null);
        const nextArr = [...pinDigitsRef.current];
        if (nextArr[idx]) {
          nextArr[idx] = '';
          updateDigitsState(nextArr, idx);
        } else if (idx > 0) {
          nextArr[idx - 1] = '';
          updateDigitsState(nextArr, idx - 1);
        }
      } else if (e.key === 'ArrowLeft' && idx > 0) {
        e.preventDefault();
        pinBoxRefs.current[idx - 1]?.focus();
      } else if (e.key === 'ArrowRight' && idx < 3) {
        e.preventDefault();
        pinBoxRefs.current[idx + 1]?.focus();
      } else if (e.key === 'Enter') {
        e.preventDefault();
        verifyPinAttempt(pinDigitsRef.current.join(''));
      }
    },
    [updateDigitsState, verifyPinAttempt]
  );

  const handlePinDigit = useCallback(
    (digit: string) => {
      setPinError(null);
      const cur = [...pinDigitsRef.current];
      const firstEmpty = cur.findIndex((d) => !d);
      if (firstEmpty === -1) {
        // All 4 boxes already filled -> start fresh at box 0
        const fresh = [digit, '', '', ''];
        updateDigitsState(fresh, 1);
      } else {
        cur[firstEmpty] = digit;
        const nextFocus = firstEmpty < 3 ? firstEmpty + 1 : 3;
        updateDigitsState(cur, nextFocus);
      }
    },
    [updateDigitsState]
  );

  const handlePinBackspace = useCallback(() => {
    setPinError(null);
    const cur = [...pinDigitsRef.current];
    for (let i = 3; i >= 0; i--) {
      if (cur[i]) {
        cur[i] = '';
        updateDigitsState(cur, i);
        return;
      }
    }
  }, [updateDigitsState]);

  const handlePinClear = useCallback(() => {
    setPinError(null);
    updateDigitsState(['', '', '', ''], 0);
  }, [updateDigitsState]);

  useEffect(() => {
    if (isUnlocked || unauthViewMode !== 'admin' || showForgotPassword) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }
      if (/^[0-9]$/.test(e.key)) {
        e.preventDefault();
        handlePinDigit(e.key);
      } else if (e.key === 'Backspace') {
        e.preventDefault();
        handlePinBackspace();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handlePinClear();
        setActiveHomeSheet(null);
        setUnauthViewMode('public');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        verifyPinAttempt(pinDigitsRef.current.join(''));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isUnlocked, unauthViewMode, showForgotPassword, handlePinDigit, handlePinBackspace, handlePinClear, verifyPinAttempt]);

  const handleChangeActiveHomeSheet = useCallback((sheet: MobileHomeSheetType) => {
    setActiveHomeSheet(sheet);
    setUnauthViewMode(sheet === 'admin' ? 'admin' : sheet === 'islamic_dates' ? 'dates' : 'public');
  }, []);

  const handleLockMobile = useCallback(() => {
    setIsUnlocked(false);
    setActiveHomeSheet(null);
    setUnauthViewMode('public');
    pinDigitsRef.current = ['', '', '', ''];
    setPinDigits(['', '', '', '']);
    setPinError(null);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('masjid-mobile-pin-unlocked');
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (toastExitTimerRef.current) clearTimeout(toastExitTimerRef.current);
    };
  }, []);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    if (toastExitTimerRef.current) clearTimeout(toastExitTimerRef.current);
    setToastExiting(false);
    setToastMsg(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastExiting(true);
      toastExitTimerRef.current = setTimeout(() => {
        setToastMsg(null);
        setToastExiting(false);
      }, 180);
    }, 2400);
  }, []);

  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const localSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const customSyncUrlRef = useRef(customSyncUrl);
  customSyncUrlRef.current = customSyncUrl;

  const performSyncToTv = useCallback(
    async (targetCfg: MasjidConfig, options?: { silent?: boolean }) => {
      const silent = Boolean(options?.silent);
      const mName = targetCfg.masjid || targetCfg.masjidShort || 'Jama Masjid Kodwatand, Lalpania';
      const activeLang: AppLanguage = 'hi';

      // Compare against last committed config & prayer snapshot so pressing Save without changes
      // (or stepping +1 and -1 back to original time) makes ZERO Firebase writes and sends ZERO notifications.
      const baselinePrayers =
        lastSeenPrayersRef.current || serializePrayerScheduleSnapshot(committedCfgRef.current);
      const changedPrayerItems = detectPrayerTimeChanges(baselinePrayers, targetCfg);
      const timeChangeAlert =
        changedPrayerItems.length > 0
          ? checkPrayerTimeChanges(baselinePrayers, targetCfg, mName, activeLang)
          : null;

      const trimmedNotice = (targetCfg.annText || '').trim();
      const prevNotice =
        lastSeenNoticeRef.current !== null
          ? lastSeenNoticeRef.current
          : (committedCfgRef.current?.annText || '').trim();
      const isNewNotice =
        targetCfg.annEnabled &&
        Boolean(trimmedNotice) &&
        prevNotice !== '' &&
        prevNotice.trim() !== trimmedNotice;

      const hasAnyConfigChange = hasConfigChangedSinceLastSave(committedCfgRef.current, targetCfg);

      if (!hasAnyConfigChange && changedPrayerItems.length === 0 && !isNewNotice) {
        hasUnsavedChangesRef.current = false;
        setHasUnsavedChanges(false);
        if (!silent) {
          showToast('No changes to save');
        }
        return;
      }

      if (!silent) {
        setIsSyncing(true);
      }
      try {
        const activeSyncUrl = customSyncUrlRef.current;
        if (typeof window !== 'undefined' && activeSyncUrl.trim()) {
          localStorage.setItem(SYNC_URL_STORAGE_KEY, activeSyncUrl.trim());
        }

        const noticeAlert = isNewNotice ? buildNoticeNotification(trimmedNotice, mName, activeLang) : null;
        const activeAlertObj = noticeAlert || timeChangeAlert;
        const alertTuple: [string, string, string] | undefined = activeAlertObj
          ? [activeAlertObj.key, activeAlertObj.title, activeAlertObj.body]
          : undefined;

        const currentMasjidId = activeMasjidIdRef.current;
        if (changedPrayerItems.length > 0 && committedCfgRef.current?.prayers) {
          persistManualPrayerTimeChangesToStorage(
            currentMasjidId,
            committedCfgRef.current.prayers,
            targetCfg.prayers,
            getIstClockParts(new Date()).istDate
          );
        }
        lastLocalSaveMsRef.current = Date.now();
        saveConfigToStorage(targetCfg, false, {
          skipNativeScheduleSync: false,
          masjidId: currentMasjidId,
          markLocalEdit: true,
        });
        onSaveRef.current(targetCfg);
        let syncedOk = false;
        let authPermissionHint: string | null = null;
        try {
          const pinForSync =
            targetCfg.mobilePin &&
            /^\d{4}$/.test(targetCfg.mobilePin) &&
            targetCfg.mobilePin !== '1234' &&
            targetCfg.mobilePin !== '7860'
              ? targetCfg.mobilePin
              : MASTER_ADMIN_PIN;
          syncedOk = await saveMasjidConfigToFirestore(targetCfg, alertTuple, currentMasjidId, {
            pinUnlocked: true,
            adminPin: pinForSync,
          });
        } catch (err) {
          syncedOk = false;
          const msg = err instanceof Error ? err.message : String(err || '');
          if (msg.toLowerCase().includes('permission') || msg.toLowerCase().includes('insufficient')) {
            authPermissionHint = 'Cloud sync temporarily unavailable. Saved locally.';
          }
        }

        if (syncedOk) {
          hasHydratedFromCloudRef.current = true;
          committedCfgRef.current = clone(targetCfg);

          const nextPrayersSnap = serializePrayerScheduleSnapshot(targetCfg);
          lastSeenPrayersRef.current = nextPrayersSnap;
          if (typeof window !== 'undefined') {
            try {
              localStorage.setItem(LAST_SEEN_PRAYERS_STORAGE_KEY, JSON.stringify(nextPrayersSnap));
            } catch {
              // ignore
            }
          }

          if (trimmedNotice) {
            lastSeenNoticeRef.current = trimmedNotice;
            if (typeof window !== 'undefined') {
              try {
                localStorage.setItem(LAST_SEEN_NOTICE_STORAGE_KEY, trimmedNotice);
              } catch {
                // ignore
              }
            }
          }

          if (changedPrayerItems.length > 0) {
            const changedEns = changedPrayerItems.map((c) => c.en);
            clearFiredAlertKeysForPrayers(changedEns, firedReminderKeysRef.current);
            try {
              if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && navigator.serviceWorker.controller) {
                navigator.serviceWorker.controller.postMessage({
                  type: 'CLEAR_PRAYER_FIRED_KEYS',
                  prayers: changedEns,
                });
              }
            } catch {
              // ignore
            }
          }

          // Trigger notification ONLY after Save succeeds and an actual prayer time or notice changed, preventing duplicates
          if (
            timeChangeAlert &&
            latestReminderPrefsRef.current.enabled &&
            !firedReminderKeysRef.current.has(timeChangeAlert.key)
          ) {
            persistFiredAlertKey(timeChangeAlert.key, firedReminderKeysRef.current);
            fireReminderRef.current(timeChangeAlert);
          }
          if (
            noticeAlert &&
            latestReminderPrefsRef.current.enabled &&
            !firedReminderKeysRef.current.has(noticeAlert.key)
          ) {
            persistFiredAlertKey(noticeAlert.key, firedReminderKeysRef.current);
            fireReminderRef.current(noticeAlert);
          }
        }

        if (latestCfgRef.current === targetCfg || !hasConfigChangedSinceLastSave(targetCfg, latestCfgRef.current)) {
          hasUnsavedChangesRef.current = false;
          setHasUnsavedChanges(false);
        }
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        if (!silent) {
          showToast(
            authPermissionHint
              ? authPermissionHint
              : !syncedOk
              ? 'Saved locally (Cloud sync will retry when online)'
              : timeChangeAlert
              ? 'Prayer time updated & notification sent!'
              : isNewNotice
              ? 'New Notice posted & notification sent!'
              : 'Saved & synced live to Masjid TV & Firebase!'
          );
        }
      } finally {
        if (!silent) {
          setIsSyncing(false);
        }
      }
    },
    [showToast]
  );

  // Tapping + or − (or editing fields) updates ONLY local draft state in memory.
  // It NEVER writes to Firebase and NEVER triggers notifications until the user explicitly presses Save.
  const applyAndSync = useCallback(
    (updater: (prev: MasjidConfig) => MasjidConfig) => {
      const next = updater(fastCopyConfig(latestCfgRef.current));
      latestCfgRef.current = next;
      setCfg(next);
      const isDirty = hasConfigChangedSinceLastSave(committedCfgRef.current, next);
      hasUnsavedChangesRef.current = isDirty;
      setHasUnsavedChanges(isDirty);
    },
    []
  );

  useEffect(() => {
    return () => {
      if (localSaveTimerRef.current) {
        clearTimeout(localSaveTimerRef.current);
        localSaveTimerRef.current = null;
      }
    };
  }, []);

  const handleManualSyncToTv = async () => {
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
    }
    await performSyncToTv(latestCfgRef.current, { silent: false });
  };

  const handleSyncPresentationToTv = useCallback(
    async (nextCfg: MasjidConfig, toastMessage?: string) => {
      latestCfgRef.current = nextCfg;
      setCfg(nextCfg);
      await performSyncToTv(nextCfg, { silent: true });
      if (toastMessage) {
        showToast(toastMessage);
      }
    },
    [performSyncToTv, showToast]
  );

  const handlePullFromTv = async () => {
    setIsSyncing(true);
    try {
      const currentMasjidId = activeMasjidIdRef.current;
      const remote = await fetchConfigFromServer(customSyncUrl, currentMasjidId);
      if (remote) {
        hasHydratedFromCloudRef.current = true;
        checkAndFireNewNotice(remote.config);
        committedCfgRef.current = clone(remote.config);
        latestCfgRef.current = remote.config;
        hasUnsavedChangesRef.current = false;
        setHasUnsavedChanges(false);
        setCfg(remote.config);
        saveConfigToStorage(remote.config, false, { masjidId: currentMasjidId });
        onSave(remote.config);
        setLastSyncedAt(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' }));
        showToast('Loaded latest settings from TV!');
      } else {
        showToast('Using current saved settings');
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleWorkspaceSwitch = useCallback(
    (params: { masjidId: string; config?: MasjidConfig; ownerId?: string; isNewlyCreated?: boolean }) => {
      const nextId = normalizeMasjidId(params.masjidId);
      setActiveMasjidIdInStorage(nextId);
      setInternalMasjidId(nextId);
      activeMasjidIdRef.current = nextId;
      if (params.ownerId) {
        setActiveOwnerId(params.ownerId);
      } else if (nextId === DEFAULT_MASJID_ID) {
        setActiveOwnerId('masjid_pin_admin');
      } else {
        setActiveOwnerId(null);
      }
      hasHydratedFromCloudRef.current = false;
      lastLocalSaveMsRef.current = 0;
      hasUnsavedChangesRef.current = false;
      setHasUnsavedChanges(false);
      if (params.config) {
        const cloned = clone(params.config);
        committedCfgRef.current = clone(params.config);
        latestCfgRef.current = cloned;
        setCfg(cloned);
        saveConfigToStorage(cloned, false, { skipNativeScheduleSync: false, masjidId: nextId });
        onSaveRef.current(cloned);
      }
      onSwitchMasjid?.(params);
      if (params.isNewlyCreated) {
        setIsUnlocked(true);
        setUnauthViewMode('admin');
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
        }
        showToast(`Masjid "${params.config?.masjid || nextId}" created! Ready to edit.`);
      } else {
        showToast(`Switched to ${params.config?.masjid || nextId}`);
      }
    },
    [onSwitchMasjid, showToast]
  );

  useEffect(() => {
    const unsub = subscribeDelegatedAccessSession((sess) => {
      setDelegatedAccessSession(sess);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = subscribeApkGoogleSession((sess) => {
      setApkGoogleSession(sess);
    });
    return () => unsub();
  }, []);

  const stopApkAuthPolling = useCallback(() => {
    if (apkPollTimerRef.current) {
      clearInterval(apkPollTimerRef.current);
      apkPollTimerRef.current = null;
    }
    if (apkPollCleanupRef.current) {
      apkPollCleanupRef.current();
      apkPollCleanupRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopApkAuthPolling();
  }, [stopApkAuthPolling]);

  const activeGoogleAdmin = useMemo(() => {
    if (firebaseUser) {
      return {
        uid: firebaseUser.uid,
        email: firebaseUser.email || '',
        displayName: firebaseUser.displayName || firebaseUser.email || 'Google Admin',
        photoURL: firebaseUser.photoURL || undefined,
        isApkSession: false,
      };
    }
    if (apkGoogleSession) {
      return {
        uid: apkGoogleSession.uid,
        email: apkGoogleSession.email,
        displayName: apkGoogleSession.displayName || apkGoogleSession.email,
        photoURL: apkGoogleSession.photoURL,
        isApkSession: true,
      };
    }
    return null;
  }, [firebaseUser, apkGoogleSession]);

  useEffect(() => {
    let cancelled = false;
    if (!firebaseUser?.email || !firebaseUser.emailVerified) {
      setIsCoAdminVerified(Boolean(apkGoogleSession?.isCoAdmin));
      return;
    }
    void checkIsCurrentUserCoAdmin(activeMasjidId)
      .then((ok) => {
        if (!cancelled) setIsCoAdminVerified(ok);
      })
      .catch(() => {
        if (!cancelled) setIsCoAdminVerified(false);
      });
    return () => {
      cancelled = true;
    };
  }, [firebaseUser?.uid, firebaseUser?.email, firebaseUser?.emailVerified, apkGoogleSession, activeMasjidId]);

  const isDelegatedKeyActive = Boolean(
    delegatedAccessSession &&
      normalizeMasjidId(delegatedAccessSession.masjidId) === normalizeMasjidId(activeMasjidId)
  );

  const isOwnerOnlyVerified = useMemo(
    () =>
      isWorkspaceOwnerOrAdmin({
        masjidId: activeMasjidId,
        ownerId: activeOwnerId,
        currentUserUid: activeGoogleAdmin?.uid,
        currentUserEmail: activeGoogleAdmin?.email,
      }),
    [activeGoogleAdmin?.uid, activeGoogleAdmin?.email, activeOwnerId, activeMasjidId]
  );

  const isOwnerGoogleVerified = useMemo(
    () =>
      canUserEditMasjidWorkspace({
        masjidId: activeMasjidId,
        ownerId: activeOwnerId,
        currentUserUid: activeGoogleAdmin?.uid,
        currentUserEmail: activeGoogleAdmin?.email,
        isCoAdmin: isCoAdminVerified || Boolean(apkGoogleSession?.isCoAdmin),
        hasDelegatedAccessKey: isDelegatedKeyActive,
      }),
    [
      activeGoogleAdmin?.uid,
      activeGoogleAdmin?.email,
      activeOwnerId,
      activeMasjidId,
      isCoAdminVerified,
      apkGoogleSession?.isCoAdmin,
      isDelegatedKeyActive,
    ]
  );

  const verifiedAdminUnlockLabel = isOwnerOnlyVerified
    ? 'Open Admin Panel'
    : isCoAdminVerified || Boolean(apkGoogleSession?.isCoAdmin)
    ? 'Open Co-Admin Panel'
    : isDelegatedKeyActive && delegatedAccessSession
    ? `Open Admin Panel (${delegatedAccessSession.label})`
    : 'Open Admin Panel';

  const handleCancelApkAuth = useCallback(() => {
    stopApkAuthPolling();
    setApkAuthPendingUrl(null);
    setGoogleAuthBusy(false);
  }, [stopApkAuthPolling]);

  const handleAdminGoogleSignIn = useCallback(async () => {
    setGoogleAuthError(null);
    setGoogleAuthBusy(true);
    const popupCheck = isGooglePopupBlockedEnvironment();

    if (popupCheck.blocked) {
      try {
        stopApkAuthPolling();
        const handoff = await startApkGoogleSignInHandoff(activeMasjidIdRef.current);
        setApkAuthPendingUrl(handoff.authorizeUrl);
        openExternalBrowserUrl(handoff.authorizeUrl);

        const startedAt = Date.now();
        let pollInFlight = false;
        const runPollOnce = () => {
          if (pollInFlight) return;
          if (Date.now() - startedAt > 5 * 60 * 1000) {
            stopApkAuthPolling();
            setApkAuthPendingUrl(null);
            setGoogleAuthBusy(false);
            setGoogleAuthError('Sign-in session timed out. Tap Continue with Google to try again.');
            return;
          }
          pollInFlight = true;
          void pollApkGoogleSignInHandoff(handoff.sessionId, handoff.pollSecret, handoff.apiBase)
            .then((pollRes) => {
              if (pollRes.status === 'completed' && pollRes.session) {
                stopApkAuthPolling();
                setApkAuthPendingUrl(null);
                setGoogleAuthBusy(false);
                if (pollRes.session.isOwner || pollRes.session.isCoAdmin) {
                  setGoogleAuthError(null);
                  setIsUnlocked(true);
                  setActiveHomeSheet(null);
                  if (typeof window !== 'undefined') {
                    sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
                  }
                  showToast(`Signed in as ${pollRes.session.email}`);
                } else {
                  setGoogleAuthError(
                    `Signed in as ${pollRes.session.email}, which is not an admin for this Masjid. Use an Admin Access Key or sign in with the Masjid Owner account.`
                  );
                }
              } else if (pollRes.status === 'expired') {
                stopApkAuthPolling();
                setApkAuthPendingUrl(null);
                setGoogleAuthBusy(false);
                setGoogleAuthError('Google Sign-In session expired. Please try again.');
              }
            })
            .finally(() => {
              pollInFlight = false;
            });
        };

        const onVisResume = () => {
          if (typeof document !== 'undefined' && !document.hidden) {
            runPollOnce();
          }
        };
        const onFocusResume = () => runPollOnce();
        if (typeof document !== 'undefined') {
          document.addEventListener('visibilitychange', onVisResume);
        }
        if (typeof window !== 'undefined') {
          window.addEventListener('focus', onFocusResume);
        }
        apkPollCleanupRef.current = () => {
          if (typeof document !== 'undefined') {
            document.removeEventListener('visibilitychange', onVisResume);
          }
          if (typeof window !== 'undefined') {
            window.removeEventListener('focus', onFocusResume);
          }
        };
        apkPollTimerRef.current = setInterval(runPollOnce, 1800);
      } catch (err: any) {
        setGoogleAuthBusy(false);
        setApkAuthPendingUrl(null);
        setGoogleAuthError(err?.message || 'Could not start Chrome Google Sign-In. Please check your connection.');
      }
      return;
    }

    try {
      const user = await signInWithGoogleAdmin();
      setGoogleAuthBusy(false);
      const canEditNow = isWorkspaceOwnerOrAdmin({
        masjidId: activeMasjidIdRef.current,
        ownerId: activeOwnerId,
        currentUserUid: user.uid,
        currentUserEmail: user.email,
      });
      const coAdminNow = canEditNow ? false : await checkIsCurrentUserCoAdmin(activeMasjidIdRef.current);
      if (canEditNow || coAdminNow) {
        setIsUnlocked(true);
        setActiveHomeSheet(null);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
        }
        showToast(`Signed in as ${user.email || 'Google Admin'}`);
      } else {
        setGoogleAuthError(
          `Signed in as ${user.email}, which is not an admin for this Masjid. Use an Admin Access Key or sign in with the Masjid Owner account.`
        );
      }
    } catch (err: any) {
      setGoogleAuthBusy(false);
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
        return;
      }
      setGoogleAuthError(err?.message || 'Google Sign-In could not complete. Please try again.');
    }
  }, [activeOwnerId, showToast, stopApkAuthPolling]);

  const handleAdminSignOut = useCallback(async () => {
    stopApkAuthPolling();
    setApkAuthPendingUrl(null);
    setGoogleAuthBusy(false);
    setGoogleAuthError(null);
    await signOutFirebaseAdmin();
    setIsUnlocked(false);
    if (typeof window !== 'undefined') {
      sessionStorage.removeItem('masjid-mobile-pin-unlocked');
    }
    showToast('Signed out of Admin');
  }, [showToast, stopApkAuthPolling]);

  const handleVerifyAdminAccessKey = useCallback(
    async (rawKey: string): Promise<{ ok: boolean; message: string }> => {
      const res = await verifyAndActivateDelegatedAccessKey(activeMasjidIdRef.current, rawKey);
      if (res.ok) {
        setIsUnlocked(true);
        setActiveHomeSheet(null);
        setPinError(null);
        if (typeof window !== 'undefined') {
          sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
        }
        showToast(`Unlocked with Admin Access Key (${res.session?.label || 'Active'})`);
        return { ok: true, message: res.message || 'Admin Access Key verified.' };
      }
      return { ok: false, message: res.message || 'Invalid or revoked Admin Access Key.' };
    },
    [showToast]
  );

  const skyAtmosphere = useMemo(
    () => computeSkyAtmosphereState(Math.floor(nowSec / 60), cfg.sunrise, cfg.sunset),
    [nowSec, cfg.sunrise, cfg.sunset]
  );
  const adminSkyTheme: 'day' | 'golden' | 'night' = skyAtmosphere.isNight
    ? 'night'
    : skyAtmosphere.isGolden
    ? 'golden'
    : 'day';
  const adminIsNight = adminSkyTheme === 'night';
  const adminIsGolden = adminSkyTheme === 'golden';

  // Stepper logic identical to SettingsPage.tsx so Mobile and TV Settings stay 100% consistent
  const adjustValue = useCallback(
    (key: string, delta: number) => {
      applyAndSync((next) => {
        if (key.startsWith('pr.')) {
          const parts = key.split('.');
          const pIdx = parseInt(parts[1], 10);
          const field = parts[2];
          const prayer = next.prayers[pIdx];
          if (pIdx === 3) {
            if (field === 'offset') {
              prayer.offset = Math.max(-30, Math.min(60, (prayer.offset ?? 2) + delta));
              if (prayer.auto) {
                prayer.adhan = minToHHMM(toMin(next.sunset) + prayer.offset);
              }
              prayer.jamaat = minToHHMM(toMin(prayer.adhan) + (prayer.jo ?? 5));
            } else if (field === 'jo') {
              prayer.jo = Math.max(0, Math.min(120, (prayer.jo ?? 5) + delta));
              prayer.jamaat = minToHHMM(toMin(prayer.adhan) + prayer.jo);
            } else if (field === 'adhan') {
              const cur = toMin(prayer.adhan);
              prayer.adhan = minToHHMM(cur + delta);
              prayer.jamaat = minToHHMM(toMin(prayer.adhan) + (prayer.jo ?? 5));
            }
          } else {
            if (field === 'adhan') {
              const cur = toMin(prayer.adhan);
              prayer.adhan = minToHHMM(cur + delta);
              if (prayer.offset !== undefined) {
                prayer.jamaat = minToHHMM(toMin(prayer.adhan) + prayer.offset);
              }
            } else if (field === 'offset') {
              prayer.offset = Math.max(0, Math.min(120, (prayer.offset ?? 15) + delta));
              prayer.jamaat = minToHHMM(toMin(prayer.adhan) + prayer.offset);
            }
          }
        } else if (key.startsWith('jumuah.')) {
          const field = key.split('.')[1];
          if (field === 'adhan') {
            next.jumah.adhan = minToHHMM(toMin(next.jumah.adhan) + delta);
            if (next.jumah.offset !== undefined) {
              next.jumah.jamaat = minToHHMM(toMin(next.jumah.adhan) + next.jumah.offset);
            }
          } else if (field === 'offset') {
            next.jumah.offset = Math.max(0, Math.min(120, (next.jumah.offset ?? 30) + delta));
            next.jumah.jamaat = minToHHMM(toMin(next.jumah.adhan) + next.jumah.offset);
          }
        } else if (key.startsWith('sp.')) {
          const spKey = key.split('.')[1] as 'fitr' | 'adha' | 'tar';
          next.sp[spKey].time = minToHHMM(toMin(next.sp[spKey].time) + delta * 5);
        } else if (key.startsWith('ram.')) {
          const field = key.split('.')[1];
          if (field === 'sehri' || field === 'iftar') {
            next.ram[field] = minToHHMM(toMin(next.ram[field]) + delta);
          } else if (field === 'rozaDay') {
            const info = computeHijriAndRamadan(getIstWallClockNoonDate(), next.hijriOffset);
            const cur = next.ram.rozaDayOverride ?? info.autoRozaDay;
            next.ram.autoCalc = false;
            next.ram.rozaDayOverride = Math.max(1, Math.min(30, cur + delta));
          } else if (field === 'remDays') {
            const info = computeHijriAndRamadan(getIstWallClockNoonDate(), next.hijriOffset);
            const cur = next.ram.remainingDaysOverride ?? info.autoRemainingDays;
            next.ram.autoCalc = false;
            next.ram.remainingDaysOverride = Math.max(0, Math.min(355, cur + delta));
          } else if (field === 'maghribAthanTickVolume') {
            const ramTick = normalizeRamadanMaghribAthanTickSettings(next.ram);
            const nextVol = Math.max(0, Math.min(100, ramTick.volume + delta));
            next.ram.maghribAthanTickVolume = nextVol;
            tvAudio.setTickVolumePercent(nextVol);
            tvAudio.playTick();
          }
        } else if (key.startsWith('cd.')) {
          const field = key.split('.')[1] as 'beforeAthanShow' | 'athanCountdown' | 'jamaatCountdown';
          next.cd[field] = Math.max(1, Math.min(60, next.cd[field] + delta));
        } else if (key.startsWith('dur.')) {
          const field = key.split('.')[1] as keyof typeof next.dur;
          next.dur[field] = Math.max(1, Math.min(60, next.dur[field] + delta));
        } else if (key.startsWith('loc.')) {
          const field = key.split('.')[1];
          if (field === 'sunriseOffsetMin') {
            const prevOff = Number(next.loc.sunriseOffsetMin ?? next.sunriseOffsetMin ?? 0) || 0;
            const nextOff = Math.max(-60, Math.min(60, prevOff + delta));
            next.loc.sunriseOffsetMin = nextOff;
            next.sunriseOffsetMin = nextOff;
            next.sunrise = computeAdjustedSunrise(nextOff);
          } else if (field === 'sunsetOffsetMin') {
            const prevOff = Number(next.loc.sunsetOffsetMin ?? next.sunsetOffsetMin ?? 0) || 0;
            const nextOff = Math.max(-60, Math.min(60, prevOff + delta));
            next.loc.sunsetOffsetMin = nextOff;
            next.sunsetOffsetMin = nextOff;
            next.sunset = computeAdjustedSunset(nextOff);
            const maghrib = next.prayers[3];
            if (maghrib && maghrib.auto) {
              maghrib.adhan = minToHHMM(toMin(next.sunset) + (maghrib.offset ?? 2));
              maghrib.jamaat = minToHHMM(toMin(maghrib.adhan) + (maghrib.jo ?? 5));
            }
          } else if (field === 'lat') {
            next.loc.lat = Math.round((next.loc.lat + delta * 0.01) * 10000) / 10000;
            next.lat = next.loc.lat;
          } else if (field === 'lng') {
            next.loc.lng = Math.round((next.loc.lng + delta * 0.01) * 10000) / 10000;
            next.lon = next.loc.lng;
          }
        } else if (key === 'uiScale') {
          next.uiScale = Math.max(75, Math.min(125, next.uiScale + delta * 5));
        } else if (key === 'annSpeed') {
          next.annSpeed = Math.max(
            MIN_ANN_SPEED,
            Math.min(MAX_ANN_SPEED, normalizeAnnSpeed(next.annSpeed) + delta)
          );
        } else if (key === 'hijriOffset') {
          next.hijriOffset = Math.max(-3, Math.min(3, next.hijriOffset + delta));
        } else if (key.startsWith('tickVolumes.')) {
          const field = key.split('.')[1] as keyof typeof DEFAULT_TICK_VOLUMES;
          const vols = normalizeTickVolumes(next.tickVolumes);
          const nextVol = Math.max(0, Math.min(100, (vols[field] ?? DEFAULT_TICK_VOLUMES[field]) + delta));
          vols[field] = nextVol;
          next.tickVolumes = vols;
          if (field === 'fajr') {
            next.tickVolume = nextVol;
          }
          tvAudio.setTickVolumePercent(nextVol);
          tvAudio.playTick();
        } else if (key === 'tickVolume') {
          const nextVol = Math.max(0, Math.min(100, (next.tickVolume ?? 5) + delta));
          next.tickVolume = nextVol;
          tvAudio.setTickVolumePercent(nextVol);
          tvAudio.playTick();
        }
        return next;
      });
    },
    [applyAndSync]
  );

  useEffect(() => {
    tvAudio.setTickVolumePercent(cfg.tickVolumes?.fajr ?? cfg.tickVolume ?? 5);
  }, [cfg.tickVolumes, cfg.tickVolume]);

  // Direct time input change handler for fast mobile time picker editing
  const setDirectTime = useCallback(
    (target: string, hhmm: string) => {
      if (!/^\d{2}:\d{2}$/.test(hhmm)) return;
      applyAndSync((next) => {
        if (target.startsWith('pr.')) {
          const pIdx = parseInt(target.split('.')[1], 10);
          const prayer = next.prayers[pIdx];
          prayer.adhan = hhmm;
          if (pIdx === 3) {
            prayer.jamaat = minToHHMM(toMin(prayer.adhan) + (prayer.jo ?? 5));
          } else if (prayer.offset !== undefined) {
            prayer.jamaat = minToHHMM(toMin(prayer.adhan) + prayer.offset);
          }
        } else if (target === 'jumuah.adhan') {
          next.jumah.adhan = hhmm;
          next.jumah.jamaat = minToHHMM(toMin(hhmm) + (next.jumah.offset ?? 30));
        } else if (target.startsWith('sp.')) {
          const spKey = target.split('.')[1] as 'fitr' | 'adha' | 'tar';
          next.sp[spKey].time = hhmm;
        } else if (target === 'ram.sehri') {
          next.ram.sehri = hhmm;
        } else if (target === 'ram.iftar') {
          next.ram.iftar = hhmm;
        }
        return next;
      });
    },
    [applyAndSync]
  );

  const handleUsePhoneGps = () => {
    if (!navigator.geolocation) {
      showToast('GPS not supported on this browser');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = Math.round(pos.coords.latitude * 10000) / 10000;
        const lng = Math.round(pos.coords.longitude * 10000) / 10000;
        applyAndSync((next) => {
          next.loc.lat = lat;
          next.loc.lng = lng;
          next.lat = lat;
          next.lon = lng;
          return next;
        });
        showToast(`GPS Updated: ${lat}, ${lng}`);
      },
      () => {
        showToast('Could not read GPS location');
      }
    );
  };

  const mobileStandaloneUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?mobile=1`
      : 'https://masjid-tv.app/?mobile=1';

  const handleCopyMobileUrl = () => {
    navigator.clipboard.writeText(mobileStandaloneUrl);
    setCopiedUrl(true);
    showToast('Mobile Settings link copied!');
    setTimeout(() => setCopiedUrl(false), 2000);
  };

  const handleDownloadStandaloneHtml = async () => {
    try {
      const res = await fetch('/mobile-settings.html', { cache: 'no-store' });
      let html = await res.text();
      const originUrl = typeof window !== 'undefined' ? window.location.origin : '';
      html = html.replace('__DEFAULT_SERVER_ORIGIN__', originUrl);

      // Inline SVG data URIs are already self-contained inside mobile-settings.html
      html = html.split('./assets/logo.png').join(MASJID_LOGO_SVG_URI);
      html = html.split('/assets/logo.png').join(MASJID_LOGO_SVG_URI);
      html = html.split('./assets/splash.jpg').join(SPLASH_POSTER_SVG_URI);
      html = html.split('/assets/splash.jpg').join(SPLASH_POSTER_SVG_URI);

      const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'index.html';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast('Downloaded index.html for free hosting!');
    } catch {
      window.location.href = '/mobile-settings.html?download=1';
    }
  };

  const handleToggleAlertsEnabled = () => {
    const nextPrefs = toggleUserReminderEnabled(reminderPrefs);
    setReminderPrefs(nextPrefs);
    saveUserReminderPrefs(nextPrefs);

    try {
      const androidBridge = (window as any)?.AndroidStorage;
      if (androidBridge && typeof androidBridge.setItem === 'function') {
        androidBridge.setItem('masjid_alerts_enabled', nextPrefs.enabled ? '1' : '0');
      }
      syncNativeAndroidPrayerSchedule(cfg, nextPrefs.enabled, 'hi', nextPrefs);
    } catch {
      // ignore
    }

    try {
      fetch(`/api/native-alert?alertsEnabled=${nextPrefs.enabled ? '1' : '0'}`, {
        method: 'POST',
        cache: 'no-store',
      }).catch(() => {});
    } catch {
      // ignore
    }

    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) => {
          reg?.active?.postMessage({
            type: 'SET_ALERTS_ENABLED',
            alertsEnabled: nextPrefs.enabled,
          });
        })
        .catch(() => {});
    }

    if (nextPrefs.enabled) {
      tvAudio.unlock();
      const nTitle = '🔔 अलर्ट चालू है';
      const nBody = 'अज़ान, जमात (10m पहले व वक़्त पर), समय बदलाव और नए ऐलान का अलर्ट चालू है।';
      try {
        const androidBridge = (window as any)?.AndroidStorage;
        if (androidBridge && typeof androidBridge.setItem === 'function') {
          androidBridge.setItem('__NOTIFY_TITLE__', nTitle);
          androidBridge.setItem('__NOTIFY_NOW__', nBody);
        }
      } catch {
        // ignore
      }
      if (typeof window !== 'undefined' && 'Notification' in window) {
        try {
          if (Notification.permission === 'default') {
            Notification.requestPermission()
              .then((perm) => {
                if (perm === 'granted') {
                  void showSafeBrowserNotification(nTitle, {
                    body: nBody,
                    icon: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
                    badge: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
                    tag: 'masjid-alerts-enabled',
                  });
                }
              })
              .catch(() => {});
          } else if (Notification.permission === 'granted') {
            void showSafeBrowserNotification(nTitle, {
              body: nBody,
              icon: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
              badge: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
              tag: 'masjid-alerts-enabled',
            });
          }
        } catch {
          // ignore
        }
      }
      showToast('🔔 Alerts Enabled!');
    } else {
      setActiveAlertBanner(null);
      showToast('🔕 Alerts Disabled');
    }
  };

  const handleUpdateSehriIftarPrefs = useCallback(
    (patch: Partial<SehriIftarNotificationPrefs>) => {
      setReminderPrefs((prev) => {
        const next: UserReminderPrefs = {
          ...prev,
          ...normalizeSehriIftarNotificationPrefs({ ...prev, ...patch }),
        };
        saveUserReminderPrefs(next);
        try {
          syncNativeAndroidPrayerSchedule(cfg, next.enabled, 'hi', next);
        } catch {
          // ignore
        }
        if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) => {
              reg?.active?.postMessage({
                type: 'SET_SEHRI_IFTAR_PREFS',
                prefs: normalizeSehriIftarNotificationPrefs(next),
              });
            })
            .catch(() => {});
        }
        return next;
      });
    },
    [cfg]
  );

  const handleRequestBrowserNotifPermission = useCallback(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) return;
    try {
      Notification.requestPermission()
        .then((perm) => {
          setBrowserNotifPerm(perm);
          if (perm === 'granted') {
            showToast('🔔 Browser notifications enabled for Sehri & Iftar alerts');
          }
        })
        .catch(() => {});
    } catch {
      // ignore
    }
  }, []);

  const handleTestSehriIftarAlert = useCallback(
    (kind: 'SEHRI' | 'IFTAR') => {
      tvAudio.unlock();
      const targetHHMM =
        kind === 'SEHRI'
          ? mobileSehriIftarState.sehri.targetHHMM
          : mobileSehriIftarState.iftar.targetHHMM;
      const f = fmt12(targetHHMM);
      const t12 = `${f.time} ${f.period}`;
      const advMin =
        kind === 'SEHRI' ? sehriIftarPrefs.sehriAdvanceMin : sehriIftarPrefs.iftarAdvanceMin;
      const title =
        kind === 'SEHRI'
          ? advMin > 0
            ? `🌙 सेहरी ख़त्म होने में ${advMin} मिनट बाक़ी`
            : `🌙 सेहरी का वक़्त • ${t12}`
          : advMin > 0
          ? `🌅 इफ़्तार में ${advMin} मिनट बाक़ी`
          : `🌅 इफ़्तार मुबारक • ${t12}`;
      const body =
        kind === 'SEHRI'
          ? `टेस्ट अलर्ट: सेहरी का आख़िरी वक़्त ${t12} (फ़ज्र) है।`
          : `टेस्ट अलर्ट: इफ़्तार का वक़्त ${t12} (मग़रिब) है।`;
      fireBrowserAndInAppReminder({
        key: `test-${kind}-${Date.now()}`,
        prayerName: kind === 'SEHRI' ? 'सेहरी' : 'इफ़्तार',
        prayerEn: kind,
        type: kind,
        leadMin: advMin,
        targetTime12: t12,
        masjidName: cfg.masjid || 'Jama Masjid Kodwatand, Lalpania',
        logoUrl: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
        title,
        body,
      });
      if (isNativeAndroidApk) {
        scheduleNativeClosedAppAlert(title, body);
      }
      showToast(kind === 'SEHRI' ? '🌙 Test Sehri alert sent' : '🌅 Test Iftar alert sent');
    },
    [
      cfg.masjid,
      fireBrowserAndInAppReminder,
      isNativeAndroidApk,
      mobileSehriIftarState.iftar.targetHHMM,
      mobileSehriIftarState.sehri.targetHHMM,
      sehriIftarPrefs.iftarAdvanceMin,
      sehriIftarPrefs.sehriAdvanceMin,
    ]
  );

  // Upcoming Islamic Dates (आगामी इस्लामी त्योहार व मुबारक तारीख़ें) — memoized only when Dates view is active
  const ramadanCompanion = useMemo(
    () =>
      unauthViewMode === 'dates'
        ? getRamadanAndIslamicEventsCompanion(getIstWallClockNoonDate(liveDate), cfg.hijriOffset)
        : null,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [unauthViewMode, istClock.dateKey, cfg.hijriOffset]
  );

  // Sleek Horizontal Inline Stepper Row with tactile buttons and optional native clock picker
  const renderMobileStepper = (
    stepKey: string,
    label: string,
    displayValue: React.ReactNode,
    timeValue?: string,
    disabled = false
  ) => (
    <MobileStepperRow
      stepKey={stepKey}
      label={label}
      displayValue={displayValue}
      timeValue={timeValue}
      disabled={disabled}
      isNight={adminIsNight}
      isGolden={adminIsGolden}
      onAdjust={adjustValue}
      onSetDirectTime={setDirectTime}
    />
  );

  const drawerPresence = useAnimatedPresence(showLeftMenuDrawer, 280);
  const [tabDirection, setTabDirection] = useState<MobilePageDirection>('none');
  const activeTabIndex = useMemo(
    () => Math.max(0, MOBILE_TABS.findIndex((t) => t.id === activeTab)),
    [activeTab]
  );
  const activeTabMeta = MOBILE_TABS[activeTabIndex] || MOBILE_TABS[0];

  const handleSelectAdminTab = useCallback(
    (nextTab: MobileTabId) => {
      if (nextTab === activeTab) {
        if (typeof window !== 'undefined') {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
        return;
      }
      const nextIndex = MOBILE_TABS.findIndex((t) => t.id === nextTab);
      setTabDirection(resolveMobileTabTransitionDirection(activeTabIndex, nextIndex));
      setActiveTab(nextTab);
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [activeTab, activeTabIndex]
  );

  useEffect(() => {
    if (isUnlocked && typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, [isUnlocked]);

  if (apkAuthSessionId) {
    return (
      <ApkAuthHandoffScreen
        sessionId={apkAuthSessionId}
        masjidId={activeMasjidId}
        masjidName={cfg.masjid || cfg.masjidShort || 'Jama Masjid'}
        logoSrc={resolveMobileAssetPath('logo.png')}
        skyTheme={adminSkyTheme}
      />
    );
  }

  // Home-screen-matched Apple Liquid Glass Admin UI tokens (Day / Golden Hour / Night)
  const adminPageBg = adminIsNight ? 'text-slate-100' : 'text-[#0F172A]';
  const adminAmbientBg = adminIsNight
    ? 'radial-gradient(circle at 14% 18%, rgba(37, 99, 235, 0.24), transparent 46%), radial-gradient(circle at 86% 72%, rgba(16, 185, 129, 0.18), transparent 48%), linear-gradient(180deg, #070C1A 0%, #0C172D 55%, #07101E 100%)'
    : adminIsGolden
    ? 'radial-gradient(circle at 16% 14%, rgba(251, 146, 60, 0.2), transparent 48%), radial-gradient(circle at 84% 76%, rgba(56, 189, 248, 0.22), transparent 50%), linear-gradient(180deg, #EAF0F8 0%, #F7EDE6 52%, #E9F2FA 100%)'
    : 'radial-gradient(circle at 14% 16%, rgba(56, 189, 248, 0.24), transparent 48%), radial-gradient(circle at 86% 76%, rgba(52, 211, 153, 0.18), transparent 48%), linear-gradient(180deg, #E2F1FC 0%, #F1F7FC 52%, #E5F0FA 100%)';
  const adminCardClass = adminIsNight
    ? 'apple-liquid-glass-dark rounded-[24px]'
    : 'apple-liquid-glass rounded-[24px]';
  const adminSubCardClass = adminIsNight
    ? 'bg-white/[0.06] backdrop-blur-xl border border-white/14 rounded-2xl'
    : 'bg-white/60 backdrop-blur-xl border border-white/80 shadow-xs rounded-2xl';
  const adminDividerClass = adminIsNight ? 'border-white/12' : 'border-slate-900/10';
  const adminTitleText = adminIsNight ? 'text-white' : 'text-[#0F172A]';
  const adminMutedText = adminIsNight ? 'text-slate-300/80' : 'text-[#475569]';
  const adminAccentText = adminIsNight
    ? 'text-amber-300'
    : adminIsGolden
    ? 'text-[#1E4E8C]'
    : 'text-[#1767B4]';
  const adminJamaatText = adminIsNight ? 'text-emerald-300' : 'text-emerald-700';
  const adminInputClass = adminIsNight
    ? 'bg-white/[0.08] backdrop-blur-md border border-white/20 text-white placeholder-slate-400 focus:border-amber-400'
    : 'bg-white/75 backdrop-blur-md border border-white/90 text-[#0F172A] placeholder-slate-400 focus:border-[#1767B4] shadow-xs';
  const adminPrimaryBtnClass = adminIsNight
    ? 'bg-amber-400 hover:bg-amber-300 text-[#1F1400]'
    : adminIsGolden
    ? 'bg-[#1E4E8C] hover:bg-[#173E72] text-white'
    : 'bg-[#1767B4] hover:bg-[#135699] text-white';
  const adminSecondaryBtnClass = adminIsNight
    ? 'bg-white/10 hover:bg-white/15 backdrop-blur-xl border border-white/20 text-slate-100'
    : 'bg-white/70 hover:bg-white/90 backdrop-blur-xl border border-white/90 text-slate-700 shadow-xs';

  return (
    <div
      data-admin-theme={adminSkyTheme}
      data-glass-style="apple-liquid-glass"
      className={`${
        isStandaloneMobile
          ? 'min-h-screen'
          : adminIsNight
          ? 'rounded-2xl border border-white/10 overflow-hidden shadow-2xl'
          : 'rounded-2xl border border-slate-200 overflow-hidden shadow-2xl'
      } ${
        isUnlocked ? `${adminPageBg} pb-24` : 'bg-[#080C16] text-[#f3f7f4] pb-0'
      } mobile-app-shell flex flex-col font-sans relative transition-colors duration-500`}
      style={{
        fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", "Inter", "Noto Sans Devanagari", sans-serif',
        ...(isUnlocked ? { background: adminAmbientBg } : {}),
      }}
    >
      {/* Lightweight Pure-SVG Mobile App Launch Splash Screen */}
      {showSplash && (
        <MobileSplashScreen
          fadingOut={splashFadingOut}
          onDismiss={dismissSplash}
          onAnimationReady={handleSplashAnimReady}
        />
      )}
      {(!showSplash || splashDashboardMounted) && (
      <>
      {/* Top Banner for Free Hosting & Direct Mobile Access (Always accessible) */}
      {!isStandaloneMobile && (
        <div className="bg-gradient-to-r from-[#062d24] via-[#041f19] to-[#082c22] border-b border-[#14584b] p-4 sm:p-5">
          <div className="max-w-6xl mx-auto flex flex-col lg:flex-row items-start lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                <Smartphone className="w-4 h-4" />
                <span>Dedicated Mobile Settings Website + Free Hosting Package</span>
              </div>
              <p className="text-xs text-[#c6dfd7] max-w-2xl leading-relaxed">
                This is your mobile-only Settings Website matching your Masjid TV project. Open the direct mobile URL on any phone, or download the standalone <code className="text-amber-300 font-mono">index.html</code> file to host for free on <strong>Netlify Drop</strong>, <strong>GitHub Pages</strong>, <strong>Vercel</strong>, or <strong>Cloudflare Pages</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={handleCopyMobileUrl}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#07302a] hover:bg-[#0c423a] text-white border border-[#14584b] text-xs font-bold flex items-center gap-2 transition cursor-pointer"
              >
                {copiedUrl ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4 text-amber-400" />}
                <span>{copiedUrl ? 'Copied Mobile Link!' : 'Copy Direct Mobile URL'}</span>
              </button>

              <a
                href="/?mobile=1"
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition"
              >
                <ExternalLink className="w-4 h-4" />
                <span>Open Settings-Only Mobile Site</span>
              </a>

              <button
                type="button"
                onClick={handleDownloadStandaloneHtml}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-[#F5C518] hover:bg-amber-400 text-[#2a1c00] text-xs font-black flex items-center gap-1.5 shadow-md transition cursor-pointer"
              >
                <Download className="w-4 h-4 stroke-[2.5]" />
                <span>Download index.html (Free Hosting)</span>
              </button>

              <button
                type="button"
                onClick={() => setShowHostingModal(!showHostingModal)}
                className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#04231d] hover:bg-[#09352c] text-amber-300 border border-amber-400/40 text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
              >
                <Globe className="w-4 h-4" />
                <span>{showHostingModal ? 'Hide Hosting Guide' : 'Free Hosting Guide'}</span>
              </button>
            </div>
          </div>

          {/* Expandable Free Hosting & Cloud Sync Instructions */}
          {showHostingModal && (
            <div className="max-w-6xl mx-auto mt-4 pt-4 border-t border-[#14584b] grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-[#031c16] border border-[#14584b] rounded-xl p-4 space-y-2">
                <div className="font-bold text-amber-400 text-sm flex items-center gap-1.5">
                  <Globe className="w-4 h-4" />
                  <span>Option 1: Already Hosted Free Link (Instant)</span>
                </div>
                <p className="text-[#c6dfd7] leading-relaxed">
                  Your settings page is already hosted live! Open this link on your phone and tap <strong>&ldquo;Add to Home Screen&rdquo;</strong>:
                </p>
                <div className="bg-[#02120e] p-2.5 rounded-lg border border-[#14584b] font-mono text-[11px] text-emerald-300 break-all">
                  {mobileStandaloneUrl}
                </div>
              </div>

              <div className="bg-[#031c16] border border-[#14584b] rounded-xl p-4 space-y-2">
                <div className="font-bold text-emerald-400 text-sm flex items-center gap-1.5">
                  <Download className="w-4 h-4" />
                  <span>Option 2: Host on Netlify Drop / GitHub Pages</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[#c6dfd7] leading-relaxed">
                  <li>Click <strong>Download index.html (Free Hosting)</strong> above.</li>
                  <li>Put <code className="text-amber-300">index.html</code> into a new folder on your computer or phone.</li>
                  <li>Go to <strong>app.netlify.com/drop</strong> (or GitHub Pages / Vercel / Tiiny.host) and upload the file for a free permanent URL!</li>
                </ol>
              </div>

              <div className="bg-[#031c16] border border-[#14584b] rounded-xl p-4 space-y-2">
                <div className="font-bold text-sky-400 text-sm flex items-center gap-1.5">
                  <Cloud className="w-4 h-4" />
                  <span>Firebase Cloud Firestore (Pre-Connected!)</span>
                </div>
                <p className="text-[#c6dfd7] leading-relaxed">
                  Your downloaded <code className="text-amber-300">index.html</code> and Android TV APK are <strong>already pre-connected</strong> to Firebase Cloud Firestore (<code className="text-emerald-300">static-phosphene-3wpgt</code>). Re-download <code className="text-amber-300">index.html</code> above and drop it onto Netlify (<code className="text-emerald-300">settings-page-masjid-kd.netlify.app</code>) so clicking <strong>Save &amp; Sync TV</strong> updates your TV &amp; APK immediately!
                </p>
                <div className="flex gap-1.5">
                  <input
                    type="url"
                    value={customSyncUrl}
                    onChange={(e) => setCustomSyncUrl(e.target.value)}
                    placeholder="Optional secondary Firebase / JSON URL"
                    className="flex-1 bg-[#02120e] border border-[#14584b] rounded-lg px-2.5 py-1.5 text-white text-xs focus:border-amber-400 outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleManualSyncToTv}
                    className="px-3 py-1.5 rounded-lg bg-amber-400 text-black font-bold text-xs cursor-pointer"
                  >
                    Save
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Left 3-Bar Slide-Out Navigation Drawer (Home-Screen Theme Matched) */}
      {drawerPresence.shouldRender && (
        <div
          data-testid="mobile-left-drawer"
          className={`fixed inset-0 z-[100] bg-slate-950/60 backdrop-blur-xs flex mobile-sheet-backdrop ${
            drawerPresence.isEntered ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
          onClick={() => setShowLeftMenuDrawer(false)}
        >
          <div
            className={`w-72 max-w-[85vw] h-full p-4 flex flex-col justify-between gap-4 overflow-y-auto mobile-no-scrollbar shadow-2xl border-r mobile-drawer-panel ${
              drawerPresence.isEntered ? 'translate-x-0' : '-translate-x-full'
            } ${
              adminIsNight
                ? 'bg-[#0B1526] border-white/10 text-white'
                : 'bg-[#F4F7FB] border-slate-200 text-[#0F172A]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-4">
              <div className={`flex items-center justify-between border-b pb-3 ${adminDividerClass}`}>
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={resolveMobileAssetPath('logo.png')}
                    alt="Masjid Logo"
                    className="h-10 w-auto object-contain shrink-0 drop-shadow"
                  />
                  <div className="min-w-0">
                    <div className={`text-xs sm:text-sm font-extrabold truncate ${adminTitleText}`}>
                      {cfg.masjid || cfg.masjidShort || 'Jama Masjid Kodwatand, Lalpania'}
                    </div>
                    <div className={`text-[11px] truncate ${adminMutedText}`}>Navigation Menu</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowLeftMenuDrawer(false)}
                  aria-label="Close Menu"
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer shrink-0 transition ${adminSecondaryBtnClass}`}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-2">
                <button
                  type="button"
                  data-testid="menu-item-public-view"
                  onClick={() => {
                    setShowLeftMenuDrawer(false);
                    if (isUnlocked) {
                      handleLockMobile();
                    }
                    setUnauthViewMode('public');
                  }}
                  className={`w-full px-3.5 py-3 rounded-2xl text-left text-xs font-extrabold flex items-center gap-3 transition cursor-pointer ${
                    !isUnlocked && unauthViewMode === 'public'
                      ? `${adminPrimaryBtnClass} shadow-md`
                      : adminSecondaryBtnClass
                  }`}
                >
                  <Bell className="w-4 h-4 shrink-0" />
                  <div>
                    <div>Live Timings &amp; Alerts</div>
                    <div className="text-[10px] opacity-80 font-semibold">
                      Return to Home Screen
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="menu-item-islamic-dates"
                  onClick={() => {
                    setShowLeftMenuDrawer(false);
                    if (isUnlocked) {
                      handleLockMobile();
                    }
                    setActiveHomeSheet('islamic_dates');
                    setUnauthViewMode('dates');
                  }}
                  className={`w-full px-3.5 py-3 rounded-2xl text-left text-xs font-extrabold flex items-center gap-3 transition cursor-pointer ${
                    !isUnlocked && unauthViewMode === 'dates'
                      ? `${adminPrimaryBtnClass} shadow-md`
                      : adminSecondaryBtnClass
                  }`}
                >
                  <Calendar className={`w-4 h-4 shrink-0 ${adminAccentText}`} />
                  <div>
                    <div>आगामी इस्लामी त्योहार व मुबारक तारीख़ें</div>
                    <div className="text-[10px] opacity-80 font-semibold">
                      Upcoming Islamic Dates
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="menu-item-admin-page"
                  onClick={() => {
                    setShowLeftMenuDrawer(false);
                    if (!isUnlocked) {
                      setActiveHomeSheet('admin');
                      setUnauthViewMode('admin');
                    }
                  }}
                  className={`w-full px-3.5 py-3 rounded-2xl text-left text-xs font-extrabold flex items-center gap-3 transition cursor-pointer ${
                    isUnlocked || unauthViewMode === 'admin'
                      ? `${adminPrimaryBtnClass} shadow-md`
                      : adminSecondaryBtnClass
                  }`}
                >
                  <Lock className="w-4 h-4 shrink-0" />
                  <div>
                    <div>Admin Panel</div>
                    <div className="text-[10px] opacity-80 font-semibold">
                      {isUnlocked ? 'Unlocked • Manage Timings' : 'Password Protected'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="menu-item-toggle-alerts"
                  onClick={handleToggleAlertsEnabled}
                  className={`w-full px-3.5 py-3 rounded-2xl text-left text-xs font-extrabold flex items-center gap-3 transition cursor-pointer ${
                    reminderPrefs.enabled
                      ? 'bg-[#07302a] text-amber-300 hover:bg-[#0b4239] border border-amber-400/50'
                      : 'bg-[#063B30] text-emerald-300 hover:bg-[#0a4d3f] border border-emerald-400/50'
                  }`}
                >
                  {reminderPrefs.enabled ? (
                    <BellOff className="w-4 h-4 shrink-0 text-amber-300" />
                  ) : (
                    <BellRing className="w-4 h-4 shrink-0 text-emerald-300" />
                  )}
                  <div>
                    <div>
                      {reminderPrefs.enabled
                        ? 'अलर्ट बंद करें (Disable Alerts)'
                        : 'अलर्ट चालू करें (Enable Alerts)'}
                    </div>
                    <div className="text-[10px] opacity-85 font-semibold text-[#c6dfd7]">
                      {reminderPrefs.enabled
                        ? 'अलर्ट चालू हैं • अज़ान, जमात, वक़्त बदलाव और ऐलान'
                        : 'अलर्ट बंद हैं • चालू करने के लिए टैप करें'}
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  data-testid="menu-item-sehri-iftar-alerts"
                  onClick={() => {
                    setShowLeftMenuDrawer(false);
                    setShowSehriIftarAlertsSheet(true);
                  }}
                  className="w-full px-3.5 py-3 rounded-2xl text-left text-xs font-extrabold flex items-center gap-3 transition cursor-pointer bg-[#07302a] text-[#e2ece9] hover:bg-[#0b4239] border border-[#14584b]"
                >
                  <Moon className="w-4 h-4 shrink-0 text-amber-300" />
                  <div>
                    <div>Sehri &amp; Iftar Alerts (सेहरी व इफ़्तार अलर्ट)</div>
                    <div className="text-[10px] opacity-80 font-semibold text-[#c6dfd7]">
                      Sehri: {sehriIftarPrefs.sehriEnabled ? `${sehriIftarPrefs.sehriAdvanceMin}m early` : 'Off'} • Iftar:{' '}
                      {sehriIftarPrefs.iftarEnabled ? `${sehriIftarPrefs.iftarAdvanceMin}m early` : 'Off'}
                    </div>
                  </div>
                </button>

                {/* Closed-App Background Notification Status (Battery Optimized by default; OEM settings strictly optional) */}
                {isNativeAndroidApk && (
                  <div
                    data-testid="bg-alerts-setup-card"
                    className="rounded-2xl bg-[#04231c] border border-[#14584b] p-3 space-y-2.5"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-2">
                        <ShieldCheck
                          className={`w-4 h-4 shrink-0 ${
                            bgAlertReadiness.status === 'disabled'
                              ? 'text-slate-400'
                              : 'text-emerald-300'
                          }`}
                        />
                        <div className="text-[12px] font-extrabold text-white leading-tight">
                          बंद ऐप अलर्ट स्थिति
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-1.5">
                        <span className="text-[10.5px] text-[#a8c4bb] font-semibold">
                          {deviceBrandInfo.brandDisplayName}
                        </span>
                        <span
                          data-testid="bg-alerts-status-badge"
                          className={`text-[9.5px] font-extrabold px-2 py-0.5 rounded-md shrink-0 ${
                            bgAlertReadiness.status === 'disabled'
                              ? 'bg-slate-700/60 text-slate-300'
                              : 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                          }`}
                        >
                          {bgAlertReadiness.badgeText}
                        </span>
                      </div>
                    </div>

                    <p className="text-[10.5px] text-[#c6dfd7] leading-snug">
                      {bgAlertReadiness.summaryHi}
                    </p>

                    <div className="space-y-1.5">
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
                          showToast('🔔 5s Closed-App Alert सेट! अब ऐप क्लोज़ करके टेस्ट करें।');
                        }}
                        className="w-full min-h-[38px] px-3 py-2 rounded-xl bg-[#063B30] hover:bg-[#0a4d3f] border border-emerald-400/40 text-left text-[11px] font-extrabold text-white flex items-center gap-2 cursor-pointer transition"
                      >
                        <BellRing className="w-4 h-4 shrink-0 text-emerald-300" />
                        <span>Test Closed-App Alert (5s)</span>
                      </button>

                      {bgAlertReadiness.showOptionalTroubleshooting && (
                        <div className="pt-1 border-t border-[#14584b]/60">
                          <button
                            type="button"
                            data-testid="drawer-optional-troubleshooting-toggle"
                            aria-expanded={showOptionalAlertTroubleshooting}
                            onClick={() => setShowOptionalAlertTroubleshooting((prev) => !prev)}
                            className="w-full min-h-[34px] px-2 py-1.5 rounded-lg hover:bg-[#07302a] text-left text-[10.5px] font-bold text-[#a8c4bb] flex items-center justify-between gap-2 cursor-pointer transition"
                          >
                            <span>वैकल्पिक: अलर्ट देर से आएँ? (Optional)</span>
                            <ChevronDown
                              className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                                showOptionalAlertTroubleshooting ? 'rotate-180' : ''
                              }`}
                            />
                          </button>

                          {showOptionalAlertTroubleshooting && (
                            <div
                              data-testid="drawer-optional-troubleshooting-panel"
                              className="mt-1.5 space-y-1.5"
                            >
                              <p className="text-[10px] text-[#9bbab0] leading-snug px-1">
                                {deviceBrandInfo.oemSettingsHintHi}
                              </p>

                              <button
                                type="button"
                                data-testid="drawer-battery-unrestricted-btn"
                                onClick={() => {
                                  try {
                                    const bridge = (window as any).AndroidStorage;
                                    if (typeof bridge?.requestIgnoreBatteryOptimizations === 'function') {
                                      bridge.requestIgnoreBatteryOptimizations();
                                      showToast('वैकल्पिक Battery सेटिंग खुल रही है…');
                                      setTimeout(refreshNativeAlertStatus, 1200);
                                    } else {
                                      showToast('Android Settings > Battery (वैकल्पिक)');
                                    }
                                  } catch {
                                    showToast('Android Settings > Battery (वैकल्पिक)');
                                  }
                                }}
                                className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#07302a] hover:bg-[#0b4239] border border-[#1a6b5c] text-left text-[10.5px] font-bold text-emerald-200 flex items-center gap-2 cursor-pointer transition leading-tight"
                              >
                                <BatteryCharging className="w-3.5 h-3.5 shrink-0 text-emerald-300" />
                                <span>
                                  {batteryOptIgnored === true
                                    ? 'Battery: Unrestricted (वैकल्पिक • चालू)'
                                    : 'Battery Settings (Optional)'}
                                </span>
                              </button>

                              {(deviceBrandInfo.requiresOemAutoStart || deviceBrandInfo.manufacturer === '') && (
                                <button
                                  type="button"
                                  data-testid="drawer-oem-autostart-btn"
                                  onClick={() => {
                                    try {
                                      const bridge = (window as any).AndroidStorage;
                                      if (typeof bridge?.openAutoStartSettings === 'function') {
                                        bridge.openAutoStartSettings();
                                        showToast('वैकल्पिक Autostart / App Settings खुल रही है…');
                                      } else {
                                        showToast('App Info > Autostart (वैकल्पिक)');
                                      }
                                    } catch {
                                      showToast('App Info > Autostart (वैकल्पिक)');
                                    }
                                  }}
                                  className="w-full min-h-[36px] px-2.5 py-1.5 rounded-xl bg-[#07302a] hover:bg-[#0b4239] border border-[#1a6b5c] text-left text-[10.5px] font-bold text-emerald-200 flex items-center gap-2 cursor-pointer transition leading-tight"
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
                  </div>
                )}
              </nav>
            </div>

            <div className="border-t border-[#14584b] pt-3 text-[11px] text-[#a8c4bb] flex items-center justify-between">
              <span>Jama Masjid App</span>
              <span className="text-emerald-400 font-bold">🔒 Secured</span>
            </div>
          </div>
        </div>
      )}

      {/* Mobile App Top Bar (Admin Page 1995 — Liquid Glass: Logo + Active Page Title Left, Home + Save & Sync Right) */}
      {isUnlocked && (
        <header
          data-testid="mobile-admin-header"
          className={`sticky top-0 z-30 h-14 px-3 sm:px-4 flex items-center justify-between gap-2 backdrop-blur-2xl border-b shadow-[inset_0_-1px_0_rgba(255,255,255,0.22),0_10px_28px_-10px_rgba(15,23,42,0.3)] transition-colors ${
            adminIsNight
              ? 'bg-[#0B172C]/78 border-white/15 text-white'
              : adminIsGolden
              ? 'bg-gradient-to-r from-[#1E4E8C]/88 to-[#C8763F]/88 border-white/35 text-white'
              : 'bg-gradient-to-r from-[#1767B4]/88 to-[#3B92D6]/88 border-white/35 text-white'
          }`}
        >
          <div className="flex items-center gap-2 min-w-0 shrink">
            <img
              src={resolveMobileAssetPath('logo.png')}
              alt="Masjid Logo"
              data-testid="admin-header-logo"
              className="h-9 w-9 object-contain shrink-0 drop-shadow-[0_3px_8px_rgba(0,0,0,0.35)]"
            />
            <div key={activeTab} className="min-w-0 mobile-sheet-content-fade">
              <div
                data-testid="admin-active-page-title"
                className="text-[13px] sm:text-sm font-extrabold leading-tight truncate text-white"
              >
                {activeTabMeta.shortLabel}
              </div>
              <div className="text-[10px] font-medium leading-tight truncate text-white/75 hidden min-[370px]:block">
                {activeTabMeta.shortLabelHi}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              data-testid="admin-home-button"
              onClick={handleLockMobile}
              title="Home"
              aria-label="Home"
              className="min-h-[40px] px-3 sm:px-3.5 py-1.5 rounded-full bg-white/18 hover:bg-white/28 backdrop-blur-xl border border-white/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.45)] flex items-center justify-center gap-1.5 text-white font-bold text-xs sm:text-sm cursor-pointer whitespace-nowrap mobile-tap-press"
            >
              <Home className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Home</span>
            </button>

            <button
              type="button"
              data-testid="admin-save-sync-button"
              onClick={handleManualSyncToTv}
              className={`min-h-[40px] px-3 sm:px-4 py-1.5 rounded-full font-extrabold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_6px_18px_-4px_rgba(15,23,42,0.28)] cursor-pointer whitespace-nowrap mobile-tap-press ${
                adminIsNight
                  ? 'bg-amber-400 hover:bg-amber-300 text-[#1F1400]'
                  : 'bg-white/92 hover:bg-white text-[#0F172A] border border-white'
              }`}
            >
              <Save className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span>Save &amp; Sync</span>
              {hasUnsavedChanges && (
                <span
                  aria-label="Unsaved changes"
                  className="w-2 h-2 rounded-full bg-amber-500 shrink-0"
                />
              )}
            </button>
          </div>
        </header>
      )}

      {/* Active Prayer Reminder Popup Banner (Appears when an Athan/Jamaat reminder triggers) */}
      {activeAlertBanner && (
        <div className="sticky top-0 z-50 bg-gradient-to-r from-amber-500 via-amber-400 to-yellow-400 text-[#1d1300] px-4 py-3 shadow-2xl border-b-2 border-amber-200 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#05271f] border border-amber-300/60 p-1 flex items-center justify-center shrink-0 shadow-md">
              <img
                src={resolveMobileAssetPath('logo.png')}
                alt="Masjid Logo"
                className="w-full h-full object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="font-black text-xs sm:text-sm truncate">{activeAlertBanner.title}</div>
              <div className="text-[11px] sm:text-xs font-bold opacity-90 leading-snug">
                {activeAlertBanner.body}
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActiveAlertBanner(null)}
            className="px-3 py-1.5 rounded-xl bg-[#1d1300] text-amber-300 font-black text-xs shrink-0 cursor-pointer"
          >
            OK
          </button>
        </div>
      )}

      {!isUnlocked ? (
        <div key="mobile-public-screen" className="flex-1 flex flex-col">
          <MobileSkyHome
            cfg={cfg}
            activeMasjidId={activeMasjidId}
            isStandaloneMobile={isStandaloneMobile}
            liveDate={liveDate}
            nowSec={nowSec}
            isFriday={isFriday}
            isJumahActiveFriday={isJumahActiveFriday}
            pubCurIndex={pubCurIndex}
            pubNxtIndex={pubNxtIndex}
            hijriText={hijriLive.text}
            weather={liveWeather}
            logoSrc={resolveMobileAssetPath('logo.png')}
            mobileSehriIftarState={mobileSehriIftarState}
            publicNextEvent={publicNextEvent}
            reminderPrefs={reminderPrefs}
            sehriIftarPrefs={sehriIftarPrefs}
            onToggleMasterAlerts={handleToggleAlertsEnabled}
            onOpenSehriIftarSheet={() => setShowSehriIftarAlertsSheet(true)}
            onOpenWorkspaceModal={(tab?: 'switch' | 'create' | 'access') =>
              openWorkspaceModal(tab || 'create')
            }
            isNativeAndroidApk={isNativeAndroidApk}
            deviceBrandInfo={deviceBrandInfo}
            batteryOptIgnored={batteryOptIgnored}
            bgAlertReadiness={bgAlertReadiness}
            showOptionalAlertTroubleshooting={showOptionalAlertTroubleshooting}
            onToggleOptionalTroubleshooting={() =>
              setShowOptionalAlertTroubleshooting((prev) => !prev)
            }
            onRefreshNativeAlertStatus={refreshNativeAlertStatus}
            showToast={showToast}
            activeSheet={activeHomeSheet}
            onChangeActiveSheet={handleChangeActiveHomeSheet}
            isOwnerGoogleVerified={isOwnerGoogleVerified}
            isOwnerOnlyVerified={isOwnerOnlyVerified}
            verifiedAdminUnlockLabel={verifiedAdminUnlockLabel}
            signedInUser={activeGoogleAdmin}
            activeDelegatedKeyLabel={delegatedAccessSession?.label || null}
            googleAuthBusy={googleAuthBusy}
            apkAuthPendingUrl={apkAuthPendingUrl}
            googleAuthError={googleAuthError}
            onSignInWithGoogle={handleAdminGoogleSignIn}
            onCancelApkAuth={handleCancelApkAuth}
            onSignOutAdmin={handleAdminSignOut}
            onVerifyAccessKey={handleVerifyAdminAccessKey}
            onOwnerGoogleUnlock={() => {
              setIsUnlocked(true);
              setActiveHomeSheet(null);
              setPinError(null);
              if (typeof window !== 'undefined') {
                sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
              }
              showToast(
                isDelegatedKeyActive
                  ? 'Unlocked via Admin Access Key!'
                  : isCoAdminVerified && !isOwnerOnlyVerified
                  ? 'Unlocked via Co-Admin Google account!'
                  : 'Unlocked via Google Admin account!'
              );
            }}
            pinDigits={pinDigits}
            pinError={pinError}
            pinBoxRefs={pinBoxRefs}
            onBoxChange={handleBoxChange}
            onBoxKeyDown={handleBoxKeyDown}
            onPinDigit={handlePinDigit}
            onPinBackspace={handlePinBackspace}
            onPinClear={handlePinClear}
            onVerifyPin={verifyPinAttempt}
            showForgotPassword={showForgotPassword}
            onSetShowForgotPassword={(show) => {
              setShowForgotPassword(show);
              setForgotFeedback(null);
            }}
            recoveryEmail={recoveryEmail}
            onChangeRecoveryEmail={(email) => {
              setRecoveryEmail(email);
              setForgotFeedback(null);
            }}
            isSendingReset={isSendingReset}
            forgotFeedback={forgotFeedback}
            onSendPasswordReset={async () => {
              setIsSendingReset(true);
              setForgotFeedback(null);
              try {
                const res = await sendFirebasePasswordResetLink(recoveryEmail);
                setForgotFeedback({
                  type: res.ok ? 'success' : 'error',
                  message: res.message,
                });
              } finally {
                setIsSendingReset(false);
              }
            }}
            canSetNewPinFromReset={canSetNewPinFromReset}
            onGoogleVerifyReset={async () => {
              try {
                const user = await signInWithGoogleAdmin();
                setCanSetNewPinFromReset(true);
                setForgotFeedback({
                  type: 'success',
                  message: `Verified as ${user.email}. Set your new 4-digit PIN below.`,
                });
              } catch {
                setForgotFeedback({
                  type: 'error',
                  message: 'Google verification cancelled or blocked by popup blocker.',
                });
              }
            }}
            resetPinValue={resetPinValue}
            onChangeResetPinValue={setResetPinValue}
            onSaveResetPin={() => {
              if (!/^\d{4}$/.test(resetPinValue)) {
                setForgotFeedback({
                  type: 'error',
                  message: 'Please enter exactly 4 digits.',
                });
                return;
              }
              applyAndSync((prev) => ({ ...prev, mobilePin: resetPinValue }));
              setNewPinDraft(resetPinValue);
              setIsUnlocked(true);
              setActiveHomeSheet(null);
              setShowForgotPassword(false);
              if (typeof window !== 'undefined') {
                sessionStorage.setItem('masjid-mobile-pin-unlocked', '1');
              }
              showToast(`PIN reset to ${resetPinValue} & unlocked!`);
            }}
          />
        </div>
      ) : (
        <>
      {/* Main Responsive Settings Content Container with Directional Page Slide */}
      <div
        key={`admin-page-${activeTab}`}
        data-testid="mobile-admin-page-content"
        className={`flex-1 max-w-6xl w-full mx-auto px-4 py-4 space-y-5 overflow-x-clip ${
          tabDirection === 'forward'
            ? 'mobile-page-slide-forward'
            : tabDirection === 'backward'
            ? 'mobile-page-slide-backward'
            : 'mobile-screen-reveal'
        }`}
      >
        {/* TAB 1: DAILY PRAYER SCHEDULE */}
        {activeTab === 'prayer' && (
          <div className="space-y-3.5">
            {/* Compact Admin Quick Summary & Test Notification Bar */}
            <div className={`${adminCardClass} px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5`}>
              <div className="flex items-center gap-3 flex-wrap">
                <div className={`flex items-center gap-1.5 text-xs font-extrabold tabular-nums ${adminAccentText}`}>
                  <span>🌅 तुलू:</span>
                  <span className={adminTitleText}>{fmt12(cfg.sunrise).time} {fmt12(cfg.sunrise).period}</span>
                </div>
                <span className={adminMutedText}>•</span>
                <div className={`flex items-center gap-1.5 text-xs font-extrabold tabular-nums ${adminIsNight ? 'text-orange-300' : 'text-amber-700'}`}>
                  <span>🌇 ग़ुरूब:</span>
                  <span className={adminTitleText}>{fmt12(cfg.sunset).time} {fmt12(cfg.sunset).period}</span>
                </div>
              </div>
              <button
                type="button"
                data-testid="admin-test-alert-btn"
                onClick={() => {
                  const p = publicNextEvent.prayer || cfg.prayers[0];
                  const t12 = fmt12(p.jamaat);
                  const cleanMasjid = cfg.masjid || cfg.masjidShort || 'Jama Masjid Kodwatand, Lalpania';
                  const title = `🔔 ${p.name} जमात (10m बाक़ी)`;
                  const body = `${p.name} की जमात में 10 मिनट बाक़ी हैं (${t12.time} ${t12.period})`;
                  fireBrowserAndInAppReminder({
                    key: `TEST-${Date.now()}`,
                    prayerName: p.name,
                    prayerEn: p.en,
                    type: 'JAMAAT',
                    leadMin: 10,
                    targetTime12: `${t12.time} ${t12.period}`,
                    masjidName: cleanMasjid,
                    logoUrl: 'data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E',
                    title,
                    body,
                  });
                  scheduleNativeClosedAppAlert(title, body);
                }}
                className={`px-3 py-1.5 rounded-xl border text-[11px] font-extrabold flex items-center gap-1.5 cursor-pointer transition ${
                  adminIsNight
                    ? 'bg-amber-400/15 hover:bg-amber-400/25 border-amber-400/40 text-amber-300'
                    : 'bg-sky-50 hover:bg-sky-100 border-sky-200 text-[#1767B4]'
                }`}
              >
                <BellRing className="w-3.5 h-3.5" />
                <span>Test Alert Bell</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {cfg.prayers.map((p, idx) => {
                const isMaghrib = idx === 3;
                if (isMaghrib) {
                  const sunsetTime = fmt12(cfg.sunset);
                  const athanTime = fmt12(p.adhan);
                  const jamaatTime = fmt12(p.jamaat);
                  const sunsetOff = p.offset ?? 2;
                  const jamaatOff = p.jo ?? 5;

                  return (
                    <div
                      key={p.en}
                      className={`${adminCardClass} p-3.5 flex flex-col gap-2.5`}
                    >
                      <div className={`flex items-center justify-between gap-2 border-b pb-2.5 ${adminDividerClass}`}>
                        <div className="flex items-baseline gap-2">
                          <h3 className={`font-extrabold text-lg leading-none ${adminTitleText}`}>मग़रिब</h3>
                          <span className={`text-[11px] font-extrabold uppercase tracking-wider ${adminAccentText}`}>
                            MAGHRIB
                          </span>
                          <span className={`text-[10px] font-semibold ${adminMutedText}`}>
                            (🌇 {sunsetTime.time})
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            applyAndSync((next) => {
                              const m = next.prayers[3];
                              m.auto = !m.auto;
                              if (m.auto) {
                                const off = m.offset ?? 2;
                                m.adhan = minToHHMM(toMin(next.sunset) + off);
                                m.jamaat = minToHHMM(toMin(m.adhan) + (m.jo ?? 5));
                              }
                              return next;
                            });
                          }}
                          className={`min-h-[32px] px-2.5 py-1 rounded-lg font-extrabold text-[11px] transition cursor-pointer ${
                            p.auto ? adminPrimaryBtnClass : adminSecondaryBtnClass
                          }`}
                        >
                          {p.auto ? 'Auto Sunset: ON' : 'Manual'}
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div className={`${adminSubCardClass} px-2.5 py-1.5 flex items-center justify-between`}>
                          <span className={`text-[10px] font-bold uppercase ${adminMutedText}`}>अज़ान</span>
                          <span className={`text-xs font-extrabold tabular-nums ${adminAccentText}`}>
                            {athanTime.time} {athanTime.period}
                          </span>
                        </div>
                        <div className={`${adminSubCardClass} px-2.5 py-1.5 flex items-center justify-between`}>
                          <span className={`text-[10px] font-bold uppercase ${adminMutedText}`}>जमात</span>
                          <span className={`text-xs font-extrabold tabular-nums ${adminJamaatText}`}>
                            {jamaatTime.time} {jamaatTime.period}
                          </span>
                        </div>
                      </div>

                      {p.auto ? (
                        renderMobileStepper(
                          'pr.3.offset',
                          'Sunset Offset',
                          <span className={`text-base font-extrabold ${adminAccentText}`}>
                            {sunsetOff >= 0 ? `+${sunsetOff}m` : `${sunsetOff}m`}
                          </span>
                        )
                      ) : (
                        renderMobileStepper(
                          'pr.3.adhan',
                          'Athan Time',
                          <span className={`text-base font-extrabold ${adminAccentText}`}>
                            {athanTime.time} <span className={`text-[11px] ${adminMutedText}`}>{athanTime.period}</span>
                          </span>,
                          p.adhan
                        )
                      )}

                      {renderMobileStepper(
                        'pr.3.jo',
                        'Jamaat Offset',
                        <span className={`text-base font-extrabold ${adminJamaatText}`}>+{jamaatOff}m</span>
                      )}
                    </div>
                  );
                }

                const a12 = fmt12(p.adhan);
                const j12 = fmt12(p.jamaat);

                return (
                  <div
                    key={p.en}
                    className={`${adminCardClass} p-3.5 flex flex-col gap-2.5`}
                  >
                    <div className={`flex items-center justify-between gap-2 border-b pb-2 ${adminDividerClass}`}>
                      <div className="flex items-baseline gap-2">
                        <h3 className={`font-extrabold text-lg leading-none ${adminTitleText}`}>{p.name}</h3>
                        <span className={`text-[11px] font-extrabold uppercase tracking-wider ${adminAccentText}`}>
                          {p.en}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-lg border text-[11px] font-bold tabular-nums ${
                          adminIsNight
                            ? 'bg-white/5 border-white/10 text-amber-300'
                            : 'bg-[#F4F7FB] border-slate-200 text-[#1767B4]'
                        }`}>
                          अज़ान {a12.time}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-lg border text-xs font-extrabold tabular-nums ${
                          adminIsNight
                            ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-300'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                        }`}>
                          जमात {j12.time} {j12.period}
                        </span>
                      </div>
                    </div>

                    {renderMobileStepper(
                      `pr.${idx}.adhan`,
                      'Athan Time',
                      <span className={`text-base font-extrabold ${adminAccentText}`}>
                        {a12.time}{' '}
                        <span className={`text-[11px] font-sans ${adminMutedText}`}>{a12.period}</span>
                      </span>,
                      p.adhan
                    )}

                    {renderMobileStepper(
                      `pr.${idx}.offset`,
                      'Jamaat Offset',
                      <span className={`text-base font-extrabold ${adminJamaatText}`}>+{p.offset ?? 15}m</span>
                    )}
                  </div>
                );
              })}

              {/* Sunrise & Sunset Time Adjustment Card */}
              <div className={`${adminCardClass} p-3.5 flex flex-col gap-2.5`}>
                <div className={`flex items-center justify-between border-b pb-2 ${adminDividerClass}`}>
                  <div className="flex items-baseline gap-2">
                    <h3 className={`font-extrabold text-lg leading-none ${adminTitleText}`}>तुलू व ग़ुरूब</h3>
                    <span className={`text-[11px] font-extrabold uppercase tracking-wider ${adminAccentText}`}>
                      SUN OFFSETS
                    </span>
                  </div>
                </div>
                {renderMobileStepper(
                  'loc.sunriseOffsetMin',
                  `तुलू (${cfg.loc.sunriseOffsetMin >= 0 ? `+${cfg.loc.sunriseOffsetMin}m` : `${cfg.loc.sunriseOffsetMin}m`})`,
                  <span className={`text-base font-extrabold ${adminAccentText}`}>
                    {fmt12(cfg.sunrise).time} {fmt12(cfg.sunrise).period}
                  </span>
                )}
                {renderMobileStepper(
                  'loc.sunsetOffsetMin',
                  `ग़ुरूब (${cfg.loc.sunsetOffsetMin >= 0 ? `+${cfg.loc.sunsetOffsetMin}m` : `${cfg.loc.sunsetOffsetMin}m`})`,
                  <span className={`text-base font-extrabold ${adminIsNight ? 'text-orange-300' : 'text-amber-700'}`}>
                    {fmt12(cfg.sunset).time} {fmt12(cfg.sunset).period}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: OTHER PRAYERS & RAMADAN */}
        {activeTab === 'other' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Jumu'ah Card */}
            <div className={`${adminCardClass} p-4 space-y-3`}>
              <div className={`flex items-center justify-between border-b pb-2 ${adminDividerClass}`}>
                <h3 className={`font-bold text-base ${adminAccentText}`}>जुम्मा • Jumu&apos;ah (Friday)</h3>
                <span className={`text-xs font-bold tabular-nums ${adminTitleText}`}>
                  Jamaat: {fmt12(cfg.jumah.jamaat).time} {fmt12(cfg.jumah.jamaat).period}
                </span>
              </div>
              {renderMobileStepper(
                'jumuah.adhan',
                'Jumu\'ah Athan Time',
                <span className={`text-lg font-extrabold ${adminAccentText}`}>
                  {fmt12(cfg.jumah.adhan).time} {fmt12(cfg.jumah.adhan).period}
                </span>,
                cfg.jumah.adhan
              )}
              {renderMobileStepper(
                'jumuah.offset',
                'Jumu\'ah Jamaat Offset',
                <span className={`text-lg font-extrabold ${adminJamaatText}`}>+{cfg.jumah.offset ?? 30} min</span>
              )}
            </div>

            {/* Ramadan Card */}
            {(() => {
              const ramInfo = computeHijriAndRamadan(getIstWallClockNoonDate(), cfg.hijriOffset);
              const isAutoRam = cfg.ram.autoCalc !== false;
              const curRozaDay =
                !isAutoRam && cfg.ram.rozaDayOverride != null
                  ? cfg.ram.rozaDayOverride
                  : ramInfo.autoRozaDay;
              const curRemDays =
                !isAutoRam && cfg.ram.remainingDaysOverride != null
                  ? cfg.ram.remainingDaysOverride
                  : ramInfo.autoRemainingDays;

              return (
                <div className={`${adminCardClass} p-4 space-y-3`}>
                  <div className={`flex items-center justify-between border-b pb-2 ${adminDividerClass}`}>
                    <h3 className={`font-bold text-base ${adminAccentText}`}>रमज़ानुल मुबारक • Ramadan</h3>
                    <button
                      type="button"
                      onClick={() => {
                        applyAndSync((next) => {
                          next.ram.on = !next.ram.on;
                          return next;
                        });
                      }}
                      className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-extrabold cursor-pointer transition ${
                        cfg.ram.on ? adminPrimaryBtnClass : adminSecondaryBtnClass
                      }`}
                    >
                      {cfg.ram.on ? 'Card: ON' : 'Card: OFF'}
                    </button>
                  </div>

                  <div className={`${adminSubCardClass} flex items-center justify-between p-3`}>
                    <span className={`text-xs font-bold ${adminTitleText}`}>Roza &amp; Remaining Days Calculation</span>
                    <button
                      type="button"
                      onClick={() => {
                        applyAndSync((next) => {
                          const nextAuto = next.ram.autoCalc === false;
                          next.ram.autoCalc = nextAuto;
                          if (!nextAuto) {
                            const info = computeHijriAndRamadan(getIstWallClockNoonDate(), next.hijriOffset);
                            if (next.ram.rozaDayOverride == null) next.ram.rozaDayOverride = info.autoRozaDay;
                            if (next.ram.remainingDaysOverride == null)
                              next.ram.remainingDaysOverride = info.autoRemainingDays;
                          }
                          return next;
                        });
                      }}
                      className={`min-h-[38px] px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                        isAutoRam ? adminPrimaryBtnClass : adminSecondaryBtnClass
                      }`}
                    >
                      {isAutoRam ? 'AUTO HIJRI' : 'MANUAL OVERRIDE'}
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {renderMobileStepper(
                      'ram.rozaDay',
                      `आज का रोज़ा (${isAutoRam ? 'Auto' : 'Manual'})`,
                      <span className={`text-base font-extrabold ${adminAccentText}`}>
                        {formatHindiRoza(curRozaDay)}
                      </span>
                    )}
                    {renderMobileStepper(
                      'ram.remDays',
                      `बाक़ी दिन (${isAutoRam ? 'Auto' : 'Manual'})`,
                      <span className={`text-base font-extrabold ${adminJamaatText}`}>{curRemDays} दिन</span>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Independent Sehri/Iftar Adjustments & Full-Month Ramadan Manual Timetable */}
            <SehriIftarSettingsPanel
              config={cfg}
              isHi={cfg.language === 'hi'}
              variant="mobile"
              onCommitSave={(nextCfg, successMsg) => {
                latestCfgRef.current = nextCfg;
                setCfg(nextCfg);
                setHasUnsavedChanges(false);
                void performSyncToTv(nextCfg).then(() => {
                  showToast(successMsg);
                });
              }}
            />

            {/* Special Salah Card */}
            <div className={`${adminCardClass} p-4 space-y-3`}>
              <h3 className={`font-bold text-base border-b pb-2 ${adminAccentText} ${adminDividerClass}`}>
                Special Salah (Taraweeh &amp; Eid)
              </h3>
              {(['tar', 'fitr', 'adha'] as const).map((spKey) => {
                const labels = {
                  tar: 'नमाज़-ए-तरावीह (Taraweeh)',
                  fitr: 'ईद-उल-फ़ित्र (Eid-ul-Fitr)',
                  adha: 'ईद-उल-अज़हा (Eid-ul-Adha)',
                };
                const item = cfg.sp[spKey];
                return (
                  <div key={spKey} className={`${adminSubCardClass} space-y-2 p-3`}>
                    <div className="flex items-center justify-between">
                      <span className={`text-xs font-bold ${adminTitleText}`}>{labels[spKey]}</span>
                      <button
                        type="button"
                        onClick={() => {
                          applyAndSync((next) => {
                            next.sp[spKey].on = !next.sp[spKey].on;
                            return next;
                          });
                        }}
                        className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                          item.on ? adminPrimaryBtnClass : adminSecondaryBtnClass
                        }`}
                      >
                        {item.on ? 'SHOW ON TV' : 'HIDDEN'}
                      </button>
                    </div>
                    {renderMobileStepper(
                      `sp.${spKey}`,
                      `${labels[spKey]} Time`,
                      <span className={`text-base font-extrabold ${adminAccentText}`}>
                        {fmt12(item.time).time} {fmt12(item.time).period}
                      </span>,
                      item.time
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: MASJID INFORMATION & ACCESS KEYS */}
        {activeTab === 'masjid' && (
          <div className="space-y-4 max-w-3xl mx-auto">
            <div className={`${adminCardClass} p-5 space-y-4`}>
              <h2 className={`text-lg font-extrabold border-b pb-2.5 ${adminTitleText} ${adminDividerClass}`}>
                Masjid Identity &amp; Display
              </h2>

              <div className="space-y-3">
                <div>
                  <label className={`block text-xs font-semibold mb-1 ${adminMutedText}`}>
                    Masjid Full Name (Displayed on TV Header)
                  </label>
                  <input
                    type="text"
                    value={cfg.masjid}
                    onChange={(e) => {
                      const val = e.target.value;
                      applyAndSync((prev) => ({ ...prev, masjid: val }));
                    }}
                    className={`w-full min-h-[46px] rounded-xl px-4 py-2.5 font-semibold focus:outline-none transition ${adminInputClass}`}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${adminMutedText}`}>
                      Short Name / Town
                    </label>
                    <input
                      type="text"
                      value={cfg.masjidSub}
                      onChange={(e) => {
                        const val = e.target.value;
                        applyAndSync((prev) => ({ ...prev, masjidSub: val, masjidShort: val }));
                      }}
                      className={`w-full min-h-[46px] rounded-xl px-4 py-2.5 font-semibold focus:outline-none transition ${adminInputClass}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-semibold mb-1 ${adminMutedText}`}>
                      Full Address
                    </label>
                    <input
                      type="text"
                      value={cfg.masjidAddr}
                      onChange={(e) => {
                        const val = e.target.value;
                        applyAndSync((prev) => ({ ...prev, masjidAddr: val }));
                      }}
                      className={`w-full min-h-[46px] rounded-xl px-4 py-2.5 font-semibold focus:outline-none transition ${adminInputClass}`}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {renderMobileStepper(
                    'hijriOffset',
                    'Hijri Moon Sighting Offset (Days)',
                    <span className={`text-lg font-extrabold ${adminAccentText}`}>
                      {cfg.hijriOffset > 0 ? `+${cfg.hijriOffset} Days` : `${cfg.hijriOffset} Days`}
                    </span>
                  )}
                  {renderMobileStepper(
                    'uiScale',
                    'TV Display UI Scale (%)',
                    <span className={`text-lg font-extrabold ${adminJamaatText}`}>{cfg.uiScale}%</span>
                  )}
                  {renderMobileStepper(
                    'annSpeed',
                    cfg.language === 'hi'
                      ? 'नीचे सूचना चलने की गति (Notice Speed)'
                      : 'Bottom Notice Scroll Speed (1–10)',
                    <span className={`text-lg font-extrabold ${adminAccentText}`}>
                      {normalizeAnnSpeed(cfg.annSpeed)}/10
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Admin Password (4-Digit PIN) Settings Card (Theme Matched) */}
            <div data-testid="admin-pin-settings-card" className={`${adminCardClass} p-5 space-y-4`}>
              <div className={`flex items-center justify-between gap-2 flex-wrap border-b pb-2.5 ${adminDividerClass}`}>
                <div className="flex items-center gap-2">
                  <ShieldCheck className={`w-5 h-5 ${adminAccentText}`} />
                  <div>
                    <h3 className={`text-sm font-extrabold ${adminTitleText}`}>
                      Admin Password (4-Digit PIN)
                    </h3>
                    <p className={`text-[11px] ${adminMutedText}`}>
                      Master Password (1995) always works. You may also set a custom 4-digit PIN below.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  data-testid="admin-lock-btn"
                  onClick={handleLockMobile}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${adminSecondaryBtnClass}`}
                >
                  <Lock className="w-3.5 h-3.5" />
                  <span>Lock Admin</span>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  data-testid="admin-new-pin-input"
                  value={newPinDraft}
                  onChange={(e) => setNewPinDraft(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="4-digit PIN (e.g. 1995)"
                  aria-label="Custom 4-digit Admin PIN"
                  className={`flex-1 min-w-[160px] min-h-[44px] px-3.5 rounded-xl font-mono text-sm tracking-widest outline-none transition ${adminInputClass}`}
                />
                <button
                  type="button"
                  data-testid="admin-save-pin-btn"
                  onClick={() => {
                    const clean = (newPinDraft || '').replace(/\D/g, '');
                    if (!/^\d{4}$/.test(clean)) {
                      showToast('Please enter a 4-digit numeric PIN');
                      return;
                    }
                    if (clean === '1234' || clean === '7860') {
                      showToast('PIN 1234 and 7860 are not allowed. Choose another 4-digit PIN.');
                      return;
                    }
                    applyAndSync((prev) => ({ ...prev, mobilePin: clean }));
                    showToast('Admin PIN updated! Tap Save & Sync.');
                  }}
                  className={`min-h-[44px] px-4 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition ${adminPrimaryBtnClass}`}
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Update PIN</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: LOCATION & APIS */}
        {activeTab === 'loc' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className={`${adminCardClass} p-4 space-y-3`}>
              <div className={`flex items-center justify-between border-b pb-2 ${adminDividerClass}`}>
                <h3 className={`font-bold text-base ${adminAccentText}`}>GPS Coordinates &amp; Sun Offsets</h3>
                <button
                  type="button"
                  onClick={handleUsePhoneGps}
                  className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 cursor-pointer transition ${adminPrimaryBtnClass}`}
                >
                  <Navigation className="w-3.5 h-3.5" />
                  <span>Use Phone GPS</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {renderMobileStepper(
                  'loc.lat',
                  'Latitude',
                  <span className={`text-base font-mono font-bold ${adminTitleText}`}>{cfg.loc.lat}</span>
                )}
                {renderMobileStepper(
                  'loc.lng',
                  'Longitude',
                  <span className={`text-base font-mono font-bold ${adminTitleText}`}>{cfg.loc.lng}</span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {renderMobileStepper(
                  'loc.sunriseOffsetMin',
                  'तुलू ऑफ़सेट (min)',
                  <span className={`text-base font-extrabold ${adminAccentText}`}>
                    {fmt12(cfg.sunrise).time} {fmt12(cfg.sunrise).period} (
                    {cfg.loc.sunriseOffsetMin >= 0 ? `+${cfg.loc.sunriseOffsetMin}m` : `${cfg.loc.sunriseOffsetMin}m`})
                  </span>
                )}
                {renderMobileStepper(
                  'loc.sunsetOffsetMin',
                  'ग़ुरूब ऑफ़सेट (min)',
                  <span className={`text-base font-extrabold ${adminIsNight ? 'text-orange-300' : 'text-amber-700'}`}>
                    {fmt12(cfg.sunset).time} {fmt12(cfg.sunset).period} (
                    {cfg.loc.sunsetOffsetMin >= 0 ? `+${cfg.loc.sunsetOffsetMin}m` : `${cfg.loc.sunsetOffsetMin}m`})
                  </span>
                )}
              </div>
            </div>

            <div className={`${adminCardClass} p-4 space-y-3`}>
              <h3 className={`font-bold text-base border-b pb-2 ${adminAccentText} ${adminDividerClass}`}>
                Calculation Method &amp; Jurisprudence
              </h3>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${adminMutedText}`}>
                  AlAdhan Calculation Method
                </label>
                <select
                  value={cfg.api.method}
                  onChange={(e) => {
                    const val = e.target.value;
                    applyAndSync((next) => {
                      next.api.method = val;
                      return next;
                    });
                  }}
                  className={`w-full min-h-[46px] rounded-xl px-3.5 py-2 font-semibold focus:outline-none transition ${adminInputClass}`}
                >
                  <option value="1">1 — University of Islamic Sciences, Karachi</option>
                  <option value="2">2 — Islamic Society of North America (ISNA)</option>
                  <option value="3">3 — Muslim World League (MWL)</option>
                  <option value="4">4 — Umm Al-Qura University, Makkah</option>
                  <option value="5">5 — Egyptian General Authority of Survey</option>
                </select>
              </div>

              <div>
                <label className={`block text-xs font-semibold mb-1 ${adminMutedText}`}>
                  Asr Juristic School
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {[
                    { id: '1', label: 'Hanafi (South Asia)' },
                    { id: '0', label: 'Shafi / Standard' },
                  ].map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        applyAndSync((next) => {
                          next.api.school = s.id;
                          return next;
                        });
                      }}
                      className={`min-h-[46px] px-3 py-2 rounded-xl font-bold text-xs transition cursor-pointer ${
                        cfg.api.school === s.id ? adminPrimaryBtnClass : adminSecondaryBtnClass
                      }`}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TAB 5: ACTIVE NAMAZ DURATION */}
        {activeTab === 'namaz' && (
          <div className={`${adminCardClass} p-4 sm:p-5 space-y-4 max-w-4xl mx-auto`}>
            <div>
              <h2 className={`text-lg font-extrabold ${adminTitleText}`}>Active Namaz Screen Duration (Minutes)</h2>
              <p className={`text-xs ${adminMutedText}`}>
                Controls how many minutes the &ldquo;जमात जारी है • JAMAAT IN PROGRESS&rdquo; screen stays visible after Jamaat starts.
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
              {(
                [
                  ['fajr', 'फ़ज्र (Fajr)'],
                  ['dhuhr', 'ज़ोहर (Dhuhr)'],
                  ['asr', 'अस्र (Asr)'],
                  ['maghrib', 'मग़रिब (Maghrib)'],
                  ['isha', 'इशा (Isha)'],
                  ['jumuah', "जुम्मा (Jumu'ah)"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  {renderMobileStepper(
                    `dur.${key}`,
                    label,
                    <span className={`text-lg font-extrabold ${adminAccentText}`}>{cfg.dur[key]} min</span>
                  )}
                </div>
              ))}
            </div>

            <div className={`pt-3 border-t space-y-3 ${adminDividerClass}`}>
              <h3 className={`font-bold text-base ${adminAccentText}`}>
                {cfg.language === 'hi'
                  ? '🔊 टिक-टिक आवाज़ का वॉल्यूम (Tick-Tick Volume Adjustment %)'
                  : '🔊 Tick-Tick Sound Volume Settings (%)'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3.5">
                {(
                  [
                    ['fajr', cfg.language === 'hi' ? 'फ़ज्र वॉल्यूम (Fajr Volume)' : 'Fajr Volume', DEFAULT_TICK_VOLUMES.fajr],
                    ['dhuhr', cfg.language === 'hi' ? 'ज़ोहर वॉल्यूम (Dhuhr Volume)' : 'Dhuhr Volume', DEFAULT_TICK_VOLUMES.dhuhr],
                    ['asr', cfg.language === 'hi' ? 'अस्र वॉल्यूम (Asr Volume)' : 'Asr Volume', DEFAULT_TICK_VOLUMES.asr],
                    ['maghrib', cfg.language === 'hi' ? 'मग़रिब वॉल्यूम (Maghrib Volume)' : 'Maghrib Volume', DEFAULT_TICK_VOLUMES.maghrib],
                    ['isha', cfg.language === 'hi' ? 'इशा वॉल्यूम (Isha Volume)' : 'Isha Volume', DEFAULT_TICK_VOLUMES.isha],
                    ['jumuah', cfg.language === 'hi' ? 'जुम्मा वॉल्यूम (Jumu\'ah Volume)' : "Jumu'ah Volume", DEFAULT_TICK_VOLUMES.jumuah],
                  ] as const
                ).map(([key, label, defVal]) => {
                  const curVal = cfg.tickVolumes?.[key] ?? defVal;
                  return (
                    <div key={key}>
                      {renderMobileStepper(
                        `tickVolumes.${key}`,
                        label,
                        <span className={`text-lg font-extrabold ${adminAccentText}`}>{curVal}%</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>

            {(() => {
              const ramTick = normalizeRamadanMaghribAthanTickSettings(cfg.ram);
              const isHi = cfg.language === 'hi';
              return (
                <div
                  data-testid="mobile-ramadan-maghrib-tick-card"
                  className={`pt-3 border-t space-y-3 ${adminDividerClass}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className={`font-bold text-base ${adminAccentText}`}>
                        {isHi
                          ? '🌙 रमज़ान मग़रिब अज़ान आख़िरी मिनट टिक-टिक अलर्ट'
                          : '🌙 Ramadan Maghrib Athan Last-Minute Tick-Tick Alert'}
                      </h3>
                      <p className={`text-xs mt-0.5 leading-snug ${adminMutedText}`}>
                        {isHi
                          ? 'रमज़ान में मग़रिब अज़ान से आख़िरी 60 सेकंड पहले अलग तेज़ आवाज़ में चलता है ताकि दूर तक साफ़ सुनाई दे (सामान्य वॉल्यूम से अलग)।'
                          : 'Plays independently during the final 60s before Maghrib Athan in Ramadan so people can hear clearly from a distance. Separate from regular prayer tick-tick settings.'}
                      </p>
                    </div>
                    <button
                      type="button"
                      data-testid="mobile-ramadan-maghrib-tick-toggle"
                      onClick={() => {
                        applyAndSync((next) => {
                          const cur = normalizeRamadanMaghribAthanTickSettings(next.ram);
                          next.ram.maghribAthanTickEnabled = !cur.enabled;
                          if (next.ram.maghribAthanTickVolume === undefined) {
                            next.ram.maghribAthanTickVolume = cur.volume;
                          }
                          return next;
                        });
                      }}
                      className={`min-h-[38px] px-3 py-1 rounded-xl text-xs font-extrabold shrink-0 cursor-pointer transition ${
                        ramTick.enabled ? adminPrimaryBtnClass : adminSecondaryBtnClass
                      }`}
                    >
                      {ramTick.enabled ? (isHi ? 'चालू (ON)' : 'Alert: ON') : isHi ? 'बंद (OFF)' : 'Alert: OFF'}
                    </button>
                  </div>

                  {renderMobileStepper(
                    'ram.maghribAthanTickVolume',
                    isHi
                      ? 'रमज़ान मग़रिब अज़ान टिक-टिक वॉल्यूम'
                      : 'Ramadan Maghrib Athan Tick Volume (%)',
                    <span className={`text-lg font-extrabold ${adminAccentText}`}>
                      {ramTick.enabled ? `${ramTick.volume}%` : isHi ? 'बंद' : 'OFF'}
                    </span>,
                    undefined,
                    !ramTick.enabled
                  )}

                  <div className={`${adminSubCardClass} p-3 flex flex-wrap items-center justify-between gap-2`}>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className={`text-[11px] font-bold mr-1 ${adminMutedText}`}>
                        {isHi ? 'तेज़ प्रीसेट:' : 'Quick Level:'}
                      </span>
                      {[25, 50, 75, 100].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          disabled={!ramTick.enabled}
                          onClick={() => {
                            applyAndSync((next) => {
                              next.ram.maghribAthanTickEnabled = true;
                              next.ram.maghribAthanTickVolume = preset;
                              return next;
                            });
                            tvAudio.setTickVolumePercent(preset);
                            tvAudio.playTick();
                          }}
                          className={`min-h-[34px] px-2.5 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                            !ramTick.enabled
                              ? 'opacity-40 pointer-events-none'
                              : ramTick.volume === preset
                              ? adminPrimaryBtnClass
                              : adminSecondaryBtnClass
                          }`}
                        >
                          {preset}%
                        </button>
                      ))}
                    </div>
                    <button
                      type="button"
                      disabled={!ramTick.enabled || ramTick.volume <= 0}
                      onClick={() => {
                        tvAudio.setTickVolumePercent(ramTick.volume);
                        tvAudio.playTick();
                      }}
                      className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-extrabold cursor-pointer transition ${
                        !ramTick.enabled || ramTick.volume <= 0
                          ? 'opacity-40 pointer-events-none'
                          : adminSecondaryBtnClass
                      }`}
                    >
                      {isHi ? '🔊 आवाज़ टेस्ट करें' : `🔊 Test (${ramTick.volume}%)`}
                    </button>
                  </div>
                </div>
              );
            })()}

            <div className={`pt-3 border-t space-y-3 ${adminDividerClass}`}>
              <h3 className={`font-bold text-base ${adminAccentText}`}>
                Countdown Clock Thresholds
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                {renderMobileStepper(
                  'cd.beforeAthanShow',
                  'Show Athan Time on Center Clock',
                  <span className={`text-base font-extrabold ${adminTitleText}`}>{cfg.cd.beforeAthanShow} min before</span>
                )}
                {renderMobileStepper(
                  'cd.athanCountdown',
                  'Full-Screen Athan Countdown Ring',
                  <span className={`text-base font-extrabold ${adminAccentText}`}>{cfg.cd.athanCountdown} min remaining</span>
                )}
                {renderMobileStepper(
                  'cd.jamaatCountdown',
                  'Full-Screen Jamaat Countdown Ring',
                  <span className={`text-base font-extrabold ${adminJamaatText}`}>{cfg.cd.jamaatCountdown} min remaining</span>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 6: ANNOUNCEMENTS */}
        {activeTab === 'ann' && (
          <div className={`${adminCardClass} p-4 sm:p-5 space-y-4 max-w-3xl mx-auto`}>
            <div className={`flex items-center justify-between border-b pb-3 ${adminDividerClass}`}>
              <div>
                <h2 className={`text-lg font-extrabold ${adminTitleText}`}>Bottom Announcement Ticker</h2>
                <p className={`text-xs ${adminMutedText}`}>Scrolling notice bar at the bottom of the Masjid TV</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  applyAndSync((prev) => ({ ...prev, annEnabled: !prev.annEnabled }));
                }}
                className={`min-h-[42px] px-4 py-2 rounded-xl font-extrabold text-xs cursor-pointer transition ${
                  cfg.annEnabled ? adminPrimaryBtnClass : adminSecondaryBtnClass
                }`}
              >
                {cfg.annEnabled ? 'Ticker: ON' : 'Ticker: OFF'}
              </button>
            </div>

            {renderMobileStepper(
              'annSpeed',
              cfg.language === 'hi'
                ? 'नीचे सूचना चलने की गति (Bottom Notice Speed)'
                : 'Bottom Notice Scroll Speed (1–10)',
              <span className={`text-lg font-extrabold ${adminAccentText}`}>
                {normalizeAnnSpeed(cfg.annSpeed)}/10 (
                {normalizeAnnSpeed(cfg.annSpeed) <= 3
                  ? cfg.language === 'hi'
                    ? 'धीमा'
                    : 'Slow'
                  : normalizeAnnSpeed(cfg.annSpeed) <= 6
                  ? cfg.language === 'hi'
                    ? 'सामान्य'
                    : 'Normal'
                  : cfg.language === 'hi'
                  ? 'तेज़'
                  : 'Fast'}
                )
              </span>
            )}

            {/* AI Announcement Writer (Server-Side Gemini) */}
            <div className={`${adminSubCardClass} p-3.5 space-y-2.5`}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <Sparkles className={`w-4 h-4 shrink-0 ${adminAccentText}`} />
                  <h3 className={`text-xs font-extrabold ${adminAccentText}`}>
                    {cfg.language === 'hi'
                      ? 'AI ऐलान राइटर (1-टैप में लिखें, सुधारें या अनुवाद करें)'
                      : 'AI Announcement Writer'}
                  </h3>
                </div>
                {aiLoading && (
                  <span
                    data-testid="mobile-ai-loading"
                    className={`text-[11px] font-bold animate-pulse ${adminJamaatText}`}
                  >
                    {cfg.language === 'hi' ? 'AI लिख रहा है...' : 'Writing...'}
                  </span>
                )}
              </div>

              <input
                type="text"
                data-testid="mobile-ai-topic-input"
                aria-label="Short topic or note for AI announcement"
                value={aiTopic}
                onChange={(e) => setAiTopic(e.target.value)}
                placeholder={
                  cfg.language === 'hi'
                    ? 'छोटा नोट लिखें (जैसे: कल जुम्मा 1 बजे, या सफाई 8 बजे)...'
                    : 'Optional short note (e.g. Kal jumma 1 baje / Safai 8 AM)...'
                }
                maxLength={200}
                className={`w-full rounded-xl px-3 py-2 text-xs focus:outline-none transition ${adminInputClass}`}
              />

              {aiError && (
                <div
                  role="alert"
                  data-testid="mobile-ai-error"
                  className="bg-rose-500/15 border border-rose-500/40 text-rose-500 rounded-xl px-3 py-2 text-xs flex items-center justify-between gap-2"
                >
                  <span className="flex items-center gap-1.5 min-w-0">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span className="break-words">{aiError}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => setAiError(null)}
                    className="text-[11px] font-bold underline shrink-0 cursor-pointer"
                  >
                    {cfg.language === 'hi' ? 'बंद करें' : 'Dismiss'}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {(
                  [
                    { id: 'expand', labelEn: 'Write / Expand', labelHi: 'लिखें / विस्तार' },
                    { id: 'polish', labelEn: 'Fix & Polish', labelHi: 'सुधारें (Polish)' },
                    { id: 'hindi', labelEn: 'हिन्दी (Hindi)', labelHi: 'हिन्दी में करें' },
                    { id: 'english', labelEn: 'English', labelHi: 'अंग्रेज़ी में करें' },
                    { id: 'shorten', labelEn: 'Shorten', labelHi: 'छोटा करें' },
                    { id: 'jumuah', labelEn: "Jumu'ah Notice", labelHi: 'जुम्मा ऐलान' },
                  ] as const
                ).map((item) => {
                  const isBusy = aiLoading && aiActiveAction === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      data-testid={`mobile-ai-btn-${item.id}`}
                      aria-busy={isBusy}
                      onClick={async () => {
                        if (aiLoadingRef.current) return;
                        aiLoadingRef.current = true;
                        setAiLoading(true);
                        setAiActiveAction(item.id);
                        setAiError(null);
                        try {
                          const hijriInfo = computeHijriAndRamadan(liveDate, cfg.hijriOffset ?? 0);
                          const endpoint = resolveAnnouncementAiEndpoint(
                            DEFAULT_CLOUD_SYNC_URL,
                            customSyncUrl
                          );
                          const resp = await fetch(endpoint, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                              action: item.id,
                              draftText: cfg.annText || '',
                              topic: aiTopic.trim(),
                              masjidName: cfg.masjid || cfg.masjidShort || 'Jama Masjid',
                              jumahAdhan: cfg.jumah?.adhan || '12:45',
                              jumahJamaat: cfg.jumah?.jamaat || '13:15',
                              hijriDate: hijriInfo.text,
                              appLanguage: cfg.language === 'hi' ? 'hi' : 'en',
                              maxLength: 400,
                            }),
                          });
                          const data = await resp.json().catch(() => ({}));
                          if (!resp.ok || !data?.ok || !data?.announcement) {
                            throw new Error(
                              data?.error || 'Could not generate announcement. Please try again.'
                            );
                          }
                          setAiPrevText(cfg.annText || '');
                          setAiVariants(Array.isArray(data.variants) ? data.variants : []);
                          const nextText = String(data.announcement).slice(0, 400);
                          applyAndSync((prev) => ({ ...prev, annText: nextText }));
                          showToast(
                            cfg.language === 'hi'
                              ? 'AI ने ऐलान तैयार कर दिया!'
                              : 'AI announcement ready! Tap Post Notice to send.'
                          );
                        } catch (err: any) {
                          setAiError(err?.message || 'AI request failed. Please try again.');
                        } finally {
                          aiLoadingRef.current = false;
                          setAiLoading(false);
                          setAiActiveAction(null);
                        }
                      }}
                      className={`min-h-[40px] px-2.5 py-1.5 rounded-lg border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer touch-manipulation transition ${
                        isBusy ? adminPrimaryBtnClass : adminSecondaryBtnClass
                      }`}
                    >
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">{cfg.language === 'hi' ? item.labelHi : item.labelEn}</span>
                    </button>
                  );
                })}
              </div>

              {(aiPrevText !== null || aiVariants.length > 0) && (
                <div className={`flex flex-col gap-1.5 pt-1.5 border-t ${adminDividerClass}`}>
                  <div className="flex flex-col gap-1.5">
                    {aiPrevText !== null && (
                      <button
                        type="button"
                        data-testid="mobile-ai-undo-btn"
                        onClick={() => {
                          const restored = aiPrevText;
                          setAiPrevText(null);
                          setAiVariants([]);
                          applyAndSync((prev) => ({ ...prev, annText: restored }));
                          showToast(cfg.language === 'hi' ? 'पुराना ऐलान वापस आ गया!' : 'Previous draft restored!');
                        }}
                        className={`self-start min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer ${adminSecondaryBtnClass}`}
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>{cfg.language === 'hi' ? 'पिछला वापस लाएं (Undo)' : 'Undo AI'}</span>
                      </button>
                    )}
                    {aiVariants.slice(0, 2).map((variantText, vIdx) => (
                      <button
                        key={variantText}
                        type="button"
                        data-testid={`mobile-ai-variant-${vIdx}`}
                        onClick={() => {
                          applyAndSync((prev) => ({ ...prev, annText: variantText.slice(0, 400) }));
                          showToast(
                            cfg.language === 'hi'
                              ? `विकल्प ${vIdx + 1} लागू!`
                              : `Alternative ${vIdx + 1} applied!`
                          );
                        }}
                        className={`w-full text-left px-2.5 py-1.5 rounded-lg text-[11px] leading-snug cursor-pointer ${adminSecondaryBtnClass}`}
                        title={variantText}
                      >
                        <span className={`font-bold ${adminAccentText}`}>
                          {cfg.language === 'hi' ? `विकल्प ${vIdx + 1}: ` : `Alt ${vIdx + 1}: `}
                        </span>
                        <span className="line-clamp-2 inline">{variantText}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Highlighted Custom Announcement Box */}
            {(() => {
              const annValue = cfg.annText || '';
              const annLen = annValue.length;
              const annPct = Math.min(100, Math.round((annLen / 400) * 100));
              const isNearLimit = annLen >= 360;
              const isHiLang = cfg.language === 'hi';
              return (
                <section
                  data-testid="mobile-custom-ann-box"
                  aria-label={isHiLang ? 'मस्जिद ऐलान संदेश' : 'Custom Announcement'}
                  className={`relative rounded-[22px] p-4 sm:p-5 space-y-3.5 transition-all duration-200 border ${
                    adminIsNight
                      ? 'bg-gradient-to-br from-amber-500/[0.16] via-[#1B1710]/90 to-[#0B1628]/95 border-amber-400/55 shadow-[0_14px_34px_-10px_rgba(245,158,11,0.32),inset_0_1px_0_rgba(253,230,138,0.28)]'
                      : adminIsGolden
                      ? 'bg-gradient-to-br from-amber-50/95 via-orange-50/80 to-white/95 border-amber-500/60 shadow-[0_14px_30px_-10px_rgba(217,119,6,0.24),inset_0_1px_0_rgba(255,255,255,0.92)]'
                      : 'bg-gradient-to-br from-amber-50/95 via-yellow-50/75 to-white/95 border-amber-500/55 shadow-[0_14px_30px_-10px_rgba(217,119,6,0.22),inset_0_1px_0_rgba(255,255,255,0.94)]'
                  }`}
                >
                  {/* Header Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          adminIsNight
                            ? 'bg-amber-400/20 text-amber-300 border border-amber-300/35'
                            : 'bg-amber-500/15 text-amber-700 border border-amber-500/30'
                        }`}
                      >
                        <Volume2 className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <label
                          htmlFor="mobile-custom-ann-textarea"
                          className={`block text-[15px] font-extrabold leading-tight tracking-tight truncate ${
                            adminIsNight ? 'text-amber-100' : 'text-amber-950'
                          }`}
                        >
                          {isHiLang ? 'मस्जिद ऐलान संदेश' : 'Custom Announcement'}
                        </label>
                        <p
                          className={`text-[11.5px] font-medium mt-0.5 ${
                            adminIsNight ? 'text-amber-200/75' : 'text-amber-800/80'
                          }`}
                        >
                          {isHiLang
                            ? 'हिन्दी · English · Urdu'
                            : 'Hindi · English · Urdu'}
                        </p>
                      </div>
                    </div>

                    <div className="text-right shrink-0 pt-0.5">
                      <span
                        data-testid="mobile-custom-ann-counter"
                        className={`text-xs font-bold font-mono tabular-nums ${
                          isNearLimit
                            ? adminIsNight
                              ? 'text-rose-300'
                              : 'text-rose-600'
                            : adminIsNight
                            ? 'text-amber-300'
                            : 'text-amber-800'
                        }`}
                      >
                        {annLen}/400
                      </span>
                    </div>
                  </div>

                  {/* Highlighted Editor Container */}
                  <div
                    className={`rounded-2xl overflow-hidden border transition-all ${
                      adminIsNight
                        ? 'bg-[#090E1A]/85 border-amber-400/35 focus-within:border-amber-300 focus-within:ring-2 focus-within:ring-amber-400/30'
                        : 'bg-white/95 border-amber-400/55 focus-within:border-amber-600 focus-within:ring-2 focus-within:ring-amber-500/25 shadow-inner'
                    }`}
                  >
                    <textarea
                      id="mobile-custom-ann-textarea"
                      data-testid="mobile-custom-ann-textarea"
                      rows={4}
                      maxLength={400}
                      value={annValue}
                      placeholder={
                        isHiLang
                          ? 'यहाँ मस्जिद टीवी पर चलने वाला ऐलान लिखें...'
                          : 'Write the announcement message that scrolls on Masjid TV...'
                      }
                      onChange={(e) => {
                        const val = e.target.value.slice(0, 400);
                        applyAndSync((prev) => ({ ...prev, annText: val }));
                      }}
                      onKeyDown={async (e) => {
                        if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !isPostingNotice) {
                          e.preventDefault();
                          setIsPostingNotice(true);
                          try {
                            await handleManualSyncToTv();
                          } finally {
                            setIsPostingNotice(false);
                          }
                        }
                      }}
                      aria-describedby="mobile-custom-ann-mode-note"
                      className={`w-full min-h-[124px] bg-transparent p-3.5 sm:p-4 text-[15px] leading-relaxed font-semibold resize-none focus:outline-none ${
                        adminIsNight
                          ? 'text-white placeholder:text-slate-400'
                          : 'text-slate-900 placeholder:text-slate-400'
                      }`}
                    />
                    {/* Slim character progress meter */}
                    <div
                      aria-hidden="true"
                      className={`h-[3px] w-full ${
                        adminIsNight ? 'bg-white/10' : 'bg-amber-100'
                      }`}
                    >
                      <div
                        className={`h-full transition-all duration-200 ${
                          isNearLimit
                            ? 'bg-rose-500'
                            : adminIsNight
                            ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500'
                            : 'bg-gradient-to-r from-amber-500 to-orange-500'
                        }`}
                        style={{ width: `${annPct}%` }}
                      />
                    </div>
                  </div>

                  {/* Utility Actions */}
                  <div
                    className={`space-y-2 pt-2.5 border-t ${
                      adminIsNight ? 'border-amber-300/18' : 'border-amber-500/20'
                    }`}
                  >
                    <div className={`grid gap-2 ${annValue.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
                      <button
                        type="button"
                        data-testid="mobile-custom-ann-copy-btn"
                        disabled={!annValue.trim()}
                        onClick={async () => {
                          if (!annValue.trim()) return;
                          try {
                            await navigator.clipboard.writeText(annValue);
                            showToast(isHiLang ? 'ऐलान कॉपी हो गया!' : 'Announcement copied!');
                          } catch {
                            showToast(isHiLang ? 'कॉपी नहीं हो सका' : 'Could not copy text');
                          }
                        }}
                        className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition mobile-tap-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap ${
                          adminIsNight
                            ? 'bg-white/8 hover:bg-white/15 text-amber-100 border border-white/14'
                            : 'bg-white/85 hover:bg-white text-amber-950 border border-amber-300/60'
                        }`}
                      >
                        <Copy className="w-3.5 h-3.5 shrink-0" />
                        <span>{isHiLang ? 'कॉपी' : 'Copy'}</span>
                      </button>

                      {annValue.length > 0 && (
                        <button
                          type="button"
                          data-testid="mobile-custom-ann-clear-btn"
                          onClick={() => {
                            applyAndSync((prev) => ({ ...prev, annText: '' }));
                            showToast(isHiLang ? 'ऐलान साफ़ कर दिया गया' : 'Announcement cleared');
                          }}
                          className={`min-h-[44px] px-3 py-2 rounded-xl text-xs font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer transition mobile-tap-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-400 whitespace-nowrap ${
                            adminIsNight
                              ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-400/30'
                              : 'bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200'
                          }`}
                        >
                          <X className="w-3.5 h-3.5 shrink-0" />
                          <span>{isHiLang ? 'साफ़ करें' : 'Clear'}</span>
                        </button>
                      )}
                    </div>

                    <button
                      type="button"
                      role="switch"
                      data-testid="mobile-custom-ann-visibility-btn"
                      aria-checked={cfg.annEnabled}
                      onClick={() => {
                        const nextEnabled = !cfg.annEnabled;
                        applyAndSync((prev) => ({ ...prev, annEnabled: nextEnabled }));
                        showToast(
                          nextEnabled
                            ? isHiLang
                              ? 'टीवी पर सूचना चालू की गई'
                              : 'Showing on TV Ticker'
                            : isHiLang
                            ? 'टीवी पर सूचना बंद की गई'
                            : 'Hidden from TV Ticker'
                        );
                      }}
                      className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-between gap-2 cursor-pointer mobile-toggle-track motion-reduce:transition-none mobile-tap-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400 ${
                        cfg.annEnabled
                          ? adminIsNight
                            ? 'bg-emerald-500/18 text-emerald-200 border border-emerald-400/35'
                            : 'bg-emerald-50 text-emerald-800 border border-emerald-300'
                          : adminIsNight
                          ? 'bg-white/8 text-slate-300 border border-white/15'
                          : 'bg-slate-100 text-slate-600 border border-slate-300'
                      }`}
                    >
                      <span className="inline-flex items-center gap-1.5 min-w-0">
                        <Check
                          key={cfg.annEnabled ? 'on' : 'off'}
                          className={`w-3.5 h-3.5 shrink-0 ${
                            cfg.annEnabled ? 'opacity-100 mobile-toggle-icon-pop' : 'opacity-35'
                          }`}
                        />
                        <span className="truncate">
                          {cfg.annEnabled
                            ? isHiLang
                              ? 'टीवी पर सूचना चालू है'
                              : 'Visible on TV Ticker'
                            : isHiLang
                            ? 'टीवी पर सूचना बंद है'
                            : 'Hidden on TV Ticker'}
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className={`relative inline-flex h-5 w-9 shrink-0 rounded-full p-0.5 mobile-toggle-track motion-reduce:transition-none ${
                          cfg.annEnabled
                            ? adminIsNight
                              ? 'bg-emerald-400'
                              : 'bg-emerald-600'
                            : adminIsNight
                            ? 'bg-slate-600'
                            : 'bg-slate-300'
                        }`}
                      >
                        <span
                          style={{
                            transform: cfg.annEnabled
                              ? 'translate3d(16px, 0, 0)'
                              : 'translate3d(0, 0, 0)',
                          }}
                          className="h-4 w-4 rounded-full bg-white shadow mobile-toggle-thumb-spring"
                        />
                      </span>
                    </button>
                  </div>

                  {/* Contextual Broadcast Mode & Live TV Ticker Preview Strip (Threads 1902167031 pattern) */}
                  <div
                    key={cfg.annEnabled ? 'tv-on' : 'tv-off'}
                    className="space-y-1.5 mobile-ann-preview-reveal"
                  >
                    <div
                      id="mobile-custom-ann-mode-note"
                      className={`text-[11px] font-medium flex items-center justify-between gap-2 px-0.5 ${
                        cfg.annEnabled
                          ? adminIsNight
                            ? 'text-emerald-300/90'
                            : 'text-emerald-800/85'
                          : adminIsNight
                          ? 'text-slate-300/80'
                          : 'text-slate-600'
                      }`}
                    >
                      <span>
                        {cfg.annEnabled
                          ? isHiLang
                            ? 'टीवी की नीचे वाली पट्टी पर दिखेगा'
                            : 'Broadcasting on TV bottom ticker'
                          : isHiLang
                          ? 'ड्राफ्ट के रूप में सेव · टीवी पर छिपा है'
                          : 'Saved as draft · hidden from TV'}
                      </span>
                      <span className="hidden sm:inline opacity-65 tabular-nums">Ctrl+Enter</span>
                    </div>
                    <div
                      data-testid="mobile-custom-ann-preview"
                      className={`rounded-xl px-2.5 py-2 flex items-center gap-2.5 overflow-hidden border transition-colors ${
                        cfg.annEnabled
                          ? 'bg-[#071510] border-amber-400/35 text-white'
                          : 'bg-[#0F172A]/75 border-white/15 text-slate-400'
                      }`}
                    >
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-md text-[10.5px] font-black tracking-wide whitespace-nowrap ${
                          cfg.annEnabled
                            ? 'bg-amber-400 text-[#1F1400]'
                            : 'bg-slate-700 text-slate-200'
                        }`}
                      >
                        {cfg.annEnabled
                          ? isHiLang
                            ? 'सूचना'
                            : 'NOTICE'
                          : isHiLang
                          ? 'बंद'
                          : 'HIDDEN'}
                      </span>
                      <p className="text-xs font-semibold truncate flex-1">
                        {cfg.annEnabled
                          ? annValue.trim()
                            ? annValue.trim()
                            : isHiLang
                            ? 'आपका ऐलान यहाँ टीवी प्रीव्यू में दिखेगा...'
                            : 'Your scrolling TV notice preview appears here...'
                          : isHiLang
                          ? 'टीवी पर दिखाने के लिए ऊपर स्विच चालू करें'
                          : 'Turn on the switch above to show on TV'}
                      </p>
                    </div>
                  </div>

                  {/* Primary High-Impact Action */}
                  <button
                    type="button"
                    data-testid="post-notice-notify-btn"
                    disabled={isPostingNotice}
                    aria-busy={isPostingNotice}
                    onClick={async () => {
                      if (isPostingNotice) return;
                      setIsPostingNotice(true);
                      try {
                        await handleManualSyncToTv();
                      } finally {
                        setIsPostingNotice(false);
                      }
                    }}
                    className={`w-full min-h-[50px] px-3.5 py-3 rounded-xl font-extrabold text-[13.5px] sm:text-sm leading-snug text-center flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-all duration-150 mobile-tap-press focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-amber-400 disabled:opacity-65 disabled:cursor-wait ${
                      adminIsNight
                        ? 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-105 text-[#1F1400] shadow-amber-500/25 focus-visible:ring-offset-[#0B1628]'
                        : 'bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white shadow-amber-600/30 focus-visible:ring-offset-white'
                    }`}
                  >
                    <BellRing className="w-4 h-4 shrink-0" />
                    <span>
                      {isPostingNotice
                        ? isHiLang
                          ? 'भेजा जा रहा है...'
                          : 'Sending...'
                        : isHiLang
                        ? 'ऐलान सेव व नोटिफिकेशन भेजें'
                        : 'Post Notice & Notify'}
                    </span>
                  </button>
                </section>
              );
            })()}
          </div>
        )}

        {/* TAB 7: PRESENTATION MODE (PPT / PPTX & IMAGES) */}
        {activeTab === 'presentation' && (
          <MobilePresentationPanel
            cfg={cfg}
            masjidId={activeMasjidId}
            customSyncUrl={customSyncUrl}
            onSyncPresentationToTv={handleSyncPresentationToTv}
            showToast={showToast}
          />
        )}

      </div>

      {/* Floating Apple Liquid Glass Bottom Navigation Tab Bar with Gliding Pill */}
      <nav
        aria-label="Mobile Settings Sections"
        data-testid="mobile-bottom-nav"
        className={`fixed bottom-[calc(8px+env(safe-area-inset-bottom,0px))] left-2 right-2 max-w-lg mx-auto z-50 p-1 rounded-[26px] transition-all ${
          adminIsNight ? 'apple-liquid-glass-dock-dark' : 'apple-liquid-glass-dock'
        }`}
      >
        <div className="relative grid grid-cols-7 items-center">
          <div
            aria-hidden="true"
            className={`mobile-dock-glider pointer-events-none absolute inset-y-0 left-0 w-[calc(100%/7)] rounded-[20px] shadow-sm ${adminPrimaryBtnClass}`}
            style={{ transform: `translate3d(${activeTabIndex * 100}%, 0, 0)` }}
          />
          {MOBILE_TABS.map((tab) => {
            const Icon = tab.icon;
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                data-testid={`mobile-tab-${tab.id}`}
                aria-current={isSelected ? 'page' : undefined}
                onClick={() => handleSelectAdminTab(tab.id)}
                className={`relative z-10 min-h-[44px] rounded-[20px] flex flex-col items-center justify-center py-1 cursor-pointer touch-manipulation mobile-tap-press ${
                  isSelected
                    ? adminIsNight
                      ? 'text-[#1F1400] font-extrabold'
                      : 'text-white font-extrabold'
                    : adminIsNight
                    ? 'text-slate-300/85 hover:text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span className="text-[9.5px] tracking-tight mt-0.5 truncate max-w-full px-0.5">
                  {tab.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
        </>
      )}

      {/* Toast Notification anchored above bottom dock (Telegram 1412971450 pattern) */}
      {toastMsg && (
        <div
          role="status"
          aria-live="polite"
          data-testid="mobile-toast-banner"
          className={`pointer-events-none fixed bottom-[calc(76px+env(safe-area-inset-bottom,0px))] left-1/2 z-50 max-w-[calc(100vw-24px)] px-3.5 py-2.5 rounded-2xl font-extrabold text-xs sm:text-sm shadow-2xl border flex items-center gap-2.5 ${
            toastExiting ? 'mobile-toast-exit' : 'mobile-toast-enter'
          } ${
            adminIsNight
              ? 'bg-[#0C1422]/96 text-white border-amber-400/35 shadow-black/50'
              : 'bg-[#0F172A]/95 text-white border-white/15 shadow-slate-900/30'
          }`}
        >
          <span
            aria-hidden="true"
            className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 ${
              adminIsNight
                ? 'bg-amber-400 text-[#1F1400]'
                : 'bg-emerald-400 text-[#052e23]'
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[3]" />
          </span>
          <span className="truncate">{toastMsg}</span>
        </div>
      )}

      {/* Separate Sehri & Iftar Notification Settings Sheet rendered outside any transformed containers */}
      <MobileSehriIftarCards
        sheetOnly
        state={mobileSehriIftarState}
        alertsMasterEnabled={reminderPrefs.enabled}
        prefs={sehriIftarPrefs}
        isSettingsOpen={showSehriIftarAlertsSheet}
        onOpenSettings={() => setShowSehriIftarAlertsSheet(true)}
        onCloseSettings={() => setShowSehriIftarAlertsSheet(false)}
        onUpdatePrefs={handleUpdateSehriIftarPrefs}
        onEnableMasterAlerts={() => {
          if (!reminderPrefs.enabled) handleToggleAlertsEnabled();
        }}
        onRequestBrowserPermission={handleRequestBrowserNotifPermission}
        onTestAlert={handleTestSehriIftarAlert}
        browserNotificationPermission={browserNotifPerm}
        isNativeAndroidApk={isNativeAndroidApk}
      />
      </>
      )}
    </div>
  );
};
