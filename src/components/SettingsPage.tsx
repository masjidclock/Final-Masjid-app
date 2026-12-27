import React, { useState, useEffect, useRef, useCallback } from 'react';
import { AppleTvBackground } from './MasjidThemePack';
import { MasjidHorizonBackground } from './MasjidHorizonBackground';
import { Theme5DynamicBackground } from './Theme5DynamicBackground';
import { Theme5BotanicalVideoBackground } from './Theme5BotanicalVideoBackground';
import { Theme5MistyCanopyBackground } from './Theme5MistyCanopyBackground';
import {
  getMasjidHorizonSpec,
  MASJID_HORIZON_VARIANT_ORDER,
  type MasjidHorizonPhaseOverride,
} from '../utils/masjidHorizonTheme';
import {
  getTheme5PhaseSpec,
  resolveTheme5DayPhase,
  THEME5_DAY_PHASE_ORDER,
  type Theme5DayPhaseOverride,
} from '../utils/theme5DynamicGlass';
import {
  MISTY_CANOPY_LAYOUT_OPTIONS,
  MISTY_CANOPY_THEME_ID,
  loadMistyCanopyLayoutVariant,
  saveMistyCanopyLayoutVariant,
  type MistyCanopyLayoutGroup,
  type MistyCanopyLayoutVariant,
} from '../utils/theme5MistyCanopy';
import {
  MasjidConfig,
  minToHHMM,
  toMin,
  fmt12,
  saveConfigToStorage,
  saveLocalTvThemePreference,
  computeAdjustedSunrise,
  computeAdjustedSunset,
  clone,
  computeHijriAndRamadan,
  formatHindiRoza,
  DEFAULT_TICK_VOLUMES,
  normalizeTickVolumes,
  normalizeRamadanMaghribAthanTickSettings,
  AppLanguage,
  saveAppLanguage,
  isTvRuntimeEnvironment,
  DEFAULT_CLOUD_SYNC_URL,
  SYNC_URL_STORAGE_KEY,
  MIN_ANN_SPEED,
  MAX_ANN_SPEED,
  normalizeAnnSpeed,
  getSyncAlAdhanData,
  getIstClockParts,
} from '../utils/prayerLogic';
import {
  resolveRowAwareFocusTarget,
  resolveRecoveredTvFocusId,
  type TvNavNode,
} from '../utils/tvRemoteNav';
import { isTheme1RedesignedMosque } from '../utils/theme1MosqueBackdrop';
import {
  Clock,
  Calendar,
  MapPin,
  Volume2,
  CheckCircle2,
  Check,
  Globe,
  Sparkles,
  RotateCcw,
  AlertCircle,
  Moon,
  Palette,
  CloudRain,
  Sun,
  Ban,
  ChevronDown,
  ChevronRight,
  Layers,
} from 'lucide-react';
import { DEFAULT_MASJID_ID, normalizeMasjidId } from '../utils/multiUserLogic';
import {
  DEFAULT_PROHIBITED_PRAYER_TIMES,
  PROHIBITED_PERIOD_ORDER,
  normalizeProhibitedPrayerTimes,
  updateProhibitedPeriodStart,
  updateProhibitedPeriodEnd,
  updateProhibitedPeriodDuration,
  type ProhibitedPeriodKey,
} from '../utils/ambientCardLogic';
import {
  TV_THEMES,
  TV_THEME_SUBMENUS,
  DEFAULT_TV_THEME_SUBMENU_ID,
  getTvThemeSubmenuById,
  getSubmenuIdForTheme,
  APPLE_WATCH_DIAL_MODES,
  WEATHER_CONDITION_MODES,
  PARTICLE_MODES,
  CLOCK_FACE_MODES,
  normalizeTvThemeId,
  normalizeTvThemeOptions,
  getTvThemeById,
  type TvThemeId,
  type TvThemeOptions,
  type TvThemeSubmenuId,
} from '../utils/tvThemes';
import {
  saveAppleLiquidThemeIndex,
  saveAppleLiquidDialStyle,
  type AppleWatchDialStyle,
} from '../themes/appleThemes';
import { tvAudio } from '../utils/audioEngine';
import { TvRemoteTextFieldEditor } from './TvRemoteTextFieldEditor';
import { SehriIftarSettingsPanel } from './SehriIftarSettingsPanel';
import {
  resolveAnnouncementAiEndpoint,
  type AnnouncementAiAction,
} from '../utils/aiAnnouncementLogic';
import {
  TextSelectionState,
  clampTextSelection,
  moveCursorChar,
  moveCursorWord,
  jumpToSentence,
  selectWordAtCursor,
  selectSentenceAtCursor,
  insertTextAtCursor,
  backspaceAtCursor,
  deleteForwardAtCursor,
  deleteWordAtCursor,
} from '../utils/textEditorLogic';

interface SettingsPageProps {
  config: MasjidConfig;
  masjidId?: string;
  canSyncToCloud?: boolean;
  onSwitchMasjid?: (params: {
    masjidId: string;
    config?: MasjidConfig;
    ownerId?: string;
  }) => void;
  onSave: (newConfig: MasjidConfig) => void;
  onClose: () => void;
  isTimeThemeDemoActive?: boolean;
  onToggleTimeThemeDemo?: () => void;
  isTheme5DemoActive?: boolean;
  onToggleTheme5Demo?: () => void;
  mistyLayoutVariant?: MistyCanopyLayoutVariant;
  onMistyLayoutChange?: (variant: MistyCanopyLayoutVariant) => void;
  isThemeDemoActive?: boolean;
  onStartThemeDemo?: (params: {
    themeId: TvThemeId;
    screen: 'main' | 'countdown' | 'active';
    autoPlaying: boolean;
    scope?: 'all' | 'single' | TvThemeSubmenuId;
  }) => void;
  onStopThemeDemo?: () => void;
  alAdhanTimings?: Record<string, string> | null;
  currentNowMin?: number;
}

const GearSvg: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.488.488 0 0 0-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54a.484.484 0 0 0-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
  </svg>
);

const MosqueIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <path d="M12 3c-3.5 2.5-6 5.5-6 9v8h12v-8c0-3.5-2.5-6.5-6-9z" />
    <path d="M4 20h16" />
    <path d="M10 20v-4a2 2 0 1 1 4 0v4" />
  </svg>
);

const NamazPersonIcon: React.FC<{ className?: string }> = ({ className = 'w-3.5 h-3.5' }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className}>
    <circle cx="13" cy="4.5" r="2" />
    <path d="M10 9.5l3-1 3 3-2 4" />
    <path d="M8 14l4-2 2 5" />
    <path d="M7 19l3-3" />
  </svg>
);

const NAV_ITEMS = [
  {
    id: 'prayer',
    label: 'Prayer schedule time',
    labelHi: 'नमाज़ का समय (Prayer Schedule)',
    subtitle: "Set prayer timings, Athan offsets and Jama'at times.",
    subtitleHi: 'नमाज़ का वक़्त, अज़ान ऑफ़सेट और जमात का समय सेट करें।',
    icon: Clock,
  },
  {
    id: 'other',
    label: 'Other prayers',
    labelHi: 'अन्य नमाज़ें (Other Prayers)',
    subtitle: "Set Jumu'ah, Eid, Taraweeh, Ramadan timings and countdown thresholds.",
    subtitleHi: 'जुम्मा, ईद, तरावीह, रमज़ान और काउंटडाउन का समय सेट करें।',
    icon: Calendar,
  },
  {
    id: 'sehri',
    label: 'Sehri & Iftar / Ramadan Table',
    labelHi: 'सेहरी व इफ़्तार / रमज़ान टाइमटेबल',
    subtitle: 'Independent Sehri/Iftar adjustments and full-month Ramadan manual timetable.',
    subtitleHi: 'सेहरी-इफ़्तार एडजस्टमेंट और पूरे रमज़ान महीने का मैनुअल टाइमटेबल सेट करें।',
    icon: Moon,
  },
  {
    id: 'masjid',
    label: 'Masjid information',
    labelHi: 'मस्जिद की जानकारी',
    subtitle: 'Set mosque name, area subtitle, address and display scale.',
    subtitleHi: 'मस्जिद का नाम, इलाक़ा, पता और डिस्प्ले स्केल सेट करें।',
    icon: MosqueIcon,
  },
  {
    id: 'loc',
    label: 'Location & API',
    labelHi: 'लोकेशन और API',
    subtitle: 'Set geographical coordinates, sunrise/sunset adjustments and calculation APIs.',
    subtitleHi: 'लोकेशन कोऑर्डिनेट्स, तुलू-ए-आफ़ताब/ग़ुरूब-ए-आफ़ताब ऑफ़सेट और कैलकुलेशन मेथड सेट करें।',
    icon: MapPin,
  },
  {
    id: 'namaz',
    label: 'Active namaz settings',
    labelHi: 'सक्रिय नमाज़ और वॉल्यूम',
    subtitle: "Set Active Namaz screen duration and prayer Tick-Tick sound volume levels.",
    subtitleHi: 'सक्रिय नमाज़ स्क्रीन की अवधि और प्रत्येक नमाज़ के लिए टिक-टिक साउंड वॉल्यूम सेट करें।',
    icon: NamazPersonIcon,
  },
  {
    id: 'ann',
    label: 'Announcements',
    labelHi: 'मस्जिद ऐलान (Notices)',
    subtitle: 'Set bottom scrolling ticker messages and announcement visibility.',
    subtitleHi: 'नीचे चलने वाले मस्जिद ऐलान (सूचना) को लिखें और चालू/बंद करें।',
    icon: Volume2,
  },
  {
    id: 'themes',
    label: 'Themes',
    labelHi: 'थीम्स (Themes)',
    subtitle: 'Gold Dust + uploaded mosque themes with weather, particles & glass customization.',
    subtitleHi: 'गोल्ड डस्ट और अपलोड की गई मस्जिद थीम्स, मौसम इफ़ेक्ट और पार्टिकल सेटिंग्स।',
    icon: Palette,
  },
  {
    id: 'prohibited',
    label: 'Prohibited prayer times',
    labelHi: 'ममनूअ औक़ात (Prohibited)',
    subtitle: 'Adjust Sunrise, Zawal & Sunset prohibited periods, durations and Ambient Card alerts.',
    subtitleHi: 'तुलू-ए-आफ़ताब, ज़वाल और ग़ुरूब-ए-आफ़ताब के ममनूअ औक़ात और अलर्ट सेट करें।',
    icon: Ban,
  },
  {
    id: 'lang',
    label: 'Language settings',
    labelHi: 'भाषा सेटिंग्स (Language)',
    subtitle: 'Switch the app language between English and Hindi across all screens.',
    subtitleHi: 'पूरे ऐप की भाषा अंग्रेज़ी (English) और हिन्दी (Hindi) के बीच बदलें।',
    icon: Globe,
  },
] as const;

type PageId = (typeof NAV_ITEMS)[number]['id'];

type RemoteKeyboardTarget =
  | 'ann-text-input'
  | 'masjid-name-input'
  | 'masjid-sub-input'
  | 'masjid-addr-input'
  | null;

const PRAYER_TITLES = ['Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha'] as const;
const PRAYER_TITLES_HI = ['फ़ज्र (Fajr)', 'ज़ोहर (Dhuhr)', 'अस्र (Asr)', 'मग़रिब (Maghrib)', 'इशा (Isha)'] as const;

export const SettingsPage: React.FC<SettingsPageProps> = React.memo(({
  config,
  masjidId,
  canSyncToCloud = false,
  onSwitchMasjid,
  onSave,
  onClose,
  isTimeThemeDemoActive = false,
  onToggleTimeThemeDemo,
  isTheme5DemoActive = false,
  onToggleTheme5Demo,
  mistyLayoutVariant,
  onMistyLayoutChange,
  isThemeDemoActive = false,
  onStartThemeDemo,
  onStopThemeDemo,
  alAdhanTimings = null,
  currentNowMin,
}) => {
  const activeMasjidId = normalizeMasjidId(masjidId ?? DEFAULT_MASJID_ID);
  const [cfg, setCfg] = useState<MasjidConfig>(() => clone(config));
  useEffect(() => {
    setCfg(clone(config));
    cfgRef.current = clone(config);
  }, [activeMasjidId]);
  const [selPage, setSelPage] = useState<PageId>('prayer');
  const [selThemeSubmenu, setSelThemeSubmenu] = useState<TvThemeSubmenuId>(() =>
    getSubmenuIdForTheme(config.tvTheme ?? DEFAULT_TV_THEME_SUBMENU_ID)
  );
  const [localMistyLayout, setLocalMistyLayout] = useState<MistyCanopyLayoutVariant>(() =>
    mistyLayoutVariant ?? loadMistyCanopyLayoutVariant()
  );
  const [settingsMistyFilter, setSettingsMistyFilter] = useState<'all' | MistyCanopyLayoutGroup>('all');
  useEffect(() => {
    if (mistyLayoutVariant) {
      setLocalMistyLayout(mistyLayoutVariant);
    }
  }, [mistyLayoutVariant]);
  const currentMistyLayout = mistyLayoutVariant ?? localMistyLayout;
  const [focusedId, setFocusedId] = useState<string>('nav-prayer');
  const [editingStepKey, setEditingStepKey] = useState<string | null>(null);
  const [activeKeyboardTarget, setActiveKeyboardTarget] = useState<RemoteKeyboardTarget>(null);
  const [kbMode, setKbMode] = useState<'en' | 'hi' | 'words' | 'num'>('en');
  const [kbCaps, setKbCaps] = useState<boolean>(false);
  const [kbRow, setKbRowState] = useState<number>(1);
  const [kbCol, setKbColState] = useState<number>(0);
  const kbRowRef = useRef<number>(1);
  const kbColRef = useRef<number>(0);
  const setKbRow = useCallback((val: number) => {
    kbRowRef.current = val;
    setKbRowState(val);
  }, []);
  const setKbCol = useCallback((val: number) => {
    kbColRef.current = val;
    setKbColState(val);
  }, []);
  const [editorSel, setEditorSelState] = useState<TextSelectionState>({
    text: '',
    cursor: 0,
    selStart: 0,
    selEnd: 0,
  });
  const editorSelRef = useRef<TextSelectionState>(editorSel);
  const setEditorSel = useCallback((next: TextSelectionState) => {
    editorSelRef.current = next;
    setEditorSelState(next);
  }, []);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiActiveAction, setAiActiveAction] = useState<AnnouncementAiAction | null>(null);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiVariants, setAiVariants] = useState<string[]>([]);
  const [aiPrevText, setAiPrevText] = useState<string | null>(null);
  const aiLoadingRef = useRef<boolean>(false);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const contentScrollRef = useRef<HTMLElement | null>(null);
  const annTextareaRef = useRef<HTMLTextAreaElement | null>(null);
  const mountedAtRef = useRef<number>(performance.now());
  const pendingFocusContentRef = useRef<boolean>(false);
  const isDirtyRef = useRef<boolean>(false);
  const cfgRef = useRef<MasjidConfig>(cfg);
  cfgRef.current = cfg;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const isTvEnv = isTvRuntimeEnvironment();

  useEffect(() => {
    setEditingStepKey(null);
    setActiveKeyboardTarget(null);
    if (pendingFocusContentRef.current) {
      pendingFocusContentRef.current = false;
      if (containerRef.current) {
        const contentNodes = Array.from(
          containerRef.current.querySelectorAll<HTMLElement>('[data-tv-zone="content"] [data-tv-id]')
        ).filter((el) => el.offsetParent !== null && el.getAttribute('data-tv-id') !== 'btn-save-all');
        if (contentNodes.length > 0) {
          const firstId = contentNodes[0].getAttribute('data-tv-id');
          if (firstId) setFocusedId(firstId);
        }
      }
    }
  }, [selPage]);

  // Keep focused D-pad element smoothly scrolled into view inside nested scrollable panels, tables & sidebar
  useEffect(() => {
    const root = containerRef.current;
    if (!root || !focusedId) {
      return;
    }
    const el = root.querySelector<HTMLElement>(`[data-tv-id="${focusedId}"]`);
    if (!el || el.offsetParent === null) {
      // Recover focus cleanly if a focused control unmounted or became hidden
      const allNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-tv-id]')).filter(
        (node) => node.offsetParent !== null && !node.hasAttribute('disabled')
      );
      const availableIds = allNodes
        .map((node) => node.getAttribute('data-tv-id') || '')
        .filter(Boolean);
      const contentIds = allNodes
        .filter((node) => Boolean(node.closest('[data-tv-zone="content"]')))
        .map((node) => node.getAttribute('data-tv-id') || '')
        .filter(Boolean);
      const activeSidebarId = selPage === 'themes' ? `nav-${selThemeSubmenu}` : `nav-${selPage}`;
      const recovered = resolveRecoveredTvFocusId(availableIds, contentIds, focusedId, activeSidebarId);
      if (recovered && recovered !== focusedId) {
        setFocusedId(recovered);
      }
      return;
    }
    if (focusedId === 'btn-save-all') {
      return;
    }
    // Walk up scrollable ancestors (inner tables + outer settings pane) so CSS-scaled TV containers scroll reliably
    let ancestor: HTMLElement | null = el.parentElement;
    while (ancestor && ancestor !== root) {
      const style = window.getComputedStyle(ancestor);
      const isScrollableY =
        (style.overflowY === 'auto' || style.overflowY === 'scroll') &&
        ancestor.scrollHeight > ancestor.clientHeight + 2;
      if (isScrollableY) {
        const elRect = el.getBoundingClientRect();
        const ancRect = ancestor.getBoundingClientRect();
        const scaleY = ancestor.offsetHeight > 0 ? ancRect.height / ancestor.offsetHeight : 1;
        const pad = 28 * scaleY;
        if (elRect.top < ancRect.top + pad) {
          ancestor.scrollTop -= (ancRect.top + pad - elRect.top) / (scaleY || 1);
        } else if (elRect.bottom > ancRect.bottom - pad) {
          ancestor.scrollTop += (elRect.bottom - (ancRect.bottom - pad)) / (scaleY || 1);
        }
      }
      ancestor = ancestor.parentElement;
    }
    if (typeof el.scrollIntoView === 'function') {
      try {
        el.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      } catch {
        // Ignore legacy scrollIntoView option errors
      }
    }
  }, [focusedId, selPage, selThemeSubmenu]);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => {
      toastTimerRef.current = null;
      setToastMsg(null);
    }, 2000);
  }, []);

  const localSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const remoteSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Persist config smoothly without blocking D-Pad rapid stepping; flush synchronously on Save/Close
  const updateConfig = useCallback(
    (updater: (prev: MasjidConfig) => MasjidConfig) => {
      const next = updater(clone(cfgRef.current));
      cfgRef.current = next;
      isDirtyRef.current = true;
      setCfg(next);
      if (localSaveTimerRef.current) {
        clearTimeout(localSaveTimerRef.current);
      }
      localSaveTimerRef.current = setTimeout(() => {
        localSaveTimerRef.current = null;
        saveConfigToStorage(cfgRef.current, false, {
          skipNativeScheduleSync: true,
          masjidId: activeMasjidId,
          markLocalEdit: true,
        });
      }, 80);
      if (remoteSaveTimerRef.current) {
        clearTimeout(remoteSaveTimerRef.current);
      }
      remoteSaveTimerRef.current = setTimeout(() => {
        remoteSaveTimerRef.current = null;
        onSaveRef.current(cfgRef.current);
      }, 350);
    },
    [activeMasjidId]
  );

  // Fast O(1) shallow update path for rapid keystrokes/cursor edits inside text fields
  const updateConfigFastText = useCallback(
    (updater: (prev: MasjidConfig) => MasjidConfig) => {
      const next = updater({ ...cfgRef.current });
      cfgRef.current = next;
      isDirtyRef.current = true;
      setCfg(next);
      if (localSaveTimerRef.current) {
        clearTimeout(localSaveTimerRef.current);
      }
      localSaveTimerRef.current = setTimeout(() => {
        localSaveTimerRef.current = null;
        saveConfigToStorage(cfgRef.current, false, {
          skipNativeScheduleSync: true,
          masjidId: activeMasjidId,
          markLocalEdit: true,
        });
      }, 150);
      if (remoteSaveTimerRef.current) {
        clearTimeout(remoteSaveTimerRef.current);
      }
      remoteSaveTimerRef.current = setTimeout(() => {
        remoteSaveTimerRef.current = null;
        onSaveRef.current(cfgRef.current);
      }, 550);
    },
    [activeMasjidId]
  );

  const getFieldTextAndLimit = useCallback(
    (target: Exclude<RemoteKeyboardTarget, null>, sourceCfg: MasjidConfig = cfgRef.current) => {
      if (target === 'masjid-name-input') return { value: sourceCfg.masjid || '', maxLength: 120 };
      if (target === 'masjid-sub-input') return { value: sourceCfg.masjidSub || '', maxLength: 80 };
      if (target === 'masjid-addr-input') return { value: sourceCfg.masjidAddr || '', maxLength: 160 };
      return { value: sourceCfg.annText || '', maxLength: 400 };
    },
    []
  );

  const openKeyboardForTarget = useCallback(
    (target: Exclude<RemoteKeyboardTarget, null>, initialRow: number = 1, initialCol: number = 0) => {
      const { value } = getFieldTextAndLimit(target);
      setEditorSel(clampTextSelection(value, value.length, value.length, value.length));
      setActiveKeyboardTarget(target);
      setKbRow(initialRow);
      setKbCol(initialCol);
    },
    [getFieldTextAndLimit, setEditorSel, setKbRow, setKbCol]
  );

  const closeActiveKeyboard = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    const closedTarget = activeKeyboardTarget;
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
      saveConfigToStorage(cfgRef.current, false, {
        skipNativeScheduleSync: true,
        masjidId: activeMasjidId,
        markLocalEdit: true,
      });
    }
    if (remoteSaveTimerRef.current) {
      clearTimeout(remoteSaveTimerRef.current);
      remoteSaveTimerRef.current = null;
      onSaveRef.current(cfgRef.current);
    }
    setActiveKeyboardTarget(null);
    if (closedTarget) {
      setFocusedId(closedTarget);
      showToast(
        closedTarget === 'ann-text-input'
          ? cfgRef.current.language === 'hi'
            ? 'ऐलान अपडेट हो गया!'
            : 'Announcement updated!'
          : cfgRef.current.language === 'hi'
          ? 'मस्जिद जानकारी अपडेट हो गई!'
          : 'Masjid info updated!'
      );
    }
  }, [activeKeyboardTarget, activeMasjidId, showToast]);

  useEffect(() => {
    return () => {
      if (localSaveTimerRef.current) {
        clearTimeout(localSaveTimerRef.current);
        localSaveTimerRef.current = null;
        saveConfigToStorage(cfgRef.current, false, {
          skipNativeScheduleSync: true,
          masjidId: activeMasjidId,
          markLocalEdit: true,
        });
      }
      if (remoteSaveTimerRef.current) {
        clearTimeout(remoteSaveTimerRef.current);
        remoteSaveTimerRef.current = null;
      }
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, [activeMasjidId]);

  const handleSaveAll = useCallback(() => {
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
    }
    if (remoteSaveTimerRef.current) {
      clearTimeout(remoteSaveTimerRef.current);
      remoteSaveTimerRef.current = null;
    }
    isDirtyRef.current = false;
    saveConfigToStorage(cfgRef.current, false, {
      skipNativeScheduleSync: true,
      masjidId: activeMasjidId,
      markLocalEdit: true,
    });
    onSaveRef.current(cfgRef.current);
    showToast(
      canSyncToCloud
        ? cfgRef.current.language === 'hi'
          ? 'सभी बदलाव क्लाउड पर सेव हो गए!'
          : 'All changes synced to cloud!'
        : cfgRef.current.language === 'hi'
        ? 'सिर्फ़ इस टीवी पर सेव हुआ (क्लाउड सुरक्षित है)'
        : 'Saved locally on this TV only (Cloud protected)'
    );
    setTimeout(() => {
      onCloseRef.current();
    }, 350);
  }, [activeMasjidId, canSyncToCloud, showToast]);

  const handleExplicitSehriIftarSave = useCallback(
    (nextCfg: MasjidConfig, successMsg: string) => {
      cfgRef.current = nextCfg;
      isDirtyRef.current = false;
      setCfg(nextCfg);
      saveConfigToStorage(nextCfg, false, {
        skipNativeScheduleSync: true,
        masjidId: activeMasjidId,
        markLocalEdit: true,
      });
      onSaveRef.current(nextCfg);
      showToast(successMsg);
    },
    [activeMasjidId, showToast]
  );

  const handleClose = useCallback(() => {
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
    }
    const hasPendingRemote = remoteSaveTimerRef.current !== null;
    if (remoteSaveTimerRef.current) {
      clearTimeout(remoteSaveTimerRef.current);
      remoteSaveTimerRef.current = null;
    }
    if (isDirtyRef.current || hasPendingRemote) {
      isDirtyRef.current = false;
      saveConfigToStorage(cfgRef.current, false, {
        skipNativeScheduleSync: true,
        masjidId: activeMasjidId,
        markLocalEdit: true,
      });
      onSaveRef.current(cfgRef.current);
    }
    onCloseRef.current();
  }, [activeMasjidId]);

  // Adjust numeric or time values via ▲ / ▼ buttons or TV Remote D-Pad
  const adjustValue = useCallback(
    (key: string, delta: number) => {
      updateConfig((next) => {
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
            } else if (field === 'jo') {
              prayer.jo = Math.max(0, Math.min(60, (prayer.jo ?? 5) + delta));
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
            const info = computeHijriAndRamadan(new Date(), next.hijriOffset);
            const cur = next.ram.rozaDayOverride ?? info.autoRozaDay;
            next.ram.autoCalc = false;
            next.ram.rozaDayOverride = Math.max(1, Math.min(30, cur + delta));
          } else if (field === 'remDays') {
            const info = computeHijriAndRamadan(new Date(), next.hijriOffset);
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
        } else if (key === 'hijriOffset') {
          next.hijriOffset = Math.max(-3, Math.min(3, next.hijriOffset + delta));
        } else if (key === 'uiScale') {
          next.uiScale = Math.max(75, Math.min(125, next.uiScale + delta * 5));
        } else if (key === 'annSpeed') {
          next.annSpeed = Math.max(
            MIN_ANN_SPEED,
            Math.min(MAX_ANN_SPEED, normalizeAnnSpeed(next.annSpeed) + delta)
          );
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
        } else if (key === 'api.method') {
          const methods = ['1', '2', '3', '4', '5'];
          const curIdx = Math.max(0, methods.indexOf(String(next.api.method)));
          next.api.method = methods[(curIdx + delta + methods.length) % methods.length];
        } else if (key === 'api.school') {
          next.api.school = next.api.school === '1' ? '0' : '1';
        }
        return next;
      });
    },
    [updateConfig]
  );

  // Scroll focused item or active remote keyboard key into view cleanly inside CSS-scaled main container
  useEffect(() => {
    const mainEl = contentScrollRef.current;
    if (!mainEl) return;
    const targetEl = (
      activeKeyboardTarget
        ? mainEl.querySelector('[data-tv-kb-focused="true"]') ||
          mainEl.querySelector(`[data-tv-keyboard]`)
        : containerRef.current?.querySelector(`[data-tv-id="${focusedId}"]`)
    ) as HTMLElement | null;
    if (!targetEl || !mainEl.contains(targetEl)) return;
    const mainRect = mainEl.getBoundingClientRect();
    if (mainEl.clientHeight <= 0 || mainRect.height <= 0) return;
    const scaleY = mainRect.height / mainEl.clientHeight;
    const elRect = targetEl.getBoundingClientRect();
    const relTop = (elRect.top - mainRect.top) / scaleY;
    const relBottom = (elRect.bottom - mainRect.top) / scaleY;
    if (relTop < 8) {
      mainEl.scrollTop += relTop - 12;
    } else if (relBottom > mainEl.clientHeight - 8) {
      mainEl.scrollTop += relBottom - mainEl.clientHeight + 12;
    }
  }, [focusedId, selPage, activeKeyboardTarget, kbRow, kbCol]);

  // Build TV Remote On-Screen Keyboard rows for text inputs (with dedicated cursor/word/sentence navigation bar)
  const getAnnKeyboardRows = useCallback(
    (mode: 'en' | 'hi' | 'words' | 'num', caps: boolean): string[][] => {
      const topControls = [
        'MODE_EN',
        'MODE_HI',
        'MODE_WORDS',
        'MODE_NUM',
        ...(mode === 'en' ? ['CAPS'] : []),
        'SPACE',
        'BACKSPACE',
        'DEL_FWD',
        'CLEAR',
        'DONE',
      ];
      const navEditControls = [
        'CURSOR_LEFT',
        'CURSOR_RIGHT',
        'WORD_LEFT',
        'WORD_RIGHT',
        'SENT_PREV',
        'SENT_NEXT',
        'SELECT_WORD',
        'SELECT_SENT',
        'DEL_WORD',
      ];
      if (mode === 'hi') {
        return [
          topControls,
          navEditControls,
          ['अ', 'आ', 'इ', 'ई', 'उ', 'ऊ', 'ए', 'ऐ', 'ओ', 'औ', 'ं', 'ँ'],
          ['ा', 'ि', 'ी', 'ु', 'ू', 'े', 'ै', 'ो', 'ौ', '्', '़', '।'],
          ['क', 'ख', 'ग', 'घ', 'च', 'छ', 'ज', 'झ', 'ट', 'ठ', 'ड', 'ढ'],
          ['ण', 'त', 'थ', 'द', 'ध', 'न', 'प', 'फ', 'ब', 'भ', 'म', 'य'],
          ['र', 'ल', 'व', 'श', 'ष', 'स', 'ह', 'रु ', '/', '-', ':', '='],
        ];
      }
      if (mode === 'words') {
        return [
          topControls,
          navEditControls,
          ['जुम्मा ', 'रूमाली ', 'डब्बा: ', 'रु ', 'तक ', 'कुल ', '/=', '/-', '+ ', ': ', '- ', '। '],
          ['मस्जिद ', 'नमाज़ ', 'जमात ', 'अज़ान ', 'सूचना: ', 'कृपया ', 'मोबाइल ', 'बंद रखें। ', 'सफ़ ', 'सीधी करें। '],
          ['Welcome ', 'Masjid ', 'Please ', 'silence ', 'phones ', 'Jumuah ', 'Khutbah ', 'PM ', 'AM ', '| '],
          ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '/'],
        ];
      }
      if (mode === 'num') {
        return [
          topControls,
          navEditControls,
          ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '00', '000'],
          ['/', '-', '+', '=', ':', '/=', '/-', 'रु ', '₹', '.', ',', '|'],
          ['।', '(', ')', '[', ']', '@', '#', '%', '&', '*', '!', '?'],
        ];
      }
      return [
        topControls,
        navEditControls,
        ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '/'],
        caps
          ? ['Q', 'W', 'E', 'R', 'T', 'Y', 'U', 'I', 'O', 'P', ':', '=']
          : ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', ':', '='],
        caps
          ? ['A', 'S', 'D', 'F', 'G', 'H', 'J', 'K', 'L', '.', '+', ',']
          : ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', '.', '+', ','],
        caps
          ? ['Z', 'X', 'C', 'V', 'B', 'N', 'M', '|', '।', '(', ')', '?']
          : ['z', 'x', 'c', 'v', 'b', 'n', 'm', '|', '।', '(', ')', '?'],
      ];
    },
    []
  );

  const commitFieldState = useCallback(
    (target: Exclude<RemoteKeyboardTarget, null>, nextState: TextSelectionState) => {
      setEditorSel(nextState);
      if (nextState.text === getFieldTextAndLimit(target).value) {
        return;
      }
      updateConfigFastText((prev) => {
        if (target === 'masjid-name-input') {
          return {
            ...prev,
            masjid: nextState.text,
            masjidShort: nextState.text.split(',')[0].trim() || nextState.text,
          };
        }
        if (target === 'masjid-sub-input') {
          return { ...prev, masjidSub: nextState.text };
        }
        if (target === 'masjid-addr-input') {
          return { ...prev, masjidAddr: nextState.text };
        }
        return { ...prev, annText: nextState.text };
      });
    },
    [getFieldTextAndLimit, setEditorSel, updateConfigFastText]
  );

  const applyRemoteKeyboardKey = useCallback(
    (key: string) => {
      if (!activeKeyboardTarget) return;
      if (key === 'MODE_EN') {
        setKbMode('en');
        setKbRow(0);
        setKbCol(0);
        return;
      }
      if (key === 'MODE_HI') {
        setKbMode('hi');
        setKbRow(0);
        setKbCol(1);
        return;
      }
      if (key === 'MODE_WORDS') {
        setKbMode('words');
        setKbRow(0);
        setKbCol(2);
        return;
      }
      if (key === 'MODE_NUM') {
        setKbMode('num');
        setKbRow(0);
        setKbCol(3);
        return;
      }
      if (key === 'CAPS') {
        setKbCaps((prev) => !prev);
        return;
      }
      if (key === 'DONE') {
        closeActiveKeyboard();
        return;
      }

      const { value: currentVal, maxLength } = getFieldTextAndLimit(activeKeyboardTarget);
      const syncedState = clampTextSelection(
        currentVal,
        editorSelRef.current.text === currentVal ? editorSelRef.current.cursor : currentVal.length,
        editorSelRef.current.text === currentVal ? editorSelRef.current.selStart : currentVal.length,
        editorSelRef.current.text === currentVal ? editorSelRef.current.selEnd : currentVal.length
      );

      let nextState: TextSelectionState;
      if (key === 'CURSOR_LEFT') {
        nextState = moveCursorChar(syncedState, -1);
      } else if (key === 'CURSOR_RIGHT') {
        nextState = moveCursorChar(syncedState, 1);
      } else if (key === 'WORD_LEFT') {
        nextState = moveCursorWord(syncedState, -1);
      } else if (key === 'WORD_RIGHT') {
        nextState = moveCursorWord(syncedState, 1);
      } else if (key === 'SENT_PREV') {
        nextState = jumpToSentence(syncedState, 'prev', 'start');
      } else if (key === 'SENT_NEXT') {
        nextState = jumpToSentence(syncedState, 'next', 'start');
      } else if (key === 'SELECT_WORD') {
        nextState = selectWordAtCursor(syncedState);
      } else if (key === 'SELECT_SENT') {
        nextState = selectSentenceAtCursor(syncedState);
      } else if (key === 'DEL_WORD') {
        nextState = deleteWordAtCursor(syncedState);
      } else if (key === 'SPACE') {
        nextState = insertTextAtCursor(syncedState, ' ', maxLength);
      } else if (key === 'BACKSPACE') {
        nextState = backspaceAtCursor(syncedState);
      } else if (key === 'DEL_FWD') {
        nextState = deleteForwardAtCursor(syncedState);
      } else if (key === 'CLEAR') {
        nextState = { text: '', cursor: 0, selStart: 0, selEnd: 0 };
      } else {
        nextState = insertTextAtCursor(syncedState, key, maxLength);
      }

      commitFieldState(activeKeyboardTarget, nextState);
    },
    [
      activeKeyboardTarget,
      closeActiveKeyboard,
      commitFieldState,
      getFieldTextAndLimit,
      setKbCol,
      setKbRow,
    ]
  );

  // 2D Column-Aware Spatial & Logical D-Pad Navigation Engine for Android TV Remote
  const handleRemoteAction = useCallback(
    (action: 'UP' | 'DOWN' | 'LEFT' | 'RIGHT' | 'OK' | 'BACK'): boolean => {
      const root = containerRef.current;
      if (!root) return false;

      // Absorb duplicate OK/Enter events arriving right on initial open
      if (action === 'OK' && performance.now() - mountedAtRef.current < 150) {
        return true;
      }

      if (activeKeyboardTarget) {
        const rows = getAnnKeyboardRows(kbMode, kbCaps);
        const r = Math.max(0, Math.min(rows.length - 1, kbRowRef.current));
        const c = Math.max(0, Math.min(rows[r].length - 1, kbColRef.current));
        if (action === 'LEFT') {
          setKbCol(c > 0 ? c - 1 : rows[r].length - 1);
          return true;
        }
        if (action === 'RIGHT') {
          setKbCol(c < rows[r].length - 1 ? c + 1 : 0);
          return true;
        }
        if (action === 'DOWN') {
          const nextR = r < rows.length - 1 ? r + 1 : 0;
          const nextC = Math.min(c, rows[nextR].length - 1);
          setKbRow(nextR);
          setKbCol(nextC);
          return true;
        }
        if (action === 'UP') {
          const prevR = r > 0 ? r - 1 : rows.length - 1;
          const prevC = Math.min(c, rows[prevR].length - 1);
          setKbRow(prevR);
          setKbCol(prevC);
          return true;
        }
        if (action === 'OK') {
          applyRemoteKeyboardKey(rows[r][c]);
          return true;
        }
        if (action === 'BACK') {
          closeActiveKeyboard();
          return true;
        }
        return true;
      }

      if (editingStepKey) {
        if (action === 'UP' || action === 'RIGHT') {
          adjustValue(editingStepKey, 1);
          return true;
        }
        if (action === 'DOWN' || action === 'LEFT') {
          adjustValue(editingStepKey, -1);
          return true;
        }
        if (action === 'OK' || action === 'BACK') {
          setEditingStepKey(null);
          return true;
        }
        return true;
      }

      const getThemeSubmenuFromNavId = (id: string): TvThemeSubmenuId | null => {
        if (id === 'nav-themes-1') return 'themes-1';
        if (id === 'nav-themes-2') return 'themes-2';
        if (id === 'nav-themes-3') return 'themes-3';
        if (id === 'nav-themes-4') return 'themes-4';
        if (id === 'nav-themes-5') return 'themes-5';
        return null;
      };
      const activeSidebarReturnId = selPage === 'themes' ? `nav-${selThemeSubmenu}` : `nav-${selPage}`;

      if (action === 'BACK') {
        if (!focusedId.startsWith('nav-')) {
          setFocusedId(activeSidebarReturnId);
          return true;
        }
        if (getThemeSubmenuFromNavId(focusedId)) {
          setFocusedId('nav-themes');
          return true;
        }
        handleClose();
        return true;
      }

      const allNodes = Array.from(root.querySelectorAll<HTMLElement>('[data-tv-id]')).filter(
        (el) => el.offsetParent !== null && !el.hasAttribute('disabled')
      );
      const availableIds = allNodes
        .map((el) => el.getAttribute('data-tv-id') || '')
        .filter(Boolean);
      const contentIds = allNodes
        .filter((el) => Boolean(el.closest('[data-tv-zone="content"]')))
        .map((el) => el.getAttribute('data-tv-id') || '')
        .filter(Boolean);
      const resolvedCurrentId =
        resolveRecoveredTvFocusId(availableIds, contentIds, focusedId, activeSidebarReturnId) || '';
      const currentEl =
        allNodes.find((el) => el.getAttribute('data-tv-id') === resolvedCurrentId) || allNodes[0];
      if (!currentEl) return false;

      const currentId = currentEl.getAttribute('data-tv-id') || '';
      if (currentId && currentId !== focusedId) {
        setFocusedId(currentId);
      }

      if (action === 'OK') {
        if (
          currentId === 'ann-text-input' ||
          currentId === 'masjid-name-input' ||
          currentId === 'masjid-sub-input' ||
          currentId === 'masjid-addr-input'
        ) {
          if (document.activeElement instanceof HTMLElement) {
            document.activeElement.blur();
          }
          openKeyboardForTarget(currentId, 1, 0);
          return true;
        }

        if (currentId.startsWith('nav-')) {
          const subId = getThemeSubmenuFromNavId(currentId);
          if (subId) {
            setSelPage('themes');
            setSelThemeSubmenu(subId);
            const contentNodes = allNodes.filter(
              (el) => el.closest('[data-tv-zone="content"]') && el.getAttribute('data-tv-id') !== 'btn-save-all'
            );
            if (contentNodes.length > 0) {
              const firstId = contentNodes[0].getAttribute('data-tv-id');
              if (firstId) setFocusedId(firstId);
            }
            return true;
          }
          if (currentId === 'nav-themes') {
            setSelPage('themes');
            setFocusedId(`nav-${selThemeSubmenu}`);
            return true;
          }
          const pageId = currentId.replace('nav-', '') as PageId;
          if (selPage === pageId) {
            const contentNodes = allNodes.filter(
              (el) => el.closest('[data-tv-zone="content"]') && el.getAttribute('data-tv-id') !== 'btn-save-all'
            );
            if (contentNodes.length > 0) {
              const firstId = contentNodes[0].getAttribute('data-tv-id');
              if (firstId) setFocusedId(firstId);
            }
          } else {
            pendingFocusContentRef.current = true;
            setSelPage(pageId);
          }
          return true;
        }

        const stepKey = currentEl.getAttribute('data-tv-step-key');
        if (stepKey) {
          setEditingStepKey(stepKey);
          return true;
        }

        const inputChild = currentEl.querySelector<HTMLElement>('input, textarea, select');
        if (inputChild && (inputChild.tagName === 'INPUT' || inputChild.tagName === 'TEXTAREA')) {
          const inp = inputChild as HTMLInputElement;
          if (inp.type === 'checkbox') {
            inp.click();
          } else if (!isTvRuntimeEnvironment()) {
            inp.focus();
          }
          return true;
        }

        currentEl.click();
        return true;
      }

      // Navigation when focus is in the Left Sidebar (includes expanded Themes-1 / Themes-2 / Themes-3 submenus)
      if (currentId.startsWith('nav-')) {
        const sidebarNavSequence: string[] = [];
        for (const item of NAV_ITEMS) {
          sidebarNavSequence.push(`nav-${item.id}`);
          if (item.id === 'themes' && selPage === 'themes') {
            for (const sub of TV_THEME_SUBMENUS) {
              sidebarNavSequence.push(`nav-${sub.id}`);
            }
          }
        }
        const navIdx = sidebarNavSequence.indexOf(currentId);
        if (action === 'DOWN') {
          if (navIdx >= 0 && navIdx < sidebarNavSequence.length - 1) {
            const nextNavId = sidebarNavSequence[navIdx + 1];
            const nextSubId = getThemeSubmenuFromNavId(nextNavId);
            if (nextSubId) {
              setSelPage('themes');
              setSelThemeSubmenu(nextSubId);
            } else {
              setSelPage(nextNavId.replace('nav-', '') as PageId);
            }
            setFocusedId(nextNavId);
          }
          return true;
        }
        if (action === 'UP') {
          if (navIdx > 0) {
            const prevNavId = sidebarNavSequence[navIdx - 1];
            const prevSubId = getThemeSubmenuFromNavId(prevNavId);
            if (prevSubId) {
              setSelPage('themes');
              setSelThemeSubmenu(prevSubId);
            } else {
              setSelPage(prevNavId.replace('nav-', '') as PageId);
            }
            setFocusedId(prevNavId);
          }
          return true;
        }
        if (action === 'RIGHT') {
          const contentNodes = allNodes.filter(
            (el) => el.closest('[data-tv-zone="content"]') && el.getAttribute('data-tv-id') !== 'btn-save-all'
          );
          if (contentNodes.length > 0) {
            const firstId = contentNodes[0].getAttribute('data-tv-id');
            if (firstId) setFocusedId(firstId);
          }
          return true;
        }
        return true;
      }

      const curRect = currentEl.getBoundingClientRect();
      const curCx = curRect.left + curRect.width / 2;
      const curCy = curRect.top + curRect.height / 2;
      const curColAttr = currentEl.getAttribute('data-tv-col');
      const curCol = curColAttr !== null ? parseInt(curColAttr, 10) : null;

      // Special handling when focused on "Save all changes" button at top-right
      if (currentId === 'btn-save-all') {
        if (action === 'LEFT') {
          setFocusedId(activeSidebarReturnId);
          return true;
        }
        if (action === 'DOWN') {
          const bodyNodes = allNodes.filter(
            (el) => el.closest('[data-tv-zone="content"]') && el.getAttribute('data-tv-id') !== 'btn-save-all'
          );
          if (bodyNodes.length > 0) {
            let bestNode = bodyNodes[0];
            let bestDist = Infinity;
            for (const node of bodyNodes) {
              const r = node.getBoundingClientRect();
              const dist = Math.abs(r.left + r.width / 2 - curCx) + (r.top - curRect.bottom) * 2.2;
              if (dist < bestDist) {
                bestDist = dist;
                bestNode = node;
              }
            }
            const targetId = bestNode.getAttribute('data-tv-id');
            if (targetId) {
              setFocusedId(targetId);
              return true;
            }
          }
        }
      }

      // Row-aware navigation (Sehri & Iftar adjustments, Ramadan manual timetable rows, dense multi-row panels)
      const curRowAttr = currentEl.getAttribute('data-tv-row');
      if (curRowAttr !== null) {
        const navNodes: TvNavNode[] = allNodes
          .map((el) => {
            const id = el.getAttribute('data-tv-id') || '';
            const r = el.getBoundingClientRect();
            const rowAttr = el.getAttribute('data-tv-row');
            const colAttr = el.getAttribute('data-tv-col');
            return {
              id,
              row: rowAttr !== null ? parseInt(rowAttr, 10) : null,
              col: colAttr !== null ? parseInt(colAttr, 10) : null,
              cx: r.left + r.width / 2,
              cy: r.top + r.height / 2,
              left: r.left,
              right: r.right,
              top: r.top,
              bottom: r.bottom,
              isContent: Boolean(el.closest('[data-tv-zone="content"]')),
            };
          })
          .filter((n) => Boolean(n.id));
        const nextRowTarget = resolveRowAwareFocusTarget(
          navNodes,
          currentId,
          action,
          activeSidebarReturnId
        );
        if (nextRowTarget) {
          setFocusedId(nextRowTarget);
          return true;
        }
      }

      // Column-aware navigation (ensures Fajr <-> Dhuhr <-> Asr <-> Maghrib <-> Isha never skips a column)
      if (curCol !== null) {
        if (action === 'RIGHT') {
          const rightColNodes = allNodes.filter((el) => {
            const c = el.getAttribute('data-tv-col');
            return c !== null && parseInt(c, 10) > curCol;
          });
          if (rightColNodes.length > 0) {
            const minNextCol = Math.min(
              ...rightColNodes.map((el) => parseInt(el.getAttribute('data-tv-col')!, 10))
            );
            const targetColNodes = rightColNodes.filter(
              (el) => parseInt(el.getAttribute('data-tv-col')!, 10) === minNextCol
            );
            let bestNode = targetColNodes[0];
            let bestDy = Infinity;
            for (const node of targetColNodes) {
              const r = node.getBoundingClientRect();
              const cy = r.top + r.height / 2;
              const dy = Math.abs(cy - curCy);
              if (dy < bestDy) {
                bestDy = dy;
                bestNode = node;
              }
            }
            const nextId = bestNode.getAttribute('data-tv-id');
            if (nextId) {
              setFocusedId(nextId);
              return true;
            }
          }
          return true;
        }

        if (action === 'LEFT') {
          if (curCol === 0) {
            setFocusedId(activeSidebarReturnId);
            return true;
          }
          const leftColNodes = allNodes.filter((el) => {
            const c = el.getAttribute('data-tv-col');
            return c !== null && parseInt(c, 10) < curCol;
          });
          if (leftColNodes.length > 0) {
            const maxPrevCol = Math.max(
              ...leftColNodes.map((el) => parseInt(el.getAttribute('data-tv-col')!, 10))
            );
            const targetColNodes = leftColNodes.filter(
              (el) => parseInt(el.getAttribute('data-tv-col')!, 10) === maxPrevCol
            );
            let bestNode = targetColNodes[0];
            let bestDy = Infinity;
            for (const node of targetColNodes) {
              const r = node.getBoundingClientRect();
              const cy = r.top + r.height / 2;
              const dy = Math.abs(cy - curCy);
              if (dy < bestDy) {
                bestDy = dy;
                bestNode = node;
              }
            }
            const prevId = bestNode.getAttribute('data-tv-id');
            if (prevId) {
              setFocusedId(prevId);
              return true;
            }
          }
          setFocusedId(activeSidebarReturnId);
          return true;
        }

        if (action === 'DOWN') {
          const sameColBelow = allNodes.filter((el) => {
            if (el === currentEl) return false;
            const c = el.getAttribute('data-tv-col');
            if (c === null || parseInt(c, 10) !== curCol) return false;
            const r = el.getBoundingClientRect();
            return r.top + r.height / 2 - curCy > 3;
          });
          if (sameColBelow.length > 0) {
            sameColBelow.sort((a, b) => {
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              return (ra.top + ra.height / 2) - (rb.top + rb.height / 2);
            });
            const nextId = sameColBelow[0].getAttribute('data-tv-id');
            if (nextId) {
              setFocusedId(nextId);
              return true;
            }
          }
          // Fallback: if at the bottom of a secondary column (e.g. Location col 1), check if a spanning control exists below
          const spanningBelow = allNodes.filter((el) => {
            if (el === currentEl) return false;
            if (!el.closest('[data-tv-zone="content"]') || el.getAttribute('data-tv-id') === 'btn-save-all') return false;
            const r = el.getBoundingClientRect();
            return r.top >= curRect.bottom - 2 && r.left <= curCx && r.right >= curRect.left;
          });
          if (spanningBelow.length > 0) {
            spanningBelow.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top);
            const nextId = spanningBelow[0].getAttribute('data-tv-id');
            if (nextId) {
              setFocusedId(nextId);
              return true;
            }
          }
          return true;
        }

        if (action === 'UP') {
          const sameColAbove = allNodes.filter((el) => {
            if (el === currentEl) return false;
            const c = el.getAttribute('data-tv-col');
            if (c === null || parseInt(c, 10) !== curCol) return false;
            const r = el.getBoundingClientRect();
            return r.top + r.height / 2 - curCy < -3;
          });
          if (sameColAbove.length > 0) {
            sameColAbove.sort((a, b) => {
              const ra = a.getBoundingClientRect();
              const rb = b.getBoundingClientRect();
              return (rb.top + rb.height / 2) - (ra.top + ra.height / 2);
            });
            const prevId = sameColAbove[0].getAttribute('data-tv-id');
            if (prevId) {
              setFocusedId(prevId);
              return true;
            }
          }
          // Fallback: if in a sub-column below a full-width header/input (e.g. Announcements col 1 presets), move to the spanning control above
          const spanningAbove = allNodes.filter((el) => {
            if (el === currentEl) return false;
            if (!el.closest('[data-tv-zone="content"]') || el.getAttribute('data-tv-id') === 'btn-save-all') return false;
            const r = el.getBoundingClientRect();
            return r.bottom <= curRect.top + 4 && r.right >= curRect.left;
          });
          if (spanningAbove.length > 0) {
            spanningAbove.sort((a, b) => b.getBoundingClientRect().bottom - a.getBoundingClientRect().bottom);
            const prevId = spanningAbove[0].getAttribute('data-tv-id');
            if (prevId) {
              setFocusedId(prevId);
              return true;
            }
          }
          // At the top of a column, UP moves to "Save all changes" button
          setFocusedId('btn-save-all');
          return true;
        }
      }

      // General 2D spatial fallback for single-column pages (Masjid info, Announcements)
      let bestId: string | null = null;
      let bestScore = Infinity;

      for (const candidate of allNodes) {
        if (candidate === currentEl) continue;
        const candId = candidate.getAttribute('data-tv-id');
        if (!candId) continue;

        const r = candidate.getBoundingClientRect();
        const cx = r.left + r.width / 2;
        const cy = r.top + r.height / 2;
        const dx = cx - curCx;
        const dy = cy - curCy;

        if (action === 'RIGHT' && dx > 10) {
          const score = dx + Math.abs(dy) * 2.0;
          if (score < bestScore) {
            bestScore = score;
            bestId = candId;
          }
        } else if (action === 'LEFT' && dx < -10) {
          const isNav = candId.startsWith('nav-');
          const penalty = isNav ? 350 : 0;
          const score = Math.abs(dx) + Math.abs(dy) * 2.0 + penalty;
          if (score < bestScore) {
            bestScore = score;
            bestId = isNav ? activeSidebarReturnId : candId;
          }
        } else if (action === 'DOWN' && dy > 8) {
          if (candId.startsWith('nav-')) continue;
          const score = dy + Math.abs(dx) * 1.8;
          if (score < bestScore) {
            bestScore = score;
            bestId = candId;
          }
        } else if (action === 'UP' && dy < -8) {
          if (candId.startsWith('nav-')) continue;
          const score = Math.abs(dy) + Math.abs(dx) * 1.8;
          if (score < bestScore) {
            bestScore = score;
            bestId = candId;
          }
        }
      }

      if (!bestId && action === 'LEFT') {
        bestId = activeSidebarReturnId;
      }

      if (bestId) {
        setFocusedId(bestId);
        return true;
      }

      return false;
    },
    [
      activeKeyboardTarget,
      kbMode,
      kbCaps,
      kbRow,
      kbCol,
      getAnnKeyboardRows,
      applyRemoteKeyboardKey,
      editingStepKey,
      focusedId,
      selPage,
      selThemeSubmenu,
      adjustValue,
      handleClose,
      showToast,
    ]
  );

  const handleRemoteActionRef = useRef(handleRemoteAction);
  handleRemoteActionRef.current = handleRemoteAction;
  const applyRemoteKeyboardKeyRef = useRef(applyRemoteKeyboardKey);
  applyRemoteKeyboardKeyRef.current = applyRemoteKeyboardKey;
  const handleCloseRef = useRef(handleClose);
  handleCloseRef.current = handleClose;
  const activeKeyboardTargetRef = useRef(activeKeyboardTarget);
  activeKeyboardTargetRef.current = activeKeyboardTarget;

  // Register global Android TV remote & keyboard hooks ONCE on mount (zero teardown churn across D-Pad presses)
  useEffect(() => {
    (window as any).__handleSettingsRemoteKey = (action: string) => {
      if (
        action === 'UP' ||
        action === 'DOWN' ||
        action === 'LEFT' ||
        action === 'RIGHT' ||
        action === 'OK' ||
        action === 'BACK'
      ) {
        return handleRemoteActionRef.current(action);
      }
      if (action === 'MENU') {
        handleCloseRef.current();
        return true;
      }
      return false;
    };

    (window as any).tvBack = () => handleRemoteActionRef.current('BACK');

    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTextInput =
        (target.tagName === 'INPUT' &&
          (target as HTMLInputElement).type !== 'checkbox' &&
          (target as HTMLInputElement).type !== 'range') ||
        target.tagName === 'TEXTAREA';

      const keyCode = e.keyCode || e.which;

      if (keyCode === 82 || e.key === 'ContextMenu') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleCloseRef.current();
        return;
      }

      const isOkKey =
        e.key === 'Enter' ||
        e.key === 'NumpadEnter' ||
        e.key === 'Accept' ||
        e.key === 'Select' ||
        e.key === 'Center' ||
        keyCode === 23 ||
        keyCode === 66;

      const isBackKey =
        e.key === 'Escape' ||
        e.key === 'BrowserBack' ||
        e.key === 'GoBack' ||
        keyCode === 4;

      // When the TV Remote On-Screen Keyboard is active on a text field,
      // route D-Pad arrows, Enter (OK), and Escape (Back) directly to the on-screen keyboard
      if (activeKeyboardTargetRef.current) {
        if (isBackKey) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleRemoteActionRef.current('BACK');
          return;
        }
        if (e.key === 'ArrowUp' || keyCode === 19) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleRemoteActionRef.current('UP');
          return;
        }
        if (e.key === 'ArrowDown' || keyCode === 20) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleRemoteActionRef.current('DOWN');
          return;
        }
        if (e.key === 'ArrowLeft' || keyCode === 21) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleRemoteActionRef.current('LEFT');
          return;
        }
        if (e.key === 'ArrowRight' || keyCode === 22) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleRemoteActionRef.current('RIGHT');
          return;
        }
        if (isOkKey) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          handleRemoteActionRef.current('OK');
          return;
        }
        if (!isTextInput && e.key === 'Backspace') {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          applyRemoteKeyboardKeyRef.current('BACKSPACE');
          return;
        }
        if (!isTextInput && e.key === 'Delete') {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          applyRemoteKeyboardKeyRef.current('DEL_FWD');
          return;
        }
        if (!isTextInput && e.key === 'Home') {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          applyRemoteKeyboardKeyRef.current('SENT_PREV');
          return;
        }
        if (!isTextInput && e.key === 'End') {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          applyRemoteKeyboardKeyRef.current('SENT_NEXT');
          return;
        }
        if (!isTextInput && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          applyRemoteKeyboardKeyRef.current(e.key);
          return;
        }
      }

      if (isTextInput) {
        if (e.key === 'Escape' || e.key === 'Enter' || e.key === 'BrowserBack' || e.key === 'GoBack' || keyCode === 4) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          target.blur();
        } else if ((target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') && (e.key === 'ArrowDown' || keyCode === 20)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          target.blur();
          handleRemoteActionRef.current('DOWN');
        } else if ((target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') && (e.key === 'ArrowUp' || keyCode === 19)) {
          e.preventDefault();
          e.stopPropagation();
          e.stopImmediatePropagation();
          target.blur();
          handleRemoteActionRef.current('UP');
        }
        return;
      }

      // Blur any native button focus so Enter/OK never fires duplicate browser button clicks
      if (target && (target.tagName === 'BUTTON' || target.tagName === 'A')) {
        target.blur();
      }

      if (isBackKey || e.key === 'Backspace') {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteActionRef.current('BACK');
      } else if (e.key === 'ArrowUp' || keyCode === 19) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteActionRef.current('UP');
      } else if (e.key === 'ArrowDown' || keyCode === 20) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteActionRef.current('DOWN');
      } else if (e.key === 'ArrowLeft' || keyCode === 21) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteActionRef.current('LEFT');
      } else if (e.key === 'ArrowRight' || keyCode === 22) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteActionRef.current('RIGHT');
      } else if (isOkKey) {
        e.preventDefault();
        e.stopPropagation();
        e.stopImmediatePropagation();
        handleRemoteActionRef.current('OK');
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const isTextInput =
        (target.tagName === 'INPUT' &&
          (target as HTMLInputElement).type !== 'checkbox' &&
          (target as HTMLInputElement).type !== 'range') ||
        target.tagName === 'TEXTAREA';
      if (isTextInput) return;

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

    window.addEventListener('keydown', handleKeyDown, true);
    window.addEventListener('keyup', handleKeyUp, true);
    return () => {
      window.removeEventListener('keydown', handleKeyDown, true);
      window.removeEventListener('keyup', handleKeyUp, true);
      delete (window as any).__handleSettingsRemoteKey;
      delete (window as any).tvBack;
    };
  }, []);

  const tvFocusClass = (id: string, isEditing = false) => {
    if (isEditing) {
      return 'ring-2 ring-[#2FE6A1] shadow-[0_0_12px_rgba(47,230,161,0.45)]';
    }
    if (focusedId === id) {
      return 'ring-2 ring-[#eeb33b]';
    }
    return '';
  };

  // Compact Gold Pill Switch scaled for 960x540 TV screen
  const renderGoldSwitch = (
    tvId: string,
    checked: boolean,
    onToggle: () => void,
    colIndex?: number,
    attachTvId = true
  ) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      data-tv-id={attachTvId ? tvId : undefined}
      data-tv-col={attachTvId && colIndex !== undefined ? colIndex : undefined}
      onClick={(e) => {
        if (!attachTvId) e.stopPropagation();
        setFocusedId(tvId);
        onToggle();
      }}
      className={`w-[36px] h-[19px] rounded-full border-2 transition-colors flex items-center px-0.5 shrink-0 cursor-pointer ${
        checked
          ? 'border-[#eeb33b] bg-[#3a3312] justify-end'
          : 'border-[#27594b] bg-[#031d17] justify-start'
      } ${attachTvId ? tvFocusClass(tvId) : ''}`}
    >
      <span
        className={`w-[12px] h-[12px] rounded-full transition-colors ${
          checked ? 'bg-[#eeb33b]' : 'bg-[#6b8c82]'
        }`}
      />
    </button>
  );

  // Compact Sub-card with dark value box, vertical ▲ / ▼ steppers, optional AM/PM period label, and optional ON/OFF toggle
  const renderStepSubCard = ({
    tvId,
    stepKey,
    label,
    valueText,
    valueColor = 'text-white',
    periodText,
    disabled = false,
    colIndex,
    toggleProps,
  }: {
    tvId: string;
    stepKey: string;
    label: string;
    valueText: string;
    valueColor?: string;
    periodText?: string;
    disabled?: boolean;
    colIndex?: number;
    toggleProps?: {
      tvId: string;
      checked: boolean;
      onToggle: () => void;
    };
  }) => {
    const isEditing = editingStepKey === stepKey;
    const attachOuterTv = !toggleProps && !disabled;
    const attachInnerTv = Boolean(toggleProps) && !disabled;
    return (
      <div
        data-tv-id={attachOuterTv ? tvId : undefined}
        data-tv-step-key={attachOuterTv ? stepKey : undefined}
        data-tv-col={attachOuterTv && colIndex !== undefined ? colIndex : undefined}
        onClick={() => {
          if (disabled) return;
          setFocusedId(tvId);
          setEditingStepKey((prev) => (prev === stepKey ? null : stepKey));
        }}
        className={`bg-[#08352a] rounded-[7px] px-2 py-1.5 flex flex-col gap-1 min-w-0 transition ${
          disabled && !toggleProps ? 'opacity-50 pointer-events-none' : 'cursor-pointer'
        } ${tvFocusClass(tvId, isEditing)}`}
      >
        <div className="flex items-center justify-between gap-1">
          <span className="text-[9.5px] text-[#e1ece8] font-medium leading-[1.15]">{label}</span>
          <div className="flex items-center gap-1 shrink-0">
            {isEditing && (
              <span className="text-[8px] font-bold bg-[#2FE6A1] text-[#031d17] px-1 py-0.2 rounded shrink-0">
                ▲/▼
              </span>
            )}
            {toggleProps &&
              renderGoldSwitch(
                toggleProps.tvId,
                toggleProps.checked,
                toggleProps.onToggle,
                colIndex,
                true
              )}
          </div>
        </div>
        <div
          data-tv-id={attachInnerTv ? tvId : undefined}
          data-tv-step-key={attachInnerTv ? stepKey : undefined}
          data-tv-col={attachInnerTv && colIndex !== undefined ? colIndex : undefined}
          className={`flex items-center gap-1.5 ${disabled ? 'opacity-45 pointer-events-none' : ''}`}
        >
          <div className="bg-[#031d17] rounded-[5px] px-2 py-1 min-w-[54px] text-center">
            <span className={`text-[14px] leading-none font-extrabold android-num ${valueColor}`}>
              {valueText}
            </span>
          </div>
          {!disabled && (
            <div className="flex flex-col gap-0.5 shrink-0">
              <button
                type="button"
                aria-label={`Increase ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedId(tvId);
                  adjustValue(stepKey, 1);
                }}
                className="w-[20px] h-[13px] bg-[#12493b] hover:bg-[#1b614f] active:bg-[#eeb33b] active:text-[#1c1400] rounded-[3px] flex items-center justify-center text-[7px] text-white cursor-pointer"
              >
                ▲
              </button>
              <button
                type="button"
                aria-label={`Decrease ${label}`}
                onClick={(e) => {
                  e.stopPropagation();
                  setFocusedId(tvId);
                  adjustValue(stepKey, -1);
                }}
                className="w-[20px] h-[13px] bg-[#12493b] hover:bg-[#1b614f] active:bg-[#eeb33b] active:text-[#1c1400] rounded-[3px] flex items-center justify-center text-[7px] text-white cursor-pointer"
              >
                ▼
              </button>
            </div>
          )}
          {periodText && (
            <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">{periodText}</span>
          )}
        </div>
      </div>
    );
  };

  // Compact Read-only sub-card (e.g., Jama'at (Athan + offset)) scaled to fit 960x540 TV
  const renderReadOnlySubCard = ({
    label,
    valueText,
    valueColor = 'text-[#eeb33b]',
    periodText,
  }: {
    label: string;
    valueText: string;
    valueColor?: string;
    periodText?: string;
  }) => (
    <div className="bg-[#08352a] rounded-[7px] px-2 py-1.5 flex flex-col gap-1 min-w-0">
      <span className="text-[9.5px] text-[#e1ece8] font-medium leading-[1.15]">{label}</span>
      <div className="flex items-center gap-1.5">
        <div className="bg-[#031d17] rounded-[5px] px-2 py-1 min-w-[54px] text-center">
          <span className={`text-[14px] leading-none font-extrabold android-num ${valueColor}`}>
            {valueText}
          </span>
        </div>
        {periodText && (
          <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">{periodText}</span>
        )}
      </div>
    </div>
  );

  const isHi = cfg.language === 'hi';
  const activeNavMeta = NAV_ITEMS.find((item) => item.id === selPage) || NAV_ITEMS[0];

  const handleLanguageChange = (nextLang: AppLanguage) => {
    saveAppLanguage(nextLang);
    updateConfig((prev) => ({
      ...prev,
      language: nextLang,
    }));
    showToast(
      nextLang === 'hi'
        ? 'भाषा हिन्दी (Hindi) में बदल दी गई है!'
        : 'Language switched to English!'
    );
  };

  const activeThemeId = normalizeTvThemeId(cfg.tvTheme);
  const themeOpts = normalizeTvThemeOptions(cfg.tvThemeOptions);

  const handleThemeChange = (nextThemeId: TvThemeId) => {
    const themeMeta = getTvThemeById(nextThemeId);
    if (themeMeta.liquidGlassTheme) {
      saveAppleLiquidThemeIndex(themeMeta.liquidGlassTheme.index);
    }
    const nextOpts = {
      ...normalizeTvThemeOptions(cfgRef.current.tvThemeOptions),
      autoTimeTheme: false,
    };
    saveLocalTvThemePreference(activeMasjidId, themeMeta.id, nextOpts);
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
    }
    if (remoteSaveTimerRef.current) {
      clearTimeout(remoteSaveTimerRef.current);
      remoteSaveTimerRef.current = null;
    }
    const nextCfg: MasjidConfig = {
      ...clone(cfgRef.current),
      tvTheme: themeMeta.id,
      tvThemeOptions: nextOpts,
    };
    cfgRef.current = nextCfg;
    isDirtyRef.current = true;
    setCfg(nextCfg);
    saveConfigToStorage(nextCfg, false, {
      skipNativeScheduleSync: true,
      masjidId: activeMasjidId,
      markLocalEdit: true,
    });
    onSaveRef.current(nextCfg);
    showToast(
      isHi
        ? `थीम "${themeMeta.nameHi}" लागू की गई!`
        : `Theme set to ${themeMeta.name}`
    );
  };

  const applyMistyCanopyLayout = (nextId: MistyCanopyLayoutVariant) => {
    setLocalMistyLayout(nextId);
    saveMistyCanopyLayoutVariant(nextId);
    onMistyLayoutChange?.(nextId);
    if (activeThemeId !== MISTY_CANOPY_THEME_ID) {
      handleThemeChange(MISTY_CANOPY_THEME_ID);
      return;
    }
    const opt = MISTY_CANOPY_LAYOUT_OPTIONS.find((o) => o.id === nextId);
    if (opt) {
      showToast(
        isHi
          ? `मिस्टी कैनोपी लेआउट: ${opt.labelHi}`
          : `Misty Canopy layout: ${opt.label}`
      );
    }
  };

  const handleThemeOptionsChange = (
    updater: (prev: TvThemeOptions) => TvThemeOptions,
    toastText?: string
  ) => {
    const nextOpts = normalizeTvThemeOptions(
      updater(normalizeTvThemeOptions(cfgRef.current.tvThemeOptions))
    );
    saveLocalTvThemePreference(
      activeMasjidId,
      normalizeTvThemeId(cfgRef.current.tvTheme),
      nextOpts
    );
    if (localSaveTimerRef.current) {
      clearTimeout(localSaveTimerRef.current);
      localSaveTimerRef.current = null;
    }
    if (remoteSaveTimerRef.current) {
      clearTimeout(remoteSaveTimerRef.current);
      remoteSaveTimerRef.current = null;
    }
    const nextCfg: MasjidConfig = {
      ...clone(cfgRef.current),
      tvThemeOptions: nextOpts,
    };
    cfgRef.current = nextCfg;
    isDirtyRef.current = true;
    setCfg(nextCfg);
    saveConfigToStorage(nextCfg, false, {
      skipNativeScheduleSync: true,
      masjidId: activeMasjidId,
      markLocalEdit: true,
    });
    onSaveRef.current(nextCfg);
    if (toastText) {
      showToast(toastText);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={(e) => e.stopPropagation()}
      className="absolute inset-0 z-[60] w-full h-full bg-[#031d17] text-white flex font-sans select-none overflow-hidden"
      style={{
        fontFamily: "'Noto Sans Devanagari', 'Roboto', sans-serif",
      }}
    >
      {/* Left Sidebar (Compact width scaled for 960x540 TV screen) */}
      <aside className="w-[162px] bg-[#022019] border-r border-[#124236] px-2.5 py-3 flex flex-col gap-1.5 shrink-0 overflow-y-auto">
        {/* Sidebar Header: Gold Gear + Settings */}
        <div
          onClick={handleClose}
          title="Return to TV Dashboard (or press Back)"
          className="flex items-center gap-2 px-2 pb-2 cursor-pointer"
        >
          <GearSvg className="w-4 h-4 text-[#eeb33b] shrink-0" />
          <span className="text-[15px] font-extrabold text-white tracking-tight">
            {isHi ? 'सेटिंग्स' : 'Settings'}
          </span>
        </div>

        {/* Navigation Buttons + Expandable Themes Submenu */}
        <nav className="flex flex-col gap-1">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const navId = `nav-${item.id}`;
            const isSelected = selPage === item.id;
            const isThemesItem = item.id === 'themes';
            return (
              <div key={item.id} className="flex flex-col gap-1">
                <button
                  type="button"
                  data-tv-id={navId}
                  aria-expanded={isThemesItem ? isSelected : undefined}
                  onClick={() => {
                    setSelPage(item.id);
                    setFocusedId(navId);
                  }}
                  className={`flex items-center justify-between gap-1.5 w-full px-2.5 py-2 rounded-[8px] text-left text-[11px] transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#eeb33b] text-[#1c1400] font-bold shadow-sm'
                      : 'text-white hover:bg-[#073026] font-medium'
                  } ${tvFocusClass(navId)}`}
                >
                  <span className="flex items-center gap-2 min-w-0">
                    <Icon
                      className={`w-[14px] h-[14px] shrink-0 ${
                        isSelected ? 'text-[#1c1400]' : 'text-white'
                      }`}
                    />
                    <span className="leading-snug truncate">
                      {isHi ? item.labelHi : item.label}
                    </span>
                  </span>
                  {isThemesItem &&
                    (isSelected ? (
                      <ChevronDown className="w-3.5 h-3.5 shrink-0 text-[#1c1400]" />
                    ) : (
                      <ChevronRight className="w-3.5 h-3.5 shrink-0 text-[#8fb2a7]" />
                    ))}
                </button>

                {/* Indented Submenu Items under Themes: Themes-1, Themes-2, Themes-3 */}
                {isThemesItem && isSelected && (
                  <div
                    data-testid="tv-themes-sidebar-submenu"
                    role="group"
                    aria-label={isHi ? 'थीम्स सबमेनू' : 'Themes submenu'}
                    className="ml-3 pl-2 border-l border-[#eeb33b]/35 flex flex-col gap-1 py-0.5 animate-buttery-fade"
                  >
                    {TV_THEME_SUBMENUS.map((sub) => {
                      const subNavId = `nav-${sub.id}`;
                      const isSubActive = selThemeSubmenu === sub.id;
                      return (
                        <button
                          key={sub.id}
                          type="button"
                          data-tv-id={subNavId}
                          data-testid={`nav-themes-submenu-${sub.id}`}
                          aria-current={isSubActive ? 'page' : undefined}
                          onClick={() => {
                            setSelPage('themes');
                            setSelThemeSubmenu(sub.id);
                            setFocusedId(subNavId);
                          }}
                          className={`flex items-center justify-between gap-1.5 w-full px-2 py-1.5 rounded-[7px] text-left text-[10.5px] transition-colors cursor-pointer ${
                            isSubActive
                              ? 'bg-[#0b4536] text-[#eeb33b] font-extrabold border border-[#eeb33b]/55 shadow-sm'
                              : 'text-[#cde0da] hover:bg-[#073026] font-semibold border border-transparent'
                          } ${tvFocusClass(subNavId)}`}
                        >
                          <span className="flex items-center gap-1.5 min-w-0">
                            <span
                              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                                isSubActive ? 'bg-[#eeb33b]' : 'bg-[#4f7c6f]'
                              }`}
                            />
                            <span className="truncate">{sub.label}</span>
                          </span>
                          <span
                            className={`text-[9px] font-bold px-1.5 py-[1px] rounded tabular-nums shrink-0 ${
                              sub.themes.length > 0
                                ? isSubActive
                                  ? 'bg-[#eeb33b]/20 text-[#eeb33b]'
                                  : 'bg-[#0a3c30] text-[#9ab5ad]'
                                : 'bg-[#052920] text-[#6d9489]'
                            }`}
                          >
                            {sub.themes.length}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </aside>

      {/* Right Content Area */}
      <main
        ref={contentScrollRef}
        data-tv-zone="content"
        className="flex-1 bg-[#031d17] px-3.5 py-2.5 overflow-y-auto min-w-0 flex flex-col"
      >
        {/* Top Header Row inside Right Content Area */}
        <div className="flex items-start justify-between gap-3 mb-2 shrink-0">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#eeb33b] shrink-0" />
              <h1 className="text-[18px] leading-tight font-extrabold text-white tracking-tight flex items-center gap-1.5">
                <span>{isHi ? activeNavMeta.labelHi : activeNavMeta.label}</span>
                {selPage === 'themes' && (
                  <>
                    <ChevronRight className="w-4 h-4 text-[#eeb33b]/80 shrink-0" />
                    <span className="text-[#eeb33b]">
                      {getTvThemeSubmenuById(selThemeSubmenu).label}
                    </span>
                  </>
                )}
              </h1>
            </div>
            <p className="text-[10.5px] text-[#9ab5ad] mt-0.5 ml-4 leading-tight">
              {selPage === 'themes'
                ? isHi
                  ? getTvThemeSubmenuById(selThemeSubmenu).subtitleHi
                  : getTvThemeSubmenuById(selThemeSubmenu).subtitle
                : isHi
                ? activeNavMeta.subtitleHi
                : activeNavMeta.subtitle}
            </p>
          </div>

          <button
            type="button"
            data-tv-id="btn-save-all"
            onClick={handleSaveAll}
            className={`bg-[#eeb33b] hover:bg-[#f5be49] text-[#1c1400] font-semibold text-[11.5px] px-3.5 py-1.5 rounded-[8px] flex items-center gap-1.5 shadow-md shrink-0 cursor-pointer transition ${tvFocusClass(
              'btn-save-all'
            )}`}
          >
            <CheckCircle2 className="w-3.5 h-3.5 stroke-[2.2]" />
            <span>{isHi ? 'सभी बदलाव सेव करें' : 'Save all changes'}</span>
          </button>
        </div>

        {/* ================================================================ */}
        {/* 1. PRAYER SCHEDULE TIME (5-column layout scaled for 960x540 TV)  */}
        {/* ================================================================ */}
        {selPage === 'prayer' && (
          <div className="grid grid-cols-5 gap-2 flex-1 min-h-0 items-stretch">
            {cfg.prayers.map((p, idx) => {
              const title = isHi ? PRAYER_TITLES_HI[idx] || p.name : PRAYER_TITLES[idx] || p.en;
              const isMaghrib = idx === 3;

              if (isMaghrib) {
                const sunsetTime = fmt12(cfg.sunset);
                const athanTime = fmt12(p.adhan);
                const jamaatTime = fmt12(p.jamaat);
                const sunsetOff = p.offset ?? 2;
                const jamaatOff = p.jo ?? 5;

                const toggleMaghribAuto = () => {
                  updateConfig((next) => {
                    const m = next.prayers[3];
                    m.auto = !m.auto;
                    if (m.auto) {
                      const off = m.offset ?? 2;
                      m.adhan = minToHHMM(toMin(next.sunset) + off);
                      m.jamaat = minToHHMM(toMin(m.adhan) + (m.jo ?? 5));
                    }
                    return next;
                  });
                };

                return (
                  <div
                    key={p.en}
                    className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 flex flex-col gap-1.5 min-w-0"
                  >
                    <h3 className="font-extrabold text-[13.5px] text-white leading-tight">
                      {title}
                    </h3>

                    {/* Automatic (sunset + offset) toggle row - full row focusable for easy TV remote access */}
                    <div
                      data-tv-id="pr-3-auto"
                      data-tv-col={3}
                      onClick={() => {
                        setFocusedId('pr-3-auto');
                        toggleMaghribAuto();
                      }}
                      className={`flex items-center justify-between gap-1.5 px-1.5 py-1 rounded-[6px] cursor-pointer transition ${tvFocusClass(
                        'pr-3-auto'
                      )}`}
                    >
                      <span className="text-[9.5px] font-medium text-[#e1ece8] leading-[1.15]">
                        {isHi ? 'ऑटोमैटिक (ग़ुरूब + ऑफ़सेट)' : 'Automatic (ग़ुरूब + offset)'}
                      </span>
                      {renderGoldSwitch('pr-3-auto', Boolean(p.auto), toggleMaghribAuto, 3, false)}
                    </div>

                    {/* 1. Sunset today (saved fallback) */}
                    {renderReadOnlySubCard({
                      label: isHi ? 'आज का ग़ुरूब' : 'ग़ुरूब (Sunset today)',
                      valueText: sunsetTime.time,
                      valueColor: 'text-white',
                      periodText: sunsetTime.period,
                    })}

                    {/* 2. Athan offset after sunset (minutes) */}
                    {renderStepSubCard({
                      tvId: 'pr-3-offset',
                      stepKey: 'pr.3.offset',
                      label: isHi ? 'ग़ुरूब के बाद अज़ान ऑफ़सेट (मिनट)' : 'Athan offset after ग़ुरूब (minutes)',
                      valueText: sunsetOff >= 0 ? `+${sunsetOff}m` : `${sunsetOff}m`,
                      valueColor: 'text-[#eeb33b]',
                      disabled: !p.auto,
                      colIndex: 3,
                    })}

                    {/* 3. Athan (auto) or manual */}
                    {renderStepSubCard({
                      tvId: 'pr-3-adhan',
                      stepKey: p.auto ? 'pr.3.offset' : 'pr.3.adhan',
                      label: isHi ? (p.auto ? 'अज़ान (ऑटो)' : 'अज़ान') : p.auto ? 'Athan (auto)' : 'Athan',
                      valueText: athanTime.time,
                      valueColor: 'text-white',
                      periodText: athanTime.period,
                      colIndex: 3,
                    })}

                    {/* 4. Jama'at offset (after Athan) */}
                    {renderStepSubCard({
                      tvId: 'pr-3-jo',
                      stepKey: 'pr.3.jo',
                      label: isHi ? 'जमात ऑफ़सेट (अज़ान के बाद)' : "Jama'at offset (after Athan)",
                      valueText: `+${jamaatOff}m`,
                      valueColor: 'text-[#eeb33b]',
                      colIndex: 3,
                    })}

                    {/* 5. Jama'at (Athan + offset) */}
                    {renderReadOnlySubCard({
                      label: isHi ? 'जमात (अज़ान + ऑफ़सेट)' : "Jama'at (Athan + offset)",
                      valueText: jamaatTime.time,
                      valueColor: 'text-[#eeb33b]',
                      periodText: jamaatTime.period,
                    })}
                  </div>
                );
              }

              const athanFmt = fmt12(p.adhan);
              const jamaatFmt = fmt12(p.jamaat);

              return (
                <div
                  key={p.en}
                  className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 flex flex-col gap-1.5 min-w-0"
                >
                  <h3 className="font-extrabold text-[13.5px] text-white leading-tight">{title}</h3>

                  {/* 1. Athan */}
                  {renderStepSubCard({
                    tvId: `pr-${idx}-adhan`,
                    stepKey: `pr.${idx}.adhan`,
                    label: isHi ? 'अज़ान' : 'Athan',
                    valueText: athanFmt.time,
                    valueColor: 'text-white',
                    periodText: athanFmt.period,
                    colIndex: idx,
                  })}

                  {/* 2. Jama'at offset (after Athan) */}
                  {renderStepSubCard({
                    tvId: `pr-${idx}-offset`,
                    stepKey: `pr.${idx}.offset`,
                    label: isHi ? 'जमात ऑफ़सेट (अज़ान के बाद)' : "Jama'at offset (after Athan)",
                    valueText: `+${p.offset ?? 15}m`,
                    valueColor: 'text-[#eeb33b]',
                    colIndex: idx,
                  })}

                  {/* 3. Jama'at (Athan + offset) */}
                  {renderReadOnlySubCard({
                    label: isHi ? 'जमात (अज़ान + ऑफ़सेट)' : "Jama'at (Athan + offset)",
                    valueText: jamaatFmt.time,
                    valueColor: 'text-[#eeb33b]',
                    periodText: jamaatFmt.period,
                  })}
                </div>
              );
            })}
          </div>
        )}

        {/* ================================================================ */}
        {/* 2. OTHER PRAYERS                                                 */}
        {/* ================================================================ */}
        {selPage === 'other' && (
          <div className="grid grid-cols-4 gap-2 flex-1 min-h-0 items-stretch">
            {/* Jumu'ah Card (col 0) */}
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 flex flex-col gap-1.5 min-w-0">
              <h3 className="font-extrabold text-[13.5px] text-white leading-tight">
                {isHi ? 'जुम्मा (Friday)' : "Jumu'ah (Friday)"}
              </h3>
              {renderStepSubCard({
                tvId: 'jumuah-adhan',
                stepKey: 'jumuah.adhan',
                label: isHi ? 'अज़ान' : 'Athan',
                valueText: fmt12(cfg.jumah.adhan).time,
                valueColor: 'text-white',
                periodText: fmt12(cfg.jumah.adhan).period,
                colIndex: 0,
              })}
              {renderStepSubCard({
                tvId: 'jumuah-offset',
                stepKey: 'jumuah.offset',
                label: isHi ? 'जमात ऑफ़सेट (अज़ान के बाद)' : "Jama'at offset (after Athan)",
                valueText: `+${cfg.jumah.offset ?? 30}m`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 0,
              })}
              {renderReadOnlySubCard({
                label: isHi ? 'जमात (अज़ान + ऑफ़सेट)' : "Jama'at (Athan + offset)",
                valueText: fmt12(cfg.jumah.jamaat).time,
                valueColor: 'text-[#eeb33b]',
                periodText: fmt12(cfg.jumah.jamaat).period,
              })}
            </div>

            {/* Special Prayers Card (col 1) */}
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 flex flex-col gap-1.5 min-w-0">
              <h3 className="font-extrabold text-[13.5px] text-white leading-tight">
                {isHi ? 'विशेष नमाज़ें' : 'Special prayers'}
              </h3>
              {(['fitr', 'adha', 'tar'] as const).map((spKey) => {
                const labels = isHi
                  ? {
                      fitr: 'ईद-उल-फ़ित्र',
                      adha: 'ईद-उल-अज़हा',
                      tar: 'तरावीह',
                    }
                  : {
                      fitr: 'Eid-ul-Fitr',
                      adha: 'Eid-ul-Adha',
                      tar: 'Taraweeh',
                    };
                const item = cfg.sp[spKey];
                const tFmt = fmt12(item.time);
                return (
                  <div key={spKey} className="flex flex-col gap-1">
                    <div className="flex items-center justify-between px-0.5">
                      <span className="text-[9.5px] font-semibold text-[#e1ece8]">
                        {labels[spKey]}
                      </span>
                      {renderGoldSwitch(
                        `sp-${spKey}-toggle`,
                        item.on,
                        () => {
                          updateConfig((next) => {
                            next.sp[spKey].on = !next.sp[spKey].on;
                            return next;
                          });
                        },
                        1
                      )}
                    </div>
                    {renderStepSubCard({
                      tvId: `sp-${spKey}-time`,
                      stepKey: `sp.${spKey}`,
                      label: isHi ? `${labels[spKey]} का समय` : `${labels[spKey]} time`,
                      valueText: tFmt.time,
                      valueColor: 'text-white',
                      periodText: tFmt.period,
                      disabled: !item.on,
                      colIndex: 1,
                    })}
                  </div>
                );
              })}
            </div>

            {/* Ramadan Card (col 2) */}
            {(() => {
              const ramInfo = computeHijriAndRamadan(new Date(), cfg.hijriOffset);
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
                <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 flex flex-col gap-1.5 min-w-0">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-[13.5px] text-white leading-tight">
                      {isHi ? 'रमज़ान' : 'Ramadan'}
                    </h3>
                    {renderGoldSwitch(
                      'ram-on-toggle',
                      cfg.ram.on,
                      () => {
                        updateConfig((next) => {
                          next.ram.on = !next.ram.on;
                          return next;
                        });
                      },
                      2
                    )}
                  </div>

                  <div className="flex items-center justify-between py-0.5">
                    <span className="text-[9.5px] font-medium text-[#e1ece8]">
                      {isHi ? 'ऑटो हिजरी काउंटर' : 'Auto Hijri counter'}
                    </span>
                    {renderGoldSwitch(
                      'ram-auto-toggle',
                      isAutoRam,
                      () => {
                        updateConfig((next) => {
                          const nextAuto = next.ram.autoCalc === false;
                          next.ram.autoCalc = nextAuto;
                          if (!nextAuto) {
                            const info = computeHijriAndRamadan(new Date(), next.hijriOffset);
                            if (next.ram.rozaDayOverride == null)
                              next.ram.rozaDayOverride = info.autoRozaDay;
                            if (next.ram.remainingDaysOverride == null)
                              next.ram.remainingDaysOverride = info.autoRemainingDays;
                          }
                          return next;
                        });
                      },
                      2
                    )}
                  </div>

                  {renderStepSubCard({
                    tvId: 'ram-rozaDay',
                    stepKey: 'ram.rozaDay',
                    label: isHi
                      ? `आज का रोज़ा (${isAutoRam ? 'ऑटो' : 'मैनुअल'})`
                      : `Today's Fast (${isAutoRam ? 'Auto' : 'Manual'})`,
                    valueText: isHi ? formatHindiRoza(curRozaDay) : `Fast #${curRozaDay}`,
                    valueColor: 'text-[#eeb33b]',
                    disabled: cfg.ram.rozaDayOn === false,
                    colIndex: 2,
                    toggleProps: {
                      tvId: 'ram-rozaDay-toggle',
                      checked: cfg.ram.rozaDayOn !== false,
                      onToggle: () => {
                        updateConfig((next) => {
                          next.ram.rozaDayOn = next.ram.rozaDayOn === false;
                          return next;
                        });
                      },
                    },
                  })}

                  {renderStepSubCard({
                    tvId: 'ram-remDays',
                    stepKey: 'ram.remDays',
                    label: isHi
                      ? `बाक़ी दिन (${isAutoRam ? 'ऑटो' : 'मैनुअल'})`
                      : `Days Remaining (${isAutoRam ? 'Auto' : 'Manual'})`,
                    valueText: isHi ? `${curRemDays} दिन` : `${curRemDays} Days`,
                    valueColor: 'text-[#eeb33b]',
                    disabled: cfg.ram.remainingDaysOn === false,
                    colIndex: 2,
                    toggleProps: {
                      tvId: 'ram-remDays-toggle',
                      checked: cfg.ram.remainingDaysOn !== false,
                      onToggle: () => {
                        updateConfig((next) => {
                          next.ram.remainingDaysOn = next.ram.remainingDaysOn === false;
                          return next;
                        });
                      },
                    },
                  })}
                </div>
              );
            })()}

            {/* Countdown Settings Card (col 3) */}
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 flex flex-col gap-1.5 min-w-0">
              <h3 className="font-extrabold text-[13.5px] text-white leading-tight">
                {isHi ? 'काउंटडाउन सेटिंग्स' : 'Countdown settings'}
              </h3>
              {renderStepSubCard({
                tvId: 'cd-beforeAthanShow',
                stepKey: 'cd.beforeAthanShow',
                label: isHi ? 'अज़ान से पहले घड़ी दिखाएं' : 'Show Athan on clock (before)',
                valueText: `${cfg.cd.beforeAthanShow}m`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 3,
              })}
              {renderStepSubCard({
                tvId: 'cd-athanCountdown',
                stepKey: 'cd.athanCountdown',
                label: isHi ? 'अज़ान काउंटडाउन रिंग' : 'Athan countdown ring',
                valueText: `${cfg.cd.athanCountdown}m`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 3,
              })}
              {renderStepSubCard({
                tvId: 'cd-jamaatCountdown',
                stepKey: 'cd.jamaatCountdown',
                label: isHi ? 'जमात काउंटडाउन रिंग' : "Jama'at countdown ring",
                valueText: `${cfg.cd.jamaatCountdown}m`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 3,
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 2B. SEHRI & IFTAR ADJUSTMENTS + RAMADAN MANUAL TIMETABLE         */}
        {/* ================================================================ */}
        {selPage === 'sehri' && (
          <SehriIftarSettingsPanel
            config={cfg}
            isHi={isHi}
            variant="tv"
            focusedId={focusedId}
            onFocusId={setFocusedId}
            onCommitSave={handleExplicitSehriIftarSave}
          />
        )}

        {/* ================================================================ */}
        {/* 3. MASJID INFORMATION (Clean single card — no duplicate volume)  */}
        {/* ================================================================ */}
        {selPage === 'masjid' && (
          <div className="max-w-2xl">
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3 flex flex-col gap-2">
              <div
                data-tv-id="masjid-name-input"
                data-tv-col={0}
                onClick={() => {
                  setFocusedId('masjid-name-input');
                  if (activeKeyboardTarget !== 'masjid-name-input') {
                    openKeyboardForTarget('masjid-name-input', 1, 0);
                  }
                }}
                className={`bg-[#08352a] rounded-[8px] p-2 flex flex-col gap-1 cursor-pointer ${tvFocusClass(
                  'masjid-name-input',
                  activeKeyboardTarget === 'masjid-name-input'
                )}`}
              >
                <label className="text-[10px] font-medium text-[#e1ece8] flex items-center justify-between gap-2">
                  <span>{isHi ? 'मस्जिद का नाम (Masjid name)' : 'Masjid name'}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setFocusedId('masjid-name-input');
                      if (activeKeyboardTarget === 'masjid-name-input') {
                        closeActiveKeyboard();
                      } else {
                        openKeyboardForTarget('masjid-name-input', 1, 0);
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                      activeKeyboardTarget === 'masjid-name-input'
                        ? 'bg-[#2FE6A1] text-[#031d17]'
                        : 'bg-[#12493b] text-[#eeb33b] hover:bg-[#1b614f]'
                    }`}
                  >
                    {activeKeyboardTarget === 'masjid-name-input'
                      ? 'Remote Keyboard Active (D-Pad + OK • Back/Done)'
                      : 'Press OK on Remote to Edit'}
                  </span>
                </label>
                <input
                  type="text"
                  aria-label="Masjid name"
                  tabIndex={isTvEnv ? -1 : undefined}
                  maxLength={120}
                  value={cfg.masjid}
                  onFocus={(e) => {
                    setFocusedId('masjid-name-input');
                    if (activeKeyboardTarget !== 'masjid-name-input') {
                      openKeyboardForTarget('masjid-name-input', 1, 0);
                    }
                    if (isTvEnv) e.currentTarget.blur();
                  }}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, 120);
                    const start = e.target.selectionStart ?? val.length;
                    const end = e.target.selectionEnd ?? start;
                    setEditorSel(clampTextSelection(val, end, start, end));
                    updateConfigFastText((prev) => ({
                      ...prev,
                      masjid: val,
                      masjidShort: val.split(',')[0].trim() || val,
                    }));
                  }}
                  className={
                    activeKeyboardTarget === 'masjid-name-input'
                      ? 'sr-only'
                      : 'w-full bg-[#031d17] border border-[#124639] rounded-[6px] px-2.5 py-1.5 text-white font-bold text-[12.5px] focus:outline-none focus:border-[#eeb33b]'
                  }
                />
                {activeKeyboardTarget === 'masjid-name-input' && (
                  <TvRemoteTextFieldEditor
                    targetId="masjid-name-input"
                    value={cfg.masjid}
                    selection={
                      editorSel.text === cfg.masjid
                        ? editorSel
                        : clampTextSelection(cfg.masjid, cfg.masjid.length)
                    }
                    maxLength={120}
                    isHi={isHi}
                    kbMode={kbMode}
                    kbCaps={kbCaps}
                    kbRow={kbRow}
                    kbCol={kbCol}
                    rows={getAnnKeyboardRows(kbMode, kbCaps)}
                    onSelectKey={(rIdx, cIdx, keyVal) => {
                      setKbRow(rIdx);
                      setKbCol(cIdx);
                      applyRemoteKeyboardKey(keyVal);
                    }}
                    onJumpSentence={(sIdx) => {
                      const val = cfgRef.current.masjid || '';
                      setEditorSel(
                        jumpToSentence(clampTextSelection(val, editorSelRef.current.cursor), sIdx, 'start')
                      );
                    }}
                    onPlaceCursor={(offset) => {
                      const val = cfgRef.current.masjid || '';
                      setEditorSel(clampTextSelection(val, offset, offset, offset));
                    }}
                  />
                )}
              </div>

              <div
                data-tv-id="masjid-sub-input"
                data-tv-col={0}
                onClick={() => {
                  setFocusedId('masjid-sub-input');
                  if (activeKeyboardTarget !== 'masjid-sub-input') {
                    openKeyboardForTarget('masjid-sub-input', 1, 0);
                  }
                }}
                className={`bg-[#08352a] rounded-[8px] p-2 flex flex-col gap-1 cursor-pointer ${tvFocusClass(
                  'masjid-sub-input',
                  activeKeyboardTarget === 'masjid-sub-input'
                )}`}
              >
                <label className="text-[10px] font-medium text-[#e1ece8] flex items-center justify-between gap-2">
                  <span>{isHi ? 'इलाक़ा / सबटाइटल (Subtitle / Area)' : 'Subtitle / Area'}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setFocusedId('masjid-sub-input');
                      if (activeKeyboardTarget === 'masjid-sub-input') {
                        closeActiveKeyboard();
                      } else {
                        openKeyboardForTarget('masjid-sub-input', 1, 0);
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                      activeKeyboardTarget === 'masjid-sub-input'
                        ? 'bg-[#2FE6A1] text-[#031d17]'
                        : 'bg-[#12493b] text-[#eeb33b] hover:bg-[#1b614f]'
                    }`}
                  >
                    {activeKeyboardTarget === 'masjid-sub-input'
                      ? 'Remote Keyboard Active (D-Pad + OK • Back/Done)'
                      : 'Press OK on Remote to Edit'}
                  </span>
                </label>
                <input
                  type="text"
                  aria-label="Subtitle / Area"
                  tabIndex={isTvEnv ? -1 : undefined}
                  maxLength={80}
                  value={cfg.masjidSub}
                  onFocus={(e) => {
                    setFocusedId('masjid-sub-input');
                    if (activeKeyboardTarget !== 'masjid-sub-input') {
                      openKeyboardForTarget('masjid-sub-input', 1, 0);
                    }
                    if (isTvEnv) e.currentTarget.blur();
                  }}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, 80);
                    const start = e.target.selectionStart ?? val.length;
                    const end = e.target.selectionEnd ?? start;
                    setEditorSel(clampTextSelection(val, end, start, end));
                    updateConfigFastText((prev) => ({ ...prev, masjidSub: val }));
                  }}
                  className={
                    activeKeyboardTarget === 'masjid-sub-input'
                      ? 'sr-only'
                      : 'w-full bg-[#031d17] border border-[#124639] rounded-[6px] px-2.5 py-1.5 text-white font-bold text-[12.5px] focus:outline-none focus:border-[#eeb33b]'
                  }
                />
                {activeKeyboardTarget === 'masjid-sub-input' && (
                  <TvRemoteTextFieldEditor
                    targetId="masjid-sub-input"
                    value={cfg.masjidSub}
                    selection={
                      editorSel.text === cfg.masjidSub
                        ? editorSel
                        : clampTextSelection(cfg.masjidSub, cfg.masjidSub.length)
                    }
                    maxLength={80}
                    isHi={isHi}
                    kbMode={kbMode}
                    kbCaps={kbCaps}
                    kbRow={kbRow}
                    kbCol={kbCol}
                    rows={getAnnKeyboardRows(kbMode, kbCaps)}
                    onSelectKey={(rIdx, cIdx, keyVal) => {
                      setKbRow(rIdx);
                      setKbCol(cIdx);
                      applyRemoteKeyboardKey(keyVal);
                    }}
                    onJumpSentence={(sIdx) => {
                      const val = cfgRef.current.masjidSub || '';
                      setEditorSel(
                        jumpToSentence(clampTextSelection(val, editorSelRef.current.cursor), sIdx, 'start')
                      );
                    }}
                    onPlaceCursor={(offset) => {
                      const val = cfgRef.current.masjidSub || '';
                      setEditorSel(clampTextSelection(val, offset, offset, offset));
                    }}
                  />
                )}
              </div>

              <div
                data-tv-id="masjid-addr-input"
                data-tv-col={0}
                onClick={() => {
                  setFocusedId('masjid-addr-input');
                  if (activeKeyboardTarget !== 'masjid-addr-input') {
                    openKeyboardForTarget('masjid-addr-input', 1, 0);
                  }
                }}
                className={`bg-[#08352a] rounded-[8px] p-2 flex flex-col gap-1 cursor-pointer ${tvFocusClass(
                  'masjid-addr-input',
                  activeKeyboardTarget === 'masjid-addr-input'
                )}`}
              >
                <label className="text-[10px] font-medium text-[#e1ece8] flex items-center justify-between gap-2">
                  <span>{isHi ? 'पूरा पता (Full address)' : 'Full address'}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setFocusedId('masjid-addr-input');
                      if (activeKeyboardTarget === 'masjid-addr-input') {
                        closeActiveKeyboard();
                      } else {
                        openKeyboardForTarget('masjid-addr-input', 1, 0);
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                      activeKeyboardTarget === 'masjid-addr-input'
                        ? 'bg-[#2FE6A1] text-[#031d17]'
                        : 'bg-[#12493b] text-[#eeb33b] hover:bg-[#1b614f]'
                    }`}
                  >
                    {activeKeyboardTarget === 'masjid-addr-input'
                      ? 'Remote Keyboard Active (D-Pad + OK • Back/Done)'
                      : 'Press OK on Remote to Edit'}
                  </span>
                </label>
                <input
                  type="text"
                  aria-label="Full address"
                  tabIndex={isTvEnv ? -1 : undefined}
                  maxLength={160}
                  value={cfg.masjidAddr}
                  onFocus={(e) => {
                    setFocusedId('masjid-addr-input');
                    if (activeKeyboardTarget !== 'masjid-addr-input') {
                      openKeyboardForTarget('masjid-addr-input', 1, 0);
                    }
                    if (isTvEnv) e.currentTarget.blur();
                  }}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, 160);
                    const start = e.target.selectionStart ?? val.length;
                    const end = e.target.selectionEnd ?? start;
                    setEditorSel(clampTextSelection(val, end, start, end));
                    updateConfigFastText((prev) => ({ ...prev, masjidAddr: val }));
                  }}
                  className={
                    activeKeyboardTarget === 'masjid-addr-input'
                      ? 'sr-only'
                      : 'w-full bg-[#031d17] border border-[#124639] rounded-[6px] px-2.5 py-1.5 text-white font-bold text-[12.5px] focus:outline-none focus:border-[#eeb33b]'
                  }
                />
                {activeKeyboardTarget === 'masjid-addr-input' && (
                  <TvRemoteTextFieldEditor
                    targetId="masjid-addr-input"
                    value={cfg.masjidAddr}
                    selection={
                      editorSel.text === cfg.masjidAddr
                        ? editorSel
                        : clampTextSelection(cfg.masjidAddr, cfg.masjidAddr.length)
                    }
                    maxLength={160}
                    isHi={isHi}
                    kbMode={kbMode}
                    kbCaps={kbCaps}
                    kbRow={kbRow}
                    kbCol={kbCol}
                    rows={getAnnKeyboardRows(kbMode, kbCaps)}
                    onSelectKey={(rIdx, cIdx, keyVal) => {
                      setKbRow(rIdx);
                      setKbCol(cIdx);
                      applyRemoteKeyboardKey(keyVal);
                    }}
                    onJumpSentence={(sIdx) => {
                      const val = cfgRef.current.masjidAddr || '';
                      setEditorSel(
                        jumpToSentence(clampTextSelection(val, editorSelRef.current.cursor), sIdx, 'start')
                      );
                    }}
                    onPlaceCursor={(offset) => {
                      const val = cfgRef.current.masjidAddr || '';
                      setEditorSel(clampTextSelection(val, offset, offset, offset));
                    }}
                  />
                )}
              </div>

              {renderStepSubCard({
                tvId: 'masjid-uiscale',
                stepKey: 'uiScale',
                label: isHi ? 'डिस्प्ले स्केल (%)' : 'Display scale (%)',
                valueText: `${cfg.uiScale}%`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 0,
              })}

              {renderStepSubCard({
                tvId: 'masjid-ann-speed',
                stepKey: 'annSpeed',
                label: isHi
                  ? 'नीचे सूचना चलने की गति (Bottom Notice Speed)'
                  : 'Bottom notice scroll speed (1–10)',
                valueText: `${normalizeAnnSpeed(cfg.annSpeed)}/10 (${
                  normalizeAnnSpeed(cfg.annSpeed) <= 3
                    ? isHi
                      ? 'धीमा'
                      : 'Slow'
                    : normalizeAnnSpeed(cfg.annSpeed) <= 6
                    ? isHi
                      ? 'सामान्य'
                      : 'Normal'
                    : isHi
                    ? 'तेज़'
                    : 'Fast'
                })`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 0,
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 4. LOCATION & API                                                */}
        {/* ================================================================ */}
        {selPage === 'loc' && (
          <div className="grid grid-cols-2 gap-3 max-w-3xl">
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3 flex flex-col gap-2">
              <h3 className="font-extrabold text-[13.5px] text-white">
                {isHi ? 'कोऑर्डिनेट्स और तुलू/ग़ुरूब ऑफ़सेट' : 'Coordinates & तुलू/ग़ुरूब offsets'}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {renderStepSubCard({
                  tvId: 'loc-lat',
                  stepKey: 'loc.lat',
                  label: isHi ? 'अक्षांश (Latitude)' : 'Latitude',
                  valueText: String(cfg.loc.lat),
                  valueColor: 'text-white',
                  colIndex: 0,
                })}
                {renderStepSubCard({
                  tvId: 'loc-lng',
                  stepKey: 'loc.lng',
                  label: isHi ? 'देशांतर (Longitude)' : 'Longitude',
                  valueText: String(cfg.loc.lng),
                  valueColor: 'text-white',
                  colIndex: 1,
                })}
              </div>
              <div className="grid grid-cols-2 gap-2">
                {renderStepSubCard({
                  tvId: 'loc-sunrise-off',
                  stepKey: 'loc.sunriseOffsetMin',
                  label: isHi ? 'तुलू ऑफ़सेट (मिनट)' : 'तुलू ऑफ़सेट (minutes)',
                  valueText:
                    cfg.loc.sunriseOffsetMin >= 0
                      ? `+${cfg.loc.sunriseOffsetMin}m`
                      : `${cfg.loc.sunriseOffsetMin}m`,
                  valueColor: 'text-[#eeb33b]',
                  colIndex: 0,
                })}
                {renderStepSubCard({
                  tvId: 'loc-sunset-off',
                  stepKey: 'loc.sunsetOffsetMin',
                  label: isHi ? 'ग़ुरूब ऑफ़सेट (मिनट)' : 'ग़ुरूब ऑफ़सेट (minutes)',
                  valueText:
                    cfg.loc.sunsetOffsetMin >= 0
                      ? `+${cfg.loc.sunsetOffsetMin}m`
                      : `${cfg.loc.sunsetOffsetMin}m`,
                  valueColor: 'text-[#eeb33b]',
                  colIndex: 1,
                })}
              </div>
              {renderStepSubCard({
                tvId: 'loc-hijri-off',
                stepKey: 'hijriOffset',
                label: isHi ? 'हिजरी चाँद ऑफ़सेट (दिन)' : 'Hijri moon offset (days)',
                valueText:
                  cfg.hijriOffset >= 0 ? `+${cfg.hijriOffset}d` : `${cfg.hijriOffset}d`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 0,
              })}
            </div>

            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3 flex flex-col gap-2">
              <h3 className="font-extrabold text-[13.5px] text-white">
                {isHi ? 'कैलकुलेशन मेथड और API' : 'Calculation method & API'}
              </h3>
              {renderStepSubCard({
                tvId: 'api-method',
                stepKey: 'api.method',
                label: isHi
                  ? 'नमाज़ API मेथड (1=कराची, 2=ISNA, 3=MWL, 4=मक्का)'
                  : 'Prayer API method (1=Karachi, 2=ISNA, 3=MWL, 4=Makkah)',
                valueText: `#${cfg.api.method}`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 2,
              })}
              {renderStepSubCard({
                tvId: 'api-school',
                stepKey: 'api.school',
                label: isHi ? 'अस्र मसलक (हनफ़ी / शाफ़ई)' : 'Asr school (Hanafi / Shafi)',
                valueText: cfg.api.school === '1' ? 'Hanafi' : 'Shafi',
                valueColor: 'text-[#eeb33b]',
                colIndex: 2,
              })}
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 5. ACTIVE NAMAZ SETTINGS (Includes Single Tick-Tick Volume Card) */}
        {/* ================================================================ */}
        {selPage === 'namaz' && (
          <div className="max-w-3xl flex flex-col gap-3">
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3 flex flex-col gap-2">
              <h3 className="font-extrabold text-[13.5px] text-white">
                {isHi ? 'सक्रिय नमाज़ की अवधि (मिनट)' : 'Active Namaz Duration (minutes)'}
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    ['fajr', 'Fajr', 'फ़ज्र'],
                    ['dhuhr', 'Dhuhr', 'ज़ोहर'],
                    ['asr', 'Asr', 'अस्र'],
                    ['maghrib', 'Maghrib', 'मग़रिब'],
                    ['isha', 'Isha', 'इशा'],
                    ['jumuah', "Jumu'ah", 'जुम्मा'],
                  ] as const
                ).map(([key, labelEn, labelHi], idx) => (
                  <div key={key}>
                    {renderStepSubCard({
                      tvId: `dur-${key}`,
                      stepKey: `dur.${key}`,
                      label: isHi
                        ? `${labelHi} सक्रिय अवधि (मिनट)`
                        : `${labelEn} active duration (minutes)`,
                      valueText: `${cfg.dur[key]}m`,
                      valueColor: 'text-[#eeb33b]',
                      colIndex: idx % 3,
                    })}
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3 flex flex-col gap-2">
              <h3 className="font-extrabold text-[13.5px] text-white">
                {isHi
                  ? 'टिक-टिक साउंड वॉल्यूम सेटिंग्स (Tick-Tick Volume %)'
                  : 'Tick-Tick Sound Volume Settings (%)'}
              </h3>
              <div className="grid grid-cols-3 gap-2.5">
                {(
                  [
                    ['fajr', 'Fajr Volume', 'फ़ज्र वॉल्यूम', DEFAULT_TICK_VOLUMES.fajr],
                    ['dhuhr', 'Dhuhr Volume', 'ज़ोहर वॉल्यूम', DEFAULT_TICK_VOLUMES.dhuhr],
                    ['asr', 'Asr Volume', 'अस्र वॉल्यूम', DEFAULT_TICK_VOLUMES.asr],
                    ['maghrib', 'Maghrib Volume', 'मग़रिब वॉल्यूम', DEFAULT_TICK_VOLUMES.maghrib],
                    ['isha', 'Isha Volume', 'इशा वॉल्यूम', DEFAULT_TICK_VOLUMES.isha],
                    ['jumuah', "Jumu'ah Volume", 'जुम्मा वॉल्यूम', DEFAULT_TICK_VOLUMES.jumuah],
                  ] as const
                ).map(([key, labelEn, labelHi, defVal], idx) => {
                  const curVal = cfg.tickVolumes?.[key] ?? defVal;
                  return (
                    <div key={key}>
                      {renderStepSubCard({
                        tvId: `namaz-tickvol-${key}`,
                        stepKey: `tickVolumes.${key}`,
                        label: isHi ? labelHi : labelEn,
                        valueText: `${curVal}%`,
                        valueColor: 'text-[#eeb33b]',
                        colIndex: idx % 3,
                      })}
                    </div>
                  );
                })}
              </div>
            </div>

            {(() => {
              const ramTick = normalizeRamadanMaghribAthanTickSettings(cfg.ram);
              return (
                <div
                  data-testid="tv-ramadan-maghrib-tick-card"
                  className="bg-[#052920] border border-[#eeb33b]/45 rounded-[10px] p-3 flex flex-col gap-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="font-extrabold text-[13.5px] text-[#eeb33b] leading-tight">
                        {isHi
                          ? 'रमज़ान मग़रिब अज़ान आख़िरी मिनट टिक-टिक अलर्ट'
                          : 'Ramadan Maghrib Athan Last-Minute Tick-Tick Alert'}
                      </h3>
                      <p className="text-[10px] text-[#b9d6cc] mt-0.5 leading-snug">
                        {isHi
                          ? 'रमज़ान में मग़रिब अज़ान से आख़िरी 60 सेकंड पहले अलग तेज़ आवाज़ में चलता है, ताकि दूर से भी साफ़ सुनाई दे (सामान्य वॉल्यूम से अलग)।'
                          : 'Independent volume for the final 60s before Maghrib Athan during Ramadan so worshippers hear clearly from a distance (separate from regular prayer volumes).'}
                      </p>
                    </div>
                    <span className="shrink-0 text-[9px] font-bold px-2 py-0.5 rounded bg-[#0c3f32] border border-[#eeb33b]/35 text-[#eeb33b]">
                      {isHi ? 'रमज़ान विशेष' : 'Separate Setting'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 items-stretch">
                    {renderStepSubCard({
                      tvId: 'ram-maghrib-tick-vol',
                      stepKey: 'ram.maghribAthanTickVolume',
                      label: isHi
                        ? 'मग़रिब अज़ान अलर्ट वॉल्यूम (%)'
                        : 'Ramadan Maghrib Athan Volume (%)',
                      valueText: ramTick.enabled
                        ? `${ramTick.volume}%`
                        : isHi
                        ? 'बंद'
                        : 'OFF',
                      valueColor: ramTick.enabled ? 'text-[#eeb33b]' : 'text-[#9cbab0]',
                      disabled: !ramTick.enabled,
                      colIndex: 0,
                      toggleProps: {
                        tvId: 'ram-maghrib-tick-toggle',
                        checked: ramTick.enabled,
                        onToggle: () => {
                          updateConfig((next) => {
                            const cur = normalizeRamadanMaghribAthanTickSettings(next.ram);
                            next.ram.maghribAthanTickEnabled = !cur.enabled;
                            if (next.ram.maghribAthanTickVolume === undefined) {
                              next.ram.maghribAthanTickVolume = cur.volume;
                            }
                            return next;
                          });
                        },
                      },
                    })}

                    <div className="bg-[#08352a] rounded-[7px] px-2.5 py-2 flex flex-col justify-between gap-1.5 min-w-0">
                      <span className="text-[9.5px] text-[#e1ece8] font-medium leading-[1.15]">
                        {isHi
                          ? 'दूरी के हिसाब से तुरंत प्रीसेट व टेस्ट'
                          : 'Distance Presets & Sound Test'}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        {[25, 50, 75, 100].map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            disabled={!ramTick.enabled}
                            onClick={() => {
                              updateConfig((next) => {
                                next.ram.maghribAthanTickEnabled = true;
                                next.ram.maghribAthanTickVolume = preset;
                                return next;
                              });
                              tvAudio.setTickVolumePercent(preset);
                              tvAudio.playTick();
                            }}
                            className={`px-2 py-1 rounded text-[10px] font-bold cursor-pointer transition ${
                              !ramTick.enabled
                                ? 'opacity-40 pointer-events-none bg-[#031d17] text-[#84a69b]'
                                : ramTick.volume === preset
                                ? 'bg-[#eeb33b] text-[#1c1400]'
                                : 'bg-[#031d17] hover:bg-[#12493b] text-[#e1ece8]'
                            }`}
                          >
                            {preset}%
                          </button>
                        ))}
                        <button
                          type="button"
                          data-tv-id="ram-maghrib-tick-test"
                          data-tv-col={1}
                          disabled={!ramTick.enabled || ramTick.volume <= 0}
                          onClick={() => {
                            setFocusedId('ram-maghrib-tick-test');
                            tvAudio.setTickVolumePercent(ramTick.volume);
                            tvAudio.playTick();
                          }}
                          className={`ml-auto px-2.5 py-1 rounded text-[10px] font-extrabold flex items-center gap-1 cursor-pointer transition ${
                            !ramTick.enabled || ramTick.volume <= 0
                              ? 'opacity-40 pointer-events-none bg-[#031d17] text-[#84a69b]'
                              : 'bg-[#1b614f] hover:bg-[#237a64] text-white'
                          } ${tvFocusClass('ram-maghrib-tick-test')}`}
                        >
                          <Volume2 className="w-3 h-3" />
                          <span>{isHi ? 'टेस्ट' : 'Test'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>
        )}

        {/* ================================================================ */}
        {/* 6. ANNOUNCEMENTS                                                 */}
        {/* ================================================================ */}
        {selPage === 'ann' && (
          <div className="max-w-3xl">
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3 flex flex-col gap-2">
              <div className="bg-[#08352a] rounded-[8px] px-2.5 py-2 flex items-center justify-between">
                <span className="text-[11.5px] font-bold text-white">
                  {isHi
                    ? 'नीचे चलने वाली मस्जिद सूचना पट्टी चालू करें'
                    : 'Enable bottom announcement ticker'}
                </span>
                {renderGoldSwitch(
                  'ann-enable-toggle',
                  cfg.annEnabled,
                  () => {
                    updateConfig((prev) => ({ ...prev, annEnabled: !prev.annEnabled }));
                  },
                  0
                )}
              </div>

              {renderStepSubCard({
                tvId: 'ann-speed',
                stepKey: 'annSpeed',
                label: isHi
                  ? 'नीचे सूचना चलने की गति (Bottom Notice Speed)'
                  : 'Bottom notice scroll speed (1–10)',
                valueText: `${normalizeAnnSpeed(cfg.annSpeed)}/10 (${
                  normalizeAnnSpeed(cfg.annSpeed) <= 3
                    ? isHi
                      ? 'धीमा'
                      : 'Slow'
                    : normalizeAnnSpeed(cfg.annSpeed) <= 6
                    ? isHi
                      ? 'सामान्य'
                      : 'Normal'
                    : isHi
                    ? 'तेज़'
                    : 'Fast'
                })`,
                valueColor: 'text-[#eeb33b]',
                colIndex: 0,
              })}

              <div
                data-tv-id="ann-text-input"
                data-tv-col={0}
                onClick={() => {
                  setFocusedId('ann-text-input');
                  if (activeKeyboardTarget !== 'ann-text-input') {
                    openKeyboardForTarget('ann-text-input', 1, 0);
                  }
                }}
                className={`bg-[#08352a] rounded-[8px] p-2 flex flex-col gap-1.5 cursor-pointer ${tvFocusClass(
                  'ann-text-input',
                  activeKeyboardTarget === 'ann-text-input'
                )}`}
              >
                <label className="text-[10px] font-medium text-[#e1ece8] flex items-center justify-between gap-2">
                  <span>{isHi ? 'मस्जिद ऐलान संदेश (Announcement message)' : 'Announcement message'}</span>
                  <span
                    onClick={(e) => {
                      e.stopPropagation();
                      setFocusedId('ann-text-input');
                      if (activeKeyboardTarget === 'ann-text-input') {
                        closeActiveKeyboard();
                      } else {
                        openKeyboardForTarget('ann-text-input', 1, 0);
                      }
                    }}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-bold transition ${
                      activeKeyboardTarget === 'ann-text-input'
                        ? 'bg-[#2FE6A1] text-[#031d17]'
                        : 'bg-[#12493b] text-[#eeb33b] hover:bg-[#1b614f]'
                    }`}
                  >
                    {activeKeyboardTarget === 'ann-text-input'
                      ? isHi
                        ? 'कर्सर और वाक्य एडिटर चालू (D-Pad + OK • बैक/Done)'
                        : 'Cursor & Sentence Editor Active (D-Pad + OK • Back/Done)'
                      : isHi
                      ? 'शब्द/वाक्य बदलने को रिमोट पर OK दबाएं'
                      : 'Press OK on Remote to Edit Words / Sentences'}
                  </span>
                </label>
                <textarea
                  ref={annTextareaRef}
                  aria-label="Announcement message"
                  tabIndex={isTvEnv ? -1 : undefined}
                  rows={2}
                  maxLength={400}
                  value={cfg.annText}
                  onFocus={(e) => {
                    setFocusedId('ann-text-input');
                    if (activeKeyboardTarget !== 'ann-text-input') {
                      openKeyboardForTarget('ann-text-input', 1, 0);
                    }
                    if (isTvEnv) e.currentTarget.blur();
                  }}
                  onSelect={(e) => {
                    const start = e.currentTarget.selectionStart ?? cfg.annText.length;
                    const end = e.currentTarget.selectionEnd ?? start;
                    setEditorSel(clampTextSelection(e.currentTarget.value, end, start, end));
                  }}
                  onChange={(e) => {
                    const val = e.target.value.slice(0, 400);
                    const start = e.target.selectionStart ?? val.length;
                    const end = e.target.selectionEnd ?? start;
                    setEditorSel(clampTextSelection(val, end, start, end));
                    updateConfigFastText((prev) => ({ ...prev, annText: val }));
                  }}
                  placeholder={
                    isHi
                      ? 'रिमोट पर OK दबाएं या छोटे शब्द लिखकर AI बटन दबाएं...'
                      : 'Press OK on remote to open editor, or write short notes for AI...'
                  }
                  className={
                    activeKeyboardTarget === 'ann-text-input'
                      ? 'sr-only'
                      : 'w-full bg-[#031d17] border border-[#124639] rounded-[6px] p-2 text-white font-medium focus:outline-none focus:border-[#eeb33b] resize-none text-[11.5px]'
                  }
                />

                {activeKeyboardTarget === 'ann-text-input' && (
                  <TvRemoteTextFieldEditor
                    targetId="ann-text-input"
                    value={cfg.annText}
                    selection={
                      editorSel.text === cfg.annText
                        ? editorSel
                        : clampTextSelection(cfg.annText, cfg.annText.length)
                    }
                    maxLength={400}
                    multiline
                    isHi={isHi}
                    kbMode={kbMode}
                    kbCaps={kbCaps}
                    kbRow={kbRow}
                    kbCol={kbCol}
                    rows={getAnnKeyboardRows(kbMode, kbCaps)}
                    onSelectKey={(rIdx, cIdx, keyVal) => {
                      setKbRow(rIdx);
                      setKbCol(cIdx);
                      applyRemoteKeyboardKey(keyVal);
                    }}
                    onJumpSentence={(sIdx) => {
                      const val = cfgRef.current.annText || '';
                      setEditorSel(
                        jumpToSentence(clampTextSelection(val, editorSelRef.current.cursor), sIdx, 'start')
                      );
                    }}
                    onPlaceCursor={(offset) => {
                      const val = cfgRef.current.annText || '';
                      setEditorSel(clampTextSelection(val, offset, offset, offset));
                    }}
                  />
                )}
              </div>

              {/* AI Announcement Assistant (Gemini 4 Hydrogen via server-side API) */}
              <div className="bg-[#08352a] border border-[#14584b] rounded-[8px] p-2 flex flex-col gap-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#eeb33b]" />
                    <span className="text-[10.5px] font-extrabold text-[#eeb33b]">
                      {isHi
                        ? 'AI ऐलान सहायक (1-क्लिक में लिखें, सुधारें या अनुवाद करें)'
                        : 'AI Announcement Assistant (Write, Fix or Translate)'}
                    </span>
                  </div>
                  {aiLoading && (
                    <span
                      data-testid="tv-ai-loading"
                      className="text-[9.5px] font-bold text-[#2FE6A1] animate-pulse"
                    >
                      {isHi ? 'AI लिख रहा है...' : 'AI writing...'}
                    </span>
                  )}
                </div>

                {aiError && (
                  <div
                    role="alert"
                    data-testid="tv-ai-error"
                    className="bg-[#3a1216] border border-[#f87171]/60 text-[#fecaca] rounded-[6px] px-2 py-1 text-[10px] flex items-center justify-between gap-2"
                  >
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 text-[#f87171] shrink-0" />
                      <span>{aiError}</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setAiError(null)}
                      className="text-[9.5px] font-bold underline text-white shrink-0 cursor-pointer"
                    >
                      {isHi ? 'बंद करें' : 'Dismiss'}
                    </button>
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      {
                        id: 'ann-ai-expand',
                        action: 'expand',
                        labelEn: 'Write / Expand',
                        labelHi: 'लिखें / विस्तार',
                      },
                      {
                        id: 'ann-ai-polish',
                        action: 'polish',
                        labelEn: 'Fix & Polish',
                        labelHi: 'सुधारें (Polish)',
                      },
                      {
                        id: 'ann-ai-hindi',
                        action: 'hindi',
                        labelEn: 'To Hindi',
                        labelHi: 'हिन्दी में करें',
                      },
                      {
                        id: 'ann-ai-english',
                        action: 'english',
                        labelEn: 'To English',
                        labelHi: 'अंग्रेज़ी में करें',
                      },
                      {
                        id: 'ann-ai-shorten',
                        action: 'shorten',
                        labelEn: 'Shorten',
                        labelHi: 'छोटा करें',
                      },
                      {
                        id: 'ann-ai-jumuah',
                        action: 'jumuah',
                        labelEn: "Jumu'ah Notice",
                        labelHi: 'जुम्मा ऐलान',
                      },
                    ] as const
                  ).map((item, idx) => {
                    const isBusyThis = aiLoading && aiActiveAction === item.action;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        data-tv-id={item.id}
                        data-tv-col={idx % 3}
                        aria-busy={isBusyThis}
                        onClick={async () => {
                          setFocusedId(item.id);
                          if (aiLoadingRef.current) return;
                          aiLoadingRef.current = true;
                          setAiLoading(true);
                          setAiActiveAction(item.action);
                          setAiError(null);
                          try {
                            const hijriInfo = computeHijriAndRamadan(new Date(), cfgRef.current.hijriOffset ?? 0);
                            const customUrl =
                              typeof localStorage !== 'undefined'
                                ? localStorage.getItem(SYNC_URL_STORAGE_KEY) || ''
                                : '';
                            const endpoint = resolveAnnouncementAiEndpoint(DEFAULT_CLOUD_SYNC_URL, customUrl);
                            const resp = await fetch(endpoint, {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({
                                action: item.action,
                                draftText: cfgRef.current.annText || '',
                                masjidName: cfgRef.current.masjid || 'Jama Masjid',
                                jumahAdhan: cfgRef.current.jumah?.adhan || '12:45',
                                jumahJamaat: cfgRef.current.jumah?.jamaat || '13:15',
                                hijriDate: hijriInfo.text,
                                appLanguage: cfgRef.current.language === 'hi' ? 'hi' : 'en',
                                maxLength: 400,
                              }),
                            });
                            const data = await resp.json().catch(() => ({}));
                            if (!resp.ok || !data?.ok || !data?.announcement) {
                              throw new Error(
                                data?.error ||
                                  (isHi
                                    ? 'AI ऐलान बनाने में समस्या आई।'
                                    : 'Unable to generate announcement right now.')
                              );
                            }
                            const prevDraft = cfgRef.current.annText || '';
                            const nextText = String(data.announcement).slice(0, 400);
                            setAiPrevText(prevDraft);
                            setAiVariants(Array.isArray(data.variants) ? data.variants : []);
                            setEditorSel(
                              clampTextSelection(nextText, nextText.length, nextText.length, nextText.length)
                            );
                            updateConfigFastText((prev) => ({ ...prev, annText: nextText }));
                            showToast(isHi ? 'AI ने ऐलान तैयार कर दिया!' : 'AI announcement ready!');
                          } catch (err: any) {
                            setAiError(
                              err?.message ||
                                (isHi ? 'AI अनुरोध विफल रहा।' : 'AI request failed. Please try again.')
                            );
                          } finally {
                            aiLoadingRef.current = false;
                            setAiLoading(false);
                            setAiActiveAction(null);
                          }
                        }}
                        className={`flex items-center justify-center gap-1 text-[10px] font-bold py-1.5 px-2 rounded-[6px] border cursor-pointer transition ${
                          isBusyThis
                            ? 'bg-[#12493b] border-[#2FE6A1] text-[#2FE6A1]'
                            : 'bg-[#04241c] hover:bg-[#12493b] border-[#196352] text-[#f3f7f4]'
                        } ${tvFocusClass(item.id)}`}
                      >
                        <Sparkles className="w-3 h-3 text-[#eeb33b] shrink-0" />
                        <span className="truncate">{isHi ? item.labelHi : item.labelEn}</span>
                      </button>
                    );
                  })}
                </div>

                {(aiPrevText !== null || aiVariants.length > 0) && (
                  <div className="grid grid-cols-3 gap-1.5 pt-0.5">
                    {aiPrevText !== null && (
                      <button
                        type="button"
                        data-tv-id="ann-ai-undo"
                        data-tv-col={0}
                        onClick={() => {
                          setFocusedId('ann-ai-undo');
                          const restored = aiPrevText;
                          setAiPrevText(null);
                          setAiVariants([]);
                          setEditorSel(
                            clampTextSelection(restored, restored.length, restored.length, restored.length)
                          );
                          updateConfigFastText((prev) => ({ ...prev, annText: restored }));
                          showToast(isHi ? 'पुराना ऐलान वापस आ गया!' : 'Reverted to previous draft!');
                        }}
                        className={`flex items-center justify-center gap-1 text-[9.5px] font-bold py-1 px-2 rounded-[6px] bg-[#1b3a32] hover:bg-[#254f44] border border-[#2d695a] text-[#fde68a] cursor-pointer transition ${tvFocusClass(
                          'ann-ai-undo'
                        )}`}
                      >
                        <RotateCcw className="w-3 h-3 shrink-0" />
                        <span>{isHi ? 'पिछला वापस लाएं' : 'Undo AI'}</span>
                      </button>
                    )}
                    {aiVariants.slice(0, 2).map((variantText, vIdx) => {
                      const varId = `ann-ai-var-${vIdx}`;
                      return (
                        <button
                          key={varId}
                          type="button"
                          data-tv-id={varId}
                          data-tv-col={aiPrevText !== null ? vIdx + 1 : vIdx}
                          onClick={() => {
                            setFocusedId(varId);
                            const nextText = variantText.slice(0, 400);
                            setEditorSel(
                              clampTextSelection(nextText, nextText.length, nextText.length, nextText.length)
                            );
                            updateConfigFastText((prev) => ({ ...prev, annText: nextText }));
                            showToast(isHi ? 'वैकल्पिक ऐलान लागू!' : 'Alternative draft applied!');
                          }}
                          title={variantText}
                          className={`text-left text-[9.5px] py-1 px-2 rounded-[6px] bg-[#04241c] hover:bg-[#12493b] border border-[#196352] text-[#cce6de] truncate cursor-pointer transition ${tvFocusClass(
                            varId
                          )}`}
                        >
                          {`${isHi ? 'विकल्प' : 'Alt'} ${vIdx + 1}: ${variantText}`}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="flex flex-col gap-1.5">
                <span className="text-[10px] font-medium text-[#9ab5ad]">
                  {isHi ? 'त्वरित रेडीमेड ऐलान (Quick Presets)' : 'Quick preset announcements'}
                </span>
                <div className="grid grid-cols-2 gap-1.5">
                  {[
                    'Welcome to our Masjid. Please maintain silence in the mosque.',
                    'Please switch off or silence mobile phones during prayer.',
                    'Please straighten the rows and fill all gaps in the rows.',
                    "Jumu'ah khutbah will begin promptly. Please be seated.",
                    '16/10/2026 – जुम्मा रूमाली + डब्बा: ₹3,144/- + 09/10/2026 तक कुल राशि: ₹1,36,997/- = कुल राशि: ₹1,40,141/-',
                    'Please place footwear responsibly on the shoe racks.',
                  ].map((preset, idx) => {
                    const presetId = `ann-preset-${idx}`;
                    return (
                      <button
                        key={preset}
                        type="button"
                        data-tv-id={presetId}
                        data-tv-col={idx % 2}
                        onClick={() => {
                          setFocusedId(presetId);
                          setEditorSel(clampTextSelection(preset, preset.length, preset.length, preset.length));
                          updateConfigFastText((prev) => ({ ...prev, annText: preset }));
                          showToast(isHi ? 'ऐलान अपडेट हो गया!' : 'Announcement updated!');
                        }}
                        className={`text-left text-[10px] leading-snug bg-[#08352a] hover:bg-[#12493b] p-2 rounded-[7px] text-[#e1ece8] cursor-pointer transition ${tvFocusClass(
                          presetId
                        )}`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================================================================ */}
        {/* 8. THEMES (TV DISPLAY VISUAL THEMES & CUSTOMIZATION)             */}
        {/* ================================================================ */}
        {selPage === 'themes' && (() => {
          const activeWeatherMeta =
            WEATHER_CONDITION_MODES.find((m) => m.id === themeOpts.weatherConditionMode) ||
            WEATHER_CONDITION_MODES[0];
          const activeParticleMeta =
            PARTICLE_MODES.find((m) => m.id === themeOpts.particleMode) ||
            PARTICLE_MODES[0];
          const activeClockMeta =
            CLOCK_FACE_MODES.find((m) => m.id === themeOpts.clockStyle) ||
            CLOCK_FACE_MODES[0];
          const activeAppleDialStyle: AppleWatchDialStyle =
            themeOpts.appleDialStyle === 'meridian-ivory' ? 'meridian-ivory' : 'apple-smoked';
          const activeAppleDialMeta =
            APPLE_WATCH_DIAL_MODES.find((m) => m.id === activeAppleDialStyle) ||
            APPLE_WATCH_DIAL_MODES[0];
          const opacitySteps = [65, 72, 78, 84, 90];

          const cycleWeatherMode = () => {
            const idx = WEATHER_CONDITION_MODES.findIndex((m) => m.id === themeOpts.weatherConditionMode);
            const next = WEATHER_CONDITION_MODES[(idx + 1) % WEATHER_CONDITION_MODES.length];
            handleThemeOptionsChange(
              (prev) => ({ ...prev, weatherEffectsEnabled: true, weatherConditionMode: next.id }),
              isHi ? `मौसम इफ़ेक्ट: ${next.labelHi}` : `Weather effect: ${next.label}`
            );
          };

          const cycleParticleMode = () => {
            const idx = PARTICLE_MODES.findIndex((m) => m.id === themeOpts.particleMode);
            const next = PARTICLE_MODES[(idx + 1) % PARTICLE_MODES.length];
            handleThemeOptionsChange(
              (prev) => ({ ...prev, particleMode: next.id }),
              isHi ? `पार्टिकल्स: ${next.labelHi}` : `Particles: ${next.label}`
            );
          };

          const cycleClockStyle = () => {
            if (selThemeSubmenu === 'themes-3') {
              const nextDial: AppleWatchDialStyle =
                activeAppleDialStyle === 'apple-smoked' ? 'meridian-ivory' : 'apple-smoked';
              saveAppleLiquidDialStyle(nextDial);
              const meta =
                APPLE_WATCH_DIAL_MODES.find((m) => m.id === nextDial) || APPLE_WATCH_DIAL_MODES[0];
              handleThemeOptionsChange(
                (prev) => ({ ...prev, appleDialStyle: nextDial }),
                isHi ? `वॉच डायल: ${meta.labelHi}` : `Watch dial: ${meta.label}`
              );
              return;
            }
            const idx = CLOCK_FACE_MODES.findIndex((m) => m.id === themeOpts.clockStyle);
            const next = CLOCK_FACE_MODES[(idx + 1) % CLOCK_FACE_MODES.length];
            handleThemeOptionsChange(
              (prev) => ({ ...prev, clockStyle: next.id }),
              isHi ? `घड़ी स्टाइल: ${next.labelHi}` : `Clock dial: ${next.label}`
            );
          };

          const cycleCardOpacity = () => {
            const idx = opacitySteps.findIndex((v) => v >= themeOpts.cardOpacity);
            const nextVal = opacitySteps[(idx + 1) % opacitySteps.length];
            handleThemeOptionsChange(
              (prev) => ({ ...prev, cardOpacity: nextVal }),
              isHi ? `कार्ड पारदर्शिता: ${nextVal}%` : `Card glass opacity: ${nextVal}%`
            );
          };

          const horizonPhaseOrder: readonly MasjidHorizonPhaseOverride[] = [
            'auto',
            ...MASJID_HORIZON_VARIANT_ORDER,
          ];
          const activeHorizonPhaseOverride: MasjidHorizonPhaseOverride =
            themeOpts.horizonPhaseOverride ?? 'auto';
          const cycleHorizonPhase = () => {
            const idx = horizonPhaseOrder.indexOf(activeHorizonPhaseOverride);
            const nextPhase = horizonPhaseOrder[(idx + 1) % horizonPhaseOrder.length];
            const phaseLabel =
              nextPhase === 'auto'
                ? isHi
                  ? 'ऑटो (5 वक़्त डायनामिक)'
                  : 'Auto (5-Phase Dynamic)'
                : isHi
                ? getMasjidHorizonSpec(nextPhase).hiLabel
                : getMasjidHorizonSpec(nextPhase).label;
            handleThemeOptionsChange(
              (prev) => ({
                ...prev,
                horizonPhaseOverride: nextPhase === 'auto' ? undefined : nextPhase,
              }),
              isHi ? `होराइज़न आसमान: ${phaseLabel}` : `Horizon sky phase: ${phaseLabel}`
            );
          };

          const theme5PhaseOrder: readonly Theme5DayPhaseOverride[] = [
            'auto',
            ...THEME5_DAY_PHASE_ORDER,
          ];
          const activeTheme5PhaseOverride: Theme5DayPhaseOverride =
            themeOpts.theme5PhaseOverride ?? 'auto';
          const cycleTheme5Phase = () => {
            const idx = theme5PhaseOrder.indexOf(activeTheme5PhaseOverride);
            const nextPhase = theme5PhaseOrder[(idx + 1) % theme5PhaseOrder.length];
            const phaseLabel =
              nextPhase === 'auto'
                ? isHi
                  ? 'ऑटो (फ़ज्र→रात)'
                  : 'Auto (Fajr→Night)'
                : isHi
                ? getTheme5PhaseSpec(nextPhase).labelHi
                : getTheme5PhaseSpec(nextPhase).label;
            handleThemeOptionsChange(
              (prev) => ({
                ...prev,
                theme5PhaseOverride: nextPhase === 'auto' ? undefined : nextPhase,
              }),
              isHi ? `थीम-5 समय फ़ेज़: ${phaseLabel}` : `Theme-5 time phase: ${phaseLabel}`
            );
          };

          const activeSubmenu = getTvThemeSubmenuById(selThemeSubmenu);
          const submenuThemes = activeSubmenu.themes;

          return (
            <div className="flex flex-col flex-1 min-h-0 gap-2.5">
              {/* Submenu Switcher Bar: Themes-1, Themes-2, Themes-3, Theme-4, Theme-5 (Synced with Left Sidebar Submenu & D-Pad Columns 0..4) */}
              <div
                data-testid="tv-themes-submenu-bar"
                role="tablist"
                aria-label={isHi ? 'थीम सबमेनू चुनें' : 'Select theme submenu'}
                className="grid grid-cols-5 gap-1.5 shrink-0"
              >
                {TV_THEME_SUBMENUS.map((sub, sIdx) => {
                  const isSubSelected = selThemeSubmenu === sub.id;
                  const tabTvId = `theme-submenu-tab-${sub.id}`;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      role="tab"
                      aria-selected={isSubSelected}
                      data-tv-id={tabTvId}
                      data-testid={tabTvId}
                      data-tv-col={sIdx}
                      onClick={() => {
                        setSelThemeSubmenu(sub.id);
                        setFocusedId(tabTvId);
                      }}
                      className={`rounded-[9px] px-2.5 py-2 border text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${
                        isSubSelected
                          ? 'bg-[#0b4335] border-[#eeb33b] shadow-md'
                          : 'bg-[#052920] border-[#124639] hover:bg-[#08352a]'
                      } ${tvFocusClass(tabTvId)}`}
                    >
                      <div className="flex items-center gap-1.5 min-w-0">
                        <Layers
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isSubSelected ? 'text-[#eeb33b]' : 'text-[#8fb2a7]'
                          }`}
                        />
                        <div className="min-w-0">
                          <div
                            className={`text-[11.5px] font-extrabold leading-tight truncate ${
                              isSubSelected ? 'text-[#eeb33b]' : 'text-white'
                            }`}
                          >
                            {sub.label}
                          </div>
                          <div className="text-[9px] text-[#9ab5ad] leading-tight mt-0.5 truncate">
                            {sub.themes.length > 0
                              ? isHi
                                ? `${sub.themes.length} उपलब्ध थीम्स`
                                : `${sub.themes.length} themes available`
                              : isHi
                              ? 'भविष्य के लिए खाली'
                              : 'Ready for future themes'}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`text-[9.5px] font-extrabold px-1.5 py-0.5 rounded tabular-nums shrink-0 ${
                          isSubSelected
                            ? 'bg-[#eeb33b] text-[#1c1400]'
                            : 'bg-[#08352a] text-[#9ab5ad]'
                        }`}
                      >
                        {sub.themes.length}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Theme-Specific Customization Options Bar (3x2 grid aligned to D-Pad columns 0/1/2) */}
              {submenuThemes.length > 0 && (
              <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2 shrink-0 flex flex-col gap-1.5">
                <div className="flex items-center justify-between px-0.5">
                  <span className="text-[10.5px] font-extrabold uppercase tracking-wider text-[#eeb33b] flex items-center gap-1.5">
                    <CloudRain className="w-3.5 h-3.5" />
                    <span>{isHi ? 'थीम और मौसम कस्टमाइज़ेशन (Theme Options)' : 'Theme & Atmosphere Customization'}</span>
                  </span>
                  <span className="text-[9.5px] text-[#8fb2a7] font-medium">
                    {isHi ? 'सभी थीम्स में एक जैसा मेन स्क्रीन लेआउट' : 'Consistent main screen layout across all themes'}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-1.5">
                  {/* Col 0, Row 1: Weather Effects Enable/Disable */}
                  <button
                    type="button"
                    data-tv-id="theme-opt-weather-toggle"
                    data-testid="theme-opt-weather-toggle"
                    data-tv-col={0}
                    aria-pressed={themeOpts.weatherEffectsEnabled}
                    onClick={() => {
                      setFocusedId('theme-opt-weather-toggle');
                      const nextOn = !themeOpts.weatherEffectsEnabled;
                      handleThemeOptionsChange(
                        (prev) => ({ ...prev, weatherEffectsEnabled: nextOn }),
                        nextOn
                          ? isHi
                            ? 'मौसम इफ़ेक्ट चालू किया गया'
                            : 'Weather effects enabled'
                          : isHi
                          ? 'मौसम इफ़ेक्ट बंद किया गया'
                          : 'Weather effects disabled'
                      );
                    }}
                    className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      themeOpts.weatherEffectsEnabled
                        ? 'bg-[#0b4335] border-[#eeb33b]/80'
                        : 'bg-[#073026] border-[#124639] hover:bg-[#093a2e]'
                    } ${tvFocusClass('theme-opt-weather-toggle')}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none">
                        {isHi ? 'मौसम इफ़ेक्ट' : 'Weather Effects'}
                      </div>
                      <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                        {themeOpts.weatherEffectsEnabled
                          ? isHi
                            ? 'चालू (Enabled)'
                            : 'Enabled'
                          : isHi
                          ? 'बंद (Disabled)'
                          : 'Disabled'}
                      </div>
                    </div>
                    <span
                      className={`w-7 h-4 rounded-full relative transition-colors shrink-0 ${
                        themeOpts.weatherEffectsEnabled ? 'bg-[#eeb33b]' : 'bg-[#174b3e]'
                      }`}
                    >
                      <span
                        className={`absolute top-0.5 w-3 h-3 rounded-full transition-all ${
                          themeOpts.weatherEffectsEnabled
                            ? 'right-0.5 bg-[#1c1400]'
                            : 'left-0.5 bg-[#8fb2a7]'
                        }`}
                      />
                    </span>
                  </button>

                  {/* Col 1, Row 1: Weather Condition Mode */}
                  <button
                    type="button"
                    data-tv-id="theme-opt-weather-mode"
                    data-testid="theme-opt-weather-mode"
                    data-tv-col={1}
                    onClick={() => {
                      setFocusedId('theme-opt-weather-mode');
                      cycleWeatherMode();
                    }}
                    className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${
                      themeOpts.weatherEffectsEnabled
                        ? 'bg-[#073026] border-[#1a5949] hover:bg-[#0a3c30]'
                        : 'bg-[#04231b] border-[#103b30] opacity-75 hover:opacity-100'
                    } ${tvFocusClass('theme-opt-weather-mode')}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none">
                        {isHi ? 'मौसम प्रकार (चुनें)' : 'Weather Condition'}
                      </div>
                      <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                        {activeWeatherMeta.icon}{' '}
                        {isHi ? activeWeatherMeta.labelHi : activeWeatherMeta.label}
                      </div>
                    </div>
                    <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">↻</span>
                  </button>

                  {/* Col 2, Row 1: Auto Prayer-Time Sky Theme (or Horizon Phase Selector on Theme-4, or Time-of-Day Phase Selector on Theme-5) */}
                  {selThemeSubmenu === 'themes-4' ? (
                    <button
                      type="button"
                      data-tv-id="theme-opt-auto-sky"
                      data-testid="theme-opt-auto-sky"
                      data-tv-col={2}
                      onClick={() => {
                        setFocusedId('theme-opt-auto-sky');
                        cycleHorizonPhase();
                      }}
                      className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${
                        activeHorizonPhaseOverride !== 'auto'
                          ? 'bg-[#0b4335] border-[#eeb33b]/80'
                          : 'bg-[#073026] border-[#124639] hover:bg-[#093a2e]'
                      } ${tvFocusClass('theme-opt-auto-sky')}`}
                    >
                      <div className="min-w-0">
                        <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none flex items-center gap-1">
                          <Sun className="w-2.5 h-2.5 text-[#eeb33b]" />
                          <span>{isHi ? 'होराइज़न आसमान' : 'Horizon Sky Phase'}</span>
                        </div>
                        <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                          {activeHorizonPhaseOverride === 'auto'
                            ? isHi
                              ? 'ऑटो (5 वक़्त)'
                              : 'Auto (5-Phase)'
                            : isHi
                            ? getMasjidHorizonSpec(activeHorizonPhaseOverride).hiLabel
                            : getMasjidHorizonSpec(activeHorizonPhaseOverride).label}
                        </div>
                      </div>
                      <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">↻</span>
                    </button>
                  ) : selThemeSubmenu === 'themes-5' ? (
                    <button
                      type="button"
                      data-tv-id="theme-opt-auto-sky"
                      data-testid="theme-opt-auto-sky"
                      data-tv-col={2}
                      onClick={() => {
                        setFocusedId('theme-opt-auto-sky');
                        cycleTheme5Phase();
                      }}
                      className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1.5 transition cursor-pointer ${
                        activeTheme5PhaseOverride !== 'auto'
                          ? 'bg-[#0b4335] border-[#eeb33b]/80'
                          : 'bg-[#073026] border-[#124639] hover:bg-[#093a2e]'
                      } ${tvFocusClass('theme-opt-auto-sky')}`}
                    >
                      <div className="min-w-0">
                        <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none flex items-center gap-1">
                          <Sun className="w-2.5 h-2.5 text-[#eeb33b]" />
                          <span>{isHi ? 'दिन का समय फ़ेज़' : 'Time-of-Day Ambience'}</span>
                        </div>
                        <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                          {activeTheme5PhaseOverride === 'auto'
                            ? isHi
                              ? 'ऑटो (नमाज़ समय)'
                              : 'Auto (Prayer Schedule)'
                            : `${getTheme5PhaseSpec(activeTheme5PhaseOverride).icon} ${
                                isHi
                                  ? getTheme5PhaseSpec(activeTheme5PhaseOverride).labelHi
                                  : getTheme5PhaseSpec(activeTheme5PhaseOverride).shortLabel
                              }`}
                        </div>
                      </div>
                      <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">↻</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      data-tv-id="theme-opt-auto-sky"
                      data-testid="theme-opt-auto-sky"
                      data-tv-col={2}
                      aria-pressed={themeOpts.autoTimeTheme}
                      onClick={() => {
                        setFocusedId('theme-opt-auto-sky');
                        const nextAuto = !themeOpts.autoTimeTheme;
                        handleThemeOptionsChange(
                          (prev) => ({ ...prev, autoTimeTheme: nextAuto }),
                          nextAuto
                            ? isHi
                              ? 'ऑटो नमाज़-समय थीम चालू की गई'
                              : 'Auto prayer-time sky enabled'
                            : isHi
                            ? 'ऑटो नमाज़-समय थीम बंद की गई'
                            : 'Auto prayer-time sky disabled'
                        );
                      }}
                      className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                        themeOpts.autoTimeTheme
                          ? 'bg-[#0b4335] border-[#eeb33b]/80'
                          : 'bg-[#073026] border-[#124639] hover:bg-[#093a2e]'
                      } ${tvFocusClass('theme-opt-auto-sky')}`}
                    >
                      <div className="min-w-0">
                        <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none flex items-center gap-1">
                          <Sun className="w-2.5 h-2.5 text-[#eeb33b]" />
                          <span>{isHi ? 'ऑटो नमाज़ थीम' : 'Auto Prayer Sky'}</span>
                        </div>
                        <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                          {themeOpts.autoTimeTheme
                            ? isHi
                              ? 'चालू (Fajr→Night)'
                              : 'On (Fajr→Night)'
                            : isHi
                            ? 'बंद (Manual)'
                            : 'Off (Manual)'}
                        </div>
                      </div>
                      <span
                        className={`w-7 h-4 rounded-full relative transition-colors shrink-0 ${
                          themeOpts.autoTimeTheme ? 'bg-[#eeb33b]' : 'bg-[#174b3e]'
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 w-3 h-3 rounded-full transition-all ${
                            themeOpts.autoTimeTheme
                              ? 'right-0.5 bg-[#1c1400]'
                              : 'left-0.5 bg-[#8fb2a7]'
                          }`}
                        />
                      </span>
                    </button>
                  )}

                  {/* Col 0, Row 2: Particle Overlay Style */}
                  <button
                    type="button"
                    data-tv-id="theme-opt-particles"
                    data-testid="theme-opt-particles"
                    data-tv-col={0}
                    onClick={() => {
                      setFocusedId('theme-opt-particles');
                      cycleParticleMode();
                    }}
                    className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1.5 bg-[#073026] border-[#124639] hover:bg-[#0a3c30] transition cursor-pointer ${tvFocusClass(
                      'theme-opt-particles'
                    )}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none">
                        {isHi ? 'पार्टिकल इफ़ेक्ट' : 'Ambient Particles'}
                      </div>
                      <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                        {isHi ? activeParticleMeta.labelHi : activeParticleMeta.label}
                      </div>
                    </div>
                    <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">↻</span>
                  </button>

                  {/* Col 1, Row 2: Clock Face Style (or Apple Smoked / Meridian Ivory Dial Toggle on Themes-3) */}
                  <button
                    type="button"
                    data-tv-id="theme-opt-clock"
                    data-testid="theme-opt-clock"
                    data-tv-col={1}
                    onClick={() => {
                      setFocusedId('theme-opt-clock');
                      cycleClockStyle();
                    }}
                    className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1.5 bg-[#073026] border-[#124639] hover:bg-[#0a3c30] transition cursor-pointer ${tvFocusClass(
                      'theme-opt-clock'
                    )}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none">
                        {selThemeSubmenu === 'themes-3'
                          ? isHi
                            ? 'एप्पल वॉच डायल'
                            : 'Watch Dial Style'
                          : isHi
                          ? 'एनालॉग घड़ी डायल'
                          : 'Analog Clock Dial'}
                      </div>
                      <div className="text-[11px] font-extrabold text-white mt-0.5 truncate">
                        {selThemeSubmenu === 'themes-3'
                          ? isHi
                            ? activeAppleDialMeta.labelHi
                            : activeAppleDialMeta.label
                          : isHi
                          ? activeClockMeta.labelHi
                          : activeClockMeta.label}
                      </div>
                    </div>
                    <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">↻</span>
                  </button>

                  {/* Col 2, Row 2: Card Glass Opacity */}
                  <button
                    type="button"
                    data-tv-id="theme-opt-opacity"
                    data-testid="theme-opt-opacity"
                    data-tv-col={2}
                    onClick={() => {
                      setFocusedId('theme-opt-opacity');
                      cycleCardOpacity();
                    }}
                    className={`rounded-[7px] px-2.5 py-1.5 border text-left flex items-center justify-between gap-1.5 bg-[#073026] border-[#124639] hover:bg-[#0a3c30] transition cursor-pointer ${tvFocusClass(
                      'theme-opt-opacity'
                    )}`}
                  >
                    <div className="min-w-0">
                      <div className="text-[9.5px] text-[#9ab5ad] font-semibold leading-none">
                        {isHi ? 'कार्ड ग्लास ओपेसिटी' : 'Card Glass Opacity'}
                      </div>
                      <div className="text-[11px] font-extrabold text-white mt-0.5 tabular-nums">
                        {themeOpts.cardOpacity}%
                      </div>
                    </div>
                    <span className="text-[9.5px] font-bold text-[#eeb33b] shrink-0">↻</span>
                  </button>
                </div>
                {selThemeSubmenu === 'themes-4' && onToggleTimeThemeDemo && (
                  <button
                    type="button"
                    data-tv-id="theme-opt-horizon-demo"
                    data-testid="theme-opt-horizon-demo"
                    data-tv-col={0}
                    onClick={() => {
                      setFocusedId('theme-opt-horizon-demo');
                      if (activeThemeId !== 'masjid_horizon') {
                        handleThemeChange('masjid_horizon');
                      }
                      onToggleTimeThemeDemo();
                    }}
                    className={`mt-2 w-full rounded-[7px] px-3 py-1.5 border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      isTimeThemeDemoActive
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#0b4335] border-[#eeb33b]/70 hover:bg-[#0e5242] text-white'
                    } ${tvFocusClass('theme-opt-horizon-demo')}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 text-[#eeb33b] shrink-0" />
                      <span className="text-[11px] font-extrabold truncate">
                        {isTimeThemeDemoActive
                          ? isHi
                            ? '⏹ टाइम थीम डेमो बंद करें (Fajr → Isha)'
                            : '⏹ Stop Time Theme Demo (Fajr → Isha)'
                          : isHi
                          ? '▶ टाइम थीम डेमो चलाएं (सभी 5 वक़्त देखें)'
                          : '▶ Start Time Theme Demo (Preview All 5 Prayer Times)'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#eeb33b] shrink-0">
                      {isTimeThemeDemoActive ? 'ON' : 'DEMO'}
                    </span>
                  </button>
                )}
                {selThemeSubmenu === 'themes-5' && onToggleTheme5Demo && (
                  <button
                    type="button"
                    data-tv-id="theme-opt-theme5-demo"
                    data-testid="theme-opt-theme5-demo"
                    data-tv-col={0}
                    onClick={() => {
                      setFocusedId('theme-opt-theme5-demo');
                      if (activeThemeId !== 'theme5_dynamic_glass') {
                        handleThemeChange('theme5_dynamic_glass');
                      }
                      onToggleTheme5Demo();
                    }}
                    className={`mt-2 w-full rounded-[7px] px-3 py-1.5 border text-left flex items-center justify-between gap-2 transition cursor-pointer ${
                      isTheme5DemoActive
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-[#0b4335] border-[#eeb33b]/70 hover:bg-[#0e5242] text-white'
                    } ${tvFocusClass('theme-opt-theme5-demo')}`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <Sparkles className="w-3.5 h-3.5 text-[#eeb33b] shrink-0" />
                      <span className="text-[11px] font-extrabold truncate">
                        {isTheme5DemoActive
                          ? isHi
                            ? '⏹ थीम-5 डेमो बंद करें (फ़ज्र → रात)'
                            : '⏹ Stop Theme-5 Demo (Fajr → Night)'
                          : isHi
                          ? '▶ थीम-5 डेमो चलाएं (फ़ज्र, सुबह, दोपहर, शाम, रात देखें)'
                          : '▶ Start Theme-5 Demo (Preview Fajr, Morning, Afternoon, Evening & Night)'}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-[#eeb33b] shrink-0">
                      {isTheme5DemoActive ? 'ON' : 'DEMO'}
                    </span>
                  </button>
                )}

                {onStartThemeDemo && (() => {
                  const selectedThemeMeta = getTvThemeById(activeThemeId);
                  return (
                  <div
                    data-testid="tv-settings-theme-demo-panel"
                    className="mt-2 rounded-[8px] px-2.5 py-2 border border-[#eeb33b]/55 bg-[#04231b] flex flex-wrap items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-[10.5px] font-extrabold text-[#eeb33b] leading-tight flex items-center gap-1.5 flex-wrap">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>
                          {isHi
                            ? 'थीम डेमो मोड:'
                            : 'Theme Demo:'}
                        </span>
                        <span className="px-1.5 py-[1px] rounded bg-[#0b3e31] border border-[#eeb33b]/40 text-white text-[9.5px] font-bold">
                          {isHi ? selectedThemeMeta.nameHi : selectedThemeMeta.name}
                        </span>
                      </div>
                      <div className="text-[9.5px] text-[#9ab5ad] leading-tight mt-0.5 truncate">
                        {isHi
                          ? 'इस थीम के मेन, काउंटडाउन व एक्टिव नमाज़ का अलग डेमो चलाएं या नीचे किसी भी कार्ड पर ▶ दबाएं'
                          : 'Play Main, Countdown & Active Namaz for this theme only, or click ▶ Demo on any card below'}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        data-tv-id="theme-demo-btn-play-theme"
                        data-testid="theme-demo-btn-play-theme"
                        data-tv-col={0}
                        onClick={() => {
                          setFocusedId('theme-demo-btn-play-theme');
                          onStartThemeDemo({
                            themeId: activeThemeId,
                            screen: 'main',
                            autoPlaying: true,
                            scope: 'single',
                          });
                        }}
                        className={`px-2.5 py-1 rounded-[6px] border text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap bg-emerald-500 border-emerald-300 hover:bg-emerald-400 text-slate-950 ${tvFocusClass(
                          'theme-demo-btn-play-theme'
                        )}`}
                      >
                        {isHi ? '▶ इस थीम का डेमो' : '▶ Play Theme'}
                      </button>
                      <button
                        type="button"
                        data-tv-id="theme-demo-btn-main"
                        data-testid="theme-demo-btn-main"
                        data-tv-col={1}
                        onClick={() => {
                          setFocusedId('theme-demo-btn-main');
                          onStartThemeDemo({
                            themeId: activeThemeId,
                            screen: 'main',
                            autoPlaying: false,
                            scope: 'single',
                          });
                        }}
                        className={`px-2 py-1 rounded-[6px] border text-[10px] font-bold transition cursor-pointer whitespace-nowrap bg-[#073026] border-[#1a5949] hover:bg-[#0c4a3a] text-white ${tvFocusClass(
                          'theme-demo-btn-main'
                        )}`}
                      >
                        {isHi ? 'मेन' : 'Main'}
                      </button>
                      <button
                        type="button"
                        data-tv-id="theme-demo-btn-countdown"
                        data-testid="theme-demo-btn-countdown"
                        data-tv-col={2}
                        onClick={() => {
                          setFocusedId('theme-demo-btn-countdown');
                          onStartThemeDemo({
                            themeId: activeThemeId,
                            screen: 'countdown',
                            autoPlaying: false,
                            scope: 'single',
                          });
                        }}
                        className={`px-2 py-1 rounded-[6px] border text-[10px] font-bold transition cursor-pointer whitespace-nowrap bg-[#073026] border-[#1a5949] hover:bg-[#0c4a3a] text-white ${tvFocusClass(
                          'theme-demo-btn-countdown'
                        )}`}
                      >
                        {isHi ? 'काउंटडाउन' : 'Countdown'}
                      </button>
                      <button
                        type="button"
                        data-tv-id="theme-demo-btn-active"
                        data-testid="theme-demo-btn-active"
                        data-tv-col={3}
                        onClick={() => {
                          setFocusedId('theme-demo-btn-active');
                          onStartThemeDemo({
                            themeId: activeThemeId,
                            screen: 'active',
                            autoPlaying: false,
                            scope: 'single',
                          });
                        }}
                        className={`px-2 py-1 rounded-[6px] border text-[10px] font-bold transition cursor-pointer whitespace-nowrap bg-[#073026] border-[#1a5949] hover:bg-[#0c4a3a] text-white ${tvFocusClass(
                          'theme-demo-btn-active'
                        )}`}
                      >
                        {isHi ? 'एक्टिव नमाज़' : 'Active Namaz'}
                      </button>
                      <button
                        type="button"
                        data-tv-id="theme-demo-btn-all"
                        data-testid="theme-demo-btn-all"
                        data-tv-col={4}
                        onClick={() => {
                          setFocusedId('theme-demo-btn-all');
                          onStartThemeDemo({
                            themeId: activeThemeId,
                            screen: 'main',
                            autoPlaying: true,
                            scope: 'all',
                          });
                        }}
                        className={`px-2.5 py-1 rounded-[6px] border text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap bg-[#eeb33b] border-[#f6c85f] hover:bg-[#f6c85f] text-[#141000] ${tvFocusClass(
                          'theme-demo-btn-all'
                        )}`}
                      >
                        {isHi ? '▶ सभी थीम डेमो' : '▶ All Themes'}
                      </button>
                      {isThemeDemoActive && onStopThemeDemo && (
                        <button
                          type="button"
                          data-tv-id="theme-demo-btn-stop"
                          data-testid="theme-demo-btn-stop"
                          data-tv-col={5}
                          onClick={() => {
                            setFocusedId('theme-demo-btn-stop');
                            onStopThemeDemo();
                          }}
                          className={`px-2 py-1 rounded-[6px] border text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap bg-red-900/70 border-red-400/70 hover:bg-red-800 text-red-100 ${tvFocusClass(
                            'theme-demo-btn-stop'
                          )}`}
                        >
                          {isHi ? '⏹ बंद करें' : '⏹ Stop'}
                        </button>
                      )}
                    </div>
                  </div>
                  );
                })()}
              </div>
              )}

              {/* Submenu Theme Gallery Grid OR Future-Ready Empty State */}
              {submenuThemes.length > 0 ? (
              <>
              <div
                data-testid={`tv-themes-gallery-${activeSubmenu.id}`}
                className="grid grid-cols-3 gap-2.5 pb-2 animate-buttery-fade"
              >
                {submenuThemes.map((theme, idx) => {
                  const isActive = !themeOpts.autoTimeTheme && activeThemeId === theme.id;
                  const tvId = `theme-${theme.id}`;
                  const exp = theme.exportedTheme;
                  const theme5EffectiveTimings =
                    theme.source === 'theme5-dynamic'
                      ? alAdhanTimings ||
                        getSyncAlAdhanData(
                          cfg.loc.lat,
                          cfg.loc.lng,
                          cfg.api.method,
                          cfg.api.school
                        ).timings
                      : null;
                  const theme5NowMin =
                    typeof currentNowMin === 'number' && Number.isFinite(currentNowMin)
                      ? currentNowMin
                      : getIstClockParts(new Date()).nowSec / 60;
                  const theme5SpecPreview =
                    theme.source === 'theme5-dynamic'
                      ? getTheme5PhaseSpec(
                          resolveTheme5DayPhase({
                            nowMin: theme5NowMin,
                            prayerTimings: theme5EffectiveTimings,
                            sunriseMin: toMin(cfg.sunrise),
                            override: activeTheme5PhaseOverride,
                          })
                        )
                      : null;
                  const apple = theme5SpecPreview
                    ? theme5SpecPreview.appleTheme
                    : theme.appleTheme ?? null;
                  const horizonSpecPreview =
                    theme.source === 'horizon-dynamic'
                      ? getMasjidHorizonSpec(
                          activeHorizonPhaseOverride === 'auto'
                            ? 'isha'
                            : activeHorizonPhaseOverride
                        )
                      : null;
                  const isWhiteDial = theme.defaultClockFace === 'pack-white';
                  const previewBarPrimary = apple
                    ? apple.isLight
                      ? 'rgba(17, 24, 39, 0.82)'
                      : 'rgba(255, 255, 255, 0.85)'
                    : 'rgba(255, 255, 255, 0.85)';
                  const previewBarMuted = apple
                    ? apple.isLight
                      ? 'rgba(17, 24, 39, 0.42)'
                      : 'rgba(255, 255, 255, 0.55)'
                    : 'rgba(255, 255, 255, 0.55)';
                  return (
                    <div
                      key={theme.id}
                      role="button"
                      tabIndex={0}
                      data-tv-id={tvId}
                      data-tv-col={idx % 3}
                      data-testid={`tv-theme-card-${theme.id}`}
                      aria-pressed={isActive}
                      onClick={() => {
                        setFocusedId(tvId);
                        handleThemeChange(theme.id);
                      }}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setFocusedId(tvId);
                          handleThemeChange(theme.id);
                        }
                      }}
                      className={`rounded-[10px] p-2 text-left flex flex-col justify-between border transition cursor-pointer overflow-hidden ${
                        isActive
                          ? 'bg-[#093d30] border-[#eeb33b] shadow-lg'
                          : 'bg-[#052920] border-[#124639] hover:bg-[#08352a]'
                      } ${tvFocusClass(tvId)}`}
                    >
                      {/* Authentic Miniature TV Display Preview */}
                      <div
                        style={{
                          background: apple ? apple.bg : theme.previewGradient,
                          borderColor: isActive
                            ? horizonSpecPreview
                              ? horizonSpecPreview.highlightBorder
                              : apple
                              ? apple.nextBorder
                              : theme.accentPrimary
                            : horizonSpecPreview
                            ? horizonSpecPreview.edgeBorder
                            : apple
                            ? apple.cardBorder
                            : theme.cardBorder,
                        }}
                        className="w-full h-[94px] rounded-[7px] border relative overflow-hidden p-1.5 flex flex-col justify-between shrink-0"
                      >
                        {/* Authentic Masjid Horizon Dynamic SVG OR Theme-5 Dynamic Glass OR Apple TV Glow OR Mini Sky Celestial & Marble Dome */}
                        {horizonSpecPreview ? (
                          <MasjidHorizonBackground spec={horizonSpecPreview} compact />
                        ) : theme5SpecPreview ? (
                          <Theme5DynamicBackground activePhase={theme5SpecPreview.phase} compact />
                        ) : theme.source === 'theme5-botanical-video' ? (
                          <Theme5BotanicalVideoBackground compact />
                        ) : theme.source === 'theme5-misty-canopy' ? (
                          <Theme5MistyCanopyBackground compact />
                        ) : theme.source === 'theme5-cold-fusion' ? (
                          <div
                            data-testid="cold-fusion-split-preview"
                            className="absolute inset-0 flex overflow-hidden pointer-events-none"
                          >
                            {/* Left half: Classic Dust (Fajr–Asr) */}
                            <div
                              className="relative w-1/2 h-full overflow-hidden"
                              style={{
                                background:
                                  'linear-gradient(160deg, #0b2219 0%, #163b2a 55%, #3d3317 100%)',
                              }}
                            >
                              <svg
                                viewBox="0 0 120 100"
                                preserveAspectRatio="xMidYMid slice"
                                aria-hidden="true"
                                className="absolute inset-0 w-full h-full opacity-85"
                              >
                                <circle cx="30" cy="24" r="9" fill="#eeb33b" opacity="0.88" />
                                <circle cx="34" cy="22" r="8" fill="#0f2b20" />
                                <path
                                  d="M0 100 L0 74 Q32 54 60 66 Q88 54 120 74 L120 100 Z"
                                  fill="#071912"
                                />
                                <path
                                  d="M42 74 Q60 44 78 74 Z"
                                  fill="#143a2a"
                                  stroke="#eeb33b"
                                  strokeOpacity="0.45"
                                  strokeWidth="1"
                                />
                                <circle cx="60" cy="48" r="1.8" fill="#eeb33b" />
                                <circle cx="18" cy="46" r="1.2" fill="#f7d373" opacity="0.85" />
                                <circle cx="94" cy="38" r="1.1" fill="#f7d373" opacity="0.7" />
                              </svg>
                            </div>

                            {/* Right half: Botanical Velvet (Maghrib–Isha) */}
                            <div className="relative w-1/2 h-full overflow-hidden">
                              <Theme5BotanicalVideoBackground compact />
                            </div>

                            {/* Gold-to-lime split seam */}
                            <div
                              aria-hidden="true"
                              className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] z-20"
                              style={{
                                background:
                                  'linear-gradient(180deg, rgba(238,179,59,0.9) 0%, rgba(139,201,30,0.9) 100%)',
                              }}
                            />
                            <span className="absolute bottom-[3px] left-[4px] z-30 px-1 py-[1px] rounded bg-black/80 text-[#f7d373] border border-[#eeb33b]/50 text-[6.5px] font-extrabold tracking-tight leading-none">
                              Fajr–Asr
                            </span>
                            <span className="absolute bottom-[3px] right-[4px] z-30 px-1 py-[1px] rounded bg-black/80 text-[#8BC91E] border border-[#8BC91E]/50 text-[6.5px] font-extrabold tracking-tight leading-none">
                              Maghrib–Isha
                            </span>
                          </div>
                        ) : apple ? (
                          <AppleTvBackground theme={apple} compact />
                        ) : exp ? (
                          <svg
                            viewBox="0 0 240 100"
                            preserveAspectRatio="xMidYMid slice"
                            aria-hidden="true"
                            className="absolute inset-0 w-full h-full pointer-events-none opacity-85"
                          >
                            {exp.showStars && (
                              <g opacity={exp.starsOpacity}>
                                <circle cx="28" cy="14" r="1" fill="#fff" />
                                <circle cx="64" cy="22" r="0.9" fill="#fff" />
                                <circle cx="118" cy="12" r="1.1" fill="#fff" />
                                <circle cx="195" cy="18" r="0.9" fill="#fff" />
                                <circle cx="218" cy="28" r="1" fill="#fff" />
                              </g>
                            )}
                            <circle
                              cx={exp.celestialType === 'dawn-sun' ? 120 : 178}
                              cy={
                                exp.celestialType === 'dawn-sun'
                                  ? 58
                                  : exp.celestialType === 'sunset-sun'
                                  ? 40
                                  : 20
                              }
                              r={exp.celestialType === 'dawn-sun' ? 24 : 9}
                              fill={exp.celestialPrimary}
                              opacity={exp.celestialType === 'dawn-sun' ? 0.45 : 0.9}
                            />
                            {theme.useSvgMosqueBackdrop &&
                              (isTheme1RedesignedMosque(theme.exportedId) ? (
                                <g opacity="0.72">
                                  {/* Distant horizon hills */}
                                  <path
                                    d="M 0 76 Q 48 66 96 72 Q 144 76 192 68 Q 220 66 240 74 L 240 82 L 0 82 Z"
                                    fill={exp.foliageColor}
                                    opacity="0.55"
                                  />
                                  {/* Outer & inner slender minarets */}
                                  {[44, 78, 162, 196].map((mx, idx) => {
                                    const outer = idx === 0 || idx === 3;
                                    const topY = outer ? 32 : 38;
                                    return (
                                      <g key={mx}>
                                        <rect
                                          x={mx - (outer ? 2.6 : 2)}
                                          y={topY + 6}
                                          width={outer ? 5.2 : 4}
                                          height={76 - (topY + 6)}
                                          fill={exp.marbleMid}
                                        />
                                        <rect
                                          x={mx - (outer ? 4 : 3)}
                                          y={topY + 18}
                                          width={outer ? 8 : 6}
                                          height="2.2"
                                          fill={exp.marbleLight}
                                        />
                                        <path
                                          d={`M ${mx - (outer ? 2.8 : 2.2)} ${topY + 6} Q ${mx} ${topY - 2} ${mx + (outer ? 2.8 : 2.2)} ${topY + 6} Z`}
                                          fill={exp.marbleLight}
                                        />
                                        <line
                                          x1={mx}
                                          y1={topY - 1}
                                          x2={mx}
                                          y2={topY - 5}
                                          stroke={exp.celestialPrimary}
                                          strokeWidth="1"
                                        />
                                      </g>
                                    );
                                  })}
                                  {/* Colonnade wings & main sanctuary */}
                                  <rect x="46" y="61" width="148" height="15" fill={exp.marbleDark} opacity="0.9" />
                                  <rect x="78" y="54" width="84" height="22" fill={exp.marbleMid} />
                                  <rect x="108" y="50" width="24" height="26" fill={exp.marbleLight} opacity="0.92" />
                                  {/* Flanking secondary domes */}
                                  {[94, 146].map((dx) => (
                                    <path
                                      key={dx}
                                      d={`M ${dx - 8} 54 C ${dx - 9} 47, ${dx - 4} 43, ${dx} 40 C ${dx + 4} 43, ${dx + 9} 47, ${dx + 8} 54 Z`}
                                      fill={exp.marbleLight}
                                    />
                                  ))}
                                  {/* Grand central bulbous dome & finial */}
                                  <rect x="105" y="45" width="30" height="7" fill={exp.marbleMid} />
                                  <path
                                    d="M 105 46 C 102 36, 111 29, 120 24 C 129 29, 138 36, 135 46 Z"
                                    fill={exp.marbleLight}
                                  />
                                  <line
                                    x1="120"
                                    y1="24"
                                    x2="120"
                                    y2="17"
                                    stroke={exp.celestialPrimary}
                                    strokeWidth="1.2"
                                  />
                                  {/* Warm glowing sanctuary arches */}
                                  {[92, 104, 120, 136, 148].map((ax) => (
                                    <path
                                      key={ax}
                                      d={`M ${ax - (ax === 120 ? 5.5 : 3)} 76 L ${ax - (ax === 120 ? 5.5 : 3)} ${ax === 120 ? 64 : 68} Q ${ax} ${ax === 120 ? 57 : 63} ${ax + (ax === 120 ? 5.5 : 3)} ${ax === 120 ? 64 : 68} L ${ax + (ax === 120 ? 5.5 : 3)} 76 Z`}
                                      fill={exp.archGlowStops[0]}
                                      opacity="0.88"
                                    />
                                  ))}
                                  {/* Grounded marble terrace, forecourt & reflecting pool shimmer */}
                                  <rect x="32" y="75" width="176" height="3.5" fill={exp.marbleMid} />
                                  <rect x="0" y="78" width="240" height="22" fill={exp.groundTopColor} />
                                  <polygon
                                    points="100,78 140,78 158,100 82,100"
                                    fill={exp.archGlowStops[1]}
                                    opacity="0.22"
                                  />
                                </g>
                              ) : (
                                <g opacity="0.62">
                                  <rect x="84" y="56" width="72" height="24" fill={exp.marbleMid} />
                                  <path
                                    d="M 108 56 C 106 44, 113 36, 120 31 C 127 36, 134 44, 132 56 Z"
                                    fill={exp.marbleLight}
                                  />
                                  <rect x="0" y="78" width="240" height="22" fill={exp.groundTopColor} />
                                </g>
                              ))}
                          </svg>
                        ) : null}

                        {/* Subtle ambient particles inside preview */}
                        {!apple && (
                          <>
                            <span
                              style={{ backgroundColor: theme.accentSoft }}
                              className="absolute top-2.5 right-6 w-1.5 h-1.5 rounded-full opacity-55 pointer-events-none"
                            />
                            <span
                              style={{ backgroundColor: theme.accentPrimary }}
                              className="absolute top-6 left-10 w-1 h-1 rounded-full opacity-50 pointer-events-none"
                            />
                          </>
                        )}

                        {/* Mini Header Bar */}
                        <div className="flex items-center justify-between gap-1 relative z-10">
                          <div className="flex items-center gap-1 min-w-0">
                            <span
                              style={{
                                backgroundColor: horizonSpecPreview
                                  ? horizonSpecPreview.cardPalette.accentColor
                                  : theme.accentPrimary,
                              }}
                              className="w-2 h-2 rounded-full shrink-0"
                            />
                            <div className="flex flex-col min-w-0">
                              <span
                                style={{ backgroundColor: previewBarPrimary }}
                                className="h-[3.5px] w-14 rounded-sm block"
                              />
                              <span
                                style={{
                                  backgroundColor: horizonSpecPreview
                                    ? horizonSpecPreview.cardPalette.accentColor
                                    : theme.accentPrimary,
                                }}
                                className="h-[2.5px] w-9 rounded-sm mt-[2px] opacity-90 block"
                              />
                            </div>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span
                              style={{
                                backgroundColor: apple
                                  ? apple.cardBg
                                  : horizonSpecPreview
                                  ? 'transparent'
                                  : `rgba(${theme.cardRgb}, 0.85)`,
                                backgroundImage: horizonSpecPreview
                                  ? horizonSpecPreview.glassBackground
                                  : undefined,
                                borderColor: apple
                                  ? apple.cardBorder
                                  : horizonSpecPreview
                                  ? horizonSpecPreview.edgeBorder
                                  : theme.cardBorder,
                              }}
                              className="h-2.5 w-6 rounded-[3px] border block"
                            />
                            <span
                              style={{
                                backgroundColor: apple
                                  ? apple.cardBg
                                  : horizonSpecPreview
                                  ? 'transparent'
                                  : `rgba(${theme.cardRgb}, 0.85)`,
                                backgroundImage: horizonSpecPreview
                                  ? horizonSpecPreview.glassBackground
                                  : undefined,
                                borderColor: apple
                                  ? apple.cardBorder
                                  : horizonSpecPreview
                                  ? horizonSpecPreview.edgeBorder
                                  : theme.cardBorder,
                              }}
                              className="h-2.5 w-6 rounded-[3px] border block"
                            />
                          </div>
                        </div>

                        {/* Mini Middle Row: Left Jumu'ah + Center Clock + Right Active/Sehri */}
                        <div className="grid grid-cols-12 gap-1 items-stretch h-[38px] relative z-10">
                          <div
                            style={{
                              backgroundColor: apple
                                ? apple.cardBg
                                : horizonSpecPreview
                                ? 'transparent'
                                : `rgba(${theme.cardRgb}, 0.80)`,
                              backgroundImage: horizonSpecPreview
                                ? horizonSpecPreview.glassBackground
                                : undefined,
                              borderColor: apple
                                ? apple.cardBorder
                                : horizonSpecPreview
                                ? horizonSpecPreview.edgeBorder
                                : theme.cardBorder,
                            }}
                            className="col-span-3 rounded-[4px] border p-1 flex flex-col justify-between"
                          >
                            <span
                              style={{ backgroundColor: apple ? apple.accentEmerald : previewBarPrimary }}
                              className="h-[2.5px] w-full rounded-sm block"
                            />
                            <span
                              style={{
                                backgroundColor: horizonSpecPreview
                                  ? horizonSpecPreview.cardPalette.accentColor
                                  : theme.accentPrimary,
                              }}
                              className="h-[3.5px] w-4/5 rounded-sm block"
                            />
                            <span
                              style={{ backgroundColor: previewBarMuted }}
                              className="h-[2.5px] w-3/5 rounded-sm block"
                            />
                          </div>

                          <div
                            style={{
                              backgroundColor: apple
                                ? apple.centerBg
                                : horizonSpecPreview
                                ? 'transparent'
                                : `rgba(${theme.cardRgb}, 0.82)`,
                              backgroundImage: horizonSpecPreview
                                ? horizonSpecPreview.glassBackground
                                : undefined,
                              borderColor: apple
                                ? apple.centerBorder
                                : horizonSpecPreview
                                ? horizonSpecPreview.edgeBorder
                                : theme.cardBorder,
                              borderTopLeftRadius: theme.liquidGlassTheme ? '19px' : '5px',
                              borderBottomLeftRadius: theme.liquidGlassTheme ? '19px' : '5px',
                              borderTopRightRadius: '5px',
                              borderBottomRightRadius: '5px',
                            }}
                            className="col-span-6 border px-1.5 py-0.5 flex items-center justify-between gap-1.5"
                          >
                            {/* Mini Analog Clock Dial (Apple Smoked / Meridian Ivory for Themes-3, Pure White for Theme-4 & pack, Gold for Gold Dust) */}
                            <div
                              style={{
                                background: theme.liquidGlassTheme
                                  ? activeAppleDialStyle === 'meridian-ivory'
                                    ? '#F7F4EC'
                                    : '#121821'
                                  : isWhiteDial
                                  ? '#ffffff'
                                  : `radial-gradient(circle, ${theme.clock.dialInner} 0%, ${theme.clock.dialOuter} 100%)`,
                                borderColor: theme.liquidGlassTheme
                                  ? activeAppleDialStyle === 'meridian-ivory'
                                    ? 'rgba(15, 23, 42, 0.18)'
                                    : 'rgba(255, 255, 255, 0.22)'
                                  : isWhiteDial
                                  ? '#cbd5e1'
                                  : theme.clock.outerBorder,
                              }}
                              className="w-6 h-6 rounded-full border relative shrink-0 flex items-center justify-center"
                            >
                              <span
                                style={{
                                  backgroundColor: theme.liquidGlassTheme
                                    ? activeAppleDialStyle === 'meridian-ivory'
                                      ? '#111827'
                                      : '#F8FAFC'
                                    : isWhiteDial
                                    ? '#0f172a'
                                    : theme.clock.hands,
                                }}
                                className="w-[1.5px] h-2 rounded-full origin-bottom -translate-y-0.5 rotate-12 block"
                              />
                              <span
                                style={{
                                  backgroundColor: theme.liquidGlassTheme
                                    ? '#FF7A00'
                                    : isWhiteDial
                                    ? '#0f172a'
                                    : theme.clock.centerOuter,
                                }}
                                className="w-1 h-1 rounded-full absolute"
                              />
                            </div>
                            {theme.liquidGlassTheme && (
                              <span
                                style={{
                                  background: `linear-gradient(180deg, transparent 0%, ${theme.liquidGlassTheme.centerBorder} 50%, transparent 100%)`,
                                }}
                                className="w-[1px] h-5 shrink-0 block"
                              />
                            )}
                            <div className="flex-1 flex flex-col items-center justify-center gap-1 min-w-0">
                              <span
                                style={{ backgroundColor: previewBarPrimary }}
                                className="h-[4px] w-10 rounded-sm block"
                              />
                              <span
                                style={{
                                  backgroundColor: horizonSpecPreview
                                    ? horizonSpecPreview.cardPalette.accentColor
                                    : theme.accentPrimary,
                                }}
                                className="h-[3px] w-12 rounded-sm block"
                              />
                              <span
                                style={{
                                  backgroundColor: horizonSpecPreview
                                    ? horizonSpecPreview.cardPalette.accentColor
                                    : theme.accentPrimary,
                                }}
                                className="h-[4.5px] w-14 rounded-sm block"
                              />
                            </div>
                          </div>

                          <div
                            style={{
                              backgroundColor: theme.liquidGlassTheme
                                ? theme.liquidGlassTheme.cardBg
                                : apple
                                ? apple.activeBg
                                : horizonSpecPreview
                                ? 'transparent'
                                : `rgba(${theme.cardRgb}, 0.80)`,
                              backgroundImage: horizonSpecPreview
                                ? horizonSpecPreview.glassBackground
                                : undefined,
                              borderColor: theme.liquidGlassTheme
                                ? theme.liquidGlassTheme.cardBorder
                                : apple
                                ? apple.activeBorder
                                : horizonSpecPreview
                                ? horizonSpecPreview.edgeBorder
                                : theme.sehriCardBorder,
                            }}
                            className="col-span-3 rounded-[4px] border p-1 flex flex-col justify-between"
                          >
                            <span
                              style={{
                                backgroundColor: theme.liquidGlassTheme
                                  ? theme.liquidGlassTheme.accentGold
                                  : apple
                                  ? apple.accentEmerald
                                  : horizonSpecPreview
                                  ? horizonSpecPreview.cardPalette.accentColor
                                  : theme.accentPrimary,
                              }}
                              className="h-[2.5px] w-full rounded-sm block"
                            />
                            <span
                              style={{ backgroundColor: previewBarPrimary }}
                              className="h-[3.5px] w-4/5 rounded-sm block"
                            />
                            <span
                              style={{
                                backgroundColor: horizonSpecPreview
                                  ? horizonSpecPreview.highlightAccent
                                  : theme.accentSoft,
                              }}
                              className="h-[3.5px] w-4/5 rounded-sm block"
                            />
                          </div>
                        </div>

                        {/* Mini Bottom Row: 5 Prayer Cards with highlighted CURRENT + NEXT cards */}
                        <div className="grid grid-cols-5 gap-1 h-[24px] relative z-10">
                          {[0, 1, 2, 3, 4].map((slot) => {
                            const isCurPreview = apple && slot === 1;
                            const isNextPreview = slot === 2;
                            return (
                              <div
                                key={slot}
                                style={{
                                  backgroundColor: apple
                                    ? isNextPreview
                                      ? apple.nextBg
                                      : isCurPreview
                                      ? apple.activeBg
                                      : apple.cardBg
                                    : horizonSpecPreview
                                    ? 'transparent'
                                    : isNextPreview
                                    ? `rgba(${theme.nextCardRgb}, 0.92)`
                                    : `rgba(${theme.cardRgb}, 0.82)`,
                                  backgroundImage: horizonSpecPreview
                                    ? isNextPreview
                                      ? horizonSpecPreview.highlightBackground
                                      : horizonSpecPreview.glassBackground
                                    : undefined,
                                  borderColor: apple
                                    ? isNextPreview
                                      ? apple.nextBorder
                                      : isCurPreview
                                      ? apple.activeBorder
                                      : apple.cardBorder
                                    : horizonSpecPreview
                                    ? isNextPreview
                                      ? horizonSpecPreview.highlightBorder
                                      : horizonSpecPreview.edgeBorder
                                    : isNextPreview
                                    ? theme.nextCardBorder
                                    : theme.cardBorder,
                                }}
                                className="rounded-[3px] border p-[2.5px] flex flex-col items-center justify-between"
                              >
                                <span
                                  style={{
                                    backgroundColor: isNextPreview
                                      ? horizonSpecPreview
                                        ? horizonSpecPreview.highlightAccent
                                        : theme.accentPrimary
                                      : previewBarPrimary,
                                  }}
                                  className="h-[2.5px] w-5 rounded-sm block"
                                />
                                <span
                                  style={{ backgroundColor: previewBarMuted }}
                                  className="h-[2.5px] w-6 rounded-sm block"
                                />
                                <span
                                  style={{
                                    backgroundColor: isNextPreview
                                      ? horizonSpecPreview
                                        ? horizonSpecPreview.highlightAccent
                                        : theme.accentPrimary
                                      : previewBarPrimary,
                                  }}
                                  className="h-[2.5px] w-6 rounded-sm block"
                                />
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* Theme Name, Status & Palette Swatches */}
                      <div className="pt-1.5 px-0.5 flex flex-col gap-1 flex-1 justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="text-[12px] font-extrabold text-white leading-tight truncate">
                              {isHi ? theme.nameHi : theme.name}
                            </span>
                            {isActive ? (
                              <span className="inline-flex items-center gap-0.5 text-[9.5px] font-bold text-[#eeb33b] shrink-0">
                                <Check className="w-3 h-3 stroke-[2.8]" />
                                <span>{isHi ? 'सक्रिय' : 'Active'}</span>
                              </span>
                            ) : theme.isDefault ? (
                              <span className="text-[9px] font-semibold text-[#9ab5ad] shrink-0">
                                {isHi ? 'डिफ़ॉल्ट' : 'Default'}
                              </span>
                            ) : null}
                          </div>
                          <p className="text-[9.5px] text-[#a7c2b9] leading-snug mt-0.5 line-clamp-2">
                            {isHi ? `${theme.name} — ${theme.tagline}` : theme.tagline}
                          </p>
                          {theme.id === MISTY_CANOPY_THEME_ID && (() => {
                            const curOpt = MISTY_CANOPY_LAYOUT_OPTIONS.find(
                              (o) => o.id === currentMistyLayout
                            );
                            const curLabel = isHi
                              ? curOpt?.labelHi ?? 'कैनोपी डॉक'
                              : curOpt?.label ?? 'Canopy Dock';
                            return (
                              <p
                                data-testid="settings-misty-card-summary"
                                className="text-[8.5px] font-bold text-[#7CE8C6] mt-0.5 truncate"
                              >
                                {isHi
                                  ? `${MISTY_CANOPY_LAYOUT_OPTIONS.length} लेआउट · ${curLabel}`
                                  : `${MISTY_CANOPY_LAYOUT_OPTIONS.length} layouts · ${curLabel}`}
                              </p>
                            );
                          })()}
                        </div>

                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                          <div className="flex items-center gap-1.5 min-w-0">
                            {theme.swatches.map((hex, sIdx) => (
                              <span
                                key={sIdx}
                                style={{ backgroundColor: hex }}
                                className="w-2.5 h-2.5 rounded-full border border-white/25 inline-block shrink-0"
                              />
                            ))}
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {onStartThemeDemo && (
                              <button
                                type="button"
                                data-testid={`theme-card-demo-btn-${theme.id}`}
                                title={
                                  isHi
                                    ? `${theme.nameHi} का मेन, काउंटडाउन व एक्टिव नमाज़ डेमो देखें`
                                    : `Demo ${theme.name}: Main → Countdown → Active Namaz`
                                }
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onStartThemeDemo({
                                    themeId: theme.id,
                                    screen: 'main',
                                    autoPlaying: true,
                                    scope: 'single',
                                  });
                                }}
                                className="px-1.5 py-[2px] rounded bg-[#0c4a3a] hover:bg-[#eeb33b] hover:text-[#141000] border border-[#237560] hover:border-[#f6c85f] text-[#d6f5ec] text-[8.5px] font-extrabold leading-none transition cursor-pointer whitespace-nowrap"
                              >
                                {isHi ? '▶ डेमो' : '▶ Demo'}
                              </button>
                            )}
                            <span className="text-[9px] font-semibold text-[#8fb2a7]">
                              {isActive
                                ? isHi
                                  ? 'चयनित'
                                  : 'Selected'
                                : isHi
                                ? 'चुनें'
                                : 'Apply'}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
              {activeSubmenu.id === 'themes-5' && (() => {
                const total = MISTY_CANOPY_LAYOUT_OPTIONS.length;
                const canopyCount = MISTY_CANOPY_LAYOUT_OPTIONS.filter(
                  (o) => o.group !== 'material' && o.group !== 'apple'
                ).length;
                const materialCount = MISTY_CANOPY_LAYOUT_OPTIONS.filter(
                  (o) => o.group === 'material'
                ).length;
                const appleCount = MISTY_CANOPY_LAYOUT_OPTIONS.filter(
                  (o) => o.group === 'apple'
                ).length;
                const visibleOptions =
                  settingsMistyFilter === 'all'
                    ? MISTY_CANOPY_LAYOUT_OPTIONS
                    : settingsMistyFilter === 'material'
                    ? MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'material')
                    : settingsMistyFilter === 'apple'
                    ? MISTY_CANOPY_LAYOUT_OPTIONS.filter((o) => o.group === 'apple')
                    : MISTY_CANOPY_LAYOUT_OPTIONS.filter(
                        (o) => o.group !== 'material' && o.group !== 'apple'
                      );
                const curIdx = Math.max(
                  0,
                  MISTY_CANOPY_LAYOUT_OPTIONS.findIndex((o) => o.id === currentMistyLayout)
                );
                const curOpt = MISTY_CANOPY_LAYOUT_OPTIONS[curIdx] ?? MISTY_CANOPY_LAYOUT_OPTIONS[0];
                const stepLayout = (delta: number) => {
                  const nextOpt =
                    MISTY_CANOPY_LAYOUT_OPTIONS[(curIdx + delta + total) % total];
                  if (nextOpt) applyMistyCanopyLayout(nextOpt.id);
                };
                return (
                  <div
                    data-testid="settings-misty-layouts-panel"
                    className="mt-2 rounded-[10px] border border-[#1a5646] bg-[#04231b]/95 p-2.5 flex flex-col gap-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <Layers className="w-3.5 h-3.5 text-[#eeb33b] shrink-0" />
                          <span className="text-[11px] font-extrabold text-white tracking-tight">
                            {isHi
                              ? `मिस्टी कैनोपी लेआउट (${total})`
                              : `Misty Canopy Layouts (${total})`}
                          </span>
                          <span className="text-[9.5px] font-bold text-[#7CE8C6] tabular-nums">
                            {curIdx + 1}/{total} · {isHi ? curOpt.labelHi : curOpt.label}
                          </span>
                        </div>
                        <p className="text-[9px] text-[#9ab5ad] truncate mt-0.5">
                          {isHi
                            ? 'सभी 64 लेआउट में सहरी-इफ़्तार और बड़े अज़ान/जमाअत टाइम शामिल हैं — चुनने पर मिस्टी कैनोपी लागू हो जाएगा।'
                            : 'All 64 layouts include Sehri/Iftar & larger Adhan/Jama\'at times — picking any layout applies Misty Canopy.'}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          data-tv-id="settings-misty-layout-prev"
                          data-testid="settings-misty-layout-prev"
                          data-tv-col={0}
                          onClick={() => {
                            setFocusedId('settings-misty-layout-prev');
                            stepLayout(-1);
                          }}
                          className={`px-2 py-0.5 rounded bg-[#08352a] hover:bg-[#0e5242] border border-[#1f6250] text-white text-[10px] font-bold cursor-pointer ${tvFocusClass(
                            'settings-misty-layout-prev'
                          )}`}
                          aria-label="Previous Misty Canopy layout"
                        >
                          ◀
                        </button>
                        <button
                          type="button"
                          data-tv-id="settings-misty-layout-next"
                          data-testid="settings-misty-layout-next"
                          data-tv-col={1}
                          onClick={() => {
                            setFocusedId('settings-misty-layout-next');
                            stepLayout(1);
                          }}
                          className={`px-2 py-0.5 rounded bg-[#08352a] hover:bg-[#0e5242] border border-[#1f6250] text-white text-[10px] font-bold cursor-pointer ${tvFocusClass(
                            'settings-misty-layout-next'
                          )}`}
                          aria-label="Next Misty Canopy layout"
                        >
                          ▶
                        </button>
                      </div>
                    </div>

                    <div
                      className="flex flex-wrap items-center gap-1.5"
                      role="tablist"
                      aria-label="Misty Canopy layout categories"
                    >
                      {(
                        [
                          { id: 'all', label: isHi ? `सभी (${total})` : `All (${total})` },
                          { id: 'canopy', label: isHi ? `कैनोपी (${canopyCount})` : `Canopy (${canopyCount})` },
                          { id: 'material', label: `Material UI (${materialCount})` },
                          { id: 'apple', label: `Apple UI (${appleCount})` },
                        ] as const
                      ).map((tab, tIdx) => {
                        const active = settingsMistyFilter === tab.id;
                        const tvId = `settings-misty-filter-${tab.id}`;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            role="tab"
                            aria-selected={active}
                            data-tv-id={tvId}
                            data-testid={`settings-misty-layout-filter-${tab.id}`}
                            data-tv-col={tIdx}
                            onClick={() => {
                              setFocusedId(tvId);
                              setSettingsMistyFilter(tab.id);
                            }}
                            className={`px-2.5 py-1 rounded-[6px] border text-[10px] font-extrabold transition cursor-pointer whitespace-nowrap ${
                              active
                                ? 'bg-[#eeb33b] border-[#f6c85f] text-[#141000]'
                                : 'bg-[#073026] border-[#185243] text-[#c7e0d8] hover:bg-[#0c4537]'
                            } ${tvFocusClass(tvId)}`}
                          >
                            {tab.label}
                          </button>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-4 gap-1.5 max-h-[188px] overflow-y-auto pr-1">
                      {visibleOptions.map((opt, lIdx) => {
                        const globalIdx = MISTY_CANOPY_LAYOUT_OPTIONS.findIndex(
                          (o) => o.id === opt.id
                        );
                        const isSelected =
                          activeThemeId === MISTY_CANOPY_THEME_ID &&
                          currentMistyLayout === opt.id;
                        const isCurrentVariant = currentMistyLayout === opt.id;
                        const tvId = `settings-misty-layout-${opt.id}`;
                        const groupTag =
                          opt.group === 'apple'
                            ? 'Apple'
                            : opt.group === 'material'
                            ? 'M3'
                            : 'Canopy';
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            data-tv-id={tvId}
                            data-testid={`settings-misty-layout-${opt.id}`}
                            data-tv-col={lIdx % 4}
                            aria-pressed={isSelected}
                            title={opt.description}
                            onClick={() => {
                              setFocusedId(tvId);
                              applyMistyCanopyLayout(opt.id);
                            }}
                            className={`rounded-[7px] px-2 py-1.5 border text-left transition cursor-pointer flex flex-col gap-0.5 min-w-0 ${
                              isSelected
                                ? 'bg-[#0f5140] border-[#eeb33b] text-white shadow-sm'
                                : isCurrentVariant
                                ? 'bg-[#0a3c30] border-[#7CE8C6]/70 text-[#e9fbf5]'
                                : opt.group === 'apple'
                                ? 'bg-[#082d26] border-[#346458] hover:bg-[#0d3e34] text-[#e7f3ef]'
                                : opt.group === 'material'
                                ? 'bg-[#062b22] border-[#1f5f4e] hover:bg-[#0b3e31] text-[#d9f3ea]'
                                : 'bg-[#052920] border-[#124639] hover:bg-[#093b2f] text-[#cce4dc]'
                            } ${tvFocusClass(tvId)}`}
                          >
                            <div className="flex items-center justify-between gap-1 min-w-0">
                              <span className="text-[9.5px] font-extrabold truncate">
                                {globalIdx + 1}. {isHi ? opt.labelHi : opt.label}
                              </span>
                              {isSelected && (
                                <Check className="w-3 h-3 text-[#eeb33b] shrink-0 stroke-[2.8]" />
                              )}
                            </div>
                            <span
                              className={`text-[8px] font-semibold uppercase tracking-wide ${
                                opt.group === 'apple'
                                  ? 'text-[#cbd5e1]'
                                  : opt.group === 'material'
                                  ? 'text-[#7CE8C6]'
                                  : 'text-[#9ab5ad]'
                              }`}
                            >
                              {groupTag}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })()}
              </>
              ) : (
              <div
                data-testid={`tv-themes-empty-${activeSubmenu.id}`}
                className="flex-1 min-h-[240px] rounded-[12px] border border-dashed border-[#1e5c4c] bg-[#04241c]/80 px-6 py-8 flex flex-col items-center justify-center text-center gap-2.5 animate-buttery-fade"
              >
                <div className="w-12 h-12 rounded-full bg-[#08352a] border border-[#eeb33b]/35 flex items-center justify-center shadow-inner">
                  <Palette className="w-6 h-6 text-[#eeb33b]/85" />
                </div>
                <div className="text-[15px] font-extrabold text-white tracking-tight">
                  {activeSubmenu.label}
                </div>
                <p className="text-[11px] text-[#9ab5ad] max-w-[360px] leading-relaxed">
                  {isHi
                    ? 'इस सबमेनू में अभी कोई थीम नहीं है। भविष्य में नई थीम्स यहाँ आसानी से जोड़ी जा सकेंगी।'
                    : 'No themes have been added to this submenu yet. It is ready for adding new themes in the future.'}
                </p>
                <button
                  type="button"
                  data-tv-id={`theme-empty-go-themes-1-${activeSubmenu.id}`}
                  data-testid={`theme-empty-go-themes-1-${activeSubmenu.id}`}
                  data-tv-col={0}
                  onClick={() => {
                    setSelThemeSubmenu('themes-1');
                    setFocusedId('theme-submenu-tab-themes-1');
                  }}
                  className={`mt-1 px-3.5 py-1.5 rounded-[8px] bg-[#0b4335] hover:bg-[#0f5443] border border-[#eeb33b]/65 text-[11px] font-bold text-[#eeb33b] transition cursor-pointer ${tvFocusClass(
                    `theme-empty-go-themes-1-${activeSubmenu.id}`
                  )}`}
                >
                  {isHi ? 'Themes-1 में मौजूदा थीम्स देखें' : 'Browse available themes in Themes-1'}
                </button>
              </div>
              )}
            </div>
          );
        })()}

        {/* ================================================================ */}
        {/* 9. LANGUAGE SETTINGS                                             */}
        {/* ================================================================ */}
        {selPage === 'lang' && (
          <div className="max-w-2xl">
            <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-3.5 flex flex-col gap-3">
              <div className="flex flex-col gap-0.5">
                <h3 className="font-extrabold text-[14px] text-white">
                  {isHi
                    ? 'ऐप की भाषा चुनें (Select App Language)'
                    : 'Select App Language (ऐप की भाषा चुनें)'}
                </h3>
                <p className="text-[10.5px] text-[#9ab5ad]">
                  {isHi
                    ? 'यह भाषा पूरे टीवी डिस्प्ले, टीवी सेटिंग्स, मेनू, बटन और मोबाइल नोटिफिकेशन पर लागू होगी और ऐप रीस्टार्ट होने के बाद भी सेव रहेगी।'
                    : 'Applies throughout the entire app including TV display, TV settings, menus, labels, buttons, and notifications, and remains active after restarting.'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  data-tv-id="lang-en"
                  data-tv-col={0}
                  onClick={() => {
                    setFocusedId('lang-en');
                    handleLanguageChange('en');
                  }}
                  className={`rounded-[10px] p-3.5 text-left flex flex-col gap-1.5 border transition cursor-pointer ${
                    cfg.language !== 'hi'
                      ? 'bg-[#0c4a3b] border-[#eeb33b] shadow-lg'
                      : 'bg-[#08352a] border-[#124639] hover:bg-[#0c3f32]'
                  } ${tvFocusClass('lang-en')}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-extrabold text-white">English</span>
                    {cfg.language !== 'hi' && (
                      <span className="px-2 py-0.5 rounded-full bg-[#eeb33b] text-[#1c1400] text-[9.5px] font-extrabold">
                        ACTIVE
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#c7ddd6] font-medium">
                    Display all menus, prayer cards, settings, labels, and notifications in English.
                  </span>
                </button>

                <button
                  type="button"
                  data-tv-id="lang-hi"
                  data-tv-col={1}
                  onClick={() => {
                    setFocusedId('lang-hi');
                    handleLanguageChange('hi');
                  }}
                  className={`rounded-[10px] p-3.5 text-left flex flex-col gap-1.5 border transition cursor-pointer ${
                    cfg.language === 'hi'
                      ? 'bg-[#0c4a3b] border-[#eeb33b] shadow-lg'
                      : 'bg-[#08352a] border-[#124639] hover:bg-[#0c3f32]'
                  } ${tvFocusClass('lang-hi')}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[15px] font-extrabold text-white">हिन्दी (Hindi)</span>
                    {cfg.language === 'hi' && (
                      <span className="px-2 py-0.5 rounded-full bg-[#eeb33b] text-[#1c1400] text-[9.5px] font-extrabold">
                        सक्रिय (ACTIVE)
                      </span>
                    )}
                  </div>
                  <span className="text-[11px] text-[#c7ddd6] font-medium">
                    सभी मेनू, नमाज़ के समय, सेटिंग्स, बटन और मोबाइल अलर्ट हिन्दी में दिखाएं।
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 9. PROHIBITED PRAYER TIMES ==================== */}
        {selPage === 'prohibited' && (() => {
          const prohibCfg = normalizeProhibitedPrayerTimes(cfg.prohibitedPrayerTimes);

          const applyProhibitedUpdate = (
            updater: (prev: ReturnType<typeof normalizeProhibitedPrayerTimes>) => ReturnType<typeof normalizeProhibitedPrayerTimes>
          ) => {
            updateConfig((prev) => ({
              ...prev,
              prohibitedPrayerTimes: updater(normalizeProhibitedPrayerTimes(prev.prohibitedPrayerTimes)),
            }));
          };

          const shiftPeriodTime = (
            key: ProhibitedPeriodKey,
            field: 'start' | 'end',
            deltaMin: number
          ) => {
            applyProhibitedUpdate((prev) => {
              const p = prev.periods[key];
              const baseMin = toMin(field === 'start' ? p.startTime : p.endTime);
              const nextHHMM = minToHHMM((baseMin + deltaMin + 1440) % 1440);
              const updated =
                field === 'start'
                  ? updateProhibitedPeriodStart(p, nextHHMM)
                  : updateProhibitedPeriodEnd(p, nextHHMM);
              return {
                ...prev,
                periods: { ...prev.periods, [key]: updated },
              };
            });
          };

          const applyImmediateSave = () => {
            if (localSaveTimerRef.current) {
              clearTimeout(localSaveTimerRef.current);
              localSaveTimerRef.current = null;
            }
            if (remoteSaveTimerRef.current) {
              clearTimeout(remoteSaveTimerRef.current);
              remoteSaveTimerRef.current = null;
            }
            saveConfigToStorage(cfgRef.current, false, { skipNativeScheduleSync: true });
            onSaveRef.current(cfgRef.current);
            showToast(
              isHi
                ? 'ममनूअ औक़ात सेव होकर तुरंत लागू हो गए!'
                : 'Prohibited prayer times saved & applied immediately!'
            );
          };

          return (
            <div data-testid="settings-prohibited-panel" className="flex flex-col gap-3 pb-4">
              {/* Master Enable/Disable & Immediate Save Bar */}
              <div className="bg-[#062920] border border-[#0f4537] rounded-[12px] p-3 flex flex-wrap items-center justify-between gap-2.5">
                <div className="flex flex-col">
                  <span className="text-[13px] font-extrabold text-white flex items-center gap-1.5">
                    <Ban className="w-4 h-4 text-rose-400" />
                    <span>
                      {isHi
                        ? 'ममनूअ औक़ात एम्बिएंट कार्ड अलर्ट'
                        : 'Ambient Card Prohibited Time Notifications'}
                    </span>
                  </span>
                  <span className="text-[10.5px] text-[#9bbab0]">
                    {isHi
                      ? 'हर 1 मिनट में 12 सेकंड के लिए दिखता है जब तक ममनूअ वक़्त समाप्त न हो जाए।'
                      : 'Displays for 12 seconds every 1 minute continuously until the prohibited period ends.'}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    data-tv-id="prohib-master-toggle"
                    data-tv-row={0}
                    data-tv-col={0}
                    data-testid="prohib-master-toggle"
                    onClick={() => {
                      setFocusedId('prohib-master-toggle');
                      applyProhibitedUpdate((prev) => ({ ...prev, enabled: !prev.enabled }));
                    }}
                    className={`px-3 py-1.5 rounded-[8px] text-[11px] font-extrabold border transition cursor-pointer ${
                      prohibCfg.enabled
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                        : 'bg-slate-900/70 border-slate-700 text-slate-400'
                    } ${tvFocusClass('prohib-master-toggle')}`}
                  >
                    {prohibCfg.enabled ? (isHi ? 'चालू (ON)' : 'ENABLED') : (isHi ? 'बंद (OFF)' : 'DISABLED')}
                  </button>

                  <button
                    type="button"
                    data-tv-id="prohib-reset-btn"
                    data-tv-row={0}
                    data-tv-col={1}
                    onClick={() => {
                      setFocusedId('prohib-reset-btn');
                      applyProhibitedUpdate(() =>
                        normalizeProhibitedPrayerTimes(DEFAULT_PROHIBITED_PRAYER_TIMES)
                      );
                      showToast(isHi ? 'डिफ़ॉल्ट ममनूअ औक़ात रीसेट हुए' : 'Prohibited times reset to defaults');
                    }}
                    className={`px-2.5 py-1.5 rounded-[8px] text-[11px] font-bold bg-[#08352a] border border-[#124639] text-[#c7ddd6] hover:bg-[#0c4a3b] transition cursor-pointer flex items-center gap-1 ${tvFocusClass('prohib-reset-btn')}`}
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isHi ? 'रीसेट' : 'Reset'}</span>
                  </button>

                  <button
                    type="button"
                    data-tv-id="prohib-save-apply-btn"
                    data-tv-row={0}
                    data-tv-col={2}
                    data-testid="prohib-save-apply-btn"
                    onClick={() => {
                      setFocusedId('prohib-save-apply-btn');
                      applyImmediateSave();
                    }}
                    className={`px-3.5 py-1.5 rounded-[8px] text-[11px] font-extrabold bg-[#eeb33b] text-[#1c1400] hover:bg-[#f6c557] transition cursor-pointer flex items-center gap-1 shadow-md ${tvFocusClass('prohib-save-apply-btn')}`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>{isHi ? 'तुरंत लागू करें' : 'Apply Immediately'}</span>
                  </button>
                </div>
              </div>

              {/* 3 Prohibited Period Cards (Sunrise, Zawal, Sunset) */}
              <div className="flex flex-col gap-2.5">
                {PROHIBITED_PERIOD_ORDER.map((key, pIdx) => {
                  const p = prohibCfg.periods[key];
                  const startFmt = fmt12(p.startTime);
                  const endFmt = fmt12(p.endTime);
                  const toggleRow = 1 + pIdx * 3;
                  const controlsRow = 2 + pIdx * 3;
                  const presetsRow = 3 + pIdx * 3;

                  return (
                    <div
                      key={key}
                      data-testid={`prohib-card-${key}`}
                      className={`rounded-[12px] p-3 border transition ${
                        p.enabled && prohibCfg.enabled
                          ? 'bg-[#08352a] border-[#195c4b]'
                          : 'bg-[#05221b] border-[#0d3a2f] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <div className="flex flex-col">
                          <div className="flex items-center gap-2">
                            <span className="text-[13px] font-extrabold text-white">
                              {isHi ? p.labelHi : p.labelEn}
                            </span>
                            <span className="text-[10.5px] font-bold text-rose-300 bg-rose-950/60 border border-rose-500/40 px-2 py-0.5 rounded-[6px] tabular-nums">
                              {startFmt.time} {startFmt.period} – {endFmt.time} {endFmt.period} ({p.durationMin}m)
                            </span>
                          </div>
                          <span className="text-[10px] text-[#9bbab0]">
                            {isHi ? p.labelEn : p.labelHi}
                          </span>
                        </div>

                        <button
                          type="button"
                          data-tv-id={`prohib-toggle-${key}`}
                          data-tv-row={toggleRow}
                          data-tv-col={0}
                          data-testid={`prohib-toggle-${key}`}
                          onClick={() => {
                            setFocusedId(`prohib-toggle-${key}`);
                            applyProhibitedUpdate((prev) => ({
                              ...prev,
                              periods: {
                                ...prev.periods,
                                [key]: { ...prev.periods[key], enabled: !prev.periods[key].enabled },
                              },
                            }));
                          }}
                          className={`px-3 py-1 rounded-[7px] text-[10.5px] font-extrabold border transition cursor-pointer ${
                            p.enabled
                              ? 'bg-rose-500/20 border-rose-400 text-rose-200'
                              : 'bg-slate-900/70 border-slate-700 text-slate-400'
                          } ${tvFocusClass(`prohib-toggle-${key}`)}`}
                        >
                          {p.enabled ? (isHi ? 'अलर्ट चालू' : 'ALERT ON') : (isHi ? 'अलर्ट बंद' : 'ALERT OFF')}
                        </button>
                      </div>

                      <div className="grid grid-cols-3 gap-2.5">
                        {/* Start Time */}
                        <div className="bg-[#05231c] border border-[#124639] rounded-[9px] p-2 flex flex-col gap-1.5">
                          <label
                            htmlFor={`prohib-start-${key}`}
                            className="text-[10px] font-bold text-[#9bbab0] uppercase tracking-wider"
                          >
                            {isHi ? 'शुरू समय (Start)' : 'Start Time'}
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              data-tv-id={`prohib-start-minus-${key}`}
                              data-tv-row={controlsRow}
                              data-tv-col={0}
                              data-testid={`prohib-start-minus-${key}`}
                              aria-label={`Decrease ${p.labelEn} start time`}
                              onClick={() => {
                                setFocusedId(`prohib-start-minus-${key}`);
                                shiftPeriodTime(key, 'start', -1);
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-[#0c3f32] border border-[#185a49] text-white font-bold text-sm hover:bg-[#125544] cursor-pointer ${tvFocusClass(`prohib-start-minus-${key}`)}`}
                            >
                              −
                            </button>
                            <input
                              id={`prohib-start-${key}`}
                              data-testid={`prohib-start-input-${key}`}
                              type="time"
                              value={p.startTime}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (!val) return;
                                applyProhibitedUpdate((prev) => ({
                                  ...prev,
                                  periods: {
                                    ...prev.periods,
                                    [key]: updateProhibitedPeriodStart(prev.periods[key], val),
                                  },
                                }));
                              }}
                              className="flex-1 min-w-0 h-7 px-1.5 rounded-[6px] bg-[#031712] border border-[#185a49] text-white text-[12px] font-bold text-center tabular-nums"
                            />
                            <button
                              type="button"
                              data-tv-id={`prohib-start-plus-${key}`}
                              data-tv-row={controlsRow}
                              data-tv-col={1}
                              data-testid={`prohib-start-plus-${key}`}
                              aria-label={`Increase ${p.labelEn} start time`}
                              onClick={() => {
                                setFocusedId(`prohib-start-plus-${key}`);
                                shiftPeriodTime(key, 'start', 1);
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-[#0c3f32] border border-[#185a49] text-white font-bold text-sm hover:bg-[#125544] cursor-pointer ${tvFocusClass(`prohib-start-plus-${key}`)}`}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* End Time */}
                        <div className="bg-[#05231c] border border-[#124639] rounded-[9px] p-2 flex flex-col gap-1.5">
                          <label
                            htmlFor={`prohib-end-${key}`}
                            className="text-[10px] font-bold text-[#9bbab0] uppercase tracking-wider"
                          >
                            {isHi ? 'समाप्ति समय (End)' : 'End Time'}
                          </label>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              data-tv-id={`prohib-end-minus-${key}`}
                              data-tv-row={controlsRow}
                              data-tv-col={2}
                              data-testid={`prohib-end-minus-${key}`}
                              aria-label={`Decrease ${p.labelEn} end time`}
                              onClick={() => {
                                setFocusedId(`prohib-end-minus-${key}`);
                                shiftPeriodTime(key, 'end', -1);
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-[#0c3f32] border border-[#185a49] text-white font-bold text-sm hover:bg-[#125544] cursor-pointer ${tvFocusClass(`prohib-end-minus-${key}`)}`}
                            >
                              −
                            </button>
                            <input
                              id={`prohib-end-${key}`}
                              data-testid={`prohib-end-input-${key}`}
                              type="time"
                              value={p.endTime}
                              onChange={(e) => {
                                const val = e.target.value;
                                if (!val) return;
                                applyProhibitedUpdate((prev) => ({
                                  ...prev,
                                  periods: {
                                    ...prev.periods,
                                    [key]: updateProhibitedPeriodEnd(prev.periods[key], val),
                                  },
                                }));
                              }}
                              className="flex-1 min-w-0 h-7 px-1.5 rounded-[6px] bg-[#031712] border border-[#185a49] text-white text-[12px] font-bold text-center tabular-nums"
                            />
                            <button
                              type="button"
                              data-tv-id={`prohib-end-plus-${key}`}
                              data-tv-row={controlsRow}
                              data-tv-col={3}
                              data-testid={`prohib-end-plus-${key}`}
                              aria-label={`Increase ${p.labelEn} end time`}
                              onClick={() => {
                                setFocusedId(`prohib-end-plus-${key}`);
                                shiftPeriodTime(key, 'end', 1);
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-[#0c3f32] border border-[#185a49] text-white font-bold text-sm hover:bg-[#125544] cursor-pointer ${tvFocusClass(`prohib-end-plus-${key}`)}`}
                            >
                              +
                            </button>
                          </div>
                        </div>

                        {/* Duration */}
                        <div className="bg-[#05231c] border border-[#124639] rounded-[9px] p-2 flex flex-col gap-1.5">
                          <span className="text-[10px] font-bold text-[#9bbab0] uppercase tracking-wider">
                            {isHi ? 'अवधि (Duration)' : 'Duration (min)'}
                          </span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              data-tv-id={`prohib-dur-minus-${key}`}
                              data-tv-row={controlsRow}
                              data-tv-col={4}
                              data-testid={`prohib-dur-minus-${key}`}
                              aria-label={`Decrease ${p.labelEn} duration`}
                              onClick={() => {
                                setFocusedId(`prohib-dur-minus-${key}`);
                                applyProhibitedUpdate((prev) => ({
                                  ...prev,
                                  periods: {
                                    ...prev.periods,
                                    [key]: updateProhibitedPeriodDuration(
                                      prev.periods[key],
                                      prev.periods[key].durationMin - 1
                                    ),
                                  },
                                }));
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-[#0c3f32] border border-[#185a49] text-white font-bold text-sm hover:bg-[#125544] cursor-pointer ${tvFocusClass(`prohib-dur-minus-${key}`)}`}
                            >
                              −
                            </button>
                            <div
                              data-testid={`prohib-dur-value-${key}`}
                              className="flex-1 h-7 rounded-[6px] bg-[#031712] border border-[#185a49] text-[#eeb33b] text-[12px] font-extrabold flex items-center justify-center tabular-nums"
                            >
                              {p.durationMin} min
                            </div>
                            <button
                              type="button"
                              data-tv-id={`prohib-dur-plus-${key}`}
                              data-tv-row={controlsRow}
                              data-tv-col={5}
                              data-testid={`prohib-dur-plus-${key}`}
                              aria-label={`Increase ${p.labelEn} duration`}
                              onClick={() => {
                                setFocusedId(`prohib-dur-plus-${key}`);
                                applyProhibitedUpdate((prev) => ({
                                  ...prev,
                                  periods: {
                                    ...prev.periods,
                                    [key]: updateProhibitedPeriodDuration(
                                      prev.periods[key],
                                      prev.periods[key].durationMin + 1
                                    ),
                                  },
                                }));
                              }}
                              className={`w-7 h-7 rounded-[6px] bg-[#0c3f32] border border-[#185a49] text-white font-bold text-sm hover:bg-[#125544] cursor-pointer ${tvFocusClass(`prohib-dur-plus-${key}`)}`}
                            >
                              +
                            </button>
                          </div>
                          <div className="flex items-center justify-between gap-1 mt-0.5">
                            {[10, 15, 20, 30].map((preset, presetIdx) => {
                              const presetTvId = `prohib-preset-${key}-${preset}`;
                              return (
                                <button
                                  key={preset}
                                  type="button"
                                  data-tv-id={presetTvId}
                                  data-tv-row={presetsRow}
                                  data-tv-col={presetIdx}
                                  onClick={() => {
                                    setFocusedId(presetTvId);
                                    applyProhibitedUpdate((prev) => ({
                                      ...prev,
                                      periods: {
                                        ...prev.periods,
                                        [key]: updateProhibitedPeriodDuration(prev.periods[key], preset),
                                      },
                                    }));
                                  }}
                                  className={`flex-1 py-0.5 rounded-[5px] text-[9.5px] font-bold transition cursor-pointer ${
                                    p.durationMin === preset
                                      ? 'bg-[#eeb33b] text-[#1c1400]'
                                      : 'bg-[#08352a] text-[#9bbab0] hover:text-white'
                                  } ${tvFocusClass(presetTvId)}`}
                                >
                                  {preset}m
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })()}
      </main>

      {/* Floating Toast Notification */}
      {toastMsg && (
        <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-50 bg-[#eeb33b] text-[#1c1400] px-4 py-1.5 rounded-[8px] text-[11.5px] font-bold shadow-2xl flex items-center gap-1.5">
          <Check className="w-3.5 h-3.5" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
});
