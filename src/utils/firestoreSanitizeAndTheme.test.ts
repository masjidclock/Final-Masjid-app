import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  clone,
  defaultConfig,
  serializeConfigToRawSchema,
  parseRawSchemaToConfig,
  stripUndefinedDeep,
  saveLocalTvThemePreference,
  loadLocalTvThemePreference,
  clearLocalTvThemePreference,
  saveConfigToStorage,
  getLocalConfigUpdatedAt,
} from './prayerLogic';
import {
  DEFAULT_TV_THEME_OPTIONS,
  reconcileRemoteTvTheme,
  hasExplicitTvThemeInRawSchema,
  getTvThemeById,
  resolveSpecialPagesThemeConfig,
} from './tvThemes';

function assertNoUndefinedDeep(value: unknown, trail: string = 'root'): void {
  assert.notEqual(value, undefined, `Unexpected undefined value at ${trail}`);
  if (value === null || typeof value !== 'object') return;
  if (Array.isArray(value)) {
    value.forEach((item, idx) => assertNoUndefinedDeep(item, `${trail}[${idx}]`));
    return;
  }
  for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
    assert.notEqual(v, undefined, `Unsupported Firestore undefined field found at ${trail}.${k}`);
    assertNoUndefinedDeep(v, `${trail}.${k}`);
  }
}

test('serializeConfigToRawSchema never emits undefined fields (including ui.presentationMeta & ui.lang)', () => {
  const cfg = clone(defaultConfig);
  delete (cfg as any).presentationMeta;
  delete (cfg as any).language;
  cfg.tvTheme = 'classic';

  const raw = serializeConfigToRawSchema(cfg);
  assertNoUndefinedDeep(raw, 'raw');
  assert.equal('presentationMeta' in raw.ui, false, 'ui.presentationMeta must be omitted when undefined');
  assert.equal('presentationMeta' in raw, false, 'top-level presentationMeta must be omitted when undefined');
  assert.equal('lang' in raw.ui, false, 'ui.lang must be omitted when undefined');
  assert.equal('lang' in raw, false, 'top-level lang must be omitted when undefined');
  assert.equal(raw.ui.tvTheme, 'classic');

  const roundTripped = parseRawSchemaToConfig(raw);
  assert.equal(roundTripped.tvTheme, 'classic', 'Classic Dust theme must survive compact schema round-trip');
  assert.equal(getTvThemeById(roundTripped.tvTheme).name, 'Classic Dust');
  assert.deepEqual(resolveSpecialPagesThemeConfig(getTvThemeById('classic')), {
    countdownStyle: 'gold-dust',
    activeNamazStyle: 'gold-dust',
    specialPagesPackThemeId: null,
    useLegacyPhotoBackdrops: true,
  });
});

test('stripUndefinedDeep removes nested undefined properties while preserving valid values and class sentinels', () => {
  class FakeFieldValueSentinel {
    readonly _methodName = 'serverTimestamp';
  }
  const sentinel = new FakeFieldValueSentinel();
  const date = new Date('2026-12-07T12:00:00Z');

  const input = {
    a: 0,
    b: false,
    c: '',
    d: null,
    e: undefined,
    nested: {
      presentationMeta: undefined,
      keep: 'classic',
      arr: [1, undefined, { x: undefined, y: 'ok' }],
    },
    updatedAt: sentinel,
    when: date,
  };

  const cleaned = stripUndefinedDeep(input) as Record<string, any>;
  assertNoUndefinedDeep(cleaned, 'cleaned');
  assert.equal(cleaned.a, 0);
  assert.equal(cleaned.b, false);
  assert.equal(cleaned.c, '');
  assert.equal(cleaned.d, null);
  assert.equal('e' in cleaned, false);
  assert.equal('presentationMeta' in cleaned.nested, false);
  assert.deepEqual(cleaned.nested.arr, [1, { y: 'ok' }]);
  assert.equal(cleaned.updatedAt, sentinel, 'Class sentinels like serverTimestamp() must be preserved by reference');
  assert.equal(cleaned.when, date, 'Date instances must be preserved by reference');
});

test('firebase.ts sanitizes Firestore payloads with stripUndefinedDeep before updateDoc/setDoc', () => {
  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  assert.ok(
    firebaseSrc.includes('payload: stripUndefinedDeep(sanitizedPayload)'),
    'buildSanitizedFirestoreMasjidFields must sanitize payload with stripUndefinedDeep'
  );
  assert.ok(
    firebaseSrc.includes('const deckManifestFields = stripUndefinedDeep({'),
    'saveMasjidPresentationToFirestore must sanitize deckManifestFields with stripUndefinedDeep'
  );
});

test('reconcileRemoteTvTheme keeps Classic Dust selected on Android TV APK across stale snapshots, clock skew, and Mobile Admin prayer edits', () => {
  const localClassic = {
    tvTheme: 'classic' as const,
    tvThemeOptions: { ...DEFAULT_TV_THEME_OPTIONS, autoTimeTheme: false },
    updatedAt: 1_700_000_000_000,
  };

  // 1. Local-only TV APK (!canSyncTvToCloud) after reboot/hydration when Firestore still has gold-dust
  const r1 = reconcileRemoteTvTheme({
    remoteTheme: 'gold-dust',
    remoteOptions: DEFAULT_TV_THEME_OPTIONS,
    remoteUpdatedAt: 1_700_000_060_000, // Server clock ahead / newer Mobile Admin prayer-time save
    previousRemoteTheme: null,
    localOverride: localClassic,
    canSyncTvToCloud: false,
  });
  assert.equal(r1.tvTheme, 'classic');
  assert.equal(r1.keepLocalOverride, true);

  // 2. Local-only TV APK when Mobile Admin saves a prayer time (remote theme stays gold-dust)
  const r2 = reconcileRemoteTvTheme({
    remoteTheme: 'gold-dust',
    remoteOptions: DEFAULT_TV_THEME_OPTIONS,
    remoteUpdatedAt: 1_700_000_120_000,
    previousRemoteTheme: 'gold-dust',
    localOverride: localClassic,
    canSyncTvToCloud: false,
  });
  assert.equal(r2.tvTheme, 'classic');
  assert.equal(r2.keepLocalOverride, true);

  // 3. Local-only TV APK when another admin explicitly changes cloud theme from gold-dust -> emerald afterwards
  const r3 = reconcileRemoteTvTheme({
    remoteTheme: 'emerald',
    remoteOptions: DEFAULT_TV_THEME_OPTIONS,
    remoteUpdatedAt: 1_700_000_180_000,
    previousRemoteTheme: 'gold-dust',
    localOverride: localClassic,
    canSyncTvToCloud: false,
  });
  assert.equal(r3.tvTheme, 'emerald');
  assert.equal(r3.keepLocalOverride, false);

  // 4. Signed-in TV (canSyncTvToCloud: true): stale in-flight snapshot arriving 500ms after selecting Classic Dust
  const r4 = reconcileRemoteTvTheme({
    remoteTheme: 'gold-dust',
    remoteOptions: DEFAULT_TV_THEME_OPTIONS,
    remoteUpdatedAt: 1_700_000_002_000, // slight server clock skew ahead of local TV clock
    previousRemoteTheme: 'gold-dust',
    localOverride: localClassic,
    canSyncTvToCloud: true,
    nowMs: 1_700_000_000_500,
  });
  assert.equal(r4.tvTheme, 'classic');
  assert.equal(r4.keepLocalOverride, true);

  // 5. Signed-in TV converges cleanly once Firestore confirms Classic Dust
  const r5 = reconcileRemoteTvTheme({
    remoteTheme: 'classic',
    remoteOptions: { ...DEFAULT_TV_THEME_OPTIONS, autoTimeTheme: false },
    remoteUpdatedAt: 1_700_000_003_000,
    previousRemoteTheme: 'gold-dust',
    localOverride: localClassic,
    canSyncTvToCloud: true,
    nowMs: 1_700_000_003_500,
  });
  assert.equal(r5.tvTheme, 'classic');
  assert.equal(r5.keepLocalOverride, false);
});

test('local TV theme preference & edit timestamp survive AndroidStorage bridge persistence even if WebView localStorage is cleared', () => {
  const localMap = new Map<string, string>();
  const androidMap = new Map<string, string>();
  const prevWindow = (globalThis as any).window;
  const prevLocalStorage = (globalThis as any).localStorage;

  try {
    const fakeLocalStorage = {
      getItem: (k: string) => (localMap.has(k) ? localMap.get(k)! : null),
      setItem: (k: string, v: string) => {
        localMap.set(k, String(v));
      },
      removeItem: (k: string) => {
        localMap.delete(k);
      },
    };
    (globalThis as any).localStorage = fakeLocalStorage;
    (globalThis as any).window = {
      localStorage: fakeLocalStorage,
      AndroidStorage: {
        getItem: (k: string) => (androidMap.has(k) ? androidMap.get(k)! : null),
        setItem: (k: string, v: string) => {
          androidMap.set(k, String(v));
        },
        saveConfig: (v: string) => {
          androidMap.set('__cfg__', String(v));
        },
        getConfig: () => androidMap.get('__cfg__') || null,
      },
    };

    const cfg = clone(defaultConfig);
    cfg.tvTheme = 'classic';
    saveConfigToStorage(cfg, false, { masjidId: 'default', markLocalEdit: true, skipNativeScheduleSync: true });
    saveLocalTvThemePreference('default', 'classic', { ...DEFAULT_TV_THEME_OPTIONS, autoTimeTheme: false }, 1_700_000_555_000);

    // Simulate Android TV WebView clearing localStorage on cold boot while SharedPreferences (AndroidStorage) persists
    localMap.clear();

    assert.ok(getLocalConfigUpdatedAt('default') > 0, 'Local edit timestamp must survive via AndroidStorage');
    const restoredPref = loadLocalTvThemePreference('default');
    assert.ok(restoredPref, 'Local TV theme preference must survive via AndroidStorage');
    assert.equal(restoredPref.tvTheme, 'classic');
    assert.equal(restoredPref.updatedAt, 1_700_000_555_000);

    clearLocalTvThemePreference('default');
    assert.equal(loadLocalTvThemePreference('default'), null);
  } finally {
    if (prevWindow === undefined) {
      delete (globalThis as any).window;
    } else {
      (globalThis as any).window = prevWindow;
    }
    if (prevLocalStorage === undefined) {
      delete (globalThis as any).localStorage;
    } else {
      (globalThis as any).localStorage = prevLocalStorage;
    }
  }
});

test('hasExplicitTvThemeInRawSchema distinguishes legacy payloads without ui.tvTheme from explicit theme selections', () => {
  const legacyFirestorePayload = {
    masjid: { name: 'Jama Masjid Kodwatand' },
    ui: { lang: 'hi', scale: 1, tickVolume: 50, tickVolumes: { fajr: 50 } },
    updatedAt: 1796658060738,
  };
  assert.equal(hasExplicitTvThemeInRawSchema(legacyFirestorePayload), false);
  assert.equal(hasExplicitTvThemeInRawSchema({ ui: { tvTheme: '' } }), false);
  assert.equal(hasExplicitTvThemeInRawSchema({ ui: { tvTheme: 'not-a-theme' } }), false);
  assert.equal(hasExplicitTvThemeInRawSchema({ ui: { tvTheme: 'gold-dust' } }), true);
  assert.equal(hasExplicitTvThemeInRawSchema({ ui: { tvTheme: 'classic' } }), true);
  assert.equal(hasExplicitTvThemeInRawSchema({ tvTheme: 'midnight' }), true);
});

test('live Firestore bug regression: missing ui.tvTheme + 8-month future cloud timestamp NEVER reverts any theme back to gold-dust (signed-in or unsigned)', () => {
  const futureCloudTs = 1_796_658_060_738; // Dec 7, 2026 (live Firestore masjid_configs/default)
  const realTvClockTs = 1_775_500_000_000; // April 2026 (real Android TV clock 8 months earlier)
  const testedThemes = ['classic', 'midnight', 'emerald', 'electric_purple', 'lg_tvos_dark_glass'] as const;

  for (const chosenTheme of testedThemes) {
    for (const canSyncTvToCloud of [false, true]) {
      const localOverride = {
        tvTheme: chosenTheme,
        tvThemeOptions: { ...DEFAULT_TV_THEME_OPTIONS, autoTimeTheme: false },
        updatedAt: Math.max(realTvClockTs, futureCloudTs + 1),
        baseRemoteUpdatedAt: futureCloudTs,
        baseRemoteTheme: null as null,
      };

      // Repeated 14s polls, SSE frames, and heartbeat syncs arriving 1s, 20s, and 10min later
      // with missing ui.tvTheme (parsed to synthetic 'gold-dust')
      for (const elapsedMs of [1_000, 20_000, 600_000]) {
        const resMissing = reconcileRemoteTvTheme({
          remoteTheme: 'gold-dust',
          remoteOptions: DEFAULT_TV_THEME_OPTIONS,
          remoteUpdatedAt: futureCloudTs,
          previousRemoteTheme: null,
          localOverride,
          canSyncTvToCloud,
          remoteHasExplicitTheme: false,
          nowMs: realTvClockTs + elapsedMs,
        });
        assert.equal(
          resMissing.tvTheme,
          chosenTheme,
          `Missing ui.tvTheme must never revert ${chosenTheme} to gold-dust (canSync=${canSyncTvToCloud}, elapsed=${elapsedMs}ms)`
        );
        assert.equal(resMissing.keepLocalOverride, true);
      }

      // Even if a Mobile Admin saves a prayer time (bumping cloud timestamp past futureCloudTs)
      // while still carrying the unchanged previous theme 'gold-dust', the TV must keep chosenTheme!
      const localWithExplicitBase = {
        ...localOverride,
        baseRemoteTheme: 'gold-dust' as const,
      };
      const resMobileEdit = reconcileRemoteTvTheme({
        remoteTheme: 'gold-dust',
        remoteOptions: DEFAULT_TV_THEME_OPTIONS,
        remoteUpdatedAt: futureCloudTs + 90_000,
        previousRemoteTheme: 'gold-dust',
        localOverride: localWithExplicitBase,
        canSyncTvToCloud,
        remoteHasExplicitTheme: true,
        nowMs: realTvClockTs + 120_000,
      });
      assert.equal(
        resMobileEdit.tvTheme,
        chosenTheme,
        `Mobile prayer edit carrying unchanged gold-dust must never revert ${chosenTheme} (canSync=${canSyncTvToCloud})`
      );
      assert.equal(resMobileEdit.keepLocalOverride, true);

      // Genuine remote theme switch to a brand-new theme AFTER baseline must still apply
      const resGenuineRemoteSwitch = reconcileRemoteTvTheme({
        remoteTheme: 'obsidian',
        remoteOptions: DEFAULT_TV_THEME_OPTIONS,
        remoteUpdatedAt: futureCloudTs + 120_000,
        previousRemoteTheme: 'gold-dust',
        localOverride: localWithExplicitBase,
        canSyncTvToCloud,
        remoteHasExplicitTheme: true,
        nowMs: realTvClockTs + 150_000,
      });
      assert.equal(resGenuineRemoteSwitch.tvTheme, 'obsidian');
      assert.equal(resGenuineRemoteSwitch.keepLocalOverride, false);
    }
  }
});

test('server.ts preserves existing ui.tvTheme when a legacy Mobile APK posts config without ui.tvTheme', () => {
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.ok(
    serverSrc.includes('const hasIncomingTheme =') && serverSrc.includes('tvTheme: prevUi.tvTheme'),
    'handleSaveConfig in server.ts must preserve existing ui.tvTheme when incoming payload omits it'
  );
});

