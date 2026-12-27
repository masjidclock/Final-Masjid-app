import React, { useEffect, useId, useRef, useState } from 'react';
import {
  AMBIENT_NOTIFICATION_DISPLAY_SEC,
  PRAYER_CHANGE_DISPLAY_SEC,
  type ActivePrayerChangePayload,
  type ActiveProhibitedPayload,
} from '../utils/ambientCardLogic';
import type { AmbientCardThemeVariant } from '../utils/tvThemes';
import type { AppleWatchDialStyle } from '../themes/appleThemes';
import { AppleLiquidWatchDial } from './AppleLiquidGlassComponents';
import { isAndroidTvWebViewRuntime } from '../utils/marqueeScrollLogic';
import { createTvAnimationLoop } from '../utils/tvAnimationEngine';
import { useTvAnimationProfile } from '../hooks/useTvAnimationProfile';
import {
  computeBreathingPulse,
  createSmoothCountdownTracker,
  sampleSmoothCountdownProgress,
  syncSmoothCountdownTracker,
} from '../utils/smoothCountdownProgress';
import {
  buildSnowDotSprite,
  buildSnowflakeSpriteBank,
  resolveSnowParticleKind,
  resolveSnowflakeRotationIndex,
  SNOWFLAKE_SYMMETRY_DEG,
  SNOWFLAKE_VARIANT_COUNT,
} from '../utils/snowflakeSprites';
import {
  buildBulbousDomePath,
  buildCypressPath,
  buildPointedArchPath,
  isTheme1RedesignedMosque,
  RAMADAN_HANGING_LANTERNS,
  THEME_1_CYPRESS_TREES,
  THEME_1_MOSQUE_GEOMETRY,
  THEME_1_SKY_STARS,
} from '../utils/theme1MosqueBackdrop';

/**
 * MasjidTV Portable Theme Pack
 * Zero-dependency React + TypeScript bundle exported for drop-in reuse.
 * Themes-1: midnight, fajr, dhuhr, asr, maghrib, emerald, obsidian, classic, ramadan, eid_fitr, eid_adha
 * Themes-2: electric_purple, tvos_dark_glass, visionos_clear_frost, standby_night_red, daylight_ceramic_white, macos_tahoe_emerald, natural_titanium, desert_titanium_gold, space_black_macbook, midnight_anodized_blue, watch_ultra_wayfinder, tahajjud_indigo_aerial, fajr_rose_gold, asr_golden_warmth, maghrib_twilight_violet, makkah_kiswah_gold, alaqsa_cobalt_gold, apple_park_sage, hig_contrast_dark
 */

export type ExportedThemeId =
  | 'midnight'
  | 'fajr'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'emerald'
  | 'obsidian'
  | 'classic'
  | 'ramadan'
  | 'eid_fitr'
  | 'eid_adha'
  | 'electric_purple'
  | 'tvos_dark_glass'
  | 'visionos_clear_frost'
  | 'standby_night_red'
  | 'daylight_ceramic_white'
  | 'macos_tahoe_emerald'
  | 'natural_titanium'
  | 'desert_titanium_gold'
  | 'space_black_macbook'
  | 'midnight_anodized_blue'
  | 'watch_ultra_wayfinder'
  | 'tahajjud_indigo_aerial'
  | 'fajr_rose_gold'
  | 'asr_golden_warmth'
  | 'maghrib_twilight_violet'
  | 'makkah_kiswah_gold'
  | 'alaqsa_cobalt_gold'
  | 'apple_park_sage'
  | 'hig_contrast_dark';
export type ParticleStyle = 'fireflies' | 'both' | 'bokeh' | 'dust' | 'off';

export interface AppleTvTheme {
  id: number;
  name: string;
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

export const APPLE_THEMES: AppleTvTheme[] = [
  {
    "id": 1,
    "name": "tvOS 26 Dark Glass",
    "bg": "linear-gradient(145deg, #071318 0%, #0C232A 48%, #050B10 100%)",
    "glow1": "#10B981",
    "glow2": "#F59E0B",
    "cardBg": "rgba(18, 34, 42, 0.56)",
    "cardBorder": "rgba(255, 255, 255, 0.16)",
    "nextBg": "rgba(28, 46, 54, 0.72)",
    "nextBorder": "#FBBF24",
    "activeBg": "rgba(16, 48, 46, 0.72)",
    "activeBorder": "#34D399",
    "centerBg": "rgba(17, 35, 44, 0.68)",
    "centerBorder": "rgba(251, 191, 36, 0.55)",
    "textMain": "#F8FAFC",
    "accentGold": "#FBBF24",
    "accentEmerald": "#34D399",
    "badgeTextDark": "#06110E",
    "tickerBg": "rgba(8, 18, 24, 0.85)"
  },
  {
    "id": 2,
    "name": "visionOS Clear Frost",
    "bg": "linear-gradient(135deg, #16213E 0%, #1F3A52 50%, #0F172A 100%)",
    "glow1": "#38BDF8",
    "glow2": "#FBBF24",
    "cardBg": "rgba(255, 255, 255, 0.12)",
    "cardBorder": "rgba(255, 255, 255, 0.28)",
    "nextBg": "rgba(255, 255, 255, 0.20)",
    "nextBorder": "#FDE047",
    "activeBg": "rgba(56, 189, 248, 0.18)",
    "activeBorder": "#7DD3FC",
    "centerBg": "rgba(255, 255, 255, 0.16)",
    "centerBorder": "rgba(255, 255, 255, 0.35)",
    "textMain": "#FFFFFF",
    "accentGold": "#FDE047",
    "accentEmerald": "#38BDF8",
    "badgeTextDark": "#090D16",
    "tickerBg": "rgba(15, 23, 42, 0.78)"
  },
  {
    "id": 3,
    "name": "StandBy Night Red (OLED)",
    "bg": "radial-gradient(circle at 50% 40%, #160404 0%, #000000 85%)",
    "glow1": "#DC2626",
    "glow2": "#991B1B",
    "cardBg": "rgba(24, 6, 6, 0.78)",
    "cardBorder": "rgba(248, 113, 113, 0.24)",
    "nextBg": "rgba(42, 8, 8, 0.88)",
    "nextBorder": "#EF4444",
    "activeBg": "rgba(34, 10, 10, 0.84)",
    "activeBorder": "#FB7185",
    "centerBg": "rgba(30, 6, 6, 0.86)",
    "centerBorder": "rgba(239, 68, 68, 0.55)",
    "textMain": "#FCA5A5",
    "accentGold": "#F87171",
    "accentEmerald": "#FB7185",
    "badgeTextDark": "#190202",
    "tickerBg": "rgba(18, 3, 3, 0.92)"
  },
  {
    "id": 4,
    "name": "Daylight Ceramic White",
    "bg": "linear-gradient(145deg, #F5F3EE 0%, #EAE6DC 55%, #DFD9CC 100%)",
    "glow1": "#D97706",
    "glow2": "#059669",
    "cardBg": "rgba(255, 255, 255, 0.78)",
    "cardBorder": "rgba(15, 23, 42, 0.12)",
    "nextBg": "rgba(255, 251, 235, 0.94)",
    "nextBorder": "#D97706",
    "activeBg": "rgba(236, 253, 245, 0.92)",
    "activeBorder": "#059669",
    "centerBg": "rgba(255, 255, 255, 0.88)",
    "centerBorder": "rgba(217, 119, 6, 0.45)",
    "textMain": "#111827",
    "accentGold": "#B45309",
    "accentEmerald": "#047857",
    "badgeTextDark": "#FFFFFF",
    "tickerBg": "rgba(6, 78, 59, 0.95)",
    "isLight": true
  },
  {
    "id": 5,
    "name": "macOS Tahoe Tinted Emerald",
    "bg": "linear-gradient(150deg, #041F1A 0%, #0A362C 50%, #03120F 100%)",
    "glow1": "#34D399",
    "glow2": "#FACC15",
    "cardBg": "rgba(8, 42, 34, 0.62)",
    "cardBorder": "rgba(167, 243, 208, 0.18)",
    "nextBg": "rgba(14, 58, 46, 0.78)",
    "nextBorder": "#FACC15",
    "activeBg": "rgba(12, 54, 44, 0.78)",
    "activeBorder": "#34D399",
    "centerBg": "rgba(10, 46, 38, 0.74)",
    "centerBorder": "rgba(250, 204, 21, 0.5)",
    "textMain": "#ECFDF5",
    "accentGold": "#FACC15",
    "accentEmerald": "#34D399",
    "badgeTextDark": "#022C22",
    "tickerBg": "rgba(3, 22, 18, 0.88)"
  },
  {
    "id": 6,
    "name": "Natural Titanium (iPhone Pro)",
    "bg": "linear-gradient(145deg, #1C1B19 0%, #2C2A26 50%, #141312 100%)",
    "glow1": "#D6CBBF",
    "glow2": "#F59E0B",
    "cardBg": "rgba(46, 43, 39, 0.62)",
    "cardBorder": "rgba(231, 224, 214, 0.20)",
    "nextBg": "rgba(62, 56, 48, 0.78)",
    "nextBorder": "#FBBF24",
    "activeBg": "rgba(48, 54, 50, 0.75)",
    "activeBorder": "#A3E635",
    "centerBg": "rgba(52, 48, 43, 0.72)",
    "centerBorder": "rgba(231, 224, 214, 0.35)",
    "textMain": "#F5F2EB",
    "accentGold": "#FBBF24",
    "accentEmerald": "#A3E635",
    "badgeTextDark": "#141312",
    "tickerBg": "rgba(22, 20, 18, 0.88)"
  },
  {
    "id": 7,
    "name": "Desert Titanium Gold",
    "bg": "linear-gradient(145deg, #211913 0%, #38291E 50%, #140F0B 100%)",
    "glow1": "#E5B98A",
    "glow2": "#F59E0B",
    "cardBg": "rgba(56, 42, 31, 0.58)",
    "cardBorder": "rgba(243, 213, 181, 0.22)",
    "nextBg": "rgba(74, 54, 38, 0.76)",
    "nextBorder": "#F59E0B",
    "activeBg": "rgba(44, 58, 49, 0.72)",
    "activeBorder": "#34D399",
    "centerBg": "rgba(64, 47, 34, 0.72)",
    "centerBorder": "rgba(245, 158, 11, 0.52)",
    "textMain": "#FDF8F3",
    "accentGold": "#FCD34D",
    "accentEmerald": "#34D399",
    "badgeTextDark": "#1A120B",
    "tickerBg": "rgba(24, 17, 12, 0.90)"
  },
  {
    "id": 8,
    "name": "Space Black MacBook Pro",
    "bg": "linear-gradient(160deg, #090A0D 0%, #14161D 50%, #050608 100%)",
    "glow1": "#6366F1",
    "glow2": "#F59E0B",
    "cardBg": "rgba(24, 27, 36, 0.68)",
    "cardBorder": "rgba(255, 255, 255, 0.14)",
    "nextBg": "rgba(34, 38, 50, 0.82)",
    "nextBorder": "#FBBF24",
    "activeBg": "rgba(24, 42, 46, 0.78)",
    "activeBorder": "#22D3EE",
    "centerBg": "rgba(28, 32, 42, 0.78)",
    "centerBorder": "rgba(255, 255, 255, 0.28)",
    "textMain": "#F8FAFC",
    "accentGold": "#FBBF24",
    "accentEmerald": "#22D3EE",
    "badgeTextDark": "#090A0D",
    "tickerBg": "rgba(10, 12, 16, 0.92)"
  },
  {
    "id": 9,
    "name": "Midnight Anodized Blue",
    "bg": "linear-gradient(145deg, #070E1F 0%, #102142 52%, #040812 100%)",
    "glow1": "#3B82F6",
    "glow2": "#FBBF24",
    "cardBg": "rgba(16, 33, 66, 0.58)",
    "cardBorder": "rgba(147, 197, 253, 0.20)",
    "nextBg": "rgba(24, 46, 88, 0.76)",
    "nextBorder": "#FBBF24",
    "activeBg": "rgba(14, 52, 74, 0.76)",
    "activeBorder": "#38BDF8",
    "centerBg": "rgba(20, 40, 78, 0.72)",
    "centerBorder": "rgba(251, 191, 36, 0.52)",
    "textMain": "#F1F5F9",
    "accentGold": "#FBBF24",
    "accentEmerald": "#38BDF8",
    "badgeTextDark": "#060B19",
    "tickerBg": "rgba(7, 14, 31, 0.90)"
  },
  {
    "id": 10,
    "name": "Apple Watch Ultra Wayfinder",
    "bg": "linear-gradient(150deg, #0B0D10 0%, #191D24 50%, #07080A 100%)",
    "glow1": "#FF6B00",
    "glow2": "#10B981",
    "cardBg": "rgba(26, 30, 38, 0.72)",
    "cardBorder": "rgba(255, 255, 255, 0.16)",
    "nextBg": "rgba(44, 30, 20, 0.84)",
    "nextBorder": "#FF6B00",
    "activeBg": "rgba(20, 46, 38, 0.80)",
    "activeBorder": "#10B981",
    "centerBg": "rgba(32, 36, 44, 0.82)",
    "centerBorder": "#FF6B00",
    "textMain": "#FFFFFF",
    "accentGold": "#FF8A3D",
    "accentEmerald": "#10B981",
    "badgeTextDark": "#0B0D10",
    "tickerBg": "rgba(12, 14, 18, 0.92)"
  },
  {
    "id": 11,
    "name": "Tahajjud Deep Indigo Aerial",
    "bg": "linear-gradient(145deg, #0D0B26 0%, #1E1B4B 50%, #09071A 100%)",
    "glow1": "#818CF8",
    "glow2": "#FBBF24",
    "cardBg": "rgba(30, 27, 75, 0.55)",
    "cardBorder": "rgba(199, 210, 254, 0.20)",
    "nextBg": "rgba(49, 46, 129, 0.72)",
    "nextBorder": "#FDE047",
    "activeBg": "rgba(30, 58, 95, 0.72)",
    "activeBorder": "#38BDF8",
    "centerBg": "rgba(39, 36, 98, 0.68)",
    "centerBorder": "rgba(253, 224, 71, 0.48)",
    "textMain": "#EEF2FF",
    "accentGold": "#FDE047",
    "accentEmerald": "#38BDF8",
    "badgeTextDark": "#0D0B26",
    "tickerBg": "rgba(13, 11, 38, 0.88)"
  },
  {
    "id": 12,
    "name": "Fajr Dawn Rose-Gold",
    "bg": "linear-gradient(145deg, #1E1326 0%, #3B1F3A 50%, #140D1C 100%)",
    "glow1": "#F472B6",
    "glow2": "#FBBF24",
    "cardBg": "rgba(54, 29, 56, 0.56)",
    "cardBorder": "rgba(251, 207, 232, 0.20)",
    "nextBg": "rgba(76, 38, 68, 0.74)",
    "nextBorder": "#FCD34D",
    "activeBg": "rgba(42, 48, 72, 0.72)",
    "activeBorder": "#67E8F9",
    "centerBg": "rgba(64, 34, 62, 0.70)",
    "centerBorder": "rgba(252, 211, 77, 0.50)",
    "textMain": "#FDF2F8",
    "accentGold": "#FCD34D",
    "accentEmerald": "#67E8F9",
    "badgeTextDark": "#1E1326",
    "tickerBg": "rgba(24, 14, 30, 0.88)"
  },
  {
    "id": 13,
    "name": "Asr Golden Hour Warmth",
    "bg": "linear-gradient(145deg, #241709 0%, #452B0E 50%, #170E05 100%)",
    "glow1": "#F59E0B",
    "glow2": "#10B981",
    "cardBg": "rgba(62, 39, 14, 0.58)",
    "cardBorder": "rgba(253, 230, 138, 0.22)",
    "nextBg": "rgba(86, 54, 18, 0.76)",
    "nextBorder": "#FDE047",
    "activeBg": "rgba(28, 58, 44, 0.74)",
    "activeBorder": "#34D399",
    "centerBg": "rgba(74, 46, 16, 0.72)",
    "centerBorder": "rgba(253, 224, 71, 0.55)",
    "textMain": "#FFFBEB",
    "accentGold": "#FDE047",
    "accentEmerald": "#34D399",
    "badgeTextDark": "#1C1105",
    "tickerBg": "rgba(28, 18, 7, 0.90)"
  },
  {
    "id": 14,
    "name": "Maghrib Twilight Violet",
    "bg": "linear-gradient(145deg, #170E29 0%, #2E1A47 50%, #0E081A 100%)",
    "glow1": "#C084FC",
    "glow2": "#FB923C",
    "cardBg": "rgba(44, 25, 68, 0.58)",
    "cardBorder": "rgba(233, 213, 255, 0.20)",
    "nextBg": "rgba(64, 34, 92, 0.76)",
    "nextBorder": "#FDBA74",
    "activeBg": "rgba(28, 52, 68, 0.74)",
    "activeBorder": "#38BDF8",
    "centerBg": "rgba(54, 30, 80, 0.72)",
    "centerBorder": "rgba(253, 186, 116, 0.52)",
    "textMain": "#FAF5FF",
    "accentGold": "#FDBA74",
    "accentEmerald": "#38BDF8",
    "badgeTextDark": "#170E29",
    "tickerBg": "rgba(20, 11, 34, 0.90)"
  },
  {
    "id": 15,
    "name": "Makkah Kiswah Pitch & 24K Gold",
    "bg": "radial-gradient(circle at 50% 35%, #14120E 0%, #000000 85%)",
    "glow1": "#D97706",
    "glow2": "#FBBF24",
    "cardBg": "rgba(18, 16, 12, 0.82)",
    "cardBorder": "rgba(251, 191, 36, 0.26)",
    "nextBg": "rgba(34, 28, 16, 0.92)",
    "nextBorder": "#FBBF24",
    "activeBg": "rgba(16, 32, 24, 0.88)",
    "activeBorder": "#10B981",
    "centerBg": "rgba(24, 20, 14, 0.88)",
    "centerBorder": "#FBBF24",
    "textMain": "#FFFBEB",
    "accentGold": "#FBBF24",
    "accentEmerald": "#10B981",
    "badgeTextDark": "#090806",
    "tickerBg": "rgba(12, 10, 7, 0.95)"
  },
  {
    "id": 16,
    "name": "Al-Aqsa Cobalt & Gold",
    "bg": "linear-gradient(145deg, #06162E 0%, #0D2D5E 50%, #040D1C 100%)",
    "glow1": "#0284C7",
    "glow2": "#FACC15",
    "cardBg": "rgba(12, 42, 86, 0.58)",
    "cardBorder": "rgba(125, 211, 252, 0.22)",
    "nextBg": "rgba(18, 56, 110, 0.76)",
    "nextBorder": "#FACC15",
    "activeBg": "rgba(12, 62, 68, 0.76)",
    "activeBorder": "#2DD4BF",
    "centerBg": "rgba(15, 48, 98, 0.72)",
    "centerBorder": "#FACC15",
    "textMain": "#F0F9FF",
    "accentGold": "#FACC15",
    "accentEmerald": "#2DD4BF",
    "badgeTextDark": "#040D1C",
    "tickerBg": "rgba(6, 20, 42, 0.90)"
  },
  {
    "id": 17,
    "name": "Apple Park Glass & Sage",
    "bg": "linear-gradient(145deg, #101C18 0%, #1D332B 50%, #0A120F 100%)",
    "glow1": "#6EE7B7",
    "glow2": "#FDE68A",
    "cardBg": "rgba(28, 48, 41, 0.56)",
    "cardBorder": "rgba(209, 250, 229, 0.18)",
    "nextBg": "rgba(38, 66, 56, 0.74)",
    "nextBorder": "#FDE68A",
    "activeBg": "rgba(26, 62, 54, 0.74)",
    "activeBorder": "#6EE7B7",
    "centerBg": "rgba(33, 56, 48, 0.70)",
    "centerBorder": "rgba(253, 230, 138, 0.45)",
    "textMain": "#ECFDF5",
    "accentGold": "#FDE68A",
    "accentEmerald": "#6EE7B7",
    "badgeTextDark": "#0A120F",
    "tickerBg": "rgba(12, 22, 18, 0.88)"
  },
  {
    "id": 18,
    "name": "HIG Increased Contrast Dark",
    "bg": "#000000",
    "glow1": "#000000",
    "glow2": "#000000",
    "cardBg": "#0D1117",
    "cardBorder": "#6E7681",
    "nextBg": "#161B22",
    "nextBorder": "#FFD60A",
    "activeBg": "#0F241D",
    "activeBorder": "#32D74B",
    "centerBg": "#11161F",
    "centerBorder": "#FFD60A",
    "textMain": "#FFFFFF",
    "accentGold": "#FFD60A",
    "accentEmerald": "#32D74B",
    "badgeTextDark": "#000000",
    "tickerBg": "#0D1117"
  }
];

export interface ExportedThemeDefinition {
  id: ExportedThemeId;
  kind: 'svg-mosque' | 'backdrop-occasion';
  label: string;
  hiLabel: string;
  subtitle: string;
  skyStops: [string, string, string, string, string];
  horizonGlowColor: string;
  horizonGlowOpacity: number;
  celestialType: 'moon' | 'crescent' | 'dawn-sun' | 'sun' | 'sunset-sun';
  celestialPrimary: string;
  celestialSecondary: string;
  showStars: boolean;
  starsOpacity: number;
  marbleLight: string;
  marbleMid: string;
  marbleDark: string;
  archGlowStops: [string, string, string];
  foliageColor: string;
  trunkColor: string;
  groundTopColor: string;
  groundBottomColor: string;
  overlayGradient: string;
  cardPalette: {
    cardRgb: string;
    nextCardRgb: string;
    badgeBg: string;
    borderColor: string;
    currentBorderColor: string;
    nextBorderColor: string;
    nextRingColor: string;
    accentColor: string;
    dialCenter: string;
    dialEdge: string;
    dialAccent: string;
  };
  particlePalette: {
    bokehCore: string;
    bokehRim: string;
    bokehGlow: string;
    accentBokehCore: string;
    accentBokehRim: string;
    dustCore: string;
    dustGlow: string;
  };
  appleTheme?: AppleTvTheme | null;
}

export const EXPORTED_THEMES: Record<ExportedThemeId, ExportedThemeDefinition> = {
  "midnight": {
    "id": "midnight",
    "kind": "svg-mosque",
    "label": "Midnight Classic",
    "hiLabel": "मध्यरात्रि • चांदनी रात",
    "subtitle": "Deep Sapphire Sky, Full Moon & Glowing Marble Terrace",
    "skyStops": [
      "#020612",
      "#040e24",
      "#081a3d",
      "#0b2452",
      "#040c1e"
    ],
    "horizonGlowColor": "#3b82f6",
    "horizonGlowOpacity": 0.12,
    "celestialType": "moon",
    "celestialPrimary": "#ffffff",
    "celestialSecondary": "#93c5fd",
    "showStars": true,
    "starsOpacity": 1,
    "marbleLight": "#f8fafc",
    "marbleMid": "#e2e8f0",
    "marbleDark": "#94a3b8",
    "archGlowStops": [
      "#fef08a",
      "#f59e0b",
      "#b45309"
    ],
    "foliageColor": "#030b1a",
    "trunkColor": "#071329",
    "groundTopColor": "#081836",
    "groundBottomColor": "#020713",
    "overlayGradient": "linear-gradient(180deg, rgba(2, 6, 18, 0.28) 0%, rgba(4, 14, 36, 0.16) 50%, rgba(2, 7, 19, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "12, 31, 66",
      "nextCardRgb": "14, 42, 88",
      "badgeBg": "#081530",
      "borderColor": "rgba(96, 165, 250, 0.25)",
      "currentBorderColor": "rgba(103, 232, 249, 0.72)",
      "nextBorderColor": "#22D3EE",
      "nextRingColor": "rgba(56, 189, 248, 0.40)",
      "accentColor": "#67E8F9",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(147, 197, 253, 0.32)",
      "bokehRim": "rgba(56, 189, 248, 0.24)",
      "bokehGlow": "rgba(59, 130, 246, 0.08)",
      "accentBokehCore": "rgba(224, 242, 254, 0.26)",
      "accentBokehRim": "rgba(103, 232, 249, 0.18)",
      "dustCore": "rgba(248, 250, 252, 0.98)",
      "dustGlow": "rgba(147, 197, 253, 0.44)"
    }
  },
  "fajr": {
    "id": "fajr",
    "kind": "svg-mosque",
    "label": "Fajr Dawn",
    "hiLabel": "फ़ज्र • सुबह सवेरा",
    "subtitle": "Twilight Indigo, Rose Horizon Glow & Dawn Sun Bloom",
    "skyStops": [
      "#0d0b26",
      "#1e1b4b",
      "#3b2667",
      "#7c3f68",
      "#c26b6b"
    ],
    "horizonGlowColor": "#fda4af",
    "horizonGlowOpacity": 0.24,
    "celestialType": "dawn-sun",
    "celestialPrimary": "#fde68a",
    "celestialSecondary": "#fb7185",
    "showStars": true,
    "starsOpacity": 0.55,
    "marbleLight": "#fdf2f8",
    "marbleMid": "#e2d6e8",
    "marbleDark": "#9f8fb8",
    "archGlowStops": [
      "#fef08a",
      "#fb923c",
      "#c2410c"
    ],
    "foliageColor": "#0e0a24",
    "trunkColor": "#1a1238",
    "groundTopColor": "#23133b",
    "groundBottomColor": "#09061a",
    "overlayGradient": "linear-gradient(180deg, rgba(13, 11, 38, 0.25) 0%, rgba(30, 27, 75, 0.15) 50%, rgba(9, 6, 26, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "25, 22, 58",
      "nextCardRgb": "39, 31, 84",
      "badgeBg": "#131030",
      "borderColor": "rgba(165, 180, 252, 0.25)",
      "currentBorderColor": "rgba(253, 164, 175, 0.72)",
      "nextBorderColor": "#FDA4AF",
      "nextRingColor": "rgba(253, 164, 175, 0.36)",
      "accentColor": "#FDA4AF",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(253, 164, 175, 0.32)",
      "bokehRim": "rgba(165, 180, 252, 0.24)",
      "bokehGlow": "rgba(244, 114, 182, 0.08)",
      "accentBokehCore": "rgba(254, 230, 138, 0.26)",
      "accentBokehRim": "rgba(251, 113, 133, 0.18)",
      "dustCore": "rgba(255, 241, 242, 0.96)",
      "dustGlow": "rgba(253, 164, 175, 0.42)"
    }
  },
  "dhuhr": {
    "id": "dhuhr",
    "kind": "svg-mosque",
    "label": "Dhuhr Daylight",
    "hiLabel": "ज़ोहर • नूरानी सहन",
    "subtitle": "Radiant Cerulean Sky, Midday Sun & Crisp Marble",
    "skyStops": [
      "#0c4a6e",
      "#0369a1",
      "#0284c7",
      "#38bdf8",
      "#7dd3fc"
    ],
    "horizonGlowColor": "#bae6fd",
    "horizonGlowOpacity": 0.28,
    "celestialType": "sun",
    "celestialPrimary": "#fef9c3",
    "celestialSecondary": "#fde047",
    "showStars": false,
    "starsOpacity": 0,
    "marbleLight": "#ffffff",
    "marbleMid": "#e0f2fe",
    "marbleDark": "#7dd3fc",
    "archGlowStops": [
      "#fef9c3",
      "#f59e0b",
      "#b45309"
    ],
    "foliageColor": "#052236",
    "trunkColor": "#08314d",
    "groundTopColor": "#083b5e",
    "groundBottomColor": "#041b2c",
    "overlayGradient": "linear-gradient(180deg, rgba(12, 74, 110, 0.22) 0%, rgba(3, 105, 161, 0.12) 50%, rgba(4, 27, 44, 0.28) 100%)",
    "cardPalette": {
      "cardRgb": "7, 43, 71",
      "nextCardRgb": "10, 60, 99",
      "badgeBg": "#052238",
      "borderColor": "rgba(125, 211, 252, 0.30)",
      "currentBorderColor": "rgba(252, 211, 77, 0.75)",
      "nextBorderColor": "#FCD34D",
      "nextRingColor": "rgba(252, 211, 77, 0.38)",
      "accentColor": "#FCD34D",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(186, 230, 253, 0.34)",
      "bokehRim": "rgba(56, 189, 248, 0.24)",
      "bokehGlow": "rgba(14, 165, 233, 0.08)",
      "accentBokehCore": "rgba(254, 249, 195, 0.28)",
      "accentBokehRim": "rgba(253, 224, 71, 0.20)",
      "dustCore": "rgba(240, 249, 255, 0.96)",
      "dustGlow": "rgba(125, 211, 252, 0.44)"
    }
  },
  "asr": {
    "id": "asr",
    "kind": "svg-mosque",
    "label": "Asr Golden Hour",
    "hiLabel": "अस्र • सुनहरी शाम",
    "subtitle": "Warm Amber Horizon, Golden Sun & Sandstone Silhouette",
    "skyStops": [
      "#1c1008",
      "#451a03",
      "#78350f",
      "#b45309",
      "#d97706"
    ],
    "horizonGlowColor": "#fbbf24",
    "horizonGlowOpacity": 0.26,
    "celestialType": "sunset-sun",
    "celestialPrimary": "#fef08a",
    "celestialSecondary": "#f59e0b",
    "showStars": false,
    "starsOpacity": 0,
    "marbleLight": "#fef3c7",
    "marbleMid": "#fde68a",
    "marbleDark": "#b45309",
    "archGlowStops": [
      "#fef08a",
      "#f59e0b",
      "#92400e"
    ],
    "foliageColor": "#160a03",
    "trunkColor": "#241105",
    "groundTopColor": "#301606",
    "groundBottomColor": "#120702",
    "overlayGradient": "linear-gradient(180deg, rgba(28, 16, 8, 0.24) 0%, rgba(69, 26, 3, 0.14) 50%, rgba(18, 7, 2, 0.30) 100%)",
    "cardPalette": {
      "cardRgb": "38, 22, 11",
      "nextCardRgb": "59, 33, 14",
      "badgeBg": "#1C1006",
      "borderColor": "rgba(251, 191, 36, 0.30)",
      "currentBorderColor": "rgba(251, 191, 36, 0.75)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.38)",
      "accentColor": "#FBBF24",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(253, 230, 138, 0.34)",
      "bokehRim": "rgba(251, 191, 36, 0.24)",
      "bokehGlow": "rgba(217, 119, 6, 0.08)",
      "accentBokehCore": "rgba(254, 215, 170, 0.28)",
      "accentBokehRim": "rgba(245, 158, 11, 0.18)",
      "dustCore": "rgba(255, 251, 235, 0.96)",
      "dustGlow": "rgba(251, 191, 36, 0.44)"
    }
  },
  "maghrib": {
    "id": "maghrib",
    "kind": "svg-mosque",
    "label": "Maghrib Sunset",
    "hiLabel": "मग़रिब • ग़ुरूब-ए-आफ़ताब",
    "subtitle": "Plum Dusk Sky, Coral Sunset & Warm Courtyard Lanterns",
    "skyStops": [
      "#140824",
      "#311042",
      "#6b1d4a",
      "#b83b4a",
      "#ea580c"
    ],
    "horizonGlowColor": "#fb923c",
    "horizonGlowOpacity": 0.3,
    "celestialType": "sunset-sun",
    "celestialPrimary": "#fed7aa",
    "celestialSecondary": "#f97316",
    "showStars": true,
    "starsOpacity": 0.35,
    "marbleLight": "#ffedd5",
    "marbleMid": "#fed7aa",
    "marbleDark": "#9a3412",
    "archGlowStops": [
      "#fef08a",
      "#fb923c",
      "#9a3412"
    ],
    "foliageColor": "#14061c",
    "trunkColor": "#1f0a29",
    "groundTopColor": "#290d30",
    "groundBottomColor": "#0e0414",
    "overlayGradient": "linear-gradient(180deg, rgba(20, 8, 36, 0.24) 0%, rgba(49, 16, 66, 0.14) 50%, rgba(14, 4, 20, 0.30) 100%)",
    "cardPalette": {
      "cardRgb": "36, 17, 48",
      "nextCardRgb": "56, 24, 71",
      "badgeBg": "#1B0B26",
      "borderColor": "rgba(251, 146, 60, 0.30)",
      "currentBorderColor": "rgba(251, 146, 60, 0.75)",
      "nextBorderColor": "#FB923C",
      "nextRingColor": "rgba(251, 146, 60, 0.40)",
      "accentColor": "#FDBA74",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(253, 186, 116, 0.34)",
      "bokehRim": "rgba(251, 146, 60, 0.24)",
      "bokehGlow": "rgba(234, 88, 12, 0.08)",
      "accentBokehCore": "rgba(254, 215, 170, 0.26)",
      "accentBokehRim": "rgba(249, 115, 22, 0.18)",
      "dustCore": "rgba(255, 247, 237, 0.96)",
      "dustGlow": "rgba(251, 146, 60, 0.44)"
    }
  },
  "emerald": {
    "id": "emerald",
    "kind": "svg-mosque",
    "label": "Haramain Emerald",
    "hiLabel": "हरमैन एमेरल्ड • सुकून",
    "subtitle": "Deep Masjid Emerald Night, Crescent Moon & Gold Finials",
    "skyStops": [
      "#02130f",
      "#04241c",
      "#063b2d",
      "#094d3b",
      "#031d16"
    ],
    "horizonGlowColor": "#10b981",
    "horizonGlowOpacity": 0.16,
    "celestialType": "crescent",
    "celestialPrimary": "#fef08a",
    "celestialSecondary": "#facc15",
    "showStars": true,
    "starsOpacity": 0.9,
    "marbleLight": "#f0fdf4",
    "marbleMid": "#d1fae5",
    "marbleDark": "#6ee7b7",
    "archGlowStops": [
      "#fef08a",
      "#facc15",
      "#a16207"
    ],
    "foliageColor": "#02140f",
    "trunkColor": "#042119",
    "groundTopColor": "#042b21",
    "groundBottomColor": "#01100c",
    "overlayGradient": "linear-gradient(180deg, rgba(2, 19, 15, 0.26) 0%, rgba(4, 36, 28, 0.16) 50%, rgba(1, 16, 12, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "6, 43, 34",
      "nextCardRgb": "10, 61, 48",
      "badgeBg": "#041F18",
      "borderColor": "rgba(52, 211, 153, 0.25)",
      "currentBorderColor": "rgba(250, 204, 21, 0.72)",
      "nextBorderColor": "#FACC15",
      "nextRingColor": "rgba(250, 204, 21, 0.36)",
      "accentColor": "#FDE047",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(167, 243, 208, 0.34)",
      "bokehRim": "rgba(16, 185, 129, 0.24)",
      "bokehGlow": "rgba(250, 204, 21, 0.08)",
      "accentBokehCore": "rgba(254, 240, 138, 0.28)",
      "accentBokehRim": "rgba(250, 204, 21, 0.20)",
      "dustCore": "rgba(236, 253, 245, 0.98)",
      "dustGlow": "rgba(110, 231, 183, 0.46)"
    }
  },
  "obsidian": {
    "id": "obsidian",
    "kind": "svg-mosque",
    "label": "Obsidian & Gold",
    "hiLabel": "ओब्सिडियन और गोल्ड",
    "subtitle": "Midnight Obsidian Sanctuary, Golden Crescent & Ambient Glow",
    "skyStops": [
      "#050507",
      "#0c0c10",
      "#16161d",
      "#1f1f29",
      "#09090d"
    ],
    "horizonGlowColor": "#eab308",
    "horizonGlowOpacity": 0.1,
    "celestialType": "crescent",
    "celestialPrimary": "#fef08a",
    "celestialSecondary": "#eab308",
    "showStars": true,
    "starsOpacity": 0.75,
    "marbleLight": "#fafafa",
    "marbleMid": "#d4d4d8",
    "marbleDark": "#71717a",
    "archGlowStops": [
      "#fef08a",
      "#eab308",
      "#854d0e"
    ],
    "foliageColor": "#07070b",
    "trunkColor": "#101016",
    "groundTopColor": "#14141b",
    "groundBottomColor": "#050507",
    "overlayGradient": "linear-gradient(180deg, rgba(5, 5, 7, 0.26) 0%, rgba(12, 12, 16, 0.16) 50%, rgba(5, 5, 7, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "18, 18, 24",
      "nextCardRgb": "28, 26, 20",
      "badgeBg": "#12100B",
      "borderColor": "rgba(113, 113, 122, 0.30)",
      "currentBorderColor": "rgba(251, 191, 36, 0.72)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(234, 179, 8, 0.36)",
      "accentColor": "#FACC15",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(254, 240, 138, 0.32)",
      "bokehRim": "rgba(234, 179, 8, 0.24)",
      "bokehGlow": "rgba(234, 179, 8, 0.08)",
      "accentBokehCore": "rgba(228, 228, 231, 0.24)",
      "accentBokehRim": "rgba(161, 161, 170, 0.18)",
      "dustCore": "rgba(255, 251, 235, 0.96)",
      "dustGlow": "rgba(250, 204, 21, 0.42)"
    }
  },
  "classic": {
    "id": "classic",
    "kind": "backdrop-occasion",
    "label": "Classic Dust",
    "hiLabel": "क्लासिक डस्ट • मस्जिद",
    "subtitle": "Original Masjid Night Backdrop & Golden Dust",
    "skyStops": [
      "#030a07",
      "#061710",
      "#092419",
      "#0e3324",
      "#04100b"
    ],
    "horizonGlowColor": "#10b981",
    "horizonGlowOpacity": 0.16,
    "celestialType": "crescent",
    "celestialPrimary": "#fef08a",
    "celestialSecondary": "#f5c518",
    "showStars": true,
    "starsOpacity": 0.85,
    "marbleLight": "#ecfdf5",
    "marbleMid": "#a7f3d0",
    "marbleDark": "#059669",
    "archGlowStops": [
      "#fef08a",
      "#f5c518",
      "#a16207"
    ],
    "foliageColor": "#030d09",
    "trunkColor": "#061811",
    "groundTopColor": "#072016",
    "groundBottomColor": "#020805",
    "overlayGradient": "linear-gradient(180deg, rgba(4, 10, 7, 0.45) 0%, rgba(4, 10, 7, 0.45) 100%)",
    "cardPalette": {
      "cardRgb": "7, 24, 18",
      "nextCardRgb": "11, 38, 28",
      "badgeBg": "#071812",
      "borderColor": "rgba(255, 255, 255, 0.22)",
      "currentBorderColor": "rgba(47, 230, 161, 0.72)",
      "nextBorderColor": "#F5C518",
      "nextRingColor": "rgba(245, 197, 24, 0.40)",
      "accentColor": "#F5C518",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E8EFEA",
      "dialAccent": "#071812"
    },
    "particlePalette": {
      "bokehCore": "rgba(255, 224, 130, 0.36)",
      "bokehRim": "rgba(245, 197, 24, 0.26)",
      "bokehGlow": "rgba(16, 185, 129, 0.08)",
      "accentBokehCore": "rgba(167, 243, 208, 0.26)",
      "accentBokehRim": "rgba(47, 230, 161, 0.18)",
      "dustCore": "rgba(255, 248, 220, 0.98)",
      "dustGlow": "rgba(245, 197, 24, 0.46)"
    }
  },
  "ramadan": {
    "id": "ramadan",
    "kind": "backdrop-occasion",
    "label": "Ramadan Nights",
    "hiLabel": "रमज़ान मुबारक • माहे सियाम",
    "subtitle": "Crescent Moon Courtyard & Hanging Brass Lanterns",
    "skyStops": [
      "#060a1a",
      "#0c1536",
      "#182454",
      "#272a5e",
      "#0a1026"
    ],
    "horizonGlowColor": "#fbbf24",
    "horizonGlowOpacity": 0.2,
    "celestialType": "crescent",
    "celestialPrimary": "#fef08a",
    "celestialSecondary": "#f59e0b",
    "showStars": true,
    "starsOpacity": 0.92,
    "marbleLight": "#fef3c7",
    "marbleMid": "#cbd5e1",
    "marbleDark": "#64748b",
    "archGlowStops": [
      "#fef08a",
      "#f59e0b",
      "#b45309"
    ],
    "foliageColor": "#050919",
    "trunkColor": "#0a1026",
    "groundTopColor": "#0e1733",
    "groundBottomColor": "#040713",
    "overlayGradient": "linear-gradient(180deg, rgba(6, 10, 26, 0.52) 0%, rgba(6, 10, 24, 0.34) 50%, rgba(4, 7, 18, 0.56) 100%)",
    "cardPalette": {
      "cardRgb": "12, 18, 44",
      "nextCardRgb": "24, 30, 66",
      "badgeBg": "#080D24",
      "borderColor": "rgba(251, 191, 36, 0.28)",
      "currentBorderColor": "rgba(245, 158, 11, 0.72)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.32)",
      "accentColor": "#FDE68A",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#EAEFF6",
      "dialAccent": "#0B122C"
    },
    "particlePalette": {
      "bokehCore": "rgba(253, 224, 138, 0.36)",
      "bokehRim": "rgba(245, 158, 11, 0.26)",
      "bokehGlow": "rgba(217, 119, 6, 0.09)",
      "accentBokehCore": "rgba(199, 210, 254, 0.28)",
      "accentBokehRim": "rgba(129, 140, 248, 0.20)",
      "dustCore": "rgba(255, 251, 235, 0.98)",
      "dustGlow": "rgba(251, 191, 36, 0.46)"
    }
  },
  "eid_fitr": {
    "id": "eid_fitr",
    "kind": "backdrop-occasion",
    "label": "Eid-ul-Fitr",
    "hiLabel": "ईद-उल-फ़ित्र • ईद मुबारक",
    "subtitle": "Illuminated Eid Courtyard, Crescent & Reflecting Pool",
    "skyStops": [
      "#041220",
      "#07223a",
      "#0c3556",
      "#14496e",
      "#051626"
    ],
    "horizonGlowColor": "#fde047",
    "horizonGlowOpacity": 0.22,
    "celestialType": "crescent",
    "celestialPrimary": "#fef9c3",
    "celestialSecondary": "#facc15",
    "showStars": true,
    "starsOpacity": 0.9,
    "marbleLight": "#f8fafc",
    "marbleMid": "#bae6fd",
    "marbleDark": "#38bdf8",
    "archGlowStops": [
      "#fef08a",
      "#facc15",
      "#ca8a04"
    ],
    "foliageColor": "#03121e",
    "trunkColor": "#061d2e",
    "groundTopColor": "#072438",
    "groundBottomColor": "#020c14",
    "overlayGradient": "linear-gradient(180deg, rgba(4, 18, 32, 0.54) 0%, rgba(5, 18, 30, 0.34) 48%, rgba(3, 14, 24, 0.56) 100%)",
    "cardPalette": {
      "cardRgb": "7, 29, 46",
      "nextCardRgb": "12, 47, 72",
      "badgeBg": "#041C2E",
      "borderColor": "rgba(253, 224, 71, 0.28)",
      "currentBorderColor": "rgba(250, 204, 21, 0.72)",
      "nextBorderColor": "#FACC15",
      "nextRingColor": "rgba(250, 204, 21, 0.32)",
      "accentColor": "#FEF08A",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E8EFF5",
      "dialAccent": "#071D2E"
    },
    "particlePalette": {
      "bokehCore": "rgba(254, 240, 138, 0.36)",
      "bokehRim": "rgba(250, 204, 21, 0.26)",
      "bokehGlow": "rgba(56, 189, 248, 0.08)",
      "accentBokehCore": "rgba(186, 230, 253, 0.28)",
      "accentBokehRim": "rgba(56, 189, 248, 0.20)",
      "dustCore": "rgba(255, 255, 248, 0.98)",
      "dustGlow": "rgba(253, 224, 71, 0.46)"
    }
  },
  "eid_adha": {
    "id": "eid_adha",
    "kind": "backdrop-occasion",
    "label": "Eid-ul-Adha",
    "hiLabel": "ईद-उल-अज़हा • ईद मुबारक",
    "subtitle": "Illuminated Eid Courtyard, Crescent & Reflecting Pool",
    "skyStops": [
      "#041220",
      "#07223a",
      "#0c3556",
      "#14496e",
      "#051626"
    ],
    "horizonGlowColor": "#fde047",
    "horizonGlowOpacity": 0.22,
    "celestialType": "crescent",
    "celestialPrimary": "#fef9c3",
    "celestialSecondary": "#facc15",
    "showStars": true,
    "starsOpacity": 0.9,
    "marbleLight": "#f8fafc",
    "marbleMid": "#bae6fd",
    "marbleDark": "#38bdf8",
    "archGlowStops": [
      "#fef08a",
      "#facc15",
      "#ca8a04"
    ],
    "foliageColor": "#03121e",
    "trunkColor": "#061d2e",
    "groundTopColor": "#072438",
    "groundBottomColor": "#020c14",
    "overlayGradient": "linear-gradient(180deg, rgba(4, 18, 32, 0.54) 0%, rgba(5, 18, 30, 0.34) 48%, rgba(3, 14, 24, 0.56) 100%)",
    "cardPalette": {
      "cardRgb": "7, 29, 46",
      "nextCardRgb": "12, 47, 72",
      "badgeBg": "#041C2E",
      "borderColor": "rgba(253, 224, 71, 0.28)",
      "currentBorderColor": "rgba(250, 204, 21, 0.72)",
      "nextBorderColor": "#FACC15",
      "nextRingColor": "rgba(250, 204, 21, 0.32)",
      "accentColor": "#FEF08A",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E8EFF5",
      "dialAccent": "#071D2E"
    },
    "particlePalette": {
      "bokehCore": "rgba(254, 240, 138, 0.36)",
      "bokehRim": "rgba(250, 204, 21, 0.26)",
      "bokehGlow": "rgba(56, 189, 248, 0.08)",
      "accentBokehCore": "rgba(186, 230, 253, 0.28)",
      "accentBokehRim": "rgba(56, 189, 248, 0.20)",
      "dustCore": "rgba(255, 255, 248, 0.98)",
      "dustGlow": "rgba(253, 224, 71, 0.46)"
    }
  },
  "electric_purple": {
    "id": "electric_purple",
    "kind": "svg-mosque",
    "label": "Electric Purple",
    "hiLabel": "इलेक्ट्रिक पर्पल • फ़ॉरेस्ट ग्रीन",
    "subtitle": "60% Forest Green (#1F3D2B), 30% Sand Beige (#E8DCC4) & 10% Electric Purple (#8B5CF6)",
    "skyStops": [
      "#112218",
      "#172E20",
      "#1F3D2B",
      "#254934",
      "#162C1F"
    ],
    "horizonGlowColor": "#8B5CF6",
    "horizonGlowOpacity": 0.16,
    "celestialType": "crescent",
    "celestialPrimary": "#E8DCC4",
    "celestialSecondary": "#D8C7A8",
    "showStars": true,
    "starsOpacity": 0.72,
    "marbleLight": "#F4EDE0",
    "marbleMid": "#E8DCC4",
    "marbleDark": "#BFB195",
    "archGlowStops": [
      "#E8DCC4",
      "#8B5CF6",
      "#5B21B6"
    ],
    "foliageColor": "#122419",
    "trunkColor": "#183022",
    "groundTopColor": "#1A3425",
    "groundBottomColor": "#0F1F16",
    "overlayGradient": "linear-gradient(180deg, rgba(31, 61, 43, 0.32) 0%, rgba(31, 61, 43, 0.18) 50%, rgba(17, 34, 24, 0.38) 100%)",
    "cardPalette": {
      "cardRgb": "31, 61, 43",
      "nextCardRgb": "38, 74, 52",
      "badgeBg": "#152A1E",
      "borderColor": "rgba(232, 220, 196, 0.34)",
      "currentBorderColor": "rgba(232, 220, 196, 0.80)",
      "nextBorderColor": "#8B5CF6",
      "nextRingColor": "rgba(139, 92, 246, 0.44)",
      "accentColor": "#8B5CF6",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E8DCC4",
      "dialAccent": "#1F3D2B"
    },
    "particlePalette": {
      "bokehCore": "rgba(139, 92, 246, 0.30)",
      "bokehRim": "rgba(139, 92, 246, 0.24)",
      "bokehGlow": "rgba(139, 92, 246, 0.10)",
      "accentBokehCore": "rgba(232, 220, 196, 0.28)",
      "accentBokehRim": "rgba(139, 92, 246, 0.20)",
      "dustCore": "rgba(232, 220, 196, 0.96)",
      "dustGlow": "rgba(139, 92, 246, 0.42)"
    }
  },
  "tvos_dark_glass": {
    "id": "tvos_dark_glass",
    "kind": "svg-mosque",
    "label": "tvOS 26 Dark Glass",
    "hiLabel": "टीवीओएस 26 डार्क ग्लास",
    "subtitle": "Deep Teal Slate Sky, Emerald-Gold Horizon Glow & Frosted Cards",
    "skyStops": [
      "#03080B",
      "#071318",
      "#0C232A",
      "#113038",
      "#050B10"
    ],
    "horizonGlowColor": "#10B981",
    "horizonGlowOpacity": 0.18,
    "celestialType": "crescent",
    "celestialPrimary": "#FEF3C7",
    "celestialSecondary": "#FBBF24",
    "showStars": true,
    "starsOpacity": 0.85,
    "marbleLight": "#F8FAFC",
    "marbleMid": "#CBD5E1",
    "marbleDark": "#64748B",
    "archGlowStops": [
      "#FEF08A",
      "#F59E0B",
      "#B45309"
    ],
    "foliageColor": "#040C0F",
    "trunkColor": "#08181E",
    "groundTopColor": "#0A2026",
    "groundBottomColor": "#03080B",
    "overlayGradient": "linear-gradient(180deg, rgba(7, 19, 24, 0.28) 0%, rgba(12, 35, 42, 0.16) 50%, rgba(5, 11, 16, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "18, 34, 42",
      "nextCardRgb": "28, 46, 54",
      "badgeBg": "#06110E",
      "borderColor": "rgba(255, 255, 255, 0.20)",
      "currentBorderColor": "rgba(52, 211, 153, 0.78)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.40)",
      "accentColor": "#FBBF24",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#071318"
    },
    "particlePalette": {
      "bokehCore": "rgba(16, 185, 129, 0.32)",
      "bokehRim": "rgba(251, 191, 36, 0.24)",
      "bokehGlow": "rgba(16, 185, 129, 0.09)",
      "accentBokehCore": "rgba(254, 243, 199, 0.28)",
      "accentBokehRim": "rgba(52, 211, 153, 0.20)",
      "dustCore": "rgba(248, 250, 252, 0.96)",
      "dustGlow": "rgba(251, 191, 36, 0.42)"
    },
    "appleTheme": {
      "id": 1,
      "name": "tvOS 26 Dark Glass",
      "bg": "linear-gradient(145deg, #071318 0%, #0C232A 48%, #050B10 100%)",
      "glow1": "#10B981",
      "glow2": "#F59E0B",
      "cardBg": "rgba(18, 34, 42, 0.56)",
      "cardBorder": "rgba(255, 255, 255, 0.16)",
      "nextBg": "rgba(28, 46, 54, 0.72)",
      "nextBorder": "#FBBF24",
      "activeBg": "rgba(16, 48, 46, 0.72)",
      "activeBorder": "#34D399",
      "centerBg": "rgba(17, 35, 44, 0.68)",
      "centerBorder": "rgba(251, 191, 36, 0.55)",
      "textMain": "#F8FAFC",
      "accentGold": "#FBBF24",
      "accentEmerald": "#34D399",
      "badgeTextDark": "#06110E",
      "tickerBg": "rgba(8, 18, 24, 0.85)"
    }
  },
  "visionos_clear_frost": {
    "id": "visionos_clear_frost",
    "kind": "svg-mosque",
    "label": "visionOS Clear Frost",
    "hiLabel": "विज़नओएस क्लियर फ़्रॉस्ट",
    "subtitle": "Spatial Steel-Blue Atmosphere, Luminous Moon & Clear Frost Glass",
    "skyStops": [
      "#0B1222",
      "#16213E",
      "#1F3A52",
      "#284C6B",
      "#0F172A"
    ],
    "horizonGlowColor": "#38BDF8",
    "horizonGlowOpacity": 0.22,
    "celestialType": "moon",
    "celestialPrimary": "#FFFFFF",
    "celestialSecondary": "#7DD3FC",
    "showStars": true,
    "starsOpacity": 0.9,
    "marbleLight": "#FFFFFF",
    "marbleMid": "#E2E8F0",
    "marbleDark": "#94A3B8",
    "archGlowStops": [
      "#FEF9C3",
      "#FDE047",
      "#0284C7"
    ],
    "foliageColor": "#0A1221",
    "trunkColor": "#122038",
    "groundTopColor": "#162A45",
    "groundBottomColor": "#09101D",
    "overlayGradient": "linear-gradient(180deg, rgba(15, 23, 42, 0.24) 0%, rgba(31, 58, 82, 0.12) 50%, rgba(15, 23, 42, 0.28) 100%)",
    "cardPalette": {
      "cardRgb": "28, 46, 68",
      "nextCardRgb": "36, 59, 86",
      "badgeBg": "#0F172A",
      "borderColor": "rgba(255, 255, 255, 0.30)",
      "currentBorderColor": "rgba(125, 211, 252, 0.80)",
      "nextBorderColor": "#FDE047",
      "nextRingColor": "rgba(253, 224, 71, 0.40)",
      "accentColor": "#FDE047",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0F172A"
    },
    "particlePalette": {
      "bokehCore": "rgba(56, 189, 248, 0.32)",
      "bokehRim": "rgba(186, 230, 253, 0.26)",
      "bokehGlow": "rgba(56, 189, 248, 0.09)",
      "accentBokehCore": "rgba(254, 240, 138, 0.26)",
      "accentBokehRim": "rgba(255, 255, 255, 0.22)",
      "dustCore": "rgba(255, 255, 255, 0.98)",
      "dustGlow": "rgba(125, 211, 252, 0.44)"
    },
    "appleTheme": {
      "id": 2,
      "name": "visionOS Clear Frost",
      "bg": "linear-gradient(135deg, #16213E 0%, #1F3A52 50%, #0F172A 100%)",
      "glow1": "#38BDF8",
      "glow2": "#FBBF24",
      "cardBg": "rgba(255, 255, 255, 0.12)",
      "cardBorder": "rgba(255, 255, 255, 0.28)",
      "nextBg": "rgba(255, 255, 255, 0.20)",
      "nextBorder": "#FDE047",
      "activeBg": "rgba(56, 189, 248, 0.18)",
      "activeBorder": "#7DD3FC",
      "centerBg": "rgba(255, 255, 255, 0.16)",
      "centerBorder": "rgba(255, 255, 255, 0.35)",
      "textMain": "#FFFFFF",
      "accentGold": "#FDE047",
      "accentEmerald": "#38BDF8",
      "badgeTextDark": "#090D16",
      "tickerBg": "rgba(15, 23, 42, 0.78)"
    }
  },
  "standby_night_red": {
    "id": "standby_night_red",
    "kind": "svg-mosque",
    "label": "StandBy Night Red (OLED)",
    "hiLabel": "स्टैंडबाई नाइट रेड (OLED)",
    "subtitle": "OLED Pitch Crimson Horizon, Low-Glare Red Crescent & Smoked Glass",
    "skyStops": [
      "#000000",
      "#0D0202",
      "#180404",
      "#240707",
      "#040101"
    ],
    "horizonGlowColor": "#DC2626",
    "horizonGlowOpacity": 0.22,
    "celestialType": "crescent",
    "celestialPrimary": "#FCA5A5",
    "celestialSecondary": "#EF4444",
    "showStars": true,
    "starsOpacity": 0.65,
    "marbleLight": "#FEE2E2",
    "marbleMid": "#FCA5A5",
    "marbleDark": "#7F1D1D",
    "archGlowStops": [
      "#FECACA",
      "#EF4444",
      "#7F1D1D"
    ],
    "foliageColor": "#0A0101",
    "trunkColor": "#160303",
    "groundTopColor": "#1B0404",
    "groundBottomColor": "#000000",
    "overlayGradient": "linear-gradient(180deg, rgba(12, 2, 2, 0.28) 0%, rgba(24, 4, 4, 0.16) 50%, rgba(0, 0, 0, 0.36) 100%)",
    "cardPalette": {
      "cardRgb": "24, 6, 6",
      "nextCardRgb": "42, 8, 8",
      "badgeBg": "#190202",
      "borderColor": "rgba(248, 113, 113, 0.28)",
      "currentBorderColor": "rgba(251, 113, 133, 0.80)",
      "nextBorderColor": "#EF4444",
      "nextRingColor": "rgba(239, 68, 68, 0.44)",
      "accentColor": "#F87171",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#FEE2E2",
      "dialAccent": "#190202"
    },
    "particlePalette": {
      "bokehCore": "rgba(220, 38, 38, 0.30)",
      "bokehRim": "rgba(239, 68, 68, 0.22)",
      "bokehGlow": "rgba(153, 27, 27, 0.10)",
      "accentBokehCore": "rgba(254, 202, 202, 0.24)",
      "accentBokehRim": "rgba(251, 113, 133, 0.18)",
      "dustCore": "rgba(254, 226, 226, 0.94)",
      "dustGlow": "rgba(239, 68, 68, 0.42)"
    },
    "appleTheme": {
      "id": 3,
      "name": "StandBy Night Red (OLED)",
      "bg": "radial-gradient(circle at 50% 40%, #160404 0%, #000000 85%)",
      "glow1": "#DC2626",
      "glow2": "#991B1B",
      "cardBg": "rgba(24, 6, 6, 0.78)",
      "cardBorder": "rgba(248, 113, 113, 0.24)",
      "nextBg": "rgba(42, 8, 8, 0.88)",
      "nextBorder": "#EF4444",
      "activeBg": "rgba(34, 10, 10, 0.84)",
      "activeBorder": "#FB7185",
      "centerBg": "rgba(30, 6, 6, 0.86)",
      "centerBorder": "rgba(239, 68, 68, 0.55)",
      "textMain": "#FCA5A5",
      "accentGold": "#F87171",
      "accentEmerald": "#FB7185",
      "badgeTextDark": "#190202",
      "tickerBg": "rgba(18, 3, 3, 0.92)"
    }
  },
  "daylight_ceramic_white": {
    "id": "daylight_ceramic_white",
    "kind": "svg-mosque",
    "label": "Daylight Ceramic White",
    "hiLabel": "डेलाइट सिरेमिक व्हाइट",
    "subtitle": "Sunlit Ivory Ceramic Mosque & Smoked Stone Frosted Glass Cards",
    "skyStops": [
      "#474036",
      "#8E8475",
      "#DFD9CC",
      "#EAE6DC",
      "#F5F3EE"
    ],
    "horizonGlowColor": "#D97706",
    "horizonGlowOpacity": 0.18,
    "celestialType": "sun",
    "celestialPrimary": "#FEF3C7",
    "celestialSecondary": "#D97706",
    "showStars": false,
    "starsOpacity": 0,
    "marbleLight": "#FFFFFF",
    "marbleMid": "#F5F3EE",
    "marbleDark": "#C4B9A5",
    "archGlowStops": [
      "#FEF3C7",
      "#D97706",
      "#92400E"
    ],
    "foliageColor": "#2B251D",
    "trunkColor": "#3D3429",
    "groundTopColor": "#4B4134",
    "groundBottomColor": "#221D17",
    "overlayGradient": "linear-gradient(180deg, rgba(18, 15, 12, 0.44) 0%, rgba(28, 24, 20, 0.10) 26%, rgba(28, 24, 20, 0.06) 72%, rgba(18, 15, 12, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "36, 31, 25",
      "nextCardRgb": "48, 39, 26",
      "badgeBg": "#1C1712",
      "borderColor": "rgba(253, 230, 138, 0.34)",
      "currentBorderColor": "rgba(52, 211, 153, 0.80)",
      "nextBorderColor": "#F59E0B",
      "nextRingColor": "rgba(245, 158, 11, 0.42)",
      "accentColor": "#FCD34D",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#EAE6DC",
      "dialAccent": "#1C1712"
    },
    "particlePalette": {
      "bokehCore": "rgba(217, 119, 6, 0.26)",
      "bokehRim": "rgba(253, 230, 138, 0.24)",
      "bokehGlow": "rgba(217, 119, 6, 0.08)",
      "accentBokehCore": "rgba(255, 251, 235, 0.28)",
      "accentBokehRim": "rgba(16, 185, 129, 0.18)",
      "dustCore": "rgba(255, 251, 235, 0.96)",
      "dustGlow": "rgba(245, 158, 11, 0.40)"
    },
    "appleTheme": {
      "id": 4,
      "name": "Daylight Ceramic White",
      "bg": "linear-gradient(145deg, #F5F3EE 0%, #EAE6DC 55%, #DFD9CC 100%)",
      "glow1": "#D97706",
      "glow2": "#059669",
      "cardBg": "rgba(255, 255, 255, 0.78)",
      "cardBorder": "rgba(15, 23, 42, 0.12)",
      "nextBg": "rgba(255, 251, 235, 0.94)",
      "nextBorder": "#D97706",
      "activeBg": "rgba(236, 253, 245, 0.92)",
      "activeBorder": "#059669",
      "centerBg": "rgba(255, 255, 255, 0.88)",
      "centerBorder": "rgba(217, 119, 6, 0.45)",
      "textMain": "#111827",
      "accentGold": "#B45309",
      "accentEmerald": "#047857",
      "badgeTextDark": "#FFFFFF",
      "tickerBg": "rgba(6, 78, 59, 0.95)",
      "isLight": true
    }
  },
  "macos_tahoe_emerald": {
    "id": "macos_tahoe_emerald",
    "kind": "svg-mosque",
    "label": "macOS Tahoe Tinted Emerald",
    "hiLabel": "मैकओएस ताहो एमेरल्ड",
    "subtitle": "Tinted Forest Canopy, Sunlit Gold Crescent & Emerald Glass",
    "skyStops": [
      "#020F0C",
      "#041F1A",
      "#0A362C",
      "#0E483B",
      "#03120F"
    ],
    "horizonGlowColor": "#34D399",
    "horizonGlowOpacity": 0.2,
    "celestialType": "crescent",
    "celestialPrimary": "#FEF08A",
    "celestialSecondary": "#34D399",
    "showStars": true,
    "starsOpacity": 0.85,
    "marbleLight": "#ECFDF5",
    "marbleMid": "#A7F3D0",
    "marbleDark": "#059669",
    "archGlowStops": [
      "#FEF08A",
      "#FACC15",
      "#047857"
    ],
    "foliageColor": "#02120E",
    "trunkColor": "#05221B",
    "groundTopColor": "#062B22",
    "groundBottomColor": "#020C09",
    "overlayGradient": "linear-gradient(180deg, rgba(4, 31, 26, 0.26) 0%, rgba(10, 54, 44, 0.16) 50%, rgba(3, 18, 15, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "8, 42, 34",
      "nextCardRgb": "14, 58, 46",
      "badgeBg": "#022C22",
      "borderColor": "rgba(167, 243, 208, 0.24)",
      "currentBorderColor": "rgba(52, 211, 153, 0.78)",
      "nextBorderColor": "#FACC15",
      "nextRingColor": "rgba(250, 204, 21, 0.38)",
      "accentColor": "#FACC15",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#D1FAE5",
      "dialAccent": "#022C22"
    },
    "particlePalette": {
      "bokehCore": "rgba(52, 211, 153, 0.32)",
      "bokehRim": "rgba(250, 204, 21, 0.22)",
      "bokehGlow": "rgba(16, 185, 129, 0.09)",
      "accentBokehCore": "rgba(254, 240, 138, 0.28)",
      "accentBokehRim": "rgba(52, 211, 153, 0.20)",
      "dustCore": "rgba(236, 253, 245, 0.96)",
      "dustGlow": "rgba(52, 211, 153, 0.44)"
    },
    "appleTheme": {
      "id": 5,
      "name": "macOS Tahoe Tinted Emerald",
      "bg": "linear-gradient(150deg, #041F1A 0%, #0A362C 50%, #03120F 100%)",
      "glow1": "#34D399",
      "glow2": "#FACC15",
      "cardBg": "rgba(8, 42, 34, 0.62)",
      "cardBorder": "rgba(167, 243, 208, 0.18)",
      "nextBg": "rgba(14, 58, 46, 0.78)",
      "nextBorder": "#FACC15",
      "activeBg": "rgba(12, 54, 44, 0.78)",
      "activeBorder": "#34D399",
      "centerBg": "rgba(10, 46, 38, 0.74)",
      "centerBorder": "rgba(250, 204, 21, 0.5)",
      "textMain": "#ECFDF5",
      "accentGold": "#FACC15",
      "accentEmerald": "#34D399",
      "badgeTextDark": "#022C22",
      "tickerBg": "rgba(3, 22, 18, 0.88)"
    }
  },
  "natural_titanium": {
    "id": "natural_titanium",
    "kind": "svg-mosque",
    "label": "Natural Titanium (iPhone Pro)",
    "hiLabel": "नेचुरल टाइटेनियम (Pro)",
    "subtitle": "Brushed Warm Titanium Stone, Amber Highlight & Neutral Slate Glass",
    "skyStops": [
      "#100F0E",
      "#1C1B19",
      "#2C2A26",
      "#3A3732",
      "#141312"
    ],
    "horizonGlowColor": "#D6CBBF",
    "horizonGlowOpacity": 0.16,
    "celestialType": "moon",
    "celestialPrimary": "#F5F2EB",
    "celestialSecondary": "#D6CBBF",
    "showStars": true,
    "starsOpacity": 0.65,
    "marbleLight": "#F5F2EB",
    "marbleMid": "#D6CBBF",
    "marbleDark": "#78716C",
    "archGlowStops": [
      "#FEF3C7",
      "#F59E0B",
      "#78350F"
    ],
    "foliageColor": "#12110F",
    "trunkColor": "#1C1A17",
    "groundTopColor": "#24211D",
    "groundBottomColor": "#0E0D0C",
    "overlayGradient": "linear-gradient(180deg, rgba(28, 27, 25, 0.24) 0%, rgba(44, 42, 38, 0.14) 50%, rgba(20, 19, 18, 0.30) 100%)",
    "cardPalette": {
      "cardRgb": "46, 43, 39",
      "nextCardRgb": "62, 56, 48",
      "badgeBg": "#141312",
      "borderColor": "rgba(231, 224, 214, 0.24)",
      "currentBorderColor": "rgba(163, 230, 53, 0.75)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.38)",
      "accentColor": "#FBBF24",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E7E0D6",
      "dialAccent": "#141312"
    },
    "particlePalette": {
      "bokehCore": "rgba(214, 203, 191, 0.30)",
      "bokehRim": "rgba(251, 191, 36, 0.22)",
      "bokehGlow": "rgba(214, 203, 191, 0.08)",
      "accentBokehCore": "rgba(245, 242, 235, 0.26)",
      "accentBokehRim": "rgba(163, 230, 53, 0.18)",
      "dustCore": "rgba(245, 242, 235, 0.96)",
      "dustGlow": "rgba(251, 191, 36, 0.38)"
    },
    "appleTheme": {
      "id": 6,
      "name": "Natural Titanium (iPhone Pro)",
      "bg": "linear-gradient(145deg, #1C1B19 0%, #2C2A26 50%, #141312 100%)",
      "glow1": "#D6CBBF",
      "glow2": "#F59E0B",
      "cardBg": "rgba(46, 43, 39, 0.62)",
      "cardBorder": "rgba(231, 224, 214, 0.20)",
      "nextBg": "rgba(62, 56, 48, 0.78)",
      "nextBorder": "#FBBF24",
      "activeBg": "rgba(48, 54, 50, 0.75)",
      "activeBorder": "#A3E635",
      "centerBg": "rgba(52, 48, 43, 0.72)",
      "centerBorder": "rgba(231, 224, 214, 0.35)",
      "textMain": "#F5F2EB",
      "accentGold": "#FBBF24",
      "accentEmerald": "#A3E635",
      "badgeTextDark": "#141312",
      "tickerBg": "rgba(22, 20, 18, 0.88)"
    }
  },
  "desert_titanium_gold": {
    "id": "desert_titanium_gold",
    "kind": "svg-mosque",
    "label": "Desert Titanium Gold",
    "hiLabel": "डेज़र्ट टाइटेनियम गोल्ड",
    "subtitle": "Warm Bronze Sandstone Horizon, Crescent Moon & Gold Frosted Cards",
    "skyStops": [
      "#120D09",
      "#211913",
      "#38291E",
      "#4C3728",
      "#140F0B"
    ],
    "horizonGlowColor": "#E5B98A",
    "horizonGlowOpacity": 0.2,
    "celestialType": "crescent",
    "celestialPrimary": "#FDE68A",
    "celestialSecondary": "#E5B98A",
    "showStars": true,
    "starsOpacity": 0.7,
    "marbleLight": "#FDF8F3",
    "marbleMid": "#E5B98A",
    "marbleDark": "#9A7452",
    "archGlowStops": [
      "#FDE68A",
      "#F59E0B",
      "#92400E"
    ],
    "foliageColor": "#140F0B",
    "trunkColor": "#211811",
    "groundTopColor": "#2B1F16",
    "groundBottomColor": "#0E0A07",
    "overlayGradient": "linear-gradient(180deg, rgba(33, 25, 19, 0.26) 0%, rgba(56, 41, 30, 0.14) 50%, rgba(20, 15, 11, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "56, 42, 31",
      "nextCardRgb": "74, 54, 38",
      "badgeBg": "#1A120B",
      "borderColor": "rgba(243, 213, 181, 0.25)",
      "currentBorderColor": "rgba(52, 211, 153, 0.75)",
      "nextBorderColor": "#F59E0B",
      "nextRingColor": "rgba(245, 158, 11, 0.40)",
      "accentColor": "#FCD34D",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#F3D5B5",
      "dialAccent": "#1A120B"
    },
    "particlePalette": {
      "bokehCore": "rgba(229, 185, 138, 0.32)",
      "bokehRim": "rgba(245, 158, 11, 0.24)",
      "bokehGlow": "rgba(217, 119, 6, 0.09)",
      "accentBokehCore": "rgba(254, 243, 199, 0.28)",
      "accentBokehRim": "rgba(245, 158, 11, 0.20)",
      "dustCore": "rgba(253, 248, 243, 0.96)",
      "dustGlow": "rgba(245, 158, 11, 0.42)"
    },
    "appleTheme": {
      "id": 7,
      "name": "Desert Titanium Gold",
      "bg": "linear-gradient(145deg, #211913 0%, #38291E 50%, #140F0B 100%)",
      "glow1": "#E5B98A",
      "glow2": "#F59E0B",
      "cardBg": "rgba(56, 42, 31, 0.58)",
      "cardBorder": "rgba(243, 213, 181, 0.22)",
      "nextBg": "rgba(74, 54, 38, 0.76)",
      "nextBorder": "#F59E0B",
      "activeBg": "rgba(44, 58, 49, 0.72)",
      "activeBorder": "#34D399",
      "centerBg": "rgba(64, 47, 34, 0.72)",
      "centerBorder": "rgba(245, 158, 11, 0.52)",
      "textMain": "#FDF8F3",
      "accentGold": "#FCD34D",
      "accentEmerald": "#34D399",
      "badgeTextDark": "#1A120B",
      "tickerBg": "rgba(24, 17, 12, 0.90)"
    }
  },
  "space_black_macbook": {
    "id": "space_black_macbook",
    "kind": "svg-mosque",
    "label": "Space Black MacBook Pro",
    "hiLabel": "स्पेस ब्लैक (MacBook Pro)",
    "subtitle": "Anodized Space Black Night, Subtle Indigo Nebula & Smoked Glass",
    "skyStops": [
      "#040507",
      "#090A0D",
      "#14161D",
      "#1C1F2B",
      "#050608"
    ],
    "horizonGlowColor": "#6366F1",
    "horizonGlowOpacity": 0.14,
    "celestialType": "moon",
    "celestialPrimary": "#F8FAFC",
    "celestialSecondary": "#818CF8",
    "showStars": true,
    "starsOpacity": 0.85,
    "marbleLight": "#F8FAFC",
    "marbleMid": "#CBD5E1",
    "marbleDark": "#475569",
    "archGlowStops": [
      "#FEF08A",
      "#F59E0B",
      "#4338CA"
    ],
    "foliageColor": "#050608",
    "trunkColor": "#0B0D12",
    "groundTopColor": "#101218",
    "groundBottomColor": "#040507",
    "overlayGradient": "linear-gradient(180deg, rgba(9, 10, 13, 0.26) 0%, rgba(20, 22, 29, 0.14) 50%, rgba(5, 6, 8, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "24, 27, 36",
      "nextCardRgb": "34, 38, 50",
      "badgeBg": "#090A0D",
      "borderColor": "rgba(255, 255, 255, 0.18)",
      "currentBorderColor": "rgba(34, 211, 238, 0.75)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.38)",
      "accentColor": "#FBBF24",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#090A0D"
    },
    "particlePalette": {
      "bokehCore": "rgba(99, 102, 241, 0.30)",
      "bokehRim": "rgba(251, 191, 36, 0.22)",
      "bokehGlow": "rgba(99, 102, 241, 0.08)",
      "accentBokehCore": "rgba(224, 231, 255, 0.26)",
      "accentBokehRim": "rgba(34, 211, 238, 0.18)",
      "dustCore": "rgba(248, 250, 252, 0.96)",
      "dustGlow": "rgba(129, 140, 248, 0.40)"
    },
    "appleTheme": {
      "id": 8,
      "name": "Space Black MacBook Pro",
      "bg": "linear-gradient(160deg, #090A0D 0%, #14161D 50%, #050608 100%)",
      "glow1": "#6366F1",
      "glow2": "#F59E0B",
      "cardBg": "rgba(24, 27, 36, 0.68)",
      "cardBorder": "rgba(255, 255, 255, 0.14)",
      "nextBg": "rgba(34, 38, 50, 0.82)",
      "nextBorder": "#FBBF24",
      "activeBg": "rgba(24, 42, 46, 0.78)",
      "activeBorder": "#22D3EE",
      "centerBg": "rgba(28, 32, 42, 0.78)",
      "centerBorder": "rgba(255, 255, 255, 0.28)",
      "textMain": "#F8FAFC",
      "accentGold": "#FBBF24",
      "accentEmerald": "#22D3EE",
      "badgeTextDark": "#090A0D",
      "tickerBg": "rgba(10, 12, 16, 0.92)"
    }
  },
  "midnight_anodized_blue": {
    "id": "midnight_anodized_blue",
    "kind": "svg-mosque",
    "label": "Midnight Anodized Blue",
    "hiLabel": "मिडनाइट एनोडाइज़्ड ब्लू",
    "subtitle": "Deep Anodized Cobalt Sky, Moonlit Mosque & Warm Gold Highlights",
    "skyStops": [
      "#040812",
      "#070E1F",
      "#102142",
      "#173161",
      "#040812"
    ],
    "horizonGlowColor": "#3B82F6",
    "horizonGlowOpacity": 0.18,
    "celestialType": "moon",
    "celestialPrimary": "#F1F5F9",
    "celestialSecondary": "#60A5FA",
    "showStars": true,
    "starsOpacity": 0.92,
    "marbleLight": "#F1F5F9",
    "marbleMid": "#BFDBFE",
    "marbleDark": "#3B82F6",
    "archGlowStops": [
      "#FEF08A",
      "#FBBF24",
      "#1D4ED8"
    ],
    "foliageColor": "#030814",
    "trunkColor": "#071024",
    "groundTopColor": "#0B1836",
    "groundBottomColor": "#030712",
    "overlayGradient": "linear-gradient(180deg, rgba(7, 14, 31, 0.26) 0%, rgba(16, 33, 66, 0.16) 50%, rgba(4, 8, 18, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "16, 33, 66",
      "nextCardRgb": "24, 46, 80",
      "badgeBg": "#060B19",
      "borderColor": "rgba(147, 197, 253, 0.24)",
      "currentBorderColor": "rgba(56, 189, 248, 0.78)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.40)",
      "accentColor": "#FBBF24",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#DBEAFE",
      "dialAccent": "#060B19"
    },
    "particlePalette": {
      "bokehCore": "rgba(59, 130, 246, 0.32)",
      "bokehRim": "rgba(251, 191, 36, 0.24)",
      "bokehGlow": "rgba(37, 99, 235, 0.09)",
      "accentBokehCore": "rgba(219, 234, 254, 0.28)",
      "accentBokehRim": "rgba(56, 189, 248, 0.20)",
      "dustCore": "rgba(241, 245, 249, 0.98)",
      "dustGlow": "rgba(96, 165, 250, 0.44)"
    },
    "appleTheme": {
      "id": 9,
      "name": "Midnight Anodized Blue",
      "bg": "linear-gradient(145deg, #070E1F 0%, #102142 52%, #040812 100%)",
      "glow1": "#3B82F6",
      "glow2": "#FBBF24",
      "cardBg": "rgba(16, 33, 66, 0.58)",
      "cardBorder": "rgba(147, 197, 253, 0.20)",
      "nextBg": "rgba(24, 46, 88, 0.76)",
      "nextBorder": "#FBBF24",
      "activeBg": "rgba(14, 52, 74, 0.76)",
      "activeBorder": "#38BDF8",
      "centerBg": "rgba(20, 40, 78, 0.72)",
      "centerBorder": "rgba(251, 191, 36, 0.52)",
      "textMain": "#F1F5F9",
      "accentGold": "#FBBF24",
      "accentEmerald": "#38BDF8",
      "badgeTextDark": "#060B19",
      "tickerBg": "rgba(7, 14, 31, 0.90)"
    }
  },
  "watch_ultra_wayfinder": {
    "id": "watch_ultra_wayfinder",
    "kind": "svg-mosque",
    "label": "Apple Watch Ultra Wayfinder",
    "hiLabel": "वॉच अल्ट्रा वेफ़ाइंडर",
    "subtitle": "Tactical Matte Graphite, International Orange Accents & Emerald Active",
    "skyStops": [
      "#050608",
      "#0B0D10",
      "#191D24",
      "#232832",
      "#07080A"
    ],
    "horizonGlowColor": "#FF6B00",
    "horizonGlowOpacity": 0.16,
    "celestialType": "crescent",
    "celestialPrimary": "#FED7AA",
    "celestialSecondary": "#FF6B00",
    "showStars": true,
    "starsOpacity": 0.8,
    "marbleLight": "#F8FAFC",
    "marbleMid": "#CBD5E1",
    "marbleDark": "#475569",
    "archGlowStops": [
      "#FED7AA",
      "#FF6B00",
      "#9A3412"
    ],
    "foliageColor": "#06080A",
    "trunkColor": "#0D1014",
    "groundTopColor": "#12151B",
    "groundBottomColor": "#050608",
    "overlayGradient": "linear-gradient(180deg, rgba(11, 13, 16, 0.26) 0%, rgba(25, 29, 36, 0.14) 50%, rgba(7, 8, 10, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "26, 30, 38",
      "nextCardRgb": "44, 30, 20",
      "badgeBg": "#0B0D10",
      "borderColor": "rgba(255, 255, 255, 0.18)",
      "currentBorderColor": "rgba(16, 185, 129, 0.80)",
      "nextBorderColor": "#FF6B00",
      "nextRingColor": "rgba(255, 107, 0, 0.42)",
      "accentColor": "#FF8A3D",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#0B0D10"
    },
    "particlePalette": {
      "bokehCore": "rgba(255, 107, 0, 0.30)",
      "bokehRim": "rgba(255, 138, 61, 0.24)",
      "bokehGlow": "rgba(255, 107, 0, 0.09)",
      "accentBokehCore": "rgba(254, 215, 170, 0.26)",
      "accentBokehRim": "rgba(16, 185, 129, 0.20)",
      "dustCore": "rgba(255, 247, 237, 0.96)",
      "dustGlow": "rgba(255, 107, 0, 0.42)"
    },
    "appleTheme": {
      "id": 10,
      "name": "Apple Watch Ultra Wayfinder",
      "bg": "linear-gradient(150deg, #0B0D10 0%, #191D24 50%, #07080A 100%)",
      "glow1": "#FF6B00",
      "glow2": "#10B981",
      "cardBg": "rgba(26, 30, 38, 0.72)",
      "cardBorder": "rgba(255, 255, 255, 0.16)",
      "nextBg": "rgba(44, 30, 20, 0.84)",
      "nextBorder": "#FF6B00",
      "activeBg": "rgba(20, 46, 38, 0.80)",
      "activeBorder": "#10B981",
      "centerBg": "rgba(32, 36, 44, 0.82)",
      "centerBorder": "#FF6B00",
      "textMain": "#FFFFFF",
      "accentGold": "#FF8A3D",
      "accentEmerald": "#10B981",
      "badgeTextDark": "#0B0D10",
      "tickerBg": "rgba(12, 14, 18, 0.92)"
    }
  },
  "tahajjud_indigo_aerial": {
    "id": "tahajjud_indigo_aerial",
    "kind": "svg-mosque",
    "label": "Tahajjud Deep Indigo Aerial",
    "hiLabel": "तहज्जुद डीप इंडिगो",
    "subtitle": "Pre-Dawn Starlit Indigo Aerial, Glowing Crescent & Sapphire Cards",
    "skyStops": [
      "#07051A",
      "#0D0B26",
      "#1E1B4B",
      "#2C2769",
      "#09071A"
    ],
    "horizonGlowColor": "#818CF8",
    "horizonGlowOpacity": 0.18,
    "celestialType": "crescent",
    "celestialPrimary": "#EEF2FF",
    "celestialSecondary": "#818CF8",
    "showStars": true,
    "starsOpacity": 1,
    "marbleLight": "#EEF2FF",
    "marbleMid": "#C7D2FE",
    "marbleDark": "#6366F1",
    "archGlowStops": [
      "#FEF08A",
      "#FDE047",
      "#4F46E5"
    ],
    "foliageColor": "#070618",
    "trunkColor": "#0F0D2E",
    "groundTopColor": "#14113D",
    "groundBottomColor": "#060514",
    "overlayGradient": "linear-gradient(180deg, rgba(13, 11, 38, 0.26) 0%, rgba(30, 27, 75, 0.14) 50%, rgba(9, 7, 26, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "30, 27, 75",
      "nextCardRgb": "44, 41, 80",
      "badgeBg": "#0D0B26",
      "borderColor": "rgba(199, 210, 254, 0.24)",
      "currentBorderColor": "rgba(56, 189, 248, 0.78)",
      "nextBorderColor": "#FDE047",
      "nextRingColor": "rgba(253, 224, 71, 0.38)",
      "accentColor": "#FDE047",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E0E7FF",
      "dialAccent": "#0D0B26"
    },
    "particlePalette": {
      "bokehCore": "rgba(129, 140, 248, 0.32)",
      "bokehRim": "rgba(253, 224, 71, 0.22)",
      "bokehGlow": "rgba(99, 102, 241, 0.09)",
      "accentBokehCore": "rgba(238, 242, 255, 0.28)",
      "accentBokehRim": "rgba(56, 189, 248, 0.20)",
      "dustCore": "rgba(238, 242, 255, 0.98)",
      "dustGlow": "rgba(129, 140, 248, 0.44)"
    },
    "appleTheme": {
      "id": 11,
      "name": "Tahajjud Deep Indigo Aerial",
      "bg": "linear-gradient(145deg, #0D0B26 0%, #1E1B4B 50%, #09071A 100%)",
      "glow1": "#818CF8",
      "glow2": "#FBBF24",
      "cardBg": "rgba(30, 27, 75, 0.55)",
      "cardBorder": "rgba(199, 210, 254, 0.20)",
      "nextBg": "rgba(49, 46, 129, 0.72)",
      "nextBorder": "#FDE047",
      "activeBg": "rgba(30, 58, 95, 0.72)",
      "activeBorder": "#38BDF8",
      "centerBg": "rgba(39, 36, 98, 0.68)",
      "centerBorder": "rgba(253, 224, 71, 0.48)",
      "textMain": "#EEF2FF",
      "accentGold": "#FDE047",
      "accentEmerald": "#38BDF8",
      "badgeTextDark": "#0D0B26",
      "tickerBg": "rgba(13, 11, 38, 0.88)"
    }
  },
  "fajr_rose_gold": {
    "id": "fajr_rose_gold",
    "kind": "svg-mosque",
    "label": "Fajr Dawn Rose-Gold",
    "hiLabel": "फ़ज्र रोज़-गोल्ड",
    "subtitle": "Blush Rose Horizon, Dawn Sun Glow & Plum Frosted Glass",
    "skyStops": [
      "#140C1A",
      "#1E1326",
      "#3B1F3A",
      "#592C54",
      "#140D1C"
    ],
    "horizonGlowColor": "#F472B6",
    "horizonGlowOpacity": 0.24,
    "celestialType": "dawn-sun",
    "celestialPrimary": "#FBCFE8",
    "celestialSecondary": "#F472B6",
    "showStars": true,
    "starsOpacity": 0.55,
    "marbleLight": "#FDF2F8",
    "marbleMid": "#FBCFE8",
    "marbleDark": "#BE185D",
    "archGlowStops": [
      "#FEF08A",
      "#F472B6",
      "#9D174D"
    ],
    "foliageColor": "#140A1A",
    "trunkColor": "#24122B",
    "groundTopColor": "#2D1636",
    "groundBottomColor": "#0F0714",
    "overlayGradient": "linear-gradient(180deg, rgba(30, 19, 38, 0.24) 0%, rgba(59, 31, 58, 0.14) 50%, rgba(20, 13, 28, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "54, 29, 56",
      "nextCardRgb": "76, 38, 68",
      "badgeBg": "#1E1326",
      "borderColor": "rgba(251, 207, 232, 0.24)",
      "currentBorderColor": "rgba(103, 232, 249, 0.78)",
      "nextBorderColor": "#FCD34D",
      "nextRingColor": "rgba(252, 211, 77, 0.38)",
      "accentColor": "#FCD34D",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#FCE7F3",
      "dialAccent": "#1E1326"
    },
    "particlePalette": {
      "bokehCore": "rgba(244, 114, 182, 0.32)",
      "bokehRim": "rgba(252, 211, 77, 0.22)",
      "bokehGlow": "rgba(236, 72, 153, 0.09)",
      "accentBokehCore": "rgba(253, 242, 248, 0.28)",
      "accentBokehRim": "rgba(103, 232, 249, 0.18)",
      "dustCore": "rgba(253, 242, 248, 0.96)",
      "dustGlow": "rgba(244, 114, 182, 0.42)"
    },
    "appleTheme": {
      "id": 12,
      "name": "Fajr Dawn Rose-Gold",
      "bg": "linear-gradient(145deg, #1E1326 0%, #3B1F3A 50%, #140D1C 100%)",
      "glow1": "#F472B6",
      "glow2": "#FBBF24",
      "cardBg": "rgba(54, 29, 56, 0.56)",
      "cardBorder": "rgba(251, 207, 232, 0.20)",
      "nextBg": "rgba(76, 38, 68, 0.74)",
      "nextBorder": "#FCD34D",
      "activeBg": "rgba(42, 48, 72, 0.72)",
      "activeBorder": "#67E8F9",
      "centerBg": "rgba(64, 34, 62, 0.70)",
      "centerBorder": "rgba(252, 211, 77, 0.50)",
      "textMain": "#FDF2F8",
      "accentGold": "#FCD34D",
      "accentEmerald": "#67E8F9",
      "badgeTextDark": "#1E1326",
      "tickerBg": "rgba(24, 14, 30, 0.88)"
    }
  },
  "asr_golden_warmth": {
    "id": "asr_golden_warmth",
    "kind": "svg-mosque",
    "label": "Asr Golden Hour Warmth",
    "hiLabel": "अस्र गोल्डन वॉर्मथ",
    "subtitle": "Rich Amber Courtyard Sun, Warm Bronze Marble & Emerald Current",
    "skyStops": [
      "#170E05",
      "#241709",
      "#452B0E",
      "#6B4214",
      "#170E05"
    ],
    "horizonGlowColor": "#F59E0B",
    "horizonGlowOpacity": 0.24,
    "celestialType": "sunset-sun",
    "celestialPrimary": "#FEF08A",
    "celestialSecondary": "#F59E0B",
    "showStars": false,
    "starsOpacity": 0,
    "marbleLight": "#FFFBEB",
    "marbleMid": "#FDE68A",
    "marbleDark": "#B45309",
    "archGlowStops": [
      "#FEF08A",
      "#F59E0B",
      "#92400E"
    ],
    "foliageColor": "#160D04",
    "trunkColor": "#261708",
    "groundTopColor": "#331F0B",
    "groundBottomColor": "#120A03",
    "overlayGradient": "linear-gradient(180deg, rgba(36, 23, 9, 0.24) 0%, rgba(69, 43, 14, 0.14) 50%, rgba(23, 14, 5, 0.30) 100%)",
    "cardPalette": {
      "cardRgb": "62, 39, 14",
      "nextCardRgb": "78, 50, 18",
      "badgeBg": "#1C1105",
      "borderColor": "rgba(253, 230, 138, 0.25)",
      "currentBorderColor": "rgba(52, 211, 153, 0.78)",
      "nextBorderColor": "#FDE047",
      "nextRingColor": "rgba(253, 224, 71, 0.40)",
      "accentColor": "#FDE047",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#FEF3C7",
      "dialAccent": "#1C1105"
    },
    "particlePalette": {
      "bokehCore": "rgba(245, 158, 11, 0.34)",
      "bokehRim": "rgba(253, 224, 71, 0.24)",
      "bokehGlow": "rgba(217, 119, 6, 0.09)",
      "accentBokehCore": "rgba(255, 251, 235, 0.28)",
      "accentBokehRim": "rgba(52, 211, 153, 0.18)",
      "dustCore": "rgba(255, 251, 235, 0.96)",
      "dustGlow": "rgba(245, 158, 11, 0.44)"
    },
    "appleTheme": {
      "id": 13,
      "name": "Asr Golden Hour Warmth",
      "bg": "linear-gradient(145deg, #241709 0%, #452B0E 50%, #170E05 100%)",
      "glow1": "#F59E0B",
      "glow2": "#10B981",
      "cardBg": "rgba(62, 39, 14, 0.58)",
      "cardBorder": "rgba(253, 230, 138, 0.22)",
      "nextBg": "rgba(86, 54, 18, 0.76)",
      "nextBorder": "#FDE047",
      "activeBg": "rgba(28, 58, 44, 0.74)",
      "activeBorder": "#34D399",
      "centerBg": "rgba(74, 46, 16, 0.72)",
      "centerBorder": "rgba(253, 224, 71, 0.55)",
      "textMain": "#FFFBEB",
      "accentGold": "#FDE047",
      "accentEmerald": "#34D399",
      "badgeTextDark": "#1C1105",
      "tickerBg": "rgba(28, 18, 7, 0.90)"
    }
  },
  "maghrib_twilight_violet": {
    "id": "maghrib_twilight_violet",
    "kind": "svg-mosque",
    "label": "Maghrib Twilight Violet",
    "hiLabel": "मग़रिब ट्वाइलाइट वॉयलेट",
    "subtitle": "Dusk Violet Sky, Coral Sunset Horizon & Amethyst Frosted Cards",
    "skyStops": [
      "#0E081A",
      "#170E29",
      "#2E1A47",
      "#48266E",
      "#0E081A"
    ],
    "horizonGlowColor": "#C084FC",
    "horizonGlowOpacity": 0.24,
    "celestialType": "sunset-sun",
    "celestialPrimary": "#FED7AA",
    "celestialSecondary": "#C084FC",
    "showStars": true,
    "starsOpacity": 0.45,
    "marbleLight": "#FAF5FF",
    "marbleMid": "#E9D5FF",
    "marbleDark": "#7E22CE",
    "archGlowStops": [
      "#FED7AA",
      "#FB923C",
      "#6B21A8"
    ],
    "foliageColor": "#10081F",
    "trunkColor": "#1C0F33",
    "groundTopColor": "#251442",
    "groundBottomColor": "#0A0514",
    "overlayGradient": "linear-gradient(180deg, rgba(23, 14, 41, 0.26) 0%, rgba(46, 26, 71, 0.14) 50%, rgba(14, 8, 26, 0.32) 100%)",
    "cardPalette": {
      "cardRgb": "44, 25, 68",
      "nextCardRgb": "64, 34, 80",
      "badgeBg": "#170E29",
      "borderColor": "rgba(233, 213, 255, 0.24)",
      "currentBorderColor": "rgba(56, 189, 248, 0.78)",
      "nextBorderColor": "#FDBA74",
      "nextRingColor": "rgba(253, 186, 116, 0.40)",
      "accentColor": "#FDBA74",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#F3E8FF",
      "dialAccent": "#170E29"
    },
    "particlePalette": {
      "bokehCore": "rgba(192, 132, 252, 0.32)",
      "bokehRim": "rgba(253, 186, 116, 0.24)",
      "bokehGlow": "rgba(168, 85, 247, 0.09)",
      "accentBokehCore": "rgba(250, 245, 255, 0.28)",
      "accentBokehRim": "rgba(56, 189, 248, 0.18)",
      "dustCore": "rgba(250, 245, 255, 0.96)",
      "dustGlow": "rgba(192, 132, 252, 0.42)"
    },
    "appleTheme": {
      "id": 14,
      "name": "Maghrib Twilight Violet",
      "bg": "linear-gradient(145deg, #170E29 0%, #2E1A47 50%, #0E081A 100%)",
      "glow1": "#C084FC",
      "glow2": "#FB923C",
      "cardBg": "rgba(44, 25, 68, 0.58)",
      "cardBorder": "rgba(233, 213, 255, 0.20)",
      "nextBg": "rgba(64, 34, 92, 0.76)",
      "nextBorder": "#FDBA74",
      "activeBg": "rgba(28, 52, 68, 0.74)",
      "activeBorder": "#38BDF8",
      "centerBg": "rgba(54, 30, 80, 0.72)",
      "centerBorder": "rgba(253, 186, 116, 0.52)",
      "textMain": "#FAF5FF",
      "accentGold": "#FDBA74",
      "accentEmerald": "#38BDF8",
      "badgeTextDark": "#170E29",
      "tickerBg": "rgba(20, 11, 34, 0.90)"
    }
  },
  "makkah_kiswah_gold": {
    "id": "makkah_kiswah_gold",
    "kind": "svg-mosque",
    "label": "Makkah Kiswah Pitch & 24K Gold",
    "hiLabel": "मक्का किस्वा और 24K गोल्ड",
    "subtitle": "Pure Kiswah Pitch Black, 24K Gold Embroidery Borders & Crescent",
    "skyStops": [
      "#000000",
      "#0A0907",
      "#14120E",
      "#1E1912",
      "#030302"
    ],
    "horizonGlowColor": "#D97706",
    "horizonGlowOpacity": 0.16,
    "celestialType": "crescent",
    "celestialPrimary": "#FDE68A",
    "celestialSecondary": "#FBBF24",
    "showStars": true,
    "starsOpacity": 0.85,
    "marbleLight": "#FFFBEB",
    "marbleMid": "#FDE68A",
    "marbleDark": "#92400E",
    "archGlowStops": [
      "#FEF08A",
      "#FBBF24",
      "#92400E"
    ],
    "foliageColor": "#050403",
    "trunkColor": "#0D0B08",
    "groundTopColor": "#14110C",
    "groundBottomColor": "#000000",
    "overlayGradient": "linear-gradient(180deg, rgba(14, 12, 9, 0.28) 0%, rgba(20, 18, 14, 0.16) 50%, rgba(0, 0, 0, 0.36) 100%)",
    "cardPalette": {
      "cardRgb": "19, 17, 13",
      "nextCardRgb": "34, 28, 16",
      "badgeBg": "#090806",
      "borderColor": "rgba(251, 191, 36, 0.28)",
      "currentBorderColor": "rgba(16, 185, 129, 0.80)",
      "nextBorderColor": "#FBBF24",
      "nextRingColor": "rgba(251, 191, 36, 0.44)",
      "accentColor": "#FBBF24",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#FEF3C7",
      "dialAccent": "#090806"
    },
    "particlePalette": {
      "bokehCore": "rgba(251, 191, 36, 0.34)",
      "bokehRim": "rgba(217, 119, 6, 0.26)",
      "bokehGlow": "rgba(245, 158, 11, 0.09)",
      "accentBokehCore": "rgba(255, 251, 235, 0.28)",
      "accentBokehRim": "rgba(16, 185, 129, 0.18)",
      "dustCore": "rgba(255, 251, 235, 0.98)",
      "dustGlow": "rgba(251, 191, 36, 0.46)"
    },
    "appleTheme": {
      "id": 15,
      "name": "Makkah Kiswah Pitch & 24K Gold",
      "bg": "radial-gradient(circle at 50% 35%, #14120E 0%, #000000 85%)",
      "glow1": "#D97706",
      "glow2": "#FBBF24",
      "cardBg": "rgba(18, 16, 12, 0.82)",
      "cardBorder": "rgba(251, 191, 36, 0.26)",
      "nextBg": "rgba(34, 28, 16, 0.92)",
      "nextBorder": "#FBBF24",
      "activeBg": "rgba(16, 32, 24, 0.88)",
      "activeBorder": "#10B981",
      "centerBg": "rgba(24, 20, 14, 0.88)",
      "centerBorder": "#FBBF24",
      "textMain": "#FFFBEB",
      "accentGold": "#FBBF24",
      "accentEmerald": "#10B981",
      "badgeTextDark": "#090806",
      "tickerBg": "rgba(12, 10, 7, 0.95)"
    }
  },
  "alaqsa_cobalt_gold": {
    "id": "alaqsa_cobalt_gold",
    "kind": "svg-mosque",
    "label": "Al-Aqsa Cobalt & Gold",
    "hiLabel": "अल-अक़्सा कोबाल्ट और गोल्ड",
    "subtitle": "Cerulean Cobalt Tilework Sky, Golden Dome Crescent & Teal Current",
    "skyStops": [
      "#040C1A",
      "#06162E",
      "#0D2D5E",
      "#133F80",
      "#040D1C"
    ],
    "horizonGlowColor": "#0284C7",
    "horizonGlowOpacity": 0.22,
    "celestialType": "crescent",
    "celestialPrimary": "#FEF08A",
    "celestialSecondary": "#FACC15",
    "showStars": true,
    "starsOpacity": 0.88,
    "marbleLight": "#F0F9FF",
    "marbleMid": "#BAE6FD",
    "marbleDark": "#0369A1",
    "archGlowStops": [
      "#FEF08A",
      "#FACC15",
      "#A16207"
    ],
    "foliageColor": "#030B17",
    "trunkColor": "#06172E",
    "groundTopColor": "#092245",
    "groundBottomColor": "#030914",
    "overlayGradient": "linear-gradient(180deg, rgba(6, 22, 46, 0.26) 0%, rgba(13, 45, 94, 0.14) 50%, rgba(4, 13, 28, 0.34) 100%)",
    "cardPalette": {
      "cardRgb": "12, 42, 78",
      "nextCardRgb": "18, 56, 80",
      "badgeBg": "#040D1C",
      "borderColor": "rgba(125, 211, 252, 0.25)",
      "currentBorderColor": "rgba(45, 212, 191, 0.78)",
      "nextBorderColor": "#FACC15",
      "nextRingColor": "rgba(250, 204, 21, 0.40)",
      "accentColor": "#FACC15",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E0F2FE",
      "dialAccent": "#040D1C"
    },
    "particlePalette": {
      "bokehCore": "rgba(2, 132, 199, 0.32)",
      "bokehRim": "rgba(250, 204, 21, 0.24)",
      "bokehGlow": "rgba(14, 165, 233, 0.09)",
      "accentBokehCore": "rgba(240, 249, 255, 0.28)",
      "accentBokehRim": "rgba(45, 212, 191, 0.20)",
      "dustCore": "rgba(240, 249, 255, 0.98)",
      "dustGlow": "rgba(56, 189, 248, 0.44)"
    },
    "appleTheme": {
      "id": 16,
      "name": "Al-Aqsa Cobalt & Gold",
      "bg": "linear-gradient(145deg, #06162E 0%, #0D2D5E 50%, #040D1C 100%)",
      "glow1": "#0284C7",
      "glow2": "#FACC15",
      "cardBg": "rgba(12, 42, 86, 0.58)",
      "cardBorder": "rgba(125, 211, 252, 0.22)",
      "nextBg": "rgba(18, 56, 110, 0.76)",
      "nextBorder": "#FACC15",
      "activeBg": "rgba(12, 62, 68, 0.76)",
      "activeBorder": "#2DD4BF",
      "centerBg": "rgba(15, 48, 98, 0.72)",
      "centerBorder": "#FACC15",
      "textMain": "#F0F9FF",
      "accentGold": "#FACC15",
      "accentEmerald": "#2DD4BF",
      "badgeTextDark": "#040D1C",
      "tickerBg": "rgba(6, 20, 42, 0.90)"
    }
  },
  "apple_park_sage": {
    "id": "apple_park_sage",
    "kind": "svg-mosque",
    "label": "Apple Park Glass & Sage",
    "hiLabel": "एप्पल पार्क सेज ग्लास",
    "subtitle": "Botanical Courtyard Sage, Warm Parchment Gold & Mint Frosted Glass",
    "skyStops": [
      "#0A120F",
      "#101C18",
      "#1D332B",
      "#28453A",
      "#0A120F"
    ],
    "horizonGlowColor": "#6EE7B7",
    "horizonGlowOpacity": 0.18,
    "celestialType": "crescent",
    "celestialPrimary": "#FDE68A",
    "celestialSecondary": "#6EE7B7",
    "showStars": true,
    "starsOpacity": 0.78,
    "marbleLight": "#ECFDF5",
    "marbleMid": "#D1FAE5",
    "marbleDark": "#34D399",
    "archGlowStops": [
      "#FEF3C7",
      "#FDE68A",
      "#059669"
    ],
    "foliageColor": "#08120E",
    "trunkColor": "#0F211B",
    "groundTopColor": "#142B23",
    "groundBottomColor": "#070F0C",
    "overlayGradient": "linear-gradient(180deg, rgba(16, 28, 24, 0.24) 0%, rgba(29, 51, 43, 0.14) 50%, rgba(10, 18, 15, 0.30) 100%)",
    "cardPalette": {
      "cardRgb": "28, 48, 41",
      "nextCardRgb": "38, 66, 56",
      "badgeBg": "#0A120F",
      "borderColor": "rgba(209, 250, 229, 0.24)",
      "currentBorderColor": "rgba(110, 231, 183, 0.78)",
      "nextBorderColor": "#FDE68A",
      "nextRingColor": "rgba(253, 230, 138, 0.38)",
      "accentColor": "#FDE68A",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#D1FAE5",
      "dialAccent": "#0A120F"
    },
    "particlePalette": {
      "bokehCore": "rgba(110, 231, 183, 0.32)",
      "bokehRim": "rgba(253, 230, 138, 0.24)",
      "bokehGlow": "rgba(52, 211, 153, 0.09)",
      "accentBokehCore": "rgba(236, 253, 245, 0.28)",
      "accentBokehRim": "rgba(110, 231, 183, 0.20)",
      "dustCore": "rgba(236, 253, 245, 0.96)",
      "dustGlow": "rgba(110, 231, 183, 0.42)"
    },
    "appleTheme": {
      "id": 17,
      "name": "Apple Park Glass & Sage",
      "bg": "linear-gradient(145deg, #101C18 0%, #1D332B 50%, #0A120F 100%)",
      "glow1": "#6EE7B7",
      "glow2": "#FDE68A",
      "cardBg": "rgba(28, 48, 41, 0.56)",
      "cardBorder": "rgba(209, 250, 229, 0.18)",
      "nextBg": "rgba(38, 66, 56, 0.74)",
      "nextBorder": "#FDE68A",
      "activeBg": "rgba(26, 62, 54, 0.74)",
      "activeBorder": "#6EE7B7",
      "centerBg": "rgba(33, 56, 48, 0.70)",
      "centerBorder": "rgba(253, 230, 138, 0.45)",
      "textMain": "#ECFDF5",
      "accentGold": "#FDE68A",
      "accentEmerald": "#6EE7B7",
      "badgeTextDark": "#0A120F",
      "tickerBg": "rgba(12, 22, 18, 0.88)"
    }
  },
  "hig_contrast_dark": {
    "id": "hig_contrast_dark",
    "kind": "svg-mosque",
    "label": "HIG Increased Contrast Dark",
    "hiLabel": "हाई कॉन्ट्रास्ट डार्क",
    "subtitle": "Pure OLED Obsidian Canvas, Crisp Graphite Borders & Accessibility Gold",
    "skyStops": [
      "#000000",
      "#020305",
      "#06090F",
      "#0B1018",
      "#000000"
    ],
    "horizonGlowColor": "#FFD60A",
    "horizonGlowOpacity": 0.08,
    "celestialType": "moon",
    "celestialPrimary": "#FFFFFF",
    "celestialSecondary": "#FFD60A",
    "showStars": true,
    "starsOpacity": 0.9,
    "marbleLight": "#FFFFFF",
    "marbleMid": "#E2E8F0",
    "marbleDark": "#64748B",
    "archGlowStops": [
      "#FFFBEB",
      "#FFD60A",
      "#B45309"
    ],
    "foliageColor": "#020305",
    "trunkColor": "#080B10",
    "groundTopColor": "#0B1017",
    "groundBottomColor": "#000000",
    "overlayGradient": "linear-gradient(180deg, rgba(0, 0, 0, 0.28) 0%, rgba(6, 9, 15, 0.16) 50%, rgba(0, 0, 0, 0.36) 100%)",
    "cardPalette": {
      "cardRgb": "13, 17, 23",
      "nextCardRgb": "22, 27, 34",
      "badgeBg": "#000000",
      "borderColor": "#6E7681",
      "currentBorderColor": "#32D74B",
      "nextBorderColor": "#FFD60A",
      "nextRingColor": "rgba(255, 214, 10, 0.44)",
      "accentColor": "#FFD60A",
      "dialCenter": "#FFFFFF",
      "dialEdge": "#E2E8F0",
      "dialAccent": "#000000"
    },
    "particlePalette": {
      "bokehCore": "rgba(255, 214, 10, 0.28)",
      "bokehRim": "rgba(50, 215, 75, 0.22)",
      "bokehGlow": "rgba(255, 214, 10, 0.08)",
      "accentBokehCore": "rgba(255, 255, 255, 0.26)",
      "accentBokehRim": "rgba(255, 214, 10, 0.20)",
      "dustCore": "rgba(255, 255, 255, 0.98)",
      "dustGlow": "rgba(255, 214, 10, 0.40)"
    },
    "appleTheme": {
      "id": 18,
      "name": "HIG Increased Contrast Dark",
      "bg": "#000000",
      "glow1": "#000000",
      "glow2": "#000000",
      "cardBg": "#0D1117",
      "cardBorder": "#6E7681",
      "nextBg": "#161B22",
      "nextBorder": "#FFD60A",
      "activeBg": "#0F241D",
      "activeBorder": "#32D74B",
      "centerBg": "#11161F",
      "centerBorder": "#FFD60A",
      "textMain": "#FFFFFF",
      "accentGold": "#FFD60A",
      "accentEmerald": "#32D74B",
      "badgeTextDark": "#000000",
      "tickerBg": "#0D1117"
    }
  }
} as Record<ExportedThemeId, ExportedThemeDefinition>;

export function getCardGlassStyle(themeId: ExportedThemeId, cardOpacity = 82): React.CSSProperties {
  const theme = EXPORTED_THEMES[themeId];
  const isTvWebView = isAndroidTvWebViewRuntime();
  const baseAlpha = cardOpacity !== 82 ? cardOpacity / 100 : 0.68;
  const alpha = isTvWebView ? Math.min(0.9, baseAlpha + 0.14) : baseAlpha;
  return {
    backgroundColor: `rgba(${theme.cardPalette.cardRgb}, ${alpha})`,
    borderColor: theme.cardPalette.borderColor,
    borderStyle: 'solid',
    borderWidth: '1px',
    ...(isTvWebView
      ? {}
      : {
          backdropFilter: 'blur(26px) saturate(180%) brightness(1.03)',
          WebkitBackdropFilter: 'blur(26px) saturate(180%) brightness(1.03)',
        }),
    backgroundImage:
      'linear-gradient(155deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 44%, rgba(255, 255, 255, 0) 100%)',
    boxShadow:
      'inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 0 0 0.5px rgba(255, 255, 255, 0.12), 0 12px 30px rgba(0, 0, 0, 0.28)',
  };
}

export function getNextCardGlassStyle(themeId: ExportedThemeId, cardOpacity = 82): React.CSSProperties {
  const theme = EXPORTED_THEMES[themeId];
  const isTvWebView = isAndroidTvWebViewRuntime();
  const baseAlpha = cardOpacity !== 82 ? Math.min(96, cardOpacity + 8) / 100 : 0.78;
  const alpha = isTvWebView ? Math.min(0.94, baseAlpha + 0.1) : baseAlpha;
  return {
    backgroundColor: `rgba(${theme.cardPalette.nextCardRgb}, ${alpha})`,
    borderColor: theme.cardPalette.nextBorderColor,
    borderStyle: 'solid',
    borderWidth: '2px',
    ...(isTvWebView
      ? {}
      : {
          backdropFilter: 'blur(30px) saturate(190%) brightness(1.05)',
          WebkitBackdropFilter: 'blur(30px) saturate(190%) brightness(1.05)',
        }),
    backgroundImage:
      'linear-gradient(155deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.04) 46%, rgba(255, 255, 255, 0) 100%)',
    boxShadow: `0 0 28px ${theme.cardPalette.nextRingColor}, inset 0 1px 0 rgba(255, 255, 255, 0.34), inset 0 0 14px ${theme.cardPalette.nextRingColor}`,
  };
}

export function getCurrentCardGlassStyle(themeId: ExportedThemeId, cardOpacity = 82): React.CSSProperties {
  const theme = EXPORTED_THEMES[themeId];
  const isTvWebView = isAndroidTvWebViewRuntime();
  const baseAlpha = cardOpacity !== 82 ? cardOpacity / 100 : 0.68;
  const alpha = isTvWebView ? Math.min(0.9, baseAlpha + 0.14) : baseAlpha;
  const isThemes2 = Boolean(theme.appleTheme) || themeId === 'electric_purple';
  const currentBorder = isThemes2 ? theme.cardPalette.currentBorderColor : 'rgba(47, 230, 161, 0.58)';
  return {
    backgroundColor: `rgba(${theme.cardPalette.cardRgb}, ${alpha})`,
    borderColor: currentBorder,
    borderStyle: 'solid',
    borderWidth: '1.5px',
    ...(isTvWebView
      ? {}
      : {
          backdropFilter: 'blur(26px) saturate(180%) brightness(1.03)',
          WebkitBackdropFilter: 'blur(26px) saturate(180%) brightness(1.03)',
        }),
    backgroundImage:
      'linear-gradient(155deg, rgba(255, 255, 255, 0.12) 0%, rgba(255, 255, 255, 0.03) 44%, rgba(255, 255, 255, 0) 100%)',
    boxShadow:
      '0 0 14px rgba(47, 230, 161, 0.16), inset 0 1px 0 rgba(255, 255, 255, 0.24), inset 0 0 8px rgba(47, 230, 161, 0.08), 0 12px 30px rgba(0, 0, 0, 0.28)',
  };
}

const HOUR_NUMERALS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTE_TICKS = Array.from({ length: 60 }, (_, i) => i);

function getHindiDayPeriodFromHour(h24: number): string {
  if (h24 >= 4 && h24 < 12) return 'सुबह';
  if (h24 >= 12 && h24 < 16) return 'दोपहर';
  if (h24 >= 16 && h24 < 20) return 'शाम';
  return 'रात';
}

const AnalogClockStaticFace = React.memo(function AnalogClockStaticFace({
  dialCenter,
  dialEdge,
  dialAccent,
  gradId,
}: {
  dialCenter?: string;
  dialEdge?: string;
  dialAccent?: string;
  gradId?: string;
}) {
  const useCustomDial = Boolean(dialCenter && dialEdge && gradId);
  const hourTickColor = dialAccent || '#1e293b';
  const numeralColor = dialAccent || '#0f172a';
  return (
    <>
      {useCustomDial && (
        <defs>
          <radialGradient id={gradId} cx="50%" cy="46%" r="54%">
            <stop offset="0%" stopColor={dialCenter} />
            <stop offset="100%" stopColor={dialEdge} />
          </radialGradient>
        </defs>
      )}
      <circle cx="100" cy="100" r="97" fill="none" stroke="rgba(15, 23, 42, 0.14)" strokeWidth="2.5" />
      <circle
        cx="100"
        cy="100"
        r="95.5"
        fill={useCustomDial ? `url(#${gradId})` : '#ffffff'}
        stroke={useCustomDial ? dialEdge : '#e2e8f0'}
        strokeWidth="1"
      />
      {MINUTE_TICKS.map((tick) => {
        const isHour = tick % 5 === 0;
        const angle = (tick * 6 * Math.PI) / 180;
        const rOuter = 91.5;
        const rInner = isHour ? 85.5 : 88.5;
        return (
          <line
            key={tick}
            x1={(100 + Math.sin(angle) * rInner).toFixed(2)}
            y1={(100 - Math.cos(angle) * rInner).toFixed(2)}
            x2={(100 + Math.sin(angle) * rOuter).toFixed(2)}
            y2={(100 - Math.cos(angle) * rOuter).toFixed(2)}
            stroke={isHour ? hourTickColor : '#94a3b8'}
            strokeWidth={isHour ? '2' : '0.9'}
            strokeLinecap="round"
          />
        );
      })}
      {HOUR_NUMERALS.map((h) => {
        const angle = (h * 30 * Math.PI) / 180;
        const r = 72.5;
        return (
          <text
            key={h}
            x={(100 + Math.sin(angle) * r).toFixed(2)}
            y={(100 - Math.cos(angle) * r + 1).toFixed(2)}
            fill={numeralColor}
            fontWeight="700"
            fontSize={h % 3 === 0 ? '20.5' : '18'}
            textAnchor="middle"
            dominantBaseline="central"
            style={{ fontVariantNumeric: 'tabular-nums' }}
          >
            {h}
          </text>
        );
      })}
    </>
  );
});

export const AnalogClock = React.memo(
  function AnalogClock({
    date = new Date(),
    size = 204,
    className = '',
    language,
    dialCenter,
    dialEdge,
    dialAccent,
  }: {
    date?: Date;
    size?: number;
    className?: string;
    language?: 'hi' | 'en';
    dialCenter?: string;
    dialEdge?: string;
    dialAccent?: string;
  }) {
    const uid = useId().replace(/:/g, '');
    const rawHours = date.getHours();
    const amPm = language === 'hi' ? getHindiDayPeriodFromHour(rawHours) : rawHours >= 12 ? 'PM' : 'AM';
    const sec = date.getSeconds();
    const min = date.getMinutes() + sec / 60;
    const hr = (rawHours % 12) + min / 60;
    const handColor = dialAccent || '#0f172a';

    return (
      <svg viewBox="0 0 200 200" width={size} height={size} className={className} role="img" aria-label="Analog Clock">
        <AnalogClockStaticFace
          dialCenter={dialCenter}
          dialEdge={dialEdge}
          dialAccent={dialAccent}
          gradId={`ac_dial_${uid}`}
        />
        <text x="100" y="139" fill={handColor} fontWeight="700" fontSize="12" letterSpacing="0.08em" textAnchor="middle" dominantBaseline="central">
          {amPm}
        </text>
        <g style={{ transformOrigin: '100px 100px', transform: `rotate(${(hr * 30).toFixed(2)}deg)` }}>
          <path d="M 97 110 L 98.2 50 A 1.8 1.8 0 0 1 101.8 50 L 103 110 A 3 3 0 0 1 97 110 Z" fill={handColor} />
        </g>
        <g style={{ transformOrigin: '100px 100px', transform: `rotate(${(min * 6).toFixed(2)}deg)` }}>
          <path d="M 97.7 112 L 98.6 25 A 1.4 1.4 0 0 1 101.4 25 L 102.3 112 A 2.3 2.3 0 0 1 97.7 112 Z" fill={handColor} />
        </g>
        <g style={{ transformOrigin: '100px 100px', transform: `rotate(${(sec * 6).toFixed(2)}deg)` }}>
          <path d="M 99 118 L 99.45 19 A 0.55 0.55 0 0 1 100.55 19 L 101 118 A 1 1 0 0 1 99 118 Z" fill={handColor} />
        </g>
        <circle cx="100" cy="100" r="4.8" fill={handColor} />
        <circle cx="100" cy="100" r="1.6" fill="#ffffff" />
      </svg>
    );
  },
  (prev, next) =>
    prev.size === next.size &&
    prev.className === next.className &&
    prev.language === next.language &&
    prev.dialCenter === next.dialCenter &&
    prev.dialEdge === next.dialEdge &&
    prev.dialAccent === next.dialAccent &&
    Math.floor((prev.date?.getTime() ?? 0) / 1000) === Math.floor((next.date?.getTime() ?? 0) / 1000)
);

export function DigitalClockCard({
  date = new Date(),
  themeId = 'midnight',
  badgeText = 'IST',
}: {
  date?: Date;
  themeId?: ExportedThemeId;
  badgeText?: string;
}) {
  const theme = EXPORTED_THEMES[themeId];
  const h24 = date.getHours();
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  const digits = `${String(h12).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}`;
  const isTvWebView = isAndroidTvWebViewRuntime();
  return (
    <div
      style={{
        backgroundColor: `rgba(${theme.cardPalette.cardRgb}, ${isTvWebView ? 0.84 : 0.68})`,
        border: `1px solid ${theme.cardPalette.borderColor}`,
        borderRadius: '14px',
        ...(isTvWebView
          ? {}
          : {
              backdropFilter: 'blur(26px) saturate(180%) brightness(1.03)',
              WebkitBackdropFilter: 'blur(26px) saturate(180%) brightness(1.03)',
            }),
        padding: '8px 12px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.15)', paddingBottom: 4 }}>
        <span style={{ fontSize: 9, letterSpacing: '0.14em', fontWeight: 700, color: '#9FC0B5' }}>LIVE DIGITAL CLOCK</span>
        <span style={{ fontSize: 9, fontWeight: 800, padding: '1px 6px', borderRadius: 4, backgroundColor: theme.cardPalette.badgeBg, border: `1px solid ${theme.cardPalette.borderColor}`, color: theme.cardPalette.accentColor }}>{badgeText}</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8, paddingTop: 4 }}>
        <span style={{ color: '#FFFFFF', fontWeight: 900, fontSize: 38, lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>{digits}</span>
        <span style={{ color: theme.cardPalette.accentColor, fontWeight: 800, fontSize: 15 }}>{period}</span>
      </div>
    </div>
  );
}

export const FIREFLY_INTENSITY = 0.95;
export const FIREFLY_SPEED_SCALE = 0.67;

export const FireflyParticleOverlay = React.memo(function FireflyParticleOverlay({
  themeId = 'midnight',
  particleStyle = 'fireflies',
  density = 48,
  intensity = FIREFLY_INTENSITY,
  paused = false,
  className = '',
}: {
  themeId?: ExportedThemeId;
  particleStyle?: ParticleStyle;
  density?: number;
  intensity?: number;
  paused?: boolean;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const styleRef = useRef<ParticleStyle>(particleStyle);
  styleRef.current = particleStyle;
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const intensityRef = useRef<number>(intensity);
  intensityRef.current = Math.max(0.05, Math.min(1, intensity));
  const isIdle = paused || particleStyle === 'off';
  const { tier: tvPerfTier, profile: tvProfile } = useTvAnimationProfile();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const bufW = tvProfile.fireflyWidth;
    const bufH = tvProfile.fireflyHeight;
    if (canvas.width !== bufW) canvas.width = bufW;
    if (canvas.height !== bufH) canvas.height = bufH;
    // Scale logical 960x540 space into adaptive backing buffer (384x216 on TCL T6D, 480x270 on T6C/desktop)
    ctx.setTransform(bufW / 960, 0, 0, bufH / 540, 0, 0);

    if (isIdle) {
      ctx.clearRect(0, 0, 960, 540);
      return;
    }

    const palette = EXPORTED_THEMES[themeId].particlePalette;

    const makeRadial = (stops: [number, string][], size = 48) => {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const sCtx = c.getContext('2d');
      if (sCtx) {
        const r = size / 2;
        const g = sCtx.createRadialGradient(r, r, 0, r, r, r);
        for (const [offset, color] of stops) g.addColorStop(offset, color);
        sCtx.fillStyle = g;
        sCtx.fillRect(0, 0, size, size);
      }
      return c;
    };

    const fireflyLime = makeRadial([[0, 'rgba(255,254,235,1)'], [0.22, 'rgba(217,249,157,0.78)'], [0.52, 'rgba(163,230,53,0.22)'], [1, 'rgba(0,0,0,0)']], 48);
    const fireflyGold = makeRadial([[0, 'rgba(255,251,235,1)'], [0.22, 'rgba(253,224,71,0.80)'], [0.52, 'rgba(245,158,11,0.24)'], [1, 'rgba(0,0,0,0)']], 48);
    const bokehSprite = makeRadial([[0, palette.bokehCore], [0.62, palette.bokehCore], [0.82, palette.bokehRim], [0.94, palette.bokehGlow], [1, 'rgba(0,0,0,0)']], 96);
    const dustSprite = makeRadial([[0, palette.dustCore], [0.35, palette.dustCore], [0.72, palette.dustGlow], [1, 'rgba(0,0,0,0)']], 20);

    const effectiveDensity = tvProfile.ecoSmooth ? Math.max(12, Math.round(density * 0.78)) : density;
    // Original firefly appearance & density, with 5% intensity reduction (0.95) and 67% gentle movement speed (0.67)
    const fireflies = Array.from({ length: effectiveDensity }, (_, i) => ({
      x: ((i * 131.7 + 41) % 920) + 20,
      y: 75 + ((i * 67.3 + 23) % 435),
      angle: (i * 1.37) % (Math.PI * 2),
      speed: (12 + (i % 6) * 3.4) * FIREFLY_SPEED_SCALE,
      turnFreq: (0.45 + (i % 5) * 0.18) * 0.8,
      phase: i * 0.83,
      pulseFreq: 0.6 + (i % 7) * 0.2,
      pulsePhase: i * 1.17,
      size: 24 + (i % 4) * 6,
      gold: i % 3 === 0,
    }));

    const bokehOrbs = Array.from({ length: tvProfile.ecoSmooth ? 16 : 24 }, (_, i) => ({
      x: (i * 149.3) % 960,
      y: (i * 83.7) % 540,
      r: 18 + (i % 5) * 6,
      vx: ((i % 2 === 0 ? 1 : -1) * 1.6),
      vy: -(1.4 + (i % 4) * 0.8),
      ph: i * 0.9,
    }));

    const dustMotes = Array.from({ length: tvProfile.ecoSmooth ? 54 : 85 }, (_, i) => ({
      x: (i * 97.1) % 960,
      y: (i * 53.7) % 540,
      r: 1.2 + (i % 3) * 0.7,
      vy: -(2.4 + (i % 5) * 0.9),
      ph: i * 0.7,
    }));

    const compositeOp = tvProfile.useLighterBlend ? 'lighter' : 'source-over';
    const alphaBoost = tvProfile.useLighterBlend ? 1 : 1.08;

    const loop = createTvAnimationLoop({
      isPaused: () => pausedRef.current || styleRef.current === 'off',
      onPauseClear: () => ctx.clearRect(0, 0, 960, 540),
      getMinFrameMs: (p) => p.canvasMinFrameMs,
      sampleGovernor: true,
      onFrame: ({ nowMs, dtSec: dt }) => {
        const t = nowMs / 1000;
        const mode = styleRef.current;
        const curIntensity = intensityRef.current;

        ctx.clearRect(0, 0, 960, 540);
        ctx.globalCompositeOperation = compositeOp;

        if (mode === 'fireflies') {
          // 95% intensity (only 5% reduced from original) with gentle smooth drift movement
          const activeFireflyCount = Math.max(1, Math.round(fireflies.length * curIntensity));
          for (let i = 0; i < activeFireflyCount; i++) {
            const ff = fireflies[i];
            ff.angle += (Math.sin(t * ff.turnFreq + ff.phase) * 0.9 + Math.cos(t * 0.37 + ff.phase * 1.7) * 0.45) * FIREFLY_SPEED_SCALE * dt;
            ff.x += Math.cos(ff.angle) * ff.speed * dt;
            ff.y += (Math.sin(ff.angle) * ff.speed * 0.72 - 1.2 * FIREFLY_SPEED_SCALE) * dt;
            if (ff.x < -24) ff.x = 984;
            if (ff.x > 984) ff.x = -24;
            if (ff.y < 30) ff.y = 528;
            if (ff.y > 532) ff.y = 65;
            const wave = 0.5 + 0.5 * Math.sin(t * ff.pulseFreq + ff.pulsePhase);
            const glow = 0.22 + 0.78 * wave * wave;
            const drawSize = ff.size * (0.82 + 0.42 * glow);
            ctx.globalAlpha = Math.min(0.98, glow * 0.94 * curIntensity * alphaBoost);
            ctx.drawImage(ff.gold ? fireflyGold : fireflyLime, ff.x - drawSize * 0.5, ff.y - drawSize * 0.5, drawSize, drawSize);
          }
        } else {
          if (mode === 'both' || mode === 'bokeh') {
            for (let i = 0; i < bokehOrbs.length; i++) {
              const orb = bokehOrbs[i];
              orb.y += orb.vy * dt;
              orb.x += (orb.vx + Math.sin(t * 0.3 + orb.ph) * 4) * dt;
              if (orb.y < -55) orb.y = 595;
              ctx.globalAlpha = Math.min(0.55, (0.22 + 0.14 * Math.sin(t * 0.4 + orb.ph)) * alphaBoost);
              ctx.drawImage(bokehSprite, orb.x - orb.r, orb.y - orb.r, orb.r * 2, orb.r * 2);
            }
          }
          if (mode === 'both' || mode === 'dust') {
            for (let i = 0; i < dustMotes.length; i++) {
              const m = dustMotes[i];
              m.y += m.vy * dt;
              m.x += Math.sin(t * 0.4 + m.ph) * 2.5 * dt;
              if (m.y < -8) m.y = 548;
              ctx.globalAlpha = Math.min(0.92, (0.45 + 0.4 * Math.abs(Math.sin(t * 0.5 + m.ph))) * alphaBoost);
              const s = m.r * 3;
              ctx.drawImage(dustSprite, m.x - s * 0.5, m.y - s * 0.5, s, s);
            }
          }
        }
        ctx.globalAlpha = 1;
      },
    });
    loop.start();
    return () => {
      loop.stop();
      for (const sprite of [fireflyLime, fireflyGold, bokehSprite, dustSprite]) {
        sprite.width = 0;
        sprite.height = 0;
      }
    };
  }, [themeId, density, isIdle, tvPerfTier]);

  return (
    <canvas
      ref={canvasRef}
      width={tvProfile.fireflyWidth}
      height={tvProfile.fireflyHeight}
      className={`pointer-events-none ${className}`}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        inset: 0,
        transform: 'translate3d(0, 0, 0)',
        backfaceVisibility: 'hidden',
        contain: 'strict',
      }}
    />
  );
});

export type WeatherCondition = 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow';

export interface WeatherAtmosphereSpec {
  condition: WeatherCondition;
  label: string;
  hiLabel: string;
  icon: string;
  tintGradient: string;
  rainIntensity: number;
  mistIntensity: number;
  cloudIntensity: number;
  stormIntensity: number;
  snowIntensity: number;
  starlightBoost: number;
}

export const WEATHER_ATMOSPHERE_PRESETS: Record<WeatherCondition, WeatherAtmosphereSpec> = {
  "clear": {
    "condition": "clear",
    "label": "Clear Sky",
    "hiLabel": "साफ़ आसमान",
    "icon": "☀️",
    "tintGradient": "radial-gradient(circle at 75% 18%, rgba(254, 240, 138, 0.10) 0%, rgba(15, 23, 42, 0.0) 58%)",
    "rainIntensity": 0,
    "mistIntensity": 0,
    "cloudIntensity": 0,
    "stormIntensity": 0,
    "snowIntensity": 0,
    "starlightBoost": 0
  },
  "cloudy": {
    "condition": "cloudy",
    "label": "Soft Clouds",
    "hiLabel": "हल्के बादल",
    "icon": "⛅",
    "tintGradient": "linear-gradient(180deg, rgba(148, 163, 184, 0.18) 0%, rgba(30, 41, 59, 0.14) 55%, rgba(15, 23, 42, 0.18) 100%)",
    "rainIntensity": 0,
    "mistIntensity": 0,
    "cloudIntensity": 0.85,
    "stormIntensity": 0,
    "snowIntensity": 0,
    "starlightBoost": 0
  },
  "mist": {
    "condition": "mist",
    "label": "Valley Mist",
    "hiLabel": "सुबह की धुंध",
    "icon": "☁️",
    "tintGradient": "linear-gradient(180deg, rgba(203, 213, 225, 0.14) 0%, rgba(148, 163, 184, 0.24) 65%, rgba(226, 232, 240, 0.22) 100%)",
    "rainIntensity": 0,
    "mistIntensity": 0.82,
    "cloudIntensity": 0,
    "stormIntensity": 0,
    "snowIntensity": 0,
    "starlightBoost": 0
  },
  "rain": {
    "condition": "rain",
    "label": "Gentle Rain",
    "hiLabel": "बारिश",
    "icon": "🌧️",
    "tintGradient": "linear-gradient(180deg, rgba(15, 38, 66, 0.34) 0%, rgba(12, 28, 52, 0.24) 55%, rgba(8, 22, 42, 0.38) 100%)",
    "rainIntensity": 0.72,
    "mistIntensity": 0,
    "cloudIntensity": 0,
    "stormIntensity": 0,
    "snowIntensity": 0,
    "starlightBoost": 0
  },
  "storm": {
    "condition": "storm",
    "label": "Thunderstorm",
    "hiLabel": "आंधी-तूफ़ान",
    "icon": "⛈️",
    "tintGradient": "linear-gradient(180deg, rgba(17, 24, 39, 0.50) 0%, rgba(30, 27, 75, 0.34) 55%, rgba(15, 23, 42, 0.52) 100%)",
    "rainIntensity": 0.82,
    "mistIntensity": 0,
    "cloudIntensity": 0,
    "stormIntensity": 0.9,
    "snowIntensity": 0,
    "starlightBoost": 0
  },
  "snow": {
    "condition": "snow",
    "label": "Winter Snow",
    "hiLabel": "बर्फ़बारी",
    "icon": "❄️",
    "tintGradient": "linear-gradient(180deg, rgba(186, 230, 253, 0.20) 0%, rgba(148, 163, 184, 0.16) 55%, rgba(224, 242, 254, 0.22) 100%)",
    "rainIntensity": 0,
    "mistIntensity": 0,
    "cloudIntensity": 0,
    "stormIntensity": 0,
    "snowIntensity": 0.82,
    "starlightBoost": 0
  }
};

export const MIN_LIGHTNING_INTERVAL_SEC = 10;
const LIGHTNING_CYCLE_SEC = 12.5;
const LIGHTNING_STRIKE_DURATION_SEC = 0.68;

const STORM_BOLT_ANCHORS = [
  { originX: 468, originY: 2, endX: 492, endY: 315, seed: 11 },
  { originX: 785, originY: 2, endX: 742, endY: 345, seed: 29 },
  { originX: 168, originY: 2, endX: 204, endY: 340, seed: 47 },
  { originX: 305, originY: 2, endX: 254, endY: 295, seed: 67 },
  { originX: 650, originY: 2, endX: 702, endY: 310, seed: 83 },
];

const weatherNoise = (seed: number, step: number): number => {
  const x = Math.sin(seed * 12.9898 + step * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export function buildLightningBoltSegments(anchor: (typeof STORM_BOLT_ANCHORS)[number]) {
  const steps = 14;
  const trunk: { x: number; y: number }[] = [];
  const dxTotal = anchor.endX - anchor.originX;
  const dyTotal = anchor.endY - anchor.originY;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const envelope = Math.sin(t * Math.PI);
    const jitterX = i === 0 || i === steps ? 0 : (weatherNoise(anchor.seed, i * 3 + 1) - 0.5) * 52 * (0.4 + 0.6 * envelope);
    const jitterY = i === 0 || i === steps ? 0 : (weatherNoise(anchor.seed, i * 3 + 2) - 0.5) * 9;
    trunk.push({ x: Number((anchor.originX + dxTotal * t + jitterX).toFixed(1)), y: Number((anchor.originY + dyTotal * t + jitterY).toFixed(1)) });
  }
  const segments = [{ points: trunk, widthScale: 1, alphaScale: 1 }];
  // Primary and secondary realistic forked branches
  [3, 6, 9].forEach((jointIdx, bIdx) => {
    const start = trunk[jointIdx];
    if (!start) return;
    const dir = bIdx % 2 === 0 ? -1 : 1;
    const branchLenX = dir * (44 + weatherNoise(anchor.seed + 5, bIdx + 1) * 42);
    const branchLenY = 64 + weatherNoise(anchor.seed + 9, bIdx + 2) * 48;
    const branchPts = [start];
    for (let j = 1; j <= 6; j++) {
      const bt = j / 6;
      const bJitter = (weatherNoise(anchor.seed + bIdx * 17, j * 5) - 0.5) * 20;
      branchPts.push({ x: Number((start.x + branchLenX * bt + bJitter).toFixed(1)), y: Number((start.y + branchLenY * bt).toFixed(1)) });
    }
    segments.push({
      points: branchPts,
      widthScale: bIdx === 0 ? 0.62 : bIdx === 1 ? 0.48 : 0.36,
      alphaScale: bIdx === 0 ? 0.88 : bIdx === 1 ? 0.74 : 0.6,
    });
    // Add a fine sub-fork off the first two primary branches
    if (bIdx < 2 && branchPts[3]) {
      const subStart = branchPts[3];
      const subDir = -dir;
      const subPts = [subStart];
      for (let k = 1; k <= 3; k++) {
        const st = k / 3;
        const sJitter = (weatherNoise(anchor.seed + 31 + bIdx * 7, k * 3) - 0.5) * 12;
        subPts.push({
          x: Number((subStart.x + subDir * (26 * st) + sJitter).toFixed(1)),
          y: Number((subStart.y + 34 * st).toFixed(1)),
        });
      }
      segments.push({ points: subPts, widthScale: 0.28, alphaScale: 0.52 });
    }
  });
  return segments;
}

export function getStormLightningState(timeSeconds: number, stormIntensity: number) {
  if (stormIntensity <= 0.2) return { active: false, flashAlpha: 0, boltAlpha: 0, originX: 468, originY: 2, segments: [] as ReturnType<typeof buildLightningBoltSegments> };
  const safeTime = Math.max(0, timeSeconds);
  const cycleIndex = Math.floor(safeTime / LIGHTNING_CYCLE_SEC);
  const phase = safeTime % LIGHTNING_CYCLE_SEC;
  // Deterministic per-cycle strike onset between 1.0s and 2.2s within a 12.5s cycle:
  // end-to-start quiet gap is guaranteed >= (12.5 + 1.0 - (2.2 + 0.68)) = 10.62s > 10s!
  const strikeStart = 1.0 + weatherNoise(cycleIndex + 1, 7) * 1.2;
  const strikeEnd = strikeStart + LIGHTNING_STRIKE_DURATION_SEC;
  let strikeWeight = 0;
  if (phase >= strikeStart && phase < strikeEnd) {
    const u = (phase - strikeStart) / LIGHTNING_STRIKE_DURATION_SEC;
    // Realistic double-pulse thunderstorm restrike envelope (sharp leader peak -> brief dip -> restrike -> decay)
    const primaryPulse = Math.exp(-Math.pow((u - 0.16) / 0.12, 2));
    const restrikePulse = 0.88 * Math.exp(-Math.pow((u - 0.52) / 0.15, 2));
    const tailGlow = Math.max(0, 1 - u) * 0.22;
    strikeWeight = Math.min(1, primaryPulse + restrikePulse + tailGlow);
  }
  if (strikeWeight <= 0.04) return { active: false, flashAlpha: 0, boltAlpha: 0, originX: 468, originY: 2, segments: [] as ReturnType<typeof buildLightningBoltSegments> };
  const anchor = STORM_BOLT_ANCHORS[cycleIndex % STORM_BOLT_ANCHORS.length];
  return {
    active: true,
    flashAlpha: Number((strikeWeight * 0.28 * stormIntensity).toFixed(4)),
    boltAlpha: Number((Math.min(1, strikeWeight * 1.18) * stormIntensity).toFixed(4)),
    originX: anchor.originX,
    originY: anchor.originY,
    segments: buildLightningBoltSegments(anchor),
  };
}

let sharedStormActive = false;
let sharedStormStartMs = 0;

export const WeatherAtmosphereOverlay = React.memo(function WeatherAtmosphereOverlay({
  condition = 'clear',
  spec,
  paused = false,
  className = '',
  layer = 'full',
}: {
  condition?: WeatherCondition;
  spec?: WeatherAtmosphereSpec;
  paused?: boolean;
  className?: string;
  layer?: 'full' | 'back' | 'front';
}) {
  const activeSpec = spec ?? WEATHER_ATMOSPHERE_PRESETS[condition];
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const specRef = useRef<WeatherAtmosphereSpec>(activeSpec);
  specRef.current = activeSpec;
  const pausedRef = useRef<boolean>(paused);
  pausedRef.current = paused;
  const layerRef = useRef<'full' | 'back' | 'front'>(layer);
  layerRef.current = layer;
  const isIdle = paused || activeSpec.condition === 'clear';
  const { tier: tvPerfTier, profile: tvProfile } = useTvAnimationProfile();

  useEffect(() => {
    const isStormNow = !paused && activeSpec.stormIntensity > 0.2;
    if (isStormNow && !sharedStormActive) {
      sharedStormActive = true;
      sharedStormStartMs = performance.now();
    } else if (!isStormNow && sharedStormActive) {
      sharedStormActive = false;
    }
  }, [activeSpec.stormIntensity, paused]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const bufW = tvProfile.weatherWidth;
    const bufH = tvProfile.weatherHeight;
    if (canvas.width !== bufW) canvas.width = bufW;
    if (canvas.height !== bufH) canvas.height = bufH;
    // Scale logical 960x540 weather coordinates into adaptive backing buffer (480x270 on TCL T6D, 640x360 on T6C/desktop)
    ctx.setTransform(bufW / 960, 0, 0, bufH / 540, 0, 0);

    if (isIdle) {
      ctx.clearRect(0, 0, 960, 540);
      return;
    }

    const totalRainDrops = Math.max(60, Math.round(135 * tvProfile.weatherRainScale));
    const rainDrops = Array.from({ length: totalRainDrops }, (_, i) => ({
      x: ((i * 73.1) % 1020) - 30,
      y: (i * 41.7) % 540,
      len: 14 + (i % 5) * 4.5,
      speed: 440 + (i % 7) * 55,
      alpha: 0.22 + (i % 4) * 0.08,
      bucket: i % 3, // 0 = light, 1 = mid, 2 = bright/thick
      width: i % 5 === 0 ? 1.5 : 1.0,
    }));
    const ripples = Array.from({ length: tvProfile.ecoSmooth ? 10 : 14 }, (_, i) => ({
      x: 40 + ((i * 68) % 880),
      y: 470 + ((i * 19) % 58),
      phase: (i * 0.47) % 1,
      speed: 0.55 + (i % 3) * 0.18,
    }));
    const mistBands = Array.from({ length: 7 }, (_, i) => ({
      x: ((i * 170) % 1100) - 180,
      y: 215 + i * 44,
      w: 360 + (i % 3) * 140,
      h: 48 + (i % 2) * 26,
      speed: (i % 2 === 0 ? 1 : -1) * (10 + (i % 3) * 5),
      alpha: 0.14 + (i % 3) * 0.045,
      phase: i * 1.1,
    }));

    // Lazily allocate offscreen weather sprites ONLY when their condition actually renders
    // (avoids allocating 30+ offscreen Skia bitmaps per layer when unused, preventing TV LMK kills)
    const isAndroidTv = tvProfile.isAndroidTv || isAndroidTvWebViewRuntime();
    let cachedMistSprite: HTMLCanvasElement | null = null;
    const ensureMistSprite = (): HTMLCanvasElement => {
      if (cachedMistSprite) return cachedMistSprite;
      const mistSprite = document.createElement('canvas');
      mistSprite.width = 256;
      mistSprite.height = 128;
      const mistCtx = mistSprite.getContext('2d');
      if (mistCtx) {
        mistCtx.save();
        mistCtx.translate(128, 64);
        mistCtx.scale(1, 0.5);
        const mg = mistCtx.createRadialGradient(0, 0, 8, 0, 0, 128);
        mg.addColorStop(0, 'rgba(226, 238, 248, 1)');
        mg.addColorStop(0.6, 'rgba(203, 213, 225, 0.48)');
        mg.addColorStop(1, 'rgba(203, 213, 225, 0)');
        mistCtx.fillStyle = mg;
        mistCtx.beginPath();
        mistCtx.arc(0, 0, 128, 0, Math.PI * 2);
        mistCtx.fill();
        mistCtx.restore();
      }
      cachedMistSprite = mistSprite;
      return mistSprite;
    };

    let cachedSnowSpriteBank: HTMLCanvasElement[][] | null = null;
    let snowDotSprite: HTMLCanvasElement | null = null;
    const ensureSnowSprites = () => {
      if (!cachedSnowSpriteBank) {
        const snowSpriteBank = buildSnowflakeSpriteBank(isAndroidTv ? 36 : 44, false);
        cachedSnowSpriteBank = snowSpriteBank;
      }
      if (!snowDotSprite) {
        snowDotSprite = buildSnowDotSprite(false);
      }
      return { snowSpriteBank: cachedSnowSpriteBank, snowDotSprite };
    };

    let cloudSprites: HTMLCanvasElement[] | null = null;
    const ensureCloudSprites = (): HTMLCanvasElement[] => {
      if (cloudSprites) return cloudSprites;
      const createCloudSprite = (variant: number) => {
        const sprite = document.createElement('canvas');
        sprite.width = 300;
        sprite.height = 140;
        const sCtx = sprite.getContext('2d');
        if (!sCtx) return sprite;
        const presets = [
          [{ x: 84, y: 84, r: 28 }, { x: 120, y: 64, r: 34 }, { x: 164, y: 56, r: 38 }, { x: 206, y: 72, r: 29 }, { x: 232, y: 86, r: 21 }, { x: 60, y: 88, r: 20 }, { x: 146, y: 86, r: 29 }],
          [{ x: 72, y: 86, r: 24 }, { x: 106, y: 66, r: 33 }, { x: 150, y: 54, r: 36 }, { x: 192, y: 62, r: 33 }, { x: 226, y: 80, r: 25 }, { x: 148, y: 84, r: 27 }],
          [{ x: 80, y: 86, r: 25 }, { x: 124, y: 62, r: 36 }, { x: 170, y: 58, r: 34 }, { x: 212, y: 78, r: 27 }, { x: 146, y: 86, r: 27 }],
        ];
        const mask = document.createElement('canvas');
        mask.width = 300;
        mask.height = 140;
        const mCtx = mask.getContext('2d');
        if (!mCtx) return sprite;
        mCtx.save();
        mCtx.shadowColor = 'rgba(255, 255, 255, 0.92)';
        mCtx.shadowBlur = 18;
        mCtx.fillStyle = '#FFFFFF';
        mCtx.beginPath();
        for (const l of presets[variant % presets.length]) {
          mCtx.moveTo(l.x + l.r, l.y);
          mCtx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
        }
        mCtx.roundRect(58, 76, 178, 28, 14);
        mCtx.fill();
        mCtx.restore();
        sCtx.drawImage(mask, 0, 0);
        mask.width = 0;
        mask.height = 0;
        sCtx.globalCompositeOperation = 'source-in';
        const g = sCtx.createLinearGradient(0, 18, 0, 114);
        g.addColorStop(0, 'rgba(248, 250, 252, 0.90)');
        g.addColorStop(0.5, 'rgba(216, 226, 238, 0.78)');
        g.addColorStop(1, 'rgba(116, 136, 162, 0.56)');
        sCtx.fillStyle = g;
        sCtx.fillRect(0, 0, 300, 140);
        sCtx.globalCompositeOperation = 'source-over';
        return sprite;
      };
      cloudSprites = [0, 1, 2].map(createCloudSprite);
      return cloudSprites;
    };
    const driftingClouds = [
      { x: 35, y: 0, scale: 0.52, speed: 2.3, alpha: 0.72, spriteIdx: 0, bobPhase: 0.2 },
      { x: 295, y: -2, scale: 0.62, speed: 3.0, alpha: 0.86, spriteIdx: 1, bobPhase: 1.1 },
      { x: 520, y: 2, scale: 0.54, speed: 2.1, alpha: 0.80, spriteIdx: 2, bobPhase: 2.0 },
      { x: 760, y: 4, scale: 0.58, speed: 2.7, alpha: 0.76, spriteIdx: 0, bobPhase: 3.1 },
      { x: 165, y: 34, scale: 0.82, speed: 1.7, alpha: 0.62, spriteIdx: 2, bobPhase: 0.8 },
      { x: 415, y: 30, scale: 0.88, speed: 1.6, alpha: 0.68, spriteIdx: 0, bobPhase: 1.9 },
      { x: 690, y: 38, scale: 0.78, speed: 1.9, alpha: 0.60, spriteIdx: 1, bobPhase: 2.7 },
      { x: 120, y: 215, scale: 0.88, speed: 1.4, alpha: 0.52, spriteIdx: 1, bobPhase: 1.4 },
      { x: 480, y: 218, scale: 0.92, speed: 1.2, alpha: 0.55, spriteIdx: 2, bobPhase: 2.5 },
    ];
    const snowFlakeCount = tvProfile.weatherSnowFlakeCount;
    const snowFlakes = Array.from({ length: snowFlakeCount }, (_, i) => {
      const kind = resolveSnowParticleKind(i);
      const isCrystal = kind === 'flake';
      return {
        kind,
        x: (i * 89.3) % 960,
        y: (i * 53.1) % 540,
        size: isCrystal ? 10.5 + (i % 5) * 2.15 : 3.4 + (i % 4) * 1.15,
        vy: isCrystal ? 22 + (i % 5) * 7.5 : 26 + (i % 5) * 9.5,
        vx: (i % 2 === 0 ? 1 : -1) * (isCrystal ? 5 + (i % 3) * 3.5 : 6 + (i % 3) * 4.2),
        phase: i * 0.7,
        alpha: isCrystal ? 0.62 + (i % 4) * 0.1 : 0.44 + (i % 4) * 0.13,
        variant: i % SNOWFLAKE_VARIANT_COUNT,
        rotDeg: (i * 11.7) % SNOWFLAKE_SYMMETRY_DEG,
        spinSpeed: (i % 2 === 0 ? 1 : -1) * (10 + (i % 4) * 5.5),
      };
    });

    const loop = createTvAnimationLoop({
      isPaused: () => pausedRef.current || specRef.current.condition === 'clear',
      onPauseClear: () => ctx.clearRect(0, 0, 960, 540),
      getMinFrameMs: (p) => p.canvasMinFrameMs,
      slotIndex: layer === 'front' ? 1 : undefined,
      totalSlots: 2,
      sampleGovernor: layer !== 'front',
      onFrame: ({ nowMs: now, dtSec: dt }) => {
        const isFrontOnly = layerRef.current === 'front';
        const t = now / 1000;
        const cur = specRef.current;
        ctx.clearRect(0, 0, 960, 540);

      // Exclusive single-effect dispatcher: NEVER draw overlapping weather effects on the same frame
      switch (cur.condition) {
        case 'cloudy': {
          if (!isFrontOnly && cur.cloudIntensity > 0.05) {
            const activeCloudSprites = ensureCloudSprites();
            const gain = Math.max(0.92, cur.cloudIntensity);
            for (let i = 0; i < driftingClouds.length; i++) {
              const c = driftingClouds[i];
              const w = 300 * c.scale;
              const h = 140 * c.scale;
              c.x += c.speed * (0.75 + cur.cloudIntensity * 0.25) * dt;
              if (c.x > 980) c.x = -w - 30;
              ctx.globalAlpha = Math.min(0.92, c.alpha * gain);
              ctx.drawImage(activeCloudSprites[c.spriteIdx], c.x, c.y + Math.sin(t * 0.14 + c.bobPhase) * 1.4, w, h);
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'mist': {
          if (!isFrontOnly && cur.mistIntensity > 0.05) {
            const activeMistSprite = ensureMistSprite();
            for (let i = 0; i < mistBands.length; i++) {
              const band = mistBands[i];
              band.x += band.speed * dt;
              if (band.speed > 0 && band.x > 1020) band.x = -band.w - 40;
              if (band.speed < 0 && band.x < -band.w - 60) band.x = 1020;
              const waveY = band.y + Math.sin(t * 0.5 + band.phase) * 6;
              ctx.globalAlpha = Math.min(0.95, band.alpha * cur.mistIntensity);
              ctx.drawImage(activeMistSprite, band.x, waveY - band.h * 0.55, band.w, band.h * 1.1);
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'storm':
        case 'rain': {
          if (cur.condition === 'storm' && cur.stormIntensity > 0.2) {
            const stormElapsedSec = sharedStormStartMs > 0 ? Math.max(0, (now - sharedStormStartMs) / 1000) : t;
            const lightning = getStormLightningState(stormElapsedSec, cur.stormIntensity);
            if (lightning.active) {
              const layerFlashScale = isFrontOnly ? 0.36 : 1;
              const layerBoltScale = isFrontOnly ? 0.48 : 1;
              const lGrad = ctx.createRadialGradient(lightning.originX, lightning.originY + 32, 18, lightning.originX, lightning.originY + 80, isFrontOnly ? 380 : 480);
              lGrad.addColorStop(0, `rgba(224, 231, 255, ${(lightning.flashAlpha * 1.4 * layerFlashScale).toFixed(3)})`);
              lGrad.addColorStop(0.45, `rgba(129, 140, 248, ${(lightning.flashAlpha * 0.65 * layerFlashScale).toFixed(3)})`);
              lGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
              ctx.fillStyle = lGrad;
              ctx.fillRect(0, 0, 960, 540);
              ctx.save();
              // Avoid additive framebuffer readback stalls on tv-eco-smooth (TCL T6D)
              ctx.globalCompositeOperation = tvProfile.useLighterBlend ? 'lighter' : 'source-over';
              ctx.lineCap = 'round';
              ctx.lineJoin = 'round';
              const passes = tvProfile.ecoSmooth
                ? [
                    { width: 9.0, alphaMul: 0.24, stroke: 'rgba(129, 140, 248, 1)' },
                    { width: 3.4, alphaMul: 0.72, stroke: 'rgba(224, 231, 255, 1)' },
                    { width: 1.4, alphaMul: 0.98, stroke: 'rgba(255, 255, 255, 1)' },
                  ]
                : [
                    { width: 13.0, alphaMul: 0.16, stroke: 'rgba(129, 140, 248, 1)' },
                    { width: 6.2, alphaMul: 0.38, stroke: 'rgba(165, 180, 252, 1)' },
                    { width: 2.8, alphaMul: 0.74, stroke: 'rgba(224, 231, 255, 1)' },
                    { width: 1.3, alphaMul: 0.98, stroke: 'rgba(255, 255, 255, 1)' },
                  ];
              for (const seg of lightning.segments) {
                if (seg.points.length < 2) continue;
                const segAlpha = lightning.boltAlpha * seg.alphaScale * layerBoltScale;
                ctx.beginPath();
                ctx.moveTo(seg.points[0].x, seg.points[0].y);
                for (let p = 1; p < seg.points.length; p++) ctx.lineTo(seg.points[p].x, seg.points[p].y);
                for (const pass of passes) {
                  ctx.globalAlpha = Math.min(1, segAlpha * pass.alphaMul);
                  ctx.lineWidth = Math.max(0.85, pass.width * seg.widthScale);
                  ctx.strokeStyle = pass.stroke;
                  ctx.stroke();
                }
              }
              ctx.restore();
            }
          }

          if (cur.rainIntensity > 0.05) {
            const countScale = isFrontOnly ? 0.36 : 1;
            const alphaScale = isFrontOnly ? 0.62 : 1;
            const activeCount = Math.max(16, Math.round(rainDrops.length * Math.min(1, cur.rainIntensity + 0.15) * countScale));
            const dxFactor = cur.condition === 'storm' ? -0.28 : -0.18;
            const speedMul = 0.85 + cur.rainIntensity * 0.35;
            const intensityAlpha = alphaScale * (0.7 + cur.rainIntensity * 0.3);

            for (let i = 0; i < activeCount; i++) {
              const drop = rainDrops[i];
              drop.y += drop.speed * speedMul * dt;
              drop.x += drop.speed * dxFactor * dt;
              if (drop.y > 550) {
                drop.y = -24 - (i % 19);
                drop.x = ((i * 73.1 + t * 47) % 1040) - 20;
              }
              if (drop.x < -30) drop.x += 1020;
            }

            // Batched 3-bucket stroke pass: reduces ~135 draw calls to 3 draw calls per frame (zero GC string allocs)
            ctx.lineCap = 'round';
            ctx.strokeStyle = '#BAE6FD';
            const bucketAlphas = [0.24, 0.34, 0.45];
            const bucketWidths = [1.0, 1.15, 1.45];
            for (let b = 0; b < 3; b++) {
              ctx.globalAlpha = Math.min(0.85, bucketAlphas[b] * intensityAlpha);
              ctx.lineWidth = bucketWidths[b];
              ctx.beginPath();
              for (let i = b; i < activeCount; i += 3) {
                const drop = rainDrops[i];
                ctx.moveTo(drop.x, drop.y);
                ctx.lineTo(drop.x + drop.len * dxFactor, drop.y + drop.len);
              }
              ctx.stroke();
            }

            if (!isFrontOnly) {
              const rippleCount = Math.round(ripples.length * Math.min(1, cur.rainIntensity + 0.1));
              ctx.lineWidth = 1;
              for (let i = 0; i < rippleCount; i++) {
                const rp = ripples[i];
                rp.phase = (rp.phase + rp.speed * dt) % 1;
                ctx.globalAlpha = (1 - rp.phase) * 0.28 * cur.rainIntensity;
                ctx.beginPath();
                ctx.ellipse(rp.x, rp.y, 4 + rp.phase * 18, 1.5 + rp.phase * 4.5, 0, 0, Math.PI * 2);
                ctx.stroke();
              }
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'snow': {
          if (cur.snowIntensity > 0.05) {
            const { snowSpriteBank: activeSnowBank, snowDotSprite: activeSnowDot } = ensureSnowSprites();
            const countScale = isFrontOnly ? 0.44 : 1;
            const alphaScale = isFrontOnly ? 0.78 : 1;
            const count = Math.round(snowFlakes.length * Math.min(1, cur.snowIntensity + 0.15) * countScale);
            for (let i = 0; i < count; i++) {
              const sf = snowFlakes[i];
              sf.y += sf.vy * dt;
              sf.x += (sf.vx + Math.sin(t * 1.1 + sf.phase) * 14) * dt;
              if (sf.y > 554) { sf.y = -18; sf.x = (sf.x + 960) % 960; }
              if (sf.x < -18) sf.x = 978;
              if (sf.x > 978) sf.x = -18;
              const d = isFrontOnly ? sf.size * 1.1 : sf.size;
              ctx.globalAlpha = Math.min(0.96, sf.alpha * alphaScale * cur.snowIntensity);
              if (sf.kind === 'flake') {
                sf.rotDeg = (sf.rotDeg + sf.spinSpeed * dt) % SNOWFLAKE_SYMMETRY_DEG;
                const rotIdx = resolveSnowflakeRotationIndex(sf.rotDeg);
                ctx.drawImage(activeSnowBank[sf.variant][rotIdx], sf.x - d * 0.5, sf.y - d * 0.5, d, d);
              } else {
                ctx.drawImage(activeSnowDot, sf.x - d * 0.5, sf.y - d * 0.5, d, d);
              }
            }
            ctx.globalAlpha = 1;
          }
          break;
        }
        case 'clear':
        default: {
          // Clear sky animation is exclusively handled by the Firefly Effect (zero overlap)
          break;
        }
      }
      },
    });
    loop.start();
    return () => {
      loop.stop();
      if (cachedMistSprite) {
        cachedMistSprite.width = 0;
        cachedMistSprite.height = 0;
        cachedMistSprite = null;
      }
      if (snowDotSprite) {
        snowDotSprite.width = 0;
        snowDotSprite.height = 0;
        snowDotSprite = null;
      }
      if (cachedSnowSpriteBank) {
        for (const variantFrames of cachedSnowSpriteBank) {
          for (const frameCanvas of variantFrames) {
            frameCanvas.width = 0;
            frameCanvas.height = 0;
          }
        }
        cachedSnowSpriteBank = null;
      }
      if (cloudSprites) {
        for (const c of cloudSprites) {
          c.width = 0;
          c.height = 0;
        }
        cloudSprites = null;
      }
    };
  }, [isIdle, tvPerfTier]);

  return (
    <>
      {layer !== 'front' && (
        <div
          className="z-[3]"
          style={{ background: activeSpec.tintGradient, position: 'absolute', inset: 0, pointerEvents: 'none' }}
          aria-hidden="true"
        />
      )}
      <canvas
        ref={canvasRef}
        width={tvProfile.weatherWidth}
        height={tvProfile.weatherHeight}
        aria-hidden="true"
        className={`pointer-events-none ${className}`}
        style={{
          width: '100%',
          height: '100%',
          position: 'absolute',
          inset: 0,
          opacity: paused ? 0 : 1,
          transform: 'translate3d(0, 0, 0)',
          backfaceVisibility: 'hidden',
          contain: 'strict',
        }}
      />
    </>
  );
});

const SKY_STARS = Array.from({ length: 64 }, (_, i) => ({
  x: Math.round(((i * 193.7 + 47) % 1880) + 20),
  y: Math.round(((i * 79.3 + 19) % 455) + 18),
  r: i % 7 === 0 ? 2.2 : i % 3 === 0 ? 1.5 : 1.05,
  op: i % 5 === 0 ? 0.95 : i % 2 === 0 ? 0.72 : 0.45,
}));

export const MosqueSkyBackground = React.memo(function MosqueSkyBackground({
  themeId = 'midnight',
  className = '',
}: {
  themeId?: ExportedThemeId;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const theme = EXPORTED_THEMES[themeId];
  const skyId = `sky_${uid}`;
  const haloId = `halo_${uid}`;
  const crescId = `cresc_${uid}`;
  const fogId = `fog_${uid}`;
  const marbleId = `marble_${uid}`;
  const archId = `arch_${uid}`;
  const groundId = `ground_${uid}`;

  // Strict scope guard: Keep Theme-2 (e.g. 'electric_purple') and any non-whitelisted ID
  // rendering the exact original SVG unchanged.
  if (!isTheme1RedesignedMosque(themeId)) {
    return (
      <svg
        viewBox="0 0 1920 1080"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
        className={className}
        style={{
          width: '100%',
          height: '100%',
          position: 'absolute',
          inset: 0,
          transform: 'translate3d(0, 0, 0)',
          contain: 'strict',
        }}
      >
        <defs>
          <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.skyStops[0]} />
            <stop offset="35%" stopColor={theme.skyStops[1]} />
            <stop offset="65%" stopColor={theme.skyStops[2]} />
            <stop offset="85%" stopColor={theme.skyStops[3]} />
            <stop offset="100%" stopColor={theme.skyStops[4]} />
          </linearGradient>
          <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme.celestialPrimary} stopOpacity="0.88" />
            <stop offset="35%" stopColor={theme.celestialSecondary} stopOpacity="0.38" />
            <stop offset="100%" stopColor={theme.celestialSecondary} stopOpacity="0" />
          </radialGradient>
          <mask id={crescId}>
            <rect x="0" y="0" width="1920" height="1080" fill="black" />
            <circle cx="1240" cy="145" r="44" fill="white" />
            <circle cx="1260" cy="133" r="39" fill="black" />
          </mask>
          <radialGradient id={fogId} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={theme.horizonGlowColor} stopOpacity={theme.horizonGlowOpacity} />
            <stop offset="100%" stopColor={theme.horizonGlowColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={marbleId} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={theme.marbleLight} />
            <stop offset="55%" stopColor={theme.marbleMid} />
            <stop offset="100%" stopColor={theme.marbleDark} />
          </linearGradient>
          <radialGradient id={archId} cx="50%" cy="62%" r="60%">
            <stop offset="0%" stopColor={theme.archGlowStops[0]} />
            <stop offset="58%" stopColor={theme.archGlowStops[1]} />
            <stop offset="100%" stopColor={theme.archGlowStops[2]} />
          </radialGradient>
          <linearGradient id={groundId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={theme.groundTopColor} />
            <stop offset="100%" stopColor={theme.groundBottomColor} />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1920" height="1080" fill={`url(#${skyId})`} />
        {theme.showStars && theme.starsOpacity > 0 && (
          <g opacity={theme.starsOpacity}>
            {SKY_STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffffff" opacity={s.op} />)}
          </g>
        )}
        {theme.celestialType === 'crescent' ? (
          <g>
            <circle cx="1240" cy="145" r="135" fill={`url(#${haloId})`} />
            <circle cx="1240" cy="145" r="44" fill={theme.celestialPrimary} mask={`url(#${crescId})`} />
          </g>
        ) : theme.celestialType === 'dawn-sun' ? (
          <g>
            <ellipse cx="960" cy="560" rx="540" ry="300" fill={`url(#${haloId})`} />
            <circle cx="960" cy="560" r="110" fill={theme.celestialPrimary} opacity="0.32" />
          </g>
        ) : (
          <g>
            <circle cx="1240" cy={theme.celestialType === 'sunset-sun' ? 390 : 145} r="185" fill={`url(#${haloId})`} />
            <circle cx="1240" cy={theme.celestialType === 'sunset-sun' ? 390 : 145} r="46" fill={theme.celestialPrimary} />
          </g>
        )}
        <ellipse cx="960" cy="620" rx="850" ry="160" fill={`url(#${fogId})`} />
        <rect x="655" y="582" width="610" height="162" fill={theme.marbleMid} />
        <path d="M 862 512 C 845 430, 902 365, 960 325 C 1018 365, 1075 430, 1058 512 Z" fill={`url(#${marbleId})`} />
        {[760, 860, 960, 1060, 1160].map((cx, i) => (
          <path key={cx} d={`M ${cx - (i === 2 ? 38 : 28)} 740 L ${cx - (i === 2 ? 38 : 28)} 660 Q ${cx} ${i === 2 ? 616 : 644} ${cx + (i === 2 ? 38 : 28)} 660 L ${cx + (i === 2 ? 38 : 28)} 740 Z`} fill={`url(#${archId})`} />
        ))}
        <rect x="0" y="786" width="1920" height="294" fill={`url(#${groundId})`} />
      </svg>
    );
  }

  // Redesigned architectural Theme-1 SVG mosque background
  const vignetteId = `vig_${uid}`;
  const innerHaloId = `ihalo_${uid}`;
  const dawnCoreId = `dwn_${uid}`;
  const cloudId = `cld_${uid}`;
  const domeGradId = `dome_${uid}`;
  const domeShadeId = `dshd_${uid}`;
  const facadeGradId = `fac_${uid}`;
  const wingGradId = `wng_${uid}`;
  const minaretGradId = `min_${uid}`;
  const finialGradId = `fin_${uid}`;
  const plinthGradId = `pln_${uid}`;
  const poolGradId = `pol_${uid}`;
  const poolReflId = `prf_${uid}`;
  const archSpillId = `asp_${uid}`;
  const lanternGlowId = `lgl_${uid}`;
  const mistMaskId = `mst_${uid}`;

  const isRamadan = themeId === 'ramadan';
  const isEid = themeId === 'eid_fitr' || themeId === 'eid_adha';
  const isDayOrTwilight =
    themeId === 'dhuhr' || themeId === 'asr' || themeId === 'maghrib' || themeId === 'fajr';
  const isBrightDay = themeId === 'dhuhr';
  const isWarmTwilight = themeId === 'fajr' || themeId === 'asr' || themeId === 'maghrib';
  // Atmospheric tone blending keeps the mosque deeply integrated & painterly (never stark clip-art white)
  const marbleAtmosOpacity = isBrightDay ? 0.62 : isWarmTwilight ? 0.44 : 0.34;
  const wingAtmosOpacity = isBrightDay ? 0.54 : isWarmTwilight ? 0.36 : 0.28;
  const rimHighlightOpacity = isBrightDay ? 0.55 : isWarmTwilight ? 0.52 : 0.46;
  const poolShimmerOpacity = isEid ? 0.56 : isRamadan ? 0.46 : isDayOrTwilight ? 0.3 : 0.4;

  const {
    centralDome,
    flankingDomes,
    wingPavilionDomes,
    outerMinarets,
    innerMinarets,
    wingArchCentersLeft,
    wingArchCentersRight,
    sanctuaryBayCentersLeft,
    sanctuaryBayCentersRight,
    drumClerestoryCenters,
  } = THEME_1_MOSQUE_GEOMETRY;

  const renderFinial = (cx: number, baseY: number, scale = 1, keyPrefix = 'f') => {
    const h = 58 * scale;
    const tipY = baseY - h;
    const orb1Y = baseY - 12 * scale;
    const orb2Y = baseY - 24 * scale;
    const orb3Y = baseY - 34 * scale;
    const crescY = tipY + 9 * scale;
    const cr = 7.5 * scale;
    return (
      <g key={`${keyPrefix}_${cx}`}>
        <path
          d={`M ${cx - 11 * scale} ${baseY + 2 * scale} Q ${cx} ${baseY - 7 * scale} ${cx + 11 * scale} ${baseY + 2 * scale} Z`}
          fill={`url(#${finialGradId})`}
        />
        <line
          x1={cx}
          y1={baseY}
          x2={cx}
          y2={crescY + cr * 0.4}
          stroke={`url(#${finialGradId})`}
          strokeWidth={Math.max(1.5, 2.3 * scale)}
          strokeLinecap="round"
        />
        <circle cx={cx} cy={orb1Y} r={4.1 * scale} fill={`url(#${finialGradId})`} />
        <circle cx={cx} cy={orb2Y} r={3.0 * scale} fill={`url(#${finialGradId})`} />
        <circle cx={cx} cy={orb3Y} r={2.1 * scale} fill={`url(#${finialGradId})`} />
        <path
          d={`M ${cx - cr * 0.85} ${crescY - cr * 0.35} A ${cr} ${cr} 0 1 0 ${cx + cr * 0.85} ${crescY - cr * 0.35} A ${cr * 0.78} ${cr * 0.78} 0 1 1 ${cx - cr * 0.85} ${crescY - cr * 0.35} Z`}
          fill={theme.celestialPrimary}
        />
      </g>
    );
  };

  return (
    <svg
      viewBox="0 0 1920 1080"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className={className}
      style={{
        width: '100%',
        height: '100%',
        position: 'absolute',
        inset: 0,
        transform: 'translate3d(0, 0, 0)',
        contain: 'strict',
      }}
    >
      <defs>
        <linearGradient id={skyId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.skyStops[0]} />
          <stop offset="28%" stopColor={theme.skyStops[1]} />
          <stop offset="56%" stopColor={theme.skyStops[2]} />
          <stop offset="80%" stopColor={theme.skyStops[3]} />
          <stop offset="100%" stopColor={theme.skyStops[4]} />
        </linearGradient>

        <radialGradient id={vignetteId} cx="50%" cy="44%" r="68%">
          <stop offset="0%" stopColor="#000000" stopOpacity="0" />
          <stop offset="70%" stopColor="#000000" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.38" />
        </radialGradient>

        <radialGradient id={haloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.celestialPrimary} stopOpacity="0.54" />
          <stop offset="32%" stopColor={theme.celestialSecondary} stopOpacity="0.22" />
          <stop offset="68%" stopColor={theme.celestialSecondary} stopOpacity="0.06" />
          <stop offset="100%" stopColor={theme.celestialSecondary} stopOpacity="0" />
        </radialGradient>

        <radialGradient id={innerHaloId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.celestialPrimary} stopOpacity="0.82" />
          <stop offset="48%" stopColor={theme.celestialSecondary} stopOpacity="0.24" />
          <stop offset="100%" stopColor={theme.celestialSecondary} stopOpacity="0" />
        </radialGradient>

        <radialGradient id={dawnCoreId} cx="50%" cy="58%" r="50%">
          <stop offset="0%" stopColor={theme.celestialPrimary} stopOpacity="0.52" />
          <stop offset="36%" stopColor={theme.celestialSecondary} stopOpacity="0.26" />
          <stop offset="72%" stopColor={theme.horizonGlowColor} stopOpacity="0.09" />
          <stop offset="100%" stopColor={theme.horizonGlowColor} stopOpacity="0" />
        </radialGradient>

        {/* Crescent positioned cleanly in the 100% unobstructed sky window between title & header pills */}
        <mask id={crescId}>
          <rect x="0" y="0" width="1920" height="1080" fill="black" />
          <circle cx="892" cy="96" r="34" fill="white" />
          <circle cx="908" cy="86" r="29" fill="black" />
        </mask>

        <radialGradient id={fogId} cx="50%" cy="50%" r="50%">
          <stop
            offset="0%"
            stopColor={theme.horizonGlowColor}
            stopOpacity={Math.min(0.44, theme.horizonGlowOpacity * 1.45)}
          />
          <stop
            offset="52%"
            stopColor={theme.horizonGlowColor}
            stopOpacity={theme.horizonGlowOpacity * 0.5}
          />
          <stop offset="100%" stopColor={theme.horizonGlowColor} stopOpacity="0" />
        </radialGradient>

        <linearGradient id={cloudId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={theme.horizonGlowColor} stopOpacity="0" />
          <stop offset="30%" stopColor={theme.celestialPrimary} stopOpacity="0.2" />
          <stop offset="70%" stopColor={theme.horizonGlowColor} stopOpacity="0.16" />
          <stop offset="100%" stopColor={theme.horizonGlowColor} stopOpacity="0" />
        </linearGradient>

        {/* Atmospheric marble/sandstone architectural gradients blended naturally into the scene lighting */}
        <linearGradient id={domeGradId} x1="0.14" y1="0.06" x2="0.88" y2="0.94">
          <stop offset="0%" stopColor={theme.marbleLight} stopOpacity={marbleAtmosOpacity + 0.24} />
          <stop offset="42%" stopColor={theme.marbleMid} stopOpacity={marbleAtmosOpacity + 0.08} />
          <stop offset="100%" stopColor={theme.marbleDark} stopOpacity={marbleAtmosOpacity + 0.04} />
        </linearGradient>

        <linearGradient id={domeShadeId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.celestialPrimary} stopOpacity="0.18" />
          <stop offset="52%" stopColor={theme.skyStops[2]} stopOpacity="0.08" />
          <stop offset="100%" stopColor={theme.groundBottomColor} stopOpacity="0.48" />
        </linearGradient>

        <linearGradient id={facadeGradId} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor={theme.marbleLight} stopOpacity={marbleAtmosOpacity + 0.14} />
          <stop offset="46%" stopColor={theme.marbleMid} stopOpacity={marbleAtmosOpacity + 0.04} />
          <stop offset="100%" stopColor={theme.marbleDark} stopOpacity={marbleAtmosOpacity} />
        </linearGradient>

        <linearGradient id={wingGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.marbleMid} stopOpacity={wingAtmosOpacity + 0.08} />
          <stop offset="100%" stopColor={theme.marbleDark} stopOpacity={wingAtmosOpacity} />
        </linearGradient>

        <linearGradient id={minaretGradId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={theme.marbleLight} stopOpacity={marbleAtmosOpacity + 0.2} />
          <stop offset="48%" stopColor={theme.marbleMid} stopOpacity={marbleAtmosOpacity + 0.05} />
          <stop offset="100%" stopColor={theme.marbleDark} stopOpacity={marbleAtmosOpacity} />
        </linearGradient>

        <linearGradient id={finialGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.celestialPrimary} />
          <stop offset="100%" stopColor={theme.celestialSecondary} />
        </linearGradient>

        <linearGradient id={plinthGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.marbleDark} stopOpacity={marbleAtmosOpacity + 0.12} />
          <stop offset="48%" stopColor={theme.groundTopColor} stopOpacity="0.96" />
          <stop offset="100%" stopColor={theme.groundBottomColor} />
        </linearGradient>

        <linearGradient id={mistMaskId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.horizonGlowColor} stopOpacity="0" />
          <stop offset="65%" stopColor={theme.horizonGlowColor} stopOpacity={isBrightDay ? 0.14 : 0.18} />
          <stop offset="100%" stopColor={theme.groundTopColor} stopOpacity="0" />
        </linearGradient>

        <radialGradient id={archId} cx="50%" cy="56%" r="64%">
          <stop offset="0%" stopColor={theme.archGlowStops[0]} />
          <stop offset="52%" stopColor={theme.archGlowStops[1]} />
          <stop offset="100%" stopColor={theme.archGlowStops[2]} />
        </radialGradient>

        <radialGradient id={archSpillId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.archGlowStops[0]} stopOpacity="0.48" />
          <stop offset="50%" stopColor={theme.archGlowStops[1]} stopOpacity="0.2" />
          <stop offset="100%" stopColor={theme.archGlowStops[2]} stopOpacity="0" />
        </radialGradient>

        <linearGradient id={groundId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.groundTopColor} />
          <stop offset="100%" stopColor={theme.groundBottomColor} />
        </linearGradient>

        <linearGradient id={poolGradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.skyStops[2]} stopOpacity="0.78" />
          <stop offset="45%" stopColor={theme.skyStops[1]} stopOpacity="0.88" />
          <stop offset="100%" stopColor={theme.groundBottomColor} stopOpacity="0.96" />
        </linearGradient>

        <linearGradient id={poolReflId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={theme.archGlowStops[0]} stopOpacity="0.68" />
          <stop offset="45%" stopColor={theme.archGlowStops[1]} stopOpacity="0.3" />
          <stop offset="100%" stopColor={theme.archGlowStops[2]} stopOpacity="0" />
        </linearGradient>

        <radialGradient id={lanternGlowId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={theme.archGlowStops[0]} stopOpacity="0.85" />
          <stop offset="42%" stopColor={theme.archGlowStops[1]} stopOpacity="0.32" />
          <stop offset="100%" stopColor={theme.archGlowStops[2]} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* 1. Sky Backdrop & Soft Atmospheric Vignette */}
      <rect x="0" y="0" width="1920" height="1080" fill={`url(#${skyId})`} />
      <rect x="0" y="0" width="1920" height="1080" fill={`url(#${vignetteId})`} />

      {/* 2. Multi-tiered Night Starfield & Delicate 4-Point Glints */}
      {theme.showStars && theme.starsOpacity > 0 && (
        <g opacity={theme.starsOpacity}>
          {THEME_1_SKY_STARS.map((s, i) =>
            s.glint ? (
              <g key={i} opacity={s.op}>
                <circle cx={s.x} cy={s.y} r={s.r} fill="#ffffff" />
                <path
                  d={`M ${s.x - 7.5} ${s.y} L ${s.x + 7.5} ${s.y} M ${s.x} ${s.y - 7.5} L ${s.x} ${s.y + 7.5}`}
                  stroke="#ffffff"
                  strokeWidth="0.9"
                  strokeLinecap="round"
                  opacity="0.72"
                />
              </g>
            ) : (
              <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#ffffff" opacity={s.op} />
            )
          )}
        </g>
      )}

      {/* 3. Subtle Atmospheric Cloud Strata for Daylight / Dawn / Sunset Themes */}
      {isDayOrTwilight && (
        <g opacity={themeId === 'dhuhr' ? 0.52 : 0.38}>
          <path
            d="M 110 218 Q 290 190 480 212 Q 610 226 730 206 Q 600 242 420 238 Q 240 234 110 218 Z"
            fill={`url(#${cloudId})`}
          />
          <path
            d="M 1140 246 Q 1340 214 1560 238 Q 1710 254 1830 232 Q 1680 268 1480 264 Q 1280 260 1140 246 Z"
            fill={`url(#${cloudId})`}
          />
          <path
            d="M 280 398 Q 520 374 760 392 Q 920 404 1090 388 Q 890 422 640 418 Q 430 414 280 398 Z"
            fill={`url(#${cloudId})`}
            opacity="0.75"
          />
          <path
            d="M 1080 432 Q 1320 408 1580 426 Q 1720 436 1860 420 Q 1690 452 1460 448 Q 1250 444 1080 432 Z"
            fill={`url(#${cloudId})`}
            opacity="0.7"
          />
        </g>
      )}

      {/* 4. Refined Celestial Staging (positioned clear of header pills & cards) */}
      {theme.celestialType === 'crescent' ? (
        <g>
          <circle cx="892" cy="96" r="210" fill={`url(#${haloId})`} />
          <circle cx="892" cy="96" r="84" fill={`url(#${innerHaloId})`} />
          <circle cx="892" cy="96" r="33" fill={theme.celestialSecondary} opacity="0.08" />
          <circle cx="892" cy="96" r="34" fill={theme.celestialPrimary} mask={`url(#${crescId})`} />
          <g opacity="0.92">
            <circle cx="924" cy="78" r="2.3" fill={theme.celestialPrimary} />
            <path
              d="M 915 78 L 933 78 M 924 69 L 924 87"
              stroke={theme.celestialPrimary}
              strokeWidth="1.1"
              strokeLinecap="round"
            />
          </g>
        </g>
      ) : theme.celestialType === 'dawn-sun' ? (
        <g>
          <ellipse cx="960" cy="595" rx="920" ry="380" fill={`url(#${dawnCoreId})`} />
          <ellipse cx="960" cy="585" rx="520" ry="230" fill={`url(#${haloId})`} opacity="0.76" />
          <ellipse cx="960" cy="590" rx="250" ry="125" fill={`url(#${innerHaloId})`} opacity="0.62" />
        </g>
      ) : theme.celestialType === 'sunset-sun' ? (
        <g>
          <ellipse cx="960" cy="540" rx="860" ry="310" fill={`url(#${dawnCoreId})`} />
          <circle cx="1360" cy="468" r="150" fill={`url(#${innerHaloId})`} opacity="0.72" />
          <circle cx="1360" cy="468" r="46" fill={theme.celestialPrimary} opacity="0.88" />
        </g>
      ) : theme.celestialType === 'sun' ? (
        <g>
          <circle cx="892" cy="96" r="245" fill={`url(#${haloId})`} />
          <circle cx="892" cy="96" r="112" fill={`url(#${innerHaloId})`} />
          <circle cx="892" cy="96" r="36" fill={theme.celestialPrimary} opacity="0.94" />
        </g>
      ) : (
        /* Full moon ('midnight') */
        <g>
          <circle cx="892" cy="96" r="220" fill={`url(#${haloId})`} />
          <circle cx="892" cy="96" r="96" fill={`url(#${innerHaloId})`} />
          <circle cx="892" cy="96" r="34" fill={theme.celestialPrimary} />
          <circle cx="883" cy="89" r="8" fill={theme.celestialSecondary} opacity="0.16" />
          <circle cx="901" cy="104" r="10.5" fill={theme.celestialSecondary} opacity="0.13" />
          <circle cx="898" cy="83" r="5" fill={theme.celestialSecondary} opacity="0.12" />
        </g>
      )}

      {/* 5. Horizon Atmospheric Backlight & Layered Distant Sanctuary Hills */}
      <ellipse cx="960" cy="605" rx="1120" ry="245" fill={`url(#${fogId})`} />
      <path
        d="M 0 712 Q 210 648 450 676 Q 710 706 960 664 Q 1210 706 1470 676 Q 1710 648 1920 712 L 1920 792 L 0 792 Z"
        fill={theme.groundTopColor}
        opacity="0.48"
      />
      <path
        d="M 0 742 Q 185 702 390 732 Q 660 760 960 742 Q 1260 760 1530 732 Q 1735 702 1920 742 L 1920 794 L 0 794 Z"
        fill={theme.foliageColor}
        opacity="0.58"
      />

      {/* 6. GRAND IMPERIAL MOSQUE COMPLEX (Deep Atmospheric Body + Sculpted Marble Relief + Rim Light) */}
      <g>
        {/* Soft sanctuary backlit silhouette halo behind the grand dome & sanctuary */}
        <ellipse cx="960" cy="540" rx="460" ry="185" fill={`url(#${fogId})`} opacity="0.85" />

        {/* 6A. Outer Courtyard Arcade Wings (connecting outer minarets seamlessly to main sanctuary) */}
        <g>
          {/* Solid atmospheric shadow underlayer for architectural richness */}
          <rect x="336" y="636" width="286" height="138" fill={theme.groundTopColor} opacity="0.92" />
          <rect x="1298" y="636" width="286" height="138" fill={theme.groundTopColor} opacity="0.92" />
          {/* Marble relief wash */}
          <rect x="336" y="636" width="286" height="138" fill={`url(#${wingGradId})`} />
          <rect x="1298" y="636" width="286" height="138" fill={`url(#${wingGradId})`} />
          {/* Wing Upper Cornice & Rim Light */}
          <rect x="334" y="628" width="288" height="8" fill={theme.groundTopColor} />
          <rect x="1298" y="628" width="288" height="8" fill={theme.groundTopColor} />
          <rect x="334" y="628" width="288" height="3.2" fill={theme.marbleLight} opacity={rimHighlightOpacity} />
          <rect x="1298" y="628" width="288" height="3.2" fill={theme.marbleLight} opacity={rimHighlightOpacity} />

          {/* Wing Pavilion Domes (Chhatris) */}
          {wingPavilionDomes.map((d) => (
            <g key={`wp_${d.cx}`}>
              <rect x={d.cx - 32} y={608} width={64} height={22} fill={theme.groundTopColor} />
              <rect x={d.cx - 32} y={608} width={64} height={22} fill={`url(#${wingGradId})`} />
              <rect x={d.cx - 35} y={606} width={70} height={3} fill={theme.marbleLight} opacity={rimHighlightOpacity} />
              <path
                d={buildBulbousDomePath(d.cx, d.baseHalfWidth, d.bulgeHalfWidth, d.baseY, d.apexY)}
                fill={theme.groundTopColor}
              />
              <path
                d={buildBulbousDomePath(d.cx, d.baseHalfWidth, d.bulgeHalfWidth, d.baseY, d.apexY)}
                fill={`url(#${domeGradId})`}
              />
              <path
                d={buildBulbousDomePath(d.cx, d.baseHalfWidth, d.bulgeHalfWidth, d.baseY, d.apexY)}
                fill={`url(#${domeShadeId})`}
                stroke={theme.marbleLight}
                strokeWidth="1"
                strokeOpacity={rimHighlightOpacity * 0.72}
              />
              {renderFinial(d.cx, d.apexY, 0.48, 'wpf')}
            </g>
          ))}

          {/* Wing Illuminated Pointed Arches */}
          {[...wingArchCentersLeft, ...wingArchCentersRight].map((cx) => (
            <g key={`wa_${cx}`}>
              <path
                d={buildPointedArchPath(cx, 21, 772, 696, 666)}
                fill={theme.groundBottomColor}
                opacity="0.52"
              />
              <path
                d={buildPointedArchPath(cx, 17, 772, 698, 672)}
                fill={`url(#${archId})`}
                opacity="0.9"
              />
            </g>
          ))}
        </g>

        {/* 6B. Outer Flanking Grand Minarets (x=318 and x=1602) */}
        {outerMinarets.map((cx) => (
          <g key={`omin_${cx}`}>
            {/* Atmospheric shadow core */}
            <rect x={cx - 28} y="714" width="56" height="62" fill={theme.groundTopColor} />
            <polygon points={`${cx - 22},712 ${cx + 22},712 ${cx + 18},530 ${cx - 18},530`} fill={theme.groundTopColor} />
            <polygon points={`${cx - 17},508 ${cx + 17},508 ${cx + 14},376 ${cx - 14},376`} fill={theme.groundTopColor} />
            <rect x={cx - 12.5} y="305" width="25" height="51" fill={theme.groundTopColor} />

            {/* Grounded octagonal plinth base */}
            <rect x={cx - 28} y="714" width="56" height="62" fill={`url(#${minaretGradId})`} />
            <rect x={cx - 31} y="710" width="62" height="5.5" fill={theme.marbleLight} opacity={rimHighlightOpacity} />
            {/* Lower tapered shaft */}
            <polygon
              points={`${cx - 22},712 ${cx + 22},712 ${cx + 18},530 ${cx - 18},530`}
              fill={`url(#${minaretGradId})`}
            />
            <rect x={cx - 20.5} y="624" width="41" height="3.2" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.72} />
            {/* Lower projecting balcony (Sherefe) */}
            <polygon
              points={`${cx - 18},532 ${cx + 18},532 ${cx + 29},520 ${cx - 29},520`}
              fill={theme.groundBottomColor}
              opacity="0.72"
            />
            <rect x={cx - 30} y="508" width="60" height="13" rx="1.5" fill={theme.groundTopColor} />
            <rect x={cx - 30} y="508" width="60" height="13" rx="1.5" fill={`url(#${minaretGradId})`} />
            <rect x={cx - 31} y="506" width="62" height="3" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.12} />
            {/* Middle tapered shaft */}
            <polygon
              points={`${cx - 17},508 ${cx + 17},508 ${cx + 14},376 ${cx - 14},376`}
              fill={`url(#${minaretGradId})`}
            />
            <rect x={cx - 15.5} y="444" width="31" height="3" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.7} />
            {/* Upper projecting balcony (Sherefe) */}
            <polygon
              points={`${cx - 14},378 ${cx + 14},378 ${cx + 23},367 ${cx - 23},367`}
              fill={theme.groundBottomColor}
              opacity="0.72"
            />
            <rect x={cx - 24} y="356" width="48" height="12" rx="1.5" fill={theme.groundTopColor} />
            <rect x={cx - 24} y="356" width="48" height="12" rx="1.5" fill={`url(#${minaretGradId})`} />
            <rect x={cx - 25} y="354" width="50" height="2.8" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.12} />
            {/* Arched lantern pavilion (Chhatri) */}
            <rect x={cx - 12.5} y="305" width="25" height="51" fill={`url(#${minaretGradId})`} />
            <path d={buildPointedArchPath(cx, 6.5, 353, 326, 314)} fill={`url(#${archId})`} />
            <rect x={cx - 16} y="302" width="32" height="4" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.08} />
            {/* Pointed cupola spire */}
            <path d={buildBulbousDomePath(cx, 15, 17, 304, 248)} fill={theme.groundTopColor} />
            <path d={buildBulbousDomePath(cx, 15, 17, 304, 248)} fill={`url(#${domeGradId})`} />
            <path
              d={buildBulbousDomePath(cx, 15, 17, 304, 248)}
              fill={`url(#${domeShadeId})`}
              stroke={theme.marbleLight}
              strokeWidth="1"
              strokeOpacity={rimHighlightOpacity * 0.78}
            />
            {renderFinial(cx, 248, 0.66, 'omf')}
          </g>
        ))}

        {/* 6C. Central Dome Drum & Majestic Bulbous Central Dome */}
        <g>
          {/* Tall octagonal clerestory drum */}
          <rect x="842" y="474" width="236" height="64" fill={theme.groundTopColor} />
          <rect x="842" y="474" width="236" height="64" fill={`url(#${facadeGradId})`} />
          <rect x="836" y="471" width="248" height="6" fill={theme.groundTopColor} />
          <rect x="836" y="471" width="248" height="3.2" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.1} />
          <rect x="838" y="518" width="244" height="3.5" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.75} />
          {/* 7 Illuminated Clerestory Arched Windows around the dome drum */}
          {drumClerestoryCenters.map((wx) => (
            <path
              key={`cl_${wx}`}
              d={buildPointedArchPath(wx, 6.2, 516, 496, 486)}
              fill={`url(#${archId})`}
              opacity="0.94"
            />
          ))}

          {/* Majestic Bulbous Lotus Central Dome */}
          <path
            d={buildBulbousDomePath(
              centralDome.cx,
              centralDome.baseHalfWidth,
              centralDome.bulgeHalfWidth,
              centralDome.baseY,
              centralDome.apexY
            )}
            fill={theme.groundTopColor}
          />
          <path
            d={buildBulbousDomePath(
              centralDome.cx,
              centralDome.baseHalfWidth,
              centralDome.bulgeHalfWidth,
              centralDome.baseY,
              centralDome.apexY
            )}
            fill={`url(#${domeGradId})`}
          />
          <path
            d={buildBulbousDomePath(
              centralDome.cx,
              centralDome.baseHalfWidth,
              centralDome.bulgeHalfWidth,
              centralDome.baseY,
              centralDome.apexY
            )}
            fill={`url(#${domeShadeId})`}
            stroke={theme.marbleLight}
            strokeWidth="1.5"
            strokeOpacity={rimHighlightOpacity * 0.85}
          />
          {/* Subtle architectural meridian dome ribs for 3D sculpted volume */}
          <g fill="none" stroke={theme.marbleLight} strokeWidth="1.2" opacity={rimHighlightOpacity * 0.56}>
            <path d="M 960 294 C 912 346, 892 414, 902 476" />
            <path d="M 960 294 C 936 346, 928 414, 932 476" />
            <path d="M 960 294 L 960 476" opacity="0.7" />
            <path d="M 960 294 C 984 346, 992 414, 988 476" opacity="0.5" />
            <path d="M 960 294 C 1008 346, 1028 414, 1018 476" opacity="0.4" />
          </g>
          {/* Soft luminous shoulder rim highlight on sunlit flank of dome */}
          <path
            d="M 952 302 C 896 342, 854 402, 858 468 C 846 410, 882 342, 952 302 Z"
            fill={theme.celestialPrimary}
            opacity={isBrightDay ? 0.34 : 0.24}
          />
          {/* Tall Gilded Central Spire Finial (Alam) */}
          {renderFinial(960, centralDome.apexY, 1.05, 'cdf')}
        </g>

        {/* 6D. Flanking Secondary Domes (x=748 and x=1172) */}
        {flankingDomes.map((d) => (
          <g key={`fd_${d.cx}`}>
            <rect x={d.cx - 58} y="516" width="116" height="44" fill={theme.groundTopColor} />
            <rect x={d.cx - 58} y="516" width="116" height="44" fill={`url(#${facadeGradId})`} />
            <rect x={d.cx - 62} y="514" width="124" height="3.5" fill={theme.marbleLight} opacity={rimHighlightOpacity} />
            {[-26, 0, 26].map((dx) => (
              <path
                key={dx}
                d={buildPointedArchPath(d.cx + dx, 5.2, 548, 533, 525)}
                fill={`url(#${archId})`}
                opacity="0.88"
              />
            ))}
            <path
              d={buildBulbousDomePath(d.cx, d.baseHalfWidth, d.bulgeHalfWidth, d.baseY, d.apexY)}
              fill={theme.groundTopColor}
            />
            <path
              d={buildBulbousDomePath(d.cx, d.baseHalfWidth, d.bulgeHalfWidth, d.baseY, d.apexY)}
              fill={`url(#${domeGradId})`}
            />
            <path
              d={buildBulbousDomePath(d.cx, d.baseHalfWidth, d.bulgeHalfWidth, d.baseY, d.apexY)}
              fill={`url(#${domeShadeId})`}
              stroke={theme.marbleLight}
              strokeWidth="1.2"
              strokeOpacity={rimHighlightOpacity * 0.8}
            />
            <path
              d={`M ${d.cx - 4} ${d.apexY + 6} C ${d.cx - 32} ${d.apexY + 28}, ${d.cx - 52} ${d.baseY - 36}, ${d.cx - 48} ${d.baseY - 4} C ${d.cx - 56} ${d.baseY - 36}, ${d.cx - 38} ${d.apexY + 26}, ${d.cx - 4} ${d.apexY + 6} Z`}
              fill={theme.celestialPrimary}
              opacity="0.22"
            />
            {renderFinial(d.cx, d.apexY, 0.66, 'fdf')}
          </g>
        ))}

        {/* 6E. Main Sanctuary Facade & Two-Tier Side Bays */}
        <g>
          <rect x="616" y="558" width="688" height="216" fill={theme.groundTopColor} />
          <rect x="616" y="558" width="688" height="216" fill={`url(#${facadeGradId})`} />
          {/* Carved Roofline Cornice & Rim Light */}
          <rect x="612" y="552" width="696" height="8" fill={theme.groundTopColor} />
          <rect x="612" y="552" width="696" height="3.4" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.08} />
          <rect x="616" y="560" width="688" height="4" fill={theme.groundBottomColor} opacity="0.45" />
          {/* Horizontal stringcourse separating upper & lower gallery tiers */}
          <rect x="626" y="644" width="668" height="3.5" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.72} />

          {/* Two-Tier Arched Bays Flanking Central Portal */}
          {[...sanctuaryBayCentersLeft, ...sanctuaryBayCentersRight].map((cx) => (
            <g key={`bay_${cx}`}>
              <rect
                x={cx - 36}
                y="574"
                width="72"
                height="200"
                fill={theme.groundBottomColor}
                opacity="0.24"
              />
              {/* Upper gallery arched niche */}
              <path
                d={buildPointedArchPath(cx, 20, 638, 608, 586)}
                fill={theme.groundBottomColor}
                opacity="0.52"
              />
              <path
                d={buildPointedArchPath(cx, 16, 638, 610, 591)}
                fill={`url(#${archId})`}
                opacity="0.88"
              />
              {/* Lower grand pointed sanctuary arch */}
              <path
                d={buildPointedArchPath(cx, 31, 772, 694, 656)}
                fill={theme.groundBottomColor}
                opacity="0.56"
              />
              <path
                d={buildPointedArchPath(cx, 25, 772, 698, 665)}
                fill={`url(#${archId})`}
              />
            </g>
          ))}
        </g>

        {/* 6F. Inner Sanctuary Minarets (x=626 and x=1294, rising seamlessly from ground to sky) */}
        {innerMinarets.map((cx) => (
          <g key={`imin_${cx}`}>
            <rect x={cx - 18} y="556" width="36" height="218" fill={theme.groundTopColor} />
            <polygon points={`${cx - 16},558 ${cx + 16},558 ${cx + 12.5},414 ${cx - 12.5},414`} fill={theme.groundTopColor} />
            <rect x={cx - 10.5} y="352" width="21" height="44" fill={theme.groundTopColor} />

            <rect x={cx - 18} y="556" width="36" height="218" fill={`url(#${minaretGradId})`} />
            <polygon
              points={`${cx - 16},558 ${cx + 16},558 ${cx + 12.5},414 ${cx - 12.5},414`}
              fill={`url(#${minaretGradId})`}
            />
            <rect x={cx - 14.5} y="486" width="29" height="3" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.7} />
            {/* Projecting balcony (Sherefe) */}
            <polygon
              points={`${cx - 12.5},416 ${cx + 12.5},416 ${cx + 21},406 ${cx - 21},406`}
              fill={theme.groundBottomColor}
              opacity="0.72"
            />
            <rect x={cx - 22} y="396" width="44" height="11" rx="1.5" fill={theme.groundTopColor} />
            <rect x={cx - 22} y="396" width="44" height="11" rx="1.5" fill={`url(#${minaretGradId})`} />
            <rect x={cx - 23} y="394" width="46" height="2.8" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.1} />
            {/* Lantern turret */}
            <rect x={cx - 10.5} y="352" width="21" height="44" fill={`url(#${minaretGradId})`} />
            <path d={buildPointedArchPath(cx, 5.5, 393, 370, 360)} fill={`url(#${archId})`} />
            <rect x={cx - 13.5} y="349" width="27" height="3.5" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.08} />
            {/* Pointed cupola */}
            <path d={buildBulbousDomePath(cx, 13, 14.5, 352, 306)} fill={theme.groundTopColor} />
            <path d={buildBulbousDomePath(cx, 13, 14.5, 352, 306)} fill={`url(#${domeGradId})`} />
            <path
              d={buildBulbousDomePath(cx, 13, 14.5, 352, 306)}
              fill={`url(#${domeShadeId})`}
              stroke={theme.marbleLight}
              strokeWidth="1"
              strokeOpacity={rimHighlightOpacity * 0.78}
            />
            {renderFinial(cx, 306, 0.56, 'imf')}
          </g>
        ))}

        {/* 6G. Monumental Central Pishtaq (Grand Iwan Entrance Portal, x=858..1062) */}
        <g>
          <rect x="858" y="524" width="204" height="250" fill={theme.groundTopColor} />
          <rect x="858" y="524" width="204" height="250" fill={`url(#${facadeGradId})`} />
          <rect x="854" y="530" width="4" height="244" fill={theme.groundBottomColor} opacity="0.4" />
          <rect x="1062" y="530" width="4" height="244" fill={theme.groundBottomColor} opacity="0.4" />
          <rect x="854" y="520" width="212" height="7" fill={theme.groundTopColor} />
          <rect x="854" y="520" width="212" height="3.5" fill={theme.marbleLight} opacity={rimHighlightOpacity + 0.14} />
          {/* Twin slender corner turret pinnacles (Guldastas) */}
          {[858, 1062].map((gx) => (
            <g key={`guld_${gx}`}>
              <rect x={gx - 5.5} y="496" width="11" height="28" fill={theme.groundTopColor} />
              <rect x={gx - 5.5} y="496" width="11" height="28" fill={`url(#${minaretGradId})`} />
              <path d={buildBulbousDomePath(gx, 6.5, 7.5, 498, 480)} fill={`url(#${domeGradId})`} />
              <line
                x1={gx}
                y1="480"
                x2={gx}
                y2="468"
                stroke={theme.celestialPrimary}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
              <circle cx={gx} cy="474" r="2" fill={theme.celestialSecondary} />
            </g>
          ))}
          {/* Recessed ornamental portal frame */}
          <rect
            x="872"
            y="538"
            width="176"
            height="236"
            fill="none"
            stroke={theme.marbleLight}
            strokeWidth="1.8"
            opacity={rimHighlightOpacity * 0.85}
          />
          <rect
            x="879"
            y="545"
            width="162"
            height="229"
            fill="none"
            stroke={theme.groundBottomColor}
            strokeWidth="1.4"
            opacity="0.45"
          />
          {/* Ornamental spandrel rosette medallions */}
          <circle cx="894" cy="566" r="7.5" fill={theme.celestialSecondary} opacity="0.34" />
          <circle cx="894" cy="566" r="3.6" fill={theme.celestialPrimary} opacity="0.62" />
          <circle cx="1026" cy="566" r="7.5" fill={theme.celestialSecondary} opacity="0.34" />
          <circle cx="1026" cy="566" r="3.6" fill={theme.celestialPrimary} opacity="0.62" />

          {/* Outer recessed pointed Mughal ogee iwan arch */}
          <path
            d={buildPointedArchPath(960, 68, 774, 650, 568)}
            fill={theme.groundBottomColor}
            opacity="0.62"
          />
          {/* Inner warmly illuminated sanctuary arch */}
          <path d={buildPointedArchPath(960, 54, 774, 662, 594)} fill={`url(#${archId})`} />
          <path
            d={buildPointedArchPath(960, 56, 774, 662, 592)}
            fill="none"
            stroke={theme.archGlowStops[0]}
            strokeWidth="1.6"
            opacity="0.58"
          />
          {/* Subtle hanging sanctuary mihrab lamp silhouette inside the central arch */}
          <g opacity="0.76">
            <line x1="960" y1="596" x2="960" y2="634" stroke={theme.groundBottomColor} strokeWidth="1.6" />
            <path
              d="M 954 634 L 966 634 L 969 646 Q 960 656 951 646 Z"
              fill={theme.groundBottomColor}
            />
            <circle cx="960" cy="643" r="3.4" fill={theme.archGlowStops[0]} opacity="0.92" />
          </g>
        </g>

        {/* Soft atmospheric mist ribbon tying mosque base gently into twilight horizon */}
        <rect x="180" y="716" width="1560" height="72" fill={`url(#${mistMaskId})`} />

        {/* 6H. Stepped Marble Plinth & Grounded Sanctuary Terrace (ZERO floating gap!) */}
        <g>
          <rect x="248" y="768" width="1424" height="14" fill={`url(#${plinthGradId})`} />
          <rect x="246" y="768" width="1428" height="3" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.9} />
          <rect x="206" y="782" width="1508" height="15" fill={`url(#${plinthGradId})`} opacity="0.96" />
          <rect x="206" y="782" width="1508" height="2.2" fill={theme.marbleLight} opacity={rimHighlightOpacity * 0.6} />
          <rect x="164" y="797" width="1592" height="19" fill={theme.groundTopColor} />
          <rect x="164" y="797" width="1592" height="2" fill={theme.marbleMid} opacity="0.32" />
          {/* Warm arch-light spill pooling softly onto the marble terrace */}
          <ellipse cx="960" cy="776" rx="310" ry="28" fill={`url(#${archSpillId})`} />
          <ellipse cx="474" cy="776" rx="135" ry="16" fill={`url(#${archSpillId})`} opacity="0.58" />
          <ellipse cx="1446" cy="776" rx="135" ry="16" fill={`url(#${archSpillId})`} opacity="0.58" />
        </g>
      </g>

      {/* 7. COURTYARD FORECOURT & ILLUMINATED REFLECTING POOL */}
      <g>
        <rect x="0" y="814" width="1920" height="266" fill={`url(#${groundId})`} />
        <line x1="0" y1="815" x2="1920" y2="815" stroke={theme.marbleMid} strokeWidth="1.4" opacity="0.24" />

        {/* Subtle perspective marble courtyard paving lines */}
        <g stroke={theme.marbleLight} strokeWidth="1" opacity="0.07">
          <line x1="650" y1="816" x2="310" y2="1080" />
          <line x1="480" y1="816" x2="40" y2="1080" />
          <line x1="1270" y1="816" x2="1610" y2="1080" />
          <line x1="1440" y1="816" x2="1880" y2="1080" />
          <line x1="0" y1="870" x2="1920" y2="870" />
          <line x1="0" y1="944" x2="1920" y2="944" />
        </g>

        {/* Central Tapered Reflecting Pool */}
        <polygon points="782,816 1138,816 1344,1080 576,1080" fill={`url(#${poolGradId})`} />
        <polygon points="772,816 784,816 578,1080 558,1080" fill={theme.marbleMid} opacity="0.28" />
        <polygon points="1136,816 1148,816 1362,1080 1342,1080" fill={theme.marbleMid} opacity="0.28" />
        <rect x="772" y="815" width="376" height="3.5" fill={theme.marbleLight} opacity="0.32" />

        {/* Soft Mirrored Reflections of the Glowing Arches & Central Dome in the Pool */}
        <g opacity={poolShimmerOpacity}>
          <polygon points="906,820 1014,820 1054,1065 866,1065" fill={`url(#${poolReflId})`} />
          <polygon points="804,820 854,820 822,1010 756,1010" fill={`url(#${poolReflId})`} opacity="0.62" />
          <polygon points="1066,820 1116,820 1164,1010 1098,1010" fill={`url(#${poolReflId})`} opacity="0.62" />
          {[
            { y: 836, rx: 118, ry: 2.2, op: 0.55 },
            { y: 862, rx: 142, ry: 2.5, op: 0.44 },
            { y: 894, rx: 164, ry: 2.8, op: 0.36 },
            { y: 932, rx: 185, ry: 3.1, op: 0.28 },
            { y: 978, rx: 208, ry: 3.4, op: 0.22 },
            { y: 1028, rx: 225, ry: 3.8, op: 0.16 },
          ].map((r) => (
            <ellipse
              key={r.y}
              cx="960"
              cy={r.y}
              rx={r.rx}
              ry={r.ry}
              fill={theme.archGlowStops[0]}
              opacity={r.op}
            />
          ))}
        </g>
      </g>

      {/* 8. FRAMING MUGHAL CYPRESS GARDENS (uses each theme's existing foliageColor & trunkColor) */}
      <g>
        <path
          d="M 0 858 Q 55 812 122 836 Q 178 806 238 836 Q 272 824 304 854 L 304 920 L 0 920 Z"
          fill={theme.foliageColor}
          opacity="0.92"
        />
        <path
          d="M 1920 858 Q 1865 812 1798 836 Q 1742 806 1682 836 Q 1648 824 1616 854 L 1616 920 L 1920 920 Z"
          fill={theme.foliageColor}
          opacity="0.92"
        />
        {THEME_1_CYPRESS_TREES.map((t) => (
          <g key={`cyp_${t.cx}`} opacity={t.shade === 'back' ? 0.78 : 0.96}>
            <rect
              x={t.cx - 3.2}
              y={t.baseY - Math.round(t.height * 0.16)}
              width="6.4"
              height={Math.round(t.height * 0.18)}
              fill={theme.trunkColor}
            />
            <path
              d={buildCypressPath(t.cx, t.baseY, t.height, t.halfWidth)}
              fill={t.shade === 'back' ? theme.trunkColor : theme.foliageColor}
            />
          </g>
        ))}
      </g>

      {/* 9. RAMADAN HANGING BRASS LANTERNS (strictly on 'ramadan' theme only) */}
      {isRamadan && (
        <g>
          {RAMADAN_HANGING_LANTERNS.map((l) => {
            const s = l.scale;
            const bodyTop = l.topY + l.drop;
            const cy = bodyTop + 34 * s;
            return (
              <g key={`lan_${l.cx}`}>
                <circle cx={l.cx} cy={cy} r={74 * s} fill={`url(#${lanternGlowId})`} opacity="0.52" />
                <line
                  x1={l.cx}
                  y1={l.topY}
                  x2={l.cx}
                  y2={bodyTop}
                  stroke={theme.celestialSecondary}
                  strokeWidth={1.6 * s}
                  opacity="0.72"
                />
                <path
                  d={`M ${l.cx - 12 * s} ${bodyTop + 16 * s} Q ${l.cx} ${bodyTop - 2 * s} ${l.cx + 12 * s} ${bodyTop + 16 * s} Z`}
                  fill={theme.celestialSecondary}
                  opacity="0.88"
                />
                <polygon
                  points={`${l.cx - 14 * s},${bodyTop + 16 * s} ${l.cx + 14 * s},${bodyTop + 16 * s} ${l.cx + 10 * s},${bodyTop + 48 * s} ${l.cx - 10 * s},${bodyTop + 48 * s}`}
                  fill={`url(#${archId})`}
                  stroke={theme.celestialSecondary}
                  strokeWidth={1.6 * s}
                />
                <ellipse
                  cx={l.cx}
                  cy={bodyTop + 33 * s}
                  rx={4.5 * s}
                  ry={8 * s}
                  fill={theme.archGlowStops[0]}
                  opacity="0.95"
                />
                <path
                  d={`M ${l.cx - 10 * s} ${bodyTop + 48 * s} L ${l.cx + 10 * s} ${bodyTop + 48 * s} L ${l.cx} ${bodyTop + 60 * s} Z`}
                  fill={theme.celestialSecondary}
                  opacity="0.85"
                />
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
});

export const AppleTvBackground = React.memo(function AppleTvBackground({
  theme,
  compact = false,
  className = '',
}: {
  theme: AppleTvTheme;
  compact?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const gradId = `appleMosqueWatermark_${uid}`;
  const isPureBlack = theme.glow1 === '#000000' && theme.glow2 === '#000000';
  return (
    <div
      style={{ background: theme.bg, position: 'absolute', inset: 0, overflow: 'hidden', pointerEvents: 'none' }}
      className={className}
      aria-hidden="true"
    >
      {!isPureBlack && (
        <>
          <div
            style={{
              position: 'absolute',
              borderRadius: '9999px',
              background: `radial-gradient(ellipse at center, ${theme.glow1} 0%, transparent 72%)`,
              width: compact ? '72%' : 620,
              height: compact ? '72%' : 420,
              top: compact ? '-30%' : -155,
              left: '14%',
              opacity: theme.isLight ? 0.28 : 0.45,
            }}
          />
          <div
            style={{
              position: 'absolute',
              borderRadius: '9999px',
              background: `radial-gradient(ellipse at center, ${theme.glow2} 0%, transparent 72%)`,
              width: compact ? '68%' : 580,
              height: compact ? '68%' : 390,
              bottom: compact ? '-26%' : -55,
              right: '8%',
              opacity: theme.isLight ? 0.22 : 0.35,
            }}
          />
        </>
      )}
      <svg
        style={{ position: 'absolute', left: 0, right: 0, bottom: compact ? 0 : 28, width: '100%', height: compact ? '62%' : 270, opacity: 0.25 }}
        viewBox="0 0 1920 540"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id={gradId} x1="960" y1="0" x2="960" y2="540" gradientUnits="userSpaceOnUse">
            {theme.isLight ? (
              <>
                <stop offset="0%" stopColor="#0F172A" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#0F172A" stopOpacity="0.42" />
              </>
            ) : (
              <>
                <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.65" />
              </>
            )}
          </linearGradient>
        </defs>
        <rect x="255" y="130" width="26" height="410" fill={`url(#${gradId})`} />
        <path d="M248 130 Q268 75 288 130 Z" fill={`url(#${gradId})`} />
        <circle cx="268" cy="70" r="5" fill={`url(#${gradId})`} />
        <rect x="1639" y="130" width="26" height="410" fill={`url(#${gradId})`} />
        <path d="M1632 130 Q1652 75 1672 130 Z" fill={`url(#${gradId})`} />
        <circle cx="1652" cy="70" r="5" fill={`url(#${gradId})`} />
        <path d="M540 330 C540 230, 720 230, 720 330 L720 540 L540 540 Z" fill={`url(#${gradId})`} />
        <path d="M1200 330 C1200 230, 1380 230, 1380 330 L1380 540 L1200 540 Z" fill={`url(#${gradId})`} />
        <path d="M770 300 C770 130, 1150 130, 1150 300 L1150 540 L770 540 Z" fill={`url(#${gradId})`} />
        <line x1="960" y1="120" x2="960" y2="175" stroke={`url(#${gradId})`} strokeWidth="5" />
        <circle cx="960" cy="116" r="8" fill={`url(#${gradId})`} />
      </svg>
    </div>
  );
});

const COUNTDOWN_TICKS = Array.from({ length: 60 }, (_, index) => {
  const angle = (index * 6 - 90) * (Math.PI / 180);
  const isCardinal = index % 15 === 0;
  const isMajor = index % 5 === 0;
  const rInner = isCardinal ? 191 : isMajor ? 194 : 199;
  const rOuter = 205;
  return {
    index,
    isCardinal,
    isMajor,
    x1: Number((227 + rInner * Math.cos(angle)).toFixed(2)),
    y1: Number((227 + rInner * Math.sin(angle)).toFixed(2)),
    x2: Number((227 + rOuter * Math.cos(angle)).toFixed(2)),
    y2: Number((227 + rOuter * Math.sin(angle)).toFixed(2)),
    dotX: Number((227 + 185 * Math.cos(angle)).toFixed(2)),
    dotY: Number((227 + 185 * Math.sin(angle)).toFixed(2)),
  };
});

export function CountdownRing({
  secondsRemaining,
  spanSeconds,
  active = true,
  accentHex = '#F5C518',
}: {
  secondsRemaining: number;
  spanSeconds: number;
  active?: boolean;
  accentHex?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const calmGradId = `cd_calm_${uid}`;
  const urgentGradId = `cd_urgent_${uid}`;
  const glowFilterId = `cd_glow_${uid}`;
  const innerAuraId = `cd_aura_${uid}`;
  const safeSpan = Math.max(1, spanSeconds);
  const pct = Math.min(1, Math.max(0, 1 - Math.max(0, secondsRemaining) / safeSpan));
  const r = 217;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ - pct * circ;
  const tipAngle = pct * 2 * Math.PI - Math.PI / 2;
  const tipX = 227 + r * Math.cos(tipAngle);
  const tipY = 227 + r * Math.sin(tipAngle);
  const isFinalMin = active && secondsRemaining <= 60;

  const arcOuterRef = useRef<SVGCircleElement | null>(null);
  const arcMidRef = useRef<SVGCircleElement | null>(null);
  const arcCoreRef = useRef<SVGCircleElement | null>(null);
  const arcSpecRef = useRef<SVGCircleElement | null>(null);
  const tipGroupRef = useRef<SVGGElement | null>(null);
  const tipBloomRef = useRef<SVGCircleElement | null>(null);

  const nowInit = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const trackerRef = useRef(
    createSmoothCountdownTracker({
      secondsRemaining,
      spanSeconds: safeSpan,
      active,
      nowMs: nowInit,
    })
  );
  const metaRef = useRef({ isFinalMin, active });
  metaRef.current.isFinalMin = isFinalMin;
  metaRef.current.active = active;

  syncSmoothCountdownTracker(trackerRef.current, {
    secondsRemaining,
    spanSeconds: safeSpan,
    active,
    nowMs: typeof performance !== 'undefined' ? performance.now() : Date.now(),
  });

  useEffect(() => {
    const applyProgress = (p: number, pulse: number) => {
      const offsetStr = String(circ - p * circ);
      const visible = p > 0.005 ? 'visible' : 'hidden';
      const arcs = [arcOuterRef.current, arcMidRef.current, arcCoreRef.current, arcSpecRef.current];
      for (const el of arcs) {
        if (!el) continue;
        el.setAttribute('stroke-dashoffset', offsetStr);
        el.style.visibility = visible;
      }
      if (tipGroupRef.current) {
        const angle = p * 2 * Math.PI - Math.PI / 2;
        const x = 227 + r * Math.cos(angle);
        const y = 227 + r * Math.sin(angle);
        tipGroupRef.current.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`);
      }
      if (tipBloomRef.current) {
        const baseR = metaRef.current.isFinalMin ? 22 : 19;
        tipBloomRef.current.setAttribute('r', (baseR + pulse * 2.4).toFixed(2));
      }
    };

    const startNow = typeof performance !== 'undefined' ? performance.now() : Date.now();
    applyProgress(
      sampleSmoothCountdownProgress(trackerRef.current, startNow),
      active ? computeBreathingPulse(startNow, isFinalMin ? 1600 : 2600) : 0.5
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
        const pulse = computeBreathingPulse(frameNow, metaRef.current.isFinalMin ? 1600 : 2600);
        applyProgress(p, pulse);
      }
    };

    rafId = requestAnimationFrame(loop);
    return () => {
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [active, circ]);

  return (
    <svg viewBox="0 0 454 454" style={{ width: '100%', height: '100%', position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none', zIndex: 20 }} aria-hidden="true">
      <defs>
        <linearGradient id={calmGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={accentHex} />
          <stop offset="50%" stopColor="#FEF9C3" />
          <stop offset="100%" stopColor={accentHex} />
        </linearGradient>
        <linearGradient id={urgentGradId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F43F5E" />
          <stop offset="55%" stopColor="#FB923C" />
          <stop offset="100%" stopColor="#FACC15" />
        </linearGradient>
        <radialGradient id={glowFilterId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={isFinalMin ? '#FB7185' : accentHex} stopOpacity="0.72" />
          <stop offset="38%" stopColor={isFinalMin ? '#FB7185' : accentHex} stopOpacity="0.32" />
          <stop offset="72%" stopColor={isFinalMin ? '#FB7185' : accentHex} stopOpacity="0.10" />
          <stop offset="100%" stopColor={isFinalMin ? '#FB7185' : accentHex} stopOpacity="0" />
        </radialGradient>
        <radialGradient id={innerAuraId} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.95" />
          <stop offset="48%" stopColor={isFinalMin ? '#FACC15' : accentHex} stopOpacity="0.78" />
          <stop offset="100%" stopColor={isFinalMin ? '#FB7185' : accentHex} stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx={227} cy={227} r={225} fill="none" stroke="rgba(255, 255, 255, 0.12)" strokeWidth={1} />
      <circle cx={227} cy={227} r={r} fill="none" stroke="rgba(6, 14, 24, 0.78)" strokeWidth={12} />
      <circle cx={227} cy={227} r={209} fill="none" stroke="rgba(255, 255, 255, 0.18)" strokeWidth={1.1} />
      {COUNTDOWN_TICKS.map((tick) => {
        const isReached = pct > 0.005 && tick.index / 60 <= pct;
        return (
          <React.Fragment key={tick.index}>
            <line
              x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2}
              stroke={tick.isMajor ? (isFinalMin ? 'rgba(251, 113, 133, 0.95)' : accentHex) : isReached ? 'rgba(255, 255, 255, 0.62)' : 'rgba(255, 255, 255, 0.22)'}
              strokeOpacity={tick.isMajor ? (isReached ? 1 : 0.72) : 1}
              strokeWidth={tick.isCardinal ? 2.8 : tick.isMajor ? 2.1 : 1.1}
              strokeLinecap="round"
            />
            {tick.isCardinal && <circle cx={tick.dotX} cy={tick.dotY} r={2.2} fill={isFinalMin ? '#FB7185' : accentHex} opacity={0.75} />}
          </React.Fragment>
        );
      })}
      <circle cx={227} cy={227} r={185} fill="none" stroke={isFinalMin ? 'rgba(251, 113, 133, 0.32)' : 'rgba(255, 255, 255, 0.14)'} strokeWidth={1} strokeDasharray="2 8" />
      <circle
        ref={arcOuterRef}
        cx={227} cy={227} r={r} fill="none"
        stroke={isFinalMin ? `url(#${urgentGradId})` : accentHex}
        strokeWidth={isFinalMin ? 22 : 19}
        strokeDasharray={circ} strokeDashoffset={dashOffset}
        strokeLinecap="round" transform="rotate(-90 227 227)"
        opacity={isFinalMin ? 0.22 : 0.15}
        style={{ visibility: pct > 0.005 ? 'visible' : 'hidden' }}
      />
      <circle
        ref={arcMidRef}
        cx={227} cy={227} r={r} fill="none"
        stroke={isFinalMin ? `url(#${urgentGradId})` : accentHex}
        strokeWidth={isFinalMin ? 16.5 : 14.5}
        strokeDasharray={circ} strokeDashoffset={dashOffset}
        strokeLinecap="round" transform="rotate(-90 227 227)"
        opacity={isFinalMin ? 0.34 : 0.24}
        style={{ visibility: pct > 0.005 ? 'visible' : 'hidden' }}
      />
      <circle
        ref={arcCoreRef}
        cx={227} cy={227} r={r} fill="none"
        stroke={isFinalMin ? `url(#${urgentGradId})` : `url(#${calmGradId})`}
        strokeWidth={11.5}
        strokeDasharray={circ} strokeDashoffset={dashOffset}
        strokeLinecap="round" transform="rotate(-90 227 227)"
        style={{ visibility: pct > 0.005 ? 'visible' : 'hidden' }}
      />
      <circle
        ref={arcSpecRef}
        cx={227} cy={227} r={r} fill="none"
        stroke={isFinalMin ? 'rgba(255, 236, 238, 0.56)' : 'rgba(255, 254, 245, 0.52)'}
        strokeWidth={2.2}
        strokeDasharray={circ} strokeDashoffset={dashOffset}
        strokeLinecap="round" transform="rotate(-90 227 227)"
        style={{ visibility: pct > 0.005 ? 'visible' : 'hidden' }}
      />
      <g ref={tipGroupRef} transform={`translate(${tipX.toFixed(2)} ${tipY.toFixed(2)})`}>
        <circle ref={tipBloomRef} cx={0} cy={0} r={isFinalMin ? 22 : 19} fill={`url(#${glowFilterId})`} />
        <circle cx={0} cy={0} r={10.5} fill={`url(#${innerAuraId})`} />
        <circle cx={0} cy={0} r={4.4} fill="#FFFFFF" />
      </g>
    </svg>
  );
}

export interface CountdownClockPageProps {
  themeId?: ExportedThemeId;
  masjidName?: string;
  gregorianDate?: string;
  hijriDate?: string;
  sunrise?: string;
  sunset?: string;
  temperatureCelsius?: number;
  weatherCondition?: 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow';
  showFireflies?: boolean;
  prayerNameHi?: string;
  prayerNameEn?: string;
  eventType?: 'ATHAN' | 'JAMAAT';
  targetTime?: string;
  targetPeriod?: 'AM' | 'PM';
  companionTime?: string;
  companionPeriod?: 'AM' | 'PM';
  secondsRemaining?: number;
  spanSeconds?: number;
  localTimeText?: string;
}

export function CountdownClockPage({
  themeId = 'midnight',
  masjidName = 'Jama Masjid',
  gregorianDate = 'Friday, November 25',
  hijriDate = '15 Jumada al-Thani 1448 AH',
  sunrise = '06:08',
  sunset = '05:01',
  temperatureCelsius = 22,
  prayerNameHi = 'मग़रिब',
  prayerNameEn = 'MAGHRIB',
  eventType = 'JAMAAT',
  targetTime = '05:05',
  targetPeriod = 'PM',
  companionTime = '05:03',
  companionPeriod = 'PM',
  secondsRemaining = 90,
  spanSeconds = 180,
  localTimeText = '05:03 PM',
}: CountdownClockPageProps) {
  const theme = EXPORTED_THEMES[themeId];
  const accentHex = theme.cardPalette.accentColor;
  const clamped = Math.max(0, Math.floor(secondsRemaining));
  const isHours = clamped >= 3600;
  const primaryVal = isHours ? Math.floor(clamped / 3600) : Math.floor(clamped / 60);
  const secondaryVal = isHours ? Math.floor((clamped % 3600) / 60) : clamped % 60;
  const primaryDigits = String(primaryVal).padStart(2, '0');
  const secondaryDigits = String(secondaryVal).padStart(2, '0');
  const primaryUnit = isHours ? 'HR' : 'MIN';
  const secondaryUnit = isHours ? 'MIN' : 'SEC';
  const isFinalMin = clamped <= 60;
  const urgentAccent = isFinalMin ? '#FB7185' : accentHex;
  const isAthan = eventType === 'ATHAN';

  return (
    <div style={{ position: 'relative', width: 960, height: 540, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '14px 18px 10px', color: '#FFFFFF', fontFamily: 'system-ui, -apple-system, sans-serif', background: `linear-gradient(180deg, ${theme.skyStops.join(', ')})` }}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${theme.skyStops.join(', ')})` }} aria-hidden="true" />
      <div style={{ position: 'absolute', inset: 0, background: theme.overlayGradient, pointerEvents: 'none' }} aria-hidden="true" />

      {/* Header */}
      <div style={{ position: 'relative', zIndex: 20, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h1 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: '#FFFFFF' }}>{masjidName}</h1>
          <div style={{ display: 'flex', gap: 6, fontSize: 11 }}>
            <span style={{ color: '#CFD8D3', fontWeight: 600 }}>{gregorianDate}</span>
            <span data-tv-hijri-accent="true" style={{ color: accentHex, fontWeight: 600 }}>{hijriDate}</span>
          </div>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {[sunrise, sunset, `${temperatureCelsius}°C`].map((pill, idx) => (
            <div key={idx} style={{ minWidth: 96, height: 36, borderRadius: 9, background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(6,22,36,0.46) 100%)', border: '1px solid rgba(255,255,255,0.22)', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 10px', fontSize: 16, fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>
              {pill}
            </div>
          ))}
        </div>
      </div>

      {/* Stage */}
      <div style={{ position: 'relative', zIndex: 20, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 0 }}>
        {/* Left Side Label - Unified Classic Stacked Layout */}
        <div
          style={{
            position: 'absolute',
            left: 28,
            top: 'calc(50% - 12px)',
            transform: 'translateY(-50%)',
            maxWidth: 222,
            display: 'flex',
            flexDirection: 'column',
            textAlign: 'left',
          }}
        >
          <div style={{ fontSize: 30, lineHeight: '30px', fontWeight: 900, letterSpacing: '0.025em', color: '#FFF0A0' }}>
            {prayerNameHi}
          </div>
          <div style={{ fontSize: 30, lineHeight: '30px', fontWeight: 900, letterSpacing: '0.025em', color: '#F5C518' }}>
            {isAthan ? 'अज़ान' : 'जमात'}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <span style={{ fontSize: 30, fontWeight: 900, color: '#2FE6A1' }}>में</span>
            <div style={{ width: 7, height: 7, borderRadius: 9999, backgroundColor: '#2FE6A1' }} />
            <div style={{ width: 100, height: 1.5, backgroundColor: '#8A7414' }} />
          </div>
        </div>

        {/* Horological 454px Countdown Dial */}
        <div style={{ width: 454, height: 454, position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <div style={{
            width: 436,
            height: 436,
            borderRadius: '50%',
            overflow: 'hidden',
            background: 'radial-gradient(circle at 30% 24%, rgba(255,255,255,0.14) 0%, rgba(7,22,34,0.80) 48%, rgba(2,9,18,0.92) 100%)',
            border: `1px solid ${isFinalMin ? 'rgba(251,113,133,0.5)' : 'rgba(255,255,255,0.24)'}`,
            boxShadow: isFinalMin ? '0 26px 64px rgba(0,0,0,0.68), 0 0 44px rgba(244,63,94,0.25), inset 0 1px 3px rgba(255,255,255,0.3)' : '0 26px 64px rgba(0,0,0,0.62), inset 0 1px 3px rgba(255,255,255,0.3)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            zIndex: 10,
          }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 138, lineHeight: 1.12, fontWeight: 900, letterSpacing: '-0.03em', fontVariantNumeric: 'tabular-nums', textShadow: isFinalMin ? '0 8px 32px rgba(244,63,94,0.42), 0 4px 16px rgba(0,0,0,0.65)' : '0 8px 28px rgba(0,0,0,0.6)' }}>
              <span>{primaryDigits}</span>
              <span style={{ color: urgentAccent, fontSize: 108, lineHeight: 1, margin: '0 4px', transform: 'translateY(-6px)' }}>:</span>
              <span>{secondaryDigits}</span>
            </div>
            <div style={{ width: 276, display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 12 }}>
              {[primaryUnit, secondaryUnit].map((unit) => (
                <div key={unit} style={{
                  borderRadius: 10,
                  padding: '5px 22px',
                  border: `1px solid ${isFinalMin ? 'rgba(251,113,133,0.55)' : 'rgba(255,255,255,0.25)'}`,
                  backgroundColor: isFinalMin ? 'rgba(159,18,57,0.48)' : 'rgba(255,255,255,0.10)',
                  color: isFinalMin ? '#FECDD3' : accentHex,
                  fontWeight: 900,
                  fontSize: 17,
                  letterSpacing: '0.2em',
                }}>
                  {unit}
                </div>
              ))}
            </div>
          </div>
          <CountdownRing secondsRemaining={secondsRemaining} spanSeconds={spanSeconds} active accentHex={accentHex} />
        </div>

        {/* Bottom Left Digital Time */}
        <div style={{ position: 'absolute', bottom: 2, left: 8, right: 24, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <span style={{ fontSize: 38, lineHeight: '38px', fontWeight: 800, color: '#FFFFFF', fontVariantNumeric: 'tabular-nums' }}>
            {localTimeText}
          </span>
        </div>
      </div>
    </div>
  );
}

export interface ActiveNamazPageProps {
  themeId?: ExportedThemeId;
  masjidName?: string;
  gregorianDate?: string;
  hijriDate?: string;
  prayerNameHi?: string;
  prayerNameEn?: string;
  remainingSeconds?: number;
  totalDurationSeconds?: number;
  localTimeText?: string;
  footerMessage?: string;
  weatherCondition?: 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow';
  showFireflies?: boolean;
}

export function ActiveNamazPage({
  themeId = 'midnight',
  masjidName = 'Jama Masjid',
  gregorianDate = 'Friday, November 25',
  hijriDate = '15 Jumada al-Thani 1448 AH',
  prayerNameHi = 'इशा',
  prayerNameEn = 'ISHA',
  remainingSeconds = 120,
  totalDurationSeconds = 180,
  localTimeText = '07:32 PM',
  footerMessage = 'Made with ❤️ for Jama Masjid.',
}: ActiveNamazPageProps) {
  const theme = EXPORTED_THEMES[themeId];
  const safeTotal = Math.max(1, totalDurationSeconds);
  const clampedRem = Math.max(0, Math.floor(remainingSeconds));
  const pct = Math.min(100, Math.max(0, (clampedRem / safeTotal) * 100));
  const mm = String(Math.floor(clampedRem / 60)).padStart(2, '0');
  const ss = String(clampedRem % 60).padStart(2, '0');

  const surfaceStyle: React.CSSProperties = {
    backgroundColor: `rgba(${theme.cardPalette.cardRgb}, 0.36)`,
    borderColor: theme.cardPalette.currentBorderColor,
    borderStyle: 'solid',
    borderWidth: '1px',
    backgroundImage: 'linear-gradient(155deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.04) 45%, rgba(255,255,255,0.01) 100%)',
    boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.28), 0 20px 44px rgba(0,0,0,0.32)',
  };

  return (
    <div style={{ position: 'relative', width: 960, height: 540, overflow: 'hidden', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', padding: '15px 18px 10px', color: '#FFFFFF', fontFamily: 'system-ui, -apple-system, sans-serif', background: `linear-gradient(180deg, ${theme.skyStops.join(', ')})` }}>
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${theme.skyStops.join(', ')})` }} aria-hidden="true" />
      <div style={{ position: 'absolute', inset: 0, background: theme.overlayGradient, pointerEvents: 'none' }} aria-hidden="true" />

      {/* Top Header */}
      <div style={{ position: 'relative', zIndex: 20, height: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <h1 style={{ margin: 0, fontSize: 20, lineHeight: '24px', fontWeight: 700, color: '#FFFFFF' }}>{masjidName}</h1>
          <div style={{ display: 'flex', gap: 7, fontSize: 12.5 }}>
            <span style={{ color: '#CFD8D3', fontWeight: 600 }}>{gregorianDate}</span>
            <span data-tv-hijri-accent="true" style={{ color: theme.cardPalette.accentColor, fontWeight: 600 }}>{hijriDate}</span>
          </div>
        </div>
      </div>

      {/* Main Active Namaz Card */}
      <div style={{ ...surfaceStyle, position: 'relative', zIndex: 20, flex: 1, width: '100%', borderRadius: 20, padding: 20, margin: '8px 0', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-evenly' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 10, height: 10, borderRadius: 9999, backgroundColor: '#2FE6A1', boxShadow: '0 0 12px #2FE6A1', display: 'inline-block' }} />
          <span style={{ color: '#2FE6A1', fontWeight: 900, fontSize: 18, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
            जमात जारी है • JAMAAT IN PROGRESS
          </span>
        </div>

        <div style={{ fontSize: 50, lineHeight: '50px', fontWeight: 800, color: theme.cardPalette.accentColor, letterSpacing: '0.02em' }}>
          {prayerNameHi} ({prayerNameEn})
        </div>

        <div style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 20, height: 86, padding: '0 16px', boxSizing: 'border-box' }}>
          <div style={{ flex: 1, height: '100%', borderRadius: 15, backgroundColor: 'rgba(80, 20, 20, 0.78)', border: '1px solid rgba(255, 90, 90, 0.45)', padding: '0 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 10px 24px rgba(0,0,0,0.28)' }}>
            <span style={{ fontSize: 38, lineHeight: 1 }}>📵</span>
            <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 22, lineHeight: 1.2 }}>
              मोबाइल बंद रखें या मोबाइल साइलेंट रखें।
            </span>
          </div>
          <div style={{ flex: 1, height: '100%', borderRadius: 15, backgroundColor: 'rgba(15, 70, 48, 0.78)', border: '1px solid rgba(46, 160, 100, 0.55)', padding: '0 20px', display: 'flex', alignItems: 'center', gap: 14, boxShadow: '0 10px 24px rgba(0,0,0,0.28)' }}>
            <span style={{ fontSize: 38, lineHeight: 1 }}>👥</span>
            <span style={{ color: '#FFFFFF', fontWeight: 800, fontSize: 22, lineHeight: 1.2 }}>
              सफ़ सीधी और मुकम्मल करें।
            </span>
          </div>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <div style={{ width: 345, height: 5, borderRadius: 9999, backgroundColor: 'rgba(255,255,255,0.15)', overflow: 'hidden' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: `linear-gradient(90deg, #2FE6A1 0%, ${theme.cardPalette.accentColor} 100%)` }} />
          </div>
          <span style={{ color: '#D3DCD7', fontSize: 12, fontWeight: 500 }}>
            Returning to dashboard in {mm}:{ss}
          </span>
        </div>
      </div>

      {/* Bottom Bar */}
      <div style={{ ...surfaceStyle, borderColor: theme.cardPalette.borderColor, borderRadius: 12, width: '100%', height: 32, position: 'relative', zIndex: 20, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 24px', boxSizing: 'border-box', flexShrink: 0 }}>
        <span style={{ color: '#FFFFFF', fontWeight: 700, fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>🕒</span>
          <span>{localTimeText}</span>
        </span>
        <span style={{ color: '#D9E8DF', fontSize: 12, fontWeight: 500 }}>{footerMessage}</span>
      </div>
    </div>
  );
}

export interface ExportedAmbientReminderItem {
  id: string;
  category: 'quran' | 'hadith';
  categoryLabel: string;
  arabic: string;
  hindi: string;
  english: string;
  reference?: string;
  prayerAffinity?: string[];
}

export const AMBIENT_REMINDERS: ExportedAmbientReminderItem[] = [
  {
    id: 'baqarah-153',
    category: 'quran',
    categoryLabel: 'क़ुरआन-ए-करीम • QURAN',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا اسْتَعِينُوا بِالصَّبْرِ وَالصَّلَاةِ ۚ إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
    hindi: 'ऐ ईमान वालों! सब्र और नमाज़ के ज़रिए मदद चाहो, बेशक अल्लाह सब्र करने वालों के साथ है।',
    english: 'O you who believe, seek help through patience and prayer. Indeed, Allah is with the patient.',
    reference: 'Surah Al-Baqarah 2:153',
    prayerAffinity: ['dhuhr', 'asr', 'isha'],
  },
  {
    id: 'rad-28',
    category: 'quran',
    categoryLabel: 'क़ुरआन-ए-करीम • QURAN',
    arabic: 'أَلَا بِذِكْرِ اللَّهِ تَطْمَئِنُّ الْقُلُوبُ',
    hindi: 'सुन लो! अल्लाह के ज़िक्र ही से दिलों को इत्मीनान और सुकून हासिल होता है।',
    english: 'Unquestionably, by the remembrance of Allah hearts find rest and peace.',
    reference: 'Surah Ar-Ra‘d 13:28',
    prayerAffinity: ['fajr', 'maghrib', 'isha'],
  },
  {
    id: 'isra-78',
    category: 'quran',
    categoryLabel: 'क़ुरआन-ए-करीम • QURAN',
    arabic: 'إِنَّ قُرْآنَ الْفَجْرِ كَانَ مَشْهُودًا',
    hindi: 'बेशक फ़ज्र के वक़्त का क़ुरआन पढ़ना (फ़रिश्तों की) हाज़िरी का वक़्त होता है।',
    english: 'Indeed, the recitation of dawn (Fajr) is ever witnessed by the angels.',
    reference: 'Surah Al-Isra 17:78',
    prayerAffinity: ['fajr'],
  },
  {
    id: 'sharh-5-6',
    category: 'quran',
    categoryLabel: 'क़ुरआन-ए-करीम • QURAN',
    arabic: 'فَإِنَّ مَعَ الْعُسْرِ يُسْرًا ۝ إِنَّ مَعَ الْعُسْرِ يُسْرًا',
    hindi: 'तो बेशक हर मुश्किल के साथ आसानी है, यक़ीनन हर तंगी के साथ आसानी है।',
    english: 'For indeed, with hardship comes ease. Indeed, with hardship comes ease.',
    reference: 'Surah Ash-Sharh 94:5–6',
    prayerAffinity: ['asr', 'maghrib'],
  },
  {
    id: 'jumuah-9',
    category: 'quran',
    categoryLabel: 'क़ुरआन-ए-करीम • JUMU‘AH',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِن يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ اللَّهِ',
    hindi: 'जब जुमा के दिन नमाज़ के लिए अज़ान दी जाए, तो अल्लाह के ज़िक्र की तरफ़ लपको।',
    english: 'When the call to prayer is made on Friday, hasten earnestly to the remembrance of Allah.',
    reference: 'Surah Al-Jumu‘ah 62:9',
    prayerAffinity: ['jumuah', 'dhuhr'],
  },
  {
    id: 'baqarah-183',
    category: 'quran',
    categoryLabel: 'क़ुरआन-ए-करीम • RAMADAN',
    arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا كُتِبَ عَلَيْكُمُ الصِّيَامُ كَمَا كُتِبَ عَلَى الَّذِينَ مِن قَبْلِكُمْ لَعَلَّكُمْ تَتَّقُونَ',
    hindi: 'ऐ ईमान वालों! तुम पर रोज़े फ़र्ज़ किए गए हैं ताकि तुम परहेज़गार बन सको।',
    english: 'Fasting has been prescribed for you as it was prescribed for those before you, that you may attain Taqwa.',
    reference: 'Surah Al-Baqarah 2:183',
    prayerAffinity: ['ramadan', 'eid'],
  },
  {
    id: 'bukhari-quran',
    category: 'hadith',
    categoryLabel: 'हदीस-ए-नबवी ﷺ • HADITH',
    arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
    hindi: 'तुम में सबसे बेहतरीन शख़्स वह है जो क़ुरआन सीखे और दूसरों को सिखाए।',
    english: 'The best among you are those who learn the Quran and teach it to others.',
    reference: 'Sahih al-Bukhari 5027',
    prayerAffinity: ['fajr', 'dhuhr', 'ramadan'],
  },
  {
    id: 'muslim-purity',
    category: 'hadith',
    categoryLabel: 'हदीस-ए-नबवी ﷺ • HADITH',
    arabic: 'الطُّهُورُ شَطْرُ الْإِيمَانِ وَالْحَمْدُ لِلَّهِ تَمْلَأُ الْمِيزَانَ',
    hindi: 'पाकीज़गी ईमान का आधा हिस्सा है, और अल्हम्दुलिल्लाह कहना तराज़ू को भर देता है।',
    english: 'Purity is half of faith, and praise of Allah (Alhamdulillah) fills the scale of good deeds.',
    reference: 'Sahih Muslim 223',
    prayerAffinity: ['dhuhr', 'asr', 'jumuah', 'eid'],
  },
  {
    id: 'bukhari-congregation',
    category: 'hadith',
    categoryLabel: 'हदीस-ए-नबवी ﷺ • HADITH',
    arabic: 'صَلَاةُ الْجَمَاعَةِ تَفْضُلُ صَلَاةَ الْفَذِّ بِسَبْعٍ وَعِشْرِينَ دَرَجَةً',
    hindi: 'जमात के साथ नमाज़ अदा करना तन्हा नमाज़ पढ़ने से सत्ताईस दर्जे ज़्यादा सवाब रखता है।',
    english: 'Prayer offered in congregation is twenty-seven degrees superior in reward to prayer offered alone.',
    reference: 'Sahih al-Bukhari 645',
    prayerAffinity: ['fajr', 'maghrib', 'isha'],
  },
  {
    id: 'bukhari-kind-word',
    category: 'hadith',
    categoryLabel: 'हदीस-ए-नबवी ﷺ • HADITH',
    arabic: 'وَالْكَلِمَةُ الطَّيِّبَةُ صَدَقَةٌ',
    hindi: 'किसी से अच्छी और मीठी बात कहना भी एक नेक सदक़ा है।',
    english: 'And a good, gentle word spoken to another is charity (Sadaqah).',
    reference: 'Sahih al-Bukhari 2989',
    prayerAffinity: ['asr', 'maghrib', 'eid'],
  },
];

function formatHHMMTo12h(hhmm: string): { time: string; period: 'AM' | 'PM'; periodHi: string } {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return { time: hhmm || '--:--', period: 'AM', periodHi: 'सुबह' };
  const h24 = parseInt(m[1], 10);
  const mm = m[2];
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  return {
    time: `${String(h12).padStart(2, '0')}:${mm}`,
    period,
    periodHi: getHindiDayPeriodFromHour(h24),
  };
}

function format12hPeriodForHi(time12: string, period: 'AM' | 'PM'): string {
  const m = String(time12 || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return period === 'PM' ? 'शाम' : 'सुबह';
  let h = parseInt(m[1], 10) % 12;
  if (period === 'PM') h += 12;
  return getHindiDayPeriodFromHour(h);
}

function formatDurationMMSS(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export interface AmbientCardProps {
  themeId?: ExportedThemeId;
  /** Resolved Theme-2 or Theme-3 visual style; null/undefined preserves Theme-1 exactly as-is */
  themeVariant?: AmbientCardThemeVariant | null;
  /** Watch dial style for Theme-3 Apple Liquid Glass cards */
  appleDialStyle?: AppleWatchDialStyle;
  language?: 'hi' | 'en';
  reminder?: ExportedAmbientReminderItem;
  reminderIndex?: number;
  date?: Date;
  cardOpacity?: number;
  nextPrayerName?: string;
  nextEventLabel?: string;
  nextEventType?: 'ATHAN' | 'JAMAAT';
  nextEventTime?: string;
  nextEventPeriod?: 'AM' | 'PM';
  nextCountdownText?: string;
  jumahAdhanTime?: string;
  jumahAdhanPeriod?: 'AM' | 'PM';
  jumahJamaatTime?: string;
  jumahJamaatPeriod?: 'AM' | 'PM';
  withBackdrop?: boolean;
  fullScreen?: boolean;
  masjidName?: string;
  gregorianDate?: string;
  hijriDate?: string;
  notificationMode?: 'reflection' | 'prayer_change' | 'prohibited';
  prayerChange?: ActivePrayerChangePayload | null;
  prohibited?: ActiveProhibitedPayload | null;
  /** When driven by AmbientCardTimerManager, avoids spawning a separate internal setInterval */
  rightPanelModeOverride?: 'next_prayer' | 'jumuah';
  weatherCondition?: 'clear' | 'cloudy' | 'mist' | 'rain' | 'storm' | 'snow';
  showFireflies?: boolean;
  onNext?: () => void;
  onClose?: () => void;
  className?: string;
}

export function AmbientCard({
  themeId = 'emerald',
  themeVariant = null,
  appleDialStyle = 'apple-smoked',
  language = 'hi',
  reminder,
  reminderIndex = 0,
  date = new Date(),
  cardOpacity = 82,
  nextPrayerName = 'मग़रिब',
  nextEventLabel = 'जमात',
  nextEventType = 'JAMAAT',
  nextEventTime = '05:05',
  nextEventPeriod = 'PM',
  nextCountdownText = '01:28:40',
  jumahAdhanTime = '12:15',
  jumahAdhanPeriod = 'PM',
  jumahJamaatTime = '01:00',
  jumahJamaatPeriod = 'PM',
  withBackdrop = false,
  fullScreen = false,
  masjidName = 'Jama Masjid',
  gregorianDate = '',
  hijriDate = '',
  notificationMode = 'reflection',
  prayerChange = null,
  prohibited = null,
  rightPanelModeOverride,
  onNext,
  onClose,
  className = '',
}: AmbientCardProps) {
  const isEn = language === 'en';
  const uid = useId().replace(/:/g, '');
  const glowId = `ambientGlow_${uid}`;
  const v = themeVariant;
  const isTheme3 = v?.family === 'theme-3';
  const isTheme4 = v?.family === 'theme-4';
  const isThemedModern = Boolean(v);
  const [internalRightPanelMode, setInternalRightPanelMode] = useState<'next_prayer' | 'jumuah'>('next_prayer');
  const [manualRightPanelChoice, setManualRightPanelChoice] = useState<'next_prayer' | 'jumuah' | null>(null);

  useEffect(() => {
    setManualRightPanelChoice(null);
  }, [rightPanelModeOverride]);

  const rightPanelMode = manualRightPanelChoice ?? rightPanelModeOverride ?? internalRightPanelMode;
  const selectRightPanelMode = (next: 'next_prayer' | 'jumuah') => {
    setInternalRightPanelMode(next);
    if (rightPanelModeOverride !== undefined) {
      setManualRightPanelChoice(next);
    }
  };
  const theme = EXPORTED_THEMES[themeId] ?? EXPORTED_THEMES.emerald;
  const palette = theme.cardPalette;
  const activeReminder =
    reminder ??
    AMBIENT_REMINDERS[
      ((reminderIndex % AMBIENT_REMINDERS.length) + AMBIENT_REMINDERS.length) % AMBIENT_REMINDERS.length
    ];

  useEffect(() => {
    if (rightPanelModeOverride !== undefined) return;
    const timer = setInterval(() => {
      setInternalRightPanelMode((prev) => (prev === 'next_prayer' ? 'jumuah' : 'next_prayer'));
    }, 5000);
    return () => clearInterval(timer);
  }, [rightPanelModeOverride]);

  const isMosqueGlass = theme.kind === 'svg-mosque';
  const bgAlpha = isMosqueGlass
    ? cardOpacity !== 82
      ? cardOpacity / 100
      : 0.72
    : cardOpacity === 82
    ? 0.86
    : Math.max(cardOpacity + 6, 80) / 100;
  const nextAlpha = isMosqueGlass
    ? cardOpacity !== 82
      ? Math.min(96, cardOpacity + 8) / 100
      : 0.82
    : cardOpacity === 82
    ? 0.95
    : Math.max(cardOpacity + 10, 90) / 100;

  const isPrayerChange = notificationMode === 'prayer_change' && !!prayerChange;
  const isProhibited = notificationMode === 'prohibited' && !!prohibited;
  const accentBorder = isProhibited
    ? 'rgba(251, 113, 133, 0.78)'
    : isPrayerChange
    ? 'rgba(250, 204, 21, 0.78)'
    : palette.borderColor;
  const accentGlow = isProhibited
    ? 'rgba(244, 63, 94, 0.28)'
    : isPrayerChange
    ? 'rgba(250, 204, 21, 0.28)'
    : palette.nextRingColor;

  const cardHeight = fullScreen ? 378 : 210;
  const clockSize = fullScreen ? 210 : 182;

  const renderCenterPanel = () => {
    if (isPrayerChange && prayerChange) {
      const rec = prayerChange.record;
      const adhanDelta =
        prayerChange.adhanChange !== undefined
          ? prayerChange.adhanChange
          : rec.field === 'adhan'
          ? { oldTime: rec.oldTime, newTime: rec.newTime }
          : null;
      const jamaatDelta =
        prayerChange.jamaatChange !== undefined
          ? prayerChange.jamaatChange
          : rec.field === 'jamaat'
          ? { oldTime: rec.oldTime, newTime: rec.newTime }
          : null;
      const bothChanged = !!adhanDelta && !!jamaatDelta;
      const adhanChanged = !!adhanDelta;
      const jamaatChanged = !!jamaatDelta;

      const adhanOldFmt = adhanDelta ? formatHHMMTo12h(adhanDelta.oldTime) : null;
      const adhanNewFmt = formatHHMMTo12h(prayerChange.currentAdhanTime ?? adhanDelta?.newTime ?? rec.newTime);
      const jamaatOldFmt = jamaatDelta ? formatHHMMTo12h(jamaatDelta.oldTime) : null;
      const jamaatNewFmt = formatHHMMTo12h(prayerChange.currentJamaatTime ?? jamaatDelta?.newTime ?? rec.newTime);

      const badgeLabel = bothChanged
        ? isEn
          ? "ADHAN & JAMA'AT TIME UPDATED"
          : 'अज़ान व जमात का वक़्त बदला गया'
        : adhanChanged
        ? isEn
          ? 'ADHAN TIME UPDATED'
          : 'अज़ान का वक़्त बदला गया'
        : isEn
        ? "JAMA'AT TIME UPDATED"
        : 'जमात का वक़्त बदला गया';

      const displaySec = Math.max(1, Math.ceil(prayerChange.remainingDisplaySec));
      const displayPct = Math.max(
        0,
        Math.min(100, (prayerChange.remainingDisplaySec / PRAYER_CHANGE_DISPLAY_SEC) * 100)
      );

      const adhanOldPeriod = adhanOldFmt ? (isEn ? adhanOldFmt.period : adhanOldFmt.periodHi) : '';
      const adhanNewPeriod = isEn ? adhanNewFmt.period : adhanNewFmt.periodHi;
      const jamaatOldPeriod = jamaatOldFmt ? (isEn ? jamaatOldFmt.period : jamaatOldFmt.periodHi) : '';
      const jamaatNewPeriod = isEn ? jamaatNewFmt.period : jamaatNewFmt.periodHi;

      const hasDualColumns = !!prayerChange.currentAdhanTime || !!prayerChange.currentJamaatTime || bothChanged;

      const badgeRadius = isTheme3 ? 9999 : 6;
      const alertBoxRadius = v ? v.innerRadiusPx : 12;
      const titleShadow = v
        ? v.isLight
          ? 'none'
          : '0 2px 12px rgba(0,0,0,0.42)'
        : '0 2px 10px rgba(0,0,0,0.55)';
      const newTimeShadow = v
        ? v.isLight
          ? 'none'
          : '0 2px 14px rgba(0,0,0,0.38)'
        : '0 0 12px rgba(250, 204, 21, 0.35)';

      return (
        <div
          data-testid="ambient-prayer-change-notice"
          style={{
            position: 'relative',
            zIndex: 10,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: fullScreen ? '6px 14px' : '0 2px',
            minWidth: 0,
            gap: fullScreen ? 12 : 2.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                ...(isTheme4 && v
                  ? { background: v.alertBadgeBg, boxShadow: v.alertBadgeShadow }
                  : { backgroundColor: v ? v.alertBadgeBg : 'rgba(245, 158, 11, 0.22)' }),
                border: `1px solid ${v ? v.alertBadgeBorder : 'rgba(250, 204, 21, 0.8)'}`,
                color: v ? v.alertBadgeText : '#FDE047',
                padding: fullScreen ? '4px 16px' : '2.5px 13px',
                borderRadius: isTheme4 ? 9999 : badgeRadius,
                fontSize: fullScreen ? 14 : 11.5,
                fontWeight: 800,
                letterSpacing: isEn ? '0.06em' : '0.02em',
                textTransform: isEn ? 'uppercase' : 'none',
                whiteSpace: 'nowrap',
              }}
            >
              🔔 {badgeLabel}
            </span>
          </div>

          <div
            style={{
              fontSize: fullScreen ? 36 : 22,
              lineHeight: 1.06,
              fontWeight: 900,
              color: v ? v.textMain : '#FFFFFF',
              textShadow: titleShadow,
              letterSpacing: '0.01em',
            }}
          >
            {isEn ? rec.prayerNameEn : rec.prayerNameHi}
          </div>

          {hasDualColumns ? (
            <div
              data-testid="ambient-prayer-change-time-box"
              style={{
                display: 'grid',
                gridTemplateColumns: '1fr 1fr',
                gap: fullScreen ? 14 : 6,
                width: '100%',
                maxWidth: fullScreen ? 560 : 452,
                padding: fullScreen ? '12px 18px' : '5px 8px',
                borderRadius: alertBoxRadius,
                backgroundColor: v ? v.alertBoxBg : 'rgba(15, 23, 42, 0.56)',
                border: `1px solid ${v ? v.alertBoxBorder : 'rgba(250, 204, 21, 0.45)'}`,
                boxShadow: v
                  ? v.isLight
                    ? 'inset 0 1px 0 rgba(255,255,255,0.92), 0 4px 10px rgba(15, 23, 42, 0.05)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 6px 14px rgba(0, 0, 0, 0.24)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.16)',
              }}
            >
              {/* Adhan Column */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingRight: fullScreen ? 10 : 5,
                  borderRight: `1px solid ${v ? v.alertBoxDivider : 'rgba(250, 204, 21, 0.25)'}`,
                  minWidth: 0,
                }}
              >
                {adhanChanged && adhanOldFmt ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: fullScreen ? 6 : 4, flexWrap: 'nowrap' }}>
                      <span
                        style={{
                          fontSize: fullScreen ? 14 : 12,
                          color: v ? v.accentGold : '#FDE047',
                          fontWeight: 800,
                          letterSpacing: isEn ? '0.05em' : '0.01em',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {isEn ? 'ADHAN' : 'अज़ान'}
                      </span>
                      <span style={{ fontSize: fullScreen ? 13 : 11, color: v ? v.textMuted : '#94A3B8', opacity: 0.7 }}>•</span>
                      <span
                        style={{
                          fontSize: fullScreen ? 18 : 14.5,
                          fontWeight: 700,
                          color: v ? v.textMuted : '#94A3B8',
                          textDecoration: 'line-through',
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {adhanOldFmt.time}
                      </span>
                      <span style={{ fontSize: fullScreen ? 16 : 13.5, color: v ? v.accentGold : '#FACC15', fontWeight: 900 }}>→</span>
                    </div>
                    <span
                      style={{
                        fontSize: fullScreen ? 48 : 36,
                        fontWeight: 900,
                        color: v ? v.accentGold : '#FEF08A',
                        fontVariantNumeric: 'tabular-nums',
                        textShadow: newTimeShadow,
                        lineHeight: 1.02,
                        letterSpacing: '-0.02em',
                        marginTop: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {adhanNewFmt.time}
                      <small style={{ fontSize: '0.43em', marginLeft: 3, letterSpacing: '0em', color: v ? v.textMain : '#FFFFFF' }}>
                        {adhanNewPeriod}
                      </small>
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      style={{
                        fontSize: fullScreen ? 14 : 12,
                        color: v ? v.textMuted : '#94A3B8',
                        fontWeight: 800,
                        letterSpacing: isEn ? '0.05em' : '0.01em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isEn ? 'ADHAN' : 'अज़ान'}
                    </span>
                    <span
                      style={{
                        fontSize: fullScreen ? 44 : 33,
                        fontWeight: 900,
                        color: v ? v.textMain : '#E2E8F0',
                        fontVariantNumeric: 'tabular-nums',
                        lineHeight: 1.04,
                        letterSpacing: '-0.02em',
                        marginTop: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {adhanNewFmt.time}
                      <small style={{ fontSize: '0.44em', marginLeft: 3, letterSpacing: '0em', color: v ? v.textMuted : '#94A3B8' }}>
                        {adhanNewPeriod}
                      </small>
                    </span>
                  </>
                )}
              </div>

              {/* Jama'at Column */}
              <div
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingLeft: fullScreen ? 6 : 2,
                  minWidth: 0,
                }}
              >
                {jamaatChanged && jamaatOldFmt ? (
                  <>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: fullScreen ? 6 : 4, flexWrap: 'nowrap' }}>
                      <span
                        style={{
                          fontSize: fullScreen ? 14 : 12,
                          color: v ? v.accentGold : '#FDE047',
                          fontWeight: 800,
                          letterSpacing: isEn ? '0.05em' : '0.01em',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {isEn ? "JAMA'AT" : 'जमात'}
                      </span>
                      <span style={{ fontSize: fullScreen ? 13 : 11, color: v ? v.textMuted : '#94A3B8', opacity: 0.7 }}>•</span>
                      <span
                        style={{
                          fontSize: fullScreen ? 18 : 14.5,
                          fontWeight: 700,
                          color: v ? v.textMuted : '#94A3B8',
                          textDecoration: 'line-through',
                          fontVariantNumeric: 'tabular-nums',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {jamaatOldFmt.time}
                      </span>
                      <span style={{ fontSize: fullScreen ? 16 : 13.5, color: v ? v.accentGold : '#FACC15', fontWeight: 900 }}>→</span>
                    </div>
                    <span
                      style={{
                        fontSize: fullScreen ? 48 : 36,
                        fontWeight: 900,
                        color: v ? v.accentGold : '#FEF08A',
                        fontVariantNumeric: 'tabular-nums',
                        textShadow: newTimeShadow,
                        lineHeight: 1.02,
                        letterSpacing: '-0.02em',
                        marginTop: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {jamaatNewFmt.time}
                      <small style={{ fontSize: '0.43em', marginLeft: 3, letterSpacing: '0em', color: v ? v.textMain : '#FFFFFF' }}>
                        {jamaatNewPeriod}
                      </small>
                    </span>
                  </>
                ) : (
                  <>
                    <span
                      style={{
                        fontSize: fullScreen ? 14 : 12,
                        color: v ? v.textMuted : '#94A3B8',
                        fontWeight: 800,
                        letterSpacing: isEn ? '0.05em' : '0.01em',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {isEn ? "JAMA'AT" : 'जमात'}
                    </span>
                    <span
                      style={{
                        fontSize: fullScreen ? 44 : 33,
                        fontWeight: 900,
                        color: v ? v.textMain : '#E2E8F0',
                        fontVariantNumeric: 'tabular-nums',
                        lineHeight: 1.04,
                        letterSpacing: '-0.02em',
                        marginTop: 1,
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {jamaatNewFmt.time}
                      <small style={{ fontSize: '0.44em', marginLeft: 3, letterSpacing: '0em', color: v ? v.textMuted : '#94A3B8' }}>
                        {jamaatNewPeriod}
                      </small>
                    </span>
                  </>
                )}
              </div>
            </div>
          ) : (
            <div
              data-testid="ambient-prayer-change-time-box"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: fullScreen ? 18 : 14,
                padding: fullScreen ? '12px 24px' : '5px 16px',
                borderRadius: alertBoxRadius,
                backgroundColor: v ? v.alertBoxBg : 'rgba(15, 23, 42, 0.56)',
                border: `1px solid ${v ? v.alertBoxBorder : 'rgba(250, 204, 21, 0.45)'}`,
                boxShadow: v
                  ? v.isLight
                    ? 'inset 0 1px 0 rgba(255,255,255,0.92), 0 4px 10px rgba(15, 23, 42, 0.05)'
                    : 'inset 0 1px 0 rgba(255,255,255,0.12), 0 6px 14px rgba(0, 0, 0, 0.24)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.16)',
              }}
            >
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: fullScreen ? 13.5 : 11.5, color: v ? v.textMuted : '#94A3B8', fontWeight: 700 }}>
                  {isEn ? 'PREVIOUS' : 'पुराना वक़्त'}
                </span>
                <span
                  style={{
                    fontSize: fullScreen ? 32 : 24,
                    fontWeight: 700,
                    color: v ? v.textMuted : '#CBD5E1',
                    textDecoration: 'line-through',
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1.06,
                    whiteSpace: 'nowrap',
                  }}
                >
                  {(adhanChanged ? adhanOldFmt : jamaatOldFmt)?.time}{' '}
                  <small style={{ fontSize: '0.52em' }}>{adhanChanged ? adhanOldPeriod : jamaatOldPeriod}</small>
                </span>
              </div>
              <span style={{ fontSize: fullScreen ? 34 : 25, color: v ? v.accentGold : '#FACC15', fontWeight: 900 }}>→</span>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <span style={{ fontSize: fullScreen ? 13.5 : 11.5, color: v ? v.accentGold : '#FDE047', fontWeight: 800 }}>
                  {isEn ? 'NEW TIME' : 'नया वक़्त'}
                </span>
                <span
                  style={{
                    fontSize: fullScreen ? 56 : 42,
                    fontWeight: 900,
                    color: v ? v.accentGold : '#FEF08A',
                    fontVariantNumeric: 'tabular-nums',
                    lineHeight: 1.0,
                    letterSpacing: '-0.02em',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {(adhanChanged ? adhanNewFmt : jamaatNewFmt).time}
                  <small style={{ fontSize: '0.42em', marginLeft: 3, letterSpacing: '0em', color: v ? v.textMain : '#FFFFFF' }}>
                    {adhanChanged ? adhanNewPeriod : jamaatNewPeriod}
                  </small>
                </span>
              </div>
            </div>
          )}

          <p
            style={{
              margin: 0,
              fontSize: fullScreen ? 16 : 12.5,
              lineHeight: 1.22,
              fontWeight: 600,
              color: v ? v.textMain : '#F1F5F9',
              maxWidth: fullScreen ? 560 : 448,
            }}
          >
            {bothChanged ? (
              isEn ? (
                <>
                  {rec.prayerNameEn} Adhan updated to{' '}
                  <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                    {adhanNewFmt.time} {adhanNewPeriod}
                  </strong>{' '}
                  &amp; Jama&apos;at to{' '}
                  <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                    {jamaatNewFmt.time} {jamaatNewPeriod}
                  </strong>
                  .
                </>
              ) : (
                <>
                  {rec.prayerNameHi} की अज़ान{' '}
                  <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                    {adhanNewFmt.time} {adhanNewPeriod}
                  </strong>{' '}
                  और जमात{' '}
                  <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                    {jamaatNewFmt.time} {jamaatNewPeriod}
                  </strong>{' '}
                  कर दी गई है। कृपया नए वक़्त पर तशरीफ़ लाएँ।
                </>
              )
            ) : adhanChanged ? (
              isEn ? (
                <>
                  {rec.prayerNameEn} Adhan time updated to{' '}
                  <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                    {adhanNewFmt.time} {adhanNewPeriod}
                  </strong>
                  {prayerChange.currentJamaatTime ? ` (Jama'at: ${jamaatNewFmt.time} ${jamaatNewPeriod})` : ''}.
                </>
              ) : (
                <>
                  {rec.prayerNameHi} की अज़ान का वक़्त बदलकर{' '}
                  <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                    {adhanNewFmt.time} {adhanNewPeriod}
                  </strong>{' '}
                  कर दिया गया है{prayerChange.currentJamaatTime ? ` (जमात: ${jamaatNewFmt.time} ${jamaatNewPeriod})` : ''}।
                </>
              )
            ) : isEn ? (
              <>
                {rec.prayerNameEn} Jama&apos;at time updated to{' '}
                <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                  {jamaatNewFmt.time} {jamaatNewPeriod}
                </strong>
                {prayerChange.currentAdhanTime ? ` (Adhan: ${adhanNewFmt.time} ${adhanNewPeriod})` : ''}.
              </>
            ) : (
              <>
                {rec.prayerNameHi} की जमात का वक़्त बदलकर{' '}
                <strong style={{ color: v ? v.accentGold : '#FDE047' }}>
                  {jamaatNewFmt.time} {jamaatNewPeriod}
                </strong>{' '}
                कर दिया गया है{prayerChange.currentAdhanTime ? ` (अज़ान: ${adhanNewFmt.time} ${adhanNewPeriod})` : ''}।
              </>
            )}
          </p>

          <div style={{ width: fullScreen ? 280 : 196, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <div style={{ width: '100%', height: 3.5, borderRadius: 9999, backgroundColor: v ? v.progressTrackBg : 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${displayPct}%`,
                  height: '100%',
                  background: v ? v.alertProgressGradient : 'linear-gradient(90deg, #F59E0B 0%, #FEF08A 100%)',
                  transition: 'width 900ms linear',
                }}
              />
            </div>
            <span
              data-testid="ambient-timer-label"
              style={{ fontSize: fullScreen ? 12.5 : 11, color: v ? v.textMuted : '#CBD5E1', fontWeight: 600, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}
            >
              {isEn ? `Notice closes in ${displaySec}s` : `${displaySec} सेकंड में बंद होगा`}
            </span>
          </div>
        </div>
      );
    }

    if (isProhibited && prohibited) {
      const period = prohibited.period;
      const startFmt = formatHHMMTo12h(period.startTime);
      const endFmt = formatHHMMTo12h(period.endTime);
      const displaySec = Math.max(1, Math.ceil(prohibited.remainingDisplaySec));
      const displayPct = Math.max(
        0,
        Math.min(100, (prohibited.remainingDisplaySec / AMBIENT_NOTIFICATION_DISPLAY_SEC) * 100)
      );
      const startPeriodText = isEn ? startFmt.period : startFmt.periodHi;
      const endPeriodText = isEn ? endFmt.period : endFmt.periodHi;
      const badgeRadius = isTheme3 ? 9999 : 6;
      const prohibBoxRadius = v ? v.innerRadiusPx : 12;
      const titleShadow = v
        ? v.isLight
          ? 'none'
          : '0 2px 12px rgba(0,0,0,0.42)'
        : '0 2px 10px rgba(0,0,0,0.55)';

      return (
        <div
          data-testid="ambient-prohibited-notice"
          style={{
            position: 'relative',
            zIndex: 10,
            flex: 1,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            textAlign: 'center',
            padding: fullScreen ? '6px 14px' : '0 2px',
            minWidth: 0,
            gap: fullScreen ? 11 : 2.5,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
            <span
              style={{
                ...(isTheme4 && v
                  ? { background: v.prohibitedBadgeBg, boxShadow: v.prohibitedBadgeShadow }
                  : { backgroundColor: v ? v.prohibitedBadgeBg : 'rgba(225, 29, 72, 0.28)' }),
                border: `1px solid ${v ? v.prohibitedBadgeBorder : 'rgba(251, 113, 133, 0.85)'}`,
                color: v ? v.prohibitedBadgeText : '#FECDD3',
                padding: fullScreen ? '4px 16px' : '2.5px 13px',
                borderRadius: isTheme4 ? 9999 : badgeRadius,
                fontSize: fullScreen ? 14 : 11.5,
                fontWeight: 800,
                letterSpacing: isEn ? '0.06em' : '0.02em',
                textTransform: isEn ? 'uppercase' : 'none',
                whiteSpace: 'nowrap',
              }}
            >
              {isEn ? '⛔ PROHIBITED PRAYER TIME' : '⛔ ममनूअ वक़्त • नमाज़ मना है'}
            </span>
          </div>

          <div
            style={{
              fontSize: fullScreen ? 32 : 20.5,
              lineHeight: 1.08,
              fontWeight: 900,
              color: v ? v.textMain : '#FFFFFF',
              textShadow: titleShadow,
            }}
          >
            {isEn ? period.labelEn : period.labelHi}
          </div>

          <div
            data-testid="ambient-prohibited-time-box"
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: fullScreen ? 10 : 2,
              width: '100%',
              maxWidth: fullScreen ? 560 : 452,
              padding: fullScreen ? '12px 14px' : '5px 4px',
              borderRadius: prohibBoxRadius,
              backgroundColor: v ? v.prohibitedBoxBg : 'rgba(69, 10, 26, 0.56)',
              border: `1px solid ${v ? v.prohibitedBoxBorder : 'rgba(251, 113, 133, 0.45)'}`,
              boxShadow: v
                ? v.isLight
                  ? 'inset 0 1px 0 rgba(255,255,255,0.85), 0 4px 10px rgba(220, 38, 38, 0.06)'
                  : 'inset 0 1px 0 rgba(255,255,255,0.10), 0 6px 14px rgba(0, 0, 0, 0.24)'
                : undefined,
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
              <span style={{ fontSize: fullScreen ? 14 : 12, color: v ? v.prohibitedLabelText : '#FECDD3', fontWeight: 700, letterSpacing: isEn ? '0.05em' : '0.01em' }}>
                {isEn ? 'BEGINS' : 'शुरू वक़्त'}
              </span>
              <span style={{ fontSize: fullScreen ? 44 : 31, fontWeight: 900, color: v ? v.textMain : '#FFFFFF', fontVariantNumeric: 'tabular-nums', lineHeight: 1.02, letterSpacing: '-0.02em', marginTop: 1, whiteSpace: 'nowrap' }}>
                {startFmt.time}
                <small style={{ fontSize: '0.41em', marginLeft: 2, letterSpacing: '0em', color: v ? v.prohibitedAccent : '#FDA4AF' }}>{startPeriodText}</small>
              </span>
            </div>
            <div
              style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                minWidth: 0,
                borderLeft: `1px solid ${v ? v.prohibitedBoxDivider : 'rgba(251,113,133,0.28)'}`,
                borderRight: `1px solid ${v ? v.prohibitedBoxDivider : 'rgba(251,113,133,0.28)'}`,
              }}
            >
              <span style={{ fontSize: fullScreen ? 14 : 12, color: v ? v.prohibitedLabelText : '#FECDD3', fontWeight: 700, letterSpacing: isEn ? '0.05em' : '0.01em' }}>
                {isEn ? 'ENDS' : 'ख़त्म वक़्त'}
              </span>
              <span style={{ fontSize: fullScreen ? 44 : 31, fontWeight: 900, color: v ? v.textMain : '#FFFFFF', fontVariantNumeric: 'tabular-nums', lineHeight: 1.02, letterSpacing: '-0.02em', marginTop: 1, whiteSpace: 'nowrap' }}>
                {endFmt.time}
                <small style={{ fontSize: '0.41em', marginLeft: 2, letterSpacing: '0em', color: v ? v.prohibitedAccent : '#FDA4AF' }}>{endPeriodText}</small>
              </span>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', minWidth: 0 }}>
              <span style={{ fontSize: fullScreen ? 14 : 12, color: v ? v.accentGold : '#FDE047', fontWeight: 700, letterSpacing: isEn ? '0.05em' : '0.01em' }}>
                {isEn ? 'REMAINING' : 'बाक़ी वक़्त'}
              </span>
              <span style={{ fontSize: fullScreen ? 44 : 31, fontWeight: 900, color: v ? v.accentGold : '#FDE047', fontVariantNumeric: 'tabular-nums', lineHeight: 1.02, letterSpacing: '-0.02em', marginTop: 1, whiteSpace: 'nowrap' }}>
                {formatDurationMMSS(prohibited.remainingPeriodSec)}
              </span>
            </div>
          </div>

          <p
            style={{
              margin: 0,
              fontSize: fullScreen ? 16 : 12.5,
              lineHeight: 1.22,
              fontWeight: 600,
              color: v ? v.prohibitedBodyText : '#FFE4E6',
              maxWidth: fullScreen ? 560 : 448,
            }}
          >
            {isEn ? (
              <>
                Voluntary prayer is prohibited from{' '}
                <strong style={{ color: v ? v.textMain : undefined }}>{startFmt.time} {startPeriodText}</strong> to{' '}
                <strong style={{ color: v ? v.textMain : undefined }}>{endFmt.time} {endPeriodText}</strong>.
              </>
            ) : (
              <>
                इस वक़्त नफ़्ल नमाज़ और सज्दा ममनूअ है —{' '}
                <strong style={{ color: v ? v.textMain : undefined }}>{startFmt.time} {startPeriodText}</strong> से{' '}
                <strong style={{ color: v ? v.textMain : undefined }}>{endFmt.time} {endPeriodText}</strong> तक।
              </>
            )}
          </p>

          <div style={{ width: fullScreen ? 280 : 196, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
            <div style={{ width: '100%', height: 3.5, borderRadius: 9999, backgroundColor: v ? v.progressTrackBg : 'rgba(255,255,255,0.16)', overflow: 'hidden' }}>
              <div
                style={{
                  width: `${displayPct}%`,
                  height: '100%',
                  background: v ? v.prohibitedProgressGradient : 'linear-gradient(90deg, #F43F5E 0%, #FDA4AF 100%)',
                  transition: 'width 900ms linear',
                }}
              />
            </div>
            <span
              data-testid="ambient-timer-label"
              style={{ fontSize: fullScreen ? 12.5 : 11, color: v ? v.prohibitedLabelText : '#FECDD3', fontWeight: 600, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}
            >
              {isEn
                ? `Duration: ${period.durationMin} min • Closes in ${displaySec}s`
                : `अवधि: ${period.durationMin} मिनट • ${displaySec} सेकंड में बंद होगा`}
            </span>
          </div>
        </div>
      );
    }

    // Default: Qur'anic Verse or Prophetic Hadith Reflection strictly in selected language
    const reflBadgeRadius = isTheme3 ? 9999 : 6;
    const reflTextShadow = v
      ? v.isLight
        ? 'none'
        : '0 2px 10px rgba(0,0,0,0.42)'
      : '0 2px 8px rgba(0,0,0,0.65)';
    const reflBodyShadow = v
      ? v.isLight
        ? 'none'
        : '0 1px 4px rgba(0,0,0,0.38)'
      : '0 1px 4px rgba(0,0,0,0.5)';

    return (
      <div
        data-testid="ambient-reflection-notice"
        style={{
          position: 'relative',
          zIndex: 10,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          padding: fullScreen ? '0 14px' : '0 6px',
          minWidth: 0,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: fullScreen ? 10 : 9 }}>
          <span
            style={{
              ...(isTheme4 && v
                ? { background: v.reflectionBadgeBg, boxShadow: v.reflectionBadgeShadow }
                : { backgroundColor: v ? v.reflectionBadgeBg : palette.badgeBg }),
              border: `1px solid ${v ? v.reflectionBadgeBorder : palette.nextBorderColor}`,
              color: v ? v.reflectionBadgeText : palette.accentColor,
              padding: fullScreen ? '3px 12px' : '2px 10px',
              borderRadius: isTheme4 ? 9999 : reflBadgeRadius,
              fontSize: fullScreen ? 11 : 10,
              fontWeight: 700,
              letterSpacing: isEn ? '0.06em' : '0.02em',
              textTransform: isEn ? 'uppercase' : 'none',
              whiteSpace: 'nowrap',
            }}
          >
            {isEn
              ? activeReminder.category === 'quran'
                ? 'Quranic Verse'
                : 'Prophetic Hadith'
              : activeReminder.category === 'quran'
              ? 'क़ुरआन की आयत'
              : 'हदीस-ए-नबवी ﷺ'}
          </span>
          <span style={{ color: v ? v.accentGold : palette.accentColor, fontSize: fullScreen ? 12.5 : 10.5, fontWeight: 700, letterSpacing: '0.03em' }}>
            {isEn
              ? activeReminder.category === 'quran'
                ? 'QURAN'
                : 'HADITH'
              : activeReminder.category === 'quran'
              ? 'क़ुरआन-ए-करीम'
              : 'हदीस शरीफ़'}
          </span>
        </div>
        <div
          dir="rtl"
          lang="ar"
          style={{
            fontFamily: "'Amiri', serif",
            color: v ? v.accentGold : palette.accentColor,
            fontSize: fullScreen ? 29 : 21,
            lineHeight: 1.42,
            fontWeight: 700,
            textShadow: reflTextShadow,
          }}
        >
          {activeReminder.arabic}
        </div>
        {isEn ? (
          <p
            style={{
              margin: fullScreen ? '12px 0 0' : '8px 0 0',
              fontSize: fullScreen ? 16 : 13.5,
              lineHeight: 1.36,
              fontWeight: 600,
              color: v ? v.textMain : '#FFFFFF',
              textShadow: reflBodyShadow,
              maxWidth: 460,
            }}
          >
            “{activeReminder.english}”
          </p>
        ) : (
          <p
            style={{
              margin: fullScreen ? '12px 0 0' : '8px 0 0',
              fontSize: fullScreen ? 18 : 14.5,
              lineHeight: 1.38,
              fontWeight: 700,
              color: v ? v.textMain : '#FFFFFF',
              textShadow: reflBodyShadow,
              maxWidth: 460,
            }}
          >
            {activeReminder.hindi}
          </p>
        )}
        {fullScreen && isEn && activeReminder.reference && (
          <span
            style={{
              marginTop: 10,
              fontSize: 11,
              fontWeight: 600,
              color: v ? v.accentGold : palette.accentColor,
              opacity: 0.9,
              letterSpacing: '0.04em',
            }}
          >
            — {activeReminder.reference}
          </span>
        )}
      </div>
    );
  };

  const resolvedOuterBorder = v
    ? isProhibited
      ? v.prohibitedBorder
      : isPrayerChange
      ? v.alertBorder
      : v.surfaceBorder
    : accentBorder;
  const resolvedOuterShadow = v
    ? isProhibited
      ? v.prohibitedShadow
      : isPrayerChange
      ? v.alertShadow
      : v.cardShadow
    : `0 0 32px ${accentGlow}, inset 0 1px 0 rgba(255, 255, 255, 0.26), inset 0 0 16px ${accentGlow}`;
  const resolvedGlowStop0 = v
    ? isProhibited
      ? v.prohibitedAccent
      : isPrayerChange
      ? v.accentGold
      : v.glowPrimary
    : isProhibited
    ? '#FB7185'
    : isPrayerChange
    ? '#FACC15'
    : palette.accentColor;
  const resolvedGlowStop1 = v ? v.glowSecondary : palette.nextBorderColor;

  const isTvWebView = isAndroidTvWebViewRuntime();
  const cardElement = (
    <div
      className={className}
      data-ambient-theme={v ? v.themeId : theme.id}
      data-ambient-theme-family={v ? v.family : 'theme-1'}
      data-ambient-is-light={v?.isLight ? 'true' : 'false'}
      data-ambient-mode={notificationMode}
      style={{
        width: '100%',
        height: cardHeight,
        borderRadius: v ? v.outerRadiusPx : 20,
        backgroundColor: v
          ? v.surfaceBg
          : `rgba(${palette.cardRgb}, ${isTvWebView ? Math.min(0.9, bgAlpha + 0.14) : bgAlpha})`,
        backgroundImage: v
          ? v.surfaceGradient
          : isMosqueGlass
          ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.14) 0%, rgba(255, 255, 255, 0.03) 44%, rgba(255, 255, 255, 0) 100%)'
          : 'linear-gradient(155deg, rgba(255, 255, 255, 0.10) 0%, rgba(255, 255, 255, 0.02) 44%, rgba(255, 255, 255, 0) 100%)',
        border: `1.5px solid ${resolvedOuterBorder}`,
        boxShadow: resolvedOuterShadow,
        ...(isTvWebView
          ? {}
          : {
              backdropFilter: v ? v.backdropFilter : 'blur(26px) saturate(185%) brightness(1.04)',
              WebkitBackdropFilter: v ? v.backdropFilter : 'blur(26px) saturate(185%) brightness(1.04)',
            }),
        padding: fullScreen ? '18px 20px' : '12px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: fullScreen ? 18 : 14,
        position: 'relative',
        overflow: 'hidden',
        boxSizing: 'border-box',
        color: v ? v.textMain : '#FFFFFF',
        fontFamily: "'Noto Sans Devanagari', system-ui, -apple-system, sans-serif",
      }}
    >
      {/* Procedural Ambient Glow (with Islamic Geometric Filigree on Theme-1 & Electric Purple) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 924 210"
        preserveAspectRatio="none"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      >
        <defs>
          <radialGradient id={glowId} cx="10%" cy="50%" r="48%">
            <stop offset="0%" stopColor={resolvedGlowStop0} stopOpacity={v?.isLight ? '0.10' : '0.18'} />
            <stop offset="65%" stopColor={resolvedGlowStop1} stopOpacity={v?.isLight ? '0.03' : '0.06'} />
            <stop offset="100%" stopColor={resolvedGlowStop1} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x="0" y="0" width="924" height="210" fill={`url(#${glowId})`} />
        {(!isThemedModern || v?.showGeometricFiligree) && (
          <>
            <path
              d="M 14 26 Q 14 10 30 10 L 894 10 Q 910 10 910 26"
              stroke={
                v
                  ? isProhibited
                    ? v.prohibitedAccent
                    : isPrayerChange
                    ? v.accentGold
                    : v.glowSecondary
                  : isProhibited
                  ? '#FDA4AF'
                  : isPrayerChange
                  ? '#FDE047'
                  : palette.accentColor
              }
              strokeOpacity="0.28"
              strokeWidth="1"
              fill="none"
            />
            <path
              d="M 14 184 Q 14 200 30 200 L 894 200 Q 910 200 910 184"
              stroke={
                v
                  ? isProhibited
                    ? v.prohibitedAccent
                    : isPrayerChange
                    ? v.accentGold
                    : v.glowSecondary
                  : isProhibited
                  ? '#FDA4AF'
                  : isPrayerChange
                  ? '#FDE047'
                  : palette.accentColor
              }
              strokeOpacity="0.28"
              strokeWidth="1"
              fill="none"
            />
          </>
        )}
      </svg>

      {/* Left Side: Circular Analog Clock (Apple Watch Dial for Theme-3; Pack Analog Clock for Theme-1 & Theme-2) */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: fullScreen ? 232 : isTheme3 ? 192 : 200,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: fullScreen ? 10 : 0,
          flexShrink: 0,
          borderRight: isTheme3 ? 'none' : `1px solid ${v ? v.dividerColor : palette.borderColor}`,
          paddingRight: fullScreen ? 16 : isTheme3 ? 6 : 14,
          boxSizing: 'border-box',
        }}
      >
        {v?.useAppleWatchDial ? (
          <AppleLiquidWatchDial
            date={date}
            dialStyle={appleDialStyle}
            size={fullScreen ? 204 : 172}
            animateSweep
          />
        ) : (
          <AnalogClock date={date} size={clockSize} language={language} />
        )}
        {fullScreen && (
          <div
            style={{
              fontSize: 18,
              fontWeight: 800,
              color: v ? v.textMain : '#FFFFFF',
              fontVariantNumeric: 'tabular-nums',
              letterSpacing: '0.03em',
              backgroundColor: v ? v.controlBg : palette.badgeBg,
              border: `1px solid ${v ? v.controlBorder : palette.borderColor}`,
              padding: '3px 14px',
              borderRadius: 9,
            }}
          >
            {date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
          </div>
        )}
      </div>

      {/* Theme-3 signature subtle vertical gradient divider line */}
      {isTheme3 && v && (
        <div
          aria-hidden="true"
          style={{
            position: 'relative',
            zIndex: 10,
            width: 1,
            height: fullScreen ? 240 : 142,
            opacity: 0.36,
            background: `linear-gradient(180deg, transparent 0%, ${v.dividerColor} 28%, ${v.dividerColor} 72%, transparent 100%)`,
            flexShrink: 0,
            borderRadius: 9999,
          }}
        />
      )}

      {/* Center: Qur'anic Verse / Hadith Reflection OR Prominent Prayer Change / Prohibited Notification */}
      {renderCenterPanel()}

      {/* Right Side: Next Prayer Adhan/Jamaat Countdown cycling with Jumuah Times */}
      <div
        style={{
          position: 'relative',
          zIndex: 10,
          width: fullScreen ? 248 : 238,
          height: '100%',
          borderRadius: v ? v.innerRadiusPx : 16,
          backgroundColor: v ? v.rightPanelBg : `rgba(${palette.nextCardRgb}, ${nextAlpha})`,
          backgroundImage: v
            ? v.rightPanelGradient
            : isMosqueGlass
            ? 'linear-gradient(155deg, rgba(255, 255, 255, 0.16) 0%, rgba(255, 255, 255, 0.03) 46%, rgba(255, 255, 255, 0) 100%)'
            : 'linear-gradient(155deg, rgba(255, 255, 255, 0.11) 0%, rgba(255, 255, 255, 0.02) 46%, rgba(255, 255, 255, 0) 100%)',
          border: `1px solid ${v ? v.rightPanelBorder : palette.nextBorderColor}`,
          boxShadow: v
            ? v.rightPanelShadow
            : `0 0 28px ${palette.nextRingColor}, inset 0 1px 0 rgba(255, 255, 255, 0.30), inset 0 0 14px ${palette.nextRingColor}`,
          ...(isTvWebView || v
            ? {}
            : {
                backdropFilter: 'blur(32px) saturate(195%) brightness(1.06)',
                WebkitBackdropFilter: 'blur(32px) saturate(195%) brightness(1.06)',
              }),
          padding: fullScreen ? '14px 14px' : '10px 14px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          textAlign: 'center',
          flexShrink: 0,
          boxSizing: 'border-box',
          overflow: 'hidden',
        }}
      >
        <div style={{ position: 'relative', flex: 1, width: '100%' }}>
          {rightPanelMode === 'next_prayer' ? (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span
                style={{
                  ...(isTheme4 && v
                    ? { background: v.rightBadgeBg, boxShadow: v.rightBadgeShadow }
                    : { backgroundColor: v ? v.rightBadgeBg : palette.badgeBg }),
                  border: `1px solid ${v ? v.rightBadgeBorder : palette.nextBorderColor}`,
                  color: v ? v.rightBadgeText : '#FFFFFF',
                  padding: '3px 11px',
                  borderRadius: isTheme3 || isTheme4 ? 9999 : 6,
                  fontSize: 10.5,
                  fontWeight: 800,
                  textTransform: isEn ? 'uppercase' : 'none',
                  letterSpacing: isEn ? '0.08em' : '0.02em',
                }}
              >
                {isEn
                  ? `NEXT ${nextEventType === 'ATHAN' ? 'ADHAN' : "JAMA'AT"}`
                  : nextEventType === 'ATHAN'
                  ? 'अगली अज़ान'
                  : 'अगली जमात'}
              </span>
              <div style={{ marginTop: fullScreen ? 12 : 6, display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span
                  style={{
                    fontSize: fullScreen ? 22 : 19,
                    fontWeight: 800,
                    color: v ? (isTheme3 ? v.accentGold : v.textMain) : '#FFFFFF',
                    lineHeight: 1,
                  }}
                >
                  {nextPrayerName}
                </span>
                <span
                  style={{
                    color: v ? (isTheme3 ? v.textMain : v.accentGold) : palette.accentColor,
                    fontSize: fullScreen ? 13.5 : 12.5,
                    fontWeight: 700,
                    lineHeight: 1,
                  }}
                >
                  • {nextEventLabel} {nextEventTime} {isEn ? nextEventPeriod : format12hPeriodForHi(nextEventTime, nextEventPeriod)}
                </span>
              </div>
              <div
                style={{
                  marginTop: fullScreen ? 14 : 8,
                  fontSize: fullScreen ? 40 : 36,
                  fontWeight: 800,
                  color: v ? v.accentGold : '#FFFFFF',
                  fontVariantNumeric: 'tabular-nums',
                  lineHeight: 1,
                  letterSpacing: '-0.02em',
                  textShadow: v ? (v.isLight ? 'none' : '0 3px 12px rgba(0,0,0,0.44)') : '0 3px 10px rgba(0,0,0,0.5)',
                }}
              >
                {nextCountdownText}
              </div>
            </div>
          ) : (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
              <span
                style={{
                  ...(isTheme4 && v
                    ? { background: v.rightBadgeBg, boxShadow: v.rightBadgeShadow }
                    : { backgroundColor: v ? v.rightBadgeBg : palette.badgeBg }),
                  border: `1px solid ${v ? v.rightBadgeBorder : palette.nextBorderColor}`,
                  color: v ? v.rightBadgeText : '#FFFFFF',
                  padding: '3px 11px',
                  borderRadius: isTheme3 || isTheme4 ? 9999 : 6,
                  fontSize: 10.5,
                  fontWeight: 800,
                  textTransform: isEn ? 'uppercase' : 'none',
                  letterSpacing: isEn ? '0.08em' : '0.02em',
                }}
              >
                {isEn ? 'JUMU‘AH' : 'जुमा मुबारक'}
              </span>
              <div style={{ marginTop: 12, width: '100%', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, alignItems: 'center' }}>
                <div
                  style={{
                    borderRadius: v ? Math.max(10, v.innerRadiusPx - 2) : 12,
                    backgroundColor: v ? v.subBoxBg : palette.badgeBg,
                    border: `1px solid ${v ? v.subBoxBorder : palette.borderColor}`,
                    padding: '8px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 10.5, fontWeight: 600, color: v ? v.textMuted : '#cbd5e1' }}>{isEn ? 'ADHAN' : 'अज़ान'}</span>
                  <div style={{ fontSize: 20, fontWeight: 800, color: v ? v.textMain : '#FFFFFF', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2, marginTop: 2 }}>
                    {jumahAdhanTime}
                    <span style={{ fontSize: 9.5, marginLeft: 2, fontWeight: 500, color: v ? v.textMuted : '#94a3b8' }}>
                      {isEn ? jumahAdhanPeriod : format12hPeriodForHi(jumahAdhanTime, jumahAdhanPeriod)}
                    </span>
                  </div>
                </div>
                <div
                  style={{
                    borderRadius: v ? Math.max(10, v.innerRadiusPx - 2) : 12,
                    backgroundColor: v ? v.subBoxBg : palette.badgeBg,
                    border: `1px solid ${v ? v.subBoxHighlightBorder : palette.nextBorderColor}`,
                    padding: '8px 6px',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                  }}
                >
                  <span style={{ fontSize: 10.5, fontWeight: 700, color: v ? v.accentGold : palette.accentColor }}>{isEn ? 'JAMA‘AT' : 'जमात'}</span>
                  <div style={{ fontSize: 20, fontWeight: 800, color: v ? v.accentGold : palette.accentColor, fontVariantNumeric: 'tabular-nums', lineHeight: 1.2, marginTop: 2 }}>
                    {jumahJamaatTime}
                    <span style={{ fontSize: 9.5, marginLeft: 2, fontWeight: 500, color: v ? v.textMuted : 'rgba(255,255,255,0.85)' }}>
                      {isEn ? jumahJamaatPeriod : format12hPeriodForHi(jumahJamaatTime, jumahJamaatPeriod)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div
          style={{
            position: 'relative',
            zIndex: 10,
            paddingTop: 8,
            borderTop: `1px solid ${v ? v.dividerColor : palette.borderColor}`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: 8,
            width: '100%',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              onClick={() => selectRightPanelMode('next_prayer')}
              aria-label={isEn ? 'Show Next Prayer' : 'अगली नमाज़ दिखाएँ'}
              style={{
                height: 6,
                width: rightPanelMode === 'next_prayer' ? 20 : 8,
                borderRadius: 9999,
                border: 'none',
                backgroundColor:
                  rightPanelMode === 'next_prayer'
                    ? v
                      ? v.rightPanelBorder
                      : palette.nextBorderColor
                    : v
                    ? v.dotInactiveBg
                    : 'rgba(255,255,255,0.35)',
                cursor: 'pointer',
                padding: 0,
              }}
            />
            <button
              type="button"
              onClick={() => selectRightPanelMode('jumuah')}
              aria-label={isEn ? 'Show Jumuah Times' : 'जुमा का वक़्त दिखाएँ'}
              style={{
                height: 6,
                width: rightPanelMode === 'jumuah' ? 20 : 8,
                borderRadius: 9999,
                border: 'none',
                backgroundColor:
                  rightPanelMode === 'jumuah'
                    ? v
                      ? v.rightPanelBorder
                      : palette.nextBorderColor
                    : v
                    ? v.dotInactiveBg
                    : 'rgba(255,255,255,0.35)',
                cursor: 'pointer',
                padding: 0,
              }}
            />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            {onNext && notificationMode === 'reflection' && (
              <button
                type="button"
                data-testid="ambient-next-btn"
                onClick={onNext}
                style={{
                  padding: '3px 9px',
                  borderRadius: isTheme3 || isTheme4 ? 9999 : 6,
                  backgroundColor: v ? v.controlBg : palette.badgeBg,
                  color: v ? v.textMain : '#FFFFFF',
                  fontSize: 10.5,
                  fontWeight: 600,
                  border: `1px solid ${v ? v.controlBorder : palette.borderColor}`,
                  cursor: 'pointer',
                }}
              >
                {isEn ? 'Next ↻' : 'अगला ↻'}
              </button>
            )}
            {onClose && (
              <button
                type="button"
                data-testid="ambient-close-btn"
                onClick={onClose}
                style={{
                  padding: '3px 9px',
                  borderRadius: isTheme3 || isTheme4 ? 9999 : 6,
                  backgroundColor: v ? v.controlBg : palette.badgeBg,
                  color: v ? v.textMuted : '#cbd5e1',
                  fontSize: 10.5,
                  fontWeight: 600,
                  border: `1px solid ${v ? v.controlBorder : palette.borderColor}`,
                  cursor: 'pointer',
                }}
              >
                {isEn ? 'Clock' : 'घड़ी'}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );

  if (fullScreen) {
    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: '100%',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          gap: 10,
          padding: '16px 20px 14px',
          boxSizing: 'border-box',
          background: `radial-gradient(circle at 50% 48%, rgba(${palette.cardRgb}, 0.42) 0%, rgba(2, 6, 16, 0.72) 100%)`,
          color: '#FFFFFF',
          fontFamily: "'Noto Sans Devanagari', system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top Masjid Header Bar */}
        <div
          style={{
            position: 'relative',
            zIndex: 20,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: 46,
            flexShrink: 0,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <div style={{ fontSize: 19, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.15 }}>
              {masjidName}
            </div>
            {(gregorianDate || hijriDate) && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, marginTop: 2 }}>
                {gregorianDate && <span style={{ color: '#CFD8D3', fontWeight: 600 }}>{gregorianDate}</span>}
                {hijriDate && <span data-tv-hijri-accent="true" style={{ color: palette.accentColor, fontWeight: 600 }}>{hijriDate}</span>}
              </div>
            )}
          </div>

          <div
            style={{
              padding: '5px 14px',
              borderRadius: 9,
              backgroundColor: isProhibited
                ? 'rgba(159, 18, 57, 0.52)'
                : isPrayerChange
                ? 'rgba(161, 98, 7, 0.52)'
                : palette.badgeBg,
              border: `1px solid ${accentBorder}`,
              color: isProhibited ? '#FECDD3' : isPrayerChange ? '#FEF08A' : palette.accentColor,
              fontSize: 11.5,
              fontWeight: 800,
              letterSpacing: '0.07em',
              textTransform: 'uppercase',
            }}
          >
            {isProhibited
              ? '⛔ Prohibited Time Alert'
              : isPrayerChange
              ? '🔔 Prayer Timing Update'
              : '✨ Ambient Reflection'}
          </div>
        </div>

        {/* Centerpiece Ambient Card */}
        <div style={{ position: 'relative', zIndex: 20, width: '100%', flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {cardElement}
        </div>

        {/* Subtle Bottom Footer Hint */}
        <div
          style={{
            position: 'relative',
            zIndex: 20,
            height: 24,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            fontSize: 11.5,
            color: '#CBD5E1',
            padding: '0 4px',
            flexShrink: 0,
          }}
        >
          <span>
            {isProhibited
              ? 'Repeats 12s every 1 min until prohibited period ends'
              : isPrayerChange
              ? 'Starts after 5 min • Repeats every 2 min (15s) • Auto-expires before prayer time'
              : 'Press Clock or Back to return to prayer timetable'}
          </span>
          <span style={{ color: palette.accentColor, fontWeight: 700 }}>{theme.label}</span>
        </div>
      </div>
    );
  }

  if (!withBackdrop) return cardElement;

  return (
    <div
      style={{
        position: 'relative',
        width: 960,
        height: 540,
        overflow: 'hidden',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '16px 18px',
        boxSizing: 'border-box',
        background: `linear-gradient(180deg, ${theme.skyStops.join(', ')})`,
      }}
    >
      <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, ${theme.skyStops.join(', ')})` }} aria-hidden="true" />
      <div style={{ position: 'absolute', inset: 0, background: theme.overlayGradient, pointerEvents: 'none' }} aria-hidden="true" />
      <div style={{ position: 'relative', zIndex: 20, width: '100%' }}>{cardElement}</div>
    </div>
  );
}

export function AmbientCardPage(props: Omit<AmbientCardProps, 'withBackdrop'>) {
  return <AmbientCard {...props} withBackdrop />;
}


