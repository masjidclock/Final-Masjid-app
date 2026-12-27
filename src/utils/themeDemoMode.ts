import {
  TV_THEME_SUBMENUS,
  type TvThemeId,
  type TvThemeSubmenuId,
} from './tvThemes';

export type ThemeDemoScreen = 'main' | 'countdown' | 'active';
export type ThemeDemoScope = 'all' | 'single' | TvThemeSubmenuId;

export const THEME_DEMO_SCREENS: readonly ThemeDemoScreen[] = [
  'main',
  'countdown',
  'active',
];

export const THEME_DEMO_STEP_INTERVAL_MS = 4500;

export interface ThemeDemoEntry {
  themeId: TvThemeId;
  themeName: string;
  themeNameHi: string;
  submenuId: TvThemeSubmenuId;
  submenuLabel: string;
}

export interface ThemeDemoState {
  active: boolean;
  autoPlaying: boolean;
  scope: ThemeDemoScope;
  entries: ThemeDemoEntry[];
  index: number;
  screen: ThemeDemoScreen;
  originalThemeId: TvThemeId;
  originalMode: number;
}

/**
 * Builds an ordered list of theme demo entries from all theme submenus,
 * a single submenu, or a single theme ('single') so Main -> Countdown -> Active Namaz
 * loops strictly within that theme.
 */
export function buildThemeDemoEntries(
  scope: ThemeDemoScope = 'all',
  singleThemeId?: TvThemeId
): ThemeDemoEntry[] {
  const out: ThemeDemoEntry[] = [];
  for (const submenu of TV_THEME_SUBMENUS) {
    if (scope !== 'all' && scope !== 'single' && submenu.id !== scope) continue;
    for (const theme of submenu.themes) {
      if (scope === 'single' && singleThemeId && theme.id !== singleThemeId) continue;
      out.push({
        themeId: theme.id,
        themeName: theme.name,
        themeNameHi: theme.nameHi,
        submenuId: submenu.id,
        submenuLabel: submenu.label,
      });
    }
  }
  return out;
}

/** Maps a demo screen selector to the matching TvSimulator operational mode. */
export function getThemeDemoScreenMode(screen: ThemeDemoScreen): number {
  switch (screen) {
    case 'countdown':
      return 1;
    case 'active':
      return 2;
    case 'main':
    default:
      return 0;
  }
}

export function getThemeDemoScreenLabel(
  screen: ThemeDemoScreen,
  isHi: boolean = false
): string {
  switch (screen) {
    case 'countdown':
      return isHi ? 'काउंटडाउन' : 'Countdown';
    case 'active':
      return isHi ? 'एक्टिव नमाज़' : 'Active Namaz';
    case 'main':
    default:
      return isHi ? 'मेन' : 'Main';
  }
}

export function startThemeDemoState(params: {
  startThemeId: TvThemeId;
  startScreen: ThemeDemoScreen;
  autoPlaying: boolean;
  originalThemeId: TvThemeId;
  originalMode: number;
  scope?: ThemeDemoScope;
}): ThemeDemoState {
  const resolvedScope: ThemeDemoScope = params.scope ?? 'all';
  const entries = buildThemeDemoEntries(resolvedScope, params.startThemeId);
  const startIdx = entries.findIndex((e) => e.themeId === params.startThemeId);
  return {
    active: entries.length > 0,
    autoPlaying: params.autoPlaying,
    scope: resolvedScope,
    entries,
    index: startIdx >= 0 ? startIdx : 0,
    screen: params.startScreen,
    originalThemeId: params.originalThemeId,
    originalMode: params.originalMode,
  };
}

/**
 * Switches an active demo between single-theme looping ('single') and multi-theme tour ('all' or submenu)
 * while preserving the currently previewed theme and screen.
 */
export function switchThemeDemoScope(
  state: ThemeDemoState,
  nextScope: ThemeDemoScope
): ThemeDemoState {
  const current = getActiveThemeDemoEntry(state);
  const anchorThemeId = current?.themeId ?? state.originalThemeId;
  const entries = buildThemeDemoEntries(nextScope, anchorThemeId);
  if (entries.length === 0) return state;
  const nextIdx = entries.findIndex((e) => e.themeId === anchorThemeId);
  return {
    ...state,
    scope: nextScope,
    entries,
    index: nextIdx >= 0 ? nextIdx : 0,
  };
}

export function isSingleThemeDemo(
  state: ThemeDemoState | null | undefined
): boolean {
  return Boolean(state?.active && state.scope === 'single');
}

/**
 * Steps through Main -> Countdown -> Active Namaz -> (next theme) Main,
 * wrapping seamlessly at both ends (and looping the same theme when scope === 'single').
 */
export function advanceThemeDemoStep(
  state: ThemeDemoState,
  direction: 1 | -1
): ThemeDemoState {
  const totalThemes = state.entries.length;
  if (totalThemes === 0) return state;

  const screenIdx = THEME_DEMO_SCREENS.indexOf(state.screen);
  const nextScreenIdx = screenIdx + direction;

  if (nextScreenIdx >= 0 && nextScreenIdx < THEME_DEMO_SCREENS.length) {
    return {
      ...state,
      screen: THEME_DEMO_SCREENS[nextScreenIdx],
    };
  }

  if (direction === 1) {
    return {
      ...state,
      index: (state.index + 1) % totalThemes,
      screen: THEME_DEMO_SCREENS[0],
    };
  }

  return {
    ...state,
    index: (state.index - 1 + totalThemes) % totalThemes,
    screen: THEME_DEMO_SCREENS[THEME_DEMO_SCREENS.length - 1],
  };
}

/** Jumps directly to the next or previous theme while preserving the current screen. */
export function advanceThemeDemoTheme(
  state: ThemeDemoState,
  direction: 1 | -1
): ThemeDemoState {
  const totalThemes = state.entries.length;
  if (totalThemes === 0) return state;
  return {
    ...state,
    index: (state.index + direction + totalThemes) % totalThemes,
  };
}

/** Jumps to a specific screen (Main, Countdown, or Active Namaz) for the current theme. */
export function jumpThemeDemoScreen(
  state: ThemeDemoState,
  screen: ThemeDemoScreen
): ThemeDemoState {
  return {
    ...state,
    screen,
  };
}

export function getActiveThemeDemoEntry(
  state: ThemeDemoState | null | undefined
): ThemeDemoEntry | null {
  if (!state || !state.active || state.entries.length === 0) return null;
  const safeIdx =
    ((state.index % state.entries.length) + state.entries.length) %
    state.entries.length;
  return state.entries[safeIdx] ?? null;
}

export function formatThemeDemoCounter(state: ThemeDemoState): string {
  if (state.entries.length === 0) return '0 / 0';
  if (state.scope === 'single') {
    const screenIdx = THEME_DEMO_SCREENS.indexOf(state.screen);
    const safeScreenIdx = screenIdx >= 0 ? screenIdx : 0;
    return `${safeScreenIdx + 1} / ${THEME_DEMO_SCREENS.length}`;
  }
  const safeIdx =
    ((state.index % state.entries.length) + state.entries.length) %
    state.entries.length;
  return `${safeIdx + 1} / ${state.entries.length}`;
}
