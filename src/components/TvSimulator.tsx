import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import {
  BG_COUNTDOWN_SVG_URI,
  BG_IFTAR_SVG_URI,
  BG_NAMAZ_SVG_URI,
  BG_NIGHT_SVG_URI,
  BG_SEHRI_SVG_URI,
  MASJID_LOGO_SVG_URI,
} from '../utils/inlineSvgAssets';
import {
  MasjidConfig,
  toMin,
  fmt12,
  minToHHMM,
  untilSeconds,
  getPrayerIndices,
  PrayerTime,
  fetchSunriseSunset,
  fetchOpenMeteoWeather,
  fetchAlAdhanTimings,
  getSyncAlAdhanData,
  WeatherData,
  saveConfigToStorage,
  loadConfigFromStorage,
  getLocalConfigUpdatedAt,
  saveLocalTvThemePreference,
  loadLocalTvThemePreference,
  clearLocalTvThemePreference,
  fetchConfigFromServer,
  computeHijriAndRamadan,
  formatHindiRoza,
  getApiPrayerStartEnd,
  resolveDailySehriIftar,
  resolveRamadanSpecialScreen,
  isIftarSameAsMaghribAdhan,
  isRamadanMonthActive,
  type RamadanCountdownState,
  type RamadanActivePageState,
  buildMarqueeLoop,
  buildLeftBottomSlides,
  getActiveNamaz,
  getNaturalCountdown,
  getJamaatOffsetSeconds,
  computeAdjustedSunrise,
  computeAdjustedSunset,
  getRawSunTimes,
  getIstDateKey,
  getIstClockParts,
  resolveCountdownTickVolumePercent,
  isBrowserOnline,
  TV_HEARTBEAT_INTERVAL_MS,
  DEFAULT_ANN_SPEED,
  normalizeAnnSpeed,
  normalizeTvThemeOptions,
  resolveActiveTvTheme,
  resolveEffectiveParticleStyle,
  resolveEffectiveClockFace,
} from '../utils/prayerLogic';
import {
  DEFAULT_SPLASH_FRAMING_CONFIG,
  resolveSplashFramingPhase,
  type SplashFramingPhase,
} from '../utils/splashFramingLogic';
import { resolveClassicCountdownLabelPalette } from '../utils/countdownLabelPalette';
import {
  computeBreathingPulse,
  createSmoothCountdownTracker,
  sampleSmoothCountdownProgress,
  syncSmoothCountdownTracker,
} from '../utils/smoothCountdownProgress';
import {
  computeBitmapTilePlan,
  computeCompactMarqueeCopies,
  computeSeamlessProgressMs,
  computeSmoothMarqueeTiming,
  isAndroidTvWebViewRuntime,
  shouldRestartMarqueeAnimation,
  snapTvMarqueeVelocity,
  splitMarqueeHalves,
  toOpaqueTickerBg,
} from '../utils/marqueeScrollLogic';
import {
  createTvAnimationLoop,
  getTvSafeTransition,
} from '../utils/tvAnimationEngine';
import { useTvAnimationProfile } from '../hooks/useTvAnimationProfile';
import {
  normalizeTvThemeId,
  reconcileRemoteTvTheme,
  resolveAmbientCardThemeStyle,
  resolveLiquidSpecialPageTheme,
  resolveSpecialPagesThemeConfig,
  type LocalTvThemeOverride,
  type TvThemeClockPalette,
  type TvThemeDustPalette,
  type TvThemeId,
  type TvThemeSubmenuId,
} from '../utils/tvThemes';
import {
  THEME_DEMO_SCREENS,
  THEME_DEMO_STEP_INTERVAL_MS,
  advanceThemeDemoStep,
  advanceThemeDemoTheme,
  formatThemeDemoCounter,
  getActiveThemeDemoEntry,
  getThemeDemoScreenLabel,
  getThemeDemoScreenMode,
  isSingleThemeDemo,
  jumpThemeDemoScreen,
  startThemeDemoState,
  switchThemeDemoScope,
  type ThemeDemoScope,
  type ThemeDemoScreen,
  type ThemeDemoState,
} from '../utils/themeDemoMode';
import {
  SNOWFALL_TEMP_THRESHOLD_C,
  WEATHER_POLL_INTERVAL_MS,
} from '../utils/weatherAnimationLogic';
import { useWeatherAnimationManager } from '../hooks/useWeatherAnimationManager';
import { WeatherCardInteractionOverlay } from './WeatherCardInteractionOverlay';
import { CssRainDropletOverlay } from './CssRainDropletOverlay';
import { LiquidHorizonDialEffect } from './LiquidHorizonDialEffect';
import { MasjidHorizonBackground } from './MasjidHorizonBackground';
import { MasjidHorizonCountdownScreen } from './MasjidHorizonCountdownScreen';
import { ShootingStarOverlay } from './ShootingStarOverlay';
import { DaytimeAirplaneOverlay } from './DaytimeAirplaneOverlay';
import {
  getMasjidHorizonSpec,
  resolveMasjidHorizonVariant,
  type MasjidHorizonPhaseOverride,
} from '../utils/masjidHorizonTheme';
import { Theme5DynamicBackground } from './Theme5DynamicBackground';
import { Theme5BotanicalVideoBackground } from './Theme5BotanicalVideoBackground';
import { Theme5BotanicalWeatherOverlay } from './Theme5BotanicalWeatherOverlay';
import { Theme5MistyCanopyBackground } from './Theme5MistyCanopyBackground';
import { Theme5MistyCanopyMainScreen } from './Theme5MistyCanopyMainScreen';
import { BOTANICAL_VELVET_PALETTE } from '../utils/theme5BotanicalTheme';
import {
  MISTY_CANOPY_LAYOUT_OPTIONS,
  MISTY_CANOPY_PALETTE,
  loadMistyCanopyLayoutVariant,
  saveMistyCanopyLayoutVariant,
  type MistyCanopyLayoutVariant,
} from '../utils/theme5MistyCanopy';
import { resolveBotanicalEffectiveWeatherAnimation } from '../utils/theme5BotanicalWeather';
import {
  COLD_FUSION_THEME_ID,
  getColdFusionPhaseLabel,
  resolveColdFusionActiveThemeId,
  type ColdFusionPhaseOverride,
} from '../utils/theme5ColdFusion';
import {
  THEME5_DAY_PHASE_ORDER,
  THEME5_DEMO_INTERVAL_MS,
  THEME5_PHASE_SPECS,
  getNextTheme5DemoPhase,
  getTheme5PhaseSpec,
  resolveTheme5DayPhase,
  type Theme5DayPhaseOverride,
} from '../utils/theme5DynamicGlass';
import { resolveShootingStarState } from '../utils/shootingStar';
import {
  resolveIslamicCalendarColor,
  resolveTvWhiteTextActive,
  resolveWhiteTextPillSurface,
} from '../utils/tvWhiteTextPolicy';
import { resolveDaytimeAirplaneState } from '../utils/daytimeAirplane';
import {
  TIME_THEME_DEMO_INTERVAL_MS,
  TIME_THEME_DEMO_META,
  getNextTimeThemeDemoPhase,
  getPrayerIndexForDemoPhase,
} from '../utils/timeThemeDemo';
import { resolveHorizonPrayerBadgeStyle } from '../utils/horizonBadgeStyle';
import {
  EXPORTED_THEMES,
  FIREFLY_INTENSITY,
  MosqueSkyBackground,
  AppleTvBackground,
  AnalogClock as PackAnalogClock,
  CountdownRing as PackCountdownRing,
  FireflyParticleOverlay,
  WeatherAtmosphereOverlay,
  AmbientCard,
  AMBIENT_REMINDERS,
  type ExportedThemeId,
  type WeatherCondition,
  getCardGlassStyle,
  getNextCardGlassStyle,
  getCurrentCardGlassStyle,
} from './MasjidThemePack';
import {
  APPLE_LIQUID_GLASS_FILTER,
  AppleLiquidCenterCapsule,
  AppleLiquidCountdownTakeover,
  AppleLiquidActiveNamazScreen,
} from './AppleLiquidGlassComponents';
import {
  cycleAppleLiquidThemeIndex,
  getAppleLiquidThemeByIndex,
  saveAppleLiquidThemeIndex,
  type AppleLiquidGlassTheme,
  type AppleWatchDialStyle,
} from '../themes/appleThemes';
import {
  detectPrayerTimeChanges,
  mergePrayerTimeChangeRecords,
  partitionPrayerChangesByExpiry,
  type PrayerTimeChangeRecord,
  type AmbientCardNotificationKind,
} from '../utils/ambientCardLogic';
import { useAmbientCardTimerManager } from '../hooks/useAmbientCardTimerManager';
import { tvAudio } from '../utils/audioEngine';
import {
  DEFAULT_MASJID_ID,
  normalizeMasjidId,
  getActiveMasjidIdFromEnv,
  setActiveMasjidIdInStorage,
  shouldSyncTvEditToCloud,
} from '../utils/multiUserLogic';
import {
  subscribeToFirestoreMasjidConfig,
  validateActiveMasjidSubscription,
  recoverMasjidConnectionNow,
  saveMasjidConfigToFirestore,
  subscribeToFirebaseAuth,
} from '../firebase';
import type { User } from 'firebase/auth';
import { SettingsPage } from './SettingsPage';
import { VoiceAssistantOverlay } from './VoiceAssistantOverlay';
import { RamadanActiveScreen } from './RamadanActiveScreen';
import { PresentationView } from './PresentationView';
import {
  DEFAULT_PRESENTATION_CONFIG,
  getEffectivePresentationSlideCount,
  getNextPresentationSlideIndex,
  getVisiblePresentationSlides,
  loadDefaultAppSlideEnabled,
  loadDefaultAppSlideTheme,
  sanitizePresentationMeta,
  saveDefaultAppSlideEnabled,
  type DefaultAppSlideTheme,
  type PresentationCardPalette,
  type PresentationConfig,
} from '../utils/presentation';
import {
  loadPresentationConfig,
  savePresentationConfig,
  subscribePresentationConfig,
} from '../utils/presentationStorage';
import {
  Volume2,
  VolumeX,
  Tv,
  RotateCcw,
  Sparkles,
  ShieldAlert,
  Play,
  Clock,
  Compass,
  Info,
  Settings as SettingsIcon,
  Moon,
  Sun,
  Wind,
  Droplets,
  Thermometer,
  Layers,
  Sliders,
  Smartphone,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Mic,
  Presentation,
} from 'lucide-react';

export const SunriseIcon: React.FC<{ className?: string }> = React.memo(({ className = 'w-5 h-5' }) => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFF785" />
          <stop offset="100%" stopColor="#FFA000" />
        </linearGradient>
      </defs>
      {/* Horizon line */}
      <path
        d="M2.5 19h19"
        stroke="#FFC933"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Rising Sun Disk */}
      <path
        d="M6.5 19a5.5 5.5 0 0 1 11 0Z"
        fill={`url(#${gradId})`}
        stroke="#FFC933"
        strokeWidth="1.2"
      />
      {/* Radiant Morning Sunbeams */}
      <path
        d="M4 14l2 1m14-1l-2 1M5 9l2 1.8m12-1.8l-2 1.8"
        stroke="#FFD54F"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Prominent UP Rising Arrow */}
      <path
        d="M12 11.5V3m-3.2 3.2L12 3l3.2 3.2"
        stroke="#FFF9A6"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

export const SunsetIcon: React.FC<{ className?: string }> = React.memo(({ className = 'w-5 h-5' }) => {
  const gradId = React.useId();
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFB075" />
          <stop offset="100%" stopColor="#FF4D00" />
        </linearGradient>
      </defs>
      {/* Horizon line */}
      <path
        d="M2.5 19h19"
        stroke="#FF7A30"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      {/* Setting Sun Disk */}
      <path
        d="M6.5 19a5.5 5.5 0 0 1 11 0Z"
        fill={`url(#${gradId})`}
        stroke="#FF7A30"
        strokeWidth="1.2"
      />
      {/* Sinking Twilight Sunbeams */}
      <path
        d="M4 14l2 1m14-1l-2 1M5 9l2 1.8m12-1.8l-2 1.8"
        stroke="#FF9E66"
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      {/* Prominent DOWN Setting Arrow pointing into horizon */}
      <path
        d="M12 3v8.5m-3.2-3.2L12 11.5l3.2-3.2"
        stroke="#FFD1B3"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
});

interface TvSimulatorProps {
  config: MasjidConfig;
  masjidId?: string;
  ownerId?: string | null;
  onConfigChange?: (newConfig: MasjidConfig) => void;
  onSwitchMasjid?: (params: {
    masjidId: string;
    config?: MasjidConfig;
    ownerId?: string;
    isNewlyCreated?: boolean;
  }) => void;
  onOpenConfig?: () => void;
  onOpenMasjidSwitcher?: () => void;
  onOpenPresentationStudio?: () => void;
  isStandaloneTv?: boolean;
}

export const TvSimulator: React.FC<TvSimulatorProps> = ({
  config: propConfig,
  masjidId: propMasjidId,
  ownerId: propOwnerId,
  onConfigChange,
  onSwitchMasjid,
  onOpenConfig,
  onOpenMasjidSwitcher,
  onOpenPresentationStudio,
  isStandaloneTv = false,
}) => {
  const [internalMasjidId, setInternalMasjidId] = useState<string>(() => getActiveMasjidIdFromEnv());
  const activeMasjidId = useMemo(
    () => (propMasjidId ? normalizeMasjidId(propMasjidId) : internalMasjidId),
    [propMasjidId, internalMasjidId]
  );
  const activeMasjidIdRef = useRef<string>(activeMasjidId);
  activeMasjidIdRef.current = activeMasjidId;

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [activeOwnerId, setActiveOwnerId] = useState<string | null>(() =>
    propOwnerId ?? (activeMasjidId === DEFAULT_MASJID_ID ? 'masjid_pin_admin' : null)
  );
  useEffect(() => {
    if (propOwnerId !== undefined) {
      setActiveOwnerId(propOwnerId);
    } else if (activeMasjidId === DEFAULT_MASJID_ID) {
      setActiveOwnerId('masjid_pin_admin');
    } else {
      setActiveOwnerId(null);
    }
  }, [propOwnerId, activeMasjidId]);

  useEffect(() => {
    return subscribeToFirebaseAuth((user) => {
      setFirebaseUser(user);
    });
  }, []);

  const canSyncTvToCloud = useMemo(
    () =>
      shouldSyncTvEditToCloud({
        masjidId: activeMasjidId,
        ownerId: activeOwnerId,
        currentUserUid: firebaseUser?.uid ?? null,
        currentUserEmail: firebaseUser?.email ?? null,
      }),
    [activeMasjidId, activeOwnerId, firebaseUser?.uid, firebaseUser?.email]
  );
  const canSyncTvToCloudRef = useRef<boolean>(canSyncTvToCloud);
  canSyncTvToCloudRef.current = canSyncTvToCloud;

  // Live Config loaded from localStorage or props (scoped per Masjid workspace)
  const [config, setConfig] = useState<MasjidConfig>(() => {
    const base = loadConfigFromStorage(activeMasjidId);
    const localPref = loadLocalTvThemePreference(activeMasjidId);
    if (localPref) {
      return {
        ...base,
        tvTheme: localPref.tvTheme,
        tvThemeOptions: localPref.tvThemeOptions,
      };
    }
    return base;
  });
  const configRef = useRef<MasjidConfig>(config);
  configRef.current = config;

  // Keep synced if prop changes or when updated from Mobile Settings Website
  const lastRemoteSyncRef = useRef<number>(getLocalConfigUpdatedAt(activeMasjidId));
  const lastAppliedRemoteSigRef = useRef<string>('');
  const lastAppliedConfigSigRef = useRef<string>(JSON.stringify(config));
  const lastPropConfigSigRef = useRef<string>(JSON.stringify(propConfig));
  const lastRemoteTvThemeRef = useRef<TvThemeId | null>(null);
  const localThemeOverrideRef = useRef<LocalTvThemeOverride | null>(
    loadLocalTvThemePreference(activeMasjidId)
  );
  const onConfigChangeRef = useRef(onConfigChange);
  onConfigChangeRef.current = onConfigChange;
  const hasHydratedFromCloudRef = useRef<boolean>(false);
  const [cloudHydrationTick, setCloudHydrationTick] = useState<number>(0);

  const [mode, setMode] = useState<number>(isStandaloneTv ? 5 : 0);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [isVoiceAssistantOpen, setIsVoiceAssistantOpen] = useState<boolean>(false);
  const [showRemoteBar, setShowRemoteBar] = useState<boolean>(false);
  const [splashVisible, setSplashVisible] = useState<boolean>(isStandaloneTv);
  const [splashVideoMounted, setSplashVideoMounted] = useState<boolean>(isStandaloneTv);

  // Presentation Mode state (slides, playback interval, active index)
  const [presentationConfig, setPresentationConfig] = useState<PresentationConfig>(
    DEFAULT_PRESENTATION_CONFIG
  );
  const [presentationSlideIndex, setPresentationSlideIndex] = useState<number>(0);
  const isPresentationModeActive = config.bgMode === 'presentation';
  const allowBackgroundAnimations = !isPresentationModeActive;

  // Ambient Card state: prayer time change queue, persisted expired signatures (no daily repetition),
  // Active Namaz finish timestamp, preview mode & shrink-out lifecycle
  const [prayerChanges, setPrayerChanges] = useState<PrayerTimeChangeRecord[]>(() => {
    try {
      const raw = localStorage.getItem(`masjid_ambient_prayer_changes_${activeMasjidId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });
  const [expiredPrayerChangeSigs, setExpiredPrayerChangeSigs] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(`masjid_expired_prayer_changes_${activeMasjidId}`);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((s): s is string => typeof s === 'string') : [];
    } catch {
      return [];
    }
  });
  const expiredPrayerChangeSigsRef = useRef<string[]>(expiredPrayerChangeSigs);
  expiredPrayerChangeSigsRef.current = expiredPrayerChangeSigs;
  const [lastActiveNamazFinishedAtMs, setLastActiveNamazFinishedAtMs] = useState<number>(0);
  const [ambientReminderIdx, setAmbientReminderIdx] = useState<number>(0);
  const prevPrayersSnapshotRef = useRef<PrayerTime[]>(config.prayers);
  const prevSunsetSnapshotRef = useRef<string>(config.sunset);
  const skipNextAutoPrayerDiffRef = useRef<boolean>(false);
  const prevIsActiveNamazRef = useRef<boolean>(false);
  const prevIsSettingsOpenRef = useRef<boolean>(false);
  const settingsOpenedAtIstMsRef = useRef<number>(0);

  const isSettingsOpenRef = useRef<boolean>(isSettingsOpen);
  isSettingsOpenRef.current = isSettingsOpen;
  const isVoiceAssistantOpenRef = useRef<boolean>(isVoiceAssistantOpen);
  isVoiceAssistantOpenRef.current = isVoiceAssistantOpen;
  const splashVisibleRef = useRef<boolean>(splashVisible);
  splashVisibleRef.current = splashVisible;
  const ambientPreviewModeRef = useRef<AmbientCardNotificationKind>('none');
  const stopAmbientPreviewRef = useRef<() => void>(() => {});
  const isPresentationModeActiveRef = useRef<boolean>(isPresentationModeActive);
  isPresentationModeActiveRef.current = isPresentationModeActive;
  const handlePresentationPrevSlideRef = useRef<() => void>(() => {});
  const handlePresentationNextSlideRef = useRef<() => void>(() => {});
  const handlePresentationTogglePauseRef = useRef<() => void>(() => {});
  const handleExitPresentationModeRef = useRef<() => void>(() => {});
  const activeLiquidThemeRef = useRef<AppleLiquidGlassTheme | null>(null);
  const cycleLiquidThemeRef = useRef<(delta: number) => void>(() => {});

  useEffect(() => {
    const nextPropSig = JSON.stringify(propConfig);
    if (nextPropSig === lastPropConfigSigRef.current) return;
    lastPropConfigSigRef.current = nextPropSig;
    const activeOverride =
      localThemeOverrideRef.current || loadLocalTvThemePreference(activeMasjidIdRef.current);
    const effectivePropConfig: MasjidConfig = activeOverride
      ? {
          ...propConfig,
          tvTheme: activeOverride.tvTheme,
          tvThemeOptions: activeOverride.tvThemeOptions,
        }
      : propConfig;
    const effectiveSig = JSON.stringify(effectivePropConfig);
    if (effectiveSig === lastAppliedConfigSigRef.current) return;
    lastAppliedConfigSigRef.current = effectiveSig;
    setConfig(effectivePropConfig);
  }, [propConfig]);

  useEffect(() => {
    let active = true;
    // Reset per-workspace sync cursors when switching active Masjid (preserving fresh local edits)
    const initialLocalSyncTs = getLocalConfigUpdatedAt(activeMasjidId);
    lastRemoteSyncRef.current = initialLocalSyncTs;
    lastAppliedRemoteSigRef.current = '';
    lastRemoteTvThemeRef.current = null;
    localThemeOverrideRef.current = loadLocalTvThemePreference(activeMasjidId);
    hasHydratedFromCloudRef.current = false;
    const loadedInitial = loadConfigFromStorage(activeMasjidId);
    const initialScoped = localThemeOverrideRef.current
      ? {
          ...loadedInitial,
          tvTheme: localThemeOverrideRef.current.tvTheme,
          tvThemeOptions: localThemeOverrideRef.current.tvThemeOptions,
        }
      : loadedInitial;
    const initialSig = JSON.stringify(initialScoped);
    if (initialSig !== lastAppliedConfigSigRef.current) {
      lastAppliedConfigSigRef.current = initialSig;
      // Loading a workspace's stored schedule is hydration, not a fresh prayer time change
      skipNextAutoPrayerDiffRef.current = true;
      setConfig(initialScoped);
    }

    const handleStorage = () => {
      if (!active || isSettingsOpenRef.current) return;
      const latestOverride = loadLocalTvThemePreference(activeMasjidId);
      if (latestOverride) {
        localThemeOverrideRef.current = latestOverride;
      }
      const rawLoaded = loadConfigFromStorage(activeMasjidId);
      const loaded: MasjidConfig = localThemeOverrideRef.current
        ? {
            ...rawLoaded,
            tvTheme: localThemeOverrideRef.current.tvTheme,
            tvThemeOptions: localThemeOverrideRef.current.tvThemeOptions,
          }
        : rawLoaded;
      const loadedSig = JSON.stringify(loaded);
      if (loadedSig !== lastAppliedConfigSigRef.current) {
        lastAppliedConfigSigRef.current = loadedSig;
        setConfig(loaded);
        onConfigChangeRef.current?.(loaded);
      }
    };
    window.addEventListener('storage', handleStorage);

    const applyRemoteConfig = (remote: {
      config: MasjidConfig;
      updatedAt: number;
      hasExplicitTvTheme?: boolean;
    }) => {
      if (!active) return;
      const wasHydrated = hasHydratedFromCloudRef.current;
      hasHydratedFromCloudRef.current = true;
      if (remote.updatedAt > 0 && !isSettingsOpenRef.current) {
        if (lastRemoteSyncRef.current > 0 && remote.updatedAt < lastRemoteSyncRef.current) {
          if (!wasHydrated) {
            setCloudHydrationTick((n) => n + 1);
          }
          return;
        }
        const incomingRemoteTheme = normalizeTvThemeId(remote.config.tvTheme);
        const currentLocalOverride =
          localThemeOverrideRef.current || loadLocalTvThemePreference(activeMasjidId);
        if (currentLocalOverride && !localThemeOverrideRef.current) {
          localThemeOverrideRef.current = currentLocalOverride;
        }
        const reconciledTheme = reconcileRemoteTvTheme({
          remoteTheme: incomingRemoteTheme,
          remoteOptions: remote.config.tvThemeOptions,
          remoteUpdatedAt: remote.updatedAt,
          previousRemoteTheme: lastRemoteTvThemeRef.current,
          localOverride: currentLocalOverride,
          canSyncTvToCloud: canSyncTvToCloudRef.current,
          remoteHasExplicitTheme: remote.hasExplicitTvTheme,
        });
        if (remote.hasExplicitTvTheme !== false) {
          lastRemoteTvThemeRef.current = incomingRemoteTheme;
        }
        if (!reconciledTheme.keepLocalOverride && localThemeOverrideRef.current) {
          localThemeOverrideRef.current = null;
          clearLocalTvThemePreference(activeMasjidId);
        }
        if (reconciledTheme.keepLocalOverride) {
          remote = {
            ...remote,
            config: {
              ...remote.config,
              tvTheme: reconciledTheme.tvTheme,
              tvThemeOptions: reconciledTheme.tvThemeOptions,
            },
          };
        }
        const nextSig = JSON.stringify(remote.config);
        const isFresherTs = remote.updatedAt > lastRemoteSyncRef.current;
        const isDifferentBody = nextSig !== lastAppliedRemoteSigRef.current;
        if (isFresherTs || isDifferentBody) {
          lastRemoteSyncRef.current = Math.max(lastRemoteSyncRef.current, remote.updatedAt);
          lastAppliedRemoteSigRef.current = nextSig;
          lastAppliedConfigSigRef.current = nextSig;
          // Initial cloud hydration on a brand-new TV (no local cached config) or stale snapshot must NOT trigger Time Change Alerts.
          // However, if this TV already had a saved schedule and a fresher remote Mobile App update arrived within the last 12h, allow detection.
          const isFreshRemoteUpdateOverCachedLocal =
            initialLocalSyncTs > 0 &&
            remote.updatedAt > initialLocalSyncTs &&
            Date.now() - remote.updatedAt < 12 * 60 * 60 * 1000;
          if (!wasHydrated && !isFreshRemoteUpdateOverCachedLocal) {
            skipNextAutoPrayerDiffRef.current = true;
          }
          setConfig(remote.config);
          saveConfigToStorage(remote.config, false, {
            skipNativeScheduleSync: true,
            masjidId: activeMasjidId,
          });
          onConfigChangeRef.current?.(remote.config);
        }
      }
      if (!wasHydrated) {
        setCloudHydrationTick((n) => n + 1);
      }
    };

    const unsubscribeRealtime = subscribeToFirestoreMasjidConfig((remoteCfg, rawPayload, meta) => {
      if (meta?.ownerId) {
        setActiveOwnerId(meta.ownerId);
      }
      const ts = Number(rawPayload?.updatedAt) || Date.now();
      applyRemoteConfig({
        config: remoteCfg,
        updatedAt: ts,
        hasExplicitTvTheme: meta?.hasExplicitTvTheme,
      });
    }, activeMasjidId);

    let isPollingInFlight = false;
    const pollRemoteConfig = async () => {
      if (!active || isPollingInFlight || !isBrowserOnline()) return;
      isPollingInFlight = true;
      try {
        const remote = await fetchConfigFromServer(undefined, activeMasjidId);
        if (!active || !remote) return;
        applyRemoteConfig(remote);
      } catch {
        // Ignore transient network errors so 24/7 TV loop never crashes
      } finally {
        isPollingInFlight = false;
      }
    };
    const handleVisibilityOrFocus = () => {
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void pollRemoteConfig();
      }
    };
    const handleNetworkOnline = () => {
      void pollRemoteConfig();
    };
    void pollRemoteConfig();
    window.addEventListener('focus', handleVisibilityOrFocus);
    window.addEventListener('online', handleNetworkOnline);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);
    return () => {
      active = false;
      unsubscribeRealtime();
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      window.removeEventListener('online', handleNetworkOnline);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [activeMasjidId]);

  // 24/7 TV Screen Wake Lock, Native Android KeepAwake & Offline-Independent Heartbeat Guardian:
  // Enforces native Android PowerManager.WakeLock + FLAG_KEEP_SCREEN_ON via AndroidStorage.keepScreenAwake(),
  // holds W3C Screen Wake Lock (navigator.wakeLock.request('screen')), and emits lightweight anti-idle
  // pulses completely independently of internet connectivity, while auto-recovering sockets on 'online'.
  useEffect(() => {
    let active = true;
    let wakeLockSentinel: any = null;
    let isRequestingWakeLock = false;
    let isHeartbeatRunning = false;
    let recoveryFollowupTimer: ReturnType<typeof setTimeout> | null = null;

    const updateWakeDomTelemetry = (
      mode: string,
      socketStatus?: string,
      nowTs: number = Date.now()
    ) => {
      if (typeof document === 'undefined' || !document.documentElement) return;
      const ds = document.documentElement.dataset;
      const ka = tvAudio.getKeepAliveStatus();
      ds.tvScreenAwake = 'true';
      ds.tvHeartbeat = String(nowTs);
      ds.tvConnectionMode = mode;
      ds.tvWakeLock =
        wakeLockSentinel && !wakeLockSentinel.released
          ? 'held'
          : (window as any).AndroidStorage?.keepScreenAwake
          ? 'native'
          : 'active';
      ds.tvKeepAliveVideo = ka.videoPlaying ? 'playing' : 'recovering';
      ds.tvMediaSession = ka.mediaSessionPlaying ? 'playing' : 'inactive';
      if (socketStatus) {
        ds.tvSocketStatus = socketStatus;
      }
    };

    const bindWakeLockSentinel = (sentinel: any) => {
      wakeLockSentinel = sentinel;
      updateWakeDomTelemetry(isBrowserOnline() ? 'online' : 'offline');
      if (sentinel && typeof sentinel.addEventListener === 'function') {
        sentinel.addEventListener('release', () => {
          if (wakeLockSentinel === sentinel) {
            wakeLockSentinel = null;
          }
          if (active && (typeof document === 'undefined' || document.visibilityState === 'visible')) {
            void acquireScreenWakeLock();
          }
        });
      }
    };

    let lastWakeTriggerAt = 0;
    let lastNativeKeepAwakeAt = 0;

    const acquireScreenWakeLock = async (forceNative: boolean = false) => {
      if (!active || typeof navigator === 'undefined') return;
      // 1. Enforce native Android TV WakeLock & Window flags without hammering UI-thread Binder IPC every 5s
      // (native MainActivity.run() already maintains its own 10s Handler keep-awake loop)
      const nowMs = Date.now();
      if (forceNative || nowMs - lastNativeKeepAwakeAt >= 25_000) {
        lastNativeKeepAwakeAt = nowMs;
        try {
          (window as any).AndroidStorage?.keepScreenAwake?.();
        } catch {
          // Not running in Android WebView APK
        }
      }
      // 2. Maintain lightweight WebAudio + 320x240px Video + MediaSession keep-alive unconditionally
      tvAudio.keepAliveScreenAndAudio();
      updateWakeDomTelemetry(isBrowserOnline() ? 'online' : 'offline');
      // 3. Browser Screen Wake Lock API requires document.visibilityState !== 'hidden'
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      if (wakeLockSentinel && !wakeLockSentinel.released) return;
      if (isRequestingWakeLock) return;
      const wlApi = (navigator as any).wakeLock;
      if (!wlApi || typeof wlApi.request !== 'function') return;
      isRequestingWakeLock = true;
      let wakeReqTimeout: ReturnType<typeof setTimeout> | null = null;
      try {
        const reqPromise = Promise.resolve(wlApi.request('screen'));
        const sentinel = await Promise.race([
          reqPromise,
          new Promise<null>((resolve) => {
            wakeReqTimeout = setTimeout(() => resolve(null), 4000);
          }),
        ]);
        if (wakeReqTimeout) {
          clearTimeout(wakeReqTimeout);
          wakeReqTimeout = null;
        }
        if (!sentinel) {
          // If the underlying request resolves late after timeout, release it if unmounted or already holding a newer lock
          reqPromise
            .then((lateSentinel: any) => {
              if (!lateSentinel) return;
              if (!active || (wakeLockSentinel && !wakeLockSentinel.released)) {
                lateSentinel?.release?.().catch(() => {});
              } else {
                bindWakeLockSentinel(lateSentinel);
              }
            })
            .catch(() => {});
          return;
        }
        if (!active) {
          sentinel?.release?.().catch(() => {});
          return;
        }
        bindWakeLockSentinel(sentinel);
      } catch {
        // Fallback already enforced via AndroidStorage.keepScreenAwake + tvAudio + CSS animation
      } finally {
        if (wakeReqTimeout) clearTimeout(wakeReqTimeout);
        isRequestingWakeLock = false;
      }
    };

    const emitAntiIdlePulse = (detail: Record<string, any>) => {
      if (typeof window === 'undefined') return;
      try {
        window.dispatchEvent(new CustomEvent('masjid-tv-heartbeat', { detail }));
      } catch {
        // Ignore CustomEvent error in legacy WebViews
      }
    };

    const runHeartbeatValidation = async () => {
      if (!active) return;
      const nowTs = Date.now();
      const online = isBrowserOnline();

      // Guarantee wake-lock enforcement & anti-idle telemetry FIRST, 100% independent of network state
      await acquireScreenWakeLock();
      updateWakeDomTelemetry(online ? 'online' : 'offline', online ? undefined : 'offline', nowTs);

      if (isHeartbeatRunning) return;
      isHeartbeatRunning = true;
      let hbTimeoutId: ReturnType<typeof setTimeout> | null = null;
      let fetchTimeoutId: ReturnType<typeof setTimeout> | null = null;
      try {
        const currentMasjidId = activeMasjidIdRef.current;
        const hbResult = await Promise.race([
          validateActiveMasjidSubscription(nowTs, currentMasjidId),
          new Promise<never>((_, reject) => {
            hbTimeoutId = setTimeout(() => reject(new Error('heartbeat_timeout')), 10_000);
          }),
        ]);
        if (hbTimeoutId) {
          clearTimeout(hbTimeoutId);
          hbTimeoutId = null;
        }
        if (!active) return;
        const postTs = Date.now();
        if (hbResult.evaluation.shouldTriggerAntiIdlePulse) {
          updateWakeDomTelemetry(
            hbResult.online ? 'online' : 'offline',
            hbResult.healthy ? 'healthy' : hbResult.evaluation.reason,
            postTs
          );
          emitAntiIdlePulse({
            ts: postTs,
            healthy: hbResult.healthy,
            online: hbResult.online,
            reason: hbResult.evaluation.reason,
            reconnectedSse: hbResult.reconnectedSse,
            resubscribedSnapshot: hbResult.resubscribedSnapshot,
          });
        }
        // If server heartbeat reported a newer config timestamp than our last sync, pull immediately
        if (hbResult.online && hbResult.updatedAt > lastRemoteSyncRef.current) {
          const remote = await Promise.race([
            fetchConfigFromServer(undefined, currentMasjidId),
            new Promise<null>((resolve) => {
              fetchTimeoutId = setTimeout(() => resolve(null), 8_000);
            }),
          ]);
          if (fetchTimeoutId) {
            clearTimeout(fetchTimeoutId);
            fetchTimeoutId = null;
          }
          if (
            active &&
            remote &&
            remote.updatedAt > 0 &&
            !isSettingsOpenRef.current &&
            remote.updatedAt >= lastRemoteSyncRef.current &&
            currentMasjidId === activeMasjidIdRef.current
          ) {
            const incomingRemoteTheme = normalizeTvThemeId(remote.config.tvTheme);
            const currentLocalOverride =
              localThemeOverrideRef.current || loadLocalTvThemePreference(currentMasjidId);
            if (currentLocalOverride && !localThemeOverrideRef.current) {
              localThemeOverrideRef.current = currentLocalOverride;
            }
            const reconciledTheme = reconcileRemoteTvTheme({
              remoteTheme: incomingRemoteTheme,
              remoteOptions: remote.config.tvThemeOptions,
              remoteUpdatedAt: remote.updatedAt,
              previousRemoteTheme: lastRemoteTvThemeRef.current,
              localOverride: currentLocalOverride,
              canSyncTvToCloud: canSyncTvToCloudRef.current,
              remoteHasExplicitTheme: remote.hasExplicitTvTheme,
            });
            if (remote.hasExplicitTvTheme !== false) {
              lastRemoteTvThemeRef.current = incomingRemoteTheme;
            }
            if (!reconciledTheme.keepLocalOverride && localThemeOverrideRef.current) {
              localThemeOverrideRef.current = null;
              clearLocalTvThemePreference(currentMasjidId);
            }
            const reconciledRemoteConfig: MasjidConfig = reconciledTheme.keepLocalOverride
              ? {
                  ...remote.config,
                  tvTheme: reconciledTheme.tvTheme,
                  tvThemeOptions: reconciledTheme.tvThemeOptions,
                }
              : remote.config;
            const nextSig = JSON.stringify(reconciledRemoteConfig);
            if (remote.updatedAt > lastRemoteSyncRef.current || nextSig !== lastAppliedRemoteSigRef.current) {
              lastRemoteSyncRef.current = Math.max(lastRemoteSyncRef.current, remote.updatedAt);
              lastAppliedRemoteSigRef.current = nextSig;
              lastAppliedConfigSigRef.current = nextSig;
              setConfig(reconciledRemoteConfig);
              saveConfigToStorage(reconciledRemoteConfig, false, {
                skipNativeScheduleSync: true,
                masjidId: currentMasjidId,
              });
              onConfigChangeRef.current?.(reconciledRemoteConfig);
            }
          }
        }
      } catch {
        // Never allow heartbeat validation errors to interrupt 24/7 TV display or wake lock
        updateWakeDomTelemetry(isBrowserOnline() ? 'online' : 'offline', 'local_resilient', Date.now());
      } finally {
        if (hbTimeoutId) clearTimeout(hbTimeoutId);
        if (fetchTimeoutId) clearTimeout(fetchTimeoutId);
        isHeartbeatRunning = false;
      }
    };

    const handleWakeTrigger = () => {
      if (!active) return;
      const now = Date.now();
      if (wakeLockSentinel && !wakeLockSentinel.released && now - lastWakeTriggerAt < 3000) {
        return;
      }
      lastWakeTriggerAt = now;
      void acquireScreenWakeLock();
    };

    const handleOfflineEvent = () => {
      if (!active) return;
      if (recoveryFollowupTimer) {
        clearTimeout(recoveryFollowupTimer);
        recoveryFollowupTimer = null;
      }
      void acquireScreenWakeLock();
      const nowTs = Date.now();
      updateWakeDomTelemetry('offline', 'offline', nowTs);
      emitAntiIdlePulse({ ts: nowTs, healthy: false, online: false, reason: 'offline' });
    };

    const handleOnlineEvent = () => {
      if (!active) return;
      recoverMasjidConnectionNow();
      void runHeartbeatValidation();
      if (recoveryFollowupTimer) clearTimeout(recoveryFollowupTimer);
      recoveryFollowupTimer = setTimeout(() => {
        if (active && isBrowserOnline()) {
          void runHeartbeatValidation();
        }
      }, 1200);
    };

    const handleVisibilityOrFocusHeartbeat = () => {
      if (!active) return;
      void acquireScreenWakeLock(true);
      if (typeof document === 'undefined' || document.visibilityState === 'visible') {
        void runHeartbeatValidation();
      }
    };

    const handleBlurOrFullscreenWake = () => {
      if (!active) return;
      void acquireScreenWakeLock(true);
    };

    void runHeartbeatValidation();
    // Dedicated 5-second screen-awake watchdog decoupled from the 15s network heartbeat:
    // continuously reinforces native Android keepScreenAwake(), HTML5 video/audio keep-alive, and W3C WakeLock.
    const wakeWatchdogTimer = setInterval(() => {
      void acquireScreenWakeLock();
    }, 5_000);
    const wakeGuardianTimer = setInterval(() => {
      void runHeartbeatValidation();
    }, TV_HEARTBEAT_INTERVAL_MS);
    window.addEventListener('focus', handleVisibilityOrFocusHeartbeat);
    window.addEventListener('blur', handleBlurOrFullscreenWake);
    window.addEventListener('pageshow', handleVisibilityOrFocusHeartbeat);
    window.addEventListener('online', handleOnlineEvent);
    window.addEventListener('offline', handleOfflineEvent);
    window.addEventListener('resume', handleVisibilityOrFocusHeartbeat as EventListener);
    window.addEventListener('keydown', handleWakeTrigger, { passive: true });
    window.addEventListener('pointerdown', handleWakeTrigger, { passive: true });
    window.addEventListener('touchstart', handleWakeTrigger, { passive: true });
    window.addEventListener('click', handleWakeTrigger, { passive: true });
    document.addEventListener('visibilitychange', handleVisibilityOrFocusHeartbeat);
    document.addEventListener('fullscreenchange', handleBlurOrFullscreenWake);
    document.addEventListener('webkitfullscreenchange', handleBlurOrFullscreenWake as EventListener);
    document.addEventListener('resume', handleVisibilityOrFocusHeartbeat as EventListener);

    return () => {
      active = false;
      clearInterval(wakeWatchdogTimer);
      clearInterval(wakeGuardianTimer);
      if (recoveryFollowupTimer) clearTimeout(recoveryFollowupTimer);
      window.removeEventListener('focus', handleVisibilityOrFocusHeartbeat);
      window.removeEventListener('blur', handleBlurOrFullscreenWake);
      window.removeEventListener('pageshow', handleVisibilityOrFocusHeartbeat);
      window.removeEventListener('online', handleOnlineEvent);
      window.removeEventListener('offline', handleOfflineEvent);
      window.removeEventListener('resume', handleVisibilityOrFocusHeartbeat as EventListener);
      window.removeEventListener('keydown', handleWakeTrigger);
      window.removeEventListener('pointerdown', handleWakeTrigger);
      window.removeEventListener('touchstart', handleWakeTrigger);
      window.removeEventListener('click', handleWakeTrigger);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocusHeartbeat);
      document.removeEventListener('fullscreenchange', handleBlurOrFullscreenWake);
      document.removeEventListener('webkitfullscreenchange', handleBlurOrFullscreenWake as EventListener);
      document.removeEventListener('resume', handleVisibilityOrFocusHeartbeat as EventListener);
      if (wakeLockSentinel && typeof wakeLockSentinel.release === 'function') {
        wakeLockSentinel.release().catch(() => {});
        wakeLockSentinel = null;
      }
    };
  }, []);

  // Simulator operational mode:
  // 0: Live normal dashboard (runs authentic 20m Athan notice -> 3m countdown -> active namaz sequence)
  // 1: 1:30 Countdown (90 seconds demo)
  // 2: Jamaat in progress preview
  // 3: Rapid 30s demo countdown (looping with tick & bell)
  // 4: Splash screen preview
  // 5: Auto live sequence (default in Android TV APK)

  const [countdown90Secs, setCountdown90Secs] = useState<number>(90);
  const [splashFramingPhase, setSplashFramingPhase] = useState<SplashFramingPhase>('intro');
  const [splashVideoReady, setSplashVideoReady] = useState<boolean>(false);
  const splashVideoRef = useRef<HTMLVideoElement | null>(null);
  const splashFallbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const splashPauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const splashPullbackTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [showSafeZone, setShowSafeZone] = useState<boolean>(false);
  const [showDimensions, setShowDimensions] = useState<boolean>(false);
  const [enableDust, setEnableDust] = useState<boolean>(true);
  const [frontDustLevel, setFrontDustLevel] = useState<number>(5);
  const [weatherDemoCondition, setWeatherDemoCondition] = useState<WeatherCondition | null>(null);
  const [horizonDemoPhase, setHorizonDemoPhase] = useState<MasjidHorizonPhaseOverride | null>(null);
  const [isTimeThemeDemoActive, setIsTimeThemeDemoActive] = useState<boolean>(false);
  const [theme5DemoPhase, setTheme5DemoPhase] = useState<Theme5DayPhaseOverride | null>(null);
  const [isTheme5DemoActive, setIsTheme5DemoActive] = useState<boolean>(false);
  const [coldFusionPreviewPhase, setColdFusionPreviewPhase] = useState<ColdFusionPhaseOverride>('auto');
  const [mistyLayoutVariant, setMistyLayoutVariant] = useState<MistyCanopyLayoutVariant>(() =>
    loadMistyCanopyLayoutVariant()
  );
  const [mistyLayoutFilter, setMistyLayoutFilter] = useState<'all' | 'canopy' | 'material' | 'apple'>('all');
  const [themeDemoState, setThemeDemoState] = useState<ThemeDemoState | null>(null);
  const themeDemoStateRef = useRef<ThemeDemoState | null>(null);
  themeDemoStateRef.current = themeDemoState;
  const stopThemeDemoRef = useRef<() => void>(() => {});
  const stepThemeDemoRef = useRef<(dir: 1 | -1) => void>(() => {});
  const stepThemeDemoThemeRef = useRef<(dir: 1 | -1) => void>(() => {});
  const toggleThemeDemoPauseRef = useRef<() => void>(() => {});
  const [weatherDemoTempC, setWeatherDemoTempC] = useState<number | null>(null);
  const [isMuted, setIsMuted] = useState<boolean>(false);
  const [timeMultiplier, setTimeMultiplier] = useState<number>(1);
  const [manualTimeOffsetSec, setManualTimeOffsetSec] = useState<number>(0);
  const [cardOpacity, setCardOpacity] = useState<number>(() =>
    normalizeTvThemeOptions(config.tvThemeOptions).cardOpacity
  );
  const themeOptions = useMemo(
    () => normalizeTvThemeOptions(config.tvThemeOptions),
    [config.tvThemeOptions]
  );
  useEffect(() => {
    setCardOpacity(themeOptions.cardOpacity);
  }, [themeOptions.cardOpacity]);

  // Real API states
  const [weatherData, setWeatherData] = useState<WeatherData | null>(null);
  const [alAdhanData, setAlAdhanData] = useState<any>(() =>
    getSyncAlAdhanData(config.loc.lat, config.loc.lng, config.api.method, config.api.school, new Date())
  );
  const [rawSunrise, setRawSunrise] = useState<string>(() => getRawSunTimes().rawSunrise);
  const [rawSunset, setRawSunset] = useState<string>(() => getRawSunTimes().rawSunset);

  // Left card auto-cycling slide index
  const [leftSlideIndex, setLeftSlideIndex] = useState<number>(0);

  // Container dimensions for 960x540 DP scaling
  const frameRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState<number>(1);

  useEffect(() => {
    const updateScale = () => {
      if (isStandaloneTv) {
        const s = Math.min(window.innerWidth / 960, window.innerHeight / 540);
        setScale(s);
      } else if (frameRef.current) {
        const rect = frameRef.current.getBoundingClientRect();
        const s = rect.width / 960;
        setScale(s);
      }
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, [isStandaloneTv]);

  // Manage silent splash video playback, smooth pull-back framing, decoder priority, stall recovery, and safety dismiss
  useEffect(() => {
    if (splashFallbackTimerRef.current) {
      clearTimeout(splashFallbackTimerRef.current);
      splashFallbackTimerRef.current = null;
    }
    if (splashPauseTimerRef.current) {
      clearTimeout(splashPauseTimerRef.current);
      splashPauseTimerRef.current = null;
    }
    if (splashPullbackTimerRef.current) {
      clearTimeout(splashPullbackTimerRef.current);
      splashPullbackTimerRef.current = null;
    }

    let stallWatchdogTimer: ReturnType<typeof setInterval> | null = null;
    const video = splashVideoRef.current;

    if (splashVisible) {
      if (!splashVideoMounted) {
        setSplashVideoMounted(true);
        return;
      }
      // Give the splash MP4 100% exclusive hardware video decoder bandwidth on Android TV
      tvAudio.setSplashPlaybackActive(true);
      setSplashFramingPhase('intro');
      setSplashVideoReady(false);

      if (video) {
        video.muted = true;
        video.defaultMuted = true;
        video.volume = 0;
        try {
          video.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata is ready
        }
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {
            setSplashVisible(false);
          });
        }

        // Playback stall watchdog: nudges stalled hardware decoders once, and gracefully dismisses if still frozen
        let lastObservedTime = -1;
        let stalledChecks = 0;
        let nudgedOnce = false;
        stallWatchdogTimer = setInterval(() => {
          if (!video || video.ended) {
            if (video?.ended) {
              setSplashVisible(false);
            }
            return;
          }
          const curTime = Number.isFinite(video.currentTime) ? video.currentTime : 0;
          if (curTime > 0 && lastObservedTime >= 0 && Math.abs(curTime - lastObservedTime) < 0.03) {
            stalledChecks += 1;
            if (stalledChecks === 2 && !nudgedOnce) {
              nudgedOnce = true;
              try {
                const retry = video.play();
                if (retry && typeof retry.catch === 'function') {
                  retry.catch(() => {});
                }
              } catch {
                // Ignore recovery play error
              }
            } else if (stalledChecks >= 4) {
              setSplashVisible(false);
            }
          } else {
            stalledChecks = 0;
            lastObservedTime = curTime;
          }
        }, 700);
      }

      splashPullbackTimerRef.current = setTimeout(() => {
        setSplashFramingPhase('settled');
      }, Math.round(DEFAULT_SPLASH_FRAMING_CONFIG.pullbackStartSec * 1000));
      splashFallbackTimerRef.current = setTimeout(() => {
        setSplashVisible(false);
      }, DEFAULT_SPLASH_FRAMING_CONFIG.fallbackDismissMs);
    } else {
      // Release splash decoder lock and activate 24/7 keep-awake media & audio immediately
      tvAudio.setSplashPlaybackActive(false);
      if (isStandaloneTv) {
        tvAudio.unlock();
      }
      if (video || splashVideoMounted) {
        // Wait for the smooth fade-out to complete, then release hardware MediaCodec & unmount <video>
        // (prevents 30-80MB Android TV hardware video decoder / GraphicBuffer memory retention 24/7)
        splashPauseTimerRef.current = setTimeout(() => {
          if (video) {
            try {
              video.pause();
              video.removeAttribute('src');
              video.load();
            } catch {
              // Ignore decoder teardown errors
            }
          }
          setSplashFramingPhase('intro');
          setSplashVideoReady(false);
          setSplashVideoMounted(false);
        }, 900);
      }
    }

    return () => {
      if (stallWatchdogTimer) {
        clearInterval(stallWatchdogTimer);
        stallWatchdogTimer = null;
      }
      if (splashFallbackTimerRef.current) {
        clearTimeout(splashFallbackTimerRef.current);
        splashFallbackTimerRef.current = null;
      }
      if (splashPauseTimerRef.current) {
        clearTimeout(splashPauseTimerRef.current);
        splashPauseTimerRef.current = null;
      }
      if (splashPullbackTimerRef.current) {
        clearTimeout(splashPullbackTimerRef.current);
        splashPullbackTimerRef.current = null;
      }
    };
  }, [splashVisible, splashVideoMounted, isStandaloneTv]);

  useEffect(() => {
    return () => {
      tvAudio.setSplashPlaybackActive(false);
    };
  }, []);

  // Unified Android TV Remote & Keyboard handler
  useEffect(() => {
    (window as any).openTvSettings = () => {
      setSplashVisible(false);
      setIsVoiceAssistantOpen(false);
      setIsSettingsOpen(true);
    };
    (window as any).closeTvSettings = () => {
      setIsSettingsOpen(false);
    };
    (window as any).openTvVoiceAssistant = () => {
      setSplashVisible(false);
      stopAmbientPreviewRef.current();
      setIsSettingsOpen(false);
      setIsVoiceAssistantOpen(true);
    };
    (window as any).closeTvVoiceAssistant = () => {
      setIsVoiceAssistantOpen(false);
    };

    const handleRemoteAction = (action: string): boolean => {
      tvAudio.unlock();

      // Microphone / Voice Assist button on Android TV Remote activates Smart AI Voice Assistant
      if (action === 'VOICE' || action === 'SEARCH' || action === 'ASSIST') {
        if (splashVisibleRef.current) {
          setSplashVisible(false);
        }
        stopAmbientPreviewRef.current();
        if (isSettingsOpenRef.current) {
          setIsSettingsOpen(false);
        }
        if (isVoiceAssistantOpenRef.current) {
          if (typeof (window as any).__handleVoiceAssistantRemoteKey === 'function') {
            return Boolean((window as any).__handleVoiceAssistantRemoteKey('VOICE'));
          }
          return true;
        }
        setIsVoiceAssistantOpen(true);
        return true;
      }

      // If Voice Assistant overlay is open, delegate remote keys directly to it
      if (isVoiceAssistantOpenRef.current) {
        if (typeof (window as any).__handleVoiceAssistantRemoteKey === 'function') {
          return Boolean((window as any).__handleVoiceAssistantRemoteKey(action));
        }
        if (action === 'BACK') {
          setIsVoiceAssistantOpen(false);
          return true;
        }
        return false;
      }

      // If splash is visible, any remote button dismisses splash immediately
      if (splashVisibleRef.current) {
        setSplashVisible(false);
        if (action === 'OK' || action === 'MENU') {
          setIsSettingsOpen(true);
        }
        return true;
      }

      // If Settings page is open, delegate remote key to SettingsPage's handler
      if (isSettingsOpenRef.current) {
        if (typeof (window as any).__handleSettingsRemoteKey === 'function') {
          return Boolean((window as any).__handleSettingsRemoteKey(action));
        }
        if (action === 'BACK') {
          setIsSettingsOpen(false);
          return true;
        }
        return false;
      }

      // If Theme Demo Mode is active, route remote controls to step screens/themes cleanly
      if (themeDemoStateRef.current?.active) {
        if (action === 'BACK') {
          stopThemeDemoRef.current();
          return true;
        }
        if (action === 'LEFT') {
          stepThemeDemoRef.current(-1);
          return true;
        }
        if (action === 'RIGHT') {
          stepThemeDemoRef.current(1);
          return true;
        }
        if (action === 'UP') {
          stepThemeDemoThemeRef.current(-1);
          return true;
        }
        if (action === 'DOWN') {
          stepThemeDemoThemeRef.current(1);
          return true;
        }
        if (action === 'OK') {
          toggleThemeDemoPauseRef.current();
          return true;
        }
        if (action === 'MENU') {
          setIsSettingsOpen(true);
          return true;
        }
        return false;
      }

      // If Ambient Card manual preview is open, BACK closes it smoothly back to the Main Screen
      if (ambientPreviewModeRef.current !== 'none' && action === 'BACK') {
        stopAmbientPreviewRef.current();
        return true;
      }

      // When on Main Dashboard / Countdown / Active Namaz screen:
      // Pressing OK/Enter or MENU opens ONLY the Settings page
      if (action === 'OK' || action === 'MENU') {
        stopAmbientPreviewRef.current();
        setIsSettingsOpen(true);
        return true;
      }
      if (action === 'LEFT') {
        if (isPresentationModeActiveRef.current) {
          handlePresentationPrevSlideRef.current();
          return true;
        }
        if (activeLiquidThemeRef.current) {
          cycleLiquidThemeRef.current(-1);
          return true;
        }
        const len = Math.max(1, leftSlidesLenRef.current);
        setLeftSlideIndex(prev => ((prev % len) - 1 + len) % len);
        return true;
      }
      if (action === 'RIGHT') {
        if (isPresentationModeActiveRef.current) {
          handlePresentationNextSlideRef.current();
          return true;
        }
        if (activeLiquidThemeRef.current) {
          cycleLiquidThemeRef.current(1);
          return true;
        }
        const len = Math.max(1, leftSlidesLenRef.current);
        setLeftSlideIndex(prev => ((prev % len) + 1) % len);
        return true;
      }
      if (action === 'UP' && isPresentationModeActiveRef.current) {
        handlePresentationTogglePauseRef.current();
        return true;
      }
      if (action === 'DOWN' && isPresentationModeActiveRef.current) {
        handleExitPresentationModeRef.current();
        return true;
      }
      return false;
    };

    (window as any).__handleAndroidTvKey = handleRemoteAction;

    const handleKey = (e: KeyboardEvent) => {
      tvAudio.unlock();
      const keyCode = e.keyCode || e.which;

      // Hardware TV Remote Microphone / Voice Assist keys (KEYCODE_SEARCH=84, KEYCODE_ASSIST=219, KEYCODE_VOICE_ASSIST=231)
      const isHardwareMicKey =
        e.key === 'BrowserSearch' ||
        e.key === 'Microphone' ||
        keyCode === 84 ||
        keyCode === 219 ||
        keyCode === 231;

      if (isHardwareMicKey) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('VOICE');
        return;
      }

      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        if (e.key === 'Escape') {
          (e.target as HTMLElement).blur();
          e.preventDefault();
        }
        return;
      }

      // Keyboard shortcut 'V' launches or re-triggers the Smart AI Voice Assistant
      if (e.key === 'v' || e.key === 'V') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('VOICE');
        return;
      }

      // If Voice Assistant overlay or SettingsPage is open, let them handle standard keyboard events
      if (isVoiceAssistantOpenRef.current || isSettingsOpenRef.current) {
        return;
      }

      if (
        e.key === 's' ||
        e.key === 'S' ||
        e.key === 'm' ||
        e.key === 'M' ||
        e.key === 'F2' ||
        e.key === 'ContextMenu' ||
        e.key === 'Enter' ||
        e.key === 'NumpadEnter' ||
        e.key === 'Accept' ||
        e.key === 'Select' ||
        e.key === 'Center' ||
        keyCode === 23 || // KEYCODE_DPAD_CENTER
        keyCode === 66 || // KEYCODE_ENTER
        keyCode === 82 || // KEYCODE_MENU
        keyCode === 176   // KEYCODE_SETTINGS
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) {
          document.activeElement.blur();
        }
        handleRemoteAction('OK');
      } else if (e.key === 'ArrowLeft' || keyCode === 21) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('LEFT');
      } else if (e.key === 'ArrowRight' || keyCode === 22) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('RIGHT');
      } else if (themeDemoStateRef.current?.active && (e.key === 'Escape' || e.key === 'Backspace' || keyCode === 4)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('BACK');
      } else if (themeDemoStateRef.current?.active && (e.key === ' ' || e.code === 'Space')) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('OK');
      } else if ((themeDemoStateRef.current?.active || isPresentationModeActiveRef.current) && (e.key === 'ArrowUp' || e.key === 'p' || e.key === 'P' || keyCode === 19)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('UP');
      } else if ((themeDemoStateRef.current?.active || isPresentationModeActiveRef.current) && (e.key === 'ArrowDown' || e.key === 't' || e.key === 'T' || keyCode === 20)) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteAction('DOWN');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLSelectElement) {
        return;
      }
      if (isVoiceAssistantOpenRef.current || isSettingsOpenRef.current) return;
      const keyCode = e.keyCode || e.which;
      if (
        e.key === 'Enter' ||
        e.key === 'NumpadEnter' ||
        e.key === 'Accept' ||
        e.key === 'Select' ||
        e.key === 'Center' ||
        keyCode === 23 ||
        keyCode === 66
      ) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
      }
    };

    window.addEventListener('keydown', handleKey, true);
    window.addEventListener('keyup', handleKeyUp, true);
    return () => {
      window.removeEventListener('keydown', handleKey, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      delete (window as any).openTvSettings;
      delete (window as any).closeTvSettings;
      delete (window as any).openTvVoiceAssistant;
      delete (window as any).closeTvVoiceAssistant;
      delete (window as any).__handleAndroidTvKey;
    };
  }, []);

  // Live clock: in 1x mode, always sync with real system Date() so backgrounded tabs/WebViews never freeze or lag behind
  const [simulatedDate, setSimulatedDate] = useState<Date>(() => new Date());

  useEffect(() => {
    if (timeMultiplier === 1) {
      const syncRealClock = () => {
        const now = new Date();
        const nowSec = Math.floor(now.getTime() / 1000);
        setSimulatedDate((prev) => (Math.floor(prev.getTime() / 1000) === nowSec ? prev : now));
      };
      syncRealClock();
      const timer = setInterval(syncRealClock, 500);
      window.addEventListener('focus', syncRealClock);
      document.addEventListener('visibilitychange', syncRealClock);
      return () => {
        clearInterval(timer);
        window.removeEventListener('focus', syncRealClock);
        document.removeEventListener('visibilitychange', syncRealClock);
      };
    }
    const timer = setInterval(() => {
      setSimulatedDate((prev) => new Date(prev.getTime() + 1000));
    }, Math.max(33, Math.round(1000 / timeMultiplier)));
    return () => clearInterval(timer);
  }, [timeMultiplier]);

  // Synchronously apply sunrise/sunset offsets whenever offsets or raw sun times change
  useEffect(() => {
    const nextSunrise = computeAdjustedSunrise(config.loc.sunriseOffsetMin, rawSunrise);
    const nextSunset = computeAdjustedSunset(config.loc.sunsetOffsetMin, rawSunset);
    setConfig((prev) => {
      const ssMin = toMin(nextSunset);
      const maghribOffset = prev.prayers[3]?.offset ?? 2;
      const athanMin = ssMin + maghribOffset;
      const nextAdhan = minToHHMM(athanMin);
      const jo = prev.prayers[3]?.jo ?? 5;
      const nextJamaat = minToHHMM(athanMin + jo);

      const maghribChanged =
        Boolean(prev.prayers[3]?.auto) &&
        (prev.prayers[3].adhan !== nextAdhan || prev.prayers[3].jamaat !== nextJamaat);

      if (prev.sunrise === nextSunrise && prev.sunset === nextSunset && !maghribChanged) {
        return prev;
      }

      const nextPrayers = prev.prayers.map((p, idx) =>
        idx === 3 && p.auto ? { ...p, adhan: nextAdhan, jamaat: nextJamaat } : p
      );
      return { ...prev, sunrise: nextSunrise, sunset: nextSunset, prayers: nextPrayers };
    });
  }, [rawSunrise, rawSunset, config.loc.sunriseOffsetMin, config.loc.sunsetOffsetMin]);

  const currentDateKey = useMemo(() => getIstDateKey(simulatedDate), [simulatedDate]);

  // Fetch real Sunrise & Sunset API (with automatic midnight date rollover & 30-min refresh)
  useEffect(() => {
    let active = true;
    async function loadSunTimes() {
      const data = await fetchSunriseSunset(
        config.loc.lat,
        config.loc.lng,
        config.loc.sunriseOffsetMin,
        config.loc.sunsetOffsetMin,
        simulatedDate
      );
      if (data && active) {
        setRawSunrise(data.rawSunrise);
        setRawSunset(data.rawSunset);
        setConfig(prev => {
          const curSunrise = computeAdjustedSunrise(prev.loc.sunriseOffsetMin, data.rawSunrise);
          const curSunset = computeAdjustedSunset(prev.loc.sunsetOffsetMin, data.rawSunset);
          const ssMin = toMin(curSunset);
          const maghribOffset = prev.prayers[3]?.offset ?? 2;
          const athanMin = ssMin + maghribOffset;
          const nextAdhan = minToHHMM(athanMin);
          const jo = prev.prayers[3]?.jo ?? 5;
          const nextJamaat = minToHHMM(athanMin + jo);

          const maghribChanged =
            Boolean(prev.prayers[3]?.auto) &&
            (prev.prayers[3].adhan !== nextAdhan || prev.prayers[3].jamaat !== nextJamaat);

          if (prev.sunrise === curSunrise && prev.sunset === curSunset && !maghribChanged) {
            return prev;
          }

          const nextPrayers = prev.prayers.map((p, idx) =>
            idx === 3 && p.auto ? { ...p, adhan: nextAdhan, jamaat: nextJamaat } : p
          );
          const nextCfg = { ...prev, sunrise: curSunrise, sunset: curSunset, prayers: nextPrayers };
          if (hasHydratedFromCloudRef.current) {
            saveConfigToStorage(nextCfg, false, {
              skipNativeScheduleSync: true,
              masjidId: activeMasjidIdRef.current,
            });
          }
          return nextCfg;
        });
      }
    }
    loadSunTimes();
    const interval = setInterval(loadSunTimes, 30 * 60 * 1000); // 30-min check + instant midnight rollover via currentDateKey
    const handleOnline = () => { void loadSunTimes(); };
    window.addEventListener('online', handleOnline);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
    };
  }, [config.loc.lat, config.loc.lng, config.loc.sunriseOffsetMin, config.loc.sunsetOffsetMin, currentDateKey, cloudHydrationTick]);

  // Continuously monitor real Open-Meteo Weather & Temperature (5-min polling + instant reconnect/wake refresh + fast boot retry)
  useEffect(() => {
    let active = true;
    let bootRetryTimer: ReturnType<typeof setTimeout> | null = null;
    let bootRetryAttempt = 0;

    async function loadWeather() {
      const wx = await fetchOpenMeteoWeather(config.loc.lat, config.loc.lng);
      if (wx && active) {
        bootRetryAttempt = 0;
        if (bootRetryTimer) {
          clearTimeout(bootRetryTimer);
          bootRetryTimer = null;
        }
        setWeatherData((prev) => {
          if (
            prev &&
            prev.temp === wx.temp &&
            prev.weatherCode === wx.weatherCode &&
            prev.humidity === wx.humidity &&
            prev.apparentTemp === wx.apparentTemp &&
            prev.windSpeed === wx.windSpeed &&
            prev.icon === wx.icon
          ) {
            return prev; // Avoid redundant state updates so running weather animations stay uninterrupted
          }
          return wx;
        });
      } else if (active && bootRetryAttempt < 3) {
        // Bounded fast retry when Android TV Wi-Fi is still connecting on boot
        bootRetryAttempt += 1;
        const delayMs = bootRetryAttempt * 12_000;
        if (bootRetryTimer) clearTimeout(bootRetryTimer);
        bootRetryTimer = setTimeout(() => {
          bootRetryTimer = null;
          if (active) void loadWeather();
        }, delayMs);
      }
    }
    loadWeather();
    const interval = setInterval(loadWeather, WEATHER_POLL_INTERVAL_MS);
    const handleOnline = () => {
      bootRetryAttempt = 0;
      void loadWeather();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        void loadWeather();
      }
    };
    window.addEventListener('online', handleOnline);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      active = false;
      clearInterval(interval);
      if (bootRetryTimer) clearTimeout(bootRetryTimer);
      window.removeEventListener('online', handleOnline);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [config.loc.lat, config.loc.lng]);

  // Fetch real AlAdhan API prayer start/end timings (with synchronous astronomical/cached init & instant online refresh)
  useEffect(() => {
    let active = true;
    const syncRes = getSyncAlAdhanData(
      config.loc.lat,
      config.loc.lng,
      config.api.method,
      config.api.school,
      simulatedDate
    );
    setAlAdhanData((prev: any) =>
      prev && JSON.stringify(prev.timings) === JSON.stringify(syncRes.timings) ? prev : syncRes
    );
    async function loadAlAdhan() {
      const res = await fetchAlAdhanTimings(
        config.loc.lat,
        config.loc.lng,
        config.api.method,
        config.api.school,
        simulatedDate
      );
      if (res && active) {
        setAlAdhanData(res);
      }
    }
    loadAlAdhan();
    const interval = setInterval(loadAlAdhan, 30 * 60 * 1000);
    const handleOnline = () => { void loadAlAdhan(); };
    window.addEventListener('online', handleOnline);
    return () => {
      active = false;
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
    };
  }, [config.loc.lat, config.loc.lng, config.api.method, config.api.school, currentDateKey]);

  const handleSettingsSave = useCallback((newCfg: MasjidConfig) => {
    const currentMasjidId = activeMasjidIdRef.current;
    const prevCfg = configRef.current;
    const nowTs = Date.now();
    const baseRemoteTs = lastRemoteSyncRef.current;
    const baseRemoteTheme = lastRemoteTvThemeRef.current;
    const sig = JSON.stringify(newCfg);
    lastRemoteSyncRef.current = Math.max(nowTs, lastRemoteSyncRef.current);
    lastAppliedRemoteSigRef.current = sig;
    lastAppliedConfigSigRef.current = sig;
    const nextTheme = normalizeTvThemeId(newCfg.tvTheme);
    const nextThemeOpts = normalizeTvThemeOptions(newCfg.tvThemeOptions);
    const prevTheme = normalizeTvThemeId(prevCfg.tvTheme);
    const prevThemeOpts = normalizeTvThemeOptions(prevCfg.tvThemeOptions);
    if (
      nextTheme !== prevTheme ||
      JSON.stringify(nextThemeOpts) !== JSON.stringify(prevThemeOpts) ||
      localThemeOverrideRef.current !== null
    ) {
      const effectiveLocalTs = Math.max(nowTs, baseRemoteTs + 1);
      localThemeOverrideRef.current = saveLocalTvThemePreference(
        currentMasjidId,
        nextTheme,
        nextThemeOpts,
        effectiveLocalTs,
        {
          baseRemoteUpdatedAt: baseRemoteTs,
          baseRemoteTheme,
        }
      );
    }
    setConfig(newCfg);
    onConfigChangeRef.current?.(newCfg);
    // Always persist locally in this TV's scoped workspace storage without unauthenticated cloud push
    saveConfigToStorage(newCfg, false, {
      skipNativeScheduleSync: true,
      masjidId: currentMasjidId,
      markLocalEdit: true,
    });
    // ONLY push to Cloud Firestore / relay server if the verified owner/admin is signed in on this device
    if (canSyncTvToCloudRef.current) {
      void saveMasjidConfigToFirestore(newCfg, undefined, currentMasjidId).catch(() => {});
    }
  }, []);

  const handleTvSwitchMasjid = useCallback(
    (params: { masjidId: string; config?: MasjidConfig; ownerId?: string }) => {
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
      if (params.config) {
        saveConfigToStorage(params.config, false, {
          skipNativeScheduleSync: true,
          masjidId: nextId,
        });
        setConfig(params.config);
      } else {
        setConfig(loadConfigFromStorage(nextId));
      }
      onSwitchMasjid?.(params);
    },
    [onSwitchMasjid]
  );

  const handleSettingsClose = useCallback(() => {
    setIsSettingsOpen(false);
  }, []);

  const handleVoiceAssistantClose = useCallback(() => {
    setIsVoiceAssistantOpen(false);
  }, []);

  const toggleMute = () => {
    tvAudio.unlock();
    const next = !isMuted;
    setIsMuted(next);
    tvAudio.setMuted(next);
  };

  // Active time in India Standard Time (Asia/Kolkata, UTC+5:30)
  const istClock = useMemo(
    () => getIstClockParts(new Date(simulatedDate.getTime() + manualTimeOffsetSec * 1000)),
    [simulatedDate, manualTimeOffsetSec]
  );

  const nowSec = istClock.nowSec;
  const nowMin = nowSec / 60;
  const isFriday = istClock.weekday === 5;
  const isJumahActiveFriday = isFriday && config.jumah.on !== false;

  // Prayer calculations (5 bottom regular prayer cards + Friday Jumu'ah replacement)
  const prayers = config.prayers;
  const { currentIndex: curIndex, nextIndex: nxtIndex } = useMemo(
    () =>
      getPrayerIndices(
        prayers,
        nowMin,
        isJumahActiveFriday,
        config.jumah,
        config.sunrise,
        config.sunset,
        alAdhanData?.timings
      ),
    [prayers, nowMin, isJumahActiveFriday, config.jumah, config.sunrise, config.sunset, alAdhanData]
  );

  // Time Theme Demo Mode: automatically cycles Fajr -> Dhuhr -> Asr -> Maghrib -> Isha every 3.5s
  useEffect(() => {
    if (!isTimeThemeDemoActive) return;
    const timer = window.setInterval(() => {
      setHorizonDemoPhase((prev) => getNextTimeThemeDemoPhase(prev));
    }, TIME_THEME_DEMO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isTimeThemeDemoActive]);

  // Theme-5 Dynamic Ambient Glass Demo Mode: cycles Morning -> Afternoon -> Evening -> Night every 3.5s
  useEffect(() => {
    if (!isTheme5DemoActive) return;
    const timer = window.setInterval(() => {
      setTheme5DemoPhase((prev) => getNextTheme5DemoPhase(prev));
    }, THEME5_DEMO_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isTheme5DemoActive]);

  const demoPrayerIndex = useMemo(
    () => getPrayerIndexForDemoPhase(horizonDemoPhase),
    [horizonDemoPhase]
  );

  const activeThemeDemoEntry = useMemo(
    () => getActiveThemeDemoEntry(themeDemoState),
    [themeDemoState]
  );

  // Handlers for Theme Demo Mode (non-destructive preview of Main, Countdown & Active Namaz across all themes)
  const stopThemeDemo = useCallback(() => {
    const prev = themeDemoStateRef.current;
    themeDemoStateRef.current = null;
    setThemeDemoState(null);
    if (prev) {
      setMode(prev.originalMode);
    }
  }, []);

  const startThemeDemo = useCallback(
    (params: {
      themeId: TvThemeId;
      screen: ThemeDemoScreen;
      autoPlaying: boolean;
      scope?: ThemeDemoScope;
    }) => {
      const originalMode = themeDemoStateRef.current
        ? themeDemoStateRef.current.originalMode
        : mode;
      const originalThemeId = themeDemoStateRef.current
        ? themeDemoStateRef.current.originalThemeId
        : normalizeTvThemeId(config.tvTheme);
      const next = startThemeDemoState({
        startThemeId: params.themeId,
        startScreen: params.screen,
        autoPlaying: params.autoPlaying,
        originalThemeId,
        originalMode,
        scope: params.scope ?? 'all',
      });
      setIsTimeThemeDemoActive(false);
      setIsTheme5DemoActive(false);
      setSplashVisible(false);
      setIsSettingsOpen(false);
      setThemeDemoState(next);
      setMode(getThemeDemoScreenMode(next.screen));
      setCountdown90Secs(90);
    },
    [mode, config.tvTheme]
  );

  const stepThemeDemo = useCallback((dir: 1 | -1) => {
    const prev = themeDemoStateRef.current;
    if (!prev?.active) return;
    const next = advanceThemeDemoStep(prev, dir);
    themeDemoStateRef.current = next;
    setThemeDemoState(next);
    setMode(getThemeDemoScreenMode(next.screen));
    setCountdown90Secs(90);
  }, []);

  const stepThemeDemoTheme = useCallback((dir: 1 | -1) => {
    const prev = themeDemoStateRef.current;
    if (!prev?.active) return;
    const next = advanceThemeDemoTheme(prev, dir);
    themeDemoStateRef.current = next;
    setThemeDemoState(next);
    setMode(getThemeDemoScreenMode(next.screen));
    setCountdown90Secs(90);
  }, []);

  const jumpThemeDemoToScreen = useCallback((screen: ThemeDemoScreen) => {
    const prev = themeDemoStateRef.current;
    if (!prev?.active) return;
    const next = jumpThemeDemoScreen(prev, screen);
    themeDemoStateRef.current = next;
    setThemeDemoState(next);
    setMode(getThemeDemoScreenMode(next.screen));
    setCountdown90Secs(90);
  }, []);

  const toggleThemeDemoPause = useCallback(() => {
    setThemeDemoState((prev) =>
      prev?.active ? { ...prev, autoPlaying: !prev.autoPlaying } : prev
    );
  }, []);

  const toggleThemeDemoScope = useCallback(() => {
    const prev = themeDemoStateRef.current;
    if (!prev?.active) return;
    const next = switchThemeDemoScope(prev, prev.scope === 'single' ? 'all' : 'single');
    themeDemoStateRef.current = next;
    setThemeDemoState(next);
  }, []);

  stopThemeDemoRef.current = stopThemeDemo;
  stepThemeDemoRef.current = stepThemeDemo;
  stepThemeDemoThemeRef.current = stepThemeDemoTheme;
  toggleThemeDemoPauseRef.current = toggleThemeDemoPause;

  // Auto-advance Theme Demo Mode smoothly through Main -> Countdown -> Active Namaz -> Next Theme
  useEffect(() => {
    if (!themeDemoState?.active || !themeDemoState.autoPlaying || isSettingsOpen || splashVisible) {
      return;
    }
    const timer = window.setTimeout(() => {
      stepThemeDemo(1);
    }, THEME_DEMO_STEP_INTERVAL_MS);
    return () => window.clearTimeout(timer);
  }, [themeDemoState, isSettingsOpen, splashVisible, stepThemeDemo]);

  // Resolve active visual theme (Gold Dust default, uploaded MasjidThemePack themes, Apple themes, Masjid Horizon Dynamic, or Theme-5 Dynamic Glass)
  const effectiveDemoThemeId = activeThemeDemoEntry ? activeThemeDemoEntry.themeId : config.tvTheme;
  const effectiveDemoThemeOptions = useMemo(
    () => (activeThemeDemoEntry ? { ...themeOptions, autoTimeTheme: false } : themeOptions),
    [activeThemeDemoEntry, themeOptions]
  );
  const isColdFusionSelected =
    normalizeTvThemeId(effectiveDemoThemeId) === COLD_FUSION_THEME_ID &&
    !effectiveDemoThemeOptions.autoTimeTheme;
  const coldFusionFajrAdhan = prayers[0]?.adhan;
  const coldFusionMaghribAdhan = prayers[3]?.adhan;
  const coldFusionApiFajr = alAdhanData?.timings?.Fajr;
  const coldFusionSunset = rawSunset || config.sunset;
  const coldFusionResolvedThemeId = useMemo(
    () =>
      isColdFusionSelected
        ? resolveColdFusionActiveThemeId({
            nowMin,
            fajrAdhan: coldFusionFajrAdhan,
            maghribAdhan: coldFusionMaghribAdhan,
            apiFajr: coldFusionApiFajr,
            sunset: coldFusionSunset,
            curPrayerIndex: demoPrayerIndex ?? curIndex,
            override: coldFusionPreviewPhase,
          })
        : null,
    [
      isColdFusionSelected,
      nowMin,
      coldFusionFajrAdhan,
      coldFusionMaghribAdhan,
      coldFusionApiFajr,
      coldFusionSunset,
      demoPrayerIndex,
      curIndex,
      coldFusionPreviewPhase,
    ]
  );
  const baseActiveTheme = useMemo(
    () =>
      resolveActiveTvTheme(
        effectiveDemoThemeId,
        effectiveDemoThemeOptions,
        demoPrayerIndex ?? curIndex,
        coldFusionResolvedThemeId
          ? {
              override: coldFusionResolvedThemeId === 'classic' ? 'classic' : 'botanical',
            }
          : undefined
      ),
    [
      effectiveDemoThemeId,
      effectiveDemoThemeOptions,
      demoPrayerIndex,
      curIndex,
      coldFusionResolvedThemeId,
    ]
  );
  const isMasjidHorizonActive = baseActiveTheme.id === 'masjid_horizon';
  const isTheme5DynamicActive = baseActiveTheme.source === 'theme5-dynamic';
  const isTheme5BotanicalActive = baseActiveTheme.source === 'theme5-botanical-video';
  const isTheme5MistyCanopyActive = baseActiveTheme.source === 'theme5-misty-canopy';
  const effectiveTheme5PhaseOverride: Theme5DayPhaseOverride =
    theme5DemoPhase ?? themeOptions.theme5PhaseOverride ?? 'auto';
  const currentHourOfDay = Math.floor(nowSec / 3600);
  const sunriseMinuteOfDay = toMin(config.sunrise);
  const theme5DayPhase = useMemo(
    () =>
      isTheme5DynamicActive
        ? resolveTheme5DayPhase({
            hour: currentHourOfDay,
            nowMin,
            prayerTimings: alAdhanData?.timings,
            rawSunrise,
            rawSunset,
            sunriseMin: sunriseMinuteOfDay,
            override: effectiveTheme5PhaseOverride,
          })
        : null,
    [
      isTheme5DynamicActive,
      currentHourOfDay,
      nowMin,
      alAdhanData,
      rawSunrise,
      rawSunset,
      sunriseMinuteOfDay,
      effectiveTheme5PhaseOverride,
    ]
  );
  const theme5Spec = useMemo(
    () => (theme5DayPhase ? getTheme5PhaseSpec(theme5DayPhase) : null),
    [theme5DayPhase]
  );
  const effectiveHorizonPhaseOverride: MasjidHorizonPhaseOverride =
    horizonDemoPhase ?? themeOptions.horizonPhaseOverride ?? 'auto';
  const horizonNextPrayerEn =
    isJumahActiveFriday && nxtIndex === 1 ? 'Jumuah' : prayers[nxtIndex]?.en;
  const horizonVariant = useMemo(
    () =>
      isMasjidHorizonActive
        ? resolveMasjidHorizonVariant({
            nextPrayerEn: horizonNextPrayerEn,
            isFriday: isJumahActiveFriday,
            override: effectiveHorizonPhaseOverride,
          })
        : null,
    [isMasjidHorizonActive, horizonNextPrayerEn, isJumahActiveFriday, effectiveHorizonPhaseOverride]
  );
  const horizonSpec = useMemo(
    () => (horizonVariant ? getMasjidHorizonSpec(horizonVariant) : null),
    [horizonVariant]
  );
  const activeTheme = useMemo(() => {
    if (theme5Spec) {
      const a = theme5Spec.appleTheme;
      return {
        ...baseActiveTheme,
        theme5Spec,
        appleTheme: a,
        canvasBg: theme5Spec.canvasBg,
        cardRgb: theme5Spec.cardRgb,
        nextCardRgb: theme5Spec.nextCardRgb,
        cardBorder: a.cardBorder,
        currentCardBorder: a.activeBorder,
        nextCardBorder: a.nextBorder,
        nextCardRing: theme5Spec.nextRingColor,
        sehriCardBorder: a.activeBorder,
        badgeBg: a.badgeTextDark,
        tickerLabelBg: a.nextBorder,
        accentPrimary: a.accentGold,
        accentSoft: a.accentGold,
        previewGradient: a.bg,
        swatches: theme5Spec.swatches,
        clock: {
          ...baseActiveTheme.clock,
          outerBorder: a.nextBorder,
          numerals: a.accentGold,
          hands: a.accentGold,
          centerOuter: a.nextBorder,
        },
        dust: theme5Spec.dust,
      };
    }
    if (!horizonSpec) return baseActiveTheme;
    const isCoolHorizon = horizonSpec.variant === 'isha' || horizonSpec.variant === 'fajr';
    const dynamicDust: TvThemeDustPalette = isCoolHorizon
      ? {
          bokehCoreRgb: '125, 211, 252',
          bokehMidRgb: '56, 189, 248',
          bokehOuterRgb: '14, 165, 233',
          accentBokehCoreRgb: '254, 240, 138',
          accentBokehMidRgb: '250, 204, 21',
          accentBokehOuterRgb: '234, 179, 8',
          moteCoreRgb: '232, 244, 255',
          moteMidRgb: '186, 230, 253',
          moteOuterRgb: '96, 165, 250',
          alphaMultiplier: 0.9,
        }
      : {
          bokehCoreRgb: '253, 224, 138',
          bokehMidRgb: '245, 158, 11',
          bokehOuterRgb: '217, 119, 6',
          accentBokehCoreRgb: '191, 219, 254',
          accentBokehMidRgb: '96, 165, 250',
          accentBokehOuterRgb: '59, 130, 246',
          moteCoreRgb: '255, 248, 228',
          moteMidRgb: '253, 224, 138',
          moteOuterRgb: '245, 158, 11',
          alphaMultiplier: 0.92,
        };
    return {
      ...baseActiveTheme,
      horizonSpec,
      canvasBg: horizonSpec.skyStops[0],
      accentPrimary: horizonSpec.cardPalette.accentColor,
      accentSoft: horizonSpec.highlightAccent,
      cardRgb: horizonSpec.cardPalette.cardRgb,
      nextCardRgb: horizonSpec.cardPalette.nextCardRgb,
      cardBorder: horizonSpec.edgeBorder,
      nextCardBorder: horizonSpec.highlightBorder,
      nextCardRing: horizonSpec.cardPalette.nextRingColor,
      currentCardBorder: horizonSpec.cardPalette.currentBorderColor,
      badgeBg: horizonSpec.cardPalette.badgeBg,
      tickerLabelBg: horizonSpec.cardPalette.badgeBg,
      sehriCardBorder: horizonSpec.edgeBorder,
      clock: {
        dialInner: '#FFFFFF',
        dialOuter: '#FFFFFF',
        outerBorder: '#E2E8F0',
        numerals: '#0F172A',
        hands: '#0F172A',
        secondHand: '#E53B3B',
        centerOuter: '#0F172A',
        centerInner: '#FFFFFF',
      },
      dust: dynamicDust,
    };
  }, [baseActiveTheme, horizonSpec, theme5Spec]);
  const effectiveParticleStyle = useMemo(
    () => resolveEffectiveParticleStyle(activeTheme, themeOptions),
    [activeTheme, themeOptions]
  );
  const monitoredTempC = weatherDemoTempC ?? (weatherData ? weatherData.temp : null);
  const displayedTempC = monitoredTempC ?? config.tempFallback;
  const weatherAnim = useWeatherAnimationManager({
    weatherEffectsEnabled: themeOptions.weatherEffectsEnabled || weatherDemoTempC !== null,
    weatherConditionMode: themeOptions.weatherConditionMode,
    liveWeatherCode: weatherData?.weatherCode,
    temperatureCelsius: monitoredTempC,
    particleStyle: effectiveParticleStyle,
    enableDust,
    manualDemoCondition: weatherDemoCondition,
    horizonPhase: horizonVariant,
    activePrayerEn: prayers[curIndex]?.en,
    currentPrayerIndex: curIndex,
  });
  const effectiveWeatherCondition = weatherAnim.resolvedCondition;
  const displayedWeatherAnimation = weatherAnim.displayedAnimation;
  const isFirefliesActive = displayedWeatherAnimation === 'fireflies';
  const botanicalWeatherResolution = isTheme5BotanicalActive
    ? resolveBotanicalEffectiveWeatherAnimation({
        effectiveWeatherCondition,
        displayedWeatherAnimation,
        allowBackgroundAnimations,
        enableDust,
        particleStyleOff: effectiveParticleStyle === 'off',
      })
    : null;
  const isBotanicalClearFirefliesActive = Boolean(
    botanicalWeatherResolution?.usesFireflyFallback
  );
  const effectiveBotanicalWeatherAnim = botanicalWeatherResolution
    ? botanicalWeatherResolution.animation
    : displayedWeatherAnimation;
  const effectiveBotanicalWeatherOpacity = isBotanicalClearFirefliesActive
    ? 1
    : weatherAnim.opacity;
  const resolvedWeatherOverlayAnim = isTheme5BotanicalActive
    ? effectiveBotanicalWeatherAnim
    : displayedWeatherAnimation;
  const resolvedWeatherOverlayOpacity = isTheme5BotanicalActive
    ? effectiveBotanicalWeatherOpacity
    : weatherAnim.opacity;
  const shootingStarState = useMemo(
    () =>
      isMasjidHorizonActive && horizonVariant
        ? resolveShootingStarState({
            bgMode: 'masjid_horizon',
            resolvedThemeId: 'masjid_horizon',
            horizonVariant,
            horizonPhaseOverride: effectiveHorizonPhaseOverride,
            currentPrayerIndex: curIndex,
            activePrayerEn: prayers[curIndex]?.en,
            weatherCondition: effectiveWeatherCondition,
          })
        : { enabled: false, phase: null },
    [
      isMasjidHorizonActive,
      horizonVariant,
      effectiveHorizonPhaseOverride,
      curIndex,
      prayers,
      effectiveWeatherCondition,
    ]
  );
  const daytimeAirplaneState = useMemo(
    () =>
      isMasjidHorizonActive && horizonVariant
        ? resolveDaytimeAirplaneState({
            bgMode: 'masjid_horizon',
            resolvedThemeId: 'masjid_horizon',
            horizonVariant,
            horizonPhaseOverride: effectiveHorizonPhaseOverride,
            currentPrayerIndex: curIndex,
            activePrayerEn: prayers[curIndex]?.en,
            weatherCondition: effectiveWeatherCondition,
          })
        : { enabled: false, phase: null },
    [
      isMasjidHorizonActive,
      horizonVariant,
      effectiveHorizonPhaseOverride,
      curIndex,
      prayers,
      effectiveWeatherCondition,
    ]
  );
  const activeAtmosphereCondition: WeatherCondition | null =
    displayedWeatherAnimation !== 'none' && displayedWeatherAnimation !== 'fireflies'
      ? displayedWeatherAnimation
      : null;
  const displayedWeatherIcon = weatherAnim.triggeredByColdTemperature
    ? '❄️'
    : weatherData?.icon || '☀️';
  const effectiveClockFace = useMemo(
    () => resolveEffectiveClockFace(activeTheme, themeOptions),
    [activeTheme, themeOptions]
  );
  const activeAppleTheme = activeTheme.appleTheme ?? null;
  const activeLiquidTheme = activeTheme.liquidGlassTheme ?? null;
  const appleDialStyle: AppleWatchDialStyle =
    themeOptions.appleDialStyle === 'meridian-ivory' ? 'meridian-ivory' : 'apple-smoked';
  activeLiquidThemeRef.current = activeLiquidTheme;
  cycleLiquidThemeRef.current = (delta: number) => {
    const curLiquid = activeLiquidThemeRef.current;
    if (!curLiquid) return;
    const nextIdx = cycleAppleLiquidThemeIndex(curLiquid.index, delta);
    saveAppleLiquidThemeIndex(nextIdx);
    const nextTheme = getAppleLiquidThemeByIndex(nextIdx);
    const prevCfg = configRef.current;
    const prevOpts = normalizeTvThemeOptions(prevCfg.tvThemeOptions);
    handleSettingsSave({
      ...prevCfg,
      tvTheme: nextTheme.id,
      tvThemeOptions: {
        ...prevOpts,
        autoTimeTheme: false,
      },
    });
  };
  const isAppleLight = Boolean(activeAppleTheme?.isLight);
  const isTvWhiteTextActive = resolveTvWhiteTextActive(Boolean(horizonSpec));
  const islamicCalendarColor = resolveIslamicCalendarColor({
    themeId: activeTheme.id,
    horizonVariant: horizonSpec?.variant ?? null,
    themeAccentColor: activeTheme.accentPrimary,
  });
  const appleTextMain = isTheme5BotanicalActive
    ? BOTANICAL_VELVET_PALETTE.textMain
    : activeAppleTheme
    ? activeAppleTheme.textMain
    : '#FFFFFF';
  const appleTextMuted = isTheme5BotanicalActive
    ? BOTANICAL_VELVET_PALETTE.textMuted
    : activeAppleTheme
    ? activeAppleTheme.isLight
      ? 'rgba(17, 24, 39, 0.66)'
      : 'rgba(248, 250, 252, 0.68)'
    : activeTheme.secondaryText;
  const appleDividerColor = isTheme5BotanicalActive
    ? 'rgba(245, 210, 168, 0.22)'
    : activeAppleTheme
    ? activeAppleTheme.isLight
      ? 'rgba(15, 23, 42, 0.14)'
      : 'rgba(255, 255, 255, 0.14)'
    : 'rgba(255, 255, 255, 0.20)';

  const isAndroidTvWebView = isAndroidTvWebViewRuntime();
  const { tier: tvPerfTier, profile: tvAnimProfile } = useTvAnimationProfile();

  const theme5CardTransition = isTheme5DynamicActive
    ? getTvSafeTransition(tvAnimProfile, 'background-color 900ms ease, border-color 900ms ease', 'none')
    : undefined;

  const cardBgStyle = useMemo<React.CSSProperties>(() => {
    if (isTheme5BotanicalActive) {
      const bv = BOTANICAL_VELVET_PALETTE;
      return {
        backgroundColor: isAndroidTvWebView ? bv.cardBgFallback : bv.cardBg,
        backgroundImage: bv.cardSurfaceGradient,
        borderColor: bv.cardBorder,
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: bv.backdropFilter,
              WebkitBackdropFilter: bv.backdropFilter,
            }),
        boxShadow: bv.cardShadow,
      };
    }
    if (activeAppleTheme) {
      const blurFilter = activeLiquidTheme ? APPLE_LIQUID_GLASS_FILTER : 'blur(10px) saturate(150%)';
      return {
        backgroundColor: activeAppleTheme.cardBg,
        backgroundImage: activeLiquidTheme
          ? activeAppleTheme.isLight
            ? 'linear-gradient(160deg, rgba(255, 255, 255, 0.78) 0%, rgba(255, 255, 255, 0.14) 50%, rgba(15, 23, 42, 0.025) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.075) 0%, rgba(255, 255, 255, 0.015) 45%, rgba(0, 0, 0, 0.16) 100%)'
          : undefined,
        borderColor: activeAppleTheme.cardBorder,
        ...(theme5CardTransition ? { transition: theme5CardTransition } : {}),
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: blurFilter,
              WebkitBackdropFilter: blurFilter,
            }),
        boxShadow: activeLiquidTheme
          ? activeAppleTheme.isLight
            ? '0 14px 30px -6px rgba(15, 23, 42, 0.12), 0 4px 10px rgba(15, 23, 42, 0.05), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(15, 23, 42, 0.05)'
            : '0 16px 34px -6px rgba(0, 0, 0, 0.52), 0 4px 12px rgba(0, 0, 0, 0.30), inset 0 1px 0 rgba(255, 255, 255, 0.15), inset 0 -1px 0 rgba(0, 0, 0, 0.28)'
          : activeAppleTheme.isLight
          ? '0 8px 22px rgba(15, 23, 42, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.78)'
          : '0 8px 22px rgba(0, 0, 0, 0.34), inset 0 1px 0 rgba(255, 255, 255, 0.08)',
      };
    }
    if (horizonSpec) {
      return {
        backgroundImage: horizonSpec.glassBackground,
        borderColor: horizonSpec.edgeBorder,
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: 'blur(8px) saturate(150%)',
              WebkitBackdropFilter: 'blur(8px) saturate(150%)',
            }),
        boxShadow: '0 10px 26px rgba(0, 0, 12, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.16)',
      };
    }
    if (activeTheme.useGlassCards && activeTheme.exportedId) {
      return getCardGlassStyle(activeTheme.exportedId, cardOpacity);
    }
    return {
      backgroundColor: `rgba(${activeTheme.cardRgb}, ${cardOpacity / 100})`,
      borderColor: activeTheme.cardBorder,
    };
  }, [activeAppleTheme, activeLiquidTheme, activeTheme, cardOpacity, horizonSpec, isAndroidTvWebView, isTheme5BotanicalActive, theme5CardTransition]);
  const centerWingBgStyle = useMemo<React.CSSProperties>(() => {
    if (isTheme5BotanicalActive) {
      const bv = BOTANICAL_VELVET_PALETTE;
      return {
        backgroundColor: isAndroidTvWebView ? bv.cardBgFallback : bv.centerWingBg,
        backgroundImage: bv.cardSurfaceGradient,
        borderColor: bv.centerWingBorder,
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: bv.backdropFilterWing,
              WebkitBackdropFilter: bv.backdropFilterWing,
            }),
        boxShadow: bv.cardShadow,
      };
    }
    if (activeAppleTheme) {
      const blurFilter = activeLiquidTheme ? APPLE_LIQUID_GLASS_FILTER : 'blur(12px) saturate(150%)';
      return {
        backgroundColor: activeAppleTheme.centerBg,
        borderColor: activeAppleTheme.centerBorder,
        ...(theme5CardTransition ? { transition: theme5CardTransition } : {}),
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: blurFilter,
              WebkitBackdropFilter: blurFilter,
            }),
        boxShadow: activeAppleTheme.isLight
          ? '0 10px 26px rgba(15, 23, 42, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.85)'
          : '0 10px 28px rgba(0, 0, 0, 0.40), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
      };
    }
    return cardBgStyle;
  }, [activeAppleTheme, activeLiquidTheme, cardBgStyle, isAndroidTvWebView, isTheme5BotanicalActive, theme5CardTransition]);
  const nextCardBgStyle = useMemo<React.CSSProperties>(() => {
    if (isTheme5BotanicalActive) {
      const bv = BOTANICAL_VELVET_PALETTE;
      return {
        backgroundColor: isAndroidTvWebView ? 'rgba(13, 24, 19, 0.84)' : bv.nextCardBg,
        backgroundImage: bv.nextCardGradient,
        borderColor: bv.nextCardBorder,
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: bv.backdropFilterWing,
              WebkitBackdropFilter: bv.backdropFilterWing,
            }),
        boxShadow: bv.nextCardShadow,
      };
    }
    if (activeAppleTheme) {
      const blurFilter = activeLiquidTheme ? APPLE_LIQUID_GLASS_FILTER : 'blur(10px) saturate(150%)';
      return {
        backgroundColor: activeAppleTheme.nextBg,
        backgroundImage: activeLiquidTheme
          ? activeAppleTheme.isLight
            ? 'linear-gradient(160deg, rgba(255, 255, 255, 0.82) 0%, rgba(255, 255, 255, 0.18) 50%, rgba(180, 83, 9, 0.04) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.09) 0%, rgba(255, 255, 255, 0.02) 45%, rgba(0, 0, 0, 0.18) 100%)'
          : undefined,
        borderColor: activeAppleTheme.nextBorder,
        ...(theme5CardTransition ? { transition: theme5CardTransition } : {}),
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: blurFilter,
              WebkitBackdropFilter: blurFilter,
            }),
        boxShadow: activeLiquidTheme
          ? activeAppleTheme.isLight
            ? '0 16px 34px -6px rgba(180, 83, 9, 0.18), 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(180, 83, 9, 0.10)'
            : '0 18px 38px -6px rgba(0, 0, 0, 0.56), 0 0 22px rgba(245, 197, 24, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.18), inset 0 -1px 0 rgba(0, 0, 0, 0.30)'
          : activeAppleTheme.isLight
          ? '0 10px 26px rgba(180, 83, 9, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.88)'
          : '0 10px 26px rgba(0, 0, 0, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
      };
    }
    if (horizonSpec) {
      return {
        backgroundImage: horizonSpec.highlightBackground,
        borderColor: horizonSpec.highlightBorder,
        boxShadow: horizonSpec.highlightShadow,
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: 'blur(8px) saturate(160%)',
              WebkitBackdropFilter: 'blur(8px) saturate(160%)',
            }),
      };
    }
    if (activeTheme.useGlassCards && activeTheme.exportedId) {
      return getNextCardGlassStyle(activeTheme.exportedId, cardOpacity);
    }
    return {
      backgroundColor: `rgba(${activeTheme.nextCardRgb}, ${cardOpacity / 100})`,
      borderColor: activeTheme.nextCardBorder,
      boxShadow: `0 0 0 2px ${activeTheme.nextCardRing}, 0 10px 15px -3px rgba(0,0,0,0.4)`,
    };
  }, [activeAppleTheme, activeLiquidTheme, activeTheme, cardOpacity, horizonSpec, isAndroidTvWebView, isTheme5BotanicalActive, theme5CardTransition]);
  const currentCardBgStyle = useMemo<React.CSSProperties>(() => {
    if (isTheme5BotanicalActive) {
      const bv = BOTANICAL_VELVET_PALETTE;
      return {
        backgroundColor: isAndroidTvWebView ? 'rgba(6, 20, 15, 0.84)' : bv.currentCardBg,
        backgroundImage: bv.currentCardGradient,
        borderColor: bv.currentCardBorder,
        borderWidth: '1.5px',
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: bv.backdropFilter,
              WebkitBackdropFilter: bv.backdropFilter,
            }),
        boxShadow: bv.currentCardShadow,
      };
    }
    if (activeAppleTheme) {
      const blurFilter = activeLiquidTheme ? APPLE_LIQUID_GLASS_FILTER : 'blur(10px) saturate(150%)';
      return {
        backgroundColor: activeAppleTheme.activeBg,
        backgroundImage: activeLiquidTheme
          ? activeAppleTheme.isLight
            ? 'linear-gradient(160deg, rgba(255, 255, 255, 0.80) 0%, rgba(255, 255, 255, 0.16) 50%, rgba(5, 150, 105, 0.04) 100%)'
            : 'linear-gradient(160deg, rgba(255, 255, 255, 0.085) 0%, rgba(255, 255, 255, 0.02) 45%, rgba(0, 0, 0, 0.18) 100%)'
          : undefined,
        borderColor: activeAppleTheme.activeBorder,
        ...(theme5CardTransition ? { transition: theme5CardTransition } : {}),
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: blurFilter,
              WebkitBackdropFilter: blurFilter,
            }),
        boxShadow: activeLiquidTheme
          ? activeAppleTheme.isLight
            ? '0 16px 32px -6px rgba(5, 150, 105, 0.16), 0 4px 12px rgba(15, 23, 42, 0.06), inset 0 1px 0 rgba(255, 255, 255, 0.96), inset 0 -1px 0 rgba(5, 150, 105, 0.08)'
            : '0 18px 36px -6px rgba(0, 0, 0, 0.54), 0 0 20px rgba(47, 230, 161, 0.09), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -1px 0 rgba(0, 0, 0, 0.30)'
          : activeAppleTheme.isLight
          ? '0 10px 24px rgba(5, 150, 105, 0.14), inset 0 1px 0 rgba(255, 255, 255, 0.85)'
          : '0 10px 24px rgba(0, 0, 0, 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.10)',
      };
    }
    if (horizonSpec) {
      return {
        backgroundImage: horizonSpec.glassBackground,
        borderColor: horizonSpec.cardPalette.currentBorderColor,
        borderWidth: '1.5px',
        ...(isAndroidTvWebView
          ? {}
          : {
              backdropFilter: 'blur(8px) saturate(150%)',
              WebkitBackdropFilter: 'blur(8px) saturate(150%)',
            }),
        boxShadow: `0 0 0 1px ${horizonSpec.cardPalette.currentBorderColor}, 0 10px 26px rgba(0, 0, 12, 0.42), inset 0 1px 0 rgba(255, 255, 255, 0.18)`,
      };
    }
    if (activeTheme.useGlassCards && activeTheme.exportedId) {
      return getCurrentCardGlassStyle(activeTheme.exportedId, cardOpacity);
    }
    return {
      backgroundColor: `rgba(${activeTheme.cardRgb}, ${cardOpacity / 100})`,
      borderColor: 'rgba(47, 230, 161, 0.62)',
      borderWidth: '1.5px',
      boxShadow:
        '0 0 0 1px rgba(47, 230, 161, 0.14), 0 0 14px rgba(47, 230, 161, 0.15), 0 10px 15px -3px rgba(0, 0, 0, 0.38)',
    };
  }, [activeAppleTheme, activeLiquidTheme, activeTheme, cardOpacity, horizonSpec, isAndroidTvWebView, isTheme5BotanicalActive, theme5CardTransition]);

  const specialPagesTheme = useMemo(
    () => resolveSpecialPagesThemeConfig(activeTheme),
    [activeTheme]
  );
  const activeSpecialLiquidTheme = useMemo(
    () => resolveLiquidSpecialPageTheme(activeTheme),
    [activeTheme]
  );
  const packThemeDef = specialPagesTheme.specialPagesPackThemeId
    ? EXPORTED_THEMES[specialPagesTheme.specialPagesPackThemeId]
    : null;
  const usePackSpecialPages = Boolean(packThemeDef);

  // Independent API Prayer Start/End calculation for Main Screen Right Card (strictly from API, unaffected by regular prayer card edits)
  const apiPrayerWindow = useMemo(
    () => getApiPrayerStartEnd(nowMin, alAdhanData?.timings, rawSunrise, rawSunset),
    [nowMin, alAdhanData, rawSunrise, rawSunset]
  );

  // Nearest Jamaat
  const nearestJamaat = useMemo(() => {
    const activePrayers = (
      isJumahActiveFriday
        ? prayers.map((p, idx) => (idx === 1 ? config.jumah : p))
        : prayers
    ).filter((p) => p.on !== false);
    const list = activePrayers.length > 0 ? activePrayers : prayers;
    let best = list[0];
    let minDiff = Infinity;
    list.forEach((p) => {
      const athanSec = toMin(p.adhan) * 60;
      const configuredOffsetSec = getJamaatOffsetSeconds(p);
      const jamaatSec =
        configuredOffsetSec > 0
          ? (athanSec + configuredOffsetSec) % 86400
          : toMin(p.jamaat) * 60;
      const diff = (jamaatSec - nowSec + 86400) % 86400;
      if (diff < minDiff) {
        minDiff = diff;
        best = p;
      }
    });
    return { prayer: best, diff: minDiff };
  }, [prayers, nowSec, isJumahActiveFriday, config.jumah]);

  // Center card event: follows sequence
  // 1. When next prayer's Athan is <= beforeAthanShow mins away (and before next Jamaat): display Athan & countdown to Athan.
  // 2. Otherwise: display Jamaat & countdown to Jamaat.
  // On Fridays: Jumu'ah replaces Dhuhr!
  const centerEvent = useMemo(() => {
    const activePrayers = (
      isJumahActiveFriday
        ? prayers.map((p, idx) => (idx === 1 ? config.jumah : p))
        : prayers
    ).filter((p) => p.on !== false);
    const list = activePrayers.length > 0 ? activePrayers : prayers;

    let bestJamaat = list[0];
    let bestAthan = list[0];
    let minJ = Infinity;
    let minA = Infinity;
    list.forEach((p) => {
      const athanSec = toMin(p.adhan) * 60;
      const configuredOffsetSec = getJamaatOffsetSeconds(p);
      const jamaatSec =
        configuredOffsetSec > 0
          ? (athanSec + configuredOffsetSec) % 86400
          : toMin(p.jamaat) * 60;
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

    const useAthan = minA > 0 && minA <= config.cd.beforeAthanShow * 60 && minA < minJ;
    return {
      prayer: useAthan ? bestAthan : bestJamaat,
      seconds: useAthan ? minA : minJ,
      type: useAthan ? ('ATHAN' as const) : ('JAMAAT' as const),
      timeStr: useAthan ? bestAthan.adhan : bestJamaat.jamaat,
    };
  }, [prayers, nowSec, isJumahActiveFriday, config.jumah, config.cd.beforeAthanShow]);

  // Active Namaz Duration for current prayer
  const effectiveDurIndex = curIndex >= 0 ? curIndex : nxtIndex;
  const curPrayerKey = (['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'][effectiveDurIndex] || 'dhuhr') as keyof typeof config.dur;
  const activeDurationMinutes = isJumahActiveFriday && curPrayerKey === 'dhuhr'
    ? config.dur.jumuah
    : (config.dur[curPrayerKey] ?? 5);

  // Hijri calendar & Ramadan calculation (memoized by IST day so 1-second clock ticks never recalculate calendar/slides)
  const dayKey = istClock.dateKey;
  const hijriInfo = useMemo(
    () => computeHijriAndRamadan(istClock.istDate, config.hijriOffset, alAdhanData?.hijri),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [dayKey, config.hijriOffset, alAdhanData]
  );
  const hijriText = hijriInfo.text;

  const gregText = useMemo(() => {
    return istClock.istDate.toLocaleDateString('en-US', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dayKey]);

  const isEn = config.language === 'en';

  // Permanent Right-Side Card: Automatic (Fajr-3m+adj / Maghrib+adj) or Ramadan Manual Mode by IST date
  const dailySehriIftar = useMemo(
    () => resolveDailySehriIftar(config, hijriInfo, currentDateKey),
    [config, hijriInfo, currentDateKey]
  );

  // Natural Active Namaz Detection
  const naturalActive = useMemo(() => {
    return getActiveNamaz(prayers, config.jumah, config.dur, nowSec, isJumahActiveFriday);
  }, [prayers, config.jumah, config.dur, nowSec, isJumahActiveFriday]);

  // Ramadan Sehri, Iftar & Maghrib Adhan Overlap State Machine:
  // Strictly active ONLY during the Ramadan month (rest of the year stays completely silent)
  const isRamadanSpecialActive = isRamadanMonthActive(dailySehriIftar);
  const maghribResolvedJamaat = useMemo(() => {
    const maghribPrayer = prayers[3];
    if (!maghribPrayer) return '';
    const offsetSec = getJamaatOffsetSeconds(maghribPrayer);
    if (maghribPrayer.adhan && offsetSec > 0) {
      return minToHHMM(Math.round((toMin(maghribPrayer.adhan) * 60 + offsetSec) / 60) % 1440);
    }
    return maghribPrayer.jamaat || '';
  }, [prayers]);

  const ramadanScreen = useMemo(() => {
    return resolveRamadanSpecialScreen({
      isRamadanActive: isRamadanSpecialActive,
      sehriEndHHMM: dailySehriIftar.sehriEnd,
      iftarHHMM: dailySehriIftar.iftar,
      fajrAdhanHHMM: prayers[0]?.adhan,
      maghribAdhanHHMM: prayers[3]?.adhan,
      maghribJamaatHHMM: maghribResolvedJamaat,
      nowSec,
      athanCountdownMin: config.cd.athanCountdown,
      jamaatCountdownMin: config.cd.jamaatCountdown,
      rozaDay: dailySehriIftar.rozaDay,
      isActiveNamaz: Boolean(naturalActive),
    });
  }, [
    isRamadanSpecialActive,
    dailySehriIftar.sehriEnd,
    dailySehriIftar.iftar,
    dailySehriIftar.rozaDay,
    prayers,
    maghribResolvedJamaat,
    nowSec,
    config.cd.athanCountdown,
    config.cd.jamaatCountdown,
    naturalActive,
  ]);

  // Natural Countdown Detection based on thresholds
  // 1. Athan Countdown: When athanCountdown minutes remain until Athan (down to 00:00), show countdown clock
  // 2. Jamaat Countdown: Uses configured Jamaat Offset (After Athan) independently when smaller than jamaatCountdown
  const rawNaturalCountdown = useMemo(() => {
    return getNaturalCountdown(
      prayers,
      config.jumah,
      config.cd,
      nowSec,
      isJumahActiveFriday,
      Boolean(naturalActive)
    );
  }, [prayers, config.jumah, config.cd, nowSec, isJumahActiveFriday, naturalActive]);

  // Yield standard prayer countdown cleanly when unified Ramadan Sehri/Iftar countdown or dedicated page owns the window
  const naturalCountdown = useMemo(() => {
    if (!rawNaturalCountdown) return null;
    if (ramadanScreen.countdown) return null;
    if (rawNaturalCountdown.type === 'ATHAN' && ramadanScreen.suppressPrayerAthanCountdown) {
      return null;
    }
    if (rawNaturalCountdown.type === 'JAMAAT' && ramadanScreen.suppressPrayerJamaatCountdown) {
      return null;
    }
    return rawNaturalCountdown;
  }, [rawNaturalCountdown, ramadanScreen]);

  // 1:30 Countdown Timer (90 seconds live countdown demo for Prayer, Sehri, & Iftar countdown previews)
  useEffect(() => {
    if (mode !== 1 && mode !== 6 && mode !== 8) return;
    const interval = setInterval(() => {
      setCountdown90Secs((prev) => {
        if (prev <= 0) {
          return 90; // Loops after 0:00 chime
        }
        return prev - 1;
      });
    }, 1000 / timeMultiplier);
    return () => clearInterval(interval);
  }, [mode, timeMultiplier]);

  const [demo30Secs, setDemo30Secs] = useState<number>(30);
  useEffect(() => {
    if (mode !== 3) return;
    const interval = setInterval(() => {
      setDemo30Secs((prev) => {
        if (prev <= 0) {
          return 30;
        }
        return prev - 1;
      });
    }, 1000 / timeMultiplier);
    return () => clearInterval(interval);
  }, [mode, timeMultiplier]);

  // Active Ramadan Countdown (live in Mode 5, or interactive emulator previews in Mode 6 / Mode 8)
  const activeRamadanCountdown = useMemo<RamadanCountdownState | null>(() => {
    if (mode === 6) {
      const targetSehri = dailySehriIftar.sehriEnd || config.ram.sehri || '04:42';
      return {
        kind: 'SEHRI',
        targetHHMM: targetSehri,
        remainingSecs: countdown90Secs,
        spanSecs: 90,
        overlapsMaghribAdhan: false,
        rozaDay: dailySehriIftar.rozaDay ?? 15,
        secondaryTimeHHMM: prayers[0]?.adhan || '04:45',
        secondaryKind: 'FAJR_ADHAN',
      };
    }
    if (mode === 8) {
      const targetIftar = dailySehriIftar.iftar || prayers[3]?.adhan || config.ram.iftar || '17:03';
      const maghribAdhan = prayers[3]?.adhan || targetIftar;
      const overlaps = isIftarSameAsMaghribAdhan(targetIftar, maghribAdhan);
      return {
        kind: overlaps ? 'IFTAR_MAGHRIB' : 'IFTAR',
        targetHHMM: targetIftar,
        remainingSecs: countdown90Secs,
        spanSecs: 90,
        overlapsMaghribAdhan: overlaps,
        rozaDay: dailySehriIftar.rozaDay ?? 15,
        secondaryTimeHHMM: maghribResolvedJamaat || prayers[3]?.jamaat || '17:05',
        secondaryKind: 'MAGHRIB_JAMAAT',
      };
    }
    if (mode === 5) return ramadanScreen.countdown;
    return null;
  }, [
    mode,
    dailySehriIftar.sehriEnd,
    dailySehriIftar.iftar,
    dailySehriIftar.rozaDay,
    config.ram.sehri,
    config.ram.iftar,
    countdown90Secs,
    prayers,
    maghribResolvedJamaat,
    ramadanScreen.countdown,
  ]);

  // Active Ramadan Dedicated Page (live in Mode 5, or interactive previews in Mode 7 / Mode 9)
  const activeRamadanPage = useMemo<RamadanActivePageState | null>(() => {
    if (mode === 7) {
      const sehriTime = dailySehriIftar.sehriEnd || config.ram.sehri || '04:42';
      const fajrTime = prayers[0]?.adhan || '04:45';
      return {
        kind: 'SEHRI',
        eventHHMM: sehriTime,
        remainingSecs: 48,
        durationSec: 60,
        overlapsMaghribAdhan: false,
        rozaDay: dailySehriIftar.rozaDay ?? 15,
        nextEventKind: 'FAJR_ADHAN',
        nextEventHHMM: fajrTime,
        nextEventInSecs: 168,
      };
    }
    if (mode === 9) {
      const iftarTime = dailySehriIftar.iftar || prayers[3]?.adhan || config.ram.iftar || '17:03';
      const maghribAdhan = prayers[3]?.adhan || iftarTime;
      const maghribJamaat = maghribResolvedJamaat || prayers[3]?.jamaat || '17:05';
      const overlaps = isIftarSameAsMaghribAdhan(iftarTime, maghribAdhan);
      return {
        kind: 'IFTAR',
        eventHHMM: iftarTime,
        remainingSecs: 52,
        durationSec: 60,
        overlapsMaghribAdhan: overlaps,
        rozaDay: dailySehriIftar.rozaDay ?? 15,
        nextEventKind: 'MAGHRIB_JAMAAT',
        nextEventHHMM: maghribJamaat,
        nextEventInSecs: 112,
      };
    }
    if (mode === 5) return ramadanScreen.activePage;
    return null;
  }, [
    mode,
    dailySehriIftar.sehriEnd,
    dailySehriIftar.iftar,
    dailySehriIftar.rozaDay,
    config.ram.sehri,
    config.ram.iftar,
    prayers,
    maghribResolvedJamaat,
    ramadanScreen.activePage,
  ]);

  // Screen selection logic (strict priority: Active Namaz > Ramadan Sehri/Iftar Page > Countdown > Main Dashboard):
  // Mode 0: Locked to Main Dashboard (never kicked off by prayer schedules)
  // Mode 5: Live Auto-Sequence (automatically switches to Countdown, Ramadan Sehri/Iftar & Jamaat Active)
  // Mode 1: 1:30 Prayer Countdown Preview | Mode 2: Jamaat Active Preview | Mode 3: 30s Test
  // Mode 6: Sehri Countdown Preview | Mode 7: Sehri Active Page | Mode 8: Iftar & Maghrib Countdown | Mode 9: Iftar Active Page
  const isActiveScreen = mode === 2 || (mode === 5 && !!naturalActive);
  const isRamadanPageActive = !isActiveScreen && !!activeRamadanPage;
  const isCountdownActive =
    !isActiveScreen &&
    !isRamadanPageActive &&
    (mode === 1 ||
      mode === 3 ||
      mode === 6 ||
      mode === 8 ||
      (mode === 5 && (!!activeRamadanCountdown || !!naturalCountdown)));

  const countdownTargetPrayer = naturalCountdown ? naturalCountdown.prayer : centerEvent.prayer;
  const countdownType = activeRamadanCountdown
    ? activeRamadanCountdown.kind
    : naturalCountdown
    ? naturalCountdown.type
    : centerEvent.type;

  const activeTargetPrayer = useMemo(() => {
    if (naturalActive) return naturalActive.prayer;
    if (naturalCountdown) return naturalCountdown.prayer;
    const fallbackIdx = curIndex >= 0 ? curIndex : nxtIndex;
    return isJumahActiveFriday && fallbackIdx === 1 ? config.jumah : (prayers[fallbackIdx] || prayers[0]);
  }, [naturalActive, naturalCountdown, isJumahActiveFriday, curIndex, nxtIndex, config.jumah, prayers]);

  const countdownRemaining = useMemo(() => {
    if (mode === 3) return demo30Secs;
    if (mode === 1 || mode === 6 || mode === 8) return countdown90Secs;
    if (activeRamadanCountdown) return activeRamadanCountdown.remainingSecs;
    if (naturalCountdown) return naturalCountdown.remainingSecs;
    return centerEvent.seconds;
  }, [mode, demo30Secs, countdown90Secs, activeRamadanCountdown, naturalCountdown, centerEvent.seconds]);

  const countdownSpan = useMemo(() => {
    if (mode === 3) return 30;
    if (mode === 1 || mode === 6 || mode === 8) return 90;
    if (activeRamadanCountdown) return activeRamadanCountdown.spanSecs;
    if (naturalCountdown) return naturalCountdown.spanSecs;
    if (centerEvent.type === 'ATHAN') return config.cd.athanCountdown * 60;
    const offsetSec = getJamaatOffsetSeconds(centerEvent.prayer);
    const jamaatLeadSec = config.cd.jamaatCountdown * 60;
    return offsetSec > 0 ? Math.min(jamaatLeadSec, offsetSec) : jamaatLeadSec;
  }, [
    mode,
    activeRamadanCountdown,
    naturalCountdown,
    centerEvent.type,
    centerEvent.prayer,
    config.cd.athanCountdown,
    config.cd.jamaatCountdown,
  ]);
  const isLastMinute = countdownRemaining <= 60;

  const activeRemainingSecs = useMemo(() => {
    if (mode === 2) return countdown90Secs;
    if (naturalActive) return naturalActive.remaining;
    return activeDurationMinutes * 60;
  }, [mode, countdown90Secs, naturalActive, activeDurationMinutes]);

  const activeTotalDurationSecs = useMemo(() => {
    if (naturalActive) return naturalActive.durationSec;
    return activeDurationMinutes * 60;
  }, [naturalActive, activeDurationMinutes]);

  // Synchronized audio for tick and double bell chime at 00:00 (for Athan, Jamaat, Sehri, & unified Iftar/Maghrib)
  const lastTickRef = useRef<number>(-1);
  const prevSecRef = useRef<number>(-1);
  const prevTypeRef = useRef<string>('');
  const prevCenterSecRef = useRef<number>(-1);
  const prevCenterTypeRef = useRef<string>('');
  const prevNowSecRef = useRef<number>(-1);

  const activeTickVolumePercent = useMemo(
    () =>
      resolveCountdownTickVolumePercent({
        config,
        prayerEn: countdownTargetPrayer?.en,
        isJumahActiveFriday,
        countdownType,
        isRamadanActive: isRamadanSpecialActive,
      }),
    [
      config,
      countdownTargetPrayer?.en,
      isJumahActiveFriday,
      countdownType,
      isRamadanSpecialActive,
    ]
  );

  useEffect(() => {
    tvAudio.setTickVolumePercent(activeTickVolumePercent);
  }, [activeTickVolumePercent]);

  // 1. Countdown Page tick & zero-hit bell (Auto Mode, 1:30 Countdown, 30s Test, Sehri & Iftar Countdowns)
  useEffect(() => {
    if (themeDemoStateRef.current?.active) {
      lastTickRef.current = -1;
      prevSecRef.current = -1;
      prevTypeRef.current = '';
      return;
    }
    if (!isCountdownActive) {
      if (prevSecRef.current >= 1 && prevSecRef.current <= 10) {
        tvAudio.playBell();
      }
      lastTickRef.current = -1;
      prevSecRef.current = -1;
      prevTypeRef.current = '';
      return;
    }
    const s = countdownRemaining;
    // Play bell if countdown reached 0, or wrapped/switched right after reaching final seconds
    if (
      (s === 0 && prevSecRef.current !== 0) ||
      (prevSecRef.current >= 1 && prevSecRef.current <= 10 && s > prevSecRef.current) ||
      (prevTypeRef.current !== '' && prevTypeRef.current !== countdownType && prevSecRef.current >= 1 && prevSecRef.current <= 10)
    ) {
      tvAudio.playBell();
    }
    if (s >= 1 && s <= 59 && s !== lastTickRef.current) {
      tvAudio.setTickVolumePercent(activeTickVolumePercent);
      tvAudio.playTick(s % 2 === 0);
      lastTickRef.current = s;
    }
    prevSecRef.current = s;
    prevTypeRef.current = countdownType;
  }, [isCountdownActive, countdownRemaining, countdownType, activeTickVolumePercent]);

  // 2. Main Screen Center Card countdown clock zero-hit bell (for both Athan and Jamaat)
  useEffect(() => {
    const cs = centerEvent.seconds;
    const ct = centerEvent.type;
    if (
      (cs === 0 && prevCenterSecRef.current !== 0) ||
      (prevCenterSecRef.current >= 1 && prevCenterSecRef.current <= 10 && cs > prevCenterSecRef.current) ||
      (prevCenterTypeRef.current !== '' && prevCenterTypeRef.current !== ct && prevCenterSecRef.current >= 1 && prevCenterSecRef.current <= 10)
    ) {
      tvAudio.playBell();
    }
    prevCenterSecRef.current = cs;
    prevCenterTypeRef.current = ct;
  }, [centerEvent.seconds, centerEvent.type]);

  // 3. Universal prayer schedule + Ramadan Sehri/Iftar zero-crossing bell detector (deduplicated when Iftar === Maghrib Adhan)
  useEffect(() => {
    const prev = prevNowSecRef.current;
    prevNowSecRef.current = nowSec;
    if (prev === -1) return;
    const delta = (nowSec - prev + 86400) % 86400;
    if (delta === 0 || delta > 15) return;

    let rang = false;
    const prayerList = isJumahActiveFriday
      ? prayers.map((p, idx) => (idx === 1 ? config.jumah : p))
      : prayers;

    for (const p of prayerList) {
      if (p.on === false) continue;
      const athanSec = toMin(p.adhan) * 60;
      const configuredOffsetSec = getJamaatOffsetSeconds(p);
      const jamaatSec =
        configuredOffsetSec > 0
          ? (athanSec + configuredOffsetSec) % 86400
          : toMin(p.jamaat) * 60;
      const elapsedA = (nowSec - athanSec + 86400) % 86400;
      const elapsedJ = (nowSec - jamaatSec + 86400) % 86400;
      if (elapsedA < delta || elapsedJ < delta) {
        tvAudio.playBell();
        rang = true;
        break;
      }
    }

    // Ring for Ramadan Sehri End and standalone Iftar (never double-ring when Iftar === Maghrib Adhan)
    if (!rang && isRamadanSpecialActive) {
      if (dailySehriIftar.sehriEnd) {
        const sehriSec = toMin(dailySehriIftar.sehriEnd) * 60;
        const elapsedS = (nowSec - sehriSec + 86400) % 86400;
        if (elapsedS < delta) {
          tvAudio.playBell();
          rang = true;
        }
      }
      if (!rang && dailySehriIftar.iftar && !ramadanScreen.iftarOverlapsMaghribAdhan) {
        const iftarSec = toMin(dailySehriIftar.iftar) * 60;
        const elapsedI = (nowSec - iftarSec + 86400) % 86400;
        if (elapsedI < delta) {
          tvAudio.playBell();
        }
      }
    }
  }, [
    nowSec,
    prayers,
    isJumahActiveFriday,
    config.jumah,
    isRamadanSpecialActive,
    dailySehriIftar.sehriEnd,
    dailySehriIftar.iftar,
    ramadanScreen.iftarOverlapsMaghribAdhan,
  ]);

  // Bottom-Area Rotating Slides for Left Card: Jumu'ah stays constant on top,
  // while the bottom prayer start/end area transitions between Current Prayer Start/End & special slides.
  const leftBottomSlides = useMemo(
    () => buildLeftBottomSlides(config, hijriInfo, apiPrayerWindow, config.language),
    [config, hijriInfo, apiPrayerWindow]
  );
  const leftSlidesLenRef = useRef<number>(leftBottomSlides.length);
  leftSlidesLenRef.current = leftBottomSlides.length;

  // Auto-cycle ONLY the bottom prayer start/end area every 5 seconds with smooth slide+crossfade transition
  useEffect(() => {
    if (leftBottomSlides.length <= 1) return;
    const timer = setTimeout(() => {
      setLeftSlideIndex(prev => (prev + 1) % leftBottomSlides.length);
    }, 5000);
    return () => clearTimeout(timer);
  }, [leftBottomSlides.length, leftSlideIndex]);

  const activeLeftBottomIdx = leftBottomSlides.length > 0 ? leftSlideIndex % leftBottomSlides.length : 0;

  const isMainScreen =
    !isCountdownActive && !isActiveScreen && !isRamadanPageActive && !splashVisible && !isSettingsOpen;
  const isCountdownScreen =
    isCountdownActive && !isActiveScreen && !isRamadanPageActive && !splashVisible && !isSettingsOpen;
  const isActiveNamazScreen = isActiveScreen && !splashVisible && !isSettingsOpen;
  const isRamadanActiveScreen = isRamadanPageActive && !isActiveScreen && !splashVisible && !isSettingsOpen;

  const persistExpiredPrayerChangeSigs = useCallback(
    (newlyExpired: PrayerTimeChangeRecord[]) => {
      if (newlyExpired.length === 0) return;
      const incomingSigs = newlyExpired
        .map((rec) => rec.signature || rec.id)
        .filter((s): s is string => typeof s === 'string' && s.length > 0);
      if (incomingSigs.length === 0) return;
      setExpiredPrayerChangeSigs((prevSigs) => {
        const merged = Array.from(new Set([...prevSigs, ...incomingSigs])).slice(-120);
        if (merged.length === prevSigs.length) return prevSigs;
        expiredPrayerChangeSigsRef.current = merged;
        try {
          localStorage.setItem(
            `masjid_expired_prayer_changes_${activeMasjidId}`,
            JSON.stringify(merged)
          );
        } catch {}
        return merged;
      });
    },
    [activeMasjidId]
  );

  // Track prayer time changes across TV Settings, Mobile Settings, Cloud Sync, and automatic
  // sunrise/sunset adjustments (only initial hydration is skipped)
  useEffect(() => {
    const prev = prevPrayersSnapshotRef.current;
    const prevSunset = prevSunsetSnapshotRef.current;
    const next = config.prayers;
    const nextSunset = config.sunset;
    const isAutoUpdate = skipNextAutoPrayerDiffRef.current;
    skipNextAutoPrayerDiffRef.current = false;
    prevPrayersSnapshotRef.current = next;
    prevSunsetSnapshotRef.current = nextSunset;

    const detected = detectPrayerTimeChanges(prev, next, istClock.istDate, {
      isAutomaticUpdate: isAutoUpdate,
      expiredSignatures: expiredPrayerChangeSigsRef.current,
      ignoreAutoSyncedPrayers: false,
      prevSunset,
      nextSunset,
    });
    if (detected.length > 0) {
      setPrayerChanges((existing) => {
        const merged = mergePrayerTimeChangeRecords(existing, detected);
        const { active, newlyExpired } = partitionPrayerChangesByExpiry(
          merged,
          next,
          istClock.istDate,
          expiredPrayerChangeSigsRef.current
        );
        if (newlyExpired.length > 0) {
          persistExpiredPrayerChangeSigs(newlyExpired);
        }
        try {
          localStorage.setItem(
            `masjid_ambient_prayer_changes_${activeMasjidId}`,
            JSON.stringify(active)
          );
        } catch {}
        return active;
      });
    }
  }, [config.prayers, config.sunset, activeMasjidId, persistExpiredPrayerChangeSigs]);

  // Reload masjid-scoped prayer change records & expired signatures when activeMasjidId switches
  useEffect(() => {
    try {
      const raw = localStorage.getItem(`masjid_ambient_prayer_changes_${activeMasjidId}`);
      const parsed = raw ? JSON.parse(raw) : [];
      setPrayerChanges(Array.isArray(parsed) ? parsed : []);
    } catch {
      setPrayerChanges([]);
    }
    try {
      const rawExpired = localStorage.getItem(`masjid_expired_prayer_changes_${activeMasjidId}`);
      const parsedExpired = rawExpired ? JSON.parse(rawExpired) : [];
      const cleaned = Array.isArray(parsedExpired)
        ? parsedExpired.filter((s): s is string => typeof s === 'string')
        : [];
      expiredPrayerChangeSigsRef.current = cleaned;
      setExpiredPrayerChangeSigs(cleaned);
    } catch {
      expiredPrayerChangeSigsRef.current = [];
      setExpiredPrayerChangeSigs([]);
    }
    prevPrayersSnapshotRef.current = config.prayers;
    prevSunsetSnapshotRef.current = config.sunset;
  }, [activeMasjidId]);

  // Countdown-based expiry pruning: once a prayer change's one-time cycle completes,
  // mark it permanently expired and persist its signature so it NEVER repeats on subsequent days.
  useEffect(() => {
    if (prayerChanges.length === 0) return;
    const { active, newlyExpired } = partitionPrayerChangesByExpiry(
      prayerChanges,
      config.prayers,
      istClock.istDate,
      expiredPrayerChangeSigsRef.current
    );
    if (newlyExpired.length > 0) {
      persistExpiredPrayerChangeSigs(newlyExpired);
      setPrayerChanges(active);
      try {
        localStorage.setItem(
          `masjid_ambient_prayer_changes_${activeMasjidId}`,
          JSON.stringify(active)
        );
      } catch {}
    }
  }, [nowSec, prayerChanges, config.prayers, activeMasjidId, persistExpiredPrayerChangeSigs]);

  // Detect Active Namaz completion (true -> false) to enforce the 5-minute post-Namaz quiet buffer
  useEffect(() => {
    if (prevIsActiveNamazRef.current && !isActiveNamazScreen && !isSettingsOpen && !splashVisible) {
      setLastActiveNamazFinishedAtMs(Math.floor(istClock.istDate.getTime() / 1000) * 1000);
    }
    prevIsActiveNamazRef.current = isActiveNamazScreen;
  }, [isActiveNamazScreen, isSettingsOpen, splashVisible]);

  // Re-anchor prayer changes made while TV Settings was open so closing Settings always displays
  // the full 15s Time Change Alert Card immediately instead of losing its first window behind Settings
  useEffect(() => {
    const wasOpen = prevIsSettingsOpenRef.current;
    prevIsSettingsOpenRef.current = isSettingsOpen;
    if (!wasOpen && isSettingsOpen) {
      settingsOpenedAtIstMsRef.current = istClock.istDate.getTime();
      return;
    }
    if (wasOpen && !isSettingsOpen && settingsOpenedAtIstMsRef.current > 0) {
      const openedAt = settingsOpenedAtIstMsRef.current;
      const closedAt = Math.floor(istClock.istDate.getTime() / 1000) * 1000;
      settingsOpenedAtIstMsRef.current = 0;
      setPrayerChanges((existing) => {
        let modified = false;
        const refreshed = existing.map((rec) => {
          if (rec.changedAtMs >= openedAt - 1000) {
            modified = true;
            return { ...rec, changedAtMs: closedAt };
          }
          return rec;
        });
        if (!modified) return existing;
        try {
          localStorage.setItem(
            `masjid_ambient_prayer_changes_${activeMasjidId}`,
            JSON.stringify(refreshed)
          );
        } catch {}
        return refreshed;
      });
    }
  }, [isSettingsOpen, activeMasjidId]);

  // Unified Ambient Card Timer & Transition Manager (12s display, 1-min interval, synchronized open/close)
  // Also suppressed during Presentation Mode so zero background/overlay animations run while presenting
  const isPriorityScreenActive =
    isActiveNamazScreen ||
    isCountdownScreen ||
    isRamadanActiveScreen ||
    splashVisible ||
    isSettingsOpen ||
    isPresentationModeActive;

  // Load and subscribe to Presentation Mode slide decks (Cloud Firestore + IndexedDB + BroadcastChannel)
  useEffect(() => {
    let alive = true;
    loadPresentationConfig(undefined, activeMasjidId).then((loaded) => {
      if (!alive) return;
      setPresentationConfig(loaded);
    });
    const unsubscribe = subscribePresentationConfig((next) => {
      if (!alive) return;
      setPresentationConfig(next);
    }, activeMasjidId);
    return () => {
      alive = false;
      unsubscribe();
    };
  }, [activeMasjidId]);

  // Live sync remote Mobile Admin Presentation Mode changes (settings, remote prev/next slide, or newly uploaded decks)
  const lastAppliedRemotePresTsRef = useRef<number>(0);
  useEffect(() => {
    const meta = config.presentationMeta;
    if (!meta) return;
    const remoteTs = Number(meta.updatedAt) || 0;
    if (remoteTs <= 0 || remoteTs <= lastAppliedRemotePresTsRef.current) return;
    lastAppliedRemotePresTsRef.current = remoteTs;

    setPresentationConfig((prev) => ({
      ...prev,
      intervalSeconds: meta.intervalSeconds ?? prev.intervalSeconds,
      transition: meta.transition ?? prev.transition,
      fitMode: meta.fitMode ?? prev.fitMode,
      paused: typeof meta.paused === 'boolean' ? meta.paused : prev.paused,
      loop: typeof meta.loop === 'boolean' ? meta.loop : prev.loop,
      activeDeckId: meta.activeDeckId !== undefined ? meta.activeDeckId : prev.activeDeckId,
    }));

    if (typeof meta.currentSlideIndex === 'number' && Number.isFinite(meta.currentSlideIndex)) {
      setPresentationSlideIndex(Math.max(0, Math.floor(meta.currentSlideIndex)));
    }

    // Refresh slides from Firestore/server if Mobile Admin uploaded or modified slides on another device
    if (remoteTs > (presentationConfig.updatedAt || 0)) {
      let alive = true;
      loadPresentationConfig(undefined, activeMasjidId).then((loaded) => {
        if (!alive) return;
        setPresentationConfig((prev) =>
          loaded.updatedAt >= prev.updatedAt
            ? {
                ...loaded,
                intervalSeconds: meta.intervalSeconds ?? loaded.intervalSeconds,
                transition: meta.transition ?? loaded.transition,
                fitMode: meta.fitMode ?? loaded.fitMode,
                paused: typeof meta.paused === 'boolean' ? meta.paused : loaded.paused,
                loop: typeof meta.loop === 'boolean' ? meta.loop : loaded.loop,
                activeDeckId: meta.activeDeckId !== undefined ? meta.activeDeckId : loaded.activeDeckId,
              }
            : prev
        );
      });
      return () => {
        alive = false;
      };
    }
  }, [config.presentationMeta, presentationConfig.updatedAt, activeMasjidId]);

  const [defaultAppSlideEnabled, setDefaultAppSlideEnabled] = useState<boolean>(() =>
    typeof config.presentationMeta?.defaultSlideEnabled === 'boolean'
      ? config.presentationMeta.defaultSlideEnabled
      : loadDefaultAppSlideEnabled()
  );
  const [defaultAppSlideTheme, setDefaultAppSlideTheme] = useState<DefaultAppSlideTheme>(() =>
    config.presentationMeta?.defaultSlideTheme === 'emerald' ||
    config.presentationMeta?.defaultSlideTheme === 'cream'
      ? config.presentationMeta.defaultSlideTheme
      : loadDefaultAppSlideTheme()
  );

  useEffect(() => {
    if (typeof config.presentationMeta?.defaultSlideEnabled === 'boolean') {
      setDefaultAppSlideEnabled(config.presentationMeta.defaultSlideEnabled);
    }
    if (
      config.presentationMeta?.defaultSlideTheme === 'emerald' ||
      config.presentationMeta?.defaultSlideTheme === 'cream'
    ) {
      setDefaultAppSlideTheme(config.presentationMeta.defaultSlideTheme);
    }
  }, [config.presentationMeta?.defaultSlideEnabled, config.presentationMeta?.defaultSlideTheme]);

  useEffect(() => {
    const onToggle = (ev: Event) => {
      const enabled = (ev as CustomEvent<{ enabled?: boolean }>).detail?.enabled;
      setDefaultAppSlideEnabled(typeof enabled === 'boolean' ? enabled : loadDefaultAppSlideEnabled());
    };
    const onThemeChange = (ev: Event) => {
      const nextTheme = (ev as CustomEvent<{ theme?: DefaultAppSlideTheme }>).detail?.theme;
      setDefaultAppSlideTheme(
        nextTheme === 'emerald' || nextTheme === 'cream' ? nextTheme : loadDefaultAppSlideTheme()
      );
    };
    window.addEventListener('masjid-default-app-slide-changed', onToggle);
    window.addEventListener('masjid-default-app-slide-theme-changed', onThemeChange);
    return () => {
      window.removeEventListener('masjid-default-app-slide-changed', onToggle);
      window.removeEventListener('masjid-default-app-slide-theme-changed', onThemeChange);
    };
  }, []);

  const visiblePresentationSlides = useMemo(
    () => getVisiblePresentationSlides(presentationConfig),
    [presentationConfig]
  );

  const effectivePresentationSlideCount = useMemo(
    () => getEffectivePresentationSlideCount(visiblePresentationSlides.length, defaultAppSlideEnabled),
    [visiblePresentationSlides.length, defaultAppSlideEnabled]
  );

  // Clamp slide index cleanly if deck/slides shrink
  useEffect(() => {
    if (effectivePresentationSlideCount === 0) {
      setPresentationSlideIndex(0);
    } else if (presentationSlideIndex >= effectivePresentationSlideCount) {
      setPresentationSlideIndex(0);
    }
  }, [effectivePresentationSlideCount, presentationSlideIndex]);

  // Auto-advance presentation slideshow on interval when active and not paused
  useEffect(() => {
    if (!isPresentationModeActive || !isMainScreen || presentationConfig.paused) return;
    if (effectivePresentationSlideCount <= 1) return;
    const intervalMs = Math.max(4, presentationConfig.intervalSeconds) * 1000;
    const timer = window.setInterval(() => {
      setPresentationSlideIndex((prev) =>
        getNextPresentationSlideIndex(prev, effectivePresentationSlideCount, 1, presentationConfig.loop)
      );
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [
    isPresentationModeActive,
    isMainScreen,
    presentationConfig.paused,
    presentationConfig.intervalSeconds,
    presentationConfig.loop,
    effectivePresentationSlideCount,
  ]);

  const handlePresentationPrevSlide = useCallback(() => {
    const total = effectivePresentationSlideCount;
    if (total <= 1) return;
    setPresentationSlideIndex((prev) =>
      getNextPresentationSlideIndex(prev, total, -1, presentationConfig.loop)
    );
  }, [effectivePresentationSlideCount, presentationConfig.loop]);

  const handlePresentationNextSlide = useCallback(() => {
    const total = effectivePresentationSlideCount;
    if (total <= 1) return;
    setPresentationSlideIndex((prev) =>
      getNextPresentationSlideIndex(prev, total, 1, presentationConfig.loop)
    );
  }, [effectivePresentationSlideCount, presentationConfig.loop]);

  const handlePresentationTogglePause = useCallback(() => {
    const nextPaused = !presentationConfig.paused;
    const nextPres: PresentationConfig = {
      ...presentationConfig,
      paused: nextPaused,
      updatedAt: Date.now(),
    };
    setPresentationConfig(nextPres);
    void savePresentationConfig(nextPres, undefined, activeMasjidId);
  }, [presentationConfig, activeMasjidId]);

  const handleExitPresentationMode = useCallback(() => {
    const cur = configRef.current;
    handleSettingsSave({
      ...cur,
      bgMode: 'auto',
    });
  }, [handleSettingsSave]);

  const handleEnableDefaultAppSlides = useCallback(() => {
    setDefaultAppSlideEnabled(true);
    saveDefaultAppSlideEnabled(true);
    const cur = configRef.current;
    handleSettingsSave({
      ...cur,
      presentationMeta: sanitizePresentationMeta({
        ...cur.presentationMeta,
        defaultSlideEnabled: true,
        defaultSlideTheme: defaultAppSlideTheme,
        updatedAt: Date.now(),
      }),
    });
  }, [handleSettingsSave, defaultAppSlideTheme]);

  const handleTogglePresentationMode = useCallback(() => {
    tvAudio.unlock();
    setIsSettingsOpen(false);
    setSplashVisible(false);
    const cur = configRef.current;
    const nextBgMode = cur.bgMode === 'presentation' ? 'auto' : 'presentation';
    if (nextBgMode === 'presentation' && mode !== 0 && mode !== 5) {
      setMode(0);
    }
    handleSettingsSave({
      ...cur,
      bgMode: nextBgMode,
      presentationMeta: sanitizePresentationMeta({
        ...cur.presentationMeta,
        intervalSeconds: presentationConfig.intervalSeconds,
        transition: presentationConfig.transition,
        fitMode: presentationConfig.fitMode,
        paused: presentationConfig.paused,
        loop: presentationConfig.loop,
        activeDeckId: presentationConfig.activeDeckId,
        currentSlideIndex: presentationSlideIndex,
        updatedAt: Date.now(),
      }),
    });
  }, [handleSettingsSave, mode, presentationConfig, presentationSlideIndex]);

  handlePresentationPrevSlideRef.current = handlePresentationPrevSlide;
  handlePresentationNextSlideRef.current = handlePresentationNextSlide;
  handlePresentationTogglePauseRef.current = handlePresentationTogglePause;
  handleExitPresentationModeRef.current = handleExitPresentationMode;

  const presentationCardPalette = useMemo<PresentationCardPalette>(
    () => ({
      accentColor: activeTheme.accentPrimary || '#F5C518',
      borderColor: activeTheme.cardBorder || 'rgba(255,255,255,0.16)',
      nextBorderColor: activeTheme.nextCardBorder || '#F5C518',
      currentBorderColor: 'rgba(47, 230, 161, 0.62)',
      badgeBg: 'rgba(4, 15, 22, 0.72)',
    }),
    [activeTheme]
  );

  const presentationWeatherLabel = useMemo(() => {
    switch (effectiveWeatherCondition) {
      case 'rain':
        return 'RAIN';
      case 'storm':
        return 'STORM';
      case 'cloudy':
        return 'CLOUDY';
      case 'mist':
        return 'MIST';
      case 'snow':
        return 'SNOW';
      default:
        return 'CLEAR';
    }
  }, [effectiveWeatherCondition]);

  const {
    snapshot: ambientSnapshot,
    togglePreview: toggleAmbientPreview,
    stopPreview: stopAmbientPreview,
  } = useAmbientCardTimerManager({
    nowDate: istClock.istDate,
    prayers: config.prayers,
    prohibitedConfig: config.prohibitedPrayerTimes,
    prayerChanges,
    expiredSignatures: expiredPrayerChangeSigs,
    lastActiveNamazFinishedAtMs,
    isPriorityScreenActive,
  });

  ambientPreviewModeRef.current = ambientSnapshot.previewKind;
  stopAmbientPreviewRef.current = stopAmbientPreview;

  const ambientEval = ambientSnapshot.evaluation;
  const displayedAmbientEval = ambientSnapshot.renderedEvaluation;
  const ambientThemeId: ExportedThemeId = activeTheme.exportedId ?? 'classic';
  const ambientThemeVariant = useMemo(
    () => resolveAmbientCardThemeStyle(activeTheme),
    [activeTheme]
  );
  const ambientCenterFmt = fmt12(centerEvent.timeStr);
  const ambientJumahAdhanFmt = fmt12(config.jumah.adhan);
  const ambientJumahJamaatFmt = fmt12(config.jumah.jamaat);

  // Fallback state so RamadanActiveScreen stays mounted for smooth crossfade even when inactive
  const displayedRamadanPage = useMemo<RamadanActivePageState>(() => {
    if (activeRamadanPage) return activeRamadanPage;
    return {
      kind: 'IFTAR',
      eventHHMM: dailySehriIftar.iftar || prayers[3]?.adhan || '17:03',
      remainingSecs: 60,
      durationSec: 60,
      overlapsMaghribAdhan: true,
      rozaDay: dailySehriIftar.rozaDay,
      nextEventKind: 'MAGHRIB_JAMAAT',
      nextEventHHMM: maghribResolvedJamaat || prayers[3]?.jamaat || '17:05',
      nextEventInSecs: 120,
    };
  }, [activeRamadanPage, dailySehriIftar.iftar, dailySehriIftar.rozaDay, prayers, maghribResolvedJamaat]);

  const isSehriCountdownScreen = isCountdownScreen && activeRamadanCountdown?.kind === 'SEHRI';
  const isSehriActivePageScreen = isRamadanActiveScreen && displayedRamadanPage.kind === 'SEHRI';
  const isSehriBgActive = isSehriCountdownScreen || isSehriActivePageScreen;

  const isIftarCountdownScreen =
    isCountdownScreen &&
    (activeRamadanCountdown?.kind === 'IFTAR' || activeRamadanCountdown?.kind === 'IFTAR_MAGHRIB');
  const isIftarActivePageScreen = isRamadanActiveScreen && displayedRamadanPage.kind === 'IFTAR';
  const isIftarBgActive = isIftarCountdownScreen || isIftarActivePageScreen;

  // Botanical Velvet Main/Active Namaz use the overhead top-down cosmos meadow video,
  // while Countdown uses the upright cherry blossom sky video and therefore switches to
  // standard vertical gravity weather (still bypassing cloudy/mist to fireflies).
  const isBotanicalCountdownVerticalActive =
    isTheme5BotanicalActive &&
    isCountdownScreen &&
    !isSehriCountdownScreen &&
    !isIftarCountdownScreen;
  const useBotanicalAerialWeather =
    isTheme5BotanicalActive && !isBotanicalCountdownVerticalActive;
  const resolvedVerticalAtmosphereCondition: WeatherCondition | null =
    isBotanicalCountdownVerticalActive || isTheme5MistyCanopyActive
      ? resolvedWeatherOverlayAnim === 'rain' ||
        resolvedWeatherOverlayAnim === 'storm' ||
        resolvedWeatherOverlayAnim === 'snow'
        ? resolvedWeatherOverlayAnim
        : null
      : activeAtmosphereCondition;
  const suppressCountdownFireflies =
    isCountdownScreen && resolvedWeatherOverlayAnim === 'fireflies';

  const triggerSplash = () => {
    setIsSettingsOpen(false);
    if (splashVisible) {
      setSplashFramingPhase('intro');
      const video = splashVideoRef.current;
      if (video) {
        video.muted = true;
        video.defaultMuted = true;
        video.volume = 0;
        try {
          video.currentTime = 0;
        } catch {
          // Ignore seek errors
        }
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      }
      if (splashPullbackTimerRef.current) {
        clearTimeout(splashPullbackTimerRef.current);
      }
      splashPullbackTimerRef.current = setTimeout(() => {
        setSplashFramingPhase('settled');
      }, Math.round(DEFAULT_SPLASH_FRAMING_CONFIG.pullbackStartSec * 1000));
      if (splashFallbackTimerRef.current) {
        clearTimeout(splashFallbackTimerRef.current);
      }
      splashFallbackTimerRef.current = setTimeout(() => {
        setSplashVisible(false);
      }, DEFAULT_SPLASH_FRAMING_CONFIG.fallbackDismissMs);
      return;
    }
    setSplashVisible(true);
  };

  return (
    <div className={isStandaloneTv ? "fixed inset-0 w-screen h-screen bg-[#012313] flex items-center justify-center overflow-hidden" : "flex flex-col items-center w-full"}>

      {/* Simulator Control Bar (hidden in standalone Android TV APK mode) */}
      {!isStandaloneTv && (
      <div className="w-full max-w-[960px] bg-slate-900 border border-slate-800 rounded-t-xl px-4 py-3 flex flex-wrap items-center justify-between gap-2 shadow-lg">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400">
            <Tv className="w-4 h-4" />
          </div>
          <div>
            <h3 className="text-xs font-bold text-white flex items-center gap-1.5">
              <span>Masjid TV Android Emulator</span>
              <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 px-1.5 py-0.2 rounded border border-emerald-500/20">
                960 × 540 DP Canvas
              </span>
            </h3>
            <p className="text-[11px] text-slate-400">
              5 Core Pages • Real APIs (Sunrise-Sunset, Google Weather, AlAdhan) • Remote Settings
            </p>
          </div>
        </div>

        {/* Operational Mode Selectors */}
        <div className="flex items-center gap-1.5 bg-slate-950 p-1 rounded-lg border border-slate-800">
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(0);
            }}
            className={`px-3 py-1.5 rounded-md font-bold text-xs transition-colors flex items-center gap-1.5 ${
              mode === 0 && !splashVisible && !isSettingsOpen
                ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-400'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Always display Main Dashboard (5 prayers, analog clock, Jumu'ah slides, widgets)"
          >
            <span>🏠 Main Screen</span>
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(5);
            }}
            className={`px-2.5 py-1.5 rounded-md font-medium text-xs transition-colors flex items-center gap-1 ${
              mode === 5 && !splashVisible && !isSettingsOpen
                ? 'bg-blue-600 text-white shadow-sm ring-1 ring-blue-400 font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Live automatic sequence (auto transitions to countdown & namaz when clock matches prayer times)"
          >
            <span>🔄 Auto Mode</span>
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(1);
            }}
            className={`px-2.5 py-1.5 rounded-md font-medium text-xs transition-colors flex items-center gap-1 ${
              mode === 1 && !splashVisible && !isSettingsOpen
                ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-400 font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <span>⏱️ Countdown</span>
            <span className="text-[10px] font-mono opacity-80">{fmt12(minToHHMM(countdown90Secs)).time}</span>
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(2);
            }}
            className={`px-2.5 py-1.5 rounded-md font-medium text-xs transition-colors ${
              mode === 2 && !splashVisible && !isSettingsOpen
                ? 'bg-teal-600 text-white shadow-sm font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            Jamaat Active
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(3);
            }}
            className={`px-2 py-1.5 rounded-md font-medium text-xs transition-colors ${
              mode === 3 && !splashVisible && !isSettingsOpen
                ? 'bg-red-600 text-white shadow-sm ring-1 ring-red-400 font-bold'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Rapid 30-sec loop to test final seconds tick sound and zero bell"
          >
            30s Test
          </button>
          <button
            onClick={triggerSplash}
            className={`px-2.5 py-1.5 rounded-md text-xs font-medium flex items-center gap-1 transition-colors ${
              splashVisible
                ? 'bg-amber-400 text-black font-bold ring-1 ring-amber-300'
                : 'text-slate-300 hover:text-white hover:bg-slate-800'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
            <span>Splash</span>
          </button>
          <span className="h-4 w-px bg-slate-700 mx-0.5" aria-hidden="true" />
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setCountdown90Secs(90);
              setMode(6);
            }}
            className={`px-2 py-1.5 rounded-md font-medium text-xs whitespace-nowrap transition-colors ${
              mode === 6 && !splashVisible && !isSettingsOpen
                ? 'bg-emerald-700 text-white shadow-sm ring-1 ring-emerald-400 font-bold'
                : 'text-emerald-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Preview Ramadan Sehri End Countdown Timer"
          >
            🌙 Sehri CD
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(7);
            }}
            className={`px-2 py-1.5 rounded-md font-medium text-xs whitespace-nowrap transition-colors ${
              mode === 7 && !splashVisible && !isSettingsOpen
                ? 'bg-emerald-600 text-white shadow-sm ring-1 ring-emerald-300 font-bold'
                : 'text-emerald-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Preview Dedicated Ramadan Sehri Ended Page"
          >
            🌙 Sehri Page
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setCountdown90Secs(90);
              setMode(8);
            }}
            className={`px-2 py-1.5 rounded-md font-medium text-xs whitespace-nowrap transition-colors ${
              mode === 8 && !splashVisible && !isSettingsOpen
                ? 'bg-amber-600 text-white shadow-sm ring-1 ring-amber-300 font-bold'
                : 'text-amber-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Preview Unified Ramadan Iftar & Maghrib Adhan Countdown Timer"
          >
            🌅 Iftar CD
          </button>
          <button
            onClick={() => {
              tvAudio.unlock();
              setIsSettingsOpen(false);
              setSplashVisible(false);
              setMode(9);
            }}
            className={`px-2 py-1.5 rounded-md font-medium text-xs whitespace-nowrap transition-colors ${
              mode === 9 && !splashVisible && !isSettingsOpen
                ? 'bg-amber-500 text-slate-950 shadow-sm ring-1 ring-amber-200 font-bold'
                : 'text-amber-300 hover:text-white hover:bg-slate-800'
            }`}
            title="Preview Dedicated Ramadan Iftar Active Page"
          >
            🌅 Iftar Page
          </button>
        </div>

        {/* Feature Switches & Remote Control */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Presentation Mode Quick Toggle (disables all background animations while presenting) */}
          <button
            type="button"
            data-testid="tv-toggle-presentation-btn"
            onClick={handleTogglePresentationMode}
            className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer ${
              isPresentationModeActive
                ? 'bg-amber-400 hover:bg-amber-300 text-slate-950 ring-1 ring-amber-200'
                : 'bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/40'
            }`}
            title="Toggle Presentation Mode on TV (all background animations automatically disabled)"
          >
            <Presentation className="w-3.5 h-3.5" />
            <span>{isPresentationModeActive ? 'Presentation On' : 'Presentation'}</span>
          </button>

          {/* Smart AI Voice Assistant Remote Microphone Button */}
          <button
            type="button"
            data-testid="tv-open-voice-assistant-btn"
            onClick={() => {
              setSplashVisible(false);
              setIsSettingsOpen(false);
              setIsVoiceAssistantOpen(true);
            }}
            className={`px-3 py-1.5 rounded-lg font-bold text-xs flex items-center gap-1.5 shadow-md transition cursor-pointer ${
              isVoiceAssistantOpen
                ? 'bg-emerald-400 text-slate-950 shadow-emerald-400/30'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white shadow-emerald-600/20'
            }`}
            title="Activate Smart AI Voice Assistant (TV Remote Mic button or Keyboard shortcut: 'V')"
          >
            <Mic className="w-3.5 h-3.5" />
            <span>🎙️ Voice AI</span>
          </button>

          {/* Settings Page Remote Button */}
          <button
            onClick={() => {
              setIsVoiceAssistantOpen(false);
              setIsSettingsOpen(true);
            }}
            className="px-3 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-[#2a1c00] font-bold text-xs flex items-center gap-1.5 shadow-md shadow-amber-500/20 transition cursor-pointer"
            title="Open Android TV Settings Page (Keyboard shortcut: 'S' or 'M')"
          >
            <SettingsIcon className="w-3.5 h-3.5" />
            <span>⚙️ Settings (Remote)</span>
          </button>

          <button
            onClick={toggleMute}
            className={`p-2 rounded-lg border text-xs font-medium flex items-center gap-1.5 transition-colors ${
              isMuted
                ? 'bg-red-950/40 border-red-800/60 text-red-300'
                : 'bg-emerald-950/40 border-emerald-800/60 text-emerald-300 hover:bg-emerald-900/40'
            }`}
            title={isMuted ? 'Unmute TV sounds (tick & bell)' : 'Mute TV sounds'}
          >
            {isMuted ? <VolumeX className="w-4 h-4 text-red-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
            <span>{isMuted ? 'Muted' : 'Sound On'}</span>
          </button>

          <button
            onClick={() => setEnableDust(!enableDust)}
            className={`p-2 rounded-lg border text-xs font-medium flex items-center gap-1 transition-colors ${
              enableDust
                ? 'bg-amber-950/60 border-amber-500/60 text-amber-300'
                : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Dust</span>
          </button>

          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs" title={`Front Dust Particles (${frontDustLevel}%)`}>
            <span className="text-slate-400 text-[10px]">Front Dust:</span>
            {[0, 5, 18, 28, 50, 100].map(lvl => (
              <button
                key={lvl}
                onClick={() => setFrontDustLevel(lvl)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all ${
                  frontDustLevel === lvl ? 'bg-amber-400 text-black shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                {lvl}%
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[10px]">Speed:</span>
            {[1, 5, 30].map(s => (
              <button
                key={s}
                onClick={() => setTimeMultiplier(s)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                  timeMultiplier === s ? 'bg-emerald-600 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {s}x
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-slate-800 text-xs">
            <span className="text-slate-400 text-[10px]">Opacity:</span>
            {[50, 60, 70, 78, 85, 90].map(op => (
              <button
                key={op}
                onClick={() => setCardOpacity(op)}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all ${
                  cardOpacity === op ? 'bg-amber-400 text-black shadow-sm' : 'text-slate-400 hover:text-white'
                }`}
              >
                {op}%
              </button>
            ))}
          </div>

          <div
            data-testid="tv-weather-demo-bar"
            className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-cyan-900/60 text-xs"
            title="Live Weather Effect Demo Preview (does not overwrite TV Settings)"
          >
            <span className="text-cyan-300 text-[10px] font-bold">Weather Demo:</span>
            {(
              [
                { id: null, label: 'Live' },
                { id: 'rain', label: '🌧️ Rain' },
                { id: 'storm', label: '⛈️ Storm' },
                { id: 'cloudy', label: '☁️ Clouds' },
                { id: 'mist', label: '🌫️ Mist' },
                { id: 'snow', label: '❄️ Snow' },
                { id: 'clear', label: '☀️ Clear' },
              ] as const
            ).map(item => {
              const active = weatherDemoCondition === item.id && weatherDemoTempC === null;
              return (
                <button
                  key={item.id ?? 'live'}
                  type="button"
                  data-testid={`tv-weather-demo-${item.id ?? 'live'}`}
                  onClick={() => {
                    setWeatherDemoTempC(null);
                    setWeatherDemoCondition(item.id);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-cyan-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              data-testid={`tv-weather-demo-cold${SNOWFALL_TEMP_THRESHOLD_C}`}
              title={`Simulate ${SNOWFALL_TEMP_THRESHOLD_C}°C temperature to test automatic Snowfall trigger (≤${SNOWFALL_TEMP_THRESHOLD_C}°C)`}
              onClick={() => {
                setWeatherDemoCondition(null);
                setWeatherDemoTempC((prev) =>
                  prev === SNOWFALL_TEMP_THRESHOLD_C ? null : SNOWFALL_TEMP_THRESHOLD_C
                );
              }}
              className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap border-l border-slate-700/80 ml-0.5 ${
                weatherDemoTempC === SNOWFALL_TEMP_THRESHOLD_C
                  ? 'bg-sky-300 text-slate-950 shadow-sm'
                  : 'text-sky-300 hover:text-white hover:bg-slate-800'
              }`}
            >
              🌡️ {SNOWFALL_TEMP_THRESHOLD_C}°C
            </button>
          </div>

          <div
            data-testid="tv-ambient-demo-bar"
            className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-amber-900/60 text-xs"
            title="Preview Ambient Card animation & notification modes"
          >
            <span className="text-amber-300 text-[10px] font-bold">Ambient Card:</span>
            {(
              [
                { id: 'reflection', label: '✨ Ambient' },
                { id: 'prayer_change', label: '🔔 Time Alert' },
                { id: 'prohibited', label: '⛔ Prohibited' },
              ] as const
            ).map(item => {
              const active = ambientSnapshot.previewKind === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  data-testid={`tv-ambient-demo-${item.id}`}
                  onClick={() => {
                    if (isSettingsOpen) setIsSettingsOpen(false);
                    if (splashVisible) setSplashVisible(false);
                    if (mode !== 0 && mode !== 5) setMode(0);
                    toggleAmbientPreview(item.id);
                  }}
                  className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-amber-400 text-slate-950 shadow-sm'
                      : 'text-slate-300 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          {(isMasjidHorizonActive || themeOptions.autoTimeTheme) && (
            <div
              data-testid="tv-horizon-phase-demo-bar"
              className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-sky-800/70 text-xs"
              title="Demo Mode to auto-cycle or manually preview all 5 prayer-time themes"
            >
              <span className="text-sky-300 text-[10px] font-bold">Time Theme:</span>
              <button
                type="button"
                data-testid="tv-time-theme-demo-toggle"
                aria-pressed={isTimeThemeDemoActive}
                onClick={() => {
                  if (isTimeThemeDemoActive) {
                    setIsTimeThemeDemoActive(false);
                  } else {
                    if (!horizonDemoPhase || horizonDemoPhase === 'auto') {
                      setHorizonDemoPhase('fajr');
                    }
                    setIsTimeThemeDemoActive(true);
                  }
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  isTimeThemeDemoActive
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'bg-sky-900/70 text-sky-200 hover:bg-sky-700/80 hover:text-white border border-sky-500/40'
                }`}
              >
                {isTimeThemeDemoActive ? '⏹ Stop Demo' : '▶ Demo Mode'}
              </button>
              <button
                type="button"
                data-testid="tv-horizon-demo-auto"
                onClick={() => {
                  setIsTimeThemeDemoActive(false);
                  setHorizonDemoPhase('auto');
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  !isTimeThemeDemoActive && effectiveHorizonPhaseOverride === 'auto'
                    ? 'bg-sky-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Auto
              </button>
              {TIME_THEME_DEMO_META.map((item) => {
                const isSelected = effectiveHorizonPhaseOverride === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`tv-horizon-demo-${item.id}`}
                    onClick={() => {
                      setIsTimeThemeDemoActive(false);
                      setHorizonDemoPhase(item.id);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-sky-400 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {item.icon} {item.label}
                  </button>
                );
              })}
            </div>
          )}

          {isTheme5DynamicActive && (
            <div
              data-testid="tv-theme5-phase-demo-bar"
              className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-amber-700/70 text-xs"
              title="Preview Theme-5 Dynamic Ambient Glass across Morning, Afternoon, Evening & Night"
            >
              <span className="text-amber-300 text-[10px] font-bold">Theme-5:</span>
              <button
                type="button"
                data-testid="tv-theme5-demo-toggle"
                aria-pressed={isTheme5DemoActive}
                onClick={() => {
                  if (isTheme5DemoActive) {
                    setIsTheme5DemoActive(false);
                  } else {
                    if (!theme5DemoPhase || theme5DemoPhase === 'auto') {
                      setTheme5DemoPhase('morning');
                    }
                    setIsTheme5DemoActive(true);
                  }
                }}
                className={`px-2 py-0.5 rounded text-[10px] font-extrabold transition-all cursor-pointer whitespace-nowrap ${
                  isTheme5DemoActive
                    ? 'bg-emerald-400 text-slate-950 shadow-sm'
                    : 'bg-amber-900/60 text-amber-200 hover:bg-amber-700/70 hover:text-white border border-amber-500/40'
                }`}
              >
                {isTheme5DemoActive ? '⏹ Stop Demo' : '▶ Demo Mode'}
              </button>
              <button
                type="button"
                data-testid="tv-theme5-demo-auto"
                onClick={() => {
                  setIsTheme5DemoActive(false);
                  setTheme5DemoPhase('auto');
                }}
                className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                  !isTheme5DemoActive && effectiveTheme5PhaseOverride === 'auto'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-slate-300 hover:text-white hover:bg-slate-800'
                }`}
              >
                Auto
              </button>
              {THEME5_DAY_PHASE_ORDER.map((phaseKey) => {
                const phaseSpec = THEME5_PHASE_SPECS[phaseKey];
                const isSelected = effectiveTheme5PhaseOverride === phaseKey;
                return (
                  <button
                    key={phaseKey}
                    type="button"
                    data-testid={`tv-theme5-demo-${phaseKey}`}
                    onClick={() => {
                      setIsTheme5DemoActive(false);
                      setTheme5DemoPhase(phaseKey);
                    }}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {phaseSpec.icon} {phaseSpec.shortLabel}
                  </button>
                );
              })}
            </div>
          )}

          {isTheme5MistyCanopyActive && (
            <div
              data-testid="tv-misty-layout-bar"
              className="flex flex-col gap-1 bg-slate-950 px-2.5 py-1.5 rounded-lg border border-emerald-600/70 text-xs max-w-full"
              title={`Compare all ${MISTY_CANOPY_LAYOUT_OPTIONS.length} Misty Canopy TV layouts live`}
            >
              {(() => {
                const canopyCount = MISTY_CANOPY_LAYOUT_OPTIONS.filter(
                  (o) => o.group !== 'material' && o.group !== 'apple'
                ).length;
                const materialCount = MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'material').length;
                const appleCount = MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'apple').length;
                const visibleOptions =
                  mistyLayoutFilter === 'all'
                    ? MISTY_CANOPY_LAYOUT_OPTIONS
                    : mistyLayoutFilter === 'material'
                    ? MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'material')
                    : mistyLayoutFilter === 'apple'
                    ? MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'apple')
                    : MISTY_CANOPY_LAYOUT_OPTIONS.filter(
                        (o) => o.group !== 'material' && o.group !== 'apple'
                      );
                const curLayoutIdx = Math.max(
                  0,
                  MISTY_CANOPY_LAYOUT_OPTIONS.findIndex((o) => o.id === mistyLayoutVariant)
                );
                const total = MISTY_CANOPY_LAYOUT_OPTIONS.length;
                const stepLayout = (delta: number) => {
                  const nextOpt =
                    MISTY_CANOPY_LAYOUT_OPTIONS[(curLayoutIdx + delta + total) % total];
                  if (nextOpt) {
                    setMistyLayoutVariant(nextOpt.id);
                    saveMistyCanopyLayoutVariant(nextOpt.id);
                  }
                };
                return (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-1.5">
                      <div className="flex items-center gap-1">
                        <span className="text-emerald-300 text-[10px] font-bold whitespace-nowrap mr-0.5">
                          Misty Layout:
                        </span>
                        <button
                          type="button"
                          data-testid="tv-misty-layout-prev"
                          onClick={() => stepLayout(-1)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                          aria-label="Previous layout"
                        >
                          ◀
                        </button>
                        <span className="text-[10px] font-bold text-amber-300 tabular-nums px-1 whitespace-nowrap">
                          {curLayoutIdx + 1}/{total}
                        </span>
                        <button
                          type="button"
                          data-testid="tv-misty-layout-next"
                          onClick={() => stepLayout(1)}
                          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 text-[10px] font-bold cursor-pointer"
                          aria-label="Next layout"
                        >
                          ▶
                        </button>
                      </div>
                      <div className="flex items-center gap-1" role="tablist" aria-label="Layout group filter">
                        {(
                          [
                            { id: 'all', label: `All (${total})` },
                            { id: 'canopy', label: `Canopy (${canopyCount})` },
                            { id: 'material', label: `Material UI (${materialCount})` },
                            { id: 'apple', label: `Apple UI (${appleCount})` },
                          ] as const
                        ).map((tab) => {
                          const active = mistyLayoutFilter === tab.id;
                          return (
                            <button
                              key={tab.id}
                              type="button"
                              role="tab"
                              aria-selected={active}
                              data-testid={`tv-misty-layout-filter-${tab.id}`}
                              onClick={() => setMistyLayoutFilter(tab.id)}
                              className={`px-2 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                                active
                                  ? 'bg-amber-400 text-slate-950 shadow-sm'
                                  : 'bg-slate-900 text-slate-300 hover:text-white hover:bg-slate-800 border border-slate-700/70'
                              }`}
                            >
                              {tab.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-1 max-h-[112px] overflow-y-auto pr-1">
                      {visibleOptions.map((opt) => {
                        const globalIdx = MISTY_CANOPY_LAYOUT_OPTIONS.findIndex((o) => o.id === opt.id);
                        const isSelected = mistyLayoutVariant === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-testid={`tv-misty-layout-${opt.id}`}
                            aria-pressed={isSelected}
                            title={opt.description}
                            onClick={() => {
                              setMistyLayoutVariant(opt.id);
                              saveMistyCanopyLayoutVariant(opt.id);
                            }}
                            className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                              isSelected
                                ? 'bg-emerald-300 text-slate-950 shadow-sm'
                                : opt.group === 'apple'
                                ? 'text-slate-100 bg-slate-800/80 hover:bg-slate-700/90 border border-slate-500/40'
                                : opt.group === 'material'
                                ? 'text-teal-100 bg-emerald-950/60 hover:bg-emerald-900/70 border border-emerald-700/40'
                                : 'text-slate-300 hover:text-white hover:bg-slate-800'
                            }`}
                          >
                            {globalIdx + 1}. {opt.label}
                          </button>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
            </div>
          )}

          {isColdFusionSelected && (
            <div
              data-testid="tv-cold-fusion-demo-bar"
              className="flex items-center gap-1 bg-slate-950 px-2 py-1 rounded-lg border border-emerald-700/70 text-xs"
              title="Cold Fusion auto-switches between Classic Dust (Fajr–Asr) and Botanical Velvet (Maghrib–Isha)"
            >
              <span className="text-emerald-300 text-[10px] font-bold">Cold Fusion:</span>
              {(
                [
                  { id: 'auto', label: 'Auto' },
                  { id: 'classic', label: '☀ Classic Dust (Fajr–Asr)' },
                  { id: 'botanical', label: '🌙 Botanical Velvet (Maghrib–Isha)' },
                ] as const
              ).map((item) => {
                const isSelected = coldFusionPreviewPhase === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    data-testid={`tv-cold-fusion-phase-${item.id}`}
                    aria-pressed={isSelected}
                    onClick={() => setColdFusionPreviewPhase(item.id)}
                    className={`px-1.5 py-0.5 rounded text-[10px] font-bold transition-all cursor-pointer whitespace-nowrap ${
                      isSelected
                        ? item.id === 'botanical'
                          ? 'bg-emerald-400 text-slate-950 shadow-sm'
                          : 'bg-amber-400 text-slate-950 shadow-sm'
                        : 'text-slate-300 hover:text-white hover:bg-slate-800'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      )}

      {/* Main 960x540 DP Scaled Canvas Frame */}
      <div
        ref={frameRef}
        onClick={() => {
          tvAudio.unlock();
          if (isStandaloneTv && !isSettingsOpen && !isVoiceAssistantOpen) {
            setIsSettingsOpen(true);
          }
        }}
        style={
          isStandaloneTv
            ? { width: `${Math.round(960 * scale)}px`, height: `${Math.round(540 * scale)}px` }
            : undefined
        }
        className={
          isStandaloneTv
            ? "relative bg-[#012313] overflow-hidden"
            : "w-full max-w-[960px] aspect-[960/540] relative bg-[#012313] shadow-2xl rounded-b-xl overflow-hidden border-x border-b border-slate-800"
        }
      >
        <div
          ref={stageRef}
          data-testid="tv-canvas-stage"
          data-tv-white-text={isTvWhiteTextActive ? 'true' : 'false'}
          data-tv-perf-tier={tvPerfTier}
          data-tv-webview={isAndroidTvWebView ? 'true' : undefined}
          data-tv-theme={activeTheme.id}
          data-horizon-variant={horizonVariant || ''}
          data-theme5-phase={theme5DayPhase || ''}
          data-tv-presentation={isPresentationModeActive ? 'active' : 'inactive'}
          data-tv-bg-animations={allowBackgroundAnimations ? 'enabled' : 'disabled'}
          data-tv-weather={effectiveWeatherCondition}
          data-tv-weather-animation={allowBackgroundAnimations ? displayedWeatherAnimation : 'none'}
          data-tv-weather-target={allowBackgroundAnimations ? weatherAnim.targetAnimation : 'none'}
          data-tv-weather-phase={allowBackgroundAnimations ? weatherAnim.phase : 'idle'}
          data-tv-fireflies={allowBackgroundAnimations && isFirefliesActive ? 'active' : 'inactive'}
          data-tv-temp={String(displayedTempC)}
          data-tv-particles={allowBackgroundAnimations ? effectiveParticleStyle : 'off'}
          data-tv-clock={effectiveClockFace}
          style={{
            width: '960px',
            height: '540px',
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
            backgroundColor: isPresentationModeActive ? '#040C12' : activeTheme.canvasBg,
          }}
          className="absolute top-0 left-0 overflow-hidden select-none"
        >
          {/* Base Theme Backdrop (Clean Static Dark Backdrop in Presentation Mode; zero background animations) */}
          {isPresentationModeActive && isMainScreen ? (
            <div
              data-testid="tv-presentation-static-backdrop"
              style={{
                background:
                  'linear-gradient(180deg, #040D13 0%, #071921 52%, #03090E 100%)',
              }}
              className="w-full h-full absolute inset-0 z-0 select-none pointer-events-none"
            />
          ) : isMasjidHorizonActive && horizonSpec ? (
            <MasjidHorizonBackground
              spec={horizonSpec}
              className="w-full h-full object-cover absolute inset-0 z-0 select-none pointer-events-none"
            />
          ) : isTheme5DynamicActive && theme5DayPhase ? (
            <Theme5DynamicBackground
              activePhase={theme5DayPhase}
              className="w-full h-full absolute inset-0 z-0 select-none pointer-events-none"
            />
          ) : isTheme5BotanicalActive ? (
            <Theme5BotanicalVideoBackground
              motionPaused={!allowBackgroundAnimations}
              videoPaused={splashVisible || isSettingsOpen}
              variant={isBotanicalCountdownVerticalActive ? 'countdown' : 'default'}
              className="w-full h-full absolute inset-0 z-0 select-none pointer-events-none"
            />
          ) : isTheme5MistyCanopyActive ? (
            <Theme5MistyCanopyBackground
              motionPaused={!allowBackgroundAnimations}
              dimmed={isCountdownScreen || isActiveNamazScreen || isRamadanActiveScreen}
              className="w-full h-full absolute inset-0 z-0 select-none pointer-events-none"
            />
          ) : activeAppleTheme ? (
            <div data-testid="tv-apple-backdrop" className="w-full h-full absolute inset-0 z-0 select-none pointer-events-none">
              <AppleTvBackground
                theme={activeAppleTheme}
                className="z-0 select-none pointer-events-none"
              />
            </div>
          ) : activeTheme.useSvgMosqueBackdrop && activeTheme.exportedId ? (
            <MosqueSkyBackground
              themeId={activeTheme.exportedId}
              className="z-0 select-none pointer-events-none"
            />
          ) : (
            <img
              src={BG_NIGHT_SVG_URI}
              alt="Mosque Night Background"
              decoding="sync"
              loading="eager"
              style={{
                filter: activeTheme.bgImageFilter,
                transform: 'translate3d(0, 0, 0)',
                transition: getTvSafeTransition(tvAnimProfile, 'filter 450ms ease', 'none'),
              }}
              className="w-full h-full object-cover object-center absolute inset-0 z-0 select-none pointer-events-none"
            />
          )}

          {/* Base Ambient Dark Tint Layer (omitted on static Presentation Mode backdrop, Masjid Horizon Dynamic, Botanical Velvet video, Misty Canopy & authentic Apple TV backgrounds) */}
          {!(isPresentationModeActive && isMainScreen) && !activeAppleTheme && !isMasjidHorizonActive && !isTheme5BotanicalActive && !isTheme5MistyCanopyActive && (
            <div
              style={{
                background: activeTheme.backdropOverlay,
                transition: getTvSafeTransition(tvAnimProfile, 'background 450ms ease', 'none'),
              }}
              className="w-full h-full absolute inset-0 z-[1] pointer-events-none"
            />
          )}

          {/* Dedicated Countdown Clock Background Artwork (used when special pages use legacy Gold Dust photo backdrop, e.g. Classic Dust) */}
          {(() => {
            const showCdBg =
              specialPagesTheme.useLegacyPhotoBackdrops &&
              isCountdownScreen &&
              !isSehriCountdownScreen &&
              !isIftarCountdownScreen;
            return (
              <img
                src={BG_COUNTDOWN_SVG_URI}
                alt="Countdown Clock Background"
                decoding="sync"
                loading="eager"
                style={{
                  opacity: showCdBg ? 1 : 0,
                  visibility: showCdBg ? 'visible' : 'hidden',
                  filter: 'blur(10px) saturate(130%)',
                  transform: 'scale(1.05)',
                  transition: 'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), visibility 550ms',
                }}
                className="w-full h-full object-cover object-center absolute inset-0 z-[1] select-none pointer-events-none"
              />
            );
          })()}

          {/* Dedicated Active Namaz Background Artwork (used when special pages use legacy Gold Dust photo backdrop, e.g. Classic Dust) */}
          {(() => {
            const showNamazBg = specialPagesTheme.useLegacyPhotoBackdrops && isActiveNamazScreen;
            return (
              <img
                src={BG_NAMAZ_SVG_URI}
                alt="Active Namaz Background"
                decoding="sync"
                loading="eager"
                style={{
                  opacity: showNamazBg ? 1 : 0,
                  visibility: showNamazBg ? 'visible' : 'hidden',
                  filter: 'blur(10px) saturate(130%)',
                  transform: 'scale(1.05)',
                  transition: 'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), visibility 550ms',
                }}
                className="w-full h-full object-cover object-center absolute inset-0 z-[1] select-none pointer-events-none"
              />
            );
          })()}

          {/* Dedicated Sehri CD & Sehri Page Background Artwork (sits beneath blur overlay & golden dust canvas) */}
          <img
            src={BG_SEHRI_SVG_URI}
            alt="Sehri Background"
            decoding="sync"
            loading="eager"
            style={{
              opacity: isSehriBgActive ? 1 : 0,
              visibility: isSehriBgActive ? 'visible' : 'hidden',
              transition: 'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), visibility 550ms',
            }}
            className="w-full h-full object-cover object-center absolute inset-0 z-[1] select-none pointer-events-none"
          />

          {/* Dedicated Iftar CD & Iftar Page Background Artwork (sits beneath blur overlay & golden dust canvas) */}
          <img
            src={BG_IFTAR_SVG_URI}
            alt="Iftar Background"
            decoding="sync"
            loading="eager"
            style={{
              opacity: isIftarBgActive ? 1 : 0,
              visibility: isIftarBgActive ? 'visible' : 'hidden',
              transition: 'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1), visibility 550ms',
            }}
            className="w-full h-full object-cover object-center absolute inset-0 z-[1] select-none pointer-events-none"
          />

          {/* Persistent Glassmorphism Blur Overlay for Countdown, Active Namaz, Sehri & Iftar Pages */}
          {(() => {
            const isBlurOverlayActive = isTheme5BotanicalActive
              ? isRamadanActiveScreen || isSehriBgActive || isIftarBgActive
              : isMasjidHorizonActive
              ? isCountdownScreen || isRamadanActiveScreen || isSehriBgActive || isIftarBgActive
              : isCountdownScreen ||
                isActiveNamazScreen ||
                isRamadanActiveScreen ||
                isSehriBgActive ||
                isIftarBgActive;
            // Full glassmorphism blur restored for Android TV and desktop
            const allowBackdropBlur = tvAnimProfile.allowFullScreenBackdropBlur;
            const blurValue =
              isBlurOverlayActive && allowBackdropBlur
                ? activeSpecialLiquidTheme
                  ? APPLE_LIQUID_GLASS_FILTER
                  : isMasjidHorizonActive
                  ? 'blur(12px) saturate(135%)'
                  : usePackSpecialPages
                  ? 'blur(10px) saturate(140%)'
                  : 'blur(12px) saturate(135%)'
                : 'none';
            return (
              <div
                data-testid="tv-countdown-blur-overlay"
                style={{
                  ...(allowBackdropBlur
                    ? {
                        backdropFilter: blurValue,
                        WebkitBackdropFilter: blurValue,
                      }
                    : {}),
                  opacity: isBlurOverlayActive ? 1 : 0,
                  visibility: isBlurOverlayActive ? 'visible' : 'hidden',
                  transition: 'opacity 550ms cubic-bezier(0.22, 1, 0.36, 1)',
                }}
                className={`w-full h-full absolute inset-0 z-[2] pointer-events-none ${
                  isSehriBgActive
                    ? allowBackdropBlur
                      ? 'bg-gradient-to-b from-[#101C36]/42 via-[#15203E]/36 to-[#0B1228]/52'
                      : 'bg-gradient-to-b from-[#101C36]/58 via-[#15203E]/50 to-[#0B1228]/68'
                    : isIftarBgActive
                    ? allowBackdropBlur
                      ? 'bg-gradient-to-b from-[#1A1030]/44 via-[#22143B]/34 to-[#120C26]/54'
                      : 'bg-gradient-to-b from-[#1A1030]/60 via-[#22143B]/48 to-[#120C26]/70'
                    : isMasjidHorizonActive
                    ? 'bg-gradient-to-br from-[#071812]/45 via-[#030A07]/35 to-[#071812]/50'
                    : activeSpecialLiquidTheme || usePackSpecialPages
                    ? isAppleLight
                      ? allowBackdropBlur
                        ? 'bg-white/25'
                        : 'bg-white/40'
                      : allowBackdropBlur
                      ? 'bg-black/14'
                      : 'bg-black/32'
                    : isActiveNamazScreen
                    ? allowBackdropBlur
                      ? 'bg-gradient-to-b from-[#031B22]/30 via-[#041E26]/18 to-[#03161C]/42'
                      : 'bg-gradient-to-b from-[#031B22]/48 via-[#041E26]/34 to-[#03161C]/58'
                    : allowBackdropBlur
                    ? 'bg-gradient-to-b from-[#040B22]/32 via-[#040B22]/18 to-[#040B22]/45'
                    : 'bg-gradient-to-b from-[#040B22]/48 via-[#040B22]/34 to-[#040B22]/60'
                }`}
              />
            );
          })()}

          {/* Masjid Horizon Dynamic Sky Overlays at z-[3]: strictly ABOVE tv-countdown-blur-overlay (z-[2]) and BELOW foreground UI (z-20) */}
          {isMasjidHorizonActive &&
            allowBackgroundAnimations &&
            (isMainScreen || isCountdownScreen || isActiveNamazScreen) && (
              <>
                <ShootingStarOverlay
                  enabled={shootingStarState.enabled}
                  phase={shootingStarState.phase}
                  paused={splashVisible || isSettingsOpen}
                />
                <DaytimeAirplaneOverlay
                  enabled={daytimeAirplaneState.enabled}
                  phase={daytimeAirplaneState.phase}
                  paused={splashVisible || isSettingsOpen}
                  yOffset={isActiveNamazScreen ? -35 : 0}
                />
              </>
            )}

          {/* Exclusive Single Weather Animation Layer (Completely removed when Presentation Mode is active) */}
          {allowBackgroundAnimations && (isMainScreen || isCountdownScreen || isActiveNamazScreen) &&
            resolvedWeatherOverlayAnim !== 'none' && !suppressCountdownFireflies && (
            <div
              data-testid="tv-active-weather-layer"
              data-weather-effect={resolvedWeatherOverlayAnim}
              data-weather-perspective={
                useBotanicalAerialWeather ? 'aerial-top-down' : 'vertical-upright'
              }
              className="absolute inset-0 pointer-events-none z-[5]"
              style={{
                opacity: resolvedWeatherOverlayOpacity,
                transition: `opacity ${weatherAnim.transitionDurationMs}ms ease-in-out`,
              }}
            >
              {useBotanicalAerialWeather ? (
                <Theme5BotanicalWeatherOverlay
                  animation={resolvedWeatherOverlayAnim}
                  paused={splashVisible || isSettingsOpen}
                  layer="back"
                  className="z-[4]"
                />
              ) : resolvedWeatherOverlayAnim === 'fireflies' ? (
                <FireflyParticleOverlay
                  themeId={
                    horizonVariant
                      ? horizonVariant === 'isha'
                        ? 'midnight'
                        : horizonVariant
                      : theme5DayPhase
                      ? theme5DayPhase === 'morning'
                        ? 'fajr_rose_gold'
                        : theme5DayPhase === 'afternoon'
                        ? 'visionos_clear_frost'
                        : theme5DayPhase === 'asr'
                        ? 'asr_golden_warmth'
                        : theme5DayPhase === 'evening'
                        ? 'maghrib_twilight_violet'
                        : 'tvos_dark_glass'
                      : activeTheme.exportedId ?? 'classic'
                  }
                  particleStyle="fireflies"
                  intensity={FIREFLY_INTENSITY}
                  paused={splashVisible || isSettingsOpen}
                  className="z-[5]"
                />
              ) : resolvedVerticalAtmosphereCondition ? (
                <WeatherAtmosphereOverlay
                  condition={resolvedVerticalAtmosphereCondition}
                  paused={splashVisible || isSettingsOpen}
                  layer="back"
                  className="z-[4]"
                />
              ) : null}
            </div>
          )}

          {/* Built-in Gold Dust ambient backdrop layer (Completely removed when Presentation Mode, Masjid Horizon Dynamic, or Theme-5 themes are active) */}
          {enableDust &&
            effectiveParticleStyle !== 'off' &&
            activeTheme.source !== 'uploaded-pack' &&
            activeTheme.source !== 'horizon-dynamic' &&
            activeTheme.source !== 'theme5-dynamic' && activeTheme.source !== 'theme5-botanical-video' && activeTheme.source !== 'theme5-misty-canopy' &&
            activeAtmosphereCondition === null &&
            allowBackgroundAnimations && (
            <DustCanvas layer="back" paused={splashVisible || isSettingsOpen} palette={activeTheme.dust} />
          )}

          {/* ============================================================== */}
          {/* 1. MAIN SCREEN (DASHBOARD OR PRESENTATION MODE) */}
          {/* ============================================================== */}
          <div
            data-tv-display-screen="main"
            data-weather-screen-active={isMainScreen ? 'true' : 'false'}
            style={splashVisible ? { visibility: 'hidden' } : undefined}
            className={`w-full h-full absolute inset-0 flex flex-col justify-between ${
              isPresentationModeActive || isTheme5MistyCanopyActive
                ? 'p-0'
                : `px-[18px] pt-[15px] ${config.annEnabled ? (activeLiquidTheme || isTheme5BotanicalActive ? 'pb-[44px]' : 'pb-[40px]') : 'pb-[10px]'}`
            } tv-screen-layer ${
              isMainScreen
                ? 'opacity-100 scale-100 z-20 pointer-events-auto'
                : 'opacity-0 scale-[0.985] translate-y-[6px] z-10 pointer-events-none'
            }`}
          >
            {(() => {
              const sharedAmbientOverlayNode = (
                <div
                  data-testid="tv-ambient-card-overlay"
                  data-weather-surface={ambientSnapshot.isStageOpen ? 'ambient-card' : undefined}
                  data-weather-surface-id="ambient-card"
                  data-ambient-phase={ambientSnapshot.phase}
                  data-ambient-open={ambientSnapshot.isStageOpen ? 'true' : 'false'}
                  data-ambient-kind={ambientEval.open ? ambientEval.kind : 'none'}
                  aria-hidden={!ambientSnapshot.isStageOpen}
                  style={{
                    visibility: ambientSnapshot.isMounted ? 'visible' : 'hidden',
                    borderRadius: ambientThemeVariant ? `${ambientThemeVariant.outerRadiusPx}px` : undefined,
                  }}
                  className={`w-full h-full absolute inset-0 overflow-hidden z-30 rounded-[20px] tv-ambient-stage ${
                    ambientSnapshot.isStageOpen
                      ? 'tv-ambient-stage-open pointer-events-auto'
                      : 'tv-ambient-stage-closed pointer-events-none'
                  }`}
                >
                  {ambientSnapshot.isMounted && (
                    <AmbientCard
                      themeId={ambientThemeId}
                      themeVariant={ambientThemeVariant}
                      appleDialStyle={appleDialStyle}
                      language={config.language}
                      reminderIndex={ambientReminderIdx}
                      date={istClock.istDate}
                      cardOpacity={cardOpacity}
                      masjidName={config.masjid}
                      gregorianDate={gregText}
                      hijriDate={hijriText}
                      notificationMode={
                        displayedAmbientEval.kind === 'prayer_change'
                          ? 'prayer_change'
                          : displayedAmbientEval.kind === 'prohibited'
                          ? 'prohibited'
                          : 'reflection'
                      }
                      prayerChange={displayedAmbientEval.prayerChange}
                      prohibited={displayedAmbientEval.prohibited}
                      rightPanelModeOverride={ambientSnapshot.rightPanelMode}
                      nextPrayerName={isEn ? centerEvent.prayer.en : centerEvent.prayer.name}
                      nextEventLabel={
                        centerEvent.type === 'ATHAN'
                          ? isEn
                            ? 'Adhan'
                            : 'अज़ान'
                          : isEn
                          ? "Jama'at"
                          : 'जमात'
                      }
                      nextEventType={centerEvent.type}
                      nextEventTime={ambientCenterFmt.time}
                      nextEventPeriod={ambientCenterFmt.period === 'PM' ? 'PM' : 'AM'}
                      nextCountdownText={formatSecondsToHMS(centerEvent.seconds)}
                      jumahAdhanTime={ambientJumahAdhanFmt.time}
                      jumahAdhanPeriod={ambientJumahAdhanFmt.period === 'PM' ? 'PM' : 'AM'}
                      jumahJamaatTime={ambientJumahJamaatFmt.time}
                      jumahJamaatPeriod={ambientJumahJamaatFmt.period === 'PM' ? 'PM' : 'AM'}
                      onNext={() => setAmbientReminderIdx((prev) => (prev + 1) % AMBIENT_REMINDERS.length)}
                      onClose={stopAmbientPreview}
                    />
                  )}
                </div>
              );

              if (isPresentationModeActive) {
                return (
                  <PresentationView
                    cfg={config}
                    presentation={presentationConfig}
                    slideIndex={presentationSlideIndex}
                    istDate={istClock.istDate}
                    sunrise={config.sunrise}
                    sunset={config.sunset}
                    weather={weatherData}
                    weatherCondition={effectiveWeatherCondition}
                    weatherLabel={presentationWeatherLabel}
                    displayedTempC={displayedTempC}
                    currentIndex={curIndex}
                    nextIndex={nxtIndex}
                    useJumah={isJumahActiveFriday}
                    nextClockEvent={centerEvent}
                    sehriIftar={dailySehriIftar}
                    activeCardPalette={presentationCardPalette}
                    cardBgStyle={cardBgStyle}
                    nextCardBgStyle={nextCardBgStyle}
                    currentCardBgStyle={currentCardBgStyle}
                    onPrevSlide={handlePresentationPrevSlide}
                    onNextSlide={handlePresentationNextSlide}
                    onTogglePause={handlePresentationTogglePause}
                    onExitPresentationMode={handleExitPresentationMode}
                    onOpenStudio={onOpenPresentationStudio}
                    includeDefaultAppSlides={defaultAppSlideEnabled}
                    defaultAppSlideTheme={defaultAppSlideTheme}
                    onToggleDefaultSlides={handleEnableDefaultAppSlides}
                  />
                );
              }

              if (isTheme5MistyCanopyActive) {
                const h24 = Math.floor(nowSec / 3600) % 24;
                const m60 = Math.floor((nowSec % 3600) / 60);
                const s60 = Math.floor(nowSec % 60);
                const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
                const activeCurPrayer =
                  curIndex >= 0
                    ? isJumahActiveFriday && curIndex === 1
                      ? config.jumah
                      : prayers[curIndex]
                    : prayers[0];
                const curWinStart = apiPrayerWindow?.start || activeCurPrayer?.adhan || '';
                const curWinEnd = apiPrayerWindow?.end || '';
                const spanSec =
                  curWinStart && curWinEnd
                    ? Math.max(60, ((toMin(curWinEnd) - toMin(curWinStart) + 1440) % 1440) * 60)
                    : 4 * 3600;
                const nextPct = Math.max(
                  6,
                  Math.min(100, ((spanSec - Math.min(spanSec, centerEvent.seconds)) / spanSec) * 100)
                );
                const activeSlide = leftBottomSlides[activeLeftBottomIdx];
                const slideRows: Array<{
                  label: string;
                  time: string;
                  period?: string;
                  accent?: 'gold' | 'mint' | 'amber';
                }> = [];
                if (activeSlide && activeSlide.type === 'prayer_window') {
                  if (curWinStart) {
                    const f = fmt12(curWinStart);
                    slideRows.push({
                      label: isEn ? 'Start' : 'शुरू',
                      time: f.time,
                      period: f.period,
                      accent: 'mint',
                    });
                  }
                  if (curWinEnd) {
                    const f = fmt12(curWinEnd);
                    slideRows.push({
                      label: isEn ? 'Ends' : 'ख़त्म',
                      time: f.time,
                      period: f.period,
                      accent: 'amber',
                    });
                  }
                } else if (isRamadanSpecialActive && dailySehriIftar.sehriEnd && dailySehriIftar.iftar) {
                  const sf = fmt12(dailySehriIftar.sehriEnd);
                  const itf = fmt12(dailySehriIftar.iftar);
                  slideRows.push(
                    { label: isEn ? 'Sehri Ends' : 'सहरी ख़त्म', time: sf.time, period: sf.period, accent: 'mint' },
                    { label: isEn ? 'Iftar Time' : 'इफ़्तार', time: itf.time, period: itf.period, accent: 'amber' }
                  );
                } else {
                  const jfA = fmt12(config.jumah.adhan);
                  const jfJ = fmt12(config.jumah.jamaat);
                  slideRows.push(
                    { label: isEn ? 'Adhan' : 'अज़ान', time: jfA.time, period: jfA.period, accent: 'gold' },
                    { label: isEn ? "Jama'at" : 'जमात', time: jfJ.time, period: jfJ.period, accent: 'mint' }
                  );
                }
                const slideTitle =
                  activeSlide?.type === 'prayer_window'
                    ? isEn
                      ? `${apiPrayerWindow?.en || activeCurPrayer?.en || 'Prayer'} Window`
                      : `${apiPrayerWindow?.name || activeCurPrayer?.name || 'नमाज़'} का वक़्त`
                    : isRamadanSpecialActive && dailySehriIftar.sehriEnd && dailySehriIftar.iftar
                    ? isEn
                      ? 'Ramadan Timing'
                      : 'रमज़ान वक़्त'
                    : isEn
                    ? "Jumu'ah Timing"
                    : 'जुम्मा का वक़्त';

                return (
                  <Theme5MistyCanopyMainScreen
                    masjidName={config.masjid}
                    gregText={gregText}
                    hijriText={hijriText}
                    sunrise={config.sunrise}
                    sunset={config.sunset}
                    weatherIcon={displayedWeatherIcon}
                    weatherTempText={`${displayedTempC}°C`}
                    weatherLabel={presentationWeatherLabel}
                    isEn={isEn}
                    clockTimeStr={`${String(h12).padStart(2, '0')}:${String(m60).padStart(2, '0')}`}
                    clockSecStr={String(s60).padStart(2, '0')}
                    clockPeriodStr={h24 >= 12 ? 'PM' : 'AM'}
                    prayers={prayers}
                    curIndex={curIndex}
                    nxtIndex={nxtIndex}
                    isJumahActiveFriday={isJumahActiveFriday}
                    jumahPrayer={config.jumah}
                    nextEventPrayerName={isEn ? centerEvent.prayer.en : centerEvent.prayer.name}
                    nextEventType={centerEvent.type}
                    nextEventSeconds={centerEvent.seconds}
                    nextEventProgressPct={nextPct}
                    nextEventTime={ambientCenterFmt.time}
                    nextEventPeriod={ambientCenterFmt.period}
                    currentPrayerName={
                      isEn
                        ? apiPrayerWindow?.en || activeCurPrayer?.en || ''
                        : apiPrayerWindow?.name || activeCurPrayer?.name || ''
                    }
                    currentWindowStart={curWinStart}
                    currentWindowEnd={curWinEnd}
                    activeSlideLabel={slideTitle}
                    activeSlideRows={slideRows}
                    ramadanSehriEnd={dailySehriIftar.sehriEnd || config.ram?.sehri || ''}
                    ramadanIftar={dailySehriIftar.iftar || config.ram?.iftar || ''}
                    isRamadanActive={isRamadanSpecialActive}
                    fmt12={fmt12}
                    hasTicker={Boolean(config.annEnabled)}
                    ambientOverlaySlot={sharedAmbientOverlayNode}
                    onClockClick={() => setIsSettingsOpen(true)}
                    layoutVariant={mistyLayoutVariant}
                  />
                );
              }

              return (
            <>
            {/* Header: Masjid Name, Calendars, Sunrise, Sunset, Weather */}
            <div className="flex items-center justify-between shrink-0 h-[48px]">
              <div className="flex items-center gap-[11px] shrink-0">
                <img
                  src={MASJID_LOGO_SVG_URI}
                  alt="Logo"
                  decoding="sync"
                  loading="eager"
                  style={
                    isTheme5BotanicalActive && !isAndroidTvWebView
                      ? { filter: 'drop-shadow(0 2px 5px rgba(0, 0, 0, 0.50))' }
                      : undefined
                  }
                  className="h-[58px] w-auto aspect-[0.827] object-contain shrink-0"
                />
                <div
                  style={
                    isTheme5BotanicalActive
                      ? {
                          borderRadius: '14px',
                          padding: '2px 14px',
                          ...cardBgStyle,
                        }
                      : undefined
                  }
                  className={`flex flex-col justify-center text-left ${
                    isTheme5BotanicalActive ? 'border h-[50px]' : ''
                  }`}
                >
                  <h1
                    style={{
                      fontSize: '18px',
                      lineHeight: '22px',
                      color: appleTextMain,
                      textShadow: isTheme5BotanicalActive ? '0 1px 10px rgba(0,0,0,0.45)' : undefined,
                    }}
                    className="font-bold tracking-tight truncate max-w-[420px]"
                  >
                    {config.masjid}
                  </h1>
                  <div data-testid="tv-header-calendar" className="flex items-center gap-[8px] text-[14.5px] leading-tight text-left font-semibold whitespace-nowrap">
                    <span
                      style={{
                        color: isTheme5BotanicalActive
                          ? BOTANICAL_VELVET_PALETTE.accentLimeDate
                          : appleTextMuted,
                      }}
                    >
                      {gregText}
                    </span>
                    {(activeLiquidTheme || isTheme5BotanicalActive) && (
                      <span
                        data-tv-hijri-accent="true"
                        style={{
                          color: isTheme5BotanicalActive
                            ? 'rgba(232, 238, 228, 0.45)'
                            : islamicCalendarColor,
                        }}
                        aria-hidden="true"
                      >
                        •
                      </span>
                    )}
                    <span
                      data-tv-hijri-accent="true"
                      style={{
                        color: isTheme5BotanicalActive
                          ? BOTANICAL_VELVET_PALETTE.accentHijri
                          : islamicCalendarColor,
                      }}
                      className="font-semibold"
                    >
                      {hijriText}
                    </span>
                  </div>
                </div>
              </div>

              {/* Pills: Sunrise, Sunset, Weather */}
              <div className="flex items-center gap-[10px] shrink-0">
                {/* Sunrise Pill with custom vector icon */}
                <div
                  data-weather-surface="header-pill"
                  data-weather-surface-id="header-sunrise"
                  style={{ minWidth: '142px', height: '48px', borderRadius: isTheme5BotanicalActive ? '14px' : '11px', ...cardBgStyle }}
                  className="border px-[8px] py-[4px] flex items-center justify-between gap-[9px] shadow-md"
                >
                  <div
                    style={
                      isTheme5BotanicalActive
                        ? {
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: 'linear-gradient(145deg, rgba(247, 170, 3, 0.24) 0%, rgba(16, 18, 10, 0.85) 100%)',
                            borderColor: 'rgba(247, 170, 3, 0.42)',
                          }
                        : { width: '36px', height: '36px', borderRadius: '9px' }
                    }
                    className={`border flex items-center justify-center shrink-0 ${
                      isTheme5BotanicalActive ? '' : 'bg-gradient-to-br from-amber-500/25 to-[#151D0B] border-amber-400/40'
                    }`}
                  >
                    <SunriseIcon className="w-[24px] h-[24px]" />
                  </div>
                  <div className="flex flex-col justify-center text-left flex-1 min-w-0 pr-[2px]">
                    {activeAppleTheme ? (
                      <span
                        data-testid="tv-sunrise-label"
                        style={{ color: activeAppleTheme.accentGold }}
                        className="text-[16px] leading-[1.15] font-extrabold tracking-wide whitespace-nowrap"
                      >
                        तुलू
                      </span>
                    ) : (
                      <span style={{ color: activeTheme.accentSoft }} className="text-[16px] leading-[1.15] text-[#FFE27A] font-extrabold tracking-wide whitespace-nowrap">
                        तुलू
                      </span>
                    )}
                    <span style={{ color: appleTextMain }} className="font-bold text-[18.5px] leading-[1.05] android-num whitespace-nowrap flex items-baseline gap-[3px]">
                      <span>{fmt12(config.sunrise).time}</span>
                      <span style={{ color: appleTextMuted }} className="text-[11.5px] font-bold font-sans">{fmt12(config.sunrise).period}</span>
                    </span>
                  </div>
                </div>

                {/* Sunset Pill with custom vector icon */}
                <div
                  data-weather-surface="header-pill"
                  data-weather-surface-id="header-sunset"
                  style={{ minWidth: '142px', height: '48px', borderRadius: isTheme5BotanicalActive ? '14px' : '11px', ...cardBgStyle }}
                  className="border px-[8px] py-[4px] flex items-center justify-between gap-[9px] shadow-md"
                >
                  <div
                    style={
                      isTheme5BotanicalActive
                        ? {
                            width: '36px',
                            height: '36px',
                            borderRadius: '10px',
                            background: 'linear-gradient(145deg, rgba(249, 115, 22, 0.24) 0%, rgba(20, 12, 8, 0.85) 100%)',
                            borderColor: 'rgba(249, 115, 22, 0.42)',
                          }
                        : { width: '36px', height: '36px', borderRadius: '9px' }
                    }
                    className={`border flex items-center justify-center shrink-0 ${
                      isTheme5BotanicalActive ? '' : 'bg-gradient-to-br from-orange-500/25 to-[#1F120A] border-orange-400/40'
                    }`}
                  >
                    <SunsetIcon className="w-[24px] h-[24px]" />
                  </div>
                  <div className="flex flex-col justify-center text-left flex-1 min-w-0 pr-[2px]">
                    {activeAppleTheme ? (
                      <span
                        data-testid="tv-sunset-label"
                        style={{ color: activeAppleTheme.accentGold }}
                        className="text-[16px] leading-[1.15] font-extrabold tracking-wide whitespace-nowrap"
                      >
                        ग़ुरूब
                      </span>
                    ) : (
                      <span style={{ color: activeTheme.accentSoft }} className="text-[16px] leading-[1.15] text-[#FFE27A] font-extrabold tracking-wide whitespace-nowrap">
                        ग़ुरूब
                      </span>
                    )}
                    <span style={{ color: appleTextMain }} className="font-bold text-[18.5px] leading-[1.05] android-num whitespace-nowrap flex items-baseline gap-[3px]">
                      <span>{fmt12(config.sunset).time}</span>
                      <span style={{ color: appleTextMuted }} className="text-[11.5px] font-bold font-sans">{fmt12(config.sunset).period}</span>
                    </span>
                  </div>
                </div>

                {/* Weather Pill with real Google Weather API data */}
                <div
                  data-testid="tv-weather-pill"
                  data-weather-surface="header-pill"
                  data-weather-surface-id="header-weather"
                  data-weather-source={weatherData?.source || 'pending'}
                  style={{ minWidth: '132px', height: '48px', borderRadius: isTheme5BotanicalActive ? '14px' : '11px', ...cardBgStyle }}
                  className="border px-[10px] flex items-center justify-center gap-[9px] shadow-md"
                  title={
                    weatherData
                      ? `${weatherData.conditionText ? `${weatherData.conditionText} • ` : ''}Humidity: ${weatherData.humidity}% | Feels like: ${weatherData.apparentTemp}°C | Wind: ${weatherData.windSpeed} km/h`
                      : undefined
                  }
                >
                  <div className="flex items-center justify-center text-[23px] leading-none shrink-0">
                    {displayedWeatherIcon}
                  </div>
                  {activeAppleTheme ? (
                    <div style={{ color: appleTextMain }} className="font-bold text-[18px] android-num flex items-baseline gap-0.5">
                      <span>{displayedTempC}</span>
                      <span style={{ color: appleTextMuted }} className="text-[11px] font-semibold font-sans">°C</span>
                    </div>
                  ) : (
                    <div className="text-white font-bold text-[18px] android-num flex items-baseline gap-0.5">
                      <span>{displayedTempC}</span>
                      <span style={{ color: activeTheme.secondaryText }} className="text-[11px] font-semibold font-sans">°C</span>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Middle Row: Left Card (Jumu'ah + Current Prayer Start/End), Center Clock, Right Card (Permanent Sehri & Iftar) + Inline Ambient Card */}
            <div
              style={{
                height: '210px',
              }}
              className="w-full flex items-stretch shrink-0 relative rounded-[20px]"
            >
              {/* Normal 3-column middle row (smoothly recedes when Ambient Card opens inline) */}
              <div
                data-weather-surface-occluded={ambientSnapshot.isStageOpen ? 'true' : 'false'}
                style={{ gap: '9px' }}
                className={`w-full h-full flex items-stretch tv-middle-row-cards ${
                  ambientSnapshot.isStageOpen
                    ? 'opacity-0 scale-[0.94] pointer-events-none'
                    : 'opacity-100 scale-100 pointer-events-auto'
                }`}
              >
              {/* LEFT CARD: Constant Jumu'ah (Top) + Transitioning Current Prayer Start/End & Special Slides (Bottom) */}
              <div
                data-testid="tv-left-jumuah-card"
                style={{ width: '198px', padding: '13px 0' }}
                className="flex flex-col shrink-0 relative"
              >
                {isJumahActiveFriday && (nxtIndex === 1 || curIndex === 1) && (
                  <div
                    style={
                      activeAppleTheme
                        ? {
                            borderRadius: '8px',
                            top: '13px',
                            transform: 'translate(-50%, -50%)',
                            padding: '3px 16px',
                            ...(isTvWhiteTextActive
                              ? resolveWhiteTextPillSurface(
                                  nxtIndex === 1
                                    ? activeAppleTheme.nextBorder
                                    : activeAppleTheme.accentEmerald,
                                  activeAppleTheme.badgeTextDark
                                )
                              : {
                                  backgroundColor:
                                    nxtIndex === 1
                                      ? activeAppleTheme.nextBorder
                                      : activeAppleTheme.accentEmerald,
                                  borderColor: 'transparent',
                                  color: activeAppleTheme.badgeTextDark,
                                }),
                          }
                        : {
                            borderRadius: '8px',
                            top: '13px',
                            transform: 'translate(-50%, -50%)',
                            padding: '3px 16px',
                            backgroundColor: activeTheme.badgeBg,
                            borderColor:
                              nxtIndex === 1
                                ? horizonSpec
                                  ? horizonSpec.highlightBorder
                                  : activeTheme.accentPrimary
                                : horizonSpec
                                ? horizonSpec.cardPalette.currentBorderColor
                                : 'rgba(47, 230, 161, 0.65)',
                            color: '#FFFFFF',
                          }
                    }
                    className={`absolute left-1/2 border text-[11px] z-20 whitespace-nowrap shadow-md flex items-center gap-1.5 ${
                      activeAppleTheme ? 'font-extrabold' : 'font-semibold'
                    }`}
                  >
                    {!activeAppleTheme && nxtIndex !== 1 && (
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#2FE6A1]/85 shrink-0" />
                    )}
                    <span>{nxtIndex === 1 ? (isEn ? 'NEXT' : 'अगली') : isEn ? 'CURRENT' : 'मौजूदा'}</span>
                  </div>
                )}
                <div
                  data-weather-surface="side-card"
                  data-weather-surface-id="left-jumuah"
                  data-weather-has-badge={
                    isJumahActiveFriday && (nxtIndex === 1 || curIndex === 1) ? 'true' : undefined
                  }
                  data-weather-badge-width="76"
                  data-prayer-state={
                    isJumahActiveFriday && nxtIndex === 1
                      ? 'next'
                      : isJumahActiveFriday && curIndex === 1
                      ? 'current'
                      : 'idle'
                  }
                  style={{
                    borderRadius: isTheme5BotanicalActive ? '20px' : '17px',
                    ...(isJumahActiveFriday && nxtIndex === 1
                      ? nextCardBgStyle
                      : isJumahActiveFriday && curIndex === 1
                      ? currentCardBgStyle
                      : cardBgStyle),
                  }}
                  className={`w-full h-full px-2.5 py-2 flex flex-col justify-between shadow-lg relative overflow-hidden transition-colors duration-500 ${
                    (isJumahActiveFriday && nxtIndex === 1) ||
                    (activeAppleTheme && isJumahActiveFriday && curIndex === 1)
                      ? 'border-2'
                      : 'border'
                  }`}
                >
                  {/* Top Half: Constant Jumu'ah (Adhan & Jamaat — never transitions) */}
                  <div
                    data-testid="tv-left-jumuah-constant"
                    className="w-full h-[76px] shrink-0 flex flex-col justify-between"
                  >
                    <div className="text-center w-full shrink-0">
                      <div
                        style={{
                          color: isTheme5BotanicalActive
                            ? BOTANICAL_VELVET_PALETTE.accentLime
                            : activeLiquidTheme
                            ? activeLiquidTheme.accentGold
                            : horizonSpec && isJumahActiveFriday && nxtIndex === 1
                            ? horizonSpec.highlightAccent
                            : isJumahActiveFriday && nxtIndex === 1
                            ? activeTheme.accentPrimary
                            : appleTextMain,
                        }}
                        className="font-bold leading-tight flex items-center justify-center gap-1.5 text-[18px]"
                      >
                        <span className="truncate">
                          {isEn ? "JUMU'AH" : config.jumah.name === 'जुमा' ? 'जुम्मा' : config.jumah.name}
                        </span>
                        {isFriday && (
                          <span
                            style={
                              isTvWhiteTextActive
                                ? {
                                    ...resolveWhiteTextPillSurface(
                                      activeTheme.accentPrimary,
                                      activeAppleTheme ? activeAppleTheme.badgeTextDark : activeTheme.badgeBg
                                    ),
                                    borderWidth: '1px',
                                    borderStyle: 'solid',
                                  }
                                : {
                                    backgroundColor: activeTheme.accentPrimary,
                                    color: activeAppleTheme ? activeAppleTheme.badgeTextDark : '#000000',
                                  }
                            }
                            className="text-[8.5px] px-1.5 py-[1px] rounded font-black shrink-0"
                          >
                            {isEn ? 'TODAY' : 'आज'}
                          </span>
                        )}
                      </div>
                      <div
                        style={{
                          backgroundColor:
                            horizonSpec && isJumahActiveFriday && nxtIndex === 1
                              ? horizonSpec.highlightRule
                              : appleDividerColor,
                        }}
                        className="w-full h-[1px] mt-0.5"
                      />
                    </div>

                    <div className="flex-1 grid grid-cols-2 gap-1 w-full items-center text-center pt-0.5">
                      <div className="flex flex-col items-center justify-center min-w-0">
                        <span
                          style={{
                            color:
                              horizonSpec && isJumahActiveFriday && nxtIndex === 1
                                ? horizonSpec.highlightTextSoft
                                : appleTextMuted,
                          }}
                          className="text-[11px] font-semibold leading-none mb-0.5"
                        >
                          {isEn ? 'ATHAN' : 'अज़ान'}
                        </span>
                        <div
                          style={{
                            color:
                              horizonSpec && isJumahActiveFriday && nxtIndex === 1
                                ? horizonSpec.highlightText
                                : appleTextMain,
                          }}
                          className="font-bold text-[19px] leading-tight android-num whitespace-nowrap"
                        >
                          {fmt12(config.jumah.adhan).time}
                          <span className="text-[9.5px] ml-0.5 font-semibold opacity-90 font-sans">
                            {fmt12(config.jumah.adhan).period}
                          </span>
                        </div>
                      </div>

                      <div className="flex flex-col items-center justify-center min-w-0">
                        <span
                          style={{
                            color:
                              horizonSpec && isJumahActiveFriday && nxtIndex === 1
                                ? horizonSpec.highlightTextSoft
                                : appleTextMuted,
                          }}
                          className="text-[11px] font-semibold leading-none mb-0.5"
                        >
                          {isEn ? "JAMA'AT" : 'जमात'}
                        </span>
                        <div
                          style={{
                            color: isTheme5BotanicalActive
                              ? BOTANICAL_VELVET_PALETTE.accentLime
                              : horizonSpec && isJumahActiveFriday && nxtIndex === 1
                              ? horizonSpec.highlightAccent
                              : activeTheme.accentPrimary,
                          }}
                          className="font-bold text-[19px] leading-tight android-num whitespace-nowrap"
                        >
                          {fmt12(config.jumah.jamaat).time}
                          <span className="text-[9.5px] ml-0.5 font-semibold opacity-90 font-sans">
                            {fmt12(config.jumah.jamaat).period}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Subtle Accent Divider separating Constant Jumu'ah and Transitioning Bottom Area */}
                  <div
                    style={{
                      backgroundColor:
                        horizonSpec && isJumahActiveFriday && nxtIndex === 1
                          ? horizonSpec.highlightRule
                          : activeAppleTheme
                          ? appleDividerColor
                          : activeTheme.accentPrimary,
                      opacity: activeAppleTheme || (horizonSpec && isJumahActiveFriday && nxtIndex === 1) ? 1 : 0.35,
                    }}
                    className="w-full h-[1px] my-1 shrink-0"
                  />

                  {/* Bottom Half: Transitioning Area ONLY (Current Prayer Start/End + Special/Ramadan Slides) */}
                  <div
                    data-testid="tv-left-prayer-window"
                    data-active-slide={leftBottomSlides[activeLeftBottomIdx]?.type ?? 'prayer_window'}
                    className="relative flex-1 w-full min-h-0 overflow-hidden"
                  >
                    {leftBottomSlides.map((slide, sIdx) => {
                      const total = leftBottomSlides.length;
                      const isCurrent = sIdx === activeLeftBottomIdx;
                      const isPrev = total > 1 && sIdx === (activeLeftBottomIdx - 1 + total) % total;

                      let slideTransform = 'translate3d(0, 14px, 0) scale(0.96)';
                      if (isCurrent) {
                        slideTransform = 'translate3d(0, 0px, 0) scale(1)';
                      } else if (isPrev) {
                        slideTransform = 'translate3d(0, -14px, 0) scale(0.96)';
                      }

                      return (
                        <div
                          key={slide.type}
                          style={{
                            opacity: isCurrent ? 1 : 0,
                            transform: slideTransform,
                            zIndex: isCurrent ? 10 : isPrev ? 5 : 1,
                          }}
                          className="tv-jumuah-slide absolute inset-0 w-full h-full flex flex-col justify-center gap-1.5 pointer-events-none"
                        >
                          {slide.type === 'prayer_window' ? (
                            <>
                              <div className="flex items-center justify-between gap-1 px-0.5 shrink-0">
                                <span
                                  style={{ color: activeLiquidTheme ? activeLiquidTheme.accentGold : appleTextMain }}
                                  className="font-bold text-[16px] leading-tight truncate"
                                >
                                  {slide.title}
                                </span>
                                {slide.badge && (
                                  <span
                                    style={
                                      activeLiquidTheme
                                        ? isTvWhiteTextActive
                                          ? resolveWhiteTextPillSurface(
                                              activeLiquidTheme.accentGold,
                                              activeLiquidTheme.badgeTextDark
                                            )
                                          : {
                                              backgroundColor: activeLiquidTheme.accentGold,
                                              borderColor: 'transparent',
                                              color: activeLiquidTheme.badgeTextDark,
                                            }
                                        : activeAppleTheme
                                        ? isTvWhiteTextActive
                                          ? resolveWhiteTextPillSurface(
                                              activeAppleTheme.accentEmerald,
                                              activeAppleTheme.badgeTextDark
                                            )
                                          : {
                                              backgroundColor: activeAppleTheme.accentEmerald,
                                              borderColor: 'transparent',
                                              color: activeAppleTheme.badgeTextDark,
                                            }
                                        : {
                                            backgroundColor: activeTheme.badgeBg,
                                            borderColor: activeTheme.accentPrimary,
                                            color: activeTheme.accentPrimary,
                                          }
                                    }
                                    className="border text-[9.5px] font-bold px-1.5 py-[1px] rounded-full leading-tight whitespace-nowrap shrink-0"
                                  >
                                    {activeLiquidTheme ? (isEn ? 'NEXT' : 'अगली') : slide.badge}
                                  </span>
                                )}
                              </div>

                              <div className="grid grid-cols-2 gap-1 w-full items-center text-center">
                                {slide.rows.map((row, rIdx) => (
                                  <div key={rIdx} className="flex flex-col items-center justify-center min-w-0">
                                    <span style={{ color: appleTextMuted }} className="text-[11px] font-semibold leading-none mb-0.5">
                                      {row.label}
                                    </span>
                                    <div
                                      style={{ color: rIdx === 1 ? activeTheme.accentSoft : appleTextMain }}
                                      className="font-bold text-[19.5px] leading-tight android-num whitespace-nowrap"
                                    >
                                      {row.val}
                                      {row.period && (
                                        <span className="text-[9.5px] ml-0.5 font-semibold opacity-90 font-sans">
                                          {row.period}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </>
                          ) : (
                            <div className="w-full h-full flex flex-col items-center justify-center text-center gap-1">
                              <div
                                style={{ color: activeAppleTheme ? activeAppleTheme.accentEmerald : slide.color }}
                                className="font-bold text-[14.5px] leading-tight truncate w-full px-0.5"
                              >
                                {slide.title}
                              </div>
                              {slide.rows.map((row, rIdx) => (
                                <div key={rIdx} className="flex flex-col items-center">
                                  <span style={{ color: appleTextMuted }} className="text-[11px] font-semibold leading-none mb-0.5">
                                    {row.label}
                                  </span>
                                  <div
                                    style={{ color: activeAppleTheme ? appleTextMain : slide.color }}
                                    className="font-bold text-[21px] leading-tight android-num whitespace-nowrap"
                                  >
                                    {row.val}
                                    {row.period && (
                                      <span className="text-[10px] ml-1 font-semibold opacity-90 font-sans">
                                        {row.period}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* CENTER CARD: Themes-3 Fused Stadium-to-Squircle Liquid Glass Capsule OR Standard Bezelless Clock + Wing */}
              {activeLiquidTheme ? (
                <AppleLiquidCenterCapsule
                  theme={activeLiquidTheme}
                  dialStyle={appleDialStyle}
                  date={istClock.istDate}
                  prayerName={isEn ? centerEvent.prayer.en : centerEvent.prayer.name}
                  eventTypeLabel={
                    centerEvent.type === 'ATHAN'
                      ? isEn
                        ? 'ATHAN'
                        : 'अज़ान'
                      : isEn
                      ? "JAMA'AT"
                      : 'जमात'
                  }
                  targetTime={fmt12(centerEvent.timeStr).time}
                  targetPeriod={fmt12(centerEvent.timeStr).period}
                  countdownHMS={formatSecondsToHMS(centerEvent.seconds)}
                  isEn={isEn}
                />
              ) : (
              <div
                data-testid="tv-center-clock-card"
                style={{
                  width: '510px',
                  height: '210px',
                }}
                className="shrink-0 relative flex items-center"
              >
                {/* Right Connected Wing Card (160px tall, visibly shorter than the 184px Sehri/Iftar side card, radially carved around the 202px clock so glass opacity never double-darkens) */}
                <div
                  data-testid="tv-center-countdown-wing"
                  data-weather-surface="center-wing"
                  data-weather-surface-id="center-wing"
                  style={{
                    left: '101px',
                    top: '25px',
                    right: 0,
                    height: '160px',
                    borderRadius: '0 32px 32px 0',
                    ...centerWingBgStyle,
                    borderWidth: activeAppleTheme ? '1.5px 1.5px 1.5px 0' : '1px 1px 1px 0',
                    maskImage:
                      'radial-gradient(circle 100.5px at 0px 80px, transparent 0, transparent 100.5px, #000 101px)',
                    WebkitMaskImage:
                      'radial-gradient(circle 100.5px at 0px 80px, transparent 0, transparent 100.5px, #000 101px)',
                    paddingLeft: '109px',
                    paddingRight: '8px',
                  }}
                  className="absolute z-[1] border-t border-r border-b flex flex-col items-center justify-center text-center shadow-xl"
                >
                  {/* Row 1: Crescent Icon + Bold Prayer Name + Jamaat/Athan Pill Badge */}
                  <div className="flex items-center justify-center gap-2 max-w-full">
                    <svg
                      width="19"
                      height="19"
                      viewBox="0 0 24 24"
                      fill="none"
                      aria-hidden="true"
                      className="shrink-0"
                    >
                      <path
                        d="M19.2 14.8A7.8 7.8 0 0 1 9.2 4.8a8.2 8.2 0 1 0 10 10Z"
                        fill={activeTheme.accentPrimary}
                      />
                      <circle cx="17.5" cy="6.5" r="1.45" fill={activeTheme.accentPrimary} />
                    </svg>
                    <span
                      style={{
                        fontSize: isEn ? '24px' : '30px',
                        lineHeight: isEn ? '26px' : '32px',
                        color: appleTextMain,
                      }}
                      className="font-extrabold tracking-tight whitespace-nowrap"
                    >
                      {isEn ? centerEvent.prayer.en : centerEvent.prayer.name}
                    </span>
                    <span
                      data-testid="tv-center-prayer-badge"
                      style={
                        isTheme5BotanicalActive
                          ? {
                              color: 'rgba(245, 232, 200, 0.90)',
                              backgroundColor: 'rgba(255, 255, 255, 0.08)',
                              borderColor: 'rgba(255, 255, 255, 0.24)',
                            }
                          : activeAppleTheme
                          ? {
                              color: activeAppleTheme.accentGold,
                              backgroundColor: isAppleLight
                                ? 'rgba(180, 83, 9, 0.10)'
                                : 'rgba(255, 255, 255, 0.06)',
                              borderColor: activeAppleTheme.centerBorder,
                            }
                          : {
                              color: activeTheme.accentPrimary,
                              backgroundColor: 'rgba(255, 255, 255, 0.09)',
                              borderColor: 'rgba(255, 255, 255, 0.22)',
                            }
                      }
                      className="px-2.5 py-[3px] rounded-full border text-[11.5px] leading-[14px] font-bold tracking-wide uppercase whitespace-nowrap shrink-0"
                    >
                      {centerEvent.type === 'ATHAN'
                        ? isEn
                          ? 'ATHAN'
                          : 'अज़ान'
                        : isEn
                        ? "JAMA'AT"
                        : 'जमात'}
                    </span>
                  </div>

                  {/* Row 2: Target Prayer Time (05:30 AM) */}
                  <div
                    style={{ color: appleTextMuted, height: '21px' }}
                    className="mt-1 flex items-baseline justify-center leading-none overflow-visible"
                  >
                    <span
                      style={{
                        color: activeAppleTheme ? appleTextMain : '#FFFFFF',
                        transform: 'translate3d(0, 5px, 0)',
                      }}
                      className="font-bold text-[26px] leading-none android-num tracking-tight"
                    >
                      {fmt12(centerEvent.timeStr).time}
                    </span>
                    <span
                      style={{
                        color: activeAppleTheme ? appleTextMuted : '#D5E3DD',
                        transform: 'translate3d(0, 5px, 0)',
                      }}
                      className="text-[15px] leading-none font-semibold ml-1.5 uppercase tracking-wide"
                    >
                      {fmt12(centerEvent.timeStr).period}
                    </span>
                  </div>

                  {/* Row 3: Extra-Large Live Countdown Timer (HH:MM:SS) with generous line-height and zero paint clipping */}
                  <div
                    data-testid="tv-center-countdown-digits"
                    style={{
                      fontSize: '62px',
                      lineHeight: '1.18',
                      paddingTop: '4px',
                      paddingBottom: '2px',
                      letterSpacing: '-0.03em',
                      color: isTheme5BotanicalActive
                        ? BOTANICAL_VELVET_PALETTE.accentAmber
                        : activeTheme.accentPrimary,
                      textShadow: isTheme5BotanicalActive
                        ? '0 4px 18px rgba(0, 0, 0, 0.68), 0 0 24px rgba(247, 170, 3, 0.34)'
                        : isAppleLight
                        ? 'none'
                        : '0 3px 18px rgba(0, 0, 0, 0.45)',
                      overflow: 'visible',
                      contain: 'layout style',
                      transform: 'translate3d(0, 7px, 0)',
                    }}
                    className="mt-0.5 w-full text-center font-black android-num whitespace-nowrap"
                  >
                    {formatSecondsToHMS(centerEvent.seconds)}
                  </div>
                </div>

                {/* Left Large Bezelless Circular Clock (202x202, 4% smaller than 210px, zero outer bezel or double border) */}
                <div
                  data-testid="tv-center-clock-bezel"
                  data-weather-surface="center-clock"
                  data-weather-surface-id="center-clock"
                  data-weather-shape="circle"
                  style={{
                    width: '202px',
                    height: '202px',
                    borderRadius: '9999px',
                    boxShadow: '0 8px 24px rgba(0, 0, 0, 0.48)',
                    transform: 'translateZ(0)',
                  }}
                  className="relative z-[2] shrink-0 rounded-full overflow-hidden flex items-center justify-center"
                >
                  {themeOptions.clockStyle === 'classic-gold' && !horizonSpec ? (
                    <AnalogClockCanvas simulatedDate={istClock.istDate} palette={activeTheme.clock} />
                  ) : (
                    <PackAnalogClock
                      date={istClock.istDate}
                      size={212}
                      className="shrink-0 block"
                    />
                  )}
                </div>
              </div>
              )}

              {/* RIGHT CARD: Permanent Sehri & Iftar Card (Automatic / Ramadan Manual Mode by date, independent of active prayer) */}
              <div
                data-testid="tv-sehri-iftar-card"
                data-sehri-mode={dailySehriIftar.mode}
                data-sehri-missing={dailySehriIftar.missingManualEntry ? 'true' : 'false'}
                style={{ width: '198px', padding: '13px 0' }}
                className="flex flex-col shrink-0 relative"
              >
                {/* Ramadan Badge */}
                {dailySehriIftar.isRamadan && (
                  <div
                    style={{ borderRadius: '8px', top: '13px', transform: 'translate(-50%, -50%)', padding: '3px 14px', backgroundColor: activeTheme.badgeBg, ...(dailySehriIftar.missingManualEntry ? {} : { borderColor: activeTheme.accentPrimary, color: activeTheme.accentPrimary }) }}
                    className={`absolute left-1/2 border text-[10.5px] font-bold z-20 whitespace-nowrap shadow-md ${dailySehriIftar.missingManualEntry ? 'border-red-400 text-red-300' : ''}`}
                  >
                    {dailySehriIftar.missingManualEntry
                      ? isEn ? `DAY ${dailySehriIftar.rozaDay ?? '-'} • MISSING` : `दिन ${dailySehriIftar.rozaDay ?? '-'} • अधूरा`
                      : dailySehriIftar.rozaDay != null
                      ? isEn ? `RAMADAN • DAY ${dailySehriIftar.rozaDay}` : `रमज़ान • ${formatHindiRoza(dailySehriIftar.rozaDay)}`
                      : isEn ? 'RAMADAN' : 'रमज़ान'}
                  </div>
                )}

                <div
                  data-weather-surface="side-card"
                  data-weather-surface-id="right-sehri-iftar"
                  data-weather-has-badge={dailySehriIftar.isRamadan ? 'true' : undefined}
                  data-weather-badge-width="112"
                  style={{
                    borderRadius: isTheme5BotanicalActive ? '20px' : '17px',
                    ...(activeAppleTheme && !activeLiquidTheme ? currentCardBgStyle : cardBgStyle),
                    borderColor: dailySehriIftar.missingManualEntry
                      ? 'rgba(248, 113, 113, 0.8)'
                      : isTheme5BotanicalActive
                      ? BOTANICAL_VELVET_PALETTE.cardBorder
                      : activeLiquidTheme
                      ? activeLiquidTheme.cardBorder
                      : activeAppleTheme
                      ? activeAppleTheme.activeBorder
                      : activeTheme.sehriCardBorder,
                  }}
                  className={`w-full h-full ${activeAppleTheme && !activeLiquidTheme ? 'border-2' : 'border'} px-3 ${dailySehriIftar.isRamadan ? 'pt-3.5 pb-2' : 'py-2.5'} flex flex-col items-center justify-between shadow-lg`}
                >
                  <div className="text-center w-full">
                    <div
                      style={{
                        color: isTheme5BotanicalActive
                          ? BOTANICAL_VELVET_PALETTE.accentLime
                          : activeLiquidTheme
                          ? activeLiquidTheme.accentGold
                          : activeAppleTheme
                          ? activeAppleTheme.accentEmerald
                          : activeTheme.accentPrimary,
                      }}
                      className="font-bold text-[21px] leading-tight tracking-wide whitespace-nowrap"
                    >
                      {isEn ? 'SEHRI & IFTAR' : 'सेहरी व इफ़्तार'}
                    </div>
                    <div
                      style={{
                        backgroundColor: activeAppleTheme ? appleDividerColor : activeTheme.accentPrimary,
                        opacity: activeAppleTheme ? 1 : 0.3,
                      }}
                      className="w-full h-[1px] mt-1"
                    />
                  </div>

                  <div className="flex-1 flex flex-col justify-around py-1 w-full text-center">
                    <div className="flex flex-col items-center">
                      <span
                        style={{ color: activeAppleTheme ? appleTextMuted : '#E4EBE7' }}
                        className="text-[14px] font-bold tracking-wider uppercase"
                      >
                        {isEn ? 'SEHRI END' : 'सेहरी आख़िरी'}
                      </span>
                      <div style={{ color: appleTextMain }} className="font-semibold text-[34px] leading-none android-num">
                        {dailySehriIftar.sehriEnd ? (
                          <>
                            {fmt12(dailySehriIftar.sehriEnd).time}
                            <span className="text-[13px] ml-1 font-normal opacity-90 font-sans">
                              {fmt12(dailySehriIftar.sehriEnd).period}
                            </span>
                          </>
                        ) : (
                          <span className="text-red-300 text-[28px]">--:--</span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-col items-center">
                      <span
                        style={{
                          color: isTheme5BotanicalActive
                            ? BOTANICAL_VELVET_PALETTE.accentLime
                            : activeAppleTheme
                            ? appleTextMuted
                            : activeTheme.accentSoft,
                        }}
                        className="text-[14px] font-bold tracking-wider uppercase"
                      >
                        {isEn ? 'IFTAR' : 'इफ़्तार'}
                      </span>
                      <div
                        style={{
                          color: isTheme5BotanicalActive
                            ? BOTANICAL_VELVET_PALETTE.accentLime
                            : activeLiquidTheme
                            ? activeLiquidTheme.accentGold
                            : activeAppleTheme
                            ? appleTextMain
                            : activeTheme.accentPrimary,
                        }}
                        className="font-semibold text-[34px] leading-none android-num"
                      >
                        {dailySehriIftar.iftar ? (
                          <>
                            {fmt12(dailySehriIftar.iftar).time}
                            <span
                              style={{
                                color: isTheme5BotanicalActive
                                  ? BOTANICAL_VELVET_PALETTE.accentLime
                                  : activeLiquidTheme
                                  ? activeLiquidTheme.accentGold
                                  : activeAppleTheme
                                  ? appleTextMuted
                                  : activeTheme.accentSoft,
                              }}
                              className="text-[13px] ml-1 font-normal opacity-90 font-sans"
                            >
                              {fmt12(dailySehriIftar.iftar).period}
                            </span>
                          </>
                        ) : (
                          <span className="text-red-300 text-[28px]">--:--</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              </div>

              {sharedAmbientOverlayNode}
            </div>

            {/* Bottom Row: 5 Daily Prayers (Fajr, Dhuhr, Asr, Maghrib, Isha) */}
            <div
              style={{ height: '200px', gap: '11px' }}
              className="w-full flex items-stretch shrink-0 relative"
            >
              {prayers.map((p, idx) => {
                const isCur = idx === curIndex;
                const isNxt = idx === nxtIndex;
                // On Friday, Dhuhr is replaced by Jumu'ah (Jumu'ah card on the left is highlighted instead)
                const isDhuhrFriday = isJumahActiveFriday && idx === 1;
                const effectiveNxt = isDhuhrFriday ? false : isNxt;
                const effectiveCur = isDhuhrFriday ? false : isCur;
                const isHorizonNext = Boolean(horizonSpec && effectiveNxt);
                const fg =
                  isHorizonNext && horizonSpec
                    ? horizonSpec.highlightAccent
                    : isTheme5BotanicalActive && effectiveNxt
                    ? BOTANICAL_VELVET_PALETTE.accentLime
                    : effectiveNxt
                    ? activeTheme.accentPrimary
                    : appleTextMain;
                const cardLabelColor =
                  isHorizonNext && horizonSpec
                    ? horizonSpec.highlightTextSoft
                    : activeAppleTheme
                    ? appleTextMuted
                    : '#E4EBE7';
                const cardTimeColor =
                  isHorizonNext && horizonSpec ? horizonSpec.highlightText : appleTextMain;
                const cardRuleColor =
                  isHorizonNext && horizonSpec ? horizonSpec.highlightRule : appleDividerColor;
                const tagText = effectiveNxt
                  ? isEn
                    ? 'NEXT'
                    : 'अगली'
                  : effectiveCur
                  ? isEn
                    ? 'CURRENT'
                    : 'मौजूदा'
                  : null;
                const isCurrentBadge = effectiveCur && !effectiveNxt;

                return (
                  <div
                    key={p.en}
                    data-testid={`tv-prayer-card-${p.en.toLowerCase()}`}
                    data-prayer-state={effectiveNxt ? 'next' : effectiveCur ? 'current' : 'idle'}
                    style={{ width: '176px' }}
                    className="h-full flex flex-col shrink-0 relative"
                  >
                    {/* Tag badge */}
                    {tagText && (() => {
                      const horizonBadge = horizonSpec
                        ? resolveHorizonPrayerBadgeStyle(horizonSpec.variant, isCurrentBadge)
                        : null;
                      return (
                        <div
                          style={
                            isTheme5BotanicalActive
                              ? {
                                  borderRadius: '8px',
                                  top: 0,
                                  transform: 'translate(-50%, -50%)',
                                  padding: '3px 16px',
                                  backgroundColor: isCurrentBadge
                                    ? 'rgba(6, 20, 15, 0.90)'
                                    : BOTANICAL_VELVET_PALETTE.accentLime,
                                  borderColor: isCurrentBadge
                                    ? BOTANICAL_VELVET_PALETTE.currentCardBorder
                                    : 'rgba(210, 255, 140, 0.55)',
                                  color: isCurrentBadge
                                    ? BOTANICAL_VELVET_PALETTE.accentSageMint
                                    : BOTANICAL_VELVET_PALETTE.badgeDarkText,
                                }
                              : activeAppleTheme
                              ? {
                                  borderRadius: '8px',
                                  top: 0,
                                  transform: 'translate(-50%, -50%)',
                                  padding: '3px 16px',
                                  ...(isTvWhiteTextActive
                                    ? resolveWhiteTextPillSurface(
                                        isCurrentBadge
                                          ? activeAppleTheme.accentEmerald
                                          : activeLiquidTheme
                                          ? activeLiquidTheme.accentGold
                                          : activeAppleTheme.nextBorder,
                                        activeAppleTheme.badgeTextDark
                                      )
                                    : {
                                        backgroundColor: isCurrentBadge
                                          ? activeAppleTheme.accentEmerald
                                          : activeLiquidTheme
                                          ? activeLiquidTheme.accentGold
                                          : activeAppleTheme.nextBorder,
                                        borderColor: 'transparent',
                                        color: activeAppleTheme.badgeTextDark,
                                      }),
                                }
                              : horizonBadge
                              ? {
                                  borderRadius: '8px',
                                  top: 0,
                                  transform: 'translate(-50%, -50%)',
                                  padding: '3px 16px',
                                  background: horizonBadge.background,
                                  borderColor: horizonBadge.borderColor,
                                  color: horizonBadge.color,
                                  boxShadow: horizonBadge.boxShadow,
                                }
                              : {
                                  borderRadius: '8px',
                                  top: 0,
                                  transform: 'translate(-50%, -50%)',
                                  padding: '3px 16px',
                                  backgroundColor: activeTheme.badgeBg,
                                  borderColor: isCurrentBadge
                                    ? 'rgba(47, 230, 161, 0.65)'
                                    : activeTheme.accentPrimary,
                                  color: '#FFFFFF',
                                }
                          }
                          className={`absolute left-1/2 border text-[11px] z-20 whitespace-nowrap shadow-md flex items-center gap-1.5 ${
                            activeAppleTheme || horizonBadge || isTheme5BotanicalActive ? 'font-bold' : 'font-semibold'
                          }`}
                        >
                          {!activeAppleTheme && !isTheme5BotanicalActive && isCurrentBadge && (
                            <span
                              style={horizonBadge ? { backgroundColor: horizonBadge.dotColor } : undefined}
                              className={`inline-block w-1.5 h-1.5 rounded-full shrink-0 ${
                                horizonBadge ? '' : 'bg-[#2FE6A1]/85'
                              }`}
                            />
                          )}
                          <span>{tagText}</span>
                        </div>
                      );
                    })()}

                    <div
                      data-weather-surface="prayer-card"
                      data-weather-surface-id={`prayer-${p.en.toLowerCase()}`}
                      data-weather-has-badge={tagText ? 'true' : undefined}
                      data-weather-badge-width="76"
                      data-weather-highlight={effectiveNxt ? 'true' : undefined}
                      style={{
                        borderRadius: isTheme5BotanicalActive ? '20px' : '17px',
                        ...(effectiveNxt
                          ? nextCardBgStyle
                          : effectiveCur
                          ? currentCardBgStyle
                          : cardBgStyle),
                      }}
                      className={`w-full h-full px-3 py-2.5 flex flex-col items-center justify-between shadow-lg ${
                        effectiveNxt || ((activeAppleTheme || isTheme5BotanicalActive) && effectiveCur) ? 'border-2' : 'border'
                      }`}
                    >
                      <div className="text-center w-full">
                        <div style={{ color: fg }} className="font-bold text-[28px] leading-tight">
                          {isEn ? p.en : p.name}
                        </div>
                        <div style={{ backgroundColor: cardRuleColor }} className="w-full h-[1px] mt-1" />
                      </div>

                      <div className="flex-1 flex flex-col justify-around py-1 w-full text-center">
                        <div className="flex flex-col items-center">
                          <span
                            style={{ color: cardLabelColor }}
                            className="text-[15px] font-semibold"
                          >
                            {isEn ? 'ATHAN' : 'अज़ान'}
                          </span>
                          <div style={{ color: cardTimeColor }} className="font-semibold text-[35px] leading-none android-num">
                            {fmt12(p.adhan).time}
                            <span className="text-[13px] ml-1 font-normal opacity-90 font-sans">
                              {fmt12(p.adhan).period}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-col items-center">
                          <span
                            style={{ color: cardLabelColor }}
                            className="text-[15px] font-semibold"
                          >
                            {isEn ? "JAMA'AT" : 'जमात'}
                          </span>
                          <div style={{ color: fg }} className="font-semibold text-[35px] leading-none android-num">
                            {fmt12(p.jamaat).time}
                            <span className="text-[13px] ml-1 font-normal opacity-90 font-sans">
                              {fmt12(p.jamaat).period}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
              );
            })()}

            {/* Bottom News Ticker (Memoized & GPU-composited for zero-lag 60fps scrolling on Android TV) */}
            {config.annEnabled && (
              <BottomAnnouncementTicker
                text={config.annText}
                bgColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.tickerBg
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.tickerBg
                    : activeAppleTheme
                    ? activeAppleTheme.tickerBg
                    : horizonSpec
                    ? `rgba(${horizonSpec.cardPalette.cardRgb}, 0.80)`
                    : String(cardBgStyle.backgroundColor || `rgba(${activeTheme.cardRgb}, ${cardOpacity / 100})`)
                }
                bgImage={horizonSpec ? horizonSpec.glassBackground : undefined}
                labelBgColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.accentLime
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.sunGold
                    : activeAppleTheme
                    ? isTvWhiteTextActive
                      ? activeAppleTheme.badgeTextDark
                      : activeAppleTheme.nextBorder
                    : activeTheme.tickerLabelBg
                }
                accentColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.badgeDarkText
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.badgeDarkText
                    : isTvWhiteTextActive
                    ? '#FFFFFF'
                    : activeAppleTheme
                    ? activeAppleTheme.badgeTextDark
                    : activeTheme.accentPrimary
                }
                labelBorderColor={
                  activeAppleTheme && isTvWhiteTextActive ? activeAppleTheme.nextBorder : undefined
                }
                solidLabelPill={Boolean(activeAppleTheme || isTheme5BotanicalActive || isTheme5MistyCanopyActive)}
                floatingPill={Boolean(activeLiquidTheme || isTheme5BotanicalActive || isTheme5MistyCanopyActive)}
                themeBadgeText={
                  activeLiquidTheme ? String(activeLiquidTheme.index + 1).padStart(2, '0') : undefined
                }
                borderColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.tickerBorder
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.tickerBorder
                    : activeTheme.cardBorder
                }
                isEn={isEn}
                speed={config.annSpeed ?? DEFAULT_ANN_SPEED}
                paused={!isMainScreen}
              />
            )}
          </div>


          {/* ============================================================== */}
          {/* 2. COUNTDOWN CLOCK PAGE (Always mounted with smooth crossfade) */}
          {/* ============================================================== */}
          <div
            data-testid="tv-countdown-page"
            data-tv-display-screen="countdown"
            data-weather-screen-active={isCountdownScreen ? 'true' : 'false'}
            data-countdown-theme-style={specialPagesTheme.countdownStyle}
            className={`w-full h-full absolute inset-0 flex flex-col justify-between px-[18px] pt-[14px] pb-[10px] tv-screen-layer ${
              isCountdownScreen
                ? 'opacity-100 visible z-20 pointer-events-auto'
                : 'opacity-0 invisible scale-[0.985] translate-y-[6px] z-10 pointer-events-none'
            }`}
          >
            {activeSpecialLiquidTheme ? (
              <AppleLiquidCountdownTakeover
                theme={activeSpecialLiquidTheme}
                masjidName={config.masjid}
                gregText={gregText}
                hijriText={hijriText}
                hijriColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.accentHijri
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.sunGold
                    : horizonSpec
                    ? islamicCalendarColor
                    : undefined
                }
                progressRingColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.countdownProgressRing
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.countdownProgressRing
                    : undefined
                }
                progressRingEndColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.countdownProgressRingEnd
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.countdownProgressRingEnd
                    : undefined
                }
                sunriseText={fmt12(config.sunrise).time}
                sunsetText={fmt12(config.sunset).time}
                weatherIcon={displayedWeatherIcon}
                tempC={displayedTempC}
                sunriseIconNode={<SunriseIcon className="w-[21px] h-[21px] shrink-0" />}
                sunsetIconNode={<SunsetIcon className="w-[21px] h-[21px] shrink-0" />}
                prayerLine1={
                  activeRamadanCountdown
                    ? activeRamadanCountdown.kind === 'SEHRI'
                      ? isEn
                        ? 'SEHRI'
                        : 'सेहरी'
                      : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                      ? isEn
                        ? 'IFTAR & MAGHRIB'
                        : 'इफ़्तार व मग़रिब'
                      : isEn
                      ? 'IFTAR'
                      : 'इफ़्तार'
                    : isEn
                    ? countdownTargetPrayer.en
                    : (countdownTargetPrayer.name || '').replace(/ज़ुहर/g, 'ज़ोहर')
                }
                prayerLine2={
                  activeRamadanCountdown
                    ? activeRamadanCountdown.kind === 'SEHRI'
                      ? isEn
                        ? 'ENDS'
                        : 'समाप्त'
                      : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                      ? isEn
                        ? 'ADHAN'
                        : 'अज़ान'
                      : isEn
                      ? 'TIME'
                      : 'वक़्त'
                    : isEn
                    ? countdownType
                    : countdownType === 'ATHAN'
                    ? 'अज़ान'
                    : 'जमात'
                }
                inWord={
                  isEn
                    ? 'IN'
                    : !activeRamadanCountdown || activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                    ? 'शुरू होने में'
                    : 'में'
                }
                ramadanBadgeTime={
                  activeRamadanCountdown
                    ? `${fmt12(activeRamadanCountdown.targetHHMM).time} ${fmt12(activeRamadanCountdown.targetHHMM).period}`
                    : null
                }
                ramadanBadgeEmoji={activeRamadanCountdown?.kind === 'SEHRI' ? '🌙' : '🌅'}
                ramadanRozaLabel={
                  activeRamadanCountdown?.rozaDay && activeRamadanCountdown.rozaDay >= 1
                    ? isEn
                      ? `Ramadan Day ${activeRamadanCountdown.rozaDay}`
                      : formatHindiRoza(activeRamadanCountdown.rozaDay)
                    : null
                }
                ramadanSecondaryLabel={
                  activeRamadanCountdown?.secondaryTimeHHMM
                    ? activeRamadanCountdown.secondaryKind === 'FAJR_ADHAN'
                      ? isEn
                        ? `Fajr Adhan: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                        : `फ़ज्र अज़ान: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                      : isEn
                      ? `Maghrib Jamaat: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                      : `मग़रिब जमात: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                    : null
                }
                countdownType={countdownType}
                secondsRemaining={isCountdownScreen ? countdownRemaining : countdownSpan}
                spanSeconds={countdownSpan}
                active={isCountdownScreen}
                localTimeStr={istClock.istDate.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}
                weatherCondition={weatherAnim.activeAnimation}
                theme5Phase={theme5DayPhase}
              />
            ) : horizonSpec ? (
              (() => {
                const demoCountdownPrayer =
                  !activeRamadanCountdown && demoPrayerIndex !== null && prayers[demoPrayerIndex]
                    ? prayers[demoPrayerIndex]
                    : countdownTargetPrayer;
                return (
                  <MasjidHorizonCountdownScreen
                    spec={horizonSpec}
                    masjidName={config.masjid}
                    gregText={gregText}
                    hijriText={hijriText}
                    hijriColor={islamicCalendarColor}
                    sunriseTime={fmt12(config.sunrise).time}
                    sunsetTime={fmt12(config.sunset).time}
                    sunriseIconNode={<SunriseIcon className="w-[21px] h-[21px] shrink-0" />}
                    sunsetIconNode={<SunsetIcon className="w-[21px] h-[21px] shrink-0" />}
                    weatherIcon={displayedWeatherIcon}
                    tempC={displayedTempC}
                    isEn={isEn}
                    countdownType={countdownType}
                    prayerNameHindi={demoCountdownPrayer.name || demoCountdownPrayer.en}
                    prayerNameEn={demoCountdownPrayer.en}
                    ramadanKind={activeRamadanCountdown?.kind ?? null}
                    ramadanTargetTime={
                      activeRamadanCountdown ? fmt12(activeRamadanCountdown.targetHHMM).time : null
                    }
                    ramadanTargetPeriod={
                      activeRamadanCountdown ? fmt12(activeRamadanCountdown.targetHHMM).period : null
                    }
                    ramadanSecondaryKind={activeRamadanCountdown?.secondaryKind ?? null}
                    ramadanSecondaryTime={
                      activeRamadanCountdown?.secondaryTimeHHMM
                        ? fmt12(activeRamadanCountdown.secondaryTimeHHMM).time
                        : null
                    }
                    ramadanSecondaryPeriod={
                      activeRamadanCountdown?.secondaryTimeHHMM
                        ? fmt12(activeRamadanCountdown.secondaryTimeHHMM).period
                        : null
                    }
                    ramadanRozaLabel={
                      activeRamadanCountdown?.rozaDay && activeRamadanCountdown.rozaDay >= 1
                        ? isEn
                          ? `Ramadan Day ${activeRamadanCountdown.rozaDay}`
                          : formatHindiRoza(activeRamadanCountdown.rozaDay)
                        : null
                    }
                    secondsRemaining={isCountdownScreen ? countdownRemaining : countdownSpan}
                    spanSeconds={countdownSpan}
                    active={isCountdownScreen}
                    localTimeStr={istClock.istDate.toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit',
                      hour12: true,
                    })}
                    weatherCondition={weatherAnim.activeAnimation}
                  />
                );
              })()
            ) : packThemeDef ? (
              (() => {
                const specialCardPalette = packThemeDef.cardPalette;
                const accentHex = activeAppleTheme
                  ? activeAppleTheme.accentGold
                  : specialCardPalette.accentColor;
                const cdLabelPalette = resolveClassicCountdownLabelPalette({
                  accentColor: accentHex,
                  emeraldColor: activeAppleTheme ? activeAppleTheme.accentEmerald : '#5EEAD4',
                  textMain: activeAppleTheme ? appleTextMain : '#FFFDF5',
                  isLight: Boolean(activeAppleTheme?.isLight),
                });
                const clampedCd = Math.max(0, Math.floor(countdownRemaining));
                const isHoursCd = clampedCd >= 3600;
                const primaryDigits = String(
                  isHoursCd ? Math.floor(clampedCd / 3600) : Math.floor(clampedCd / 60)
                ).padStart(2, '0');
                const secondaryDigits = String(
                  isHoursCd ? Math.floor((clampedCd % 3600) / 60) : clampedCd % 60
                ).padStart(2, '0');
                const primaryUnit = isHoursCd ? 'HR' : 'MIN';
                const secondaryUnit = isHoursCd ? 'MIN' : 'SEC';
                const isFinalMinCd = isCountdownScreen && clampedCd <= 60;
                const urgentAccent = isFinalMinCd ? '#FB7185' : accentHex;
                const localTimeStr = istClock.istDate.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                });
                const cdPillStyle: React.CSSProperties = activeAppleTheme
                  ? {
                      height: '36px',
                      borderRadius: '9px',
                      backgroundColor: activeAppleTheme.cardBg,
                      border: `1px solid ${activeAppleTheme.cardBorder}`,
                      color: appleTextMain,
                      overflow: 'hidden',
                    }
                  : {
                      height: '36px',
                      borderRadius: '9px',
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(6,22,36,0.46) 100%)',
                      border: '1px solid rgba(255,255,255,0.22)',
                      color: '#FFFFFF',
                      overflow: 'hidden',
                    };

                return (
                  <>
                    {/* Header */}
                    <div className="relative z-20 flex items-center justify-between shrink-0 h-[48px]">
                      <div className="flex items-center gap-[11px]">
                        <img
                          src={MASJID_LOGO_SVG_URI}
                          alt="Logo"
                          decoding="sync"
                          loading="eager"
                          className="h-[58px] w-auto aspect-[0.827] object-contain"
                        />
                        <div className="flex flex-col text-left">
                          <h1 style={{ fontSize: '18px', color: appleTextMain }} className="font-bold truncate max-w-[440px]">
                            {config.masjid}
                          </h1>
                          <div className="flex items-center gap-[6px] text-[11px] font-semibold">
                            <span style={{ color: activeAppleTheme ? appleTextMuted : '#CFD8D3' }}>{gregText}</span>
                            <span data-tv-hijri-accent="true" style={{ color: islamicCalendarColor }} className="font-semibold">
                              {hijriText}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-[8px]">
                        <div
                          data-weather-surface="header-pill"
                          data-weather-surface-id="countdown-pack-sunrise"
                          style={{ minWidth: '104px', ...cdPillStyle }}
                          className="px-2.5 flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
                        >
                          <SunriseIcon className="w-[21px] h-[21px] shrink-0" />
                          <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                            {fmt12(config.sunrise).time}
                          </span>
                        </div>
                        <div
                          data-weather-surface="header-pill"
                          data-weather-surface-id="countdown-pack-sunset"
                          style={{ minWidth: '104px', ...cdPillStyle }}
                          className="px-2.5 flex items-center justify-center gap-2 shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
                        >
                          <SunsetIcon className="w-[21px] h-[21px] shrink-0" />
                          <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                            {fmt12(config.sunset).time}
                          </span>
                        </div>
                        <div
                          data-weather-surface="header-pill"
                          data-weather-surface-id="countdown-pack-weather"
                          style={{ minWidth: '96px', ...cdPillStyle }}
                          className="px-2.5 flex items-center justify-center gap-1.5 shadow-[0_4px_16px_rgba(0,0,0,0.18)]"
                        >
                          <span className="text-[19px] leading-none shrink-0">{displayedWeatherIcon}</span>
                          <span className="android-num font-bold text-[16px] leading-none whitespace-nowrap">
                            {displayedTempC}°C
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Stage: Unified Left Prayer Label + Horological 454px Countdown Dial + Bottom-Left Digital Time */}
                    <div className="relative z-20 flex-1 flex items-center justify-center min-h-0">
                      {/* Left Side Label - Vertically centered, matching classic stacked layout across all themes */}
                      <div
                        style={{ top: 'calc(50% - 14px)' }}
                        className="absolute left-[26px] -translate-y-1/2 flex flex-col items-start text-left max-w-[232px]"
                        data-testid="tv-countdown-label"
                        data-countdown-kind={countdownType}
                      >
                        {activeRamadanCountdown ? (
                          <>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize:
                                  activeRamadanCountdown.kind === 'IFTAR_MAGHRIB' ? '26px' : '36px',
                                lineHeight:
                                  activeRamadanCountdown.kind === 'IFTAR_MAGHRIB' ? '1.18' : '1.16',
                                letterSpacing: isEn ? '0.04em' : '0.01em',
                                color: cdLabelPalette.prayerNameColor,
                                textShadow: cdLabelPalette.primaryShadow,
                              }}
                              className="font-black"
                            >
                              {activeRamadanCountdown.kind === 'SEHRI'
                                ? isEn
                                  ? 'SEHRI'
                                  : 'सेहरी'
                                : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                ? isEn
                                  ? 'IFTAR & MAGHRIB'
                                  : 'इफ़्तार व मग़रिब'
                                : isEn
                                ? 'IFTAR'
                                : 'इफ़्तार'}
                            </div>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize: isEn ? '23px' : '27px',
                                lineHeight: '1.22',
                                letterSpacing: isEn ? '0.09em' : '0.02em',
                                color: cdLabelPalette.prayerKindColor,
                                textShadow: cdLabelPalette.primaryShadow,
                              }}
                              className="font-extrabold mt-1"
                            >
                              {activeRamadanCountdown.kind === 'SEHRI'
                                ? isEn
                                  ? 'ENDS'
                                  : 'समाप्त'
                                : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                ? isEn
                                  ? 'ADHAN'
                                  : 'अज़ान'
                                : isEn
                                ? 'TIME'
                                : 'वक़्त'}
                            </div>
                            <div className="flex items-center gap-2.5 mt-2">
                              <span
                                data-tv-countdown-accent="true"
                                style={{
                                  fontSize:
                                    !isEn && activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                      ? '20px'
                                      : '22px',
                                  lineHeight: '1.28',
                                  letterSpacing: isEn ? '0.14em' : '0.015em',
                                  color: cdLabelPalette.leadInColor,
                                  textShadow: cdLabelPalette.secondaryShadow,
                                }}
                                className="font-extrabold whitespace-nowrap"
                              >
                                {isEn
                                  ? 'IN'
                                  : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                  ? 'शुरू होने में'
                                  : 'में'}
                              </span>
                              <div
                                style={{
                                  backgroundColor: cdLabelPalette.dotColor,
                                  boxShadow: `0 0 10px ${cdLabelPalette.dotGlow}`,
                                }}
                                className="w-[8px] h-[8px] rounded-full shrink-0"
                              />
                            </div>
                            <div
                              style={{ background: cdLabelPalette.ruleGradient }}
                              className="mt-2.5 w-[152px] h-[2px] rounded-full opacity-90"
                            />
                            <div className="mt-2.5 flex flex-col gap-1">
                              <div
                                data-weather-surface="header-pill"
                                data-weather-surface-id="countdown-pack-ramadan-badge"
                                style={{ borderRadius: '8px' }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#071812]/80 border border-amber-400/40 w-fit"
                              >
                                <span className="text-[12px] leading-none">
                                  {activeRamadanCountdown.kind === 'SEHRI' ? '🌙' : '🌅'}
                                </span>
                                <span className="text-[#FFF0A0] font-extrabold text-[13px] android-num">
                                  {fmt12(activeRamadanCountdown.targetHHMM).time}{' '}
                                  {fmt12(activeRamadanCountdown.targetHHMM).period}
                                </span>
                              </div>
                              {activeRamadanCountdown.rozaDay && activeRamadanCountdown.rozaDay >= 1 && (
                                <span className="text-[#9FF7D2] text-[12px] font-bold tracking-wide">
                                  {isEn
                                    ? `Ramadan Day ${activeRamadanCountdown.rozaDay}`
                                    : formatHindiRoza(activeRamadanCountdown.rozaDay)}
                                </span>
                              )}
                              {activeRamadanCountdown.secondaryTimeHHMM && (
                                <span className="text-[#D3DCD7] text-[11.5px] font-semibold">
                                  {activeRamadanCountdown.secondaryKind === 'FAJR_ADHAN'
                                    ? isEn
                                      ? `Fajr Adhan: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                                      : `फ़ज्र अज़ान: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                                    : isEn
                                    ? `Maghrib Jamaat: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                                    : `मग़रिब जमात: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize: isEn ? '36px' : '40px',
                                lineHeight: '1.16',
                                letterSpacing: isEn ? '0.04em' : '0.01em',
                                color: cdLabelPalette.prayerNameColor,
                                textShadow: cdLabelPalette.primaryShadow,
                              }}
                              className="font-black"
                            >
                              {isEn ? countdownTargetPrayer.en : (countdownTargetPrayer.name || '').replace(/ज़ुहर/g, 'ज़ोहर')}
                            </div>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize: isEn ? '23px' : '27px',
                                lineHeight: '1.22',
                                letterSpacing: isEn ? '0.10em' : '0.02em',
                                color: cdLabelPalette.prayerKindColor,
                                textShadow: cdLabelPalette.primaryShadow,
                              }}
                              className="font-extrabold mt-1"
                            >
                              {isEn ? countdownType : countdownType === 'ATHAN' ? 'अज़ान' : 'जमात'}
                            </div>
                            <div className="flex items-center gap-2.5 mt-2">
                              <span
                                data-tv-countdown-accent="true"
                                style={{
                                  fontSize: !isEn ? '20px' : '22px',
                                  lineHeight: '1.28',
                                  letterSpacing: isEn ? '0.15em' : '0.015em',
                                  color: cdLabelPalette.leadInColor,
                                  textShadow: cdLabelPalette.secondaryShadow,
                                }}
                                className="font-extrabold whitespace-nowrap"
                              >
                                {isEn ? 'IN' : 'शुरू होने में'}
                              </span>
                              <div
                                style={{
                                  backgroundColor: cdLabelPalette.dotColor,
                                  boxShadow: `0 0 10px ${cdLabelPalette.dotGlow}`,
                                }}
                                className="w-[8px] h-[8px] rounded-full shrink-0"
                              />
                            </div>
                            <div
                              style={{ background: cdLabelPalette.ruleGradient }}
                              className="mt-2.5 w-[152px] h-[2px] rounded-full opacity-90"
                            />
                          </>
                        )}
                      </div>

                      {/* Horological 454px Countdown Dial */}
                      <div
                        data-weather-surface="countdown-card"
                        data-weather-shape="circle"
                        data-weather-circle-inset="4"
                        data-weather-surface-id="countdown-pack-dial"
                        style={{
                          width: 454,
                          height: 454,
                        }}
                        className="relative flex items-center justify-center shrink-0"
                      >
                        <div
                          style={{
                            width: 436,
                            height: 436,
                            borderRadius: '50%',
                            overflow: 'hidden',
                            background:
                              'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.14) 0%, rgba(7,22,34,0.80) 48%, rgba(2,9,18,0.92) 100%)',
                            border: `1px solid ${
                              isFinalMinCd ? 'rgba(251,113,133,0.5)' : 'rgba(255,255,255,0.24)'
                            }`,
                            boxShadow: isFinalMinCd
                              ? '0 26px 64px rgba(0,0,0,0.68), 0 0 44px rgba(244,63,94,0.25), inset 0 1px 3px rgba(255,255,255,0.3)'
                              : '0 26px 64px rgba(0,0,0,0.62), inset 0 1px 3px rgba(255,255,255,0.3)',
                          }}
                          className="relative z-10 flex flex-col items-center justify-center select-none"
                        >
                          <LiquidHorizonDialEffect
                            weatherCondition={weatherAnim.activeAnimation}
                            secondsRemaining={isCountdownScreen ? countdownRemaining : countdownSpan}
                            spanSeconds={countdownSpan}
                            active={isCountdownScreen}
                            waterAccentColor={
                              activeAppleTheme
                                ? activeAppleTheme.accentEmerald
                                : specialCardPalette.accentColor
                            }
                            crestHighlightColor={accentHex}
                            isLight={Boolean(activeAppleTheme?.isLight)}
                            isFinalMin={isFinalMinCd}
                            sizePx={436}
                            bowlRadiusPx={204}
                            className="z-[1]"
                          />
                          <div
                            style={{
                              fontSize: 138,
                              lineHeight: 1.12,
                              fontWeight: 900,
                              letterSpacing: '-0.03em',
                              contain: 'layout paint',
                              transform: 'translateZ(0)',
                              textShadow: isFinalMinCd
                                ? '0 8px 32px rgba(244,63,94,0.42), 0 4px 16px rgba(0,0,0,0.65)'
                                : '0 8px 28px rgba(0,0,0,0.6)',
                            }}
                            className="relative z-10 flex items-center justify-center text-white android-num"
                          >
                            <span>{primaryDigits}</span>
                            <span
                              style={{
                                color: urgentAccent,
                                fontSize: 108,
                                lineHeight: 1,
                                margin: '0 4px',
                                transform: 'translateY(-6px)',
                              }}
                            >
                              :
                            </span>
                            <span>{secondaryDigits}</span>
                          </div>
                          <div
                            style={{ width: 276, marginTop: 12 }}
                            className="relative z-10 flex items-center justify-between"
                          >
                            {[primaryUnit, secondaryUnit].map((unit, uIdx) => (
                              <div
                                key={`${unit}-${uIdx}`}
                                style={{
                                  borderRadius: 10,
                                  padding: '5px 22px',
                                  border: `1px solid ${
                                    isFinalMinCd
                                      ? 'rgba(251,113,133,0.55)'
                                      : 'rgba(255,255,255,0.25)'
                                  }`,
                                  backgroundColor: isFinalMinCd
                                    ? 'rgba(159,18,57,0.48)'
                                    : 'rgba(255,255,255,0.10)',
                                  color: isFinalMinCd ? '#FECDD3' : accentHex,
                                  fontWeight: 900,
                                  fontSize: 17,
                                  letterSpacing: '0.2em',
                                }}
                              >
                                {unit}
                              </div>
                            ))}
                          </div>
                        </div>

                        <PackCountdownRing
                          secondsRemaining={isCountdownScreen ? countdownRemaining : countdownSpan}
                          spanSeconds={countdownSpan}
                          active={isCountdownScreen}
                          accentHex={accentHex}
                        />
                      </div>

                      {/* Bottom Left Digital Time */}
                      <div
                        style={{
                          position: 'absolute',
                          bottom: '2px',
                          left: '8px',
                          right: '24px',
                        }}
                        className="flex items-center justify-between"
                      >
                        <span
                          style={{ fontSize: '38px', lineHeight: '38px', color: appleTextMain }}
                          className="font-extrabold android-num"
                        >
                          {localTimeStr}
                        </span>
                      </div>
                    </div>
                  </>
                );
              })()
            ) : (
              <>
                {/* Header (Gold Dust Original) */}
                <div className="relative z-10 flex items-center justify-between shrink-0 h-[48px]">
                  <div className="flex items-center gap-[11px]">
                    <img
                      src={MASJID_LOGO_SVG_URI}
                      alt="Logo"
                      decoding="sync"
                      loading="eager"
                      className="h-[58px] w-auto aspect-[0.827] object-contain"
                    />
                    <div className="flex flex-col text-left">
                      <h1 style={{ fontSize: '18px' }} className="text-white font-bold truncate">
                        {config.masjid}
                      </h1>
                      <div className="flex items-center gap-[6px] text-[11px] font-semibold">
                        <span className="text-[#CFD8D3]">{gregText}</span>
                        <span data-tv-hijri-accent="true" style={{ color: islamicCalendarColor }} className="font-semibold">{hijriText}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-[8px]">
                    <div
                      data-weather-surface="header-pill"
                      data-weather-surface-id="countdown-header-sunrise"
                      style={{
                        width: '108px',
                        height: '36px',
                        borderRadius: '9px',
                        background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(6,22,36,0.52) 100%)',
                      }}
                      className="border border-white/20 px-2 flex items-center justify-center gap-2 text-white shadow-[0_4px_16px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.22)] overflow-hidden"
                    >
                      <SunriseIcon className="w-[23px] h-[23px] shrink-0" />
                      <span className="android-num font-bold text-[17.5px] leading-none whitespace-nowrap">{fmt12(config.sunrise).time}</span>
                    </div>
                    <div
                      data-weather-surface="header-pill"
                      data-weather-surface-id="countdown-header-sunset"
                      style={{
                        width: '108px',
                        height: '36px',
                        borderRadius: '9px',
                        background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(6,22,36,0.52) 100%)',
                      }}
                      className="border border-white/20 px-2 flex items-center justify-center gap-2 text-white shadow-[0_4px_16px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.22)] overflow-hidden"
                    >
                      <SunsetIcon className="w-[23px] h-[23px] shrink-0" />
                      <span className="android-num font-bold text-[17.5px] leading-none whitespace-nowrap">{fmt12(config.sunset).time}</span>
                    </div>
                    <div
                      data-weather-surface="header-pill"
                      data-weather-surface-id="countdown-header-weather"
                      style={{
                        width: '103px',
                        height: '36px',
                        borderRadius: '9px',
                        background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(6,22,36,0.52) 100%)',
                      }}
                      className="border border-white/20 px-2 flex items-center justify-center gap-1.5 text-white shadow-[0_4px_16px_rgba(0,0,0,0.28),inset_0_1px_1px_rgba(255,255,255,0.22)] overflow-hidden"
                    >
                      <span className="text-[20px] leading-none shrink-0">{displayedWeatherIcon}</span>
                      <span className="android-num font-bold text-[17.5px] leading-none whitespace-nowrap">{displayedTempC}°C</span>
                    </div>
                  </div>
                </div>

                {/* Central Giant Countdown Ring Area (Gold Dust Original) */}
                <div className="flex-1 relative z-10 flex items-center justify-center">
                  {/* Left Side Label - lifted in sync with the countdown clock */}
                  {(() => {
                    const classicPalette = resolveClassicCountdownLabelPalette({
                      accentColor: activeTheme.accentPrimary || '#F5C518',
                      emeraldColor: '#5EEAD4',
                      textMain: '#FFFDF5',
                      isLight: false,
                    });
                    return (
                      <div
                        style={{ top: 'calc(50% - 14px)' }}
                        className="absolute left-[26px] -translate-y-1/2 flex flex-col items-start text-left max-w-[232px]"
                        data-testid="tv-countdown-label"
                        data-countdown-kind={countdownType}
                      >
                        {activeRamadanCountdown ? (
                          <>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize:
                                  activeRamadanCountdown.kind === 'IFTAR_MAGHRIB' ? '26px' : '36px',
                                lineHeight:
                                  activeRamadanCountdown.kind === 'IFTAR_MAGHRIB' ? '1.18' : '1.16',
                                letterSpacing: isEn ? '0.04em' : '0.01em',
                                color: classicPalette.prayerNameColor,
                                textShadow: classicPalette.primaryShadow,
                              }}
                              className="font-black"
                            >
                              {activeRamadanCountdown.kind === 'SEHRI'
                                ? isEn
                                  ? 'SEHRI'
                                  : 'सेहरी'
                                : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                ? isEn
                                  ? 'IFTAR & MAGHRIB'
                                  : 'इफ़्तार व मग़रिब'
                                : isEn
                                ? 'IFTAR'
                                : 'इफ़्तार'}
                            </div>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize: isEn ? '23px' : '27px',
                                lineHeight: '1.22',
                                letterSpacing: isEn ? '0.09em' : '0.02em',
                                color: classicPalette.prayerKindColor,
                                textShadow: classicPalette.primaryShadow,
                              }}
                              className="font-extrabold mt-1"
                            >
                              {activeRamadanCountdown.kind === 'SEHRI'
                                ? isEn
                                  ? 'ENDS'
                                  : 'समाप्त'
                                : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                ? isEn
                                  ? 'ADHAN'
                                  : 'अज़ान'
                                : isEn
                                ? 'TIME'
                                : 'वक़्त'}
                            </div>
                            <div className="flex items-center gap-2.5 mt-2">
                              <span
                                data-tv-countdown-accent="true"
                                style={{
                                  fontSize:
                                    !isEn && activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                      ? '20px'
                                      : '22px',
                                  lineHeight: '1.28',
                                  letterSpacing: isEn ? '0.14em' : '0.015em',
                                  color: classicPalette.leadInColor,
                                  textShadow: classicPalette.secondaryShadow,
                                }}
                                className="font-extrabold whitespace-nowrap"
                              >
                                {isEn
                                  ? 'IN'
                                  : activeRamadanCountdown.kind === 'IFTAR_MAGHRIB'
                                  ? 'शुरू होने में'
                                  : 'में'}
                              </span>
                              <div
                                style={{
                                  backgroundColor: classicPalette.dotColor,
                                  boxShadow: `0 0 10px ${classicPalette.dotGlow}`,
                                }}
                                className="w-[8px] h-[8px] rounded-full shrink-0"
                              />
                            </div>
                            <div
                              style={{ background: classicPalette.ruleGradient }}
                              className="mt-2.5 w-[152px] h-[2px] rounded-full opacity-90"
                            />
                            <div className="mt-2.5 flex flex-col gap-1">
                              <div
                                data-weather-surface="header-pill"
                                data-weather-surface-id="countdown-ramadan-badge"
                                style={{ borderRadius: '8px' }}
                                className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-[#071812]/80 border border-amber-400/40 w-fit"
                              >
                                <span className="text-[12px] leading-none">
                                  {activeRamadanCountdown.kind === 'SEHRI' ? '🌙' : '🌅'}
                                </span>
                                <span className="text-[#FFF0A0] font-extrabold text-[13px] android-num">
                                  {fmt12(activeRamadanCountdown.targetHHMM).time}{' '}
                                  {fmt12(activeRamadanCountdown.targetHHMM).period}
                                </span>
                              </div>
                              {activeRamadanCountdown.rozaDay && activeRamadanCountdown.rozaDay >= 1 && (
                                <span className="text-[#9FF7D2] text-[12px] font-bold tracking-wide">
                                  {isEn
                                    ? `Ramadan Day ${activeRamadanCountdown.rozaDay}`
                                    : formatHindiRoza(activeRamadanCountdown.rozaDay)}
                                </span>
                              )}
                              {activeRamadanCountdown.secondaryTimeHHMM && (
                                <span className="text-[#D3DCD7] text-[11.5px] font-semibold">
                                  {activeRamadanCountdown.secondaryKind === 'FAJR_ADHAN'
                                    ? isEn
                                      ? `Fajr Adhan: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                                      : `फ़ज्र अज़ान: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                                    : isEn
                                    ? `Maghrib Jamaat: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`
                                    : `मग़रिब जमात: ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).time} ${fmt12(activeRamadanCountdown.secondaryTimeHHMM).period}`}
                                </span>
                              )}
                            </div>
                          </>
                        ) : (
                          <>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize: isEn ? '36px' : '40px',
                                lineHeight: '1.16',
                                letterSpacing: isEn ? '0.04em' : '0.01em',
                                color: classicPalette.prayerNameColor,
                                textShadow: classicPalette.primaryShadow,
                              }}
                              className="font-black"
                            >
                              {isEn ? countdownTargetPrayer.en : (countdownTargetPrayer.name || '').replace(/ज़ुहर/g, 'ज़ोहर')}
                            </div>
                            <div
                              data-tv-countdown-accent="true"
                              style={{
                                fontSize: isEn ? '23px' : '27px',
                                lineHeight: '1.22',
                                letterSpacing: isEn ? '0.10em' : '0.02em',
                                color: classicPalette.prayerKindColor,
                                textShadow: classicPalette.primaryShadow,
                              }}
                              className="font-extrabold mt-1"
                            >
                              {isEn ? countdownType : countdownType === 'ATHAN' ? 'अज़ान' : 'जमात'}
                            </div>
                            <div className="flex items-center gap-2.5 mt-2">
                              <span
                                data-tv-countdown-accent="true"
                                style={{
                                  fontSize: !isEn ? '20px' : '22px',
                                  lineHeight: '1.28',
                                  letterSpacing: isEn ? '0.15em' : '0.015em',
                                  color: classicPalette.leadInColor,
                                  textShadow: classicPalette.secondaryShadow,
                                }}
                                className="font-extrabold whitespace-nowrap"
                              >
                                {isEn ? 'IN' : 'शुरू होने में'}
                              </span>
                              <div
                                style={{
                                  backgroundColor: classicPalette.dotColor,
                                  boxShadow: `0 0 10px ${classicPalette.dotGlow}`,
                                }}
                                className="w-[8px] h-[8px] rounded-full shrink-0"
                              />
                            </div>
                            <div
                              style={{ background: classicPalette.ruleGradient }}
                              className="mt-2.5 w-[152px] h-[2px] rounded-full opacity-90"
                            />
                          </>
                        )}
                      </div>
                    );
                  })()}

                  {/* 3% Bigger Circular Ring (433dp) Lifted Upward (-12px) without touching any borders */}
                  <div
                    data-weather-surface="countdown-card"
                    data-weather-shape="circle"
                    data-weather-circle-inset="2"
                    data-weather-surface-id="countdown-legacy-dial"
                    style={{ width: '433px', height: '433px', marginTop: '-24px' }}
                    className="relative flex items-center justify-center shrink-0"
                  >
                    {/* Inner Dial (400dp) - Frosted Glassmorphic Background Concentric Inside the 433dp Progress Ring (no nested backdrop-filter over tv-countdown-blur-overlay) */}
                    <div
                      style={{
                        width: '400px',
                        height: '400px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        background:
                          'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.14) 0%, rgba(8,16,40,0.78) 50%, rgba(3,7,20,0.90) 100%)',
                      }}
                      className="relative z-10 border border-white/25 flex flex-col items-center justify-center shadow-[0_20px_50px_rgba(0,0,0,0.6),inset_0_1px_2px_rgba(255,255,255,0.3)] select-none"
                    >
                      <LiquidHorizonDialEffect
                        weatherCondition={weatherAnim.activeAnimation}
                        secondsRemaining={isCountdownScreen ? countdownRemaining : countdownSpan}
                        spanSeconds={countdownSpan}
                        active={isCountdownScreen}
                        waterAccentColor="#10B981"
                        crestHighlightColor="#F5C518"
                        isLight={false}
                        isFinalMin={isCountdownScreen && countdownRemaining <= 60}
                        sizePx={400}
                        bowlRadiusPx={188}
                        className="z-[1]"
                      />
                      {/* Numbers: Clean solid countdown timer isolated on its own layer */}
                      <div
                        className="relative z-10 font-black android-num flex items-center justify-center text-[124px] tracking-tight text-white select-none"
                        style={{ lineHeight: '124px', fontWeight: 800, contain: 'layout paint', transform: 'translateZ(0)' }}
                      >
                        <span>
                          {String(
                            countdownRemaining >= 3600
                              ? Math.floor(countdownRemaining / 3600)
                              : Math.floor(countdownRemaining / 60)
                          ).padStart(2, '0')}
                        </span>
                        <span className="mx-2 text-[105px] leading-none text-[#F5C518]">:</span>
                        <span>
                          {String(
                            countdownRemaining >= 3600
                              ? Math.floor((countdownRemaining % 3600) / 60)
                              : countdownRemaining % 60
                          ).padStart(2, '0')}
                        </span>
                      </div>

                      <div style={{ width: 283 }} className="relative z-10 flex items-center justify-between mt-2">
                        <div
                          style={{
                            borderRadius: '9px',
                            padding: '3px 20px',
                          }}
                          className="bg-[#146442]/55 border border-[#2FE6A1]/45 text-[#2FE6A1] font-black text-[20px] tracking-widest shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                        >
                          {countdownRemaining >= 3600 ? 'HR' : 'MIN'}
                        </div>
                        <div
                          style={{
                            borderRadius: '9px',
                            padding: '3px 20px',
                          }}
                          className="bg-[#146442]/55 border border-[#2FE6A1]/45 text-[#2FE6A1] font-black text-[20px] tracking-widest shadow-[inset_0_1px_1px_rgba(255,255,255,0.2)]"
                        >
                          {countdownRemaining >= 3600 ? 'MIN' : 'SEC'}
                        </div>
                      </div>
                    </div>

                    {/* Golden / Yellow-Reddish Progress Ring overlay on top (z-20) with gentle synchronized luminescence */}
                    <CountdownRing
                      secondsRemaining={isCountdownScreen ? countdownRemaining : countdownSpan}
                      spanSeconds={countdownSpan}
                      active={isCountdownScreen}
                    />
                  </div>

                  {/* Bottom Left Digital Time */}
                  <div
                    style={{
                      position: 'absolute',
                      bottom: '2px',
                      left: '8px',
                      right: '24px',
                    }}
                    className="flex items-center justify-between"
                  >
                    <span style={{ fontSize: '38px', lineHeight: '38px' }} className="text-white font-extrabold android-num">
                      {istClock.istDate.toLocaleTimeString('en-US', {
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                      })}
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>

          {/* ============================================================== */}
          {/* 3. ACTIVE NAMAZ PAGE (Always mounted with smooth crossfade) */}
          {/* ============================================================== */}
          <div
            data-testid="tv-active-namaz-page"
            data-tv-display-screen="active-namaz"
            data-weather-screen-active={isActiveNamazScreen ? 'true' : 'false'}
            data-active-namaz-theme-style={specialPagesTheme.activeNamazStyle}
            className={`w-full h-full absolute inset-0 flex flex-col justify-between px-[18px] pt-[15px] pb-[10px] tv-screen-layer ${
              isActiveNamazScreen
                ? 'opacity-100 visible z-20 pointer-events-auto'
                : 'opacity-0 invisible scale-[0.985] translate-y-[6px] z-10 pointer-events-none'
            }`}
          >
            {activeSpecialLiquidTheme ? (
              <AppleLiquidActiveNamazScreen
                theme={activeSpecialLiquidTheme}
                masjidName={config.masjid}
                gregText={gregText}
                hijriText={hijriText}
                hijriColor={
                  isTheme5BotanicalActive
                    ? BOTANICAL_VELVET_PALETTE.accentHijri
                    : isTheme5MistyCanopyActive
                    ? MISTY_CANOPY_PALETTE.sunGold
                    : horizonSpec
                    ? islamicCalendarColor
                    : undefined
                }
                prayerDisplayTitle={
                  isEn
                    ? activeTargetPrayer.en
                    : `${activeTargetPrayer.name} (${activeTargetPrayer.en})`
                }
                activeRemainingMMSS={formatSecondsToHMS(activeRemainingSecs).slice(3)}
                progressPct={Math.min(
                  100,
                  Math.max(0, (activeRemainingSecs / Math.max(1, activeTotalDurationSecs)) * 100)
                )}
                isActiveNamazScreen={isActiveNamazScreen}
                isEn={isEn}
                localTimeStr={istClock.istDate.toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit',
                  hour12: true,
                })}
              />
            ) : packThemeDef || horizonSpec ? (
              (() => {
                const specialCardPalette = horizonSpec
                  ? horizonSpec.cardPalette
                  : packThemeDef!.cardPalette;
                const accentHex = specialCardPalette.accentColor;
                const bigCardAlpha = Math.max(0.28, Math.min(0.46, (cardOpacity / 100) * 0.44));
                const bottomBarAlpha = Math.max(0.34, Math.min(0.54, (cardOpacity / 100) * 0.52));
                const packActiveSurfaceStyle: React.CSSProperties = horizonSpec
                  ? {
                      backgroundImage: horizonSpec.glassBackground,
                      borderColor: horizonSpec.edgeBorder,
                      borderStyle: 'solid',
                      borderWidth: '1px',
                      ...(isAndroidTvWebView
                        ? {}
                        : {
                            backdropFilter: 'blur(8px) saturate(150%)',
                            WebkitBackdropFilter: 'blur(8px) saturate(150%)',
                          }),
                      boxShadow:
                        '0 14px 36px rgba(0, 0, 12, 0.44), inset 0 1px 0 rgba(255, 255, 255, 0.18)',
                    }
                  : {
                      backgroundColor: `rgba(${specialCardPalette.cardRgb}, ${bigCardAlpha.toFixed(3)})`,
                      borderColor: specialCardPalette.currentBorderColor,
                      borderStyle: 'solid',
                      borderWidth: '1px',
                      backgroundImage:
                        'linear-gradient(155deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 45%, rgba(255,255,255,0.01) 100%)',
                      boxShadow:
                        'inset 0 1px 0 rgba(255,255,255,0.28), inset 0 0 0 0.5px rgba(255,255,255,0.10), 0 20px 44px rgba(0,0,0,0.32)',
                    };
                const packActiveBottomBarStyle: React.CSSProperties = horizonSpec
                  ? {
                      ...packActiveSurfaceStyle,
                      borderColor: horizonSpec.edgeBorder,
                      borderRadius: '12px',
                    }
                  : {
                      ...packActiveSurfaceStyle,
                      backgroundColor: `rgba(${specialCardPalette.cardRgb}, ${bottomBarAlpha.toFixed(3)})`,
                      borderColor: specialCardPalette.borderColor,
                      borderRadius: '12px',
                    };
                const progressPct = Math.min(
                  100,
                  Math.max(0, (activeRemainingSecs / Math.max(1, activeTotalDurationSecs)) * 100)
                );

                return (
                  <>
                    {/* Header: Masjid Name & Calendars */}
                    <div className="relative z-20 flex items-center justify-between shrink-0 h-[48px]">
                      <div className="flex items-center gap-[11px]">
                        <img
                          src={MASJID_LOGO_SVG_URI}
                          alt="Logo"
                          decoding="sync"
                          loading="eager"
                          className="h-[58px] w-auto aspect-[0.827] object-contain"
                        />
                        <div className="flex flex-col text-left">
                          <h1
                            style={{ fontSize: '20px', lineHeight: '24px' }}
                            className="text-white font-bold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.65)]"
                          >
                            {config.masjid}
                          </h1>
                          <div className="flex items-center gap-[7px] text-[12.5px] leading-tight text-left font-semibold">
                            <span className="text-[#CFD8D3]">{gregText}</span>
                            <span data-tv-hijri-accent="true" style={{ color: islamicCalendarColor }} className="font-semibold">
                              {hijriText}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Main Frosted Glass Active Namaz Card */}
                    <div
                      data-testid="tv-active-namaz-card"
                      data-weather-surface="active-namaz-card"
                      data-weather-surface-id="active-namaz-pack"
                      style={{ ...packActiveSurfaceStyle, borderRadius: '20px' }}
                      className="relative z-20 flex-1 w-full p-5 my-2 flex flex-col items-center justify-evenly"
                    >
                      {/* Mint Blinking Dot + Title */}
                      <div className="flex items-center gap-2.5">
                        <div className="relative flex items-center justify-center w-3.5 h-3.5">
                          <span
                            className={`absolute inset-0 rounded-full bg-[#2FE6A1]/30 ${
                              isActiveNamazScreen ? 'animate-jamaat-halo' : ''
                            }`}
                          />
                          <span
                            style={{ boxShadow: '0 0 12px #2FE6A1' }}
                            className={`relative w-2.5 h-2.5 rounded-full bg-[#2FE6A1] ${
                              isActiveNamazScreen ? 'animate-jamaat-dot' : ''
                            }`}
                          />
                        </div>
                        <span className="text-[#2FE6A1] font-black text-[18px] tracking-[0.1em] uppercase">
                          {isEn ? 'JAMAAT IN PROGRESS' : 'जमात जारी है • JAMAAT IN PROGRESS'}
                        </span>
                      </div>

                      {/* Big Theme-Accented Prayer Name */}
                      <div
                        style={{
                          fontSize: '50px',
                          lineHeight: '50px',
                          color: accentHex,
                          letterSpacing: '0.02em',
                        }}
                        className="font-extrabold"
                      >
                        {isEn
                          ? activeTargetPrayer.en
                          : `${activeTargetPrayer.name} (${activeTargetPrayer.en})`}
                      </div>

                      {/* Two Etiquette Note Boxes side-by-side */}
                      <div className="w-full flex items-center justify-center gap-5 h-[86px] px-4">
                        <div
                          style={{
                            borderRadius: '15px',
                            backgroundColor: 'rgba(80, 20, 20, 0.78)',
                            border: '1px solid rgba(255, 90, 90, 0.45)',
                            boxShadow: '0 10px 24px rgba(0,0,0,0.28)',
                          }}
                          className="flex-1 h-full px-5 flex items-center gap-3.5"
                        >
                          <span className="text-[38px] leading-none select-none">📵</span>
                          <span className="text-white font-extrabold text-[22px] leading-tight text-left">
                            {isEn
                              ? 'Please switch off or silence mobile phones.'
                              : 'मोबाइल बंद रखें या मोबाइल साइलेंट रखें।'}
                          </span>
                        </div>

                        <div
                          style={{
                            borderRadius: '15px',
                            backgroundColor: 'rgba(15, 70, 48, 0.78)',
                            border: '1px solid rgba(46, 160, 100, 0.55)',
                            boxShadow: '0 10px 24px rgba(0,0,0,0.28)',
                          }}
                          className="flex-1 h-full px-5 flex items-center gap-3.5"
                        >
                          <span className="text-[38px] leading-none select-none">👥</span>
                          <span className="text-white font-extrabold text-[22px] leading-tight text-left">
                            {isEn
                              ? 'Please straighten and complete the rows.'
                              : 'सफ़ सीधी और मुकम्मल करें।'}
                          </span>
                        </div>
                      </div>

                      {/* Theme-Accented Progress Bar & Returning Text */}
                      <div className="flex flex-col items-center gap-1.5 mt-1">
                        <div className="w-[345px] h-[5px] rounded-full bg-white/15 overflow-hidden">
                          <div
                            style={{
                              width: `${progressPct}%`,
                              background: `linear-gradient(90deg, #2FE6A1 0%, ${accentHex} 100%)`,
                            }}
                            className="h-full"
                          />
                        </div>
                        <span className="text-[#D3DCD7] text-xs font-medium tracking-wide">
                          {isEn
                            ? `Returning to dashboard in ${formatSecondsToHMS(activeRemainingSecs).slice(3)}`
                            : `डैशबोर्ड पर वापस लौट रहे हैं: ${formatSecondsToHMS(activeRemainingSecs).slice(3)}`}
                        </span>
                      </div>
                    </div>

                    {/* Bottom Frosted Bar */}
                    <div
                      style={packActiveBottomBarStyle}
                      className="relative z-20 w-full h-[32px] flex items-center justify-between px-6 shrink-0"
                    >
                      <span className="text-white font-bold text-sm flex items-center gap-1.5">
                        <span>🕒</span>
                        <span>
                          {istClock.istDate.toLocaleTimeString('en-US', {
                            hour: '2-digit',
                            minute: '2-digit',
                            hour12: true,
                          })}
                        </span>
                      </span>
                      <span className="text-[#D9E8DF] text-xs font-medium tracking-[0.5px]">
                        Made with ❤️ for {config.masjid}.
                      </span>
                    </div>
                  </>
                );
              })()
            ) : (
              <>
                {/* Header: Masjid Name & Calendars (Gold Dust Original) */}
                <div className="flex items-center justify-between shrink-0 h-[48px]">
                  <div className="flex items-center gap-[11px]">
                    <img
                      src={MASJID_LOGO_SVG_URI}
                      alt="Logo"
                      decoding="sync"
                      loading="eager"
                      className="h-[58px] w-auto aspect-[0.827] object-contain"
                    />
                    <div className="flex flex-col text-left">
                      <h1 style={{ fontSize: '20px', lineHeight: '24px' }} className="text-white font-bold tracking-tight drop-shadow-[0_2px_6px_rgba(0,0,0,0.75)]">
                        {config.masjid}
                      </h1>
                      <div className="flex items-center gap-[7px] text-[12.5px] leading-tight text-left font-semibold drop-shadow-[0_1px_4px_rgba(0,0,0,0.8)]">
                        <span className="text-[#E3EFEA]">{gregText}</span>
                        <span data-tv-hijri-accent="true" style={{ color: islamicCalendarColor }} className="font-semibold">{hijriText}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Main Center Container (translucent frosted glass over tv-countdown-blur-overlay, no nested backdrop-filter) */}
                <div
                  data-testid="tv-active-namaz-card"
                  data-weather-surface="active-namaz-card"
                  data-weather-surface-id="active-namaz-legacy"
                  style={{
                    borderRadius: '20px',
                    backgroundColor: 'rgba(4, 28, 36, 0.36)',
                    backgroundImage:
                      'linear-gradient(155deg, rgba(255,255,255,0.12) 0%, rgba(255,255,255,0.03) 45%, rgba(255,255,255,0) 100%)',
                    boxShadow:
                      'inset 0 1px 0 rgba(255,255,255,0.24), 0 20px 44px rgba(0,0,0,0.34)',
                  }}
                  className="flex-1 w-full border border-amber-400/50 p-5 flex flex-col items-center justify-evenly my-2 shadow-2xl relative"
                >
                  {/* Mint Blinking Dot + Title */}
                  <div className="flex items-center gap-2.5">
                    <div className="relative flex items-center justify-center w-3.5 h-3.5">
                      <span
                        className={`absolute inset-0 rounded-full bg-[#2FE6A1]/30 ${
                          isActiveNamazScreen ? 'animate-jamaat-halo' : ''
                        }`}
                      />
                      <span
                        className={`relative w-2.5 h-2.5 rounded-full bg-[#2FE6A1] ${
                          isActiveNamazScreen ? 'animate-jamaat-dot' : ''
                        }`}
                      />
                    </div>
                    <span className="text-[#2FE6A1] font-black text-lg tracking-widest uppercase">
                      {isEn ? 'JAMAAT IN PROGRESS' : 'जमात जारी है • JAMAAT IN PROGRESS'}
                    </span>
                  </div>

                  {/* Big Glow Prayer Name */}
                  <div
                    style={{ fontSize: '50px', lineHeight: '50px' }}
                    className="text-[#F5C518] font-extrabold tracking-wide"
                  >
                    {isEn
                      ? activeTargetPrayer.en
                      : `${activeTargetPrayer.name} (${activeTargetPrayer.en})`}
                  </div>

                  {/* Two Note Boxes side-by-side */}
                  <div className="w-full flex items-center justify-center gap-5 h-[86px] px-4">
                    {/* Red Note: Silence Mobile */}
                    <div
                      style={{
                        borderRadius: '15px',
                        backgroundColor: 'rgba(80, 20, 20, 0.78)',
                      }}
                      className="flex-1 h-full border border-[#FF5A5A]/45 px-5 flex items-center gap-3.5 shadow-lg"
                    >
                      <span className="text-[38px] leading-none select-none">📵</span>
                      <span className="text-white font-extrabold text-[22px] leading-tight text-left">
                        {isEn
                          ? 'Please switch off or silence mobile phones.'
                          : 'मोबाइल बंद रखें या मोबाइल साइलेंट रखें।'}
                      </span>
                    </div>

                    {/* Green Note: Straighten Rows */}
                    <div
                      style={{
                        borderRadius: '15px',
                        backgroundColor: 'rgba(15, 70, 48, 0.78)',
                      }}
                      className="flex-1 h-full border border-[#2EA064]/55 px-5 flex items-center gap-3.5 shadow-lg"
                    >
                      <span className="text-[38px] leading-none select-none">👥</span>
                      <span className="text-white font-extrabold text-[22px] leading-tight text-left">
                        {isEn
                          ? 'Please straighten and complete the rows.'
                          : 'सफ़ सीधी और मुकम्मल करें।'}
                      </span>
                    </div>
                  </div>

                  {/* Progress bar and Returning text */}
                  <div className="flex flex-col items-center gap-1.5 mt-1">
                    <div className="w-[345px] h-[5px] rounded-full bg-white/15 overflow-hidden">
                      <div
                        style={{
                          width: `${Math.min(100, Math.max(0, (activeRemainingSecs / activeTotalDurationSecs) * 100))}%`,
                        }}
                        className="h-full bg-gradient-to-r from-[#2FE6A1] to-[#F5C518]"
                      />
                    </div>
                    <span className="text-[#D3DCD7] text-xs font-medium tracking-wide">
                      {isEn
                        ? `Returning to dashboard in ${formatSecondsToHMS(activeRemainingSecs).slice(3)}`
                        : `डैशबोर्ड पर वापस लौट रहे हैं: ${formatSecondsToHMS(activeRemainingSecs).slice(3)}`}
                    </span>
                  </div>
                </div>

                {/* Bottom bar with current time */}
                <div
                  style={{
                    borderRadius: '12px',
                    backgroundColor: 'rgba(4, 28, 36, 0.46)',
                  }}
                  className="w-full h-[32px] rounded-[12px] border border-white/15 flex items-center justify-between px-6 shrink-0"
                >
                  <span className="text-white font-bold text-sm flex items-center gap-1.5">
                    <span>🕒</span>
                    <span>{istClock.istDate.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: true })}</span>
                  </span>
                  <span className="text-[#D9E8DF] text-xs font-medium tracking-[0.5px]">
                    Made with ❤️ for Jama Masjid Kodwatand.
                  </span>
                </div>
              </>
            )}
          </div>

          {/* ============================================================== */}
          {/* 3B. DEDICATED RAMADAN SEHRI & IFTAR PAGES (Matches Active Namaz) */}
          {/* ============================================================== */}
          <RamadanActiveScreen
            visible={isRamadanActiveScreen}
            pageState={displayedRamadanPage}
            masjidName={config.masjid}
            gregText={gregText}
            hijriText={hijriText}
            hijriColor={
              isTheme5BotanicalActive
                ? BOTANICAL_VELVET_PALETTE.accentHijri
                : horizonSpec
                ? islamicCalendarColor
                : undefined
            }
            currentTimeText={istClock.istDate.toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
              hour12: true,
            })}
            isEn={isEn}
            cardBgStyle={cardBgStyle}
          />

          {/* ============================================================== */}
          {/* 4. SPLASH SCREEN (Silent, watermark-free 60fps video intro with smooth pull-back framing) */}
          {/* ============================================================== */}
          <div
            data-testid="tv-splash-screen"
            data-splash-visible={splashVisible ? 'true' : 'false'}
            data-splash-framing={splashFramingPhase}
            className={`w-full h-full absolute inset-0 tv-splash-video-stage overflow-hidden select-none tv-splash-video-layer ${
              splashVisible
                ? 'opacity-100 visible scale-100 z-40 pointer-events-auto'
                : 'opacity-0 invisible scale-[1.02] z-0 pointer-events-none'
            }`}
          >
            {splashVideoMounted && (
              <video
                ref={splashVideoRef}
                data-testid="tv-splash-video"
                src=""
                poster={BG_NIGHT_SVG_URI}
                muted
                autoPlay={splashVisible}
                playsInline
                preload="auto"
                controls={false}
                controlsList="nodownload noplaybackrate noremoteplayback nofullscreen"
                disablePictureInPicture
                disableRemotePlayback
                tabIndex={-1}
                aria-hidden="true"
                onLoadedData={() => setSplashVideoReady(true)}
                onPlaying={() => setSplashVideoReady(true)}
                onTimeUpdate={(e) => {
                  if (!splashVideoReady && e.currentTarget.currentTime > 0) {
                    setSplashVideoReady(true);
                  }
                  const nextPhase = resolveSplashFramingPhase(e.currentTarget.currentTime);
                  setSplashFramingPhase((prev) => (prev === nextPhase ? prev : nextPhase));
                }}
                onEnded={() => setSplashVisible(false)}
                onError={() => setSplashVisible(false)}
                onStalled={(e) => {
                  const v = e.currentTarget;
                  if (splashVisible && !v.ended && v.paused) {
                    v.play().catch(() => {});
                  }
                }}
                className={`w-full h-full object-cover block pointer-events-none tv-splash-video-media ${
                  splashVideoReady ? 'opacity-100' : 'opacity-0'
                } ${
                  splashFramingPhase === 'settled'
                    ? 'tv-splash-video-settled'
                    : 'tv-splash-video-intro'
                }`}
              />
            )}
          </div>

          {/* ============================================================== */}
          {/* 5. SETTINGS PAGE (Mounted inside 960x540 TV Canvas Frame) */}
          {/* ============================================================== */}
          {isSettingsOpen && (
            <SettingsPage
              config={config}
              masjidId={activeMasjidId}
              canSyncToCloud={canSyncTvToCloud}
              onSwitchMasjid={handleTvSwitchMasjid}
              onSave={handleSettingsSave}
              onClose={handleSettingsClose}
              isTimeThemeDemoActive={isTimeThemeDemoActive}
              onToggleTimeThemeDemo={() => {
                if (isTimeThemeDemoActive) {
                  setIsTimeThemeDemoActive(false);
                } else {
                  setHorizonDemoPhase('fajr');
                  setIsTimeThemeDemoActive(true);
                  setIsSettingsOpen(false);
                }
              }}
              isTheme5DemoActive={isTheme5DemoActive}
              mistyLayoutVariant={mistyLayoutVariant}
              onMistyLayoutChange={(nextVariant) => {
                setMistyLayoutVariant(nextVariant);
                saveMistyCanopyLayoutVariant(nextVariant);
              }}
              alAdhanTimings={alAdhanData?.timings}
              currentNowMin={nowMin}
              isThemeDemoActive={Boolean(themeDemoState?.active)}
              onStartThemeDemo={startThemeDemo}
              onStopThemeDemo={stopThemeDemo}
              onToggleTheme5Demo={() => {
                if (isTheme5DemoActive) {
                  setIsTheme5DemoActive(false);
                } else {
                  setTheme5DemoPhase('morning');
                  setIsTheme5DemoActive(true);
                  setIsSettingsOpen(false);
                }
              }}
            />
          )}

          {/* ============================================================== */}
          {/* 6. SMART AI VOICE ASSISTANT OVERLAY (TV Remote Mic / Hindi NLU) */}
          {/* ============================================================== */}
          {isVoiceAssistantOpen && (
            <VoiceAssistantOverlay
              config={config}
              isEn={isEn}
              onApplyConfig={handleSettingsSave}
              onClose={handleVoiceAssistantClose}
            />
          )}

          {/* Interactive Card-Surface Weather Layer: wet sheen/beads/splashes + CSS random sliding droplets during rain & progressive snow accumulation on card edges/corners (omitted on Botanical Velvet aerial view where vertical ledge snowdrifts & gravity runners are illogical, enabled on its upright cherry-blossom Countdown view) */}
          {allowBackgroundAnimations &&
            !useBotanicalAerialWeather &&
            (isMainScreen || isCountdownScreen || isActiveNamazScreen) && (
            <>
              <WeatherCardInteractionOverlay
                stageRef={stageRef}
                displayedAnimation={
                  isBotanicalCountdownVerticalActive
                    ? resolvedWeatherOverlayAnim
                    : displayedWeatherAnimation
                }
                isLightTheme={isAppleLight}
                paused={splashVisible || isSettingsOpen}
                renderSlidingRunners={false}
                layoutKey={`${activeTheme.id}|${isMainScreen ? 'm' : isCountdownScreen ? 'c' : 'a'}|${activeRamadanCountdown?.kind || 'std'}|${ambientSnapshot.isStageOpen ? 'amb' : 'std'}|${config.annEnabled ? 't1' : 't0'}|${dailySehriIftar.isRamadan ? 'r1' : 'r0'}|${curIndex}|${nxtIndex}`}
              />
              <CssRainDropletOverlay
                stageRef={stageRef}
                displayedAnimation={
                  isBotanicalCountdownVerticalActive
                    ? resolvedWeatherOverlayAnim
                    : displayedWeatherAnimation
                }
                isLightTheme={isAppleLight}
                paused={splashVisible || isSettingsOpen}
                layerOpacity={resolvedWeatherOverlayOpacity}
                transitionDurationMs={weatherAnim.transitionDurationMs}
                layoutKey={`${activeTheme.id}|${isMainScreen ? 'm' : isCountdownScreen ? 'c' : 'a'}|${activeRamadanCountdown?.kind || 'std'}|${ambientSnapshot.isStageOpen ? 'amb' : 'std'}|${config.annEnabled ? 't1' : 't0'}|${dailySehriIftar.isRamadan ? 'r1' : 'r0'}|${curIndex}|${nxtIndex}`}
              />
            </>
          )}

          {/* Subtle Foreground Precipitation Depth Layer (also carries Botanical Velvet near-lens fireflies on aerial view; skipped on tv-eco-smooth) */}
          {allowBackgroundAnimations &&
            !tvAnimProfile.skipFrontWeatherCanvas &&
            (isMainScreen || isCountdownScreen || isActiveNamazScreen) &&
            ((useBotanicalAerialWeather &&
              !isCountdownScreen &&
              !isAndroidTvWebView &&
              effectiveBotanicalWeatherAnim === 'fireflies') ||
              (!useBotanicalAerialWeather &&
                (resolvedVerticalAtmosphereCondition === 'rain' ||
                  resolvedVerticalAtmosphereCondition === 'storm' ||
                  resolvedVerticalAtmosphereCondition === 'snow'))) && (
            <div
              className="absolute inset-0 pointer-events-none z-[24]"
              style={{
                opacity: resolvedWeatherOverlayOpacity,
                transition: `opacity ${weatherAnim.transitionDurationMs}ms ease-in-out`,
              }}
            >
              {useBotanicalAerialWeather ? (
                <Theme5BotanicalWeatherOverlay
                  animation={effectiveBotanicalWeatherAnim}
                  paused={splashVisible || isSettingsOpen}
                  layer="front"
                  className="z-[24]"
                />
              ) : resolvedVerticalAtmosphereCondition ? (
                <WeatherAtmosphereOverlay
                  condition={resolvedVerticalAtmosphereCondition}
                  paused={splashVisible || isSettingsOpen}
                  layer="front"
                  className="z-[24]"
                />
              ) : null}
            </div>
          )}

          {/* Floating Spiritual Dust Particles - Foreground Glistening Layer (Completely removed when Presentation Mode, Masjid Horizon Dynamic, or Theme-5 themes are active) */}
          {enableDust &&
            activeTheme.source !== 'uploaded-pack' &&
            activeTheme.source !== 'horizon-dynamic' &&
            activeTheme.source !== 'theme5-dynamic' && activeTheme.source !== 'theme5-botanical-video' && activeTheme.source !== 'theme5-misty-canopy' &&
            effectiveParticleStyle !== 'off' &&
            activeAtmosphereCondition === null &&
            allowBackgroundAnimations && (
            <DustCanvas
              layer="front"
              level={frontDustLevel}
              paused={splashVisible || isSettingsOpen || frontDustLevel <= 0}
              avoidBottomTicker={Boolean(config.annEnabled && isMainScreen)}
              palette={activeTheme.dust}
            />
          )}

          {/* Compact Floating Theme Demo HUD (Shown strictly during Theme Demo Mode inside Settings preview) */}
          {themeDemoState?.active && activeThemeDemoEntry && !isSettingsOpen && !splashVisible && (
            <div
              data-testid="tv-theme-demo-hud"
              onClick={(e) => e.stopPropagation()}
              style={{
                backgroundColor: isAndroidTvWebView ? '#041a14' : 'rgba(4, 26, 20, 0.90)',
                ...(isAndroidTvWebView
                  ? {}
                  : { backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }),
              }}
              className="absolute bottom-[3px] left-1/2 -translate-x-1/2 z-[60] flex items-center gap-[5px] px-[7px] py-[2.5px] rounded-full border border-[#eeb33b]/70 shadow-[0_8px_24px_rgba(0,0,0,0.75)] text-[10px] text-white select-none pointer-events-auto max-w-[930px]"
            >
              <button
                type="button"
                data-testid="tv-theme-demo-prev"
                onClick={() => stepThemeDemo(-1)}
                title="Previous step (Left Arrow)"
                className="w-[20px] h-[20px] rounded-full bg-[#0a3d30] hover:bg-[#115a47] border border-[#1f6b57] text-[#eeb33b] font-bold flex items-center justify-center cursor-pointer leading-none shrink-0"
              >
                ‹
              </button>
              <div className="flex items-center gap-[5px] px-[4px] min-w-0">
                <span className="text-[#eeb33b] font-extrabold tabular-nums whitespace-nowrap">
                  {formatThemeDemoCounter(themeDemoState)}
                </span>
                <span className="font-bold text-white truncate max-w-[230px]">
                  {isEn ? activeThemeDemoEntry.themeName : activeThemeDemoEntry.themeNameHi}
                  {activeThemeDemoEntry.themeId === COLD_FUSION_THEME_ID && coldFusionResolvedThemeId
                    ? ` · ${getColdFusionPhaseLabel(coldFusionResolvedThemeId, !isEn)}`
                    : ''}
                </span>
              </div>
              <div className="flex items-center gap-[3px] bg-[#02120e] p-[2px] rounded-full border border-[#14473a] shrink-0">
                {THEME_DEMO_SCREENS.map((scr) => {
                  const selected = themeDemoState.screen === scr;
                  return (
                    <button
                      key={scr}
                      type="button"
                      data-testid={`tv-theme-demo-screen-${scr}`}
                      onClick={() => jumpThemeDemoToScreen(scr)}
                      className={`px-[7px] py-[2px] rounded-full font-bold transition cursor-pointer whitespace-nowrap leading-tight ${
                        selected
                          ? 'bg-[#eeb33b] text-[#141000]'
                          : 'text-[#b7d0c8] hover:text-white hover:bg-[#0a3d30]'
                      }`}
                    >
                      {getThemeDemoScreenLabel(scr, !isEn)}
                    </button>
                  );
                })}
              </div>
              <button
                type="button"
                data-testid="tv-theme-demo-pause"
                onClick={toggleThemeDemoPause}
                title="Pause / Resume auto cycle (OK / Space)"
                className="px-[6px] h-[20px] rounded-full bg-[#0a3d30] hover:bg-[#115a47] border border-[#1f6b57] text-white font-bold flex items-center justify-center cursor-pointer leading-none shrink-0"
              >
                {themeDemoState.autoPlaying ? '⏸' : '▶'}
              </button>
              <button
                type="button"
                data-testid="tv-theme-demo-next"
                onClick={() => stepThemeDemo(1)}
                title="Next step (Right Arrow)"
                className="w-[20px] h-[20px] rounded-full bg-[#0a3d30] hover:bg-[#115a47] border border-[#1f6b57] text-[#eeb33b] font-bold flex items-center justify-center cursor-pointer leading-none shrink-0"
              >
                ›
              </button>
              <button
                type="button"
                data-testid="tv-theme-demo-scope-toggle"
                onClick={toggleThemeDemoScope}
                title={
                  isSingleThemeDemo(themeDemoState)
                    ? 'Switch to All Themes tour'
                    : 'Loop only this theme (Main → Countdown → Active Namaz)'
                }
                className={`px-[6px] h-[20px] rounded-full border text-[9.5px] font-bold flex items-center justify-center cursor-pointer leading-none whitespace-nowrap shrink-0 transition ${
                  isSingleThemeDemo(themeDemoState)
                    ? 'bg-emerald-900/80 hover:bg-emerald-800 border-emerald-400/60 text-emerald-200'
                    : 'bg-[#0a3d30] hover:bg-[#115a47] border-[#1f6b57] text-[#b7d0c8]'
                }`}
              >
                {isSingleThemeDemo(themeDemoState)
                  ? isEn
                    ? 'All Themes'
                    : 'सभी थीम'
                  : isEn
                  ? '1-Theme'
                  : '1-थीम'}
              </button>
              <button
                type="button"
                data-testid="tv-theme-demo-exit"
                onClick={stopThemeDemo}
                title="Exit Demo Mode (Back / Esc)"
                className="px-[7px] h-[20px] rounded-full bg-red-900/80 hover:bg-red-700 border border-red-400/60 text-red-100 font-bold flex items-center justify-center cursor-pointer leading-none whitespace-nowrap shrink-0"
              >
                ✕ {isEn ? 'Exit' : 'बंद'}
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};

/** Memoized Bottom Announcement Marquee Ticker (Compositor-thread pixel-exact 60fps scrolling) */
const BottomAnnouncementTicker = React.memo(function BottomAnnouncementTicker({
  text,
  bgColor,
  bgImage,
  labelBgColor = '#071812',
  labelBorderColor,
  accentColor = '#F5C518',
  solidLabelPill = false,
  floatingPill = false,
  themeBadgeText,
  borderColor = 'rgba(255, 255, 255, 0.15)',
  isEn = true,
  speed = DEFAULT_ANN_SPEED,
  paused = false,
}: {
  text: string;
  bgColor: string;
  bgImage?: string;
  labelBgColor?: string;
  labelBorderColor?: string;
  accentColor?: string;
  solidLabelPill?: boolean;
  floatingPill?: boolean;
  themeBadgeText?: string;
  borderColor?: string;
  isEn?: boolean;
  speed?: number;
  paused?: boolean;
}) {
  const normSpeed = normalizeAnnSpeed(speed);
  const { items: rawLoopItems, durationSec } = useMemo(
    () => buildMarqueeLoop(text, 8, 160, normSpeed),
    [text, normSpeed]
  );
  const isTvWebView = isAndroidTvWebViewRuntime();
  const cleanNoticeText = useMemo(
    () => (text || '').trim() || rawLoopItems[0] || '',
    [text, rawLoopItems]
  );
  const { firstHalf, secondHalf } = useMemo(() => {
    const compactCopies = computeCompactMarqueeCopies(cleanNoticeText.length, 860, 8);
    if (compactCopies < Math.floor(rawLoopItems.length / 2)) {
      const compactItems = Array.from({ length: compactCopies * 2 }, () => cleanNoticeText);
      return splitMarqueeHalves(compactItems);
    }
    return splitMarqueeHalves(rawLoopItems);
  }, [cleanNoticeText, rawLoopItems]);

  // On Android TV WebView, pre-rasterize ONE single copy of the notice into a crisp
  // high-DPI PNG bitmap tile (strictly <= 3840px wide, shared across all repeated <img>
  // clones in Skia's ImageDecodeCache). Eliminates HarfBuzz shaping and Skia Devanagari
  // tile-eviction stutter on budget Mali/PowerVR TV GPUs while staying 100% WAAPI-driven.
  const [bitmapStrip, setBitmapStrip] = useState<{
    url: string;
    widthCss: number;
    heightCss: number;
    firstHalfTiles: number;
    secondHalfTiles: number;
  } | null>(null);

  useEffect(() => {
    if (!isTvWebView || typeof document === 'undefined' || !cleanNoticeText) {
      setBitmapStrip(null);
      return;
    }

    let cancelled = false;
    const renderBitmapStrip = () => {
      if (cancelled) return;
      try {
        const measureCanvas = document.createElement('canvas');
        const mCtx = measureCanvas.getContext('2d');
        if (!mCtx) {
          setBitmapStrip(null);
          return;
        }
        const computedFontFamily =
          typeof window !== 'undefined' && viewportRef.current
            ? window.getComputedStyle(viewportRef.current).fontFamily
            : "'Noto Sans Devanagari', system-ui, -apple-system, sans-serif";
        const fontSpec = `700 14px ${computedFontFamily || "'Noto Sans Devanagari', system-ui, -apple-system, sans-serif"}`;
        mCtx.font = fontSpec;
        const textWidth = mCtx.measureText(cleanNoticeText).width;
        const chWidth = mCtx.measureText('0').width || 8.4;
        const gapPx = chWidth * 8;
        const singleTileWidthCss = Math.ceil(textWidth + gapPx);
        const vpWidthCss =
          viewportRef.current && viewportRef.current.offsetWidth > 100
            ? viewportRef.current.offsetWidth
            : 860;

        let stageScale = 2;
        if (viewportRef.current && viewportRef.current.offsetWidth > 0) {
          const vpRectW = viewportRef.current.getBoundingClientRect().width;
          const computedScale = vpRectW / viewportRef.current.offsetWidth;
          if (Number.isFinite(computedScale) && computedScale > 0.25) {
            stageScale = computedScale;
          }
        }
        const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
        const plan = computeBitmapTilePlan(singleTileWidthCss, vpWidthCss, stageScale, dpr, 3840);
        if (!plan.canUseBitmap) {
          setBitmapStrip(null);
          return;
        }

        const heightCss = 28;
        const canvas = document.createElement('canvas');
        canvas.width = plan.tileWidthPx;
        canvas.height = Math.ceil(heightCss * plan.rasterScale);
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setBitmapStrip(null);
          return;
        }
        ctx.scale(plan.rasterScale, plan.rasterScale);
        ctx.font = fontSpec;
        ctx.fillStyle = '#FFFFFF';
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'left';
        ctx.fillText(cleanNoticeText, 0, heightCss / 2 + 0.5);

        const url = canvas.toDataURL('image/png');
        if (!cancelled && url && url.startsWith('data:image/png')) {
          setBitmapStrip({
            url,
            widthCss: singleTileWidthCss,
            heightCss,
            firstHalfTiles: plan.firstHalfTiles,
            secondHalfTiles: plan.secondHalfTiles,
          });
        }
      } catch {
        if (!cancelled) setBitmapStrip(null);
      }
    };

    renderBitmapStrip();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!cancelled) renderBitmapStrip();
        })
        .catch(() => {});
    }
    return () => {
      cancelled = true;
    };
  }, [isTvWebView, cleanNoticeText]);

  const itemsKey = useMemo(
    () =>
      bitmapStrip
        ? `bmp\u0001${bitmapStrip.widthCss}\u0001${bitmapStrip.firstHalfTiles}\u0001${bitmapStrip.secondHalfTiles}\u0001${cleanNoticeText}`
        : `${firstHalf.length}\u0001${firstHalf[0] || ''}`,
    [bitmapStrip, cleanNoticeText, firstHalf]
  );

  const viewportRef = useRef<HTMLDivElement | null>(null);
  const trackRef = useRef<HTMLDivElement | null>(null);
  const firstHalfRef = useRef<HTMLDivElement | null>(null);
  const secondHalfRef = useRef<HTMLDivElement | null>(null);
  const animRef = useRef<Animation | null>(null);
  const animShiftPxRef = useRef<number>(0);
  const animDurationMsRef = useRef<number>(0);
  const lastCheckedAnimTimeRef = useRef<number | null>(null);
  const stuckChecksRef = useRef<number>(0);
  const ensureMarqueeRunningRef = useRef<((forceRestart?: boolean) => void) | null>(null);
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;

  const [useCssFallback, setUseCssFallback] = useState<boolean>(false);

  // Drive scrolling via pixel-exact GPU compositor Web Animation (immune to 1Hz React clock ticks & transform-measurement drift)
  useEffect(() => {
    const viewportEl = viewportRef.current;
    const trackEl = trackRef.current;
    const firstHalfEl = firstHalfRef.current;
    const secondHalfEl = secondHalfRef.current;
    if (!trackEl || !firstHalfEl) return;

    if (typeof trackEl.animate !== 'function') {
      setUseCssFallback(true);
      return;
    }

    setUseCssFallback(false);
    let disposed = false;
    let pendingRafId: number | null = null;
    lastCheckedAnimTimeRef.current = null;
    stuckChecksRef.current = 0;

    const getStageScale = (): number => {
      if (viewportEl && viewportEl.offsetWidth > 0) {
        const vpRectW = viewportEl.getBoundingClientRect().width;
        const computedScale = vpRectW / viewportEl.offsetWidth;
        if (Number.isFinite(computedScale) && computedScale > 0.05) {
          return computedScale;
        }
      }
      return 1;
    };

    const measureLocalHalfStride = (): number => {
      // Prefer untransformed layout coordinates (offsetLeft / offsetWidth) so live translate3d()
      // and ancestor CSS scale() never introduce floating-point drift or spurious restarts
      if (secondHalfEl) {
        const localDelta = secondHalfEl.offsetLeft - firstHalfEl.offsetLeft;
        if (Number.isFinite(localDelta) && localDelta > 10) {
          return localDelta;
        }
      }
      if (firstHalfEl.offsetWidth > 10) {
        return firstHalfEl.offsetWidth;
      }
      if (firstHalfEl.scrollWidth > 10) {
        return firstHalfEl.scrollWidth;
      }
      // Last-resort fallback using static viewport scale
      const ancestorScale = getStageScale();
      const rectW = firstHalfEl.getBoundingClientRect().width;
      if (Number.isFinite(rectW) && rectW > 10) {
        return rectW / ancestorScale;
      }
      return 0;
    };

    const startOrUpdateAnimation = (forceRestart = false) => {
      pendingRafId = null;
      if (disposed) return;
      const halfWidthPx = measureLocalHalfStride();
      const baseTiming = computeSmoothMarqueeTiming(halfWidthPx, normSpeed, durationSec);
      if (baseTiming.shiftPx <= 0) return;

      // On Android TV WebView, snap scroll velocity to an exact integer physical pixel step
      // per 60Hz VSync (1, 2, 3... px/frame) to eliminate 1px/2px pulldown judder
      const effectivePxPerSec = isTvWebView
        ? snapTvMarqueeVelocity(baseTiming.pxPerSec, getStageScale(), 60)
        : baseTiming.pxPerSec;
      const timing =
        effectivePxPerSec !== baseTiming.pxPerSec
          ? {
              shiftPx: baseTiming.shiftPx,
              pxPerSec: effectivePxPerSec,
              durationMs: Math.max(4000, Math.round((baseTiming.shiftPx / effectivePxPerSec) * 1000)),
            }
          : baseTiming;

      const prevAnim = animRef.current;
      const hasActiveAnim = Boolean(
        prevAnim && (prevAnim.playState === 'running' || prevAnim.playState === 'paused')
      );
      if (
        !forceRestart &&
        !shouldRestartMarqueeAnimation(
          animShiftPxRef.current,
          animDurationMsRef.current,
          timing.shiftPx,
          timing.durationMs,
          hasActiveAnim
        )
      ) {
        if (prevAnim) {
          try {
            if (pausedRef.current && prevAnim.playState !== 'paused') {
              prevAnim.pause();
            } else if (!pausedRef.current && prevAnim.playState !== 'running') {
              lastCheckedAnimTimeRef.current = null;
              stuckChecksRef.current = 0;
              prevAnim.play();
            }
          } catch {
            // Ignore play/pause state errors
          }
        }
        return;
      }

      const prevCurrentTime =
        prevAnim && typeof prevAnim.currentTime === 'number' ? prevAnim.currentTime : 0;
      const nextStartTime = computeSeamlessProgressMs(
        prevCurrentTime,
        animDurationMsRef.current,
        timing.durationMs
      );

      if (prevAnim) {
        try {
          prevAnim.cancel();
        } catch {
          // Ignore cancel errors on detached elements
        }
      }

      const anim = trackEl.animate(
        [
          { transform: 'translate3d(0px, 0px, 0px)' },
          { transform: `translate3d(${-timing.shiftPx}px, 0px, 0px)` },
        ],
        {
          duration: timing.durationMs,
          iterations: Infinity,
          easing: 'linear',
        }
      );

      if (nextStartTime > 0) {
        try {
          anim.currentTime = nextStartTime;
        } catch {
          // Ignore seek errors
        }
      }
      if (pausedRef.current) {
        anim.pause();
      }

      animRef.current = anim;
      animShiftPxRef.current = timing.shiftPx;
      animDurationMsRef.current = timing.durationMs;
      lastCheckedAnimTimeRef.current = null;
      stuckChecksRef.current = 0;
      trackEl.dataset.marqueeShiftPx = String(timing.shiftPx);
      trackEl.dataset.marqueePxPerSec = String(timing.pxPerSec);
    };

    ensureMarqueeRunningRef.current = (forceRestart = false) => {
      if (disposed) return;
      startOrUpdateAnimation(forceRestart);
    };

    const scheduleUpdate = () => {
      if (disposed || pendingRafId !== null) return;
      pendingRafId = requestAnimationFrame(() => startOrUpdateAnimation(false));
    };

    scheduleUpdate();

    let resizeObserver: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => {
        scheduleUpdate();
      });
      resizeObserver.observe(firstHalfEl);
    }

    if (typeof document !== 'undefined' && document.fonts && document.fonts.ready) {
      document.fonts.ready
        .then(() => {
          if (!disposed) scheduleUpdate();
        })
        .catch(() => {});
    }

    const handleVisibilityResume = () => {
      if (disposed || pausedRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      lastCheckedAnimTimeRef.current = null;
      stuckChecksRef.current = 0;
      scheduleUpdate();
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', handleVisibilityResume);
    }
    if (typeof window !== 'undefined') {
      window.addEventListener('pageshow', handleVisibilityResume);
    }

    // Lightweight liveness watchdog: requires 2 consecutive frozen intervals (>= 8s) before
    // restarting so transient GC or splash transitions never cause spurious mid-scroll hitches.
    const livenessTimer = setInterval(() => {
      if (disposed || pausedRef.current) return;
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const anim = animRef.current;
      if (!anim || anim.playState === 'idle' || anim.playState === 'finished') {
        startOrUpdateAnimation(true);
        return;
      }
      if (anim.playState === 'paused') {
        try {
          lastCheckedAnimTimeRef.current = null;
          stuckChecksRef.current = 0;
          anim.play();
        } catch {
          startOrUpdateAnimation(true);
        }
        return;
      }
      const curTime = typeof anim.currentTime === 'number' ? anim.currentTime : null;
      if (
        curTime !== null &&
        lastCheckedAnimTimeRef.current !== null &&
        Math.abs(curTime - lastCheckedAnimTimeRef.current) < 10
      ) {
        stuckChecksRef.current += 1;
        if (stuckChecksRef.current === 2) {
          startOrUpdateAnimation(true);
        } else if (stuckChecksRef.current >= 3) {
          try {
            anim.cancel();
          } catch {
            // Ignore cancel errors
          }
          animRef.current = null;
          setUseCssFallback(true);
        }
      } else {
        stuckChecksRef.current = 0;
        lastCheckedAnimTimeRef.current = curTime;
      }
    }, 4000);

    return () => {
      disposed = true;
      ensureMarqueeRunningRef.current = null;
      clearInterval(livenessTimer);
      if (typeof document !== 'undefined') {
        document.removeEventListener('visibilitychange', handleVisibilityResume);
      }
      if (typeof window !== 'undefined') {
        window.removeEventListener('pageshow', handleVisibilityResume);
      }
      if (pendingRafId !== null) {
        cancelAnimationFrame(pendingRafId);
        pendingRafId = null;
      }
      if (resizeObserver) {
        resizeObserver.disconnect();
      }
      if (animRef.current) {
        try {
          animRef.current.cancel();
        } catch {
          // Ignore cleanup errors
        }
        animRef.current = null;
      }
      animShiftPxRef.current = 0;
      animDurationMsRef.current = 0;
    };
  }, [itemsKey, normSpeed, durationSec, isTvWebView]);

  // Pause/resume compositor animation cleanly, resetting watchdog baseline on unpause
  useEffect(() => {
    const anim = animRef.current;
    if (!anim) {
      if (!paused) {
        lastCheckedAnimTimeRef.current = null;
        stuckChecksRef.current = 0;
        ensureMarqueeRunningRef.current?.(false);
      }
      return;
    }
    try {
      if (paused && anim.playState !== 'paused') {
        anim.pause();
      } else if (!paused) {
        lastCheckedAnimTimeRef.current = null;
        stuckChecksRef.current = 0;
        if (anim.playState === 'idle' || anim.playState === 'finished') {
          ensureMarqueeRunningRef.current?.(true);
        } else if (anim.playState !== 'running') {
          anim.play();
        }
      }
    } catch {
      if (!paused) {
        ensureMarqueeRunningRef.current?.(true);
      }
    }
  }, [paused]);

  const effectiveBgColor = isTvWebView ? toOpaqueTickerBg(bgColor) : bgColor;

  return (
    <div
      data-testid="tv-bottom-ticker"
      data-weather-surface="ticker"
      data-weather-surface-id="bottom-ticker"
      data-ann-speed={normSpeed}
      style={
        floatingPill
          ? {
              backgroundColor: bgImage ? 'transparent' : effectiveBgColor,
              backgroundImage: bgImage,
              borderColor,
              borderRadius: '10px',
              ...(isTvWebView
                ? {}
                : { boxShadow: '0 8px 24px rgba(0, 0, 0, 0.36), inset 0 1px 0 rgba(255, 255, 255, 0.12)' }),
              contain: 'layout style paint',
              transform: 'translate3d(0, 0, 0)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              willChange: 'transform',
            }
          : {
              backgroundColor: bgImage ? 'transparent' : effectiveBgColor,
              backgroundImage: bgImage,
              borderTopColor: borderColor,
              contain: 'layout style paint',
              transform: 'translate3d(0, 0, 0)',
              backfaceVisibility: 'hidden',
              WebkitBackfaceVisibility: 'hidden',
              willChange: 'transform',
            }
      }
      className={
        floatingPill
          ? 'absolute bottom-[6px] left-[18px] right-[18px] h-[29px] border px-3 flex items-center overflow-hidden shrink-0 z-20'
          : 'absolute bottom-0 inset-x-0 w-full h-[32px] border-t px-4 flex items-center overflow-hidden shrink-0 z-20'
      }
    >
      <div
        style={{
          backgroundColor: labelBgColor,
          color: accentColor,
          ...(labelBorderColor ? { border: `1px solid ${labelBorderColor}` } : {}),
        }}
        className={
          solidLabelPill
            ? 'flex items-center shrink-0 px-2.5 py-[3px] mr-3 rounded-[5px] text-[11px] font-black tracking-wide z-10 shadow-sm'
            : 'flex items-center gap-2 shrink-0 pr-3 border-r border-white/20 text-xs font-bold z-10'
        }
      >
        <span>{solidLabelPill ? (isEn ? 'NOTICE:' : 'सूचना / NOTICE:') : isEn ? 'NOTICE:' : 'सूचना:'}</span>
      </div>
      <div
        ref={viewportRef}
        className="flex-1 h-full overflow-hidden relative whitespace-nowrap flex items-center tv-marquee-viewport"
      >
        <div
          ref={trackRef}
          data-testid="tv-marquee-track"
          data-marquee-duration={durationSec}
          data-marquee-engine={useCssFallback ? 'css' : 'waapi'}
          data-marquee-mode={bitmapStrip ? 'bitmap' : 'dom'}
          style={
            useCssFallback
              ? {
                  animationDuration: `${durationSec}s`,
                  animationPlayState: paused ? 'paused' : 'running',
                }
              : undefined
          }
          className={`${useCssFallback ? 'animate-marquee' : 'tv-marquee-track'} text-sm text-white/95 font-bold`}
        >
          {bitmapStrip ? (
            <>
              <div ref={firstHalfRef} className="inline-flex items-center shrink-0">
                {Array.from({ length: bitmapStrip.firstHalfTiles }, (_, idx) => (
                  <img
                    key={`bmp-a-${idx}`}
                    src={bitmapStrip.url}
                    width={bitmapStrip.widthCss}
                    height={bitmapStrip.heightCss}
                    alt={idx === 0 ? cleanNoticeText : ''}
                    aria-hidden={idx > 0 ? true : undefined}
                    decoding="sync"
                    draggable={false}
                    className="tv-marquee-bitmap-tile"
                    style={{ width: `${bitmapStrip.widthCss}px`, height: `${bitmapStrip.heightCss}px` }}
                  />
                ))}
              </div>
              <div ref={secondHalfRef} className="inline-flex items-center shrink-0" aria-hidden="true">
                {Array.from({ length: bitmapStrip.secondHalfTiles }, (_, idx) => (
                  <img
                    key={`bmp-b-${idx}`}
                    src={bitmapStrip.url}
                    width={bitmapStrip.widthCss}
                    height={bitmapStrip.heightCss}
                    alt=""
                    decoding="sync"
                    draggable={false}
                    className="tv-marquee-bitmap-tile"
                    style={{ width: `${bitmapStrip.widthCss}px`, height: `${bitmapStrip.heightCss}px` }}
                  />
                ))}
              </div>
            </>
          ) : (
            <>
              <div ref={firstHalfRef} className="inline-flex items-center shrink-0">
                {firstHalf.map((item, idx) => (
                  <span
                    key={`a-${idx}`}
                    className="inline-block pr-[8ch]"
                    aria-hidden={idx > 0 ? true : undefined}
                  >
                    {item}
                  </span>
                ))}
              </div>
              <div ref={secondHalfRef} className="inline-flex items-center shrink-0" aria-hidden="true">
                {secondHalf.map((item, idx) => (
                  <span key={`b-${idx}`} className="inline-block pr-[8ch]">
                    {item}
                  </span>
                ))}
              </div>
            </>
          )}
        </div>
        {/* Static lightweight edge fades (zero per-frame mask-image alpha blitting or extra render surfaces) */}
        <span
          aria-hidden="true"
          style={{
            background: `linear-gradient(to right, ${effectiveBgColor} 0%, transparent 100%)`,
          }}
          className="pointer-events-none absolute left-0 top-0 bottom-0 w-[14px] z-[2]"
        />
        <span
          aria-hidden="true"
          style={{
            background: `linear-gradient(to left, ${effectiveBgColor} 0%, transparent 100%)`,
          }}
          className="pointer-events-none absolute right-0 top-0 bottom-0 w-[14px] z-[2]"
        />
      </div>
      {floatingPill && themeBadgeText && (
        <span
          data-testid="tv-liquid-ticker-index"
          className="ml-2.5 pl-2 border-l border-white/15 text-[10.5px] font-bold text-white/70 android-num shrink-0 z-10"
        >
          {themeBadgeText}
        </span>
      )}
    </div>
  );
});

/**
 * Authentic Floating Golden Dust Particles Overlay matching Kotlin Screens.kt Dust()
 * - Background layer decreased by 10% (38 warm golden bokeh orbs + 108 shimmering motes, 0.90 alpha scale)
 * - Foreground layer set to 5% by default (default level = 5%)
 * - Hardware-accelerated alpha compositing (no CSS mix-blend-mode backdrop readback flicker)
 */
const DEFAULT_DUST_PALETTE: TvThemeDustPalette = {
  bokehCoreRgb: '255, 252, 228',
  bokehMidRgb: '255, 228, 122',
  bokehOuterRgb: '245, 197, 24',
  moteCoreRgb: '255, 255, 248',
  moteMidRgb: '255, 244, 182',
  moteOuterRgb: '245, 197, 24',
  alphaMultiplier: 1.0,
};

const DustCanvas = React.memo(function DustCanvas({
  layer = 'all',
  level = 5,
  paused = false,
  avoidBottomTicker = false,
  palette = DEFAULT_DUST_PALETTE,
}: {
  layer?: 'back' | 'front' | 'all';
  level?: number;
  paused?: boolean;
  avoidBottomTicker?: boolean;
  palette?: TvThemeDustPalette;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const levelRef = useRef<number>(level);
  levelRef.current = level;
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const { profile: tvProfile } = useTvAnimationProfile();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const DW = 960;
    const DH = 540;
    const bufW = tvProfile.dustWidth;
    const bufH = tvProfile.dustHeight;
    if (canvas.width !== bufW) canvas.width = bufW;
    if (canvas.height !== bufH) canvas.height = bufH;
    // Scale logical 960x540 coordinates into adaptive backing buffer (384x216 on TCL T6D, 480x270 on T6C/desktop)
    ctx.setTransform(bufW / DW, 0, 0, bufH / DH, 0, 0);
    const themeAlphaMul = (palette.alphaMultiplier ?? 1.0) * (tvProfile.useLighterBlend ? 1.0 : 1.12);

    // Pre-render the large soft bokeh radial gradient halo ONCE into an offscreen 64x64 sprite
    const bokehSprite = document.createElement('canvas');
    bokehSprite.width = 64;
    bokehSprite.height = 64;
    const bCtx = bokehSprite.getContext('2d');
    if (bCtx) {
      const grad = bCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
      grad.addColorStop(0, `rgba(${palette.bokehCoreRgb}, 0.98)`);
      grad.addColorStop(0.32, `rgba(${palette.bokehMidRgb}, 0.82)`);
      grad.addColorStop(0.68, `rgba(${palette.bokehOuterRgb}, 0.38)`);
      grad.addColorStop(1, `rgba(${palette.bokehOuterRgb}, 0)`);
      bCtx.fillStyle = grad;
      bCtx.fillRect(0, 0, 64, 64);
    }

    // Optional contrasting accent bokeh sprite (e.g. warm gold accent orbs during Masjid Horizon cool night, or sky-blue orbs during warm daytime)
    let accentBokehSprite: HTMLCanvasElement | null = null;
    if (palette.accentBokehCoreRgb && palette.accentBokehMidRgb && palette.accentBokehOuterRgb) {
      accentBokehSprite = document.createElement('canvas');
      accentBokehSprite.width = 64;
      accentBokehSprite.height = 64;
      const abCtx = accentBokehSprite.getContext('2d');
      if (abCtx) {
        const aGrad = abCtx.createRadialGradient(32, 32, 0, 32, 32, 32);
        aGrad.addColorStop(0, `rgba(${palette.accentBokehCoreRgb}, 0.95)`);
        aGrad.addColorStop(0.36, `rgba(${palette.accentBokehMidRgb}, 0.76)`);
        aGrad.addColorStop(0.72, `rgba(${palette.accentBokehOuterRgb}, 0.32)`);
        aGrad.addColorStop(1, `rgba(${palette.accentBokehOuterRgb}, 0)`);
        abCtx.fillStyle = aGrad;
        abCtx.fillRect(0, 0, 64, 64);
      }
    }

    // Pre-render the fine glowing mote sprite (16x16) for crisp themed dust specks with soft halo
    const moteSprite = document.createElement('canvas');
    moteSprite.width = 16;
    moteSprite.height = 16;
    const mCtx = moteSprite.getContext('2d');
    if (mCtx) {
      const mGrad = mCtx.createRadialGradient(8, 8, 0, 8, 8, 8);
      mGrad.addColorStop(0, `rgba(${palette.moteCoreRgb}, 1)`);
      mGrad.addColorStop(0.45, `rgba(${palette.moteMidRgb}, 0.95)`);
      mGrad.addColorStop(0.78, `rgba(${palette.moteOuterRgb}, 0.42)`);
      mGrad.addColorStop(1, `rgba(${palette.moteOuterRgb}, 0)`);
      mCtx.fillStyle = mGrad;
      mCtx.fillRect(0, 0, 16, 16);
    }

    // Adaptive bokeh & shimmering mote counts tailored to TV tier while preserving lush appearance
    const big = Array.from({ length: tvProfile.dustBigCount }, (_, i) => ({
      x: ((i * 137.5) % DW) + (Math.random() - 0.5) * 25,
      y: ((i * 79.3) % DH) + (Math.random() - 0.5) * 25,
      r: Math.random() * 19 + 10,
      vx: (Math.random() - 0.5) * 4.2,
      vy: -(Math.random() * 4.5 + 2.5),
      a: Math.min(0.63, Math.random() * 0.32 + 0.25),
      ph: Math.random() * Math.PI * 2,
      fr: Math.random() * 0.45 + 0.2,
      sw: Math.random() * 0.5 + 0.25,
    }));

    const small = Array.from({ length: tvProfile.dustSmallCount }, (_, i) => ({
      x: ((i * 97.1) % DW) + (Math.random() - 0.5) * 15,
      y: ((i * 53.7) % DH) + (Math.random() - 0.5) * 15,
      r: Math.random() * 2.35 + 1.2,
      vx: (Math.random() - 0.5) * 3.8,
      vy: -(Math.random() * 5.8 + 3.0),
      a: Math.min(0.86, Math.random() * 0.45 + 0.40),
      ph: Math.random() * Math.PI * 2,
      fr: Math.random() * 0.65 + 0.3,
      sw: Math.random() * 0.55 + 0.25,
    }));

    const loop = createTvAnimationLoop({
      isPaused: () => pausedRef.current,
      getMinFrameMs: (p) => p.canvasMinFrameMs,
      slotIndex: layer === 'front' ? 1 : undefined,
      totalSlots: 2,
      sampleGovernor: layer === 'back' || layer === 'all',
      onFrame: ({ nowMs, dtSec: dt }) => {
        const ts = nowMs / 1000;

        ctx.clearRect(0, 0, DW, DH);
        ctx.globalCompositeOperation = tvProfile.useLighterBlend ? 'lighter' : 'source-over';

        if (layer === 'back' || layer === 'all') {
          for (let i = 0; i < big.length; i++) {
            const p = big[i];
            p.y += p.vy * dt;
            p.x += (p.vx + Math.sin((ts * 0.5) * p.sw + p.ph) * 3.8) * dt;
            if (p.y < -35) {
              p.y = DH + 35;
              p.x = Math.random() * DW;
            }
            if (p.x < -35) p.x = DW + 35;
            if (p.x > DW + 35) p.x = -35;

            const al = p.a * 0.90 * themeAlphaMul * (0.70 + 0.30 * Math.sin(ts * p.fr + p.ph));
            ctx.globalAlpha = Math.max(0.04, Math.min(0.84, al));
            const orbSprite = accentBokehSprite && i % 3 === 0 ? accentBokehSprite : bokehSprite;
            ctx.drawImage(orbSprite, p.x - p.r, p.y - p.r, p.r * 2, p.r * 2);
          }
        }

        const isFront = layer === 'front';
        const curLevel = levelRef.current;
        const maxFrontCap = Math.min(85, Math.round(small.length * 0.55));
        const frontCount = curLevel <= 0 ? 0 : Math.max(2, Math.round(maxFrontCap * (curLevel / 100)));
        // Direct index iteration — zero per-frame Array.slice() GC allocations
        const backStartIdx = Math.min(Math.round(small.length * 0.34), Math.max(0, small.length - 1));
        const startIdx = isFront ? 0 : (layer === 'back' ? backStartIdx : 0);
        const endIdx = isFront ? Math.min(frontCount, small.length) : small.length;
        const alphaScale = (isFront ? Math.max(0.22, (curLevel / 100) * 1.50) : 0.90) * themeAlphaMul;

        for (let i = startIdx; i < endIdx; i++) {
          const p = small[i];
          p.y += p.vy * dt;
          p.x += (p.vx + Math.sin((ts / 1.5) * p.sw + p.ph) * 2.8) * dt;
          if (p.y < -8) {
            p.y = DH + 8;
            p.x = Math.random() * DW;
          }
          if (p.x < -8) p.x = DW + 8;
          if (p.x > DW + 8) p.x = -8;

          const twinkle = 0.48 + 0.52 * Math.abs(Math.sin(ts * p.fr + p.ph));
          const al = p.a * twinkle * alphaScale;
          ctx.globalAlpha = Math.max(0.05, Math.min(0.92, al));
          const d = p.r * 2.75;
          ctx.drawImage(moteSprite, p.x - d * 0.5, p.y - d * 0.5, d, d);
        }

        ctx.globalAlpha = 1.0;
      },
    });

    if (!paused) {
      loop.start();
    }
    return () => {
      loop.stop();
      bokehSprite.width = 0;
      bokehSprite.height = 0;
      if (accentBokehSprite) {
        accentBokehSprite.width = 0;
        accentBokehSprite.height = 0;
      }
      moteSprite.width = 0;
      moteSprite.height = 0;
    };
  }, [layer, paused, palette, tvProfile]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={`tv-dust-canvas-${layer}`}
      width={tvProfile.dustWidth}
      height={tvProfile.dustHeight}
      style={{
        width: '100%',
        height: layer === 'front' && avoidBottomTicker ? 'calc(100% - 34px)' : '100%',
        transform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        contain: 'strict',
      }}
      className={`absolute top-0 left-0 right-0 pointer-events-none ${layer === 'front' ? 'z-50' : 'z-[5]'} ${
        paused ? 'opacity-0 invisible' : 'opacity-100 visible'
      }`}
    />
  );
});

const DEFAULT_CLOCK_PALETTE: TvThemeClockPalette = {
  dialInner: '#03120C',
  dialOuter: '#010806',
  outerBorder: '#C9A41C',
  numerals: '#E0B81A',
  hands: '#F0C419',
  secondHand: '#E53B3B',
  centerOuter: '#E0A800',
  centerInner: '#DD2222',
};

/** Analog Clock Canvas matching Kotlin Screens.kt with offscreen dial caching for 60fps Android TV performance */
const AnalogClockCanvas = React.memo(
  function AnalogClockCanvas({
    simulatedDate,
    palette = DEFAULT_CLOCK_PALETTE,
  }: {
    simulatedDate: Date;
    palette?: TvThemeClockPalette;
  }) {
    const canvasRef = useRef<HTMLCanvasElement | null>(null);
    const dialCacheRef = useRef<HTMLCanvasElement | null>(null);
    const dialPaletteKeyRef = useRef<string>('');

    useEffect(() => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const w = 202;
      const h = 202;
      const cx = w / 2;
      const cy = h / 2;
      const k = w / 400; // Face is drawn on 400x400 grid
      const paletteKey = `${palette.dialInner}|${palette.dialOuter}|${palette.outerBorder}|${palette.numerals}`;

      // Build static dial cache once per theme palette
      if (!dialCacheRef.current || dialPaletteKeyRef.current !== paletteKey) {
        const dial = document.createElement('canvas');
        dial.width = w;
        dial.height = h;
        const dCtx = dial.getContext('2d');
        if (dCtx) {
          const pt = (x: number, y: number) => ({
            x: cx + (x - 200) * k,
            y: cy + (y - 200) * k,
          });

          // 1. Dial gradient filling the full single-border clock face
          const grad = dCtx.createRadialGradient(cx, cy, 0, cx, cy, 195 * k);
          grad.addColorStop(0, palette.dialInner);
          grad.addColorStop(1, palette.dialOuter);
          dCtx.beginPath();
          dCtx.arc(cx, cy, 195 * k, 0, Math.PI * 2);
          dCtx.fillStyle = grad;
          dCtx.fill();

          // 2. Single outer border circle
          dCtx.beginPath();
          dCtx.arc(cx, cy, 195 * k, 0, Math.PI * 2);
          dCtx.strokeStyle = palette.outerBorder;
          dCtx.lineWidth = 2.5 * k;
          dCtx.stroke();

          // 3. Hour numbers (1 to 12) in bold serif numerals
          dCtx.fillStyle = palette.numerals;
          dCtx.textAlign = 'center';
          dCtx.textBaseline = 'middle';
          for (let hNum = 1; hNum <= 12; hNum++) {
            const isQuarter = hNum % 3 === 0;
            dCtx.font = `bold ${Math.round((isQuarter ? 42 : 36) * k)}px serif`;
            const a = (hNum * 30 * Math.PI) / 180;
            const sn = Math.sin(a);
            const cs = Math.cos(a);
            const pos = pt(200 + sn * 150, 200 - cs * 150);
            dCtx.fillText(String(hNum), pos.x, pos.y + 1 * k);
          }

          dialCacheRef.current = dial;
          dialPaletteKeyRef.current = paletteKey;
        }
      }

      ctx.clearRect(0, 0, w, h);
      if (dialCacheRef.current) {
        ctx.drawImage(dialCacheRef.current, 0, 0);
      }

      // Time calculations
      const sec = simulatedDate.getSeconds();
      const min = simulatedDate.getMinutes() + sec / 60;
      const hr = (simulatedDate.getHours() % 12) + min / 60;

      // 5. Tapered Hour Hand
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((hr * 30 * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo((196 - 200) * k, (200 - 200) * k);
      ctx.lineTo((204 - 200) * k, (204 - 200) * k);
      ctx.lineTo((200 - 200) * k, (108 - 200) * k);
      ctx.closePath();
      ctx.fillStyle = palette.hands;
      ctx.fill();
      ctx.restore();

      // 6. Tapered Minute Hand
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((min * 6 * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo((195 - 200) * k, (200 - 200) * k);
      ctx.lineTo((205 - 200) * k, (205 - 200) * k);
      ctx.lineTo((200 - 200) * k, (46 - 200) * k);
      ctx.closePath();
      ctx.fillStyle = palette.hands;
      ctx.fill();
      ctx.restore();

      // 7. Second Hand with tail
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((sec * 6 * Math.PI) / 180);
      ctx.beginPath();
      ctx.moveTo(0, 32 * k); // Tail
      ctx.lineTo(0, -166 * k); // Tip
      ctx.strokeStyle = palette.secondHand;
      ctx.lineWidth = 2.5 * k;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.restore();

      // 8. Center Cap
      ctx.beginPath();
      ctx.arc(cx, cy, 7 * k, 0, Math.PI * 2);
      ctx.fillStyle = palette.centerOuter;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(cx, cy, 3 * k, 0, Math.PI * 2);
      ctx.fillStyle = palette.centerInner;
      ctx.fill();
    }, [simulatedDate, palette]);

    useEffect(() => {
      return () => {
        if (dialCacheRef.current) {
          dialCacheRef.current.width = 0;
          dialCacheRef.current.height = 0;
          dialCacheRef.current = null;
        }
      };
    }, []);

    return (
      <canvas
        ref={canvasRef}
        width={202}
        height={202}
        className="w-full h-full block"
        style={{ transform: 'translate3d(0, 0, 0)', backfaceVisibility: 'hidden' }}
      />
    );
  },
  (prev, next) =>
    prev.palette === next.palette &&
    Math.floor(prev.simulatedDate.getTime() / 1000) === Math.floor(next.simulatedDate.getTime() / 1000)
);


/** Format seconds to HH:MM:SS */
function formatSecondsToHMS(secs: number): string {
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
}

/** Countdown Ring SVG with silky sub-second motion and gentle luminescence */
const CountdownRing = React.memo(function CountdownRing({
  secondsRemaining,
  spanSeconds,
  active = true,
}: {
  secondsRemaining: number;
  spanSeconds: number;
  active?: boolean;
}) {
  const safeSpan = Math.max(1, spanSeconds);
  const fraction = Math.min(1, Math.max(0, 1 - Math.max(0, secondsRemaining) / safeSpan));
  const radius = 202;
  const strokeWidth = 12;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - fraction * circumference;

  const angle = fraction * 2 * Math.PI - Math.PI / 2;
  const headX = 210 + radius * Math.cos(angle);
  const headY = 210 + radius * Math.sin(angle);

  const isLastMinute = secondsRemaining <= 60;

  const arcGlow1Ref = useRef<SVGCircleElement | null>(null);
  const arcGlow2Ref = useRef<SVGCircleElement | null>(null);
  const arcAmbientRef = useRef<SVGCircleElement | null>(null);
  const arcMainRef = useRef<SVGCircleElement | null>(null);
  const arcSpecRef = useRef<SVGCircleElement | null>(null);
  const headGroupRef = useRef<SVGGElement | null>(null);
  const headBloomRef = useRef<SVGCircleElement | null>(null);

  const nowInit = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const trackerRef = useRef(
    createSmoothCountdownTracker({
      secondsRemaining,
      spanSeconds: safeSpan,
      active,
      nowMs: nowInit,
    })
  );
  const metaRef = useRef({ isLastMinute, active });
  metaRef.current.isLastMinute = isLastMinute;
  metaRef.current.active = active;

  syncSmoothCountdownTracker(trackerRef.current, {
    secondsRemaining,
    spanSeconds: safeSpan,
    active,
    nowMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
  });

  useEffect(() => {
    const applyProgress = (p: number, pulse: number) => {
      const offsetStr = String(circumference - p * circumference);
      const visible = p > 0.005 ? 'visible' : 'hidden';
      const arcs = [
        arcGlow1Ref.current,
        arcGlow2Ref.current,
        arcAmbientRef.current,
        arcMainRef.current,
        arcSpecRef.current,
      ];
      for (const el of arcs) {
        if (!el) continue;
        el.setAttribute('stroke-dashoffset', offsetStr);
        el.style.visibility = visible;
      }
      if (headGroupRef.current) {
        const a = p * 2 * Math.PI - Math.PI / 2;
        const x = 210 + radius * Math.cos(a);
        const y = 210 + radius * Math.sin(a);
        headGroupRef.current.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      }
      if (headBloomRef.current) {
        const baseR = metaRef.current.isLastMinute ? strokeWidth * 2.05 : strokeWidth * 1.65;
        headBloomRef.current.setAttribute('r', (baseR + pulse * 2.2).toFixed(2));
      }
    };

    const startNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    applyProgress(
      sampleSmoothCountdownProgress(trackerRef.current, startNow),
      active ? computeBreathingPulse(startNow, isLastMinute ? 1600 : 2600) : 0.5
    );

    if (!active) return;

    const frameGateMs = isAndroidTvWebViewRuntime() ? 30 : 0;
    let rafId = 0;
    let lastDraw = startNow;

    const loop = (frameNow: number) => {
      rafId = requestAnimationFrame(loop);
      if (typeof document !== 'undefined' && document.hidden) return;
      if (frameGateMs === 0 || frameNow - lastDraw >= frameGateMs) {
        lastDraw = frameNow;
        const p = sampleSmoothCountdownProgress(trackerRef.current, frameNow);
        const pulse = computeBreathingPulse(frameNow, metaRef.current.isLastMinute ? 1600 : 2600);
        applyProgress(p, pulse);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, circumference]);

  return (
    <svg viewBox="0 0 420 420" className="w-full h-full absolute inset-0 z-20 overflow-visible pointer-events-none">
      <defs>
        <linearGradient id="goldGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F5C518" />
          <stop offset="50%" stopColor="#FEF08A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>

        <linearGradient id="purpleRedYellowGradient" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#9333EA" />
          <stop offset="30%" stopColor="#A855F7" />
          <stop offset="60%" stopColor="#EF4444" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>

        <radialGradient id="countdownHeadHaloGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.92" />
          <stop offset="40%" stopColor="#EF4444" stopOpacity="0.54" />
          <stop offset="72%" stopColor="#EF4444" stopOpacity="0.16" />
          <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
        </radialGradient>

        <radialGradient id="countdownCalmHeadHaloGrad" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FEF08A" stopOpacity="0.86" />
          <stop offset="44%" stopColor="#F5C518" stopOpacity="0.38" />
          <stop offset="76%" stopColor="#F5C518" stopOpacity="0.10" />
          <stop offset="100%" stopColor="#F5C518" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Dark Circular Track Base */}
      <circle
        cx="210"
        cy="210"
        r={radius}
        fill="none"
        stroke="#16191E"
        strokeWidth={strokeWidth}
      />
      <circle
        cx="210"
        cy="210"
        r={radius + strokeWidth / 2}
        fill="none"
        stroke="rgba(255, 255, 255, 0.11)"
        strokeWidth={1}
      />
      <circle
        cx="210"
        cy="210"
        r={radius - strokeWidth / 2}
        fill="none"
        stroke="rgba(255, 255, 255, 0.07)"
        strokeWidth={1}
      />

      {/* GPU-Composited Zero-Blur Luminescence Layers (replaces expensive SVG feGaussianBlur on Android TV) */}
      {active && isLastMinute && (
        <>
          <circle
            ref={arcGlow1Ref}
            cx="210"
            cy="210"
            r={radius}
            fill="none"
            stroke="url(#purpleRedYellowGradient)"
            strokeWidth={strokeWidth + 11}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform="rotate(-90 210 210)"
            opacity="0.24"
            className="animate-bar-glow"
            style={{ visibility: fraction > 0.005 ? 'visible' : 'hidden' }}
          />
          <circle
            ref={arcGlow2Ref}
            cx="210"
            cy="210"
            r={radius}
            fill="none"
            stroke="url(#purpleRedYellowGradient)"
            strokeWidth={strokeWidth + 5}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            transform="rotate(-90 210 210)"
            className="animate-bar-glow-subtle"
            style={{ visibility: fraction > 0.005 ? 'visible' : 'hidden' }}
          />
        </>
      )}

      {/* Subtle ambient glow when before last minute */}
      {!isLastMinute && (
        <circle
          ref={arcAmbientRef}
          cx="210"
          cy="210"
          r={radius}
          fill="none"
          stroke="#F5C518"
          strokeWidth={strokeWidth + 4}
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          strokeLinecap="round"
          transform="rotate(-90 210 210)"
          opacity="0.22"
          style={{ visibility: fraction > 0.005 ? 'visible' : 'hidden' }}
        />
      )}

      {/* Main Crisp Progress Arc */}
      <circle
        ref={arcMainRef}
        cx="210"
        cy="210"
        r={radius}
        fill="none"
        stroke={isLastMinute ? "url(#purpleRedYellowGradient)" : "url(#goldGradient)"}
        strokeWidth={strokeWidth}
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        transform="rotate(-90 210 210)"
        style={{ visibility: fraction > 0.005 ? 'visible' : 'hidden' }}
      />

      {/* Luminous Pearl Specular Highlight Filament Along Progress Arc */}
      <circle
        ref={arcSpecRef}
        cx="210"
        cy="210"
        r={radius}
        fill="none"
        stroke={isLastMinute ? "rgba(255, 236, 238, 0.56)" : "rgba(255, 253, 240, 0.52)"}
        strokeWidth={2.2}
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        strokeLinecap="round"
        transform="rotate(-90 210 210)"
        style={{ visibility: fraction > 0.005 ? 'visible' : 'hidden' }}
      />

      {/* Leading Head Jewel with Smooth Radial Gradient Halo */}
      <g ref={headGroupRef} transform={`translate(${headX.toFixed(2)} ${headY.toFixed(2)})`}>
        <circle
          ref={headBloomRef}
          cx={0}
          cy={0}
          r={isLastMinute ? strokeWidth * 2.05 : strokeWidth * 1.65}
          fill={isLastMinute ? "url(#countdownHeadHaloGrad)" : "url(#countdownCalmHeadHaloGrad)"}
        />
        <circle
          cx={0}
          cy={0}
          r={strokeWidth * 0.44}
          fill="#FFFFFF"
        />
      </g>
    </svg>
  );
});
