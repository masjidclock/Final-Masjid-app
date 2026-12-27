export type DynamicBgMode =
  | 'auto'
  | 'masjid_horizon'
  | 'presentation'
  | 'classic'
  | 'midnight'
  | 'fajr'
  | 'dhuhr'
  | 'asr'
  | 'maghrib'
  | 'emerald'
  | 'obsidian'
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
  | 'hig_contrast_dark'
  | 'isha'
  | 'jumuah'
  | 'ramadan'
  | 'eid_fitr'
  | 'eid_adha';

export interface ParticlePalette {
  bokehCore: string;
  bokehRim: string;
  bokehGlow: string;
  accentBokehCore: string;
  accentBokehRim: string;
  dustCore: string;
  dustGlow: string;
}

export interface CardThemePalette {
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
}
