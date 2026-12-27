/**
 * Apple tvOS 26 / visionOS Liquid Glass Theme Registry for Themes-3.
 * Pure theme definitions and localStorage persistence helpers (no React/DOM dependencies required for unit tests).
 */

export type AppleLiquidThemeId =
  | 'lg_tvos_dark_glass'
  | 'lg_visionos_clear_frost'
  | 'lg_standby_night_red'
  | 'lg_daylight_ceramic_white'
  | 'lg_macos_tahoe_emerald'
  | 'lg_natural_titanium'
  | 'lg_desert_titanium_gold'
  | 'lg_space_black_macbook'
  | 'lg_midnight_anodized_blue'
  | 'lg_watch_ultra_wayfinder'
  | 'lg_tahajjud_deep_indigo'
  | 'lg_fajr_dawn_rose_gold'
  | 'lg_asr_golden_hour'
  | 'lg_maghrib_twilight_violet'
  | 'lg_makkah_kiswah_gold'
  | 'lg_alaqsa_cobalt_gold'
  | 'lg_apple_park_sage'
  | 'lg_hig_contrast_dark';

export type AppleWatchDialStyle = 'apple-smoked' | 'meridian-ivory';

export interface AppleLiquidGlassTheme {
  id: AppleLiquidThemeId;
  index: number;
  name: string;
  nameHi: string;
  subtitle: string;
  bg: string;
  glow1: string;
  glow2: string;
  cardBg: string;
  cardBorder: string;
  nextBg: string;
  nextBorder: string;
  activeBg: string;
  activeBorder: string;
  centerBg: string;
  centerBorder: string;
  textMain: string;
  accentGold: string;
  accentEmerald: string;
  badgeTextDark: string;
  tickerBg: string;
  isLight?: boolean;
}

export const APPLE_LIQUID_THEME_INDEX_STORAGE_KEY = 'masjid_tv_apple_liquid_theme_index';
export const APPLE_LIQUID_DIAL_STYLE_STORAGE_KEY = 'masjid_tv_apple_liquid_dial_style';

export const APPLE_WATCH_DIAL_MODES: readonly {
  id: AppleWatchDialStyle;
  label: string;
  labelHi: string;
}[] = [
  { id: 'apple-smoked', label: 'Apple Smoked', labelHi: 'एप्पल स्मोक्ड (डार्क)' },
  { id: 'meridian-ivory', label: 'Meridian Ivory', labelHi: 'मेरिडियन आइवरी (लाइट)' },
];

export const APPLE_LIQUID_THEMES: readonly AppleLiquidGlassTheme[] = [
  {
    id: 'lg_tvos_dark_glass',
    index: 0,
    name: 'tvOS 26 Dark Glass',
    nameHi: 'टीवीओएस 26 डार्क ग्लास',
    subtitle: 'Liquid Glass dark teal-slate with emerald & amber ambient aura',
    bg: 'linear-gradient(145deg, #071318 0%, #0C232A 48%, #050B10 100%)',
    glow1: '#10B981',
    glow2: '#F59E0B',
    cardBg: 'rgba(18, 34, 42, 0.56)',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    nextBg: 'rgba(28, 46, 54, 0.72)',
    nextBorder: '#FBBF24',
    activeBg: 'rgba(16, 48, 46, 0.72)',
    activeBorder: '#34D399',
    centerBg: 'rgba(17, 35, 44, 0.68)',
    centerBorder: 'rgba(251, 191, 36, 0.55)',
    textMain: '#F8FAFC',
    accentGold: '#FBBF24',
    accentEmerald: '#34D399',
    badgeTextDark: '#06110E',
    tickerBg: 'rgba(8, 18, 24, 0.85)',
  },
  {
    id: 'lg_visionos_clear_frost',
    index: 1,
    name: 'visionOS Clear Frost',
    nameHi: 'विज़नओएस क्लियर फ़्रॉस्ट',
    subtitle: 'Spatial translucent frost glass over deep cobalt atmosphere',
    bg: 'linear-gradient(135deg, #16213E 0%, #1F3A52 50%, #0F172A 100%)',
    glow1: '#38BDF8',
    glow2: '#FBBF24',
    cardBg: 'rgba(255, 255, 255, 0.12)',
    cardBorder: 'rgba(255, 255, 255, 0.28)',
    nextBg: 'rgba(255, 255, 255, 0.20)',
    nextBorder: '#FDE047',
    activeBg: 'rgba(56, 189, 248, 0.18)',
    activeBorder: '#7DD3FC',
    centerBg: 'rgba(255, 255, 255, 0.16)',
    centerBorder: 'rgba(255, 255, 255, 0.35)',
    textMain: '#FFFFFF',
    accentGold: '#FDE047',
    accentEmerald: '#38BDF8',
    badgeTextDark: '#090D16',
    tickerBg: 'rgba(15, 23, 42, 0.78)',
  },
  {
    id: 'lg_standby_night_red',
    index: 2,
    name: 'StandBy Night Red OLED',
    nameHi: 'स्टैंडबाय नाइट रेड OLED',
    subtitle: 'Low-glare nocturnal crimson OLED sanctuary display',
    bg: 'radial-gradient(circle at 50% 40%, #160404 0%, #000000 85%)',
    glow1: '#DC2626',
    glow2: '#991B1B',
    cardBg: 'rgba(24, 6, 6, 0.78)',
    cardBorder: 'rgba(248, 113, 113, 0.24)',
    nextBg: 'rgba(42, 8, 8, 0.88)',
    nextBorder: '#EF4444',
    activeBg: 'rgba(34, 10, 10, 0.84)',
    activeBorder: '#FB7185',
    centerBg: 'rgba(30, 6, 6, 0.86)',
    centerBorder: 'rgba(239, 68, 68, 0.55)',
    textMain: '#FCA5A5',
    accentGold: '#F87171',
    accentEmerald: '#FB7185',
    badgeTextDark: '#190202',
    tickerBg: 'rgba(18, 3, 3, 0.92)',
  },
  {
    id: 'lg_daylight_ceramic_white',
    index: 3,
    name: 'Daylight Ceramic White',
    nameHi: 'डेलाइट सिरेमिक व्हाइट',
    subtitle: 'Sunlit warm porcelain ceramic glass with high-legibility dark ink',
    bg: 'linear-gradient(145deg, #F5F3EE 0%, #EAE6DC 55%, #DFD9CC 100%)',
    glow1: '#D97706',
    glow2: '#059669',
    cardBg: 'rgba(255, 255, 255, 0.78)',
    cardBorder: 'rgba(15, 23, 42, 0.12)',
    nextBg: 'rgba(255, 251, 235, 0.94)',
    nextBorder: '#D97706',
    activeBg: 'rgba(236, 253, 245, 0.92)',
    activeBorder: '#059669',
    centerBg: 'rgba(255, 255, 255, 0.88)',
    centerBorder: 'rgba(217, 119, 6, 0.45)',
    textMain: '#111827',
    accentGold: '#B45309',
    accentEmerald: '#047857',
    badgeTextDark: '#FFFFFF',
    tickerBg: 'rgba(6, 78, 59, 0.95)',
    isLight: true,
  },
  {
    id: 'lg_macos_tahoe_emerald',
    index: 4,
    name: 'macOS Tahoe Tinted Emerald',
    nameHi: 'मैकओएस ताहो टिंटेड एमरल्ड',
    subtitle: 'Deep alpine emerald tinted glass with luminous gold highlights',
    bg: 'linear-gradient(150deg, #041F1A 0%, #0A362C 50%, #03120F 100%)',
    glow1: '#34D399',
    glow2: '#FACC15',
    cardBg: 'rgba(8, 42, 34, 0.62)',
    cardBorder: 'rgba(167, 243, 208, 0.18)',
    nextBg: 'rgba(14, 58, 46, 0.78)',
    nextBorder: '#FACC15',
    activeBg: 'rgba(12, 54, 44, 0.78)',
    activeBorder: '#34D399',
    centerBg: 'rgba(10, 46, 38, 0.74)',
    centerBorder: 'rgba(250, 204, 21, 0.50)',
    textMain: '#ECFDF5',
    accentGold: '#FACC15',
    accentEmerald: '#34D399',
    badgeTextDark: '#022C22',
    tickerBg: 'rgba(3, 22, 18, 0.88)',
  },
  {
    id: 'lg_natural_titanium',
    index: 5,
    name: 'Natural Titanium',
    nameHi: 'नेचुरल टाइटेनियम',
    subtitle: 'Brushed warm-grey Grade 5 titanium finish with crisp amber accents',
    bg: 'linear-gradient(145deg, #1C1B19 0%, #2C2A26 50%, #141312 100%)',
    glow1: '#D6CBBF',
    glow2: '#F59E0B',
    cardBg: 'rgba(46, 43, 39, 0.62)',
    cardBorder: 'rgba(231, 224, 214, 0.20)',
    nextBg: 'rgba(62, 56, 48, 0.78)',
    nextBorder: '#FBBF24',
    activeBg: 'rgba(48, 54, 50, 0.75)',
    activeBorder: '#A3E635',
    centerBg: 'rgba(52, 48, 43, 0.72)',
    centerBorder: 'rgba(231, 224, 214, 0.35)',
    textMain: '#F5F2EB',
    accentGold: '#FBBF24',
    accentEmerald: '#A3E635',
    badgeTextDark: '#141312',
    tickerBg: 'rgba(22, 20, 18, 0.88)',
  },
  {
    id: 'lg_desert_titanium_gold',
    index: 6,
    name: 'Desert Titanium Gold',
    nameHi: 'डेज़र्ट टाइटेनियम गोल्ड',
    subtitle: 'Warm sand-bronze metallic glass inspired by Arabian dunes',
    bg: 'linear-gradient(145deg, #211913 0%, #38291E 50%, #140F0B 100%)',
    glow1: '#E5B98A',
    glow2: '#F59E0B',
    cardBg: 'rgba(56, 42, 31, 0.58)',
    cardBorder: 'rgba(243, 213, 181, 0.22)',
    nextBg: 'rgba(74, 54, 38, 0.76)',
    nextBorder: '#F59E0B',
    activeBg: 'rgba(44, 58, 49, 0.72)',
    activeBorder: '#34D399',
    centerBg: 'rgba(64, 47, 34, 0.72)',
    centerBorder: 'rgba(245, 158, 11, 0.52)',
    textMain: '#FDF8F3',
    accentGold: '#FCD34D',
    accentEmerald: '#34D399',
    badgeTextDark: '#1A120B',
    tickerBg: 'rgba(24, 17, 12, 0.90)',
  },
  {
    id: 'lg_space_black_macbook',
    index: 7,
    name: 'Space Black MacBook Pro',
    nameHi: 'स्पेस ब्लैक मैकबुक प्रो',
    subtitle: 'Anodized dark graphite aluminum with razor-sharp contrast',
    bg: 'linear-gradient(160deg, #090A0D 0%, #14161D 50%, #050608 100%)',
    glow1: '#6366F1',
    glow2: '#F59E0B',
    cardBg: 'rgba(24, 27, 36, 0.68)',
    cardBorder: 'rgba(255, 255, 255, 0.14)',
    nextBg: 'rgba(34, 38, 50, 0.82)',
    nextBorder: '#FBBF24',
    activeBg: 'rgba(24, 42, 46, 0.78)',
    activeBorder: '#22D3EE',
    centerBg: 'rgba(28, 32, 42, 0.78)',
    centerBorder: 'rgba(255, 255, 255, 0.28)',
    textMain: '#F8FAFC',
    accentGold: '#FBBF24',
    accentEmerald: '#22D3EE',
    badgeTextDark: '#090A0D',
    tickerBg: 'rgba(10, 12, 16, 0.92)',
  },
  {
    id: 'lg_midnight_anodized_blue',
    index: 8,
    name: 'Midnight Anodized Blue',
    nameHi: 'मिडनाइट एनोडाइज़्ड ब्लू',
    subtitle: 'Deep midnight navy anodized glass with sky-cyan & gold trim',
    bg: 'linear-gradient(145deg, #070E1F 0%, #102142 52%, #040812 100%)',
    glow1: '#3B82F6',
    glow2: '#FBBF24',
    cardBg: 'rgba(16, 33, 66, 0.58)',
    cardBorder: 'rgba(147, 197, 253, 0.20)',
    nextBg: 'rgba(24, 46, 88, 0.76)',
    nextBorder: '#FBBF24',
    activeBg: 'rgba(14, 52, 74, 0.76)',
    activeBorder: '#38BDF8',
    centerBg: 'rgba(20, 40, 78, 0.72)',
    centerBorder: 'rgba(251, 191, 36, 0.52)',
    textMain: '#F1F5F9',
    accentGold: '#FBBF24',
    accentEmerald: '#38BDF8',
    badgeTextDark: '#060B19',
    tickerBg: 'rgba(7, 14, 31, 0.90)',
  },
  {
    id: 'lg_watch_ultra_wayfinder',
    index: 9,
    name: 'Apple Watch Ultra Wayfinder',
    nameHi: 'वॉच अल्ट्रा वेफ़ाइंडर',
    subtitle: 'Tactical slate titanium with international orange & emerald glow',
    bg: 'linear-gradient(150deg, #0B0D10 0%, #191D24 50%, #07080A 100%)',
    glow1: '#FF6B00',
    glow2: '#10B981',
    cardBg: 'rgba(26, 30, 38, 0.72)',
    cardBorder: 'rgba(255, 255, 255, 0.16)',
    nextBg: 'rgba(44, 30, 20, 0.84)',
    nextBorder: '#FF6B00',
    activeBg: 'rgba(20, 46, 38, 0.80)',
    activeBorder: '#10B981',
    centerBg: 'rgba(32, 36, 44, 0.82)',
    centerBorder: '#FF6B00',
    textMain: '#FFFFFF',
    accentGold: '#FF8A3D',
    accentEmerald: '#10B981',
    badgeTextDark: '#0B0D10',
    tickerBg: 'rgba(12, 14, 18, 0.92)',
  },
  {
    id: 'lg_tahajjud_deep_indigo',
    index: 10,
    name: 'Tahajjud Deep Indigo',
    nameHi: 'तहज्जुद डीप इंडिगो',
    subtitle: 'Quiet nocturnal indigo sky with celestial gold & sapphire accents',
    bg: 'linear-gradient(145deg, #0D0B26 0%, #1E1B4B 50%, #09071A 100%)',
    glow1: '#818CF8',
    glow2: '#FBBF24',
    cardBg: 'rgba(30, 27, 75, 0.55)',
    cardBorder: 'rgba(199, 210, 254, 0.20)',
    nextBg: 'rgba(49, 46, 129, 0.72)',
    nextBorder: '#FDE047',
    activeBg: 'rgba(30, 58, 95, 0.72)',
    activeBorder: '#38BDF8',
    centerBg: 'rgba(39, 36, 98, 0.68)',
    centerBorder: 'rgba(253, 224, 71, 0.48)',
    textMain: '#EEF2FF',
    accentGold: '#FDE047',
    accentEmerald: '#38BDF8',
    badgeTextDark: '#0D0B26',
    tickerBg: 'rgba(13, 11, 38, 0.88)',
  },
  {
    id: 'lg_fajr_dawn_rose_gold',
    index: 11,
    name: 'Fajr Dawn Rose-Gold',
    nameHi: 'फ़ज्र डॉन रोज़-गोल्ड',
    subtitle: 'Pre-dawn plum-rose horizon glass with warm champagne gold',
    bg: 'linear-gradient(145deg, #1E1326 0%, #3B1F3A 50%, #140D1C 100%)',
    glow1: '#F472B6',
    glow2: '#FBBF24',
    cardBg: 'rgba(54, 29, 56, 0.56)',
    cardBorder: 'rgba(251, 207, 232, 0.20)',
    nextBg: 'rgba(76, 38, 68, 0.74)',
    nextBorder: '#FCD34D',
    activeBg: 'rgba(42, 48, 72, 0.72)',
    activeBorder: '#67E8F9',
    centerBg: 'rgba(64, 34, 62, 0.70)',
    centerBorder: 'rgba(252, 211, 77, 0.50)',
    textMain: '#FDF2F8',
    accentGold: '#FCD34D',
    accentEmerald: '#67E8F9',
    badgeTextDark: '#1E1326',
    tickerBg: 'rgba(24, 14, 30, 0.88)',
  },
  {
    id: 'lg_asr_golden_hour',
    index: 12,
    name: 'Asr Golden Hour',
    nameHi: 'अस्र गोल्डन ऑवर',
    subtitle: 'Late-afternoon amber sunlight over smoked bronze glass',
    bg: 'linear-gradient(145deg, #241709 0%, #452B0E 50%, #170E05 100%)',
    glow1: '#F59E0B',
    glow2: '#10B981',
    cardBg: 'rgba(62, 39, 14, 0.58)',
    cardBorder: 'rgba(253, 230, 138, 0.22)',
    nextBg: 'rgba(86, 54, 18, 0.76)',
    nextBorder: '#FDE047',
    activeBg: 'rgba(28, 58, 44, 0.74)',
    activeBorder: '#34D399',
    centerBg: 'rgba(74, 46, 16, 0.72)',
    centerBorder: 'rgba(253, 224, 71, 0.55)',
    textMain: '#FFFBEB',
    accentGold: '#FDE047',
    accentEmerald: '#34D399',
    badgeTextDark: '#1C1105',
    tickerBg: 'rgba(28, 18, 7, 0.90)',
  },
  {
    id: 'lg_maghrib_twilight_violet',
    index: 13,
    name: 'Maghrib Twilight Violet',
    nameHi: 'मग़रिब ट्वाइलाइट वॉयलेट',
    subtitle: 'Dusk violet atmosphere accented with sunset apricot & cyan',
    bg: 'linear-gradient(145deg, #170E29 0%, #2E1A47 50%, #0E081A 100%)',
    glow1: '#C084FC',
    glow2: '#FB923C',
    cardBg: 'rgba(44, 25, 68, 0.58)',
    cardBorder: 'rgba(233, 213, 255, 0.20)',
    nextBg: 'rgba(64, 34, 92, 0.76)',
    nextBorder: '#FDBA74',
    activeBg: 'rgba(28, 52, 68, 0.74)',
    activeBorder: '#38BDF8',
    centerBg: 'rgba(54, 30, 80, 0.72)',
    centerBorder: 'rgba(253, 186, 116, 0.52)',
    textMain: '#FAF5FF',
    accentGold: '#FDBA74',
    accentEmerald: '#38BDF8',
    badgeTextDark: '#170E29',
    tickerBg: 'rgba(20, 11, 34, 0.90)',
  },
  {
    id: 'lg_makkah_kiswah_gold',
    index: 14,
    name: 'Makkah Kiswah Pitch & 24K Gold',
    nameHi: 'मक्का किस्वा पिच और 24K गोल्ड',
    subtitle: 'Sacred Kiswah obsidian black interwoven with 24K gold threading',
    bg: 'radial-gradient(circle at 50% 35%, #14120E 0%, #000000 85%)',
    glow1: '#D97706',
    glow2: '#FBBF24',
    cardBg: 'rgba(18, 16, 12, 0.82)',
    cardBorder: 'rgba(251, 191, 36, 0.26)',
    nextBg: 'rgba(34, 28, 16, 0.92)',
    nextBorder: '#FBBF24',
    activeBg: 'rgba(16, 32, 24, 0.88)',
    activeBorder: '#10B981',
    centerBg: 'rgba(24, 20, 14, 0.88)',
    centerBorder: '#FBBF24',
    textMain: '#FFFBEB',
    accentGold: '#FBBF24',
    accentEmerald: '#10B981',
    badgeTextDark: '#090806',
    tickerBg: 'rgba(12, 10, 7, 0.95)',
  },
  {
    id: 'lg_alaqsa_cobalt_gold',
    index: 15,
    name: 'Al-Aqsa Cobalt & Gold',
    nameHi: 'अल-अक़्सा कोबाल्ट और गोल्ड',
    subtitle: 'Dome of the Rock turquoise-cobalt ceramic paired with burnished gold',
    bg: 'linear-gradient(145deg, #06162E 0%, #0D2D5E 50%, #040D1C 100%)',
    glow1: '#0284C7',
    glow2: '#FACC15',
    cardBg: 'rgba(12, 42, 86, 0.58)',
    cardBorder: 'rgba(125, 211, 252, 0.22)',
    nextBg: 'rgba(18, 56, 110, 0.76)',
    nextBorder: '#FACC15',
    activeBg: 'rgba(12, 62, 68, 0.76)',
    activeBorder: '#2DD4BF',
    centerBg: 'rgba(15, 48, 98, 0.72)',
    centerBorder: '#FACC15',
    textMain: '#F0F9FF',
    accentGold: '#FACC15',
    accentEmerald: '#2DD4BF',
    badgeTextDark: '#040D1C',
    tickerBg: 'rgba(6, 20, 42, 0.90)',
  },
  {
    id: 'lg_apple_park_sage',
    index: 16,
    name: 'Apple Park Glass & Sage',
    nameHi: 'एप्पल पार्क ग्लास और सेज',
    subtitle: 'Architectural sage-tinted glass pavilion with soft botanical mint',
    bg: 'linear-gradient(145deg, #101C18 0%, #1D332B 50%, #0A120F 100%)',
    glow1: '#6EE7B7',
    glow2: '#FDE68A',
    cardBg: 'rgba(28, 48, 41, 0.56)',
    cardBorder: 'rgba(209, 250, 229, 0.18)',
    nextBg: 'rgba(38, 66, 56, 0.74)',
    nextBorder: '#FDE68A',
    activeBg: 'rgba(26, 62, 54, 0.74)',
    activeBorder: '#6EE7B7',
    centerBg: 'rgba(33, 56, 48, 0.70)',
    centerBorder: 'rgba(253, 230, 138, 0.45)',
    textMain: '#ECFDF5',
    accentGold: '#FDE68A',
    accentEmerald: '#6EE7B7',
    badgeTextDark: '#0A120F',
    tickerBg: 'rgba(12, 22, 18, 0.88)',
  },
  {
    id: 'lg_hig_contrast_dark',
    index: 17,
    name: 'HIG Increased Contrast Dark',
    nameHi: 'HIG हाई कंट्रास्ट डार्क',
    subtitle: 'Apple HIG accessibility high-contrast pitch black for distant mosque halls',
    bg: '#000000',
    glow1: '#000000',
    glow2: '#000000',
    cardBg: '#0D1117',
    cardBorder: '#6E7681',
    nextBg: '#161B22',
    nextBorder: '#FFD60A',
    activeBg: '#0F241D',
    activeBorder: '#32D74B',
    centerBg: '#11161F',
    centerBorder: '#FFD60A',
    textMain: '#FFFFFF',
    accentGold: '#FFD60A',
    accentEmerald: '#32D74B',
    badgeTextDark: '#000000',
    tickerBg: '#0D1117',
  },
];

const APPLE_LIQUID_THEME_MAP = new Map<AppleLiquidThemeId, AppleLiquidGlassTheme>(
  APPLE_LIQUID_THEMES.map((theme) => [theme.id, theme])
);

export function isAppleLiquidThemeId(value: unknown): value is AppleLiquidThemeId {
  return typeof value === 'string' && APPLE_LIQUID_THEME_MAP.has(value as AppleLiquidThemeId);
}

export function getAppleLiquidThemeById(id: unknown): AppleLiquidGlassTheme | null {
  if (typeof id !== 'string') return null;
  return APPLE_LIQUID_THEME_MAP.get(id as AppleLiquidThemeId) ?? null;
}

export function getAppleLiquidThemeByIndex(index: number): AppleLiquidGlassTheme {
  const len = APPLE_LIQUID_THEMES.length;
  const normalized = ((Math.trunc(Number.isFinite(index) ? index : 0) % len) + len) % len;
  return APPLE_LIQUID_THEMES[normalized];
}

export function cycleAppleLiquidThemeIndex(currentIndex: number, delta: number): number {
  const len = APPLE_LIQUID_THEMES.length;
  const base = Number.isFinite(currentIndex) ? Math.trunc(currentIndex) : 0;
  const step = Number.isFinite(delta) ? Math.trunc(delta) : 0;
  return (((base + step) % len) + len) % len;
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>;

function getBrowserStorage(storage?: StorageLike | null): StorageLike | null {
  if (storage) return storage;
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage;
  }
  return null;
}

export function loadAppleLiquidThemeIndex(storage?: StorageLike | null): number {
  try {
    const store = getBrowserStorage(storage);
    if (!store) return 0;
    const raw = store.getItem(APPLE_LIQUID_THEME_INDEX_STORAGE_KEY);
    if (raw === null || raw.trim() === '') return 0;
    const parsed = parseInt(raw, 10);
    if (!Number.isFinite(parsed)) return 0;
    return cycleAppleLiquidThemeIndex(parsed, 0);
  } catch {
    return 0;
  }
}

export function saveAppleLiquidThemeIndex(index: number, storage?: StorageLike | null): number {
  const normalized = cycleAppleLiquidThemeIndex(index, 0);
  try {
    const store = getBrowserStorage(storage);
    store?.setItem(APPLE_LIQUID_THEME_INDEX_STORAGE_KEY, String(normalized));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return normalized;
}

export function loadAppleLiquidDialStyle(storage?: StorageLike | null): AppleWatchDialStyle {
  try {
    const store = getBrowserStorage(storage);
    const raw = store?.getItem(APPLE_LIQUID_DIAL_STYLE_STORAGE_KEY);
    if (raw === 'meridian-ivory' || raw === 'apple-smoked') {
      return raw;
    }
  } catch {
    // Ignore storage read errors
  }
  return 'apple-smoked';
}

export function saveAppleLiquidDialStyle(
  style: AppleWatchDialStyle,
  storage?: StorageLike | null
): AppleWatchDialStyle {
  const normalized: AppleWatchDialStyle = style === 'meridian-ivory' ? 'meridian-ivory' : 'apple-smoked';
  try {
    const store = getBrowserStorage(storage);
    store?.setItem(APPLE_LIQUID_DIAL_STYLE_STORAGE_KEY, normalized);
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
  return normalized;
}

/**
 * Computes ascending countdown progress ratio in [0, 1] so the progressive bar fills
 * smoothly from 0% (at start of countdown) to 100% (as remaining seconds approach 0).
 */
export function computeAscendingCountdownProgress(
  secondsRemaining: number,
  spanSeconds: number
): number {
  const safeSpan = Math.max(1, Number.isFinite(spanSeconds) ? spanSeconds : 1);
  const safeRemaining = Number.isFinite(secondsRemaining) ? secondsRemaining : 0;
  const clampedRemaining = Math.max(0, Math.min(safeSpan, safeRemaining));
  return Math.max(0, Math.min(1, 1 - clampedRemaining / safeSpan));
}

