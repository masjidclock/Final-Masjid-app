import type { AppleLiquidGlassTheme } from '../themes/appleThemes';
import type { AmbientCardThemeVariant, TvThemeDustPalette, TvThemeId } from './tvThemes';
import { BG_MISTY_CANOPY_SVG_URI } from './inlineSvgAssets';

export const MISTY_CANOPY_THEME_ID = 'theme5_misty_canopy' as const;
export const MISTY_CANOPY_WALLPAPER_SRC = BG_MISTY_CANOPY_SVG_URI;
export const MISTY_CANOPY_LAYOUT_STORAGE_KEY = 'masjid-misty-canopy-layout-v1';

export type MistyCanopyLayoutVariant =
  | 'canopy'
  | 'split_monolith'
  | 'zenith_dial'
  | 'horizon_editorial'
  | 'left_monolith'
  | 'top_cards_bottom_clock'
  | 'bento_grid'
  | 'twin_wing'
  | 'cinema_poster'
  | 'mihrab_arch'
  | 'diagonal_cascade'
  | 'swiss_ledger'
  | 'sunbeam_panorama'
  | 'control_deck'
  | 'vertical_timeline'
  | 'crescent_orbit'
  | 'floating_island'
  | 'magazine_spread'
  | 'analog_sanctuary'
  | 'sunbeam_split'
  | 'minimal_corner'
  | 'ribbon_canopy'
  | 'layered_deck'
  | 'gallery_frame'
  | 'm3_pixel_clock'
  | 'm3_nav_rail'
  | 'm3_tonal_bento'
  | 'm3_squircle_clock'
  | 'm3_sheet_drawer'
  | 'm3_segmented_bar'
  | 'm3_hero_card'
  | 'm3_ring_gauge'
  | 'm3_chip_cloud'
  | 'm3_dual_pane'
  | 'm3_app_bar'
  | 'm3_stacked_pills'
  | 'm3_split_surfaces'
  | 'm3_fab_spotlight'
  | 'm3_calendar_agenda'
  | 'm3_wavy_progress'
  | 'm3_floating_toolbar'
  | 'm3_widget_grid'
  | 'm3_side_sheet'
  | 'm3_expressive_hero'
  | 'apple_standby'
  | 'apple_dynamic_island'
  | 'apple_vision_window'
  | 'apple_macos_dock'
  | 'apple_ios_lockscreen'
  | 'apple_control_center'
  | 'apple_watch_ultra'
  | 'apple_tvos_shelf'
  | 'apple_macos_sidebar'
  | 'apple_ios_widgets'
  | 'apple_liquid_sheet'
  | 'apple_weather_glance'
  | 'apple_spotlight'
  | 'apple_calendar_day'
  | 'apple_activity_rings'
  | 'apple_vision_ornament'
  | 'apple_ipad_stage'
  | 'apple_keynote_hero'
  | 'apple_menubar_float'
  | 'apple_tahoe_zen';

export type MistyCanopyLayoutGroup = 'canopy' | 'material' | 'apple';

export interface MistyCanopyLayoutOption {
  id: MistyCanopyLayoutVariant;
  label: string;
  labelHi: string;
  description: string;
  group?: MistyCanopyLayoutGroup;
}

export const MISTY_CANOPY_LAYOUT_OPTIONS: readonly MistyCanopyLayoutOption[] = [
  {
    id: 'canopy',
    label: 'Canopy Dock',
    labelHi: 'कैनोपी डॉक',
    description: 'Left clock, right sanctuary rail, 5-card bottom dock',
  },
  {
    id: 'split_monolith',
    label: 'Split Monolith',
    labelHi: 'स्प्लिट मोनोलिथ',
    description: 'Tall right prayer rail with wide open sunlit forest',
  },
  {
    id: 'zenith_dial',
    label: 'Zenith Dial',
    labelHi: 'ज़ेनिथ डायल',
    description: 'Centered luminous ring clock flanked by quiet glass panels',
  },
  {
    id: 'horizon_editorial',
    label: 'Horizon Editorial',
    labelHi: 'हॉरिज़ॉन एडिटोरियल',
    description: 'Top command strip, floating clock, edge-to-edge prayer band',
  },
  {
    id: 'left_monolith',
    label: 'Left Monolith',
    labelHi: 'लेफ्ट मोनोलिथ',
    description: 'Tall left prayer rail opening to bright sunbeam clock on right',
  },
  {
    id: 'top_cards_bottom_clock',
    label: 'Skyline Top',
    labelHi: 'स्काईलाइन टॉप',
    description: '5 prayer cards across the top, open forest center, bottom hero clock',
  },
  {
    id: 'bento_grid',
    label: 'Bento Grid',
    labelHi: 'बेंटो ग्रिड',
    description: 'Modern asymmetric glass bento mosaic framing a forest window',
  },
  {
    id: 'twin_wing',
    label: 'Twin Wing',
    labelHi: 'ट्विन विंग',
    description: 'Open central sunbeam corridor between slim left & right glass wings',
  },
  {
    id: 'cinema_poster',
    label: 'Cinema Poster',
    labelHi: 'सिनेमा पोस्टर',
    description: 'Oversized stacked clock title card with slim footer prayer ticker',
  },
  {
    id: 'mihrab_arch',
    label: 'Mihrab Arch',
    labelHi: 'मेहराब आर्च',
    description: 'Pointed sanctuary arch holding the clock flanked by split prayers',
  },
  {
    id: 'diagonal_cascade',
    label: 'Sunbeam Cascade',
    labelHi: 'सनबीम कास्केड',
    description: 'Top-left hero clock with diagonal stepped prayer pills on bottom-right',
  },
  {
    id: 'swiss_ledger',
    label: 'Swiss Ledger',
    labelHi: 'स्विस लेजर',
    description: 'Sharp modernist hairline grid pairing oversized clock & prayer table',
  },
  {
    id: 'sunbeam_panorama',
    label: 'Panorama',
    labelHi: 'पैनोरमा',
    description: 'Ultra-minimal centered floating clock with slender bottom prayer bar',
  },
  {
    id: 'control_deck',
    label: 'Control Deck',
    labelHi: 'कंट्रोल डेक',
    description: 'Upper forest wide open, sleek 3-zone glass console deck below',
  },
  {
    id: 'vertical_timeline',
    label: 'Timeline Spine',
    labelHi: 'टाइमलाइन स्पाइन',
    description: 'Vertical glowing prayer timeline on left opening to airy gallery clock',
  },
  {
    id: 'crescent_orbit',
    label: 'Horizon Arc',
    labelHi: 'होराइज़न आर्क',
    description: 'Sweeping luminous horizon arc plotting all 5 prayers above centered clock',
  },
  {
    id: 'floating_island',
    label: 'Floating Island',
    labelHi: 'फ्लोटिंग आइलैंड',
    description: 'Top capsule clock, vast open forest middle, sculpted unified bottom island',
  },
  {
    id: 'magazine_spread',
    label: 'Editorial Spread',
    labelHi: 'एडिटोरियल स्प्रेड',
    description: 'Two-page print spread with vertical stacked clock & numbered prayer index',
  },
  {
    id: 'analog_sanctuary',
    label: 'Analog Dial',
    labelHi: 'एनालॉग डायल',
    description: 'Precision SVG analog watch face paired with spotlight card & prayer strip',
  },
  {
    id: 'sunbeam_split',
    label: 'Sunbeam Split',
    labelHi: 'सनबीम स्प्लिट',
    description: 'Angled frosted curtain matching the sunbeams with open forest hero clock',
  },
  {
    id: 'minimal_corner',
    label: 'Corner Minimal',
    labelHi: 'कॉर्नर मिनिमल',
    description: 'Maximum wallpaper mode with compact corner clock & bottom-right prayer grid',
  },
  {
    id: 'ribbon_canopy',
    label: 'Ribbon Canopy',
    labelHi: 'रिबन कैनोपी',
    description: 'Triple horizontal ribbon framing open mid-forest & double-tier prayer bar',
  },
  {
    id: 'layered_deck',
    label: 'Raised Deck',
    labelHi: 'रेज़्ड डेक',
    description: 'Top clock header above a card shelf where the next prayer rises forward',
  },
  {
    id: 'gallery_frame',
    label: 'Gallery Frame',
    labelHi: 'गैलरी फ्रेम',
    description: 'Museum hairline inset frame with anchored corners & serene centered clock',
  },
  // ── Material Design 3 / Material You (25–44) ──────────────────────────
  {
    id: 'm3_pixel_clock',
    label: 'M3 Pixel Home',
    labelHi: 'M3 पिक्सल होम',
    description: 'Material You At-a-Glance home screen with rounded tonal prayer cards',
    group: 'material',
  },
  {
    id: 'm3_nav_rail',
    label: 'M3 Nav Rail',
    labelHi: 'M3 नेव रेल',
    description: 'Canonical Material 3 left navigation rail with expansive hero sheet',
    group: 'material',
  },
  {
    id: 'm3_tonal_bento',
    label: 'M3 Tonal Bento',
    labelHi: 'M3 टोनल बेंटो',
    description: 'Color-seeded 28px Material You bento blocks around a canopy window',
    group: 'material',
  },
  {
    id: 'm3_squircle_clock',
    label: 'M3 Expressive',
    labelHi: 'M3 एक्सप्रेसिव',
    description: 'Soft squircle clock badge paired with stadium countdown & prayer capsules',
    group: 'material',
  },
  {
    id: 'm3_sheet_drawer',
    label: 'M3 Bottom Sheet',
    labelHi: 'M3 बॉटम शीट',
    description: 'Material 3 persistent bottom sheet with handle over open sunlit forest',
    group: 'material',
  },
  {
    id: 'm3_segmented_bar',
    label: 'M3 Segmented',
    labelHi: 'M3 सेगमेंटेड',
    description: 'Centered clock over a connected Material 3 segmented prayer bar',
    group: 'material',
  },
  {
    id: 'm3_hero_card',
    label: 'M3 Hero Surface',
    labelHi: 'M3 हीरो सरफ़ेस',
    description: 'Large 32px tonal hero container beside stacked right prayer tiles',
    group: 'material',
  },
  {
    id: 'm3_ring_gauge',
    label: 'M3 Progress Ring',
    labelHi: 'M3 प्रोग्रेस रिंग',
    description: 'Thick Material 3 circular progress indicator paired with digital clock & dock',
    group: 'material',
  },
  {
    id: 'm3_chip_cloud',
    label: 'M3 Tonal Chips',
    labelHi: 'M3 टोनल चिप्स',
    description: 'Pixel lock-screen clock with M3 assist chip bar and rounded prayer deck',
    group: 'material',
  },
  {
    id: 'm3_dual_pane',
    label: 'M3 List-Detail',
    labelHi: 'M3 लिस्ट-डिटेल',
    description: 'Canonical Material 3 two-pane list and detail surface layout',
    group: 'material',
  },
  {
    id: 'm3_app_bar',
    label: 'M3 Top App Bar',
    labelHi: 'M3 ऐप बार',
    description: 'Center-aligned Material 3 top app bar framing an airy forest clock',
    group: 'material',
  },
  {
    id: 'm3_stacked_pills',
    label: 'M3 Capsule Stack',
    labelHi: 'M3 कैप्सूल स्टैक',
    description: 'Full-pill tonal prayer capsules stacked beside a display-large clock',
    group: 'material',
  },
  {
    id: 'm3_split_surfaces',
    label: 'M3 Surface Pair',
    labelHi: 'M3 सरफ़ेस पेयर',
    description: 'Twin equal-height 32px tonal surfaces framing an open mist center',
    group: 'material',
  },
  {
    id: 'm3_fab_spotlight',
    label: 'M3 Spotlight FAB',
    labelHi: 'M3 स्पॉटलाइट FAB',
    description: 'Open canopy with a floating M3 extended countdown pill above prayer bar',
    group: 'material',
  },
  {
    id: 'm3_calendar_agenda',
    label: 'M3 Agenda Card',
    labelHi: 'M3 एजेंडा कार्ड',
    description: 'Calendar-style M3 day & clock card paired with clean agenda rows',
    group: 'material',
  },
  {
    id: 'm3_wavy_progress',
    label: 'M3 Wavy Bar',
    labelHi: 'M3 वेवी बार',
    description: 'Expressive wavy linear progress ribbon under a monumental centered clock',
    group: 'material',
  },
  {
    id: 'm3_floating_toolbar',
    label: 'M3 Toolbar Dock',
    labelHi: 'M3 टूलबार डॉक',
    description: 'Bottom floating M3 toolbar pill beneath bold 5-across prayer gallery cards',
    group: 'material',
  },
  {
    id: 'm3_widget_grid',
    label: 'M3 Widget Wall',
    labelHi: 'M3 विजेट वॉल',
    description: 'Curated Android Material You home-screen widget composition',
    group: 'material',
  },
  {
    id: 'm3_side_sheet',
    label: 'M3 Side Sheet',
    labelHi: 'M3 साइड शीट',
    description: 'Docked rounded M3 side sheet on right leaving left forest wide open',
    group: 'material',
  },
  {
    id: 'm3_expressive_hero',
    label: 'M3 Grand Hero',
    labelHi: 'M3 ग्रैंड हीरो',
    description: 'Hero clock stadium, squircle spotlight tile & connected bottom dock',
    group: 'material',
  },
  // ── Apple Designed UI / Liquid Glass (45–64) ──────────────────────────
  {
    id: 'apple_standby',
    label: 'Apple StandBy',
    labelHi: 'एप्पल स्टैंडबाय',
    description: 'iOS StandBy dual-widget split with giant clock & stacked next-prayer card',
    group: 'apple',
  },
  {
    id: 'apple_dynamic_island',
    label: 'Dynamic Island',
    labelHi: 'डायनामिक आइलैंड',
    description: 'Floating top Dynamic Island countdown pill over airy clock & glass prayer bar',
    group: 'apple',
  },
  {
    id: 'apple_vision_window',
    label: 'visionOS Window',
    labelHi: 'विज़नOS विंडो',
    description: 'Spatial frosted glass window floating cleanly with open sunlit forest margins',
    group: 'apple',
  },
  {
    id: 'apple_macos_dock',
    label: 'macOS Dock',
    labelHi: 'मैकOS डॉक',
    description: 'Minimal menu bar, centered desktop clock & elevated 5-tile squircle dock',
    group: 'apple',
  },
  {
    id: 'apple_ios_lockscreen',
    label: 'iOS Lock Screen',
    labelHi: 'iOS लॉक स्क्रीन',
    description: 'Upper sky date & display clock with Live Activity bar & bottom prayer strip',
    group: 'apple',
  },
  {
    id: 'apple_control_center',
    label: 'Control Center',
    labelHi: 'कंट्रोल सेंटर',
    description: 'Symmetrical frosted squircle modules framing an open sunlit forest center',
    group: 'apple',
  },
  {
    id: 'apple_watch_ultra',
    label: 'Watch Ultra Dial',
    labelHi: 'वॉच अल्ट्रा डायल',
    description: 'Precision bezel dial with corner complications & crisp right prayer ledger',
    group: 'apple',
  },
  {
    id: 'apple_tvos_shelf',
    label: 'tvOS Top Shelf',
    labelHi: 'tvOS टॉप शेल्फ़',
    description: 'Apple TV hero shelf over open canopy above elevated 5-across prayer tiles',
    group: 'apple',
  },
  {
    id: 'apple_macos_sidebar',
    label: 'macOS Sidebar',
    labelHi: 'मैकOS साइडबार',
    description: 'Translucent left Finder-style prayer sidebar opening to bright gallery clock',
    group: 'apple',
  },
  {
    id: 'apple_ios_widgets',
    label: 'iOS Widgets',
    labelHi: 'iOS विजेट्स',
    description: 'Smart Stack inspired square clock, countdown card & wide daily prayer widget',
    group: 'apple',
  },
  {
    id: 'apple_liquid_sheet',
    label: 'Liquid Sheet',
    labelHi: 'लिक्विड शीट',
    description: 'Specular rounded Liquid Glass bottom sheet with crisp hairline prayer dividers',
    group: 'apple',
  },
  {
    id: 'apple_weather_glance',
    label: 'Weather Glance',
    labelHi: 'वेदर ग्लांस',
    description: 'Centered Apple Weather hierarchy over serene forest & horizontal schedule pill',
    group: 'apple',
  },
  {
    id: 'apple_spotlight',
    label: 'Spotlight Glass',
    labelHi: 'स्पॉटलाइट ग्लास',
    description: 'Centered command-bar glass hero holding clock, countdown & Sehri-Iftar strip',
    group: 'apple',
  },
  {
    id: 'apple_calendar_day',
    label: 'Calendar Split',
    labelHi: 'कैलेंडर स्प्लिट',
    description: 'Bold left day-view monument paired with hairline-divided right prayer schedule',
    group: 'apple',
  },
  {
    id: 'apple_activity_rings',
    label: 'Activity Rings',
    labelHi: 'एक्टिविटी रिंग्स',
    description: 'Triple concentric Fitness-inspired progress rings paired with bold prayer times',
    group: 'apple',
  },
  {
    id: 'apple_vision_ornament',
    label: 'Spatial Ornament',
    labelHi: 'स्पेशल ऑर्नामेंट',
    description: 'Detached vertical glass clock ornament beside a wide bottom prayer toolbar',
    group: 'apple',
  },
  {
    id: 'apple_ipad_stage',
    label: 'Stage Manager',
    labelHi: 'स्टेज मैनेजर',
    description: 'iPadOS stacked mini prayer strip on left framing a spacious hero clock window',
    group: 'apple',
  },
  {
    id: 'apple_keynote_hero',
    label: 'Keynote Minimal',
    labelHi: 'कीनोट मिनिमल',
    description: 'Quiet Apple Keynote slide with refined typography & hairline bottom prayer row',
    group: 'apple',
  },
  {
    id: 'apple_menubar_float',
    label: 'Floating Menu',
    labelHi: 'फ़्लोटिंग मेन्यू',
    description: 'Pinned top-center glass menu bar above twin rounded Liquid Glass cards',
    group: 'apple',
  },
  {
    id: 'apple_tahoe_zen',
    label: 'Tahoe Liquid',
    labelHi: 'टाहो लिक्विड',
    description: 'Multi-refraction Liquid Glass bezel framing hero clock & elevated prayer capsules',
    group: 'apple',
  },
];

/**
 * Apple Liquid Glass (macOS / iOS / visionOS / tvOS) design tokens tuned for Misty Canopy.
 * Deep translucent smoked-pine blur with crisp specular top rims and refined SF-like contrast.
 */
export const APPLE_MISTY_TOKENS = {
  surface: 'rgba(12, 22, 19, 0.44)',
  surfaceThin: 'rgba(14, 24, 20, 0.34)',
  surfaceElevated: 'rgba(10, 18, 16, 0.62)',
  surfaceSolid: 'rgba(9, 17, 14, 0.78)',
  surfaceActive: 'rgba(124, 232, 198, 0.16)',
  surfaceNext: 'rgba(244, 211, 114, 0.17)',
  islandBg: 'rgba(5, 10, 9, 0.88)',
  border: 'rgba(240, 250, 246, 0.18)',
  borderStrong: 'rgba(245, 252, 248, 0.28)',
  borderActive: 'rgba(124, 232, 198, 0.58)',
  borderNext: 'rgba(244, 211, 114, 0.72)',
  divider: 'rgba(235, 248, 242, 0.12)',
  textPrimary: '#F6FBF8',
  textSecondary: 'rgba(232, 244, 238, 0.74)',
  textTertiary: 'rgba(210, 230, 220, 0.52)',
  mint: '#7CE8C6',
  gold: '#F4D372',
  amber: '#E8894B',
  rose: '#FF6B78',
  blur: 'blur(12px) saturate(145%)',
  blurLight: 'blur(10px) saturate(138%)',
  glassShadow:
    '0 18px 44px -12px rgba(0, 0, 0, 0.52), inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 -1px 0 rgba(255, 255, 255, 0.05)',
  nextShadow:
    '0 22px 48px -10px rgba(0, 0, 0, 0.62), 0 0 24px rgba(244, 211, 114, 0.18), inset 0 1px 0 rgba(255, 247, 214, 0.38)',
  dockShadow:
    '0 24px 54px -14px rgba(0, 0, 0, 0.65), inset 0 1px 0 rgba(255, 255, 255, 0.26)',
  sheen:
    'linear-gradient(145deg, rgba(255, 255, 255, 0.13) 0%, rgba(255, 255, 255, 0.03) 42%, rgba(255, 255, 255, 0.0) 100%)',
} as const;

/**
 * Forest-seeded Material Design 3 (Material You) dark tonal color system.
 * Generated from the Misty Canopy pine-emerald & sunlit chartreuse-gold hues.
 */
export const M3_MISTY_TOKENS = {
  surface: 'rgba(13, 21, 18, 0.78)',
  surfaceDim: 'rgba(9, 15, 13, 0.86)',
  surfaceContainerLowest: 'rgba(7, 13, 11, 0.90)',
  surfaceContainerLow: 'rgba(15, 25, 21, 0.82)',
  surfaceContainer: 'rgba(20, 32, 27, 0.82)',
  surfaceContainerHigh: 'rgba(27, 42, 36, 0.84)',
  surfaceContainerHighest: 'rgba(35, 53, 46, 0.86)',
  primary: '#7CE8C6',
  onPrimary: '#062018',
  primaryContainer: 'rgba(28, 72, 58, 0.86)',
  onPrimaryContainer: '#C8FBE9',
  secondary: '#F4D372',
  onSecondary: '#261C00',
  secondaryContainer: 'rgba(66, 54, 18, 0.88)',
  onSecondaryContainer: '#FDEAA8',
  tertiary: '#E8A878',
  tertiaryContainer: 'rgba(72, 42, 22, 0.86)',
  onTertiaryContainer: '#FFE0C7',
  onSurface: '#ECF4F0',
  onSurfaceVariant: '#B2C6BE',
  outline: 'rgba(164, 198, 184, 0.24)',
  outlineVariant: 'rgba(164, 198, 184, 0.14)',
  scrimBlur: 'blur(10px) saturate(130%)',
  elevation1: '0 8px 24px -6px rgba(0, 0, 0, 0.48)',
  elevation2: '0 14px 36px -8px rgba(0, 0, 0, 0.56)',
} as const;

const MISTY_CANOPY_LAYOUT_ID_SET = new Set<string>(
  MISTY_CANOPY_LAYOUT_OPTIONS.map((o) => o.id)
);

export function normalizeMistyCanopyLayoutVariant(value: unknown): MistyCanopyLayoutVariant {
  if (typeof value === 'string' && MISTY_CANOPY_LAYOUT_ID_SET.has(value)) {
    return value as MistyCanopyLayoutVariant;
  }
  return 'canopy';
}

export function loadMistyCanopyLayoutVariant(): MistyCanopyLayoutVariant {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return normalizeMistyCanopyLayoutVariant(
        window.localStorage.getItem(MISTY_CANOPY_LAYOUT_STORAGE_KEY)
      );
    }
  } catch {
    // Ignore storage access errors
  }
  return 'canopy';
}

export function saveMistyCanopyLayoutVariant(variant: MistyCanopyLayoutVariant): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MISTY_CANOPY_LAYOUT_STORAGE_KEY, variant);
    }
  } catch {
    // Ignore storage access errors
  }
}

/**
 * Curated palette sampled directly from the Misty Canopy forest wallpaper:
 *  - 60% deep pine forest shadow & unobstructed sunbeam photography
 *  - 30% smoked pine translucent sanctuary glass
 *  - 10% sunlit chartreuse-gold & misty sage-mint highlights (sparing autumn maple amber)
 */
export const MISTY_CANOPY_PALETTE = {
  canvasBg: '#04110E',
  pineDeep: '#051612',
  pineMid: '#0A251E',
  cardRgb: '5, 20, 16',
  nextCardRgb: '12, 34, 24',
  glassSurface: 'rgba(5, 20, 16, 0.56)',
  glassSurfaceStrong: 'rgba(4, 16, 13, 0.74)',
  glassSurfaceCurrent: 'rgba(7, 29, 23, 0.68)',
  glassSurfaceNext: 'rgba(11, 31, 22, 0.74)',
  glassBorder: 'rgba(190, 238, 220, 0.16)',
  glassBorderSoft: 'rgba(190, 238, 220, 0.10)',
  currentCardBorder: 'rgba(124, 232, 198, 0.60)',
  nextCardBorder: '#F4D372',
  nextCardRing: 'rgba(244, 211, 114, 0.24)',
  mistMint: '#7CE8C6',
  sunGold: '#F4D372',
  sunChartreuse: '#D9E879',
  autumnAmber: '#E8894B',
  autumnMaple: '#C95B3D',
  textMain: '#F4FAF6',
  textMuted: 'rgba(220, 240, 230, 0.74)',
  textSubtle: 'rgba(200, 228, 216, 0.56)',
  badgeDarkText: '#061511',
  tickerBg: 'rgba(4, 15, 12, 0.82)',
  tickerBorder: 'rgba(124, 232, 198, 0.28)',
  countdownProgressRing: '#7CE8C6',
  countdownProgressRingEnd: '#F4D372',
  backdropFilter: 'blur(10px) saturate(130%)',
  dockBackdropFilter: 'blur(12px) saturate(135%)',
  cardShadow:
    '0 18px 42px -12px rgba(0, 0, 0, 0.58), inset 0 1px 0 rgba(220, 248, 235, 0.14)',
  nextCardShadow:
    '0 20px 44px -10px rgba(0, 0, 0, 0.66), 0 0 26px rgba(244, 211, 114, 0.22), inset 0 1px 0 rgba(254, 243, 199, 0.30)',
  surfaceGradient:
    'linear-gradient(155deg, rgba(255, 255, 255, 0.055) 0%, rgba(124, 232, 198, 0.025) 45%, rgba(2, 10, 8, 0.24) 100%)',
  nextCardGradient:
    'linear-gradient(180deg, rgba(244, 211, 114, 0.16) 0%, rgba(124, 232, 198, 0.05) 55%, rgba(4, 14, 11, 0.28) 100%)',
  scrimTopBottom:
    'linear-gradient(180deg, rgba(3, 13, 11, 0.62) 0%, rgba(3, 13, 11, 0.16) 20%, rgba(3, 13, 11, 0.12) 56%, rgba(2, 10, 8, 0.72) 88%, rgba(2, 9, 7, 0.86) 100%)',
  scrimRadial:
    'radial-gradient(ellipse 88% 72% at 32% 46%, rgba(3, 13, 11, 0.36) 0%, rgba(3, 13, 11, 0.08) 54%, rgba(2, 9, 7, 0.42) 100%)',
  previewGradient:
    'linear-gradient(135deg, #061A15 0%, #113C31 38%, #2E6452 56%, #7C5C2A 78%, #04110E 100%)',
} as const;

export const MISTY_CANOPY_DUST: TvThemeDustPalette = {
  bokehCoreRgb: '244, 211, 114',
  bokehMidRgb: '124, 232, 198',
  bokehOuterRgb: '26, 98, 78',
  accentBokehCoreRgb: '255, 245, 205',
  accentBokehMidRgb: '232, 137, 75',
  accentBokehOuterRgb: '124, 232, 198',
  moteCoreRgb: '244, 250, 246',
  moteMidRgb: '217, 232, 121',
  moteOuterRgb: '124, 232, 198',
  alphaMultiplier: 0.62,
};

export interface MistyCanopyMote {
  id: string;
  leftPct: number;
  topPct: number;
  sizePx: number;
  color: string;
  opacity: number;
  durationSec: number;
  delaySec: number;
}

/** Deterministic sunbeam pollen motes drifting along the wallpaper's diagonal light angle. */
export const MISTY_CANOPY_MOTES: readonly MistyCanopyMote[] = [
  { id: 'mc1', leftPct: 12, topPct: 26, sizePx: 2.5, color: '#F4D372', opacity: 0.42, durationSec: 26, delaySec: -2 },
  { id: 'mc2', leftPct: 22, topPct: 48, sizePx: 3, color: '#D9E879', opacity: 0.34, durationSec: 32, delaySec: -9 },
  { id: 'mc3', leftPct: 30, topPct: 32, sizePx: 2, color: '#F4FAF6', opacity: 0.36, durationSec: 29, delaySec: -5 },
  { id: 'mc4', leftPct: 39, topPct: 58, sizePx: 2.5, color: '#7CE8C6', opacity: 0.32, durationSec: 34, delaySec: -14 },
  { id: 'mc5', leftPct: 48, topPct: 40, sizePx: 3, color: '#F4D372', opacity: 0.38, durationSec: 28, delaySec: -7 },
  { id: 'mc6', leftPct: 58, topPct: 64, sizePx: 2, color: '#E8894B', opacity: 0.28, durationSec: 36, delaySec: -11 },
  { id: 'mc7', leftPct: 66, topPct: 28, sizePx: 2.5, color: '#D9E879', opacity: 0.30, durationSec: 31, delaySec: -4 },
  { id: 'mc8', leftPct: 76, topPct: 52, sizePx: 2, color: '#F4FAF6', opacity: 0.30, durationSec: 33, delaySec: -16 },
  { id: 'mc9', leftPct: 84, topPct: 34, sizePx: 3, color: '#7CE8C6', opacity: 0.28, durationSec: 30, delaySec: -8 },
  { id: 'mc10', leftPct: 44, topPct: 72, sizePx: 2.5, color: '#F4D372', opacity: 0.32, durationSec: 35, delaySec: -13 },
];

/** Builds cohesive Countdown & Active Namaz takeover glass tokens for Misty Canopy. */
export function buildMistyCanopyLiquidSpecialTheme(): AppleLiquidGlassTheme {
  const p = MISTY_CANOPY_PALETTE;
  return {
    id: 'lg_tvos_dark_glass',
    index: 5,
    name: 'Misty Canopy',
    nameHi: 'मिस्टी कैनोपी',
    subtitle: 'Sunlit misty pine forest sanctuary with open asymmetric layout & horizon prayer dock',
    bg: p.previewGradient,
    glow1: p.mistMint,
    glow2: p.sunGold,
    cardBg: p.glassSurfaceStrong,
    cardBorder: p.glassBorder,
    nextBg: p.glassSurfaceNext,
    nextBorder: p.nextCardBorder,
    activeBg: p.glassSurfaceCurrent,
    activeBorder: p.currentCardBorder,
    centerBg: p.glassSurfaceStrong,
    centerBorder: p.glassBorder,
    textMain: p.textMain,
    accentGold: p.sunGold,
    accentEmerald: p.mistMint,
    badgeTextDark: p.badgeDarkText,
    tickerBg: p.tickerBg,
    isLight: false,
  };
}

/** Builds cohesive AmbientCard (Time Alert / Prohibited / Reflection) tokens for Misty Canopy. */
export function buildMistyCanopyAmbientVariant(
  themeId: TvThemeId,
  themeLabel: string
): AmbientCardThemeVariant {
  const p = MISTY_CANOPY_PALETTE;
  return {
    family: 'theme-2',
    themeId,
    themeLabel,
    isLight: false,
    useAppleWatchDial: false,
    showGeometricFiligree: false,
    outerRadiusPx: 20,
    innerRadiusPx: 14,
    backdropFilter: p.backdropFilter,
    surfaceBg: p.glassSurfaceStrong,
    surfaceGradient: p.surfaceGradient,
    surfaceBorder: p.glassBorder,
    cardShadow: p.cardShadow,
    alertBorder: p.nextCardBorder,
    alertShadow: p.nextCardShadow,
    alertBadgeBg: 'rgba(244, 211, 114, 0.16)',
    alertBadgeBorder: p.nextCardBorder,
    alertBadgeText: p.sunGold,
    alertBoxBg: 'rgba(3, 13, 10, 0.76)',
    alertBoxBorder: 'rgba(244, 211, 114, 0.34)',
    alertBoxDivider: 'rgba(244, 211, 114, 0.20)',
    alertProgressGradient: `linear-gradient(90deg, ${p.mistMint} 0%, ${p.sunChartreuse} 52%, ${p.sunGold} 100%)`,
    prohibitedBorder: 'rgba(251, 113, 133, 0.68)',
    prohibitedShadow:
      '0 18px 42px -6px rgba(0, 0, 0, 0.62), 0 0 26px rgba(244, 63, 94, 0.22), inset 0 1px 0 rgba(253, 164, 175, 0.24)',
    prohibitedBadgeBg: 'rgba(159, 18, 57, 0.44)',
    prohibitedBadgeBorder: 'rgba(251, 113, 133, 0.72)',
    prohibitedBadgeText: '#FECDD3',
    prohibitedBoxBg: 'rgba(69, 10, 26, 0.48)',
    prohibitedBoxBorder: 'rgba(251, 113, 133, 0.46)',
    prohibitedBoxDivider: 'rgba(251, 113, 133, 0.26)',
    prohibitedAccent: '#FB7185',
    prohibitedLabelText: '#FECDD3',
    prohibitedBodyText: '#FFE4E6',
    prohibitedProgressGradient: `linear-gradient(90deg, #F43F5E 0%, ${p.sunGold} 100%)`,
    glowPrimary: p.mistMint,
    glowSecondary: p.sunGold,
    textMain: p.textMain,
    textMuted: p.textMuted,
    accentGold: p.sunGold,
    accentEmerald: p.mistMint,
    badgeTextDark: p.badgeDarkText,
    dividerColor: 'rgba(190, 238, 220, 0.16)',
    progressTrackBg: 'rgba(244, 250, 246, 0.14)',
    reflectionBadgeBg: 'rgba(124, 232, 198, 0.14)',
    reflectionBadgeBorder: p.currentCardBorder,
    reflectionBadgeText: p.mistMint,
    rightPanelBg: p.glassSurfaceNext,
    rightPanelGradient: p.nextCardGradient,
    rightPanelBorder: p.nextCardBorder,
    rightPanelShadow: p.nextCardShadow,
    rightBadgeBg: 'rgba(244, 211, 114, 0.18)',
    rightBadgeBorder: p.nextCardBorder,
    rightBadgeText: p.sunGold,
    subBoxBg: 'rgba(3, 13, 10, 0.62)',
    subBoxBorder: p.glassBorderSoft,
    subBoxHighlightBorder: p.currentCardBorder,
    controlBg: 'rgba(7, 29, 23, 0.64)',
    controlBorder: p.glassBorder,
    dotInactiveBg: 'rgba(244, 250, 246, 0.24)',
  };
}
