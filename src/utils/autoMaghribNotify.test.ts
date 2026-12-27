import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  clone,
  defaultConfig,
  evaluateAutoMaghribSunSync,
  serializePrayerScheduleSnapshot,
} from './prayerLogic.ts';

test('evaluateAutoMaghribSunSync emits a TIME_CHANGE alert when automatic sunset shifts Maghrib', () => {
  const prevCfg = clone(defaultConfig);
  prevCfg.loc.sunriseOffsetMin = 0;
  prevCfg.loc.sunsetOffsetMin = 0;
  prevCfg.sunrise = '06:20';
  prevCfg.sunset = '17:10';
  prevCfg.prayers[3].auto = true;
  prevCfg.prayers[3].offset = 2;
  prevCfg.prayers[3].jo = 5;
  prevCfg.prayers[3].adhan = '17:12';
  prevCfg.prayers[3].jamaat = '17:17';

  const prevSnap = serializePrayerScheduleSnapshot(prevCfg);

  // Sunset shifts forward by 1 minute (17:10 -> 17:11) -> Maghrib Adhan 17:13, Jamaat 17:18
  const res = evaluateAutoMaghribSunSync(prevCfg, prevSnap, '06:20', '17:11', 'hi');
  assert.ok(res, 'Expected sun sync update result');
  assert.equal(res.maghribChanged, true);
  assert.equal(res.nextCfg.sunset, '17:11');
  assert.equal(res.nextCfg.prayers[3].adhan, '17:13');
  assert.equal(res.nextCfg.prayers[3].jamaat, '17:18');
  assert.ok(res.timeChangeAlert, 'Expected TIME_CHANGE notification for auto Maghrib shift');
  assert.equal(res.timeChangeAlert?.type, 'TIME_CHANGE');
  assert.equal(res.timeChangeAlert?.key, 'timechange-MAGHRIB-17:13-17:18');
  assert.ok(res.timeChangeAlert?.body.includes('05:12 PM → 05:13 PM'));
  assert.ok(res.timeChangeAlert?.body.includes('05:17 PM → 05:18 PM'));

  // Calling again with updated config/snapshot must return null (no duplicate notifications)
  const repeat = evaluateAutoMaghribSunSync(res.nextCfg, res.nextSnap, '06:20', '17:11', 'hi');
  assert.equal(repeat, null);
});

test('evaluateAutoMaghribSunSync does not notify when Maghrib is manual or unchanged', () => {
  const manualCfg = clone(defaultConfig);
  manualCfg.loc.sunsetOffsetMin = 0;
  manualCfg.sunrise = '06:20';
  manualCfg.sunset = '17:10';
  manualCfg.prayers[3].auto = false;
  manualCfg.prayers[3].adhan = '17:12';
  manualCfg.prayers[3].jamaat = '17:17';

  const manualRes = evaluateAutoMaghribSunSync(
    manualCfg,
    serializePrayerScheduleSnapshot(manualCfg),
    '06:20',
    '17:14',
    'hi'
  );
  assert.ok(manualRes, 'Sunset should still refresh');
  assert.equal(manualRes.maghribChanged, false);
  assert.equal(manualRes.nextCfg.prayers[3].adhan, '17:12');
  assert.equal(manualRes.timeChangeAlert, null, 'Manual Maghrib must not fire auto Maghrib alert');

  // Auto mode, only sunrise changes (sunset & Maghrib unchanged)
  const autoCfg = clone(manualCfg);
  autoCfg.prayers[3].auto = true;
  autoCfg.prayers[3].offset = 2;
  autoCfg.prayers[3].jo = 5;
  const sunriseOnlyRes = evaluateAutoMaghribSunSync(
    autoCfg,
    serializePrayerScheduleSnapshot(autoCfg),
    '06:21',
    '17:10',
    'hi'
  );
  assert.ok(sunriseOnlyRes);
  assert.equal(sunriseOnlyRes.maghribChanged, false);
  assert.equal(sunriseOnlyRes.timeChangeAlert, null);
});

test('MobileSettingsWeb wires auto-Maghrib notifications and preserves local-only hydration guards', () => {
  const src = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  assert.ok(src.includes('evaluateAutoMaghribSunSync('));
  assert.ok(src.includes("clearFiredAlertKeysForPrayers(['MAGHRIB'], firedReminderKeysRef.current)"));
  assert.ok(src.includes('persistFiredAlertKey(timeChangeAlert.key, firedReminderKeysRef.current)'));
  assert.ok(src.includes('fireReminderRef.current(timeChangeAlert)'));
  assert.ok(src.includes('saveConfigToStorage(next, false'));
  assert.ok(src.includes('if (!hasHydratedFromCloudRef.current) return;'));
});
