import test from 'node:test';
import assert from 'node:assert/strict';
import {
  toMin,
  fmt12,
  untilSeconds,
  getPrayerIndices,
  getWxEmoji,
  defaultConfig,
  clone,
  serializeConfigToRawSchema,
  parseRawSchemaToConfig,
  getApiPrayerStartEnd,
  buildMarqueeLoop,
  buildLeftCardSlides,
  computeHijriAndRamadan,
  getActiveNamaz,
  getNaturalCountdown,
  getJamaatOffsetSeconds,
  computeAdjustedSunrise,
  computeAdjustedSunset,
  setRawSunTimes,
  getRawSunTimes,
  computeAstronomicalSunTimes,
  getIstClockParts,
  checkDuePrayerReminder,
  getUpcomingReminderPreview,
  DEFAULT_USER_REMINDER_PREFS,
  toggleUserReminderEnabled,
  DEFAULT_TICK_VOLUMES,
  normalizeTickVolumes,
  getPrayerTickVolumePercent,
  DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_ENABLED,
  DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_VOLUME,
  normalizeRamadanMaghribAthanTickSettings,
  resolveCountdownTickVolumePercent,
  hasConfigChangedSinceLastSave,
  pushConfigToFirestoreRest,
  resetFirestoreBackoffForTest,
  isValidApkBinaryBuffer,
  MIN_ANN_SPEED,
  MAX_ANN_SPEED,
  DEFAULT_ANN_SPEED,
  normalizeAnnSpeed,
  getMarqueeCharsPerSec,
  computeConfigContentSignature,
} from './prayerLogic';

test('toMin converts HH:mm correctly', () => {
  assert.equal(toMin("00:00"), 0);
  assert.equal(toMin("04:26"), 4 * 60 + 26);
  assert.equal(toMin("12:00"), 720);
  assert.equal(toMin("23:59"), 23 * 60 + 59);
});

test('fmt12 formats 24h to 12h accurately', () => {
  assert.deepEqual(fmt12("04:26"), { time: "04:26", period: "AM" });
  assert.deepEqual(fmt12("00:15"), { time: "12:15", period: "AM" });
  assert.deepEqual(fmt12("12:00"), { time: "12:00", period: "PM" });
  assert.deepEqual(fmt12("15:47"), { time: "03:47", period: "PM" });
  assert.deepEqual(fmt12("18:56"), { time: "06:56", period: "PM" });
});

test('untilSeconds wraps correctly across midnight', () => {
  // Current time: 10:00:00 (36000 sec)
  // Target: 11:37:00 (41820 sec)
  const diff = untilSeconds("11:37", 36000);
  assert.equal(diff, 41820 - 36000);

  // Target already passed today (e.g. Fajr 04:26 is 15960 sec, now is 36000 sec)
  const wrappedDiff = untilSeconds("04:26", 36000);
  assert.equal(wrappedDiff, 15960 - 36000 + 86400);
});

test('getPrayerIndices identifies current and next prayer and clears Fajr after Sunrise', () => {
  const prayers = defaultConfig.prayers;
  // 05:20 AM (320 min) is after Fajr Jamaat (04:56 = 296 min) and before Sunrise (05:48 = 348 min)
  const beforeSunrise = getPrayerIndices(prayers, 320, false, defaultConfig.jumah, '05:48');
  assert.equal(beforeSunrise.currentIndex, 0); // Fajr is मौजूदा before Sunrise
  assert.equal(beforeSunrise.nextIndex, 1);    // Dhuhr is अगली

  // 10:00 AM (600 min) is after Sunrise (05:48 = 348 min) and before Dhuhr: Fajr has ended (-1), Dhuhr is Next (1)
  const { currentIndex, nextIndex } = getPrayerIndices(prayers, 600, false, defaultConfig.jumah, '05:48');
  assert.equal(currentIndex, -1); // Fajr ended before Sunrise!
  assert.equal(nextIndex, 1);     // Dhuhr is अगली

  // 20:00 (1200 min) is after Isha Jamaat (19:31 = 1171 min)
  const evening = getPrayerIndices(prayers, 1200, false, defaultConfig.jumah, '05:48');
  assert.equal(evening.currentIndex, 4); // Isha
  assert.equal(evening.nextIndex, 0);    // Fajr (next day)
});

test('getWxEmoji matches WMO weather codes', () => {
  assert.equal(getWxEmoji(0), "☀️");
  assert.equal(getWxEmoji(2), "⛅");
  assert.equal(getWxEmoji(61), "🌧️");
  assert.equal(getWxEmoji(95), "⛈️");
});

test('serializeConfigToRawSchema and parseRawSchemaToConfig round-trip mobile settings accurately', () => {
  assert.equal(
    defaultConfig.annText,
    "16/10/2026 – जुम्मा रूमाली + डब्बा: ₹3,144/- + 09/10/2026 तक कुल राशि: ₹1,36,997/- = कुल राशि: ₹1,40,141/-"
  );
  assert.equal(defaultConfig.mobilePin, "1995");
  const custom = clone(defaultConfig);
  custom.masjid = "Masjid-e-Noor Mobile Test";
  custom.prayers[0].adhan = "04:40";
  custom.prayers[0].offset = 25;
  custom.prayers[0].jamaat = "05:05";
  custom.annText = "Updated from Mobile Settings Website";
  custom.mobilePin = "2468";

  const raw = serializeConfigToRawSchema(custom);
  assert.equal(raw.pin, "2468");
  const parsed = parseRawSchemaToConfig(raw);

  assert.equal(parsed.masjid, "Masjid-e-Noor Mobile Test");
  assert.equal(parsed.prayers[0].adhan, "04:40");
  assert.equal(parsed.prayers[0].offset, 25);
  assert.equal(parsed.prayers[0].jamaat, "05:05");
  assert.equal(parsed.annText, "Updated from Mobile Settings Website");
  assert.equal(parsed.mobilePin, "2468");

  // Legacy 1234 and 7860 PINs are automatically upgraded to 1995 master password
  const legacyParsed1234 = parseRawSchemaToConfig({ ...raw, pin: "1234" });
  assert.equal(legacyParsed1234.mobilePin, "1995");
  const legacyParsed7860 = parseRawSchemaToConfig({ ...raw, pin: "7860" });
  assert.equal(legacyParsed7860.mobilePin, "1995");
});

test('getApiPrayerStartEnd returns pure API start/end windows independent of user prayer card edits', () => {
  const apiTimings = {
    Fajr: "04:19 (IST)",
    Sunrise: "05:42 (IST)",
    Dhuhr: "11:48 (IST)",
    Asr: "16:12 (IST)",
    Sunset: "17:54 (IST)",
    Maghrib: "17:54 (IST)",
    Isha: "19:11 (IST)",
  };

  // Morning (05:00 AM = 300 min) -> Fajr start 04:19, end 05:42 (Sunrise)
  const fajrWin = getApiPrayerStartEnd(300, apiTimings);
  assert.equal(fajrWin.en, "FAJR");
  assert.equal(fajrWin.start, "04:19");
  assert.equal(fajrWin.end, "05:42");
  assert.equal(fajrWin.isUpcoming, false);

  // After Sunrise (08:00 AM = 480 min) -> Fajr has ended at 05:42, advances to Dhuhr (isUpcoming: true)
  const postSunriseWin = getApiPrayerStartEnd(480, apiTimings);
  assert.equal(postSunriseWin.en, "DHUHR");
  assert.equal(postSunriseWin.start, "11:48");
  assert.equal(postSunriseWin.end, "16:12");
  assert.equal(postSunriseWin.isUpcoming, true);

  // Afternoon (13:00 = 780 min) -> Dhuhr start 11:48, end 16:12 (Asr), active (isUpcoming: false)
  const dhuhrWin = getApiPrayerStartEnd(780, apiTimings);
  assert.equal(dhuhrWin.en, "DHUHR");
  assert.equal(dhuhrWin.start, "11:48");
  assert.equal(dhuhrWin.end, "16:12");
  assert.equal(dhuhrWin.isUpcoming, false);

  // Late Afternoon (16:30 = 990 min) -> Asr start 16:12, end 17:54 (Sunset)
  const asrWin = getApiPrayerStartEnd(990, apiTimings);
  assert.equal(asrWin.en, "ASR");
  assert.equal(asrWin.start, "16:12");
  assert.equal(asrWin.end, "17:54");

  // Night (20:30 = 1230 min) -> Isha start 19:11, end 04:19 (Fajr)
  const ishaWin = getApiPrayerStartEnd(1230, apiTimings);
  assert.equal(ishaWin.en, "ISHA");
  assert.equal(ishaWin.start, "19:11");
  assert.equal(ishaWin.end, "04:19");
});

test('buildMarqueeLoop generates two identical halves with an 8-character gap config for seamless infinite scrolling', () => {
  const res = buildMarqueeLoop("Welcome to our Masjid. Please maintain silence in the mosque.", 8);
  assert.equal(res.gapChars, 8);
  assert.equal(res.items.length, res.copiesPerHalf * 2);
  assert.ok(res.copiesPerHalf >= 2);
  const firstHalf = res.items.slice(0, res.copiesPerHalf);
  const secondHalf = res.items.slice(res.copiesPerHalf);
  assert.deepEqual(firstHalf, secondHalf);
  assert.equal(res.items[0], "Welcome to our Masjid. Please maintain silence in the mosque.");

  // Short text should repeat enough times per half to fill the marquee track without gaps
  const shortRes = buildMarqueeLoop("Silence please", 8);
  assert.ok(shortRes.copiesPerHalf * ("Silence please".length + 8) >= 160);
  assert.equal(shortRes.items.length, shortRes.copiesPerHalf * 2);
});

test('buildLeftCardSlides keeps Ramadan remaining days countdown visible even when Ramadan toggle (ram.on) is off', () => {
  const hijriInfo = computeHijriAndRamadan(new Date('2026-10-29T12:00:00Z'), 0);
  const cfg = clone(defaultConfig);

  // When Ramadan toggle is ON
  cfg.ram.on = true;
  cfg.ram.rozaDayOn = true;
  cfg.ram.remainingDaysOn = true;
  const slidesWhenOn = buildLeftCardSlides(cfg, hijriInfo);
  assert.ok(slidesWhenOn.some((s) => s.type === 'ramadan'));
  assert.ok(slidesWhenOn.some((s) => s.type === 'ram_count'));
  assert.ok(slidesWhenOn.some((s) => s.type === 'ram_countdown'));

  // When Ramadan toggle is OFF, Sehri/Iftar ('ramadan') and Roza counter ('ram_count') stop displaying,
  // but Ramadan remaining days ('ram_countdown') continues to display
  cfg.ram.on = false;
  const slidesWhenOff = buildLeftCardSlides(cfg, hijriInfo);
  assert.equal(slidesWhenOff.some((s) => s.type === 'ramadan'), false);
  assert.equal(slidesWhenOff.some((s) => s.type === 'ram_count'), false);
  assert.equal(slidesWhenOff.some((s) => s.type === 'ram_countdown'), true);

  // Only turning off remainingDaysOn hides ram_countdown
  cfg.ram.remainingDaysOn = false;
  const slidesWhenRemOff = buildLeftCardSlides(cfg, hijriInfo);
  assert.equal(slidesWhenRemOff.some((s) => s.type === 'ram_countdown'), false);
});

test('computeHijriAndRamadan computes accurate Hijri dates without 58-day offset error', () => {
  // Oct 29, 2026 -> 17 Jumada al-Awwal 1448 AH
  const oct29 = computeHijriAndRamadan(new Date(2026, 9, 29, 12, 0, 0), 0);
  assert.equal(oct29.day, 17);
  assert.equal(oct29.monthName, 'Jumada al-Awwal');
  assert.equal(oct29.year, 1448);
  assert.equal(oct29.text, '17 Jumada al-Awwal 1448 AH');

  // Apr 18, 2026 -> 1 Dhu al-Qadah 1447 AH (with offset -1 -> 29 Shawwal 1447 AH)
  const apr18 = computeHijriAndRamadan(new Date(2026, 3, 18, 12, 0, 0), 0);
  assert.equal(apr18.day, 1);
  assert.equal(apr18.monthName, 'Dhu al-Qadah');
  assert.equal(apr18.year, 1447);

  const apr18Minus1 = computeHijriAndRamadan(new Date(2026, 3, 18, 12, 0, 0), -1);
  assert.equal(apr18Minus1.day, 29);
  assert.equal(apr18Minus1.monthName, 'Shawwal');
  assert.equal(apr18Minus1.year, 1447);

  // Stale AlAdhan cache from a different Gregorian date is ignored
  const staleApi = {
    day: '05',
    month: { number: 3, en: 'Rabi al-Awwal' },
    year: '1448',
    gregorianDate: '15-08-2026',
  };
  const withStale = computeHijriAndRamadan(new Date(2026, 9, 29, 12, 0, 0), 0, staleApi);
  assert.equal(withStale.text, '17 Jumada al-Awwal 1448 AH');
});

test('getActiveNamaz returns Isha (not Fajr) right after Isha Jamaat countdown finishes', () => {
  const cfg = clone(defaultConfig);
  const isha = cfg.prayers[4]; // Isha Jamaat default 18:56
  const ishaJamaatSec = toMin(isha.jamaat) * 60;

  // At 0s and 1s elapsed, countdown screen still holds 00:00 so active namaz is null
  assert.equal(getActiveNamaz(cfg.prayers, cfg.jumah, cfg.dur, ishaJamaatSec, false), null);
  assert.equal(getActiveNamaz(cfg.prayers, cfg.jumah, cfg.dur, ishaJamaatSec + 1, false), null);

  // At 2s elapsed, Isha Active Jamaat begins and must identify Isha (इशा / ISHA), NOT Fajr
  const activeStart = getActiveNamaz(cfg.prayers, cfg.jumah, cfg.dur, ishaJamaatSec + 2, false);
  assert.ok(activeStart);
  assert.equal(activeStart.prayer.en, 'ISHA');
  assert.equal(activeStart.prayer.name, 'इशा');
  assert.equal(activeStart.durationSec, cfg.dur.isha * 60);

  // Throughout the Isha active duration (e.g. 60s into Isha Jamaat), it remains Isha
  const activeMid = getActiveNamaz(cfg.prayers, cfg.jumah, cfg.dur, ishaJamaatSec + 60, false);
  assert.ok(activeMid);
  assert.equal(activeMid.prayer.en, 'ISHA');

  // After Isha duration expires, active namaz returns null
  const activeAfter = getActiveNamaz(
    cfg.prayers,
    cfg.jumah,
    cfg.dur,
    ishaJamaatSec + cfg.dur.isha * 60 + 1,
    false
  );
  assert.equal(activeAfter, null);
});

test('getNaturalCountdown keeps Athan countdown at 3m and starts Jamaat countdown independently from 2m when Jamaat Offset (After Athan) is 2m', () => {
  const cfg = clone(defaultConfig);
  cfg.cd.athanCountdown = 3;
  cfg.cd.jamaatCountdown = 3;

  // Configure Isha with Athan at 18:48 and Jamaat Offset (After Athan) = 2 minutes (Jamaat at 18:50)
  cfg.prayers[4].adhan = '18:48';
  cfg.prayers[4].offset = 2;
  cfg.prayers[4].jamaat = '18:50';

  assert.equal(getJamaatOffsetSeconds(cfg.prayers[4]), 120);

  const athanSec = toMin('18:48') * 60;
  const jamaatSec = toMin('18:50') * 60;

  // 1. At 3 minutes before Athan (18:45:00), Athan countdown starts at exactly 3:00 (180s)
  const atAthanStart = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, athanSec - 180, false, false);
  assert.ok(atAthanStart);
  assert.equal(atAthanStart.prayer.en, 'ISHA');
  assert.equal(atAthanStart.type, 'ATHAN');
  assert.equal(atAthanStart.remainingSecs, 180);
  assert.equal(atAthanStart.spanSecs, 180);

  // 2. At 1 minute before Athan / 3 minutes before Jamaat (18:47:00), Athan countdown remains ATHAN (60s left)
  const atOneMinBeforeAthan = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, athanSec - 60, false, false);
  assert.ok(atOneMinBeforeAthan);
  assert.equal(atOneMinBeforeAthan.type, 'ATHAN');
  assert.equal(atOneMinBeforeAthan.remainingSecs, 60);
  assert.equal(atOneMinBeforeAthan.spanSecs, 180);

  // 3. At 1 second before Athan (18:47:59), Athan countdown is at 00:01
  const atOneSecBeforeAthan = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, athanSec - 1, false, false);
  assert.ok(atOneSecBeforeAthan);
  assert.equal(atOneSecBeforeAthan.type, 'ATHAN');
  assert.equal(atOneSecBeforeAthan.remainingSecs, 1);

  // 4. At exact Athan time (18:48:00, which is 2 minutes before Jamaat), Jamaat countdown starts immediately from 02:00 (120s)
  // without waiting on Athan hold or inheriting 3-minute spanSecs
  const atJamaatStart = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, athanSec, false, false);
  assert.ok(atJamaatStart);
  assert.equal(atJamaatStart.prayer.en, 'ISHA');
  assert.equal(atJamaatStart.type, 'JAMAAT');
  assert.equal(atJamaatStart.remainingSecs, 120);
  assert.equal(atJamaatStart.spanSecs, 120);

  // 5. At 18:48:01 (119s before Jamaat), Jamaat countdown continues smoothly at 01:59 (119s)
  const atJamaat119 = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, athanSec + 1, false, false);
  assert.ok(atJamaat119);
  assert.equal(atJamaat119.type, 'JAMAAT');
  assert.equal(atJamaat119.remainingSecs, 119);
  assert.equal(atJamaat119.spanSecs, 120);

  // 6. At exact Jamaat time (18:50:00), Jamaat countdown reaches 00:00
  const atJamaatZero = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, jamaatSec, false, false);
  assert.ok(atJamaatZero);
  assert.equal(atJamaatZero.type, 'JAMAAT');
  assert.equal(atJamaatZero.remainingSecs, 0);
  assert.equal(atJamaatZero.spanSecs, 120);
});

test('sunrise and sunset +/- time adjustments update sunrise/sunset and round-trip through raw schema', () => {
  // 1. Legacy cloud payload where loc.sunriseOffsetMin is 9 without loc.sunrise
  const legacyRaw = serializeConfigToRawSchema(defaultConfig);
  delete legacyRaw.loc.sunrise;
  legacyRaw.loc.sunriseOffsetMin = 9;
  const fromLegacy = parseRawSchemaToConfig(legacyRaw);
  assert.equal(fromLegacy.loc.sunriseOffsetMin, 9);
  assert.equal(fromLegacy.sunriseOffsetMin, 9);
  assert.equal(fromLegacy.sunrise, '05:57'); // 05:48 + 9 min

  // 2. Live API raw sunrise (05:54) and sunset (17:06) cached via setRawSunTimes
  setRawSunTimes('05:54', '17:06');
  assert.equal(computeAdjustedSunrise(0), '05:54');
  assert.equal(computeAdjustedSunrise(9), '06:03');
  assert.equal(computeAdjustedSunrise(-4), '05:50');
  assert.equal(computeAdjustedSunset(4), '17:10');

  // 3. Round-trip after +/- adjustment in Settings
  const cfg = clone(defaultConfig);
  cfg.loc.sunriseOffsetMin = 9;
  cfg.sunriseOffsetMin = 9;
  cfg.sunrise = computeAdjustedSunrise(9);
  cfg.loc.sunsetOffsetMin = 4;
  cfg.sunsetOffsetMin = 4;
  cfg.sunset = computeAdjustedSunset(4);

  const raw = serializeConfigToRawSchema(cfg);
  assert.equal(raw.loc.sunriseOffsetMin, 9);
  assert.equal(raw.loc.sunrise, toMin('06:03'));
  assert.equal(raw.loc.sunsetOffsetMin, 4);
  assert.equal(raw.loc.sunset, toMin('17:10'));

  const parsed = parseRawSchemaToConfig(raw);
  assert.equal(parsed.loc.sunriseOffsetMin, 9);
  assert.equal(parsed.sunrise, '06:03');
  assert.equal(parsed.loc.sunsetOffsetMin, 4);
  assert.equal(parsed.sunset, '17:10');

  // 4. Countdown clock adjustment settings round-trip from mobile website schema
  raw.cd = { beforeAthanShow: 25, athan: 5, jamaat: 4 };
  const parsedCd = parseRawSchemaToConfig(raw);
  assert.equal(parsedCd.cd.beforeAthanShow, 25);
  assert.equal(parsedCd.cd.athanCountdown, 5);
  assert.equal(parsedCd.cd.jamaatCountdown, 4);
});

test('daily sunrise and sunset auto-update rolls over across days, preserves +/- offsets, and updates Maghrib auto time', () => {
  // Day 1: June 15 (early sunrise, late sunset)
  const day1 = new Date('2026-06-15T12:00:00Z');
  const astroDay1 = computeAstronomicalSunTimes(23.741521, 85.745422, day1);

  // Day 2: December 15 (later sunrise, earlier sunset)
  const day2 = new Date('2026-12-15T12:00:00Z');
  const astroDay2 = computeAstronomicalSunTimes(23.741521, 85.745422, day2);

  // Verify astronomical sunrise is later in December than June, and sunset is earlier in December than June
  assert.ok(toMin(astroDay2.rawSunrise) > toMin(astroDay1.rawSunrise));
  assert.ok(toMin(astroDay2.rawSunset) < toMin(astroDay1.rawSunset));

  // Simulate caching Day 1 sun times and saving config to Firebase with +3m sunrise offset and +2m sunset offset
  setRawSunTimes('05:10', '18:30', day1);
  assert.equal(getRawSunTimes(day1).hasFetched, true);
  // When checked on Day 2 before Day 2 fetch, Day 1 cache is recognized as stale (hasFetched === false)
  assert.equal(getRawSunTimes(day2).hasFetched, false);

  // Now simulate Day 2 live sun times arriving (e.g. rawSunrise = 06:18, rawSunset = 17:04)
  const now = new Date();
  setRawSunTimes('06:18', '17:04', now);

  // Even if Firebase payload still holds Day 1's old absolute loc.sunrise (313 = 05:13) and loc.sunset (1112 = 18:32),
  // parsing the Firebase payload on Day 2 applies the saved offsets (+3m sunrise, +2m sunset) to Day 2's raw sun times!
  const staleCloudPayload = serializeConfigToRawSchema(defaultConfig);
  staleCloudPayload.loc.sunriseOffsetMin = 3;
  staleCloudPayload.loc.sunsetOffsetMin = 2;
  staleCloudPayload.loc.sunrise = toMin('05:13'); // Old Day 1 value in Firebase
  staleCloudPayload.loc.sunset = toMin('18:32');  // Old Day 1 value in Firebase
  staleCloudPayload.pr.maghrib.auto = 1;
  staleCloudPayload.pr.maghrib.off = 2;
  staleCloudPayload.pr.maghrib.jo = 5;

  const updatedCfg = parseRawSchemaToConfig(staleCloudPayload);
  assert.equal(updatedCfg.sunrise, '06:21'); // 06:18 + 3m
  assert.equal(updatedCfg.sunset, '17:06');  // 17:04 + 2m
  assert.equal(updatedCfg.prayers[3].adhan, '17:08');  // Sunset (17:06) + 2m Maghrib offset
  assert.equal(updatedCfg.prayers[3].jamaat, '17:13'); // Maghrib Athan (17:08) + 5m Jamaat offset
});

test('countdown clock ticking volume is set to 5% (0.05) by default, adjustable via setTickVolumePercent & MasjidConfig, while bell volume remains 0.95', async () => {
  const { tvAudio, TICK_VOLUME, BELL_VOLUME, SYNTH_TICK_PEAK_GAIN } = await import('./audioEngine');
  assert.equal(TICK_VOLUME, 0.05);
  assert.equal(tvAudio.getTickVolume(), 0.05);
  assert.equal(tvAudio.getTickVolumePercent(), 5);
  assert.equal(BELL_VOLUME, 0.95);
  assert.equal(tvAudio.getBellVolume(), 0.95);
  assert.equal(SYNTH_TICK_PEAK_GAIN, 0.016);

  tvAudio.setTickVolumePercent(12);
  assert.equal(tvAudio.getTickVolume(), 0.12);
  assert.equal(tvAudio.getTickVolumePercent(), 12);
  tvAudio.setTickVolumePercent(5);
  assert.equal(tvAudio.getTickVolume(), 0.05);

  const cfg = clone(defaultConfig);
  assert.equal(cfg.tickVolume, 5);
  assert.deepEqual(cfg.tickVolumes, {
    fajr: 5,
    dhuhr: 8,
    asr: 8,
    maghrib: 8,
    isha: 8,
    jumuah: 15,
  });
  assert.deepEqual(DEFAULT_TICK_VOLUMES, {
    fajr: 5,
    dhuhr: 8,
    asr: 8,
    maghrib: 8,
    isha: 8,
    jumuah: 15,
  });

  // Verify automatic prayer lookup for default volumes
  assert.equal(getPrayerTickVolumePercent(cfg, 'FAJR', false), 5);
  assert.equal(getPrayerTickVolumePercent(cfg, 'DHUHR', false), 8);
  assert.equal(getPrayerTickVolumePercent(cfg, 'DHUHR', true), 15);
  assert.equal(getPrayerTickVolumePercent(cfg, 'ASR', false), 8);
  assert.equal(getPrayerTickVolumePercent(cfg, 'MAGHRIB', false), 8);
  assert.equal(getPrayerTickVolumePercent(cfg, 'ISHA', false), 8);
  assert.equal(getPrayerTickVolumePercent(cfg, 'JUMUAH', true), 15);

  // Verify independent customization and round-trip persistence across restarts
  cfg.tickVolume = 9;
  cfg.tickVolumes = {
    fajr: 9,
    dhuhr: 11,
    asr: 14,
    maghrib: 18,
    isha: 12,
    jumuah: 25,
  };
  const raw = serializeConfigToRawSchema(cfg);
  assert.equal(raw.tickVolume, 9);
  assert.equal(raw.ui.tickVolume, 9);
  assert.deepEqual(raw.tickVolumes, {
    fajr: 9,
    dhuhr: 11,
    asr: 14,
    maghrib: 18,
    isha: 12,
    jumuah: 25,
  });
  const parsed = parseRawSchemaToConfig(raw);
  assert.equal(parsed.tickVolume, 9);
  assert.deepEqual(parsed.tickVolumes, {
    fajr: 9,
    dhuhr: 11,
    asr: 14,
    maghrib: 18,
    isha: 12,
    jumuah: 25,
  });
  assert.equal(getPrayerTickVolumePercent(parsed, 'FAJR', false), 9);
  assert.equal(getPrayerTickVolumePercent(parsed, 'DHUHR', false), 11);
  assert.equal(getPrayerTickVolumePercent(parsed, 'ASR', false), 14);
  assert.equal(getPrayerTickVolumePercent(parsed, 'MAGHRIB', false), 18);
  assert.equal(getPrayerTickVolumePercent(parsed, 'ISHA', false), 12);
  assert.equal(getPrayerTickVolumePercent(parsed, 'JUMUAH', true), 25);

  // Also verify full-schema MasjidConfig parsing preserves customized tickVolumes
  const parsedFromFull = parseRawSchemaToConfig(cfg);
  assert.deepEqual(parsedFromFull.tickVolumes, {
    fajr: 9,
    dhuhr: 11,
    asr: 14,
    maghrib: 18,
    isha: 12,
    jumuah: 25,
  });
});

test('getIstClockParts converts UTC timestamps to India Standard Time (Asia/Kolkata) and shifts regular prayer cards accurately', () => {
  // 2026-11-05T08:05:30Z is 13:35:30 IST (1:35:30 PM IST, Thursday)
  const utcAfternoon = new Date('2026-11-05T08:05:30Z');
  const ist = getIstClockParts(utcAfternoon);
  assert.equal(ist.year, 2026);
  assert.equal(ist.month, 11);
  assert.equal(ist.day, 5);
  assert.equal(ist.weekday, 4); // Thursday
  assert.equal(ist.hours, 13);
  assert.equal(ist.minutes, 35);
  assert.equal(ist.seconds, 30);
  assert.equal(ist.nowSec, 13 * 3600 + 35 * 60 + 30);
  assert.equal(ist.istDate.getHours(), 13);
  assert.equal(ist.istDate.getMinutes(), 35);

  const cfg = clone(defaultConfig);
  cfg.prayers[0] = { ...cfg.prayers[0], adhan: '04:45', jamaat: '05:15', offset: 30 };
  cfg.prayers[1] = { ...cfg.prayers[1], adhan: '13:00', jamaat: '13:15', offset: 15 };
  cfg.prayers[2] = { ...cfg.prayers[2], adhan: '15:45', jamaat: '16:00', offset: 15 };
  cfg.prayers[3] = { ...cfg.prayers[3], adhan: '17:10', jamaat: '17:12', offset: 2 };
  cfg.prayers[4] = { ...cfg.prayers[4], adhan: '19:15', jamaat: '19:30', offset: 15 };

  // Between Fajr Athan (04:45) and Fajr Jamaat (05:15), e.g. at 04:50 AM:
  // Fajr is Next (अगली, 0) and Isha has ended (-1) since Fajr Waqt already started
  const shiftBeforeFajrJamaat = getPrayerIndices(cfg.prayers, toMin('04:50'), false, cfg.jumah, '05:56');
  assert.equal(shiftBeforeFajrJamaat.currentIndex, -1);
  assert.equal(shiftBeforeFajrJamaat.nextIndex, 0);    // Fajr (फ़ज्र)

  // At 05:15 AM (Fajr Jamaat, before Sunrise 05:56), Fajr becomes Current (0) and Dhuhr becomes Next (1)
  const shiftAtFajrJamaat = getPrayerIndices(cfg.prayers, toMin('05:15'), false, cfg.jumah, '05:56');
  assert.equal(shiftAtFajrJamaat.currentIndex, 0); // Fajr (फ़ज्र)
  assert.equal(shiftAtFajrJamaat.nextIndex, 1);    // Dhuhr (ज़ोहर)

  // After Sunrise (05:56 AM) and at 12:17 PM (when Dhuhr Waqt is already मौजूदा on Top Right card):
  // Fajr is NEVER मौजूदा (-1), and Dhuhr is Next (अगली, 1) until Dhuhr Jamaat
  const shiftAtSunrise = getPrayerIndices(cfg.prayers, toMin('05:56'), false, cfg.jumah, '05:56');
  assert.equal(shiftAtSunrise.currentIndex, -1);
  assert.equal(shiftAtSunrise.nextIndex, 1);

  const shiftAt1217 = getPrayerIndices(cfg.prayers, toMin('12:17'), false, cfg.jumah, '05:56');
  assert.equal(shiftAt1217.currentIndex, -1); // Fajr ended before Sunrise!
  assert.equal(shiftAt1217.nextIndex, 1);     // Dhuhr (ज़ोहर) is अगली

  // At 1:35 PM IST (nowMin = 815.5, after Dhuhr Jamaat 13:15), Dhuhr is Current (1) and Asr is Next (2)
  const shiftAt1335 = getPrayerIndices(cfg.prayers, ist.nowSec / 60, false, cfg.jumah, '05:56');
  assert.equal(shiftAt1335.currentIndex, 1); // Dhuhr (ज़ोहर)
  assert.equal(shiftAt1335.nextIndex, 2);    // Asr (अस्र)

  // Between Asr Athan (15:45) and Asr Jamaat (16:00), Dhuhr Waqt has ended (-1) and Asr is Next (2); at 16:00 (Asr Jamaat), Asr becomes Current (2) and Maghrib is Next (3)
  const shiftBeforeAsrJamaat = getPrayerIndices(cfg.prayers, toMin('15:50'), false, cfg.jumah, '05:56');
  assert.equal(shiftBeforeAsrJamaat.currentIndex, -1); // Dhuhr ended when Asr started
  assert.equal(shiftBeforeAsrJamaat.nextIndex, 2);     // Asr (अस्र)

  const shiftAt1600 = getPrayerIndices(cfg.prayers, toMin('16:00'), false, cfg.jumah, '05:56');
  assert.equal(shiftAt1600.currentIndex, 2); // Asr (अस्र)
  assert.equal(shiftAt1600.nextIndex, 3);    // Maghrib (मग़रिब)

  // At 5:12 PM IST (Maghrib Jamaat 17:12), Maghrib is Current (3) and Isha is Next (4)
  const shiftAt1712 = getPrayerIndices(cfg.prayers, toMin('17:12'), false, cfg.jumah, '05:56');
  assert.equal(shiftAt1712.currentIndex, 3); // Maghrib (मग़रिब)
  assert.equal(shiftAt1712.nextIndex, 4);    // Isha (इशा)

  // At 7:30 PM IST (Isha Jamaat 19:30), Isha is Current (4) and Fajr is Next (0)
  const shiftAt1930 = getPrayerIndices(cfg.prayers, toMin('19:30'), false, cfg.jumah, '05:56');
  assert.equal(shiftAt1930.currentIndex, 4); // Isha (इशा)
  assert.equal(shiftAt1930.nextIndex, 0);    // Fajr (फ़ज्र)
});

test('Friday Jumuah logic replaces Dhuhr in getPrayerIndices, getNaturalCountdown, and getActiveNamaz', () => {
  // 2026-11-06T07:20:00Z is Friday 12:50:00 PM IST (between Jumu'ah Adhan 12:45 and Jumu'ah Jamaat 13:15)
  const fridayUtc = new Date('2026-11-06T07:20:00Z');
  const istFriday = getIstClockParts(fridayUtc);
  assert.equal(istFriday.weekday, 5); // Friday

  const cfg = clone(defaultConfig);
  assert.equal(cfg.jumah.name, 'जुम्मा');
  cfg.prayers[0] = { ...cfg.prayers[0], adhan: '04:45', jamaat: '05:15', offset: 30 };
  cfg.prayers[1] = { ...cfg.prayers[1], adhan: '13:00', jamaat: '13:15', offset: 15 };
  cfg.prayers[2] = { ...cfg.prayers[2], adhan: '15:45', jamaat: '16:00', offset: 15 };
  cfg.jumah = { name: 'जुम्मा', en: 'JUMUAH', adhan: '12:45', jamaat: '13:15', offset: 30, on: true };
  cfg.dur.jumuah = 10;

  // Between Jumu'ah Adhan (12:45) and Jumu'ah Jamaat (13:15), at 12:50 PM:
  // Fajr ended before Sunrise (-1) and Jumu'ah (1) remains Next (अगली, Gold highlight) while waiting for Jamaat!
  const beforeJumahJamaat = getPrayerIndices(cfg.prayers, istFriday.nowSec / 60, true, cfg.jumah, '05:56');
  assert.equal(beforeJumahJamaat.currentIndex, -1);
  assert.equal(beforeJumahJamaat.nextIndex, 1);

  // Once Jumu'ah Jamaat starts at 13:15, Jumu'ah (1) becomes Current (मौजूदा) and Asr (2) becomes Next (अगली)!
  const afterJumahJamaat = getPrayerIndices(cfg.prayers, toMin('13:15'), true, cfg.jumah, '05:56');
  assert.equal(afterJumahJamaat.currentIndex, 1);
  assert.equal(afterJumahJamaat.nextIndex, 2);

  // Jumu'ah Athan countdown starts 3 minutes before 12:45 (at 12:42:00)
  const jumahAthanSec = toMin('12:45') * 60;
  const cdAthan = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, jumahAthanSec - 180, true, false);
  assert.ok(cdAthan);
  assert.equal(cdAthan.prayer.en, 'JUMUAH');
  assert.equal(cdAthan.prayer.name, 'जुम्मा');
  assert.equal(cdAthan.type, 'ATHAN');
  assert.equal(cdAthan.remainingSecs, 180);

  // Jumu'ah Jamaat countdown starts 3 minutes before 13:15 (at 13:12:00)
  const jumahJamaatSec = toMin('13:15') * 60;
  const cdJamaat = getNaturalCountdown(cfg.prayers, cfg.jumah, cfg.cd, jumahJamaatSec - 180, true, false);
  assert.ok(cdJamaat);
  assert.equal(cdJamaat.prayer.en, 'JUMUAH');
  assert.equal(cdJamaat.type, 'JAMAAT');
  assert.equal(cdJamaat.remainingSecs, 180);

  // Jumu'ah Active Namaz starts 2s after 13:15:00 and runs for dur.jumuah (10 minutes = 600s)
  const activeJumah = getActiveNamaz(cfg.prayers, cfg.jumah, cfg.dur, jumahJamaatSec + 2, true);
  assert.ok(activeJumah);
  assert.equal(activeJumah.prayer.en, 'JUMUAH');
  assert.equal(activeJumah.prayer.name, 'जुम्मा');
  assert.equal(activeJumah.durationSec, 600);
});

test('bell sound asset is replaced with lossless tone-xylo-2x WAV and 320kbps MP3 fallback', async () => {
  const fs = await import('node:fs');
  const { BELL_SOUND_PATH, BELL_FALLBACK_MP3_PATH, BELL_VOLUME, TICK_VOLUME } = await import('./audioEngine');

  assert.equal(BELL_SOUND_PATH, './assets/bell.wav');
  assert.equal(BELL_FALLBACK_MP3_PATH, './assets/bell.mp3');
  assert.equal(BELL_VOLUME, 0.95);
  assert.equal(TICK_VOLUME, 0.05);

  const sourceWav = fs.readFileSync('public/assets/aistudio/tone-xylo-2x_66fa93b9.wav');
  const bellWav = fs.readFileSync('public/assets/bell.wav');
  const bellMp3 = fs.readFileSync('public/assets/bell.mp3');

  assert.equal(bellWav.length, sourceWav.length);
  assert.equal(Buffer.compare(bellWav, sourceWav), 0);
  assert.equal(bellWav.subarray(0, 4).toString('ascii'), 'RIFF');
  assert.equal(bellWav.subarray(8, 12).toString('ascii'), 'WAVE');
  assert.ok(bellMp3.length > 200000);
});

test('downloadable APK files pass strict AOSP V2 signature verification, V1 manifest presence, and 4-byte zipalign', async () => {
  const fs = await import('node:fs');
  const crypto = await import('node:crypto');

  const getLengthPrefixedSlice = (buf: Buffer, state: { pos: number }): Buffer => {
    assert.ok(state.pos + 4 <= buf.length, 'Buffer underflow reading length');
    const len = buf.readUInt32LE(state.pos);
    state.pos += 4;
    assert.ok(state.pos + len <= buf.length, `Slice underflow: len=${len}, rem=${buf.length - state.pos}`);
    const slice = buf.subarray(state.pos, state.pos + len);
    state.pos += len;
    return slice;
  };

  for (const apkPath of [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
    'public/MasjidMobile-Alerts.apk',
  ]) {
    const apk = fs.readFileSync(apkPath);
    const eocdOffset = apk.length - 22;
    assert.equal(apk.readUInt32LE(eocdOffset), 0x06054b50, `${apkPath} valid EOCD magic`);
    const cdOffset = apk.readUInt32LE(eocdOffset + 16);

    const magic = apk.subarray(cdOffset - 16, cdOffset).toString('ascii');
    assert.equal(magic, 'APK Sig Block 42');
    const sizeBottom = Number(apk.readBigUInt64LE(cdOffset - 24));
    const sigBlockOffset = cdOffset - (sizeBottom + 8);
    const sizeTop = Number(apk.readBigUInt64LE(sigBlockOffset));
    assert.equal(sizeTop, sizeBottom);

    const pairs = apk.subarray(sigBlockOffset + 8, cdOffset - 24);
    const pairLen = Number(pairs.readBigUInt64LE(0));
    const blockId = pairs.readUInt32LE(8);
    assert.equal(blockId, 0x7109871a, 'APK Signature Scheme v2 Block ID');
    const v2Block = pairs.subarray(12, 8 + pairLen);

    const signers = getLengthPrefixedSlice(v2Block, { pos: 0 });
    const signer = getLengthPrefixedSlice(signers, { pos: 0 });
    const signerState = { pos: 0 };
    const signedData = getLengthPrefixedSlice(signer, signerState);
    const signatures = getLengthPrefixedSlice(signer, signerState);
    const publicKeyBytes = getLengthPrefixedSlice(signer, signerState);

    const sigRecord = getLengthPrefixedSlice(signatures, { pos: 0 });
    const sigAlgo = sigRecord.readUInt32LE(0);
    assert.equal(sigAlgo, 0x0103);
    const sigBytes = getLengthPrefixedSlice(sigRecord, { pos: 4 });

    const pubKey = crypto.createPublicKey({ key: publicKeyBytes, format: 'der', type: 'spki' });
    const sigOk = crypto.verify('sha256', signedData, pubKey, sigBytes);
    assert.equal(sigOk, true, `${apkPath} RSA-SHA256 V2 signature must verify`);

    const sdState = { pos: 0 };
    const digests = getLengthPrefixedSlice(signedData, sdState);
    const certs = getLengthPrefixedSlice(signedData, sdState);
    getLengthPrefixedSlice(signedData, sdState); // additionalAttributes

    const digRecord = getLengthPrefixedSlice(digests, { pos: 0 });
    assert.equal(digRecord.readUInt32LE(0), 0x0103);
    const expectedDigest = getLengthPrefixedSlice(digRecord, { pos: 4 });

    const certDer = getLengthPrefixedSlice(certs, { pos: 0 });
    const x509 = new crypto.X509Certificate(certDer);
    const certSpki = x509.publicKey.export({ type: 'spki', format: 'der' });
    assert.equal(Buffer.compare(certSpki, publicKeyBytes), 0, 'Certificate SPKI matches signer publicKeyBytes');

    const beforeBlock = apk.subarray(0, sigBlockOffset);
    const centralDir = apk.subarray(cdOffset, eocdOffset);
    const modEocd = Buffer.from(apk.subarray(eocdOffset));
    modEocd.writeUInt32LE(sigBlockOffset, 16);

    const chunkHashes: Buffer[] = [];
    for (const sec of [beforeBlock, centralDir, modEocd]) {
      for (let i = 0; i < sec.length; i += 1048576) {
        const chunk = sec.subarray(i, Math.min(i + 1048576, sec.length));
        const h = Buffer.alloc(5);
        h[0] = 0xa5;
        h.writeUInt32LE(chunk.length, 1);
        chunkHashes.push(crypto.createHash('sha256').update(h).update(chunk).digest());
      }
    }
    const topH = Buffer.alloc(5);
    topH[0] = 0x5a;
    topH.writeUInt32LE(chunkHashes.length, 1);
    const actualDigest = crypto.createHash('sha256').update(topH).update(Buffer.concat(chunkHashes)).digest();
    assert.equal(Buffer.compare(expectedDigest, actualDigest), 0, `${apkPath} 1MB chunked Merkle digest matches`);

    // Verify 4-byte alignment of all STORED entries and presence of required native & web entries
    const zlib = await import('zlib');
    let cdPos = 0;
    const foundEntries = new Set<string>();
    let dexBuf: Buffer | null = null;
    let indexHtmlText = '';
    while (cdPos < centralDir.length) {
      assert.equal(centralDir.readUInt32LE(cdPos), 0x02014b50);
      const method = centralDir.readUInt16LE(cdPos + 10);
      const compSize = centralDir.readUInt32LE(cdPos + 20);
      const nameLen = centralDir.readUInt16LE(cdPos + 28);
      const cdExtraLen = centralDir.readUInt16LE(cdPos + 30);
      const commentLen = centralDir.readUInt16LE(cdPos + 32);
      const lfhOff = centralDir.readUInt32LE(cdPos + 42);
      const name = centralDir.subarray(cdPos + 46, cdPos + 46 + nameLen).toString('utf8');
      foundEntries.add(name);

      const lfhNameLen = apk.readUInt16LE(lfhOff + 26);
      const lfhExtraLen = apk.readUInt16LE(lfhOff + 28);
      const dataOffset = lfhOff + 30 + lfhNameLen + lfhExtraLen;
      if (method === 0) {
        assert.equal(dataOffset % 4, 0, `STORED entry ${name} must be 4-byte aligned`);
      }
      if (name === 'classes.dex' || name === 'assets/www/index.html') {
        const rawSlice = apk.subarray(dataOffset, dataOffset + compSize);
        const inflated = method === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
        if (name === 'classes.dex') dexBuf = inflated;
        if (name === 'assets/www/index.html') indexHtmlText = inflated.toString('utf8');
      }
      cdPos += 46 + nameLen + cdExtraLen + commentLen;
    }
    assert.ok(apk.length > 6_000_000, `${apkPath} must be > 6 MB (actual: ${apk.length} bytes)`);
    assert.equal(foundEntries.has('AndroidManifest.xml'), true, `${apkPath} contains compiled AndroidManifest.xml`);
    assert.equal(foundEntries.has('resources.arsc'), true, `${apkPath} contains compiled resources.arsc`);
    assert.equal(foundEntries.has('classes.dex'), true, `${apkPath} contains compiled classes.dex`);
    assert.equal(foundEntries.has('assets/www/assets/bell.wav'), true, `${apkPath} contains assets/www/assets/bell.wav`);
    assert.ok(dexBuf, `${apkPath} classes.dex readable`);

    // Verify TV APKs launch ?tv=1 (strIdx 179) and set __MASJID_TV_APK__, whereas Mobile APK launches ?mobile=1 (strIdx 178) and sets __MASJID_FORCE_MOBILE__
    assert.equal(indexHtmlText.includes('../assets/'), false, `${apkPath} index.html must never reference broken ../assets/ path`);
    assert.equal(indexHtmlText.includes('./assets/index-'), true, `${apkPath} index.html must reference ./assets/index-*.js`);
    if (apkPath.includes('Mobile')) {
      const { parseAndVerifyDex, getInsnLength } = await import('./apkDexPatcher');
      const parsedMobileDex = parseAndVerifyDex(dexBuf);
      const ma = parsedMobileDex.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
      const onCreate = ma?.virtualMethods.find((m) => m.method.name === 'onCreate');
      assert.ok(onCreate?.code, `${apkPath} MainActivity.onCreate must have code`);
      let loadedMobileUrl = false;
      for (let pc = 0; pc < onCreate.code.insns.length; ) {
        if ((onCreate.code.insns[pc] & 0xff) === 0x1a) {
          if (parsedMobileDex.strings[onCreate.code.insns[pc + 1]] === 'file:///android_asset/www/index.html?mobile=1') {
            loadedMobileUrl = true;
          }
        }
        pc += getInsnLength(onCreate.code.insns, pc);
      }
      assert.equal(loadedMobileUrl, true, `${apkPath} MainActivity.onCreate must load file:///android_asset/www/index.html?mobile=1`);

      const wvc = parsedMobileDex.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$1;');
      const onPageFinished = wvc?.virtualMethods.find((m) => m.method.name === 'onPageFinished');
      let injectsTvFlag = false;
      if (onPageFinished?.code) {
        for (let pc = 0; pc < onPageFinished.code.insns.length; ) {
          if ((onPageFinished.code.insns[pc] & 0xff) === 0x1a) {
            const s = parsedMobileDex.strings[onPageFinished.code.insns[pc + 1]] || '';
            if (s.includes('__MASJID_TV_APK__')) injectsTvFlag = true;
          }
          pc += getInsnLength(onPageFinished.code.insns, pc);
        }
      }
      assert.equal(injectsTvFlag, false, `${apkPath} onPageFinished must not inject __MASJID_TV_APK__`);
      assert.equal(indexHtmlText.includes('__MASJID_FORCE_MOBILE__=true'), true, `${apkPath} index.html must set __MASJID_FORCE_MOBILE__=true`);
      assert.equal(indexHtmlText.includes('__MASJID_TV_APK__=true'), false, `${apkPath} index.html must not set __MASJID_TV_APK__=true`);
    } else {
      const { parseAndVerifyDex } = await import('./apkDexPatcher');
      const parsedTvDex = parseAndVerifyDex(dexBuf);
      const ma = parsedTvDex.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
      const onCreate = ma?.virtualMethods.find((m) => m.method.name === 'onCreate');
      assert.ok(onCreate?.code, `${apkPath} MainActivity.onCreate must have code`);
      let loadedTvUrl = false;
      for (let pc = 0; pc < onCreate.code.insns.length - 1; pc++) {
        if ((onCreate.code.insns[pc] & 0xff) === 0x1a) {
          if (parsedTvDex.strings[onCreate.code.insns[pc + 1]] === 'file:///android_asset/www/index.html?tv=1') {
            loadedTvUrl = true;
          }
        }
      }
      assert.equal(loadedTvUrl, true, `${apkPath} MainActivity.onCreate must load file:///android_asset/www/index.html?tv=1`);
      assert.equal(indexHtmlText.includes('__MASJID_TV_APK__=true'), true, `${apkPath} index.html must set __MASJID_TV_APK__=true`);
      assert.equal(indexHtmlText.includes('__MASJID_FORCE_MOBILE__=true'), false, `${apkPath} index.html must not set __MASJID_FORCE_MOBILE__=true`);
    }
  }
});

test('checkDuePrayerReminder & getUpcomingReminderPreview use 10-minute default for both Athan and Jamaat', () => {
  const cfg = clone(defaultConfig);
  assert.equal(DEFAULT_USER_REMINDER_PREFS.beforeAthanMin, 10, 'Default beforeAthanMin must be 10');
  assert.equal(DEFAULT_USER_REMINDER_PREFS.beforeJamaatMin, 10, 'Default beforeJamaatMin must be 10');

  const prefs = {
    ...DEFAULT_USER_REMINDER_PREFS,
    enabled: true,
  };

  // Fajr Athan is 04:27 (267 min), Jamaat is 04:57 (297 min)
  // 10 minutes before Fajr Athan -> 04:17 (257 min = 15420 sec)
  const fajrAthanDue = checkDuePrayerReminder(cfg.prayers, cfg.jumah, prefs, 257 * 60, false, cfg.masjid, '2026-04-06');
  assert.ok(fajrAthanDue, 'Should trigger Fajr Athan reminder 10m before at 04:17');
  assert.equal(fajrAthanDue?.type, 'ATHAN');
  assert.equal(fajrAthanDue?.leadMin, 10);
  assert.equal(fajrAthanDue?.prayerName, 'फ़ज्र');
  assert.equal(fajrAthanDue?.masjidName, cfg.masjid);
  assert.equal(fajrAthanDue?.logoUrl, '/assets/logo.png');
  assert.equal(fajrAthanDue?.title.includes(cfg.masjid), false, 'Title should not include long Masjid name');
  assert.equal(fajrAthanDue?.body.includes(cfg.masjid), false, 'Body should not include long Masjid name');
  assert.ok(fajrAthanDue?.title.includes('फ़ज्र अज़ान'));
  assert.ok(fajrAthanDue?.body.includes('10 मिनट बाक़ी'));

  // 10 minutes before Fajr Jamaat -> 04:47 (287 min = 17220 sec)
  const fajrJamaatDue = checkDuePrayerReminder(cfg.prayers, cfg.jumah, prefs, 287 * 60, false, cfg.masjid, '2026-04-06');
  assert.ok(fajrJamaatDue, 'Should trigger Fajr Jamaat reminder 10m before at 04:47');
  assert.equal(fajrJamaatDue?.type, 'JAMAAT');
  assert.equal(fajrJamaatDue?.leadMin, 10);
  assert.equal(fajrJamaatDue?.prayerName, 'फ़ज्र');
  assert.equal(fajrJamaatDue?.masjidName, cfg.masjid);
  assert.equal(fajrJamaatDue?.logoUrl, '/assets/logo.png');

  // Disabled prefs should never trigger
  const disabledDue = checkDuePrayerReminder(cfg.prayers, cfg.jumah, { ...prefs, enabled: false }, 257 * 60, false, cfg.masjid, '2026-04-06');
  assert.equal(disabledDue, null);

  // Preview next upcoming reminder from 04:00 (240 min = 14400 sec) -> should be 04:17 AM (10m before Fajr Athan)
  const preview = getUpcomingReminderPreview(cfg.prayers, cfg.jumah, prefs, 240 * 60, false);
  assert.ok(preview);
  assert.equal(preview?.alertTime12, '04:17 AM');
  assert.equal(preview?.prayerName, 'फ़ज्र');
  assert.equal(preview?.secondsUntilAlert, 17 * 60);
});

test('checkNewNoticePosted triggers a concise notification without long Masjid name prefix when a new notice is posted', async () => {
  const { buildNoticeNotification, checkNewNoticePosted } = await import('./prayerLogic');
  const masjidName = 'Jama Masjid Kodwatand, TTPS Lalpania';
  const oldNotice = '16/10/2026 – जुम्मा रूमाली + डब्बा: ₹3,144/-';
  const newNotice = '30/10/2026 – जुम्मा रूमाली + डब्बा: ₹3,101/- कुल राशि: ₹1,46,308/-';

  // Same notice -> null
  assert.equal(checkNewNoticePosted(oldNotice, oldNotice, true, masjidName), null);

  // Disabled notice ticker -> null
  assert.equal(checkNewNoticePosted(oldNotice, newNotice, false, masjidName), null);

  // First initial load with no previous notice -> null
  assert.equal(checkNewNoticePosted(null, newNotice, true, masjidName), null);

  // New notice posted -> returns DuePrayerReminder with concise title and body
  const notif = checkNewNoticePosted(oldNotice, newNotice, true, masjidName);
  assert.ok(notif);
  assert.equal(notif?.type, 'NOTICE');
  assert.equal(notif?.masjidName, masjidName);
  assert.equal(notif?.logoUrl, '/assets/logo.png');
  assert.equal(notif?.title.includes(masjidName), false);
  assert.ok(notif?.title.includes('मस्जिद ऐलान'));
  assert.equal(notif?.body, newNotice);

  const direct = buildNoticeNotification(newNotice, masjidName);
  assert.equal(direct.type, 'NOTICE');
  assert.equal(direct.logoUrl, '/assets/logo.png');
});

test('MasjidMobile-Alerts.apk contains native NotificationManager, AlarmManager, BootReceiver background poller, and POST_NOTIFICATIONS permission', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const zlib = await import('zlib');
  const crypto = await import('crypto');
  const apkPath = path.resolve(process.cwd(), 'public/MasjidMobile-Alerts.apk');
  const buf = fs.readFileSync(apkPath);

  // Extract classes.dex and AndroidManifest.xml from central directory / local headers
  const eocdPos = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const totalEntries = buf.readUInt16LE(eocdPos + 10);
  const cdOffset = buf.readUInt32LE(eocdPos + 16);

  let dexBytes: Buffer | null = null;
  let manifestBytes: Buffer | null = null;
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    const compMethod = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const lfhOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    if (name === 'classes.dex' || name === 'AndroidManifest.xml') {
      const lfhNameLen = buf.readUInt16LE(lfhOffset + 26);
      const lfhExtraLen = buf.readUInt16LE(lfhOffset + 28);
      const dataStart = lfhOffset + 30 + lfhNameLen + lfhExtraLen;
      const rawSlice = buf.subarray(dataStart, dataStart + compSize);
      const inflated = compMethod === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
      if (name === 'classes.dex') dexBytes = inflated;
      if (name === 'AndroidManifest.xml') manifestBytes = inflated;
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }

  assert.ok(dexBytes, 'classes.dex must exist in MasjidMobile-Alerts.apk');
  assert.ok(manifestBytes, 'AndroidManifest.xml must exist in MasjidMobile-Alerts.apk');

  // Verify classes.dex SHA-1 signature
  const expectedSha1 = crypto.createHash('sha1').update(dexBytes.subarray(32)).digest();
  assert.deepEqual(dexBytes.subarray(12, 32), expectedSha1, 'classes.dex SHA-1 signature must be valid');

  const dexText = dexBytes.toString('latin1');
  assert.ok(dexText.includes('Landroid/app/NotificationManager;'), 'classes.dex must include NotificationManager');
  assert.ok(dexText.includes('Landroid/app/NotificationChannel;'), 'classes.dex must include NotificationChannel');
  assert.ok(dexText.includes('Landroid/app/AlarmManager;'), 'classes.dex must include AlarmManager');
  assert.ok(dexText.includes('setAlarmClock'), 'classes.dex must include setAlarmClock for exact scheduled prayer alerts');
  assert.ok(dexText.includes('setAndAllowWhileIdle'), 'classes.dex must include battery-friendly setAndAllowWhileIdle');
  assert.ok(dexText.includes('postNotification'), 'classes.dex must include BootReceiver.postNotification');
  assert.ok(dexText.includes('scheduleAlarm'), 'classes.dex must include BootReceiver.scheduleAlarm');
  assert.ok(dexText.includes('/api/native-alert'), 'classes.dex must include /api/native-alert background poll URL');
  assert.ok(dexText.includes('__NOTIFY_NOW__'), 'classes.dex must include __NOTIFY_NOW__ bridge');
  assert.ok(dexText.includes('__NOTIFY_DELAY_5S__'), 'classes.dex must include __NOTIFY_DELAY_5S__ closed-app test bridge');

  // Verify BootReceiver, MainActivity, and AndroidStorageBridge structurally via DEX 035 verifier
  const { verifyPatchedMobileDexAlerts, MOBILE_BACKGROUND_SYNC_INTERVAL_MS } = await import('./mobileApkPatcher');
  const verifiedMobileDex = verifyPatchedMobileDexAlerts(dexBytes);
  const bootCls = verifiedMobileDex.classes.find((c) => c.cls === 'Lcom/masjid/tv/BootReceiver;');
  assert.ok(bootCls, 'BootReceiver class must exist');
  const onReceiveMethod = bootCls.virtualMethods.find((m) => m.method.name === 'onReceive');
  assert.ok(onReceiveMethod?.code && onReceiveMethod.code.insns.length > 0, 'BootReceiver.onReceive must have valid code');
  const expectedLow = MOBILE_BACKGROUND_SYNC_INTERVAL_MS & 0xffff;
  const expectedHigh = (MOBILE_BACKGROUND_SYNC_INTERVAL_MS >>> 16) & 0xffff;
  let foundBatteryFriendlySyncInterval = false;
  for (let idx = 0; idx + 1 < onReceiveMethod.code.insns.length; idx++) {
    if (onReceiveMethod.code.insns[idx] === expectedLow && onReceiveMethod.code.insns[idx + 1] === expectedHigh) {
      foundBatteryFriendlySyncInterval = true;
      break;
    }
  }
  assert.ok(
    foundBatteryFriendlySyncInterval,
    `BootReceiver.onReceive must schedule battery-friendly ${MOBILE_BACKGROUND_SYNC_INTERVAL_MS}ms (15-min) notice sync`
  );

  const manUtf16 = manifestBytes.toString('utf16le');
  assert.ok(
    manUtf16.includes('android.permission.POST_NOTIFICATIONS'),
    'AndroidManifest.xml must include POST_NOTIFICATIONS permission'
  );
  assert.ok(
    manUtf16.includes('android.permission.VIBRATE'),
    'AndroidManifest.xml must include VIBRATE permission'
  );
  assert.ok(
    manUtf16.includes('android.permission.USE_EXACT_ALARM'),
    'AndroidManifest.xml must include USE_EXACT_ALARM permission'
  );
  assert.ok(
    manUtf16.includes('android.permission.SCHEDULE_EXACT_ALARM'),
    'AndroidManifest.xml must include SCHEDULE_EXACT_ALARM permission'
  );
  // Verify <uses-sdk android:targetSdkVersion="33" /> (resource ID 0x01010270 at index 6) is set to 33 (0x21) so Android 13+ prompts for POST_NOTIFICATIONS
  const targetSdkAttrSeq = Buffer.from([
    0x16, 0x00, 0x00, 0x00, // namespace "http://schemas.android.com/apk/res/android" (str[22] = 0x16)
    0x06, 0x00, 0x00, 0x00, // name "targetSdkVersion" (str[6] = 0x06)
    0xff, 0xff, 0xff, 0xff, // rawValue
    0x08, 0x00, 0x00, 0x10, // size=8, res0=0, dataType=TYPE_INT_DEC (0x10)
    0x21, 0x00, 0x00, 0x00, // data = 33 (0x21)
  ]);
  assert.ok(
    manifestBytes.includes(targetSdkAttrSeq),
    'AndroidManifest.xml must set targetSdkVersion to 33 (API 33) so Android 13+ prompts for POST_NOTIFICATIONS'
  );

  // Verify ART DexFileVerifier CheckIntraSectionIterate: all 290 string_data_items are strictly contiguous with zero extra NUL padding
  const strCnt: number = dexBytes.readUInt32LE(56);
  const strIdsOff: number = dexBytes.readUInt32LE(60);
  let expectedStrPtr: number = dexBytes.readUInt32LE(strIdsOff);
  for (let i = 0; i < strCnt; i++) {
    const idOff: number = dexBytes.readUInt32LE(strIdsOff + i * 4);
    assert.equal(
      idOff,
      expectedStrPtr,
      `DEX string_ids[${i}] (${idOff}) must equal contiguous string_data_item offset (${expectedStrPtr})`
    );
    let p = expectedStrPtr;
    while ((dexBytes[p++] & 0x80) !== 0) {
      // skip uleb128
    }
    const nulPos = dexBytes.indexOf(0x00, p);
    assert.ok(nulPos >= p, `DEX string[${i}] must be NUL-terminated`);
    expectedStrPtr = nulPos + 1;
  }
});

test('toggleUserReminderEnabled switches between enabled and disabled states and gates checkDuePrayerReminder', () => {
  const cfg = clone(defaultConfig);
  cfg.prayers[0] = { ...cfg.prayers[0], adhan: '04:45', jamaat: '05:15', on: true };
  // 04:35 AM is 10 minutes before Fajr Athan (04:45 AM)
  const fajrTenMinBeforeSec = toMin('04:35') * 60;

  const initialPrefs = { ...DEFAULT_USER_REMINDER_PREFS, enabled: true };
  assert.equal(initialPrefs.enabled, true);
  assert.ok(
    checkDuePrayerReminder(cfg.prayers, cfg.jumah, initialPrefs, fajrTenMinBeforeSec, false),
    'When enabled, checkDuePrayerReminder must return the 10m Fajr Athan reminder'
  );

  // Press Disable -> alerts become disabled and checkDuePrayerReminder returns null
  const disabledPrefs = toggleUserReminderEnabled(initialPrefs);
  assert.equal(disabledPrefs.enabled, false);
  assert.equal(
    checkDuePrayerReminder(cfg.prayers, cfg.jumah, disabledPrefs, fajrTenMinBeforeSec, false),
    null,
    'When disabled, checkDuePrayerReminder must return null'
  );

  // Press Enable -> alerts become enabled again and checkDuePrayerReminder returns the reminder
  const reEnabledPrefs = toggleUserReminderEnabled(disabledPrefs);
  assert.equal(reEnabledPrefs.enabled, true);
  assert.equal(reEnabledPrefs.beforeAthanMin, 10);
  assert.equal(reEnabledPrefs.beforeJamaatMin, 10);
  assert.ok(
    checkDuePrayerReminder(cfg.prayers, cfg.jumah, reEnabledPrefs, fajrTenMinBeforeSec, false),
    'When re-enabled, checkDuePrayerReminder must return the 10m Fajr Athan reminder'
  );
});

test('computeSeasonalJamaatSuggestions recommends 5-10 minute shifts for Fajr, Asr, and Isha based on Lalpania Sunrise & Sunset', async () => {
  const { computeSeasonalJamaatSuggestions } = await import('./prayerLogic');
  const cfg = clone(defaultConfig);
  cfg.sunrise = '05:57'; // Winter Sunrise in Lalpania
  cfg.sunset = '17:08';  // Winter Sunset in Lalpania
  cfg.prayers[0] = { ...cfg.prayers[0], adhan: '04:45', jamaat: '05:15', offset: 30 };
  cfg.prayers[2] = { ...cfg.prayers[2], adhan: '15:45', jamaat: '16:00', offset: 15 };
  cfg.prayers[4] = { ...cfg.prayers[4], adhan: '19:35', jamaat: '19:50', offset: 15 };

  const suggestions = computeSeasonalJamaatSuggestions(cfg, new Date('2026-11-08T12:00:00Z'));
  assert.equal(suggestions.length, 3);
  assert.equal(suggestions[0].prayerNameEn, 'FAJR');
  assert.equal(suggestions[1].prayerNameEn, 'ASR');
  assert.equal(suggestions[2].prayerNameEn, 'ISHA');

  // Fajr Jamaat is 05:15 while Sunrise is 05:57 (42m before Sunrise; target 30m before -> 05:25, +10m shift)
  assert.equal(suggestions[0].needsShift, true);
  assert.equal(suggestions[0].shiftMinutes, 10);
  assert.equal(suggestions[0].suggestedJamaat, '05:25');
  assert.ok(suggestions[0].reasonHi.includes('तुलू-ए-आफ़ताब'));

  // Asr Jamaat is 16:00 while Sunset is 17:08 (68m before Sunset; target 80m before -> 15:50, -10m shift)
  assert.equal(suggestions[1].needsShift, true);
  assert.equal(suggestions[1].shiftMinutes, -10);
  assert.equal(suggestions[1].suggestedJamaat, '15:50');
  assert.ok(suggestions[1].reasonHi.includes('ग़ुरूब-ए-आफ़ताब'));
});

test('computeQiblaAndMakkahDistance calculates accurate Qibla bearing (~277.3° WNW) and Makkah distance (~4724 km) for Lalpania', async () => {
  const { computeQiblaAndMakkahDistance } = await import('./prayerLogic');
  const lalpaniaQibla = computeQiblaAndMakkahDistance(23.7415, 85.7454);
  assert.ok(
    lalpaniaQibla.qiblaBearingDeg >= 276.0 && lalpaniaQibla.qiblaBearingDeg <= 278.0,
    `Expected Lalpania Qibla bearing ~276.3°–277.3°, got ${lalpaniaQibla.qiblaBearingDeg}°`
  );
  assert.equal(lalpaniaQibla.compassDirEn, 'WNW');
  assert.ok(lalpaniaQibla.compassDirHi.includes('पश्चिम-उत्तर-पश्चिम'));
  assert.ok(
    lalpaniaQibla.distanceKm >= 4700 && lalpaniaQibla.distanceKm <= 4750,
    `Expected Lalpania to Makkah distance ~4724 km, got ${lalpaniaQibla.distanceKm} km`
  );
});

test('computeZakatAndFitrah calculates 2.5% Zakat against Hanafi Silver/Gold Nisab and Sadqah-e-Fitr in INR', async () => {
  const { computeZakatAndFitrah, NISAB_SILVER_GRAMS, NISAB_GOLD_GRAMS } = await import('./prayerLogic');
  assert.equal(NISAB_SILVER_GRAMS, 612.36);
  assert.equal(NISAB_GOLD_GRAMS, 87.48);

  // Case 1: Above Hanafi Silver Nisab (650g silver @ ₹92/g = ₹59,800 + ₹25,000 cash = ₹84,800 >= ₹56,337)
  const eligible = computeZakatAndFitrah({
    goldGrams: 0,
    silverGrams: 650,
    goldRatePerGramInr: 7650,
    silverRatePerGramInr: 92,
    cashAndSavingsInr: 25000,
    businessAssetsInr: 0,
    debtsAndLiabilitiesInr: 4800,
    fitrahPerPersonInr: 65,
    familyMembersCount: 4,
  });
  assert.equal(eligible.netZakatableWorthInr, 80000);
  assert.equal(eligible.isZakatFarz, true);
  assert.equal(eligible.zakatPayableInr, 2000); // 2.5% of ₹80,000
  assert.equal(eligible.totalFitrahInr, 260);    // 4 * ₹65
  assert.ok(eligible.summaryHi.includes('₹2,000'));

  // Case 2: Below Silver Nisab (₹15,000 cash only < ₹56,337)
  const belowNisab = computeZakatAndFitrah({
    goldGrams: 0,
    silverGrams: 0,
    goldRatePerGramInr: 7650,
    silverRatePerGramInr: 92,
    cashAndSavingsInr: 15000,
    businessAssetsInr: 0,
    debtsAndLiabilitiesInr: 0,
    fitrahPerPersonInr: 65,
    familyMembersCount: 3,
  });
  assert.equal(belowNisab.isZakatFarz, false);
  assert.equal(belowNisab.zakatPayableInr, 0);
  assert.equal(belowNisab.totalFitrahInr, 195);
});

test('getRamadanAndIslamicEventsCompanion returns Sehri/Iftar Duas in Hindi & Arabic and sorted upcoming Islamic events', async () => {
  const { getRamadanAndIslamicEventsCompanion } = await import('./prayerLogic');
  const companion = getRamadanAndIslamicEventsCompanion(new Date('2026-11-08T12:00:00Z'), 0);
  assert.ok(companion.duas.length >= 3);
  assert.ok(companion.duas.some((d) => d.id === 'sehri'));
  assert.ok(companion.duas.some((d) => d.id === 'iftar'));
  assert.ok(companion.upcomingEvents.length >= 6);
  // Verify upcomingEvents are sorted in ascending order of daysRemaining
  for (let i = 1; i < companion.upcomingEvents.length; i++) {
    assert.ok(companion.upcomingEvents[i].daysRemaining >= companion.upcomingEvents[i - 1].daysRemaining);
  }
});

test('MasjidMobile-Alerts.apk classes.dex passes strict Dalvik/ART MethodVerifier (all 33 methods valid branch targets, Adler32, requestWindowFeature before super.onCreate, and matching resources.arsc package)', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const zlib = await import('zlib');
  const apkPath = path.resolve(process.cwd(), 'public/MasjidMobile-Alerts.apk');
  const buf = fs.readFileSync(apkPath);

  const eocdPos = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const totalEntries = buf.readUInt16LE(eocdPos + 10);
  const cdOffset = buf.readUInt32LE(eocdPos + 16);

  let dex: Buffer | null = null;
  let arsc: Buffer | null = null;
  let pos = cdOffset;
  for (let i = 0; i < totalEntries; i++) {
    const compMethod = buf.readUInt16LE(pos + 10);
    const compSize = buf.readUInt32LE(pos + 20);
    const nameLen = buf.readUInt16LE(pos + 28);
    const extraLen = buf.readUInt16LE(pos + 30);
    const commentLen = buf.readUInt16LE(pos + 32);
    const lfhOffset = buf.readUInt32LE(pos + 42);
    const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
    if (name === 'classes.dex' || name === 'resources.arsc') {
      const lfhNameLen = buf.readUInt16LE(lfhOffset + 26);
      const lfhExtraLen = buf.readUInt16LE(lfhOffset + 28);
      const dataStart = lfhOffset + 30 + lfhNameLen + lfhExtraLen;
      const rawSlice = buf.subarray(dataStart, dataStart + compSize);
      const inflated = compMethod === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
      if (name === 'classes.dex') dex = inflated;
      if (name === 'resources.arsc') arsc = inflated;
    }
    pos += 46 + nameLen + extraLen + commentLen;
  }

  assert.ok(dex, 'classes.dex must exist');
  assert.ok(arsc, 'resources.arsc must exist');

  assert.equal(cdOffset % 4, 0, 'Central Directory offset must be 4-byte aligned');
  // Verify resources.arsc package matches AndroidManifest.xml (com.masjid.alerts.app) and app label is "Jama Masjid App"
  assert.ok(
    arsc.includes(Buffer.from('com.masjid.alerts.app', 'utf16le')),
    'resources.arsc package table must match com.masjid.alerts.app'
  );
  assert.ok(
    arsc.includes(Buffer.from('\x0f\x0fJama Masjid App\x00', 'utf8')),
    'resources.arsc must set app_name (0x7f040000) to Jama Masjid App'
  );
  assert.ok(
    dex.includes(Buffer.from('Jama Masjid Alerts', 'utf8')) &&
      !dex.includes(Buffer.from('Masjid Prayer & Notice Alerts', 'utf8')),
    'Mobile APK classes.dex notification channel & title must be Jama Masjid Alerts'
  );

  // Full structural DEX 035 verification (all classes, every method instruction stream,
  // branch targets, try/catch boundaries, Adler32, SHA-1, sorted pools)
  const { verifyPatchedMobileDexAlerts } = await import('./mobileApkPatcher');
  const summary = verifyPatchedMobileDexAlerts(dex);
  const strCntCheck = dex.readUInt32LE(56);
  const strIdsCheckOff = dex.readUInt32LE(60);
  let prevStr = '';
  for (let i = 0; i < strCntCheck; i++) {
    const sOff = dex.readUInt32LE(strIdsCheckOff + i * 4);
    let p = sOff;
    while ((dex[p++] & 0x80) !== 0) {}
    const end = dex.indexOf(0, p);
    const cur = dex.subarray(p, end).toString('utf8');
    if (i > 0) {
      assert.ok(prevStr < cur, `DEX string_ids must stay strictly sorted at index ${i}: "${prevStr}" < "${cur}"`);
    }
    prevStr = cur;
  }

  // Verify MainActivity.onCreate invokes super.onCreate(savedInstanceState) first (no post-super requestWindowFeature crash)
  const maCls = summary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
  assert.ok(maCls, 'MainActivity class must exist in Mobile DEX');
  const onCreate = maCls.virtualMethods.find(
    (m) => m.method.name === 'onCreate' && m.method.params[0] === 'Landroid/os/Bundle;'
  );
  assert.ok(onCreate?.code && onCreate.code.insns.length >= 3, 'MainActivity.onCreate must exist with code');
  assert.equal(onCreate.code.insns[0] & 0xff, 0x6f, 'MainActivity.onCreate first instruction must be invoke-super');
  const firstCalled = summary.methods[onCreate.code.insns[1]];
  assert.equal(firstCalled.cls, 'Landroid/app/Activity;');
  assert.equal(firstCalled.name, 'onCreate');
});

test('checkAllDuePrayerReminders fires at both 10m before and exact 0m for Athan & Jamaat, and checkPrayerTimeChanges notifies whenever any Athan or Jamaat time is changed', async () => {
  const {
    checkAllDuePrayerReminders,
    detectPrayerTimeChanges,
    checkPrayerTimeChanges,
  } = await import('./prayerLogic');

  const cfg = clone(defaultConfig);
  cfg.prayers[0] = { ...cfg.prayers[0], adhan: '04:45', jamaat: '05:15', offset: 30, on: true };
  const prefs = { ...DEFAULT_USER_REMINDER_PREFS, enabled: true };
  const firedKeys = new Set<string>();

  // 1. 10 minutes before Fajr Athan (04:35 AM) -> leadMin = 10
  const dueAthan10 = checkAllDuePrayerReminders(
    cfg.prayers,
    cfg.jumah,
    prefs,
    toMin('04:35') * 60,
    false,
    cfg.masjid,
    '2026-11-09',
    firedKeys
  );
  assert.equal(dueAthan10.length, 1);
  assert.equal(dueAthan10[0].type, 'ATHAN');
  assert.equal(dueAthan10[0].leadMin, 10);
  assert.equal(dueAthan10[0].key, '2026-11-09-FAJR-ATHAN-10');
  assert.ok(dueAthan10[0].body.includes('10 मिनट बाक़ी'));
  firedKeys.add(dueAthan10[0].key);

  // Calling again in the same minute with firedKeys populated does not duplicate
  assert.equal(
    checkAllDuePrayerReminders(cfg.prayers, cfg.jumah, prefs, toMin('04:35') * 60 + 20, false, cfg.masjid, '2026-11-09', firedKeys).length,
    0
  );

  // 2. Exact Fajr Athan time (04:45 AM) -> leadMin = 0
  const dueAthan0 = checkAllDuePrayerReminders(
    cfg.prayers,
    cfg.jumah,
    prefs,
    toMin('04:45') * 60,
    false,
    cfg.masjid,
    '2026-11-09',
    firedKeys
  );
  assert.equal(dueAthan0.length, 1);
  assert.equal(dueAthan0[0].type, 'ATHAN');
  assert.equal(dueAthan0[0].leadMin, 0);
  assert.equal(dueAthan0[0].key, '2026-11-09-FAJR-ATHAN-0');
  assert.ok(dueAthan0[0].body.includes('अज़ान का वक़्त हो गया है'));
  firedKeys.add(dueAthan0[0].key);

  // 3. 10 minutes before Fajr Jamaat (05:05 AM) -> leadMin = 10
  const dueJamaat10 = checkAllDuePrayerReminders(
    cfg.prayers,
    cfg.jumah,
    prefs,
    toMin('05:05') * 60,
    false,
    cfg.masjid,
    '2026-11-09',
    firedKeys
  );
  assert.equal(dueJamaat10.length, 1);
  assert.equal(dueJamaat10[0].type, 'JAMAAT');
  assert.equal(dueJamaat10[0].leadMin, 10);
  assert.equal(dueJamaat10[0].key, '2026-11-09-FAJR-JAMAAT-10');
  assert.ok(dueJamaat10[0].body.includes('10 मिनट बाक़ी'));
  firedKeys.add(dueJamaat10[0].key);

  // 4. Exact Fajr Jamaat time (05:15 AM) -> leadMin = 0
  const dueJamaat0 = checkAllDuePrayerReminders(
    cfg.prayers,
    cfg.jumah,
    prefs,
    toMin('05:15') * 60,
    false,
    cfg.masjid,
    '2026-11-09',
    firedKeys
  );
  assert.equal(dueJamaat0.length, 1);
  assert.equal(dueJamaat0[0].type, 'JAMAAT');
  assert.equal(dueJamaat0[0].leadMin, 0);
  assert.equal(dueJamaat0[0].key, '2026-11-09-FAJR-JAMAAT-0');
  assert.ok(dueJamaat0[0].body.includes('जमात खड़ी हो रही है'));

  // 5. Prayer Time Change detection (e.g. Fajr Jamaat shifted from 05:15 to 05:20 and Asr Athan/Jamaat shifted)
  const nextCfg = clone(cfg);
  nextCfg.prayers[0].jamaat = '05:20';
  nextCfg.prayers[2].adhan = '15:50';
  nextCfg.prayers[2].jamaat = '16:05';

  const changes = detectPrayerTimeChanges(cfg, nextCfg);
  assert.equal(changes.length, 2);
  assert.equal(changes[0].en, 'FAJR');
  assert.equal(changes[0].oldJamaat, '05:15');
  assert.equal(changes[0].newJamaat, '05:20');
  assert.equal(changes[1].en, 'ASR');
  assert.equal(changes[1].newAdhan, '15:50');
  assert.equal(changes[1].newJamaat, '16:05');

  const timeChangeNotif = checkPrayerTimeChanges(cfg, nextCfg, cfg.masjid);
  assert.ok(timeChangeNotif, 'Changing prayer time must return a TIME_CHANGE notification');
  assert.equal(timeChangeNotif?.type, 'TIME_CHANGE');
  assert.ok(timeChangeNotif?.title.includes('नमाज़ के वक़्त में बदलाव'));
  assert.ok(timeChangeNotif?.body.includes('05:15 AM → 05:20 AM'));

  // Unchanged schedule returns null
  assert.equal(checkPrayerTimeChanges(cfg, cfg, cfg.masjid), null);
});

test('syncNativeAndroidPrayerSchedule populates 7-day weekly IST minute keys with Doze catch-up windows for closed-app BootReceiver alarms and removes stale keys on time change', async () => {
  const { syncNativeAndroidPrayerSchedule, scheduleNativeClosedAppAlert, DEFAULT_USER_REMINDER_PREFS } = await import('./prayerLogic');
  const store = new Map<string, string>();
  const lsStore = new Map<string, string>();
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => lsStore.set(k, String(v)),
  };
  g.window = {
    AndroidStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string | null) => {
        if (v === null || v === undefined) {
          store.delete(k);
        } else {
          store.set(k, String(v));
        }
      },
    },
  };
  try {
    const cfg = clone(defaultConfig);
    cfg.prayers[0] = { ...cfg.prayers[0], adhan: '04:45', jamaat: '05:15', offset: 30, on: true };
    syncNativeAndroidPrayerSchedule(cfg, true);
    // Fajr is 04:45 (285m), -10m is 275m, Sehri End is 04:42 (282m), Jamaat is 05:15 (315m), -10m is 305m
    // Day 0 (Thursday): exact minutes 275, 282 (Sehri End), 285, 305, 315 AND their non-overlapping Doze catch-up windows must exist
    assert.ok(store.get('275')?.includes('10 मिनट बाक़ी'));
    assert.equal(store.get('281'), store.get('275'), 'Doze catch-up window for -10m Athan caps cleanly before Sehri End (282)');
    assert.ok(store.get('282')?.includes('सेहरी'), 'Sehri End exact alert must sit at 04:42 (282m)');
    assert.equal(store.get('284'), store.get('282'), 'Sehri End Doze catch-up window caps cleanly before Fajr Athan (285)');
    assert.ok(store.get('285')?.includes('अज़ान का वक़्त'));
    assert.equal(store.get('294'), store.get('285'), 'Doze catch-up window for 0m Athan must match');
    assert.ok(store.get('305')?.includes('10 मिनट बाक़ी'));
    assert.equal(store.get('314'), store.get('305'), '9-minute Doze catch-up window for -10m Jamaat must match');
    assert.ok(store.get('315')?.includes('जमात खड़ी हो रही है'));
    assert.equal(store.get('325'), store.get('315'), 'Doze catch-up window for 0m Jamaat must match');

    // When Sehri & Iftar alerts are disabled, Fajr -10m retains its full 9-minute Doze catch-up window (275..284)
    syncNativeAndroidPrayerSchedule(cfg, true, 'hi', {
      ...DEFAULT_USER_REMINDER_PREFS,
      enabled: true,
      sehriEnabled: false,
      sehriAtEndTime: false,
      iftarEnabled: false,
      iftarAtStartTime: false,
    });
    assert.equal(store.get('284'), store.get('275'), 'Full 9-minute Doze catch-up window for -10m Athan must match when Sehri alerts are disabled');
    // Restore default schedule for remaining assertions
    syncNativeAndroidPrayerSchedule(cfg, true);

    // Day 1 (Friday, dayBase = 1440): Jumuah replaces Dhuhr (12:15 = 735m, Jamaat 12:45 = 765m)
    const jumA = toMin(cfg.jumah.adhan);
    const jumJ = toMin(cfg.jumah.jamaat);
    assert.ok(store.get(String(1440 + jumA - 10))?.includes('जुम्मा'));
    assert.ok(store.get(String(1440 + jumA))?.includes('जुम्मा'));
    assert.ok(store.get(String(1440 + jumJ - 10))?.includes('जुम्मा'));
    assert.ok(store.get(String(1440 + jumJ))?.includes('जुम्मा'));

    // Now change Fajr Jamaat from 05:15 (315m) to 05:20 (320m) and verify old keys 305..309 are removed and 310/320 are set
    cfg.prayers[0].jamaat = '05:20';
    syncNativeAndroidPrayerSchedule(cfg, true);
    assert.equal(store.has('305'), false);
    assert.equal(store.has('309'), false);
    assert.ok(store.get('310')?.includes('05:20 AM'));
    assert.ok(store.get('319')?.includes('05:20 AM'));
    assert.ok(store.get('320')?.includes('05:20 AM'));

    // Verify scheduleNativeClosedAppAlert populates __NOTIFY_TITLE__, resets __PENDING_READY__, and triggers __NOTIFY_DELAY_5S__
    scheduleNativeClosedAppAlert('🔔 टेस्ट अलर्ट', 'ऐप बंद होने पर अलर्ट टेस्ट');
    assert.equal(store.get('__NOTIFY_TITLE__'), '🔔 टेस्ट अलर्ट');
    assert.equal(store.get('__PENDING_READY__'), '');
    assert.equal(store.get('__NOTIFY_DELAY_5S__'), 'ऐप बंद होने पर अलर्ट टेस्ट');
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('Language Settings: persists English/Hindi across raw schema, storage, left-card slides, and notifications', async () => {
  const {
    normalizeLanguage,
    saveAppLanguage,
    loadAppLanguage,
    serializeConfigToRawSchema,
    parseRawSchemaToConfig,
    buildLeftCardSlides,
    buildNoticeNotification,
    checkPrayerTimeChanges,
    checkAllDuePrayerReminders,
  } = await import('./prayerLogic');

  assert.equal(normalizeLanguage('hi'), 'hi');
  assert.equal(normalizeLanguage('hindi'), 'hi');
  assert.equal(normalizeLanguage('en'), 'en');
  assert.equal(normalizeLanguage(undefined), 'en');

  const lsStore = new Map<string, string>();
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => lsStore.set(k, String(v)),
  };
  g.window = { localStorage: g.localStorage };
  try {
    saveAppLanguage('hi');
    assert.equal(loadAppLanguage(), 'hi');

    saveAppLanguage('en');
    assert.equal(loadAppLanguage(), 'en');

    const cfgHi = clone(defaultConfig);
    cfgHi.language = 'hi';
    const rawHi = serializeConfigToRawSchema(cfgHi);
    assert.equal(rawHi.lang, 'hi');
    assert.equal(rawHi.ui.lang, 'hi');

    const parsedHi = parseRawSchemaToConfig(rawHi);
    assert.equal(parsedHi.language, 'hi');

    // Verify slides and notifications localize between English and Hindi
    const hijriInfo = computeHijriAndRamadan(new Date(), 0);
    const slidesEn = buildLeftCardSlides({ ...cfgHi, language: 'en' }, hijriInfo);
    const slidesHi = buildLeftCardSlides({ ...cfgHi, language: 'hi' }, hijriInfo);
    assert.equal(slidesEn[1].title, 'RAMADAN COUNTDOWN');
    assert.equal(slidesHi[1].title, 'रमज़ान की आमद');

    const noticeEn = buildNoticeNotification('Jumuah at 1 PM', 'Jama Masjid', 'en');
    const noticeHi = buildNoticeNotification('Jumuah at 1 PM', 'Jama Masjid', 'hi');
    assert.ok(noticeEn.title.includes('Masjid Notice'));
    assert.ok(noticeHi.title.includes('मस्जिद ऐलान'));

    const nextCfg = clone(cfgHi);
    nextCfg.prayers[0].jamaat = '05:25';
    const tcEn = checkPrayerTimeChanges(cfgHi, nextCfg, 'Jama Masjid', 'en');
    const tcHi = checkPrayerTimeChanges(cfgHi, nextCfg, 'Jama Masjid', 'hi');
    assert.ok(tcEn?.title.includes('Prayer Time Updated'));
    assert.ok(tcHi?.title.includes('नमाज़ के वक़्त में बदलाव'));

    const prefs = {
      enabled: true,
      beforeAthanMin: 10,
      beforeJamaatMin: 10,
      jumuahLeadMin: 10,
      playSound: true,
      vibrate: true,
    };
    const athan10Sec = (toMin(cfgHi.prayers[0].adhan) - 10) * 60 + 5;
    const dueEn = checkAllDuePrayerReminders(
      cfgHi.prayers,
      cfgHi.jumah,
      prefs,
      athan10Sec,
      false,
      'Jama Masjid',
      '2026-11-11',
      undefined,
      'en'
    );
    assert.equal(dueEn.length, 1);
    assert.ok(dueEn[0].body.includes('10 minutes remaining'));
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('Tick-Tick Volume Settings appears only once under Active Namaz Settings and NOT under Masjid Information, and Language Settings is in Main Menu', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const tvSettingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'),
    'utf8'
  );
  const mobileWebSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'),
    'utf8'
  );
  const mobileHtmlSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'public/mobile-settings.html'),
    'utf8'
  );

  // 1. TV Settings (SettingsPage.tsx):
  // Language settings option in NAV_ITEMS and selPage === 'lang'
  assert.ok(tvSettingsSrc.includes("id: 'lang'"), 'TV Settings must include Language settings in NAV_ITEMS');
  assert.ok(tvSettingsSrc.includes("selPage === 'lang'"), 'TV Settings must render Language settings page');
  // Tick-Tick Volume Adjustment must NOT appear inside selPage === 'masjid'
  const tvMasjidBlock = tvSettingsSrc.split("selPage === 'masjid'")[1]?.split("selPage === 'loc'")[0] || '';
  assert.equal(
    tvMasjidBlock.includes('tickVolumes.'),
    false,
    'TV Settings Masjid Information must NOT contain Tick-Tick Volume Adjustment'
  );
  // Tick-Tick Volume Adjustment MUST appear once inside selPage === 'namaz'
  const tvNamazBlock = tvSettingsSrc.split("selPage === 'namaz'")[1]?.split("selPage === 'ann'")[0] || '';
  assert.equal(
    tvNamazBlock.includes('tickVolumes.'),
    true,
    'TV Settings Active Namaz Settings must contain Tick-Tick Volume Adjustment'
  );

  // 2. Mobile Settings React (MobileSettingsWeb.tsx):
  const mobMasjidBlock = mobileWebSrc.split("activeTab === 'masjid'")[1]?.split("activeTab === 'loc'")[0] || '';
  assert.equal(
    mobMasjidBlock.includes('tickVolumes.'),
    false,
    'MobileSettingsWeb Masjid Information must NOT contain Tick-Tick Volume Adjustment'
  );
  const mobNamazBlock = mobileWebSrc.split("activeTab === 'namaz'")[1]?.split("activeTab === 'ann'")[0] || '';
  assert.equal(
    mobNamazBlock.includes('tickVolumes.'),
    true,
    'MobileSettingsWeb Active Namaz Settings must contain Tick-Tick Volume Adjustment'
  );

  // 3. Standalone Mobile HTML (public/mobile-settings.html):
  const htmlMasjidBlock = mobileHtmlSrc.split('activeTab === "masjid"')[1]?.split('activeTab === "loc"')[0] || '';
  assert.equal(
    htmlMasjidBlock.includes('stepTickVolume'),
    false,
    'mobile-settings.html Masjid Information must NOT contain Tick-Tick Volume Adjustment'
  );
  const htmlNamazBlock = mobileHtmlSrc.split('activeTab === "namaz"')[1]?.split('activeTab === "ann"')[0] || '';
  assert.equal(
    htmlNamazBlock.includes('stepTickVolume'),
    true,
    'mobile-settings.html Active Namaz Settings must contain Tick-Tick Volume Adjustment'
  );
});

test('All MasjidConfig parameters round-trip and all 4 downloadable APKs contain the latest web bundle (Language Settings + single Tick-Tick Volume)', async () => {
  const fs = await import('node:fs');
  const zlib = await import('node:zlib');

  // 1. Verify every parameter round-trips cleanly through serializeConfigToRawSchema / parseRawSchemaToConfig
  const customCfg = clone(defaultConfig);
  customCfg.masjid = 'Jama Masjid Test';
  customCfg.masjidShort = 'TestSub';
  customCfg.masjidAddr = 'Test Address 123';
  customCfg.hijriOffset = -2;
  customCfg.uiScale = 110;
  customCfg.mobilePin = '4567';
  customCfg.language = 'hi';
  customCfg.annEnabled = true;
  customCfg.annText = 'Custom test announcement';
  customCfg.annSpeed = 8;
  customCfg.prayers[0] = { ...customCfg.prayers[0], adhan: '04:30', offset: 25, jamaat: '04:55', on: true };
  customCfg.prayers[1] = { ...customCfg.prayers[1], adhan: '12:45', offset: 20, jamaat: '13:05', on: true };
  customCfg.prayers[2] = { ...customCfg.prayers[2], adhan: '15:50', offset: 15, jamaat: '16:05', on: true };
  customCfg.prayers[3] = { ...customCfg.prayers[3], auto: false, adhan: '17:20', offset: 3, jo: 6, jamaat: '17:26', on: true };
  customCfg.prayers[4] = { ...customCfg.prayers[4], adhan: '19:40', offset: 15, jamaat: '19:55', on: true };
  customCfg.jumah = { ...customCfg.jumah, adhan: '12:35', offset: 35, jamaat: '13:10', on: true };
  customCfg.sp.tar = { ...customCfg.sp.tar, on: true, time: '20:15' };
  customCfg.sp.fitr = { ...customCfg.sp.fitr, on: true, time: '07:45' };
  customCfg.sp.adha = { ...customCfg.sp.adha, on: true, time: '07:15' };
  customCfg.ram = {
    on: true,
    sehri: '04:15',
    iftar: '17:22',
    autoCalc: false,
    rozaDayOn: true,
    remainingDaysOn: true,
    rozaDayOverride: 12,
    remainingDaysOverride: 18,
  };
  customCfg.cd = { beforeAthanShow: 25, athanCountdown: 4, jamaatCountdown: 5 };
  customCfg.loc = { ...customCfg.loc, lat: 24.1234, lng: 86.5678, sunriseOffsetMin: -3, sunsetOffsetMin: 4 };
  customCfg.api = { ...customCfg.api, method: '2', school: '0' };
  customCfg.dur = { fajr: 8, dhuhr: 9, asr: 7, maghrib: 6, isha: 10, jumuah: 12 };
  customCfg.tickVolumes = { fajr: 11, dhuhr: 14, asr: 16, maghrib: 18, isha: 20, jumuah: 25 };
  customCfg.tickVolume = 11;

  const raw = serializeConfigToRawSchema(customCfg);
  const restored = parseRawSchemaToConfig(raw);
  assert.equal(restored.masjid, 'Jama Masjid Test');
  assert.equal(restored.masjidShort, 'TestSub');
  assert.equal(restored.masjidAddr, 'Test Address 123');
  assert.equal(restored.hijriOffset, -2);
  assert.equal(restored.uiScale, 110);
  assert.equal(restored.mobilePin, '4567');
  assert.equal(restored.language, 'hi');
  assert.equal(restored.annEnabled, true);
  assert.equal(restored.annText, 'Custom test announcement');
  assert.equal(restored.annSpeed, 8);
  assert.equal(restored.prayers[0].adhan, '04:30');
  assert.equal(restored.prayers[0].jamaat, '04:55');
  assert.equal(restored.prayers[3].auto, false);
  assert.equal(restored.prayers[3].adhan, '17:20');
  assert.equal(restored.prayers[3].jamaat, '17:26');
  assert.equal(restored.jumah.adhan, '12:35');
  assert.equal(restored.jumah.jamaat, '13:10');
  assert.equal(restored.sp.tar.on, true);
  assert.equal(restored.sp.tar.time, '20:15');
  assert.equal(restored.ram.on, true);
  assert.equal(restored.ram.sehri, '04:15');
  assert.equal(restored.ram.iftar, '17:22');
  assert.equal(restored.ram.rozaDayOverride, 12);
  assert.equal(restored.cd.beforeAthanShow, 25);
  assert.equal(restored.cd.athanCountdown, 4);
  assert.equal(restored.cd.jamaatCountdown, 5);
  assert.equal(restored.loc.lat, 24.1234);
  assert.equal(restored.loc.lng, 86.5678);
  assert.equal(restored.loc.sunriseOffsetMin, -3);
  assert.equal(restored.loc.sunsetOffsetMin, 4);
  assert.equal(restored.api.method, '2');
  assert.equal(restored.api.school, '0');
  assert.deepEqual(restored.dur, { fajr: 8, dhuhr: 9, asr: 7, maghrib: 6, isha: 10, jumuah: 12 });
  assert.deepEqual(restored.tickVolumes, { fajr: 11, dhuhr: 14, asr: 16, maghrib: 18, isha: 20, jumuah: 25 });

  // 2. Verify all 4 downloadable APKs contain the updated JS & HTML bundle inside assets/www/ and assets/public/
  for (const apkPath of [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
    'public/MasjidMobile-Alerts.apk',
  ]) {
    const apk = fs.readFileSync(apkPath);
    const eocdOffset = apk.length - 22;
    const cdOffset = apk.readUInt32LE(eocdOffset + 16);
    const centralDir = apk.subarray(cdOffset, eocdOffset);

    let cdPos = 0;
    let wwwJsText = '';
    let pubJsText = '';
    let wwwMobileHtml = '';
    while (cdPos < centralDir.length) {
      const method = centralDir.readUInt16LE(cdPos + 10);
      const compSize = centralDir.readUInt32LE(cdPos + 20);
      const nameLen = centralDir.readUInt16LE(cdPos + 28);
      const cdExtraLen = centralDir.readUInt16LE(cdPos + 30);
      const commentLen = centralDir.readUInt16LE(cdPos + 32);
      const lfhOff = centralDir.readUInt32LE(cdPos + 42);
      const name = centralDir.subarray(cdPos + 46, cdPos + 46 + nameLen).toString('utf8');

      if (
        (name.startsWith('assets/www/assets/index-') && name.endsWith('.js')) ||
        (name.startsWith('assets/public/assets/index-') && name.endsWith('.js')) ||
        name === 'assets/www/mobile-settings.html'
      ) {
        const lfhNameLen = apk.readUInt16LE(lfhOff + 26);
        const lfhExtraLen = apk.readUInt16LE(lfhOff + 28);
        const dataOffset = lfhOff + 30 + lfhNameLen + lfhExtraLen;
        const rawSlice = apk.subarray(dataOffset, dataOffset + compSize);
        const inflated = method === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
        const txt = inflated.toString('utf8');
        if (name.startsWith('assets/www/assets/index-')) wwwJsText = txt;
        if (name.startsWith('assets/public/assets/index-')) pubJsText = txt;
        if (name === 'assets/www/mobile-settings.html') wwwMobileHtml = txt;
      }
      cdPos += 46 + nameLen + cdExtraLen + commentLen;
    }

    assert.ok(wwwJsText.length > 100000, `${apkPath} must contain compiled assets/www/assets/index-*.js`);
    assert.ok(pubJsText.length > 100000, `${apkPath} must contain compiled assets/public/assets/index-*.js`);
    assert.equal(
      wwwJsText.includes('masjid_app_language_v1'),
      true,
      `${apkPath} assets/www JS bundle must include masjid_app_language_v1 (Language Settings)`
    );
    assert.equal(
      wwwJsText.includes('Language settings'),
      true,
      `${apkPath} assets/www JS bundle must include Language settings menu option`
    );
    assert.equal(
      pubJsText.includes('masjid_app_language_v1'),
      true,
      `${apkPath} assets/public JS bundle must include masjid_app_language_v1`
    );
    assert.equal(
      wwwMobileHtml.includes('mobileSplashScreen'),
      true,
      `${apkPath} assets/www/mobile-settings.html must include mobileSplashScreen`
    );
    assert.equal(
      wwwMobileHtml.includes('drawerLangSection'),
      false,
      `${apkPath} assets/www/mobile-settings.html must not include drawerLangSection`
    );
  }
});

test('Mobile Notification System (4 Requirements): reliable 120s delivery, persistent single-fire deduplication, true-only time-change alerts, and <10m Athan/Jamaat interval support in foreground & closed-app schedule', async () => {
  const {
    checkAllDuePrayerReminders,
    checkPrayerTimeChanges,
    serializePrayerScheduleSnapshot,
    syncNativeAndroidPrayerSchedule,
    loadFiredAlertKeys,
    persistFiredAlertKey,
    clearFiredAlertKeysForPrayers,
  } = await import('./prayerLogic');

  const store = new Map<string, string>();
  const lsStore = new Map<string, string>();
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => lsStore.set(k, String(v)),
  };
  g.window = {
    localStorage: g.localStorage,
    AndroidStorage: {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string | null) => {
        if (v === null || v === undefined) {
          store.delete(k);
        } else {
          store.set(k, String(v));
        }
      },
    },
  };

  try {
    const cfg = clone(defaultConfig);
    // Set Maghrib with a 5-minute interval (<10m): Athan 17:14 (1034m), Jamaat 17:19 (1039m)
    cfg.sunset = '17:12';
    cfg.prayers[3] = {
      ...cfg.prayers[3],
      auto: true,
      offset: 2,
      jo: 5,
      adhan: '17:14',
      jamaat: '17:19',
      on: true,
    };
    // Set Isha with a 2-minute interval (<10m): Athan 19:15 (1155m), Jamaat 19:17 (1157m)
    cfg.prayers[4] = {
      ...cfg.prayers[4],
      adhan: '19:15',
      offset: 2,
      jamaat: '19:17',
      on: true,
    };
    // Set Asr with an exact 10-minute interval (===10m): Athan 15:50 (950m), Jamaat 16:00 (960m)
    cfg.prayers[2] = {
      ...cfg.prayers[2],
      adhan: '15:50',
      offset: 10,
      jamaat: '16:00',
      on: true,
    };

    const prefs = { ...DEFAULT_USER_REMINDER_PREFS, enabled: true };
    const firedSet = loadFiredAlertKeys();

    // Requirement 1 & 2: Reliable delivery even when background timer wakes up 75s late (within 120s window), and fires ONLY ONCE
    const maghribAthan10LateSec = toMin('17:04') * 60 + 75; // 1m15s after 17:04 trigger
    const due1 = checkAllDuePrayerReminders(
      cfg.prayers,
      cfg.jumah,
      prefs,
      maghribAthan10LateSec,
      false,
      cfg.masjid,
      '2026-11-11',
      firedSet,
      'en'
    );
    assert.equal(due1.length, 1, 'Must catch scheduled reminder at +75s within 120s reliable window');
    assert.equal(due1[0].key, '2026-11-11-MAGHRIB-ATHAN-10');
    persistFiredAlertKey(due1[0].key, firedSet);

    // Reloading fired keys from localStorage suppresses duplicate firing at +95s
    const reloadedFiredSet = loadFiredAlertKeys();
    assert.equal(reloadedFiredSet.has('2026-11-11-MAGHRIB-ATHAN-10'), true);
    const dueDuplicate = checkAllDuePrayerReminders(
      cfg.prayers,
      cfg.jumah,
      prefs,
      toMin('17:04') * 60 + 95,
      false,
      cfg.masjid,
      '2026-11-11',
      reloadedFiredSet,
      'en'
    );
    assert.equal(dueDuplicate.length, 0, 'Must never send duplicate notification for already-fired key');

    // Requirement 4: <10m interval between Athan and Jamaat (Maghrib 5m gap & Isha 2m gap) delivers BOTH Athan and Jamaat notifications
    // Maghrib Jamaat -10m at 17:09, Maghrib Athan 0m at 17:14, Maghrib Jamaat 0m at 17:19
    const dueMaghribJ10 = checkAllDuePrayerReminders(cfg.prayers, cfg.jumah, prefs, toMin('17:09') * 60, false, cfg.masjid, '2026-11-11', reloadedFiredSet, 'en');
    assert.equal(dueMaghribJ10.some((d) => d.key === '2026-11-11-MAGHRIB-JAMAAT-10'), true, 'Maghrib Jamaat -10m must fire at 17:09');
    const dueMaghribA0 = checkAllDuePrayerReminders(cfg.prayers, cfg.jumah, prefs, toMin('17:14') * 60, false, cfg.masjid, '2026-11-11', reloadedFiredSet, 'en');
    assert.equal(dueMaghribA0.some((d) => d.key === '2026-11-11-MAGHRIB-ATHAN-0'), true, 'Maghrib Athan 0m must fire at 17:14');
    const dueMaghribJ0 = checkAllDuePrayerReminders(cfg.prayers, cfg.jumah, prefs, toMin('17:19') * 60, false, cfg.masjid, '2026-11-11', reloadedFiredSet, 'en');
    assert.equal(dueMaghribJ0.some((d) => d.key === '2026-11-11-MAGHRIB-JAMAAT-0'), true, 'Maghrib Jamaat 0m must fire at 17:19 (5m after Athan)');

    // When interval is 10m (Asr Athan 15:50, Jamaat 16:00), at 15:50 BOTH Asr Athan 0m AND Asr Jamaat -10m are returned
    const dueAsr1550 = checkAllDuePrayerReminders(cfg.prayers, cfg.jumah, prefs, toMin('15:50') * 60, false, cfg.masjid, '2026-11-11', reloadedFiredSet, 'en');
    assert.equal(dueAsr1550.some((d) => d.key === '2026-11-11-ASR-ATHAN-0'), true, 'Asr Athan 0m must fire at 15:50');
    assert.equal(dueAsr1550.some((d) => d.key === '2026-11-11-ASR-JAMAAT-10'), true, 'Asr Jamaat -10m must also fire at 15:50');

    // Verify closed-app native Android schedule (syncNativeAndroidPrayerSchedule) for <10m and ===10m intervals:
    syncNativeAndroidPrayerSchedule(cfg, true, 'en');
    // Maghrib (Athan 1034, Jamaat 1039):
    // 1024..1028 = Athan 10m, 1029..1033 = Jamaat 10m, 1034..1038 = Athan 0m, 1039..1051 = Jamaat 0m
    assert.ok(store.get('1024')?.includes('Maghrib Athan'), '1024 must be Maghrib Athan -10m');
    assert.ok(store.get('1028')?.includes('Maghrib Athan'), '1028 must be Maghrib Athan -10m catch-up');
    assert.ok(store.get('1029')?.includes('Maghrib Jamaat'), '1029 must be Maghrib Jamaat -10m (not overwritten by Athan)');
    assert.ok(store.get('1033')?.includes('Maghrib Jamaat'), '1033 must be Maghrib Jamaat -10m catch-up (not overwritten by Athan)');
    assert.ok(store.get('1034')?.includes('Maghrib Athan'), '1034 must be Maghrib Athan 0m');
    assert.ok(store.get('1038')?.includes('Maghrib Athan'), '1038 must be Maghrib Athan 0m catch-up');
    assert.ok(store.get('1039')?.includes('Maghrib Jamaat is starting'), '1039 must be Maghrib Jamaat 0m');
    assert.ok(store.get('1042')?.includes('Maghrib Jamaat is starting'), '1042 must be Maghrib Jamaat 0m catch-up (not overwritten by Athan 12m window)');

    // Isha (Athan 1155, Jamaat 1157, 2m apart):
    assert.ok(store.get('1145')?.includes('Isha Athan'), '1145 must be Isha Athan -10m');
    assert.ok(store.get('1147')?.includes('Isha Jamaat'), '1147 must be Isha Jamaat -10m');
    assert.ok(store.get('1155')?.includes('Isha Athan'), '1155 must be Isha Athan 0m');
    assert.ok(store.get('1157')?.includes('Isha Jamaat is starting'), '1157 must be Isha Jamaat 0m');
    assert.ok(store.get('1160')?.includes('Isha Jamaat is starting'), '1160 must be Isha Jamaat 0m catch-up');

    // Asr (Athan 950, Jamaat 960, 10m apart -> minute 950 combines both Athan 0m and Jamaat -10m):
    assert.ok(store.get('950')?.includes('It is time for Asr Athan'), '950 must include Asr Athan 0m');
    assert.ok(store.get('950')?.includes('10 minutes remaining for Asr Jamaat'), '950 must also include Asr Jamaat -10m');

    // Requirement 3: Prayer Time Change Notifications (both automatic Maghrib sunset shift AND manual TV/Mobile settings change)
    // 3a) Automatic sunset shift on auto-Maghrib (e.g. sunset shifts to 17:08 -> Maghrib Athan 17:10, Jamaat 17:15) MUST trigger a notification once
    const snapBeforeSun = serializePrayerScheduleSnapshot(cfg);
    const cfgAfterSun = clone(cfg);
    cfgAfterSun.sunset = '17:08';
    cfgAfterSun.prayers[3].adhan = '17:10';
    cfgAfterSun.prayers[3].jamaat = '17:15';
    const maghribAutoAlert = checkPrayerTimeChanges(snapBeforeSun, cfgAfterSun, cfg.masjid, 'en');
    assert.ok(
      maghribAutoAlert,
      'Automatic daily sunset shift on auto-Maghrib must trigger a Prayer Time Change notification'
    );
    assert.equal(maghribAutoAlert?.key, 'timechange-MAGHRIB-17:10-17:15');
    assert.ok(maghribAutoAlert?.body.includes('05:14 PM → 05:10 PM'));
    assert.ok(maghribAutoAlert?.body.includes('05:19 PM → 05:15 PM'));

    // 3b) Actual manual change from TV Settings Page or Mobile Admin (e.g. Dhuhr Jamaat changed to 13:30) MUST trigger once with a deterministic key
    const cfgManualEdit = clone(cfgAfterSun);
    cfgManualEdit.prayers[1].jamaat = '13:30';
    const snapAfterSun = serializePrayerScheduleSnapshot(cfgAfterSun);
    const tcAlert = checkPrayerTimeChanges(snapAfterSun, cfgManualEdit, cfg.masjid, 'en');
    assert.ok(tcAlert, 'Actual prayer time change must trigger notification');
    assert.equal(tcAlert?.key, 'timechange-DHUHR-11:36-13:30');
    persistFiredAlertKey(tcAlert!.key, reloadedFiredSet);
    assert.equal(reloadedFiredSet.has(tcAlert!.key), true, 'Deterministic timechange key prevents repeat firing');

    // 3c) Same-day prayer time edit must clear old fired keys for that prayer so the newly updated time fires reliably
    persistFiredAlertKey('2026-11-11-MAGHRIB-ATHAN-0', reloadedFiredSet);
    persistFiredAlertKey('2026-11-11-MAGHRIB-JAMAAT-0', reloadedFiredSet);
    persistFiredAlertKey('2026-11-11-ASR-ATHAN-0', reloadedFiredSet);
    clearFiredAlertKeysForPrayers(['MAGHRIB'], reloadedFiredSet);
    assert.equal(reloadedFiredSet.has('2026-11-11-MAGHRIB-ATHAN-0'), false, 'Updated prayer fired key must be cleared');
    assert.equal(reloadedFiredSet.has('2026-11-11-MAGHRIB-JAMAAT-0'), false, 'Updated prayer Jamaat fired key must be cleared');
    assert.equal(reloadedFiredSet.has('2026-11-11-ASR-ATHAN-0'), true, 'Unchanged prayer fired key must remain intact');

    // Verify delayed background timer (+6m = 360s late) still catches scheduled prayer alert and fires once
    const dueMaghribLateWake = checkAllDuePrayerReminders(
      cfg.prayers,
      cfg.jumah,
      prefs,
      toMin('17:14') * 60 + 360,
      false,
      cfg.masjid,
      '2026-11-11',
      reloadedFiredSet,
      'en'
    );
    assert.equal(
      dueMaghribLateWake.some((d) => d.key === '2026-11-11-MAGHRIB-ATHAN-0'),
      true,
      'Maghrib Athan 0m must still fire when background timer wakes up 6 minutes late'
    );
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('verifyNotificationScheduleIntegrity and background service diagnostic logs verify all 140 weekly triggers, Doze catch-up slots, and <10m intervals', async () => {
  const {
    verifyNotificationScheduleIntegrity,
    appendBackgroundServiceLog,
    loadLocalBackgroundServiceLogs,
    sanitizeBgLogEntry,
  } = await import('./prayerLogic');

  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const lsStore = new Map<string, string>();
  const mockLs = {
    getItem: (k: string) => (lsStore.has(k) ? lsStore.get(k)! : null),
    setItem: (k: string, v: string) => lsStore.set(k, String(v)),
    removeItem: (k: string) => lsStore.delete(k),
  };
  g.window = { localStorage: mockLs };
  g.localStorage = mockLs;

  try {
    const cfg = clone(defaultConfig);
    // Set Maghrib to 5m interval (17:14 -> 17:19) and Isha to 2m interval (19:15 -> 19:17)
    cfg.prayers[3] = { ...cfg.prayers[3], name: 'MAGHRIB', adhan: '17:14', jamaat: '17:19', on: true };
    cfg.prayers[4] = { ...cfg.prayers[4], name: 'ISHA', adhan: '19:15', jamaat: '19:17', on: true };

    const summary = verifyNotificationScheduleIntegrity(cfg, new Date('2026-11-11T10:00:00Z'));
    assert.equal(summary.totalWeeklyTriggers, 140, '7 days × 5 prayers × 4 triggers must equal 140 weekly triggers');
    assert.ok(summary.totalDozeCatchUpSlots > 40, 'Doze catch-up slots must cover active daily minute slots');
    assert.equal(summary.shortGapPrayersVerified.length, 6, 'Must verify all 5 daily prayers plus Jumuah');

    const maghribRow = summary.shortGapPrayersVerified.find((r) => r.prayer === 'Maghrib');
    assert.ok(maghribRow);
    assert.equal(maghribRow?.gapMin, 5);
    assert.equal(maghribRow?.allFourIndependent, true);

    const ishaRow = summary.shortGapPrayersVerified.find((r) => r.prayer === 'Isha');
    assert.ok(ishaRow);
    assert.equal(ishaRow?.gapMin, 2);
    assert.equal(ishaRow?.allFourIndependent, true);

    assert.ok(summary.nextUpcomingTriggers.length > 0, 'Must compute next upcoming triggers');

    // Append a diagnostic log entry and verify deduplication & sanitization
    const createdEntry = appendBackgroundServiceLog(
      {
        source: 'MOBILE_WEB',
        category: 'SCHEDULE',
        status: 'VERIFIED',
        key: 'schedule-test-key-1',
        title: 'Schedule Integrity Verified',
        detail: '140 weekly triggers verified',
      },
      false
    );
    assert.equal(createdEntry.key, 'schedule-test-key-1');

    const loaded = loadLocalBackgroundServiceLogs();
    assert.ok(loaded.some((e) => e.key === 'schedule-test-key-1'));

    const sanitized = sanitizeBgLogEntry({
      id: 'log-1',
      timestamp: 1762850000000,
      istTime: '11 Nov, 03:30:00 pm IST',
      source: 'FIRESTORE_SYNC',
      category: 'TIME_CHANGE',
      status: 'FIRED',
      key: 'timechange-FAJR-04:45-05:15',
      title: 'Prayer Time Updated',
      detail: 'Fajr Jamaat updated to 05:15',
    });
    assert.ok(sanitized);
    assert.equal(sanitized?.category, 'TIME_CHANGE');
    assert.equal(sanitized?.status, 'FIRED');
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('Mobile App Splash Screen renders lightweight pure-SVG Jama Masjid emblem (zero video) in React bundle, mobile-settings.html, and MasjidMobile-Alerts.apk', async () => {
  const fs = await import('fs');
  const zlib = await import('zlib');

  const mobileHtml = fs.readFileSync('public/mobile-settings.html', 'utf8');
  assert.equal(mobileHtml.includes('id="mobileSplashScreen"'), true);
  assert.equal(mobileHtml.includes('data-testid="mobile-splash-emblem"'), true);
  assert.equal(mobileHtml.includes('Jama Masjid App'), true);
  assert.equal(mobileHtml.includes('mobile-splash.mp4'), false, 'Standalone mobile HTML must not reference slow mobile-splash.mp4');
  assert.equal(mobileHtml.includes('data-testid="mobile-splash-video"'), false, 'Standalone mobile HTML must not mount video splash');
  assert.equal(mobileHtml.includes('Tap to Continue'), false);
  assert.equal(mobileHtml.includes('splash-enter-btn'), false);

  const apk = fs.readFileSync('public/MasjidMobile-Alerts.apk');
  const eocdOffset = apk.length - 22;
  const cdOffset = apk.readUInt32LE(eocdOffset + 16);
  let cdPos = cdOffset;
  let wwwJsText = '';
  let wwwCssText = '';
  let wwwMobileHtml = '';
  let wwwIndexHtml = '';
  let hasMobileSplashMp4 = false;

  while (cdPos < eocdOffset) {
    const method = apk.readUInt16LE(cdPos + 10);
    const compSize = apk.readUInt32LE(cdPos + 20);
    const nameLen = apk.readUInt16LE(cdPos + 28);
    const cdExtraLen = apk.readUInt16LE(cdPos + 30);
    const commentLen = apk.readUInt16LE(cdPos + 32);
    const lfhOff = apk.readUInt32LE(cdPos + 42);
    const name = apk.subarray(cdPos + 46, cdPos + 46 + nameLen).toString('utf8');

    if (name.endsWith('mobile-splash.mp4')) {
      hasMobileSplashMp4 = true;
    } else if (
      (name.startsWith('assets/www/assets/index-') && (name.endsWith('.js') || name.endsWith('.css'))) ||
      name === 'assets/www/mobile-settings.html' ||
      name === 'assets/www/index.html'
    ) {
      const lfhNameLen = apk.readUInt16LE(lfhOff + 26);
      const lfhExtraLen = apk.readUInt16LE(lfhOff + 28);
      const dataOffset = lfhOff + 30 + lfhNameLen + lfhExtraLen;
      const rawSlice = apk.subarray(dataOffset, dataOffset + compSize);
      const inflated = method === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
      const txt = inflated.toString('utf8');
      if (name.startsWith('assets/www/assets/index-') && name.endsWith('.js')) wwwJsText = txt;
      if (name.startsWith('assets/www/assets/index-') && name.endsWith('.css')) wwwCssText = txt;
      if (name === 'assets/www/mobile-settings.html') wwwMobileHtml = txt;
      if (name === 'assets/www/index.html') wwwIndexHtml = txt;
    }
    cdPos += 46 + nameLen + cdExtraLen + commentLen;
  }

  assert.equal(wwwIndexHtml.includes('bg-[#FDFBF7]'), true, 'Mobile APK HTML must start on warm off-white splash background #FDFBF7');
  assert.equal(wwwJsText.includes('mobile-splash-screen'), true);
  assert.equal(wwwJsText.includes('mobile-splash-emblem'), true);
  assert.equal(wwwJsText.includes('Jama Masjid App'), true);
  assert.equal(wwwJsText.includes('mobile-splash-video'), false, 'Mobile bundle must not include slow mobile-splash-video');
  assert.equal(wwwJsText.includes('mobile-splash.mp4'), false, 'Mobile bundle must not reference mobile-splash.mp4');
  assert.equal(wwwCssText.includes('masjid-mobile-splash-screen'), true);
  assert.equal(wwwCssText.includes('msRingDrawClockwise'), true);
  assert.equal(wwwMobileHtml.includes('mobile-splash-emblem'), true);
  assert.equal(wwwMobileHtml.includes('mobile-splash-ring-arc'), true);
  assert.equal(wwwMobileHtml.includes('mobile-splash.mp4'), false);
  assert.equal(hasMobileSplashMp4, false, 'MasjidMobile-Alerts.apk must not bundle unused mobile-splash.mp4');
});

test('Auto Sunrise/Sunset Maghrib sync never pushes unhydrated defaultConfig over Firestore on fresh boot', async () => {
  const fs = await import('fs');
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  const mobileSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');

  assert.equal(
    tvSrc.includes('hasHydratedFromCloudRef') && tvSrc.includes('if (hasHydratedFromCloudRef.current)'),
    true,
    'TvSimulator must gate loadSunTimes saveConfigToStorage behind hasHydratedFromCloudRef'
  );
  assert.equal(
    mobileSrc.includes('hasHydratedFromCloudRef') &&
      mobileSrc.includes('if (!hasHydratedFromCloudRef.current) return;') &&
      mobileSrc.includes('saveConfigToStorage(next, false'),
    true,
    'MobileSettingsWeb must gate syncSunAndMaghrib behind hasHydratedFromCloudRef and save locally only'
  );

  const prayerLogicSrc = fs.readFileSync('src/utils/prayerLogic.ts', 'utf8');
  const firebaseSrc = fs.readFileSync('src/firebase.ts', 'utf8');
  assert.equal(prayerLogicSrc.includes('hijriOffset: typeof rawPayload.hijriOffset'), true);
  assert.equal(firebaseSrc.includes('hijriOffset: typeof rawPayload.hijriOffset'), true);
});

test('Mobile app home screen is simplified (Disable Alerts only in hamburger menu, no APK download) and time editing is optimized', async () => {
  const fs = await import('fs');
  const mobileReactSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  const mobileHtmlSrc = fs.readFileSync('public/mobile-settings.html', 'utf8');

  // 1. Disable Alerts card removed from Home screen; kept exclusively in hamburger menu
  assert.equal(mobileReactSrc.includes('public-enable-alerts-btn'), false, 'MobileSettingsWeb must not render Home screen alerts card');
  assert.equal(mobileReactSrc.includes('menu-item-toggle-alerts'), true, 'MobileSettingsWeb must keep Disable Alerts inside hamburger menu');
  assert.equal(mobileHtmlSrc.includes('id="pubApkAlertBar"'), false, 'mobile-settings.html must not render Home screen alerts/APK card');
  assert.equal(mobileHtmlSrc.includes('id="drawerBtnNotif"'), true, 'mobile-settings.html must keep Disable Alerts inside hamburger menu');

  // 2. APK download option completely removed from Mobile App (both React and standalone HTML)
  assert.equal(mobileReactSrc.includes('menu-item-download-mobile-apk'), false, 'MobileSettingsWeb must not include APK download in hamburger menu');
  assert.equal(mobileReactSrc.includes('public-download-apk-btn'), false, 'MobileSettingsWeb must not include APK download on Home screen');
  assert.equal(mobileReactSrc.includes('MasjidMobile-Alerts.apk'), false, 'MobileSettingsWeb must not reference APK download URL anywhere');
  assert.equal(mobileHtmlSrc.includes('id="drawerBtnApk"'), false, 'mobile-settings.html must not include APK download in drawer');
  assert.equal(mobileHtmlSrc.includes('id="pubDownloadApkBtn"'), false, 'mobile-settings.html must not include APK download on Home screen');
  assert.equal(mobileHtmlSrc.includes('MasjidMobile-Alerts.apk'), false, 'mobile-settings.html must not reference APK download URL anywhere');

  // 3. Time-editing & app-wide responsiveness optimizations present
  assert.equal(mobileReactSrc.includes('function fastCopyConfig'), true, 'MobileSettingsWeb must use shallow fastCopyConfig instead of JSON deep cloning on step');
  assert.equal(mobileReactSrc.includes('React.memo<MobileStepperRowProps>'), true, 'MobileSettingsWeb must memoize MobileStepperRow');
  assert.equal(mobileReactSrc.includes('if (hasUnsavedChangesRef.current) return;'), true, 'MobileSettingsWeb must defer blocking AndroidStorage schedule sync while editing');
  assert.equal(mobileReactSrc.includes("if (isUnlocked || unauthViewMode !== 'public' || showSplash) return;"), true, 'MobileSettingsWeb must pause 1s live-clock re-renders while on Admin page');
  assert.equal(mobileHtmlSrc.includes('function syncActiveTabValues()'), true, 'mobile-settings.html must update stepper values in-place without full innerHTML rebuild');
  assert.equal(mobileHtmlSrc.includes('lastPublicGridSig'), true, 'mobile-settings.html must avoid rebuilding public prayer grid on every 1s countdown tick');
  assert.equal(mobileHtmlSrc.includes('touch-action: manipulation'), true, 'mobile-settings.html must disable 300ms tap delay on controls');
});

test('Firestore quota backoff, masked commit builder, and freshest config selection work accurately', async () => {
  const {
    isFirestoreReadBackedOff,
    noteFirestoreQuotaError,
    resetFirestoreBackoffForTest,
    buildFirestoreCommitBody,
    pickFresherConfigCandidate,
    FIRESTORE_MUTABLE_UPDATE_FIELDS,
  } = await import('./prayerLogic');

  resetFirestoreBackoffForTest();
  assert.equal(isFirestoreReadBackedOff(1000), false);

  // Non-quota status codes must not activate backoff
  noteFirestoreQuotaError(404, 1000);
  noteFirestoreQuotaError(500, 1000);
  assert.equal(isFirestoreReadBackedOff(1001), false);

  // 429 and 403 must activate 5-minute backoff
  noteFirestoreQuotaError(429, 10000);
  assert.equal(isFirestoreReadBackedOff(10000), true);
  assert.equal(isFirestoreReadBackedOff(10000 + 4 * 60 * 1000), true);
  assert.equal(isFirestoreReadBackedOff(10000 + 5 * 60 * 1000 + 1), false);
  resetFirestoreBackoffForTest();

  // buildFirestoreCommitBody for existing doc must include updateMask and omit immutable ownerId/createdAt
  const sampleFields = {
    masjidName: { stringValue: 'Jama Masjid' },
    masjidSub: { stringValue: 'Lalpania' },
    masjidAddr: { stringValue: 'Kodwatand' },
    annText: { stringValue: 'Notice' },
    annOn: { booleanValue: true },
    mobilePin: { stringValue: '1995' },
    payload: { mapValue: { fields: {} } },
    ownerId: { stringValue: 'masjid_pin_admin' },
  };

  const existingBody = buildFirestoreCommitBody('projects/p/databases/d/documents/masjid_configs/default', sampleFields, false);
  const existingWrite = existingBody.writes[0];
  assert.deepEqual(existingWrite.updateMask.fieldPaths, [...FIRESTORE_MUTABLE_UPDATE_FIELDS]);
  assert.equal(existingWrite.update.fields.ownerId, undefined, 'Masked update must omit immutable ownerId');
  assert.equal(existingWrite.updateTransforms.length, 1);
  assert.equal(existingWrite.updateTransforms[0].fieldPath, 'updatedAt');

  const newDocBody = buildFirestoreCommitBody('projects/p/databases/d/documents/masjid_configs/default', sampleFields, true);
  const newWrite = newDocBody.writes[0];
  assert.equal(newWrite.updateMask, undefined, 'New document creation should not restrict fields via updateMask');
  assert.equal(newWrite.update.fields.ownerId.stringValue, 'masjid_pin_admin');
  assert.equal(newWrite.updateTransforms.length, 2);

  // pickFresherConfigCandidate picks highest valid updatedAt across null/NaN/valid items
  const best = pickFresherConfigCandidate([
    null,
    { id: 'nan', updatedAt: Number.NaN },
    { id: 'old', updatedAt: 1000 },
    { id: 'newest', updatedAt: 5000 },
    { id: 'mid', updatedAt: 3000 },
  ]);
  assert.equal(best?.id, 'newest');
  assert.equal(pickFresherConfigCandidate([null, undefined]), null);
});

test('saveConfigToStorage skips blocking 1500-key AndroidStorage alert sync in TV runtime', async () => {
  const { saveConfigToStorage, defaultConfig, clone } = await import('./prayerLogic');
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;

  const setCalls: string[] = [];
  const store = new Map<string, string>();
  const mockLs = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => { store.set(k, String(v)); },
    removeItem: (k: string) => { store.delete(k); },
    clear: () => store.clear(),
  };

  try {
    g.localStorage = mockLs;
    g.window = {
      location: { search: '?tv=1', protocol: 'https:', pathname: '/', hash: '' },
      AndroidStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, _v: string) => { setCalls.push(k); },
        removeItem: (k: string) => { store.delete(k); },
      },
      localStorage: mockLs,
    };

    const cfg = clone(defaultConfig);
    saveConfigToStorage(cfg, false);
    assert.equal(setCalls.includes('masjid-settings-v1'), true, 'TV config itself should be saved');
    assert.equal(
      setCalls.some((k) => k.startsWith('ALERT_MAP_') || k.startsWith('ALERT_')),
      false,
      'TV runtime must NOT run 1500-key ALERT_ AndroidStorage loop on save'
    );
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('SettingsPage and TvSimulator enforce TV input blur trap guard and remote/sync stability', async () => {
  const fs = await import('fs');
  const settingsSrc = fs.readFileSync('src/components/SettingsPage.tsx', 'utf8');
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');

  assert.equal(settingsSrc.includes('React.memo('), true, 'SettingsPage must be memoized against 500ms clock ticks');
  assert.equal(settingsSrc.includes('isTvRuntimeEnvironment'), true, 'SettingsPage must detect TV runtime to avoid Android D-Pad input trap');
  assert.equal(settingsSrc.includes('e.currentTarget.blur()'), true, 'SettingsPage must blur text inputs on focus in TV runtime');
  assert.equal(settingsSrc.includes('isDirtyRef'), true, 'SettingsPage must not push stale sync on closing without edits');
  assert.equal(tvSrc.includes('onConfigChangeRef.current?.(remote.config)'), true, 'TvSimulator must propagate remote config updates to App.tsx');
  assert.equal(tvSrc.includes('handleSettingsSave'), true, 'TvSimulator must pass memoized handleSettingsSave callback to SettingsPage');
});

test('Mobile app notifications always generate Hindi alerts even when TV config language is English or unset', async () => {
  const fs = await import('node:fs');
  const {
    checkAllDuePrayerReminders,
    checkPrayerTimeChanges,
    buildNoticeNotification,
    defaultConfig,
    clone,
    toMin,
  } = await import('./prayerLogic');

  const mobileSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  assert.equal(
    mobileSrc.includes("c.language || 'en'") || mobileSrc.includes("cfg.language || 'en'"),
    false,
    'MobileSettingsWeb must never fall back to English for mobile alerts'
  );
  assert.equal(
    mobileSrc.includes("syncNativeAndroidPrayerSchedule(cfg, reminderPrefs.enabled, 'hi'"),
    true,
    'MobileSettingsWeb must sync native Android closed-app schedule in Hindi'
  );

  // Verify generated alert copy in Hindi
  const cfg = clone(defaultConfig);
  cfg.language = 'en';
  const prefs = {
    enabled: true,
    beforeAthanMin: 10,
    beforeJamaatMin: 10,
    jumuahLeadMin: 10,
    playSound: true,
    vibrate: true,
  };
  const athan10Sec = (toMin(cfg.prayers[0].adhan) - 10) * 60 + 5;
  const dueHi = checkAllDuePrayerReminders(
    cfg.prayers,
    cfg.jumah,
    prefs,
    athan10Sec,
    false,
    cfg.masjid,
    '2026-11-13',
    undefined,
    'hi'
  );
  assert.equal(dueHi.length, 1);
  assert.equal(dueHi[0].title.includes('अज़ान'), true);
  assert.equal(dueHi[0].body.includes('मिनट बाक़ी हैं'), true);

  const nextCfg = clone(cfg);
  nextCfg.prayers[0].jamaat = '05:25';
  const tcHi = checkPrayerTimeChanges(cfg, nextCfg, cfg.masjid, 'hi');
  assert.equal(tcHi?.title, '🕌 नमाज़ के वक़्त में बदलाव');

  const noticeHi = buildNoticeNotification('कल जुम्मा 1:00 बजे होगा', cfg.masjid, 'hi');
  assert.equal(noticeHi.title, '📢 मस्जिद ऐलान');
});

test('textEditorLogic supports cursor movement, word/sentence jumping, mid-sentence editing, and Hindi/emoji safety without erasing other sentences', async () => {
  const {
    getSentenceRanges,
    jumpToSentence,
    moveCursorChar,
    moveCursorWord,
    selectWordAtCursor,
    selectSentenceAtCursor,
    insertTextAtCursor,
    backspaceAtCursor,
    deleteForwardAtCursor,
    deleteWordAtCursor,
    clampTextSelection,
  } = await import('./textEditorLogic');

  const multi = 'पहला वाक्य जुम्मा 1:00 बजे। दूसरा वाक्य मोबाइल बंद रखें।';
  const ranges = getSentenceRanges(multi);
  assert.equal(ranges.length, 2, 'Should split two Hindi sentences separated by ।');
  assert.equal(ranges[0].text, 'पहला वाक्य जुम्मा 1:00 बजे।');
  assert.equal(ranges[1].text, 'दूसरा वाक्य मोबाइल बंद रखें।');

  // Decimal numbers inside a sentence must NOT split sentence
  const decimalRanges = getSentenceRanges('Total ₹1,250.50 collected today. Next Friday 01:15 PM.');
  assert.equal(decimalRanges.length, 2);

  // Jump from end -> prev sentence -> word right to 1:00 -> select word -> replace with 1:30
  let st = clampTextSelection(multi, multi.length, multi.length, multi.length);
  st = jumpToSentence(st, 'prev', 'start');
  assert.equal(st.cursor, ranges[0].trimmedStart);

  st = moveCursorWord(st, 1); // वाक्य
  st = moveCursorWord(st, 1); // जुम्मा
  st = moveCursorWord(st, 1); // 1:00
  st = selectWordAtCursor(st);
  assert.equal(st.text.slice(st.selStart, st.selEnd), '1:00');

  st = insertTextAtCursor(st, '1:30', 400);
  assert.equal(
    st.text,
    'पहला वाक्य जुम्मा 1:30 बजे। दूसरा वाक्य मोबाइल बंद रखें।',
    'Replacing a single word in sentence 1 must preserve sentence 2 completely'
  );

  // Move cursor 1 char left past '0', backspace '0', type '5' -> 1:35
  st = moveCursorChar(st, -1); // before '0'? cursor was after 1:30 -> '1:3|0'
  st = backspaceAtCursor(st); // deletes '3' -> '1:|0'
  st = insertTextAtCursor(st, '4', 400); // '1:40'
  assert.equal(st.text, 'पहला वाक्य जुम्मा 1:40 बजे। दूसरा वाक्य मोबाइल बंद रखें।');

  // Jump to Sentence 2, go to "बंद", select word near । ('रखें।'), verify । stays preserved!
  st = jumpToSentence(st, 'next', 'start');
  assert.ok(st.text.slice(st.cursor).startsWith('दूसरा'));
  st = moveCursorWord(st, 1); // वाक्य
  st = moveCursorWord(st, 1); // मोबाइल
  st = moveCursorWord(st, 1); // बंद
  st = moveCursorWord(st, 1); // रखें।
  st = selectWordAtCursor(st);
  assert.equal(st.text.slice(st.selStart, st.selEnd), 'रखें', 'Punctuation । must be preserved cleanly');

  st = deleteWordAtCursor(st);
  assert.ok(st.text.includes('पहला वाक्य जुम्मा 1:40 बजे।'), 'Deleting a word in sentence 2 must leave sentence 1 untouched');
  assert.ok(st.text.endsWith('।'), 'Sentence ending punctuation । remains intact');

  // Forward delete & surrogate emoji safety
  let emojiState = clampTextSelection('🕌 Masjid Notice', 0, 0, 0);
  emojiState = deleteForwardAtCursor(emojiState);
  assert.equal(emojiState.text, ' Masjid Notice', 'Forward delete must remove full 2-byte surrogate emoji without corrupting UTF-16');

  // Select sentence replaces only active sentence
  let twoEng = clampTextSelection('First line. Second line.', 2, 2, 2);
  twoEng = selectSentenceAtCursor(twoEng);
  assert.equal(twoEng.text.slice(twoEng.selStart, twoEng.selEnd), 'First line.');
  twoEng = insertTextAtCursor(twoEng, 'Updated first.', 400);
  assert.equal(twoEng.text, 'Updated first. Second line.');
});

test('SettingsPage Announcement editor integrates cursor preview, sentence navigation, and preserves TV D-Pad guard', async () => {
  const fs = await import('node:fs');
  const settingsSrc = fs.readFileSync('src/components/SettingsPage.tsx', 'utf8');
  const editorSrc = fs.readFileSync('src/components/TvRemoteTextFieldEditor.tsx', 'utf8');

  assert.equal(settingsSrc.includes('TvRemoteTextFieldEditor'), true);
  assert.equal(settingsSrc.includes('CURSOR_LEFT'), true);
  assert.equal(settingsSrc.includes('SENT_PREV'), true);
  assert.equal(settingsSrc.includes('SELECT_WORD'), true);
  assert.equal(settingsSrc.includes('SELECT_SENT'), true);
  assert.equal(settingsSrc.includes('DEL_WORD'), true);
  assert.equal(settingsSrc.includes('DEL_FWD'), true);
  assert.equal(settingsSrc.includes('isTvRuntimeEnvironment'), true);
  assert.equal(settingsSrc.includes('e.currentTarget.blur()'), true);
  assert.equal(editorSrc.includes('tv-editor-live-preview'), true);
  assert.equal(editorSrc.includes('tv-editor-sentence-pills'), true);
  assert.equal(editorSrc.includes('tv-editor-cursor'), true);
});

test('aiAnnouncementLogic sanitizes markdown/quotes, clamps surrogate-safely, builds prompts, and formats Gemini errors', async () => {
  const {
    sanitizeAiAnnouncementOutput,
    normalizeAiVariants,
    buildAnnouncementAiPrompt,
    formatGeminiErrorMessage,
    resolveAnnouncementAiEndpoint,
    isValidAnnouncementAiAction,
  } = await import('./aiAnnouncementLogic');

  assert.equal(isValidAnnouncementAiAction('expand'), true);
  assert.equal(isValidAnnouncementAiAction('hindi'), true);
  assert.equal(isValidAnnouncementAiAction('invalid_action'), false);

  const dirty = '```text\n"### **जुम्मा मुबारक**\n- नमाज़ी हज़रात से गुज़ारिश है कि समय पर तशरीफ़ लाएं।"\n```';
  const cleaned = sanitizeAiAnnouncementOutput(dirty, 400);
  assert.equal(cleaned.includes('**'), false);
  assert.equal(cleaned.includes('###'), false);
  assert.equal(cleaned.startsWith('"'), false);
  assert.equal(cleaned.includes('जुम्मा मुबारक | नमाज़ी हज़रात से गुज़ारिश है'), true);

  // Surrogate clamping safety near boundary
  const emojiHeavy = `${'A'.repeat(39)}🕌 Next prayer soon`;
  const clamped = sanitizeAiAnnouncementOutput(emojiHeavy, 40);
  assert.equal(clamped.length <= 40, true);
  const lastCode = clamped.charCodeAt(clamped.length - 1);
  assert.equal(lastCode >= 0xd800 && lastCode <= 0xdbff, false, 'Must not end on dangling high surrogate');

  const vars = normalizeAiVariants(['"**Option 1**"', cleaned, 'Option 2 text', 'Option 3 extra'], cleaned, 400);
  assert.equal(vars.length, 2);
  assert.equal(vars[0], 'Option 1');
  assert.equal(vars[1], 'Option 2 text');

  const { systemInstruction, userPrompt } = buildAnnouncementAiPrompt({
    action: 'jumuah',
    draftText: 'kal jumma',
    topic: '1:15 PM Jamaat',
    masjidName: 'Jama Masjid Kodwatand',
    jumahAdhan: '12:45',
    jumahJamaat: '13:15',
    hijriDate: '12 Jumada al-Ula 1448',
    appLanguage: 'hi',
    maxLength: 320,
  });
  assert.equal(systemInstruction.includes('Jama Masjid Kodwatand'), true);
  assert.equal(userPrompt.includes('12:45'), true);
  assert.equal(userPrompt.includes('13:15'), true);
  assert.equal(userPrompt.includes('Hindi (Devanagari)'), true);

  assert.equal(formatGeminiErrorMessage({ status: 403, message: 'PERMISSION_DENIED' }).status, 403);
  assert.equal(formatGeminiErrorMessage({ status: 400, message: 'API_KEY_INVALID' }).code, 'API_KEY_INVALID');
  assert.equal(formatGeminiErrorMessage({ status: 429, message: 'RESOURCE_EXHAUSTED' }).status, 429);
  assert.equal(formatGeminiErrorMessage({ status: 404, message: 'NOT_FOUND' }).status, 404);

  assert.equal(
    resolveAnnouncementAiEndpoint('https://example.com/api/config', '', 'https:'),
    '/api/ai/announcement-assist'
  );
  assert.equal(
    resolveAnnouncementAiEndpoint('https://example.com/api/config', 'https://my.host.app/api/config', 'file:'),
    'https://my.host.app/api/ai/announcement-assist'
  );
});

test('Gemini AI integration uses server-side gemini-4-hydrogen exclusively and never leaks SDK or API key to client src/', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  const viteSrc = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
  const settingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'), 'utf8');
  const mobileSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');

  assert.equal(serverSrc.includes("'gemini-4-hydrogen'"), true, 'Server must use active model gemini-4-hydrogen');
  assert.equal(serverSrc.includes("'gemini-3.8-flash'"), false, 'Legacy text model alias must be replaced');
  assert.equal(serverSrc.includes("'User-Agent': 'aistudio-build'"), true, 'Server must pass User-Agent telemetry header');
  assert.equal(serverSrc.includes('/api/ai/announcement-assist'), true);

  // Client src/ must never import @google/genai or define GEMINI_API_KEY
  assert.equal(settingsSrc.includes('@google/genai'), false);
  assert.equal(mobileSrc.includes('@google/genai'), false);
  assert.equal(viteSrc.includes('GEMINI_API_KEY'), false);

  // Both TV SettingsPage & MobileSettingsWeb wire to /api/ai/announcement-assist
  assert.equal(settingsSrc.includes('ann-ai-expand'), true);
  assert.equal(settingsSrc.includes('ann-ai-polish'), true);
  assert.equal(settingsSrc.includes('ann-ai-hindi'), true);
  assert.equal(mobileSrc.includes('mobile-ai-btn-'), true);
  assert.equal(mobileSrc.includes('mobile-ai-topic-input'), true);

  // server.ts must have zero relative imports so `node server.ts` starts cleanly in Cloud Run production
  assert.equal(/from\s+['"]\.\.?\//.test(serverSrc), false, 'server.ts must be self-contained for node server.ts startup');
});

test('Mobile-to-TV Live Sync: saves only on explicit Save action, eliminates server.ts stale-payload overwrite race, and applies TV updates on content-signature change', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  const mobileSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  const mobileHtmlSrc = fs.readFileSync(path.resolve(process.cwd(), 'public/mobile-settings.html'), 'utf8');
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  const prayerLogicSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/prayerLogic.ts'), 'utf8');

  // 1. MobileSettingsWeb & mobile-settings.html MUST NOT auto-sync or fire notifications during + / - edits before pressing Save
  assert.equal(mobileSrc.includes('autoCloudSyncTimerRef'), false, 'MobileSettingsWeb must not auto-sync to cloud during + / - edits');
  assert.equal(mobileSrc.includes('performSyncToTvRef.current(latestCfgRef.current, { silent: true })'), false, 'MobileSettingsWeb must only sync when Save is pressed');
  assert.equal(mobileHtmlSrc.includes('autoCloudSyncTimer'), false, 'mobile-settings.html must not auto-sync during + / - edits');
  assert.equal(mobileHtmlSrc.includes('saveAndSync({ silentToast: true })'), false, 'mobile-settings.html must only sync when Save is pressed');

  // 2. server.ts must NOT call publishAlertToFirestore inside updateNoticeTracking (which overwrote new configs with stale existingDoc.fields.payload)
  const updateNoticeBlock = serverSrc.split('function updateNoticeTracking')[1]?.split('async function syncFromFirestoreIfNeeded')[0] || '';
  assert.equal(
    updateNoticeBlock.includes('publishAlertToFirestore('),
    false,
    'updateNoticeTracking in server.ts must not call publishAlertToFirestore and overwrite new config with stale existingDoc'
  );
  assert.equal(serverSrc.includes('if (!__clientPushedFirestore)'), true, 'POST /api/config must avoid duplicate Firestore commit when client already pushed');
  assert.equal(serverSrc.includes('SERVER_FIRESTORE_POLL_INTERVAL_MS = 60 * 1000'), true, 'server.ts must throttle Firestore reads to 60s when cloudConfigStore is hydrated');

  // 3. TvSimulator & subscribeToFirestoreMasjidConfig apply remote config whenever content signature changes, even under device clock skew
  assert.equal(tvSrc.includes('const isDifferentBody = nextSig !== lastAppliedRemoteSigRef.current;'), true);
  assert.equal(tvSrc.includes('if (isFresherTs || isDifferentBody)'), true);
  assert.equal(firebaseSrc.includes('const isContentChanged = nextSig !== lastConfigSig;'), true);
  assert.equal(firebaseSrc.includes('if (isNewerTimestamp || isContentChanged)'), true);

  // 4. pushConfigToFirestoreRest includes updatedAt inside sanitizedPayload
  assert.equal(prayerLogicSrc.includes('const payloadUpdatedAtMs = Number(payloadVal.updatedAt || 0);'), true);
});

test('APK Download Integrity: real APK files are >6 MB PK archives, isValidApkBinaryBuffer rejects 5.43 KB HTML pages, and server.ts serves APKs directly', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  // 1. Reject 5.43 KB HTML fallback / cookie check page
  const fakeHtml543Kb = new TextEncoder().encode(
    '<!DOCTYPE html><html><head><title>Redirecting</title></head><body>' + 'A'.repeat(5500) + '</body></html>'
  );
  assert.equal(fakeHtml543Kb.byteLength > 5000 && fakeHtml543Kb.byteLength < 6000, true);
  assert.equal(isValidApkBinaryBuffer(fakeHtml543Kb.buffer), false, 'Must reject 5.43 KB HTML buffer');
  assert.equal(isValidApkBinaryBuffer(null), false);
  assert.equal(isValidApkBinaryBuffer(new Uint8Array([0x50, 0x4b, 0x03, 0x04])), false, 'Must reject tiny 4-byte PK buffer');

  // 2. Verify all 4 APK binaries in public/ are >6 MB and have valid PK\x03\x04 magic bytes
  const apkFiles = [
    'MasjidTV-AndroidTV.apk',
    'MasjidMobile-Alerts.apk',
    'MasjidDisplay.apk',
    'MasjidTV-Update-com.masjid.tv.apk',
  ];
  for (const file of apkFiles) {
    const fullPath = path.resolve(process.cwd(), 'public', file);
    assert.equal(fs.existsSync(fullPath), true, `${file} must exist in public/`);
    const buf = fs.readFileSync(fullPath);
    assert.equal(buf.byteLength > 6_000_000, true, `${file} must be > 6 MB (actual: ${buf.byteLength} bytes)`);
    assert.equal(isValidApkBinaryBuffer(buf), true, `${file} must have valid PK\\x03\\x04 ZIP/APK header`);
  }

  // 3. Verify server.ts serves .apk directly via resolveValidApkFile & /api/download-apk/:filename? without falling through to next()
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.equal(serverSrc.includes("app.get('/api/download-apk/:filename?'"), true);
  assert.equal(serverSrc.includes('resolveValidApkFile'), true);

  // 4. Verify App.tsx validates APK buffer via isValidApkBinaryBuffer before creating Blob
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.equal(appSrc.includes('isValidApkBinaryBuffer(buffer)'), true);
  assert.equal(appSrc.includes('/api/download-apk/MasjidTV-AndroidTV.apk'), true);
});

test('Mobile App (Admin 1995): no notifications or Firebase requests during + / - time adjustments, no notifications when saving unchanged times, and optimized Firebase daily quota usage', async () => {
  const {
    hasConfigChangedSinceLastSave,
    computeConfigContentSignature,
    detectPrayerTimeChanges,
    checkPrayerTimeChanges,
    serializePrayerScheduleSnapshot,
    pushConfigToFirestoreRest,
    pullConfigFromFirestoreRest,
    fetchConfigFromServer,
    resetFirestoreBackoffForTest,
  } = await import('./prayerLogic');

  // 1. Stepping +1m and -1m back to original time produces hasConfigChangedSinceLastSave === false and 0 prayer diffs
  const baselineCfg = clone(defaultConfig);
  const editedCfg = clone(defaultConfig);
  editedCfg.prayers[0].adhan = '04:46';
  editedCfg.prayers[0].jamaat = '05:16';

  assert.equal(hasConfigChangedSinceLastSave(baselineCfg, editedCfg), true, 'Modified Fajr time must be detected as changed');
  const revertedCfg = clone(editedCfg);
  revertedCfg.prayers[0].adhan = baselineCfg.prayers[0].adhan;
  revertedCfg.prayers[0].jamaat = baselineCfg.prayers[0].jamaat;
  assert.equal(
    hasConfigChangedSinceLastSave(baselineCfg, revertedCfg),
    false,
    'Stepping +1 and -1 back to original time must report 0 changes so Save makes 0 Firebase requests and sends 0 notifications'
  );
  assert.equal(
    computeConfigContentSignature(baselineCfg),
    computeConfigContentSignature(revertedCfg)
  );
  const baseSnap = serializePrayerScheduleSnapshot(baselineCfg);
  assert.equal(detectPrayerTimeChanges(baseSnap, revertedCfg).length, 0);
  assert.equal(checkPrayerTimeChanges(baseSnap, revertedCfg, baselineCfg.masjid, 'hi'), null);

  // 2. Verify Firebase quota optimization:
  //    - First pushConfigToFirestoreRest does 1 GET (cold cache) + 1 POST (:commit)
  //    - Second pushConfigToFirestoreRest with identical payload does 0 GETs and 0 POSTs!
  //    - Third pushConfigToFirestoreRest with updated prayer time does 0 GETs (uses cachedFirestoreDocMeta) + 1 POST (:commit)!
  //    - fetchConfigFromServer uses /api/config first with 0 direct Firestore reads when /api/config succeeds!
  resetFirestoreBackoffForTest();
  const prevFetch = globalThis.fetch;
  let firestoreGetCount = 0;
  let firestoreCommitCount = 0;
  let apiConfigGetCount = 0;

  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    if (url.includes('firestore.googleapis.com') && url.includes(':commit')) {
      firestoreCommitCount++;
      return new Response(JSON.stringify({ writeResults: [{ updateTime: new Date().toISOString() }] }), { status: 200 });
    }
    if (url.includes('firestore.googleapis.com') && method === 'GET') {
      firestoreGetCount++;
      return new Response(
        JSON.stringify({
          fields: {
            ownerId: { stringValue: 'masjid_pin_admin' },
            payload: { mapValue: { fields: {} } },
          },
        }),
        { status: 200 }
      );
    }
    if (url.includes('/api/config') && method === 'GET') {
      apiConfigGetCount++;
      return new Response(
        JSON.stringify({
          updatedAt: Date.now(),
          rawSchema: {
            masjid: { name: 'Jama Masjid', sub: 'Lalpania', addr: 'Bokaro' },
            pr: {
              fajr: { t: 285, j: 315, on: 1 },
              dhuhr: { t: 780, j: 795, on: 1 },
              asr: { t: 945, j: 960, on: 1 },
              maghrib: { t: 1089, j: 1091, on: 1 },
              isha: { t: 1155, j: 1170, on: 1 },
            },
            jumuah: { t: 735, j: 780, on: 1 },
          },
        }),
        { status: 200 }
      );
    }
    return new Response('{}', { status: 200 });
  }) as typeof fetch;

  try {
    const raw1 = {
      masjid: { name: 'Jama Masjid', sub: 'Lalpania', addr: 'Bokaro' },
      pr: {
        fajr: { t: 285, j: 315, on: 1 },
        dhuhr: { t: 780, j: 795, on: 1 },
        asr: { t: 945, j: 960, on: 1 },
        maghrib: { t: 1089, j: 1091, on: 1 },
        isha: { t: 1155, j: 1170, on: 1 },
      },
      jumuah: { t: 735, j: 780, on: 1 },
      ann: { text: 'Welcome', on: 1 },
      pin: '1995',
    };

    const ok1 = await pushConfigToFirestoreRest(raw1);
    assert.equal(ok1, true);
    assert.equal(firestoreGetCount, 1, 'Cold push performs 1 initial GET');
    assert.equal(firestoreCommitCount, 1, 'Cold push performs 1 commit');

    // Duplicate push with identical content must be skipped (0 GET, 0 commit)
    const ok2 = await pushConfigToFirestoreRest({ ...raw1 });
    assert.equal(ok2, true);
    assert.equal(firestoreGetCount, 1, 'Duplicate push must make 0 additional GET requests');
    assert.equal(firestoreCommitCount, 1, 'Duplicate push with unchanged content must make 0 additional commit requests');

    // Subsequent push with a prayer time change must commit directly using cachedFirestoreDocMeta (0 GET, +1 commit)
    const raw3 = {
      ...raw1,
      pr: {
        ...raw1.pr,
        fajr: { t: 290, j: 320, on: 1 },
      },
    };
    const ok3 = await pushConfigToFirestoreRest(raw3);
    assert.equal(ok3, true);
    assert.equal(firestoreGetCount, 1, 'Subsequent push must reuse cachedFirestoreDocMeta with 0 additional GET requests');
    assert.equal(firestoreCommitCount, 2, 'Subsequent push with modified prayer time must commit once');

    // Direct pullConfigFromFirestoreRest within 60s window reuses cachedFirestoreDocMeta (0 additional GET)
    const pulledCached = await pullConfigFromFirestoreRest(false);
    assert.ok(pulledCached);
    assert.equal(firestoreGetCount, 1, 'Throttled pullConfigFromFirestoreRest must serve cached meta with 0 GET requests');

    // fetchConfigFromServer uses /api/config and makes 0 Firestore GET requests when /api/config responds
    const serverRes = await fetchConfigFromServer();
    assert.ok(serverRes);
    assert.equal(apiConfigGetCount, 1);
    assert.equal(firestoreGetCount, 1, 'fetchConfigFromServer must not read Firestore directly when /api/config succeeds');
  } finally {
    globalThis.fetch = prevFetch;
    resetFirestoreBackoffForTest();
  }
});

test('All MasjidConfig parameters round-trip across raw schema / Firestore and all 4 APKs contain the latest compiled web bundle', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const zlib = await import('node:zlib');
  const {
    serializeConfigToRawSchema,
    parseRawSchemaToConfig,
    computeConfigContentSignature,
    hasConfigChangedSinceLastSave,
    pushConfigToFirestoreRest,
    resetFirestoreBackoffForTest,
  } = await import('./prayerLogic');

  // 1. Construct a custom MasjidConfig modifying EVERY parameter category
  const customCfg = clone(defaultConfig);
  customCfg.masjid = 'Jama Masjid Updated Test';
  customCfg.masjidSub = 'TTPS Township';
  customCfg.masjidShort = 'TTPS Township';
  customCfg.masjidAddr = 'Lalpania, Bokaro, Jharkhand 829149';
  customCfg.prayers[0] = { ...customCfg.prayers[0], adhan: '04:50', jamaat: '05:20', offset: 30, on: true };
  customCfg.prayers[1] = { ...customCfg.prayers[1], adhan: '13:05', jamaat: '13:25', offset: 20, on: true };
  customCfg.prayers[2] = { ...customCfg.prayers[2], adhan: '16:20', jamaat: '16:35', offset: 15, on: true };
  customCfg.prayers[3] = { ...customCfg.prayers[3], auto: false, adhan: '17:42', jamaat: '17:45', offset: 4, jo: 3, on: true };
  customCfg.prayers[4] = { ...customCfg.prayers[4], adhan: '19:30', jamaat: '19:45', offset: 15, on: true };
  customCfg.jumah = {
    ...customCfg.jumah,
    adhan: '12:25',
    jamaat: '13:05',
    offset: 40,
    on: true,
  };
  customCfg.sp.fitr = { ...customCfg.sp.fitr, time: '07:45', on: true };
  customCfg.sp.adha = { ...customCfg.sp.adha, time: '07:15', on: true };
  customCfg.sp.tar = { ...customCfg.sp.tar, time: '20:15', on: true };
  customCfg.ram = {
    on: true,
    sehri: '04:38',
    iftar: '17:44',
    autoCalc: false,
    rozaDayOn: true,
    remainingDaysOn: true,
    rozaDayOverride: 19,
    remainingDaysOverride: 11,
  };
  customCfg.cd = {
    beforeAthanShow: 25,
    athanCountdown: 4,
    jamaatCountdown: 5,
  };
  customCfg.loc = {
    ...customCfg.loc,
    lat: 23.75,
    lng: 85.76,
    sunriseOffsetMin: 2,
    sunsetOffsetMin: 3,
  };
  customCfg.hijriOffset = -1;
  customCfg.api = {
    ...customCfg.api,
    method: '3',
    school: '0',
  };
  customCfg.dur = {
    fajr: 12,
    dhuhr: 14,
    asr: 11,
    maghrib: 9,
    isha: 15,
    jumuah: 25,
  };
  customCfg.tickVolume = 10;
  customCfg.tickVolumes = {
    fajr: 10,
    dhuhr: 15,
    asr: 20,
    maghrib: 25,
    isha: 30,
    jumuah: 35,
  };
  customCfg.annText = 'ईद की नमाज़ सुबह 7:45 बजे होगी।';
  customCfg.annEnabled = true;
  customCfg.uiScale = 104;
  customCfg.language = 'hi';
  customCfg.mobilePin = '2468';

  const raw = serializeConfigToRawSchema(customCfg);
  const parsed = parseRawSchemaToConfig(raw);

  assert.equal(parsed.masjid, customCfg.masjid);
  assert.equal(parsed.masjidSub, customCfg.masjidSub);
  assert.equal(parsed.masjidAddr, customCfg.masjidAddr);
  assert.equal(parsed.prayers[0].adhan, '04:50');
  assert.equal(parsed.prayers[0].jamaat, '05:20');
  assert.equal(parsed.prayers[3].adhan, '17:42');
  assert.equal(parsed.prayers[3].jamaat, '17:45');
  assert.equal(parsed.prayers[3].auto, false);
  assert.equal(parsed.prayers[3].offset, 4);
  assert.equal(parsed.prayers[3].jo, 3);
  assert.equal(parsed.jumah.adhan, '12:25');
  assert.equal(parsed.jumah.jamaat, '13:05');
  assert.equal(parsed.sp.fitr.time, '07:45');
  assert.equal(parsed.sp.fitr.on, true);
  assert.equal(parsed.sp.adha.time, '07:15');
  assert.equal(parsed.sp.tar.time, '20:15');
  assert.equal(parsed.ram.on, true);
  assert.equal(parsed.ram.sehri, '04:38');
  assert.equal(parsed.ram.iftar, '17:44');
  assert.equal(parsed.ram.rozaDayOverride, 19);
  assert.equal(parsed.ram.remainingDaysOverride, 11);
  assert.equal(parsed.cd.beforeAthanShow, 25);
  assert.equal(parsed.cd.athanCountdown, 4);
  assert.equal(parsed.cd.jamaatCountdown, 5);
  assert.equal(parsed.loc.lat, 23.75);
  assert.equal(parsed.loc.lng, 85.76);
  assert.equal(parsed.loc.sunriseOffsetMin, 2);
  assert.equal(parsed.loc.sunsetOffsetMin, 3);
  assert.equal(parsed.hijriOffset, -1);
  assert.equal(parsed.api.method, '3');
  assert.equal(parsed.api.school, '0');
  assert.deepEqual(parsed.dur, customCfg.dur);
  assert.deepEqual(parsed.tickVolumes, customCfg.tickVolumes);
  assert.equal(parsed.annText, customCfg.annText);
  assert.equal(parsed.annEnabled, true);
  assert.equal(parsed.uiScale, 104);
  assert.equal(parsed.language, 'hi');
  assert.equal(parsed.mobilePin, '2468');
  assert.equal(computeConfigContentSignature(customCfg), computeConfigContentSignature(parsed));
  assert.equal(hasConfigChangedSinceLastSave(customCfg, parsed), false);

  // Verify changing api.method or api.school changes content signature and is pushed to Firestore
  const methodChangedCfg = clone(parsed);
  methodChangedCfg.api.method = '1';
  assert.equal(hasConfigChangedSinceLastSave(parsed, methodChangedCfg), true);

  resetFirestoreBackoffForTest();
  const prevFetch = globalThis.fetch;
  let lastCommittedBody = '';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    if (url.includes(':commit')) {
      lastCommittedBody = String(init?.body || '');
      return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
    }
    if (method === 'GET') {
      return new Response(JSON.stringify({ fields: { ownerId: { stringValue: 'masjid_pin_admin' } } }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  }) as typeof fetch;

  try {
    await pushConfigToFirestoreRest(raw);
    assert.equal(lastCommittedBody.includes('"api"'), true, 'Firestore commit payload must preserve api settings');
    assert.equal(lastCommittedBody.includes('"tickVolumes"'), true, 'Firestore commit payload must preserve tickVolumes');
    assert.equal(lastCommittedBody.includes('"hijriOffset"'), true, 'Firestore commit payload must preserve hijriOffset');
  } finally {
    globalThis.fetch = prevFetch;
    resetFirestoreBackoffForTest();
  }

  // 2. Verify all 4 APKs in public/ contain the freshly built web bundle (with hasConfigChangedSinceLastSave & MIN_FIRESTORE_DIRECT_READ_MS)
  const apkTargets = [
    { file: 'MasjidTV-AndroidTV.apk', flag: 'window.__MASJID_TV_APK__=true;' },
    { file: 'MasjidMobile-Alerts.apk', flag: 'window.__MASJID_FORCE_MOBILE__=true;' },
    { file: 'MasjidDisplay.apk', flag: 'window.__MASJID_TV_APK__=true;' },
    { file: 'MasjidTV-Update-com.masjid.tv.apk', flag: 'window.__MASJID_TV_APK__=true;' },
  ];

  for (const target of apkTargets) {
    const apkPath = path.resolve(process.cwd(), 'public', target.file);
    const buf = fs.readFileSync(apkPath);
    const eocdPos = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert.ok(eocdPos > 0, `${target.file} must have valid ZIP EOCD`);
    const totalEntries = buf.readUInt16LE(eocdPos + 10);
    const cdOffset = buf.readUInt32LE(eocdPos + 16);

    let indexHtmlContent = '';
    let jsBundleContent = '';
    let mobileSettingsContent = '';
    let hasCertRsa = false;

    let pos = cdOffset;
    for (let i = 0; i < totalEntries; i++) {
      const compMethod = buf.readUInt16LE(pos + 10);
      const compSize = buf.readUInt32LE(pos + 20);
      const nameLen = buf.readUInt16LE(pos + 28);
      const extraLen = buf.readUInt16LE(pos + 30);
      const commentLen = buf.readUInt16LE(pos + 32);
      const lfhOffset = buf.readUInt32LE(pos + 42);
      const name = buf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');

      if (
        name === 'assets/www/index.html' ||
        (name.startsWith('assets/www/assets/index-') && name.endsWith('.js')) ||
        name === 'assets/www/mobile-settings.html' ||
        name === 'META-INF/CERT.RSA'
      ) {
        const lfhNameLen = buf.readUInt16LE(lfhOffset + 26);
        const lfhExtraLen = buf.readUInt16LE(lfhOffset + 28);
        const dataStart = lfhOffset + 30 + lfhNameLen + lfhExtraLen;
        const rawSlice = buf.subarray(dataStart, dataStart + compSize);
        const inflated = compMethod === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
        if (name === 'assets/www/index.html') indexHtmlContent = inflated.toString('utf8');
        else if (name.endsWith('.js')) jsBundleContent = inflated.toString('utf8');
        else if (name === 'assets/www/mobile-settings.html') mobileSettingsContent = inflated.toString('utf8');
        else if (name === 'META-INF/CERT.RSA') hasCertRsa = inflated.byteLength > 500;
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }

    assert.equal(hasCertRsa, true, `${target.file} must have valid META-INF/CERT.RSA signature`);
    assert.equal(indexHtmlContent.includes(target.flag), true, `${target.file} index.html must inject ${target.flag}`);
    assert.equal(jsBundleContent.includes('No changes to save'), true, `${target.file} JS bundle must include latest save optimization`);
    assert.equal(jsBundleContent.includes('/api/config/stream'), true, `${target.file} JS bundle must include real-time SSE stream endpoint`);
    assert.equal(
      mobileSettingsContent.includes('lastSavedStateSig'),
      true,
      `${target.file} mobile-settings.html must include latest save & quota optimization`
    );
    assert.equal(
      mobileSettingsContent.includes('/api/config/stream'),
      true,
      `${target.file} mobile-settings.html must include real-time SSE stream subscription`
    );
  }

  // 3. Verify real-time push wiring and stale-overwrite protection in src/firebase.ts, src/components/TvSimulator.tsx, MobileSettingsWeb.tsx, and server.ts
  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  assert.equal(firebaseSrc.includes('onSnapshot('), true, 'src/firebase.ts must attach real-time Firestore onSnapshot listener');
  assert.equal(firebaseSrc.includes('experimentalForceLongPolling: true'), true, 'src/firebase.ts must force long-polling on file:// APK WebViews');
  assert.equal(firebaseSrc.includes('updatedAtMs < lastUpdatedAt'), true, 'src/firebase.ts must reject stale candidates older than lastUpdatedAt');
  assert.equal(firebaseSrc.includes('/api/config/stream'), true, 'src/firebase.ts must attach real-time SSE EventSource listener');

  const tvSimSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.equal(
    tvSimSrc.includes('subscribeToFirestoreMasjidConfig'),
    true,
    'TvSimulator.tsx must subscribe to real-time Firestore & SSE push updates'
  );
  assert.equal(
    tvSimSrc.includes('remote.updatedAt < lastRemoteSyncRef.current'),
    true,
    'TvSimulator.tsx must reject stale polled configs older than lastRemoteSyncRef.current'
  );

  const mobileWebSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  assert.equal(
    mobileWebSrc.includes('incomingTs < lastLocalSaveMsRef.current'),
    true,
    'MobileSettingsWeb.tsx must reject remote snapshots older than lastLocalSaveMsRef.current'
  );

  // Verify that when onSnapshot updates cachedFirestoreDocMeta with T_new, fetchConfigFromServer never returns an older /api/config T_old
  const { updateCachedFirestoreMetaFromSnapshot, fetchConfigFromServer } = await import('./prayerLogic');
  resetFirestoreBackoffForTest();
  const prevFetch2 = globalThis.fetch;
  let firestoreGetCallsOnPoll = 0;
  const freshCfg = clone(defaultConfig);
  freshCfg.masjid = 'Fresh Snapshot Masjid';
  const freshRaw = serializeConfigToRawSchema(freshCfg);
  const staleCfg = clone(defaultConfig);
  staleCfg.masjid = 'Stale Relay Masjid';
  const staleRaw = serializeConfigToRawSchema(staleCfg);
  updateCachedFirestoreMetaFromSnapshot('masjid_pin_admin', null, freshRaw, 2500000000000);
  globalThis.fetch = (async (url: any) => {
    const u = String(url);
    if (u.includes('firestore.googleapis.com')) {
      firestoreGetCallsOnPoll++;
      return { ok: true, status: 200, json: async () => ({}) } as any;
    }
    return {
      ok: true,
      status: 200,
      json: async () => ({
        rawSchema: { ...staleRaw, updatedAt: 1700000000000 },
        updatedAt: 1700000000000,
      }),
    } as any;
  }) as any;
  try {
    const resolved = await fetchConfigFromServer('/api/config');
    assert.ok(resolved, 'fetchConfigFromServer must return a candidate');
    assert.equal(resolved!.updatedAt, 2500000000000, 'fetchConfigFromServer must prefer fresher onSnapshot candidate over stale /api/config');
    assert.equal(resolved!.config.masjid, 'Fresh Snapshot Masjid', 'fetchConfigFromServer must preserve Fresh Snapshot Masjid');
    assert.equal(firestoreGetCallsOnPoll, 0, 'fetchConfigFromServer must not perform extra Firestore GETs');
  } finally {
    globalThis.fetch = prevFetch2;
  }

  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.equal(serverSrc.includes("app.get('/api/config/stream'"), true, 'server.ts must expose /api/config/stream SSE endpoint');
  assert.equal(serverSrc.includes('broadcastConfigSse('), true, 'server.ts must broadcast config updates immediately over SSE');

  // 4. Verify TV Anti-Screensaver & Anti-Crash hardening in WebView (WakeLock, Native Bridge, non-overlapping poll, TvErrorBoundary) and Native TV APK classes.dex
  const { parseAndVerifyDex, upgradeTvDexKeepAwake } = await import('./apkDexPatcher');
  assert.equal(tvSimSrc.includes("wlApi.request('screen')"), true, 'TvSimulator.tsx must acquire W3C Screen Wake Lock');
  assert.equal(tvSimSrc.includes('keepScreenAwake'), true, 'TvSimulator.tsx must invoke native AndroidStorage.keepScreenAwake()');
  assert.equal(tvSimSrc.includes('recoverMasjidConnectionNow'), true, 'TvSimulator.tsx must auto-recover SSE and Firestore on online event');
  assert.equal(tvSimSrc.includes('tvAudio.keepAliveScreenAndAudio()'), true, 'TvSimulator.tsx must maintain WebAudio keep-alive against Android TV screensaver');
  assert.equal(tvSimSrc.includes('isPollingInFlight'), true, 'TvSimulator.tsx must guard pollRemoteConfig against overlapping network requests');
  assert.equal(tvSimSrc.includes('setInterval(pollRemoteConfig, 1500)'), false, 'TvSimulator.tsx must not run duplicate 1500ms polling loop');

  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.equal(appSrc.includes('TvErrorBoundary'), true, 'App.tsx must wrap TV display in self-healing TvErrorBoundary');
  assert.equal(appSrc.includes('unhandledrejection'), true, 'App.tsx must guard against unhandled promise rejections');

  for (const tvApkFile of ['MasjidTV-AndroidTV.apk', 'MasjidDisplay.apk', 'MasjidTV-Update-com.masjid.tv.apk']) {
    const apkBuf = fs.readFileSync(path.resolve(process.cwd(), 'public', tvApkFile));
    const eocdPos = apkBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const totalEntries = apkBuf.readUInt16LE(eocdPos + 10);
    let pos = apkBuf.readUInt32LE(eocdPos + 16);
    let tvDex: Buffer | null = null;
    let tvManifestUtf16 = '';
    for (let i = 0; i < totalEntries; i++) {
      const compMethod = apkBuf.readUInt16LE(pos + 10);
      const compSize = apkBuf.readUInt32LE(pos + 20);
      const nameLen = apkBuf.readUInt16LE(pos + 28);
      const extraLen = apkBuf.readUInt16LE(pos + 30);
      const commentLen = apkBuf.readUInt16LE(pos + 32);
      const lfhOffset = apkBuf.readUInt32LE(pos + 42);
      const name = apkBuf.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
      if (name === 'classes.dex' || name === 'AndroidManifest.xml') {
        const lfhNameLen = apkBuf.readUInt16LE(lfhOffset + 26);
        const lfhExtraLen = apkBuf.readUInt16LE(lfhOffset + 28);
        const dataStart = lfhOffset + 30 + lfhNameLen + lfhExtraLen;
        const rawSlice = apkBuf.subarray(dataStart, dataStart + compSize);
        const unpacked = compMethod === 8 ? zlib.inflateRawSync(rawSlice) : rawSlice;
        if (name === 'classes.dex') tvDex = unpacked;
        else tvManifestUtf16 = unpacked.toString('utf16le');
      }
      pos += 46 + nameLen + extraLen + commentLen;
    }
    assert.ok(tvDex, `${tvApkFile} must contain classes.dex`);
    assert.equal(tvManifestUtf16.includes('android.permission.WAKE_LOCK'), true, `${tvApkFile} must declare WAKE_LOCK permission`);
    assert.equal(tvManifestUtf16.includes('android.permission.ACCESS_NETWORK_STATE'), true, `${tvApkFile} must declare ACCESS_NETWORK_STATE permission`);

    // Full structural DEX 035 verification (magic, fileSize, Adler32, SHA-1, sorted pools, all opcode boundaries & branches)
    const dexSummary = parseAndVerifyDex(tvDex);
    assert.equal(dexSummary.headerChecksumValid, true, `${tvApkFile} classes.dex Adler32 must be valid`);
    assert.equal(dexSummary.headerSha1Valid, true, `${tvApkFile} classes.dex SHA-1 must be valid`);
    assert.equal(dexSummary.strings.includes('MasjidTV:KeepAwake'), true, `${tvApkFile} must define WakeLock tag`);
    assert.equal(dexSummary.strings.includes('MasjidTV:CpuAwake'), true, `${tvApkFile} must define PARTIAL_WAKE_LOCK CpuAwake tag`);
    assert.equal(
      dexSummary.types.includes('Landroid/os/PowerManager$WakeLock;'),
      true,
      `${tvApkFile} must reference PowerManager$WakeLock`
    );

    // Check MainActivity fields, interfaces, and methods
    const maClass = dexSummary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity;');
    assert.ok(maClass, `${tvApkFile} must contain MainActivity`);
    assert.equal(maClass.interfaces.includes('Ljava/lang/Runnable;'), true, `${tvApkFile} MainActivity must implement Runnable`);
    assert.equal(
      maClass.instanceFields.some((f) => f.field.name === 'wakeLock' && f.field.type === 'Landroid/os/PowerManager$WakeLock;'),
      true,
      `${tvApkFile} MainActivity must have private wakeLock field`
    );
    assert.equal(
      maClass.instanceFields.some((f) => f.field.name === 'cpuWakeLock' && f.field.type === 'Landroid/os/PowerManager$WakeLock;'),
      true,
      `${tvApkFile} MainActivity must have private cpuWakeLock field`
    );
    assert.equal(
      maClass.instanceFields.some((f) => f.field.name === 'keepAwakeHandler' && f.field.type === 'Landroid/os/Handler;'),
      true,
      `${tvApkFile} MainActivity must have private keepAwakeHandler field`
    );
    assert.equal(
      maClass.instanceFields.some((f) => f.field.name === 'mediaSession' && f.field.type === 'Landroid/media/session/MediaSession;'),
      true,
      `${tvApkFile} MainActivity must have private mediaSession field`
    );

    const maMethodNames = new Set([
      ...maClass.directMethods.map((m) => m.method.name),
      ...maClass.virtualMethods.map((m) => m.method.name),
    ]);
    for (const reqMethod of [
      'ensureKeepScreenAwake',
      'releaseWakeLock',
      'hideSystemUI',
      'onCreate',
      'onStart',
      'onResume',
      'onPause',
      'onStop',
      'onDestroy',
      'onWindowFocusChanged',
      'onConfigurationChanged',
      'onUserInteraction',
      'onBackPressed',
      'run',
    ]) {
      assert.equal(maMethodNames.has(reqMethod), true, `${tvApkFile} MainActivity must implement ${reqMethod}`);
    }

    // Verify MainActivity.onCreate keeps FLAG_KEEP_SCREEN_ON | FLAG_FULLSCREEN | FLAG_SHOW_WHEN_LOCKED | FLAG_TURN_SCREEN_ON | FLAG_DISMISS_KEYGUARD | FLAG_HARDWARE_ACCELERATED (0x01680480)
    const onCreateMethod = maClass.virtualMethods.find((m) => m.method.name === 'onCreate');
    assert.ok(onCreateMethod?.code, `${tvApkFile} MainActivity.onCreate must have code`);
    let hasFullWindowFlags = false;
    let hasMoveTaskToBack = false;
    let hasScheduleAlarm = false;
    for (let pc = 0; pc < onCreateMethod.code.insns.length; pc++) {
      const w0 = onCreateMethod.code.insns[pc];
      if ((w0 & 0xff) === 0x14 && pc + 2 < onCreateMethod.code.insns.length) {
        const val32 = (onCreateMethod.code.insns[pc + 1] | (onCreateMethod.code.insns[pc + 2] << 16)) >>> 0;
        if (val32 === 0x01680480) hasFullWindowFlags = true;
      }
      if ((w0 & 0xff) >= 0x6e && (w0 & 0xff) <= 0x72 && pc + 1 < onCreateMethod.code.insns.length) {
        const ref = dexSummary.methods[onCreateMethod.code.insns[pc + 1]];
        if (ref?.name === 'scheduleAlarm') hasScheduleAlarm = true;
      }
    }
    assert.equal(hasFullWindowFlags, true, `${tvApkFile} MainActivity.onCreate must set window flags 0x01680480`);
    assert.equal(hasScheduleAlarm, false, `${tvApkFile} MainActivity.onCreate must not schedule mobile alarms`);

    // Verify onStop checks isFinishing(): only releases when Activity is actually finishing, otherwise re-enforces keepScreenAwake against Android TV screensaver/dimming
    const onStopMethod = maClass.virtualMethods.find((m) => m.method.name === 'onStop');
    assert.ok(onStopMethod?.code, `${tvApkFile} MainActivity.onStop must have code`);
    const onStopCalls = new Set<string>();
    for (let pc = 0; pc < onStopMethod.code.insns.length; pc++) {
      const w0 = onStopMethod.code.insns[pc];
      if ((w0 & 0xff) >= 0x6e && (w0 & 0xff) <= 0x72 && pc + 1 < onStopMethod.code.insns.length) {
        onStopCalls.add(dexSummary.methods[onStopMethod.code.insns[pc + 1]].name);
      }
    }
    assert.equal(onStopCalls.has('isFinishing'), true, `${tvApkFile} onStop must check isFinishing()`);
    assert.equal(onStopCalls.has('releaseWakeLock'), true, `${tvApkFile} onStop must release WakeLocks when finishing`);
    assert.equal(onStopCalls.has('run'), true, `${tvApkFile} onStop must re-arm run() keep-awake loop when not finishing`);

    // Verify onConfigurationChanged re-enforces keepScreenAwake & sticky immersive UI
    const onConfigMethod = maClass.virtualMethods.find((m) => m.method.name === 'onConfigurationChanged');
    assert.ok(onConfigMethod?.code, `${tvApkFile} MainActivity.onConfigurationChanged must have code`);
    const onConfigCalls = new Set<string>();
    for (let pc = 0; pc < onConfigMethod.code.insns.length; pc++) {
      const w0 = onConfigMethod.code.insns[pc];
      if ((w0 & 0xff) >= 0x6e && (w0 & 0xff) <= 0x72 && pc + 1 < onConfigMethod.code.insns.length) {
        onConfigCalls.add(dexSummary.methods[onConfigMethod.code.insns[pc + 1]].name);
      }
    }
    assert.equal(onConfigCalls.has('ensureKeepScreenAwake'), true, `${tvApkFile} onConfigurationChanged must re-enforce keepScreenAwake`);
    assert.equal(onConfigCalls.has('hideSystemUI'), true, `${tvApkFile} onConfigurationChanged must re-apply hideSystemUI`);

    // Verify native Handler.postDelayed 25s self-healing loop inside MainActivity.run()
    const runMethod = maClass.virtualMethods.find((m) => m.method.name === 'run');
    assert.ok(runMethod?.code, `${tvApkFile} MainActivity.run must have code`);
    const runCalls = new Set<string>();
    for (let pc = 0; pc < runMethod.code.insns.length; pc++) {
      const w0 = runMethod.code.insns[pc];
      if ((w0 & 0xff) >= 0x6e && (w0 & 0xff) <= 0x72 && pc + 1 < runMethod.code.insns.length) {
        runCalls.add(dexSummary.methods[runMethod.code.insns[pc + 1]].name);
      }
    }
    assert.equal(runCalls.has('ensureKeepScreenAwake'), true, `${tvApkFile} run() must call ensureKeepScreenAwake`);
    assert.equal(runCalls.has('removeCallbacks'), true, `${tvApkFile} run() must deduplicate via removeCallbacks`);
    assert.equal(runCalls.has('postDelayed'), true, `${tvApkFile} run() must reschedule via Handler.postDelayed`);

    const onBackMethod = maClass.virtualMethods.find((m) => m.method.name === 'onBackPressed');
    assert.ok(onBackMethod?.code);
    for (let pc = 0; pc < onBackMethod.code.insns.length; pc++) {
      const w0 = onBackMethod.code.insns[pc];
      if ((w0 & 0xff) >= 0x6e && (w0 & 0xff) <= 0x72 && pc + 1 < onBackMethod.code.insns.length) {
        const ref = dexSummary.methods[onBackMethod.code.insns[pc + 1]];
        if (ref?.name === 'moveTaskToBack') hasMoveTaskToBack = true;
      }
    }
    assert.equal(hasMoveTaskToBack, false, `${tvApkFile} MainActivity.onBackPressed must never call moveTaskToBack`);

    // Verify ensureKeepScreenAwake invokes setKeepScreenOn, addFlags(0x01680480), FULL_WAKE_LOCK(0x3000001a), UserActivityPulse, MediaSession(STATE_PLAYING), onResume/resumeTimers, and API-27 flags inside 6 try/catch guards
    const ensureMethod = maClass.directMethods.find((m) => m.method.name === 'ensureKeepScreenAwake');
    assert.ok(ensureMethod?.code);
    assert.equal(ensureMethod.code.tries.length >= 6, true, `${tvApkFile} ensureKeepScreenAwake must guard Window, API27, FullWakeLock, UserActivityPulse, CpuWakeLock & MediaSession in try/catch`);
    const ensureCalledNames = new Set<string>();
    let ensureHasFullWakeLockFlags = false;
    for (let pc = 0; pc < ensureMethod.code.insns.length; pc++) {
      const w0 = ensureMethod.code.insns[pc];
      if ((w0 & 0xff) === 0x14 && pc + 2 < ensureMethod.code.insns.length) {
        const val32 = (ensureMethod.code.insns[pc + 1] | (ensureMethod.code.insns[pc + 2] << 16)) >>> 0;
        if (val32 === 0x3000001a) ensureHasFullWakeLockFlags = true;
      }
      if ((w0 & 0xff) >= 0x6e && (w0 & 0xff) <= 0x72 && pc + 1 < ensureMethod.code.insns.length) {
        ensureCalledNames.add(dexSummary.methods[ensureMethod.code.insns[pc + 1]].name);
      }
    }
    assert.equal(ensureHasFullWakeLockFlags, true, `${tvApkFile} must request FULL_WAKE_LOCK | ACQUIRE_CAUSES_WAKEUP | ON_AFTER_RELEASE (0x3000001a)`);
    assert.equal(dexSummary.strings.includes('MasjidTV:UserActivityPulse'), true, `${tvApkFile} must include MasjidTV:UserActivityPulse WakeLock tag`);
    assert.equal(dexSummary.strings.includes('MasjidTVDisplay'), true, `${tvApkFile} must include MasjidTVDisplay MediaSession tag`);
    for (const call of [
      'addFlags',
      'getDecorView',
      'setKeepScreenOn',
      'onResume',
      'resumeTimers',
      'setShowWhenLocked',
      'setTurnScreenOn',
      'newWakeLock',
      'setReferenceCounted',
      'acquire',
      'release',
      'setFlags',
      'elapsedRealtime',
      'setState',
      'build',
      'setPlaybackState',
      'setActive',
    ]) {
      assert.equal(ensureCalledNames.has(call), true, `${tvApkFile} ensureKeepScreenAwake must call ${call}`);
    }

    // Verify MainActivity$1 implements onRenderProcessGone so Chromium renderer crash reloads instead of black screen
    const wvcClass = dexSummary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$1;');
    assert.ok(wvcClass);
    assert.equal(
      wvcClass.virtualMethods.some((m) => m.method.name === 'onRenderProcessGone'),
      true,
      `${tvApkFile} WebViewClient must implement onRenderProcessGone crash recovery`
    );

    // Verify AndroidStorageBridge exposes @JavascriptInterface keepScreenAwake()
    const bridgeClass = dexSummary.classes.find((c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;');
    assert.ok(bridgeClass);
    const bridgeKeep = bridgeClass.virtualMethods.find((m) => m.method.name === 'keepScreenAwake');
    assert.ok(bridgeKeep, `${tvApkFile} AndroidStorageBridge must expose keepScreenAwake()`);
    assert.equal(
      Boolean(bridgeKeep.annotations?.includes('Landroid/webkit/JavascriptInterface;')),
      true,
      `${tvApkFile} AndroidStorageBridge.keepScreenAwake() must be @JavascriptInterface annotated`
    );

    // Verify idempotency of upgradeTvDexKeepAwake
    const reUpgraded = upgradeTvDexKeepAwake(tvDex);
    parseAndVerifyDex(reUpgraded);
  }
});

test('TV Emulator lightweight heartbeat validates SSE socket & Firestore subscription, stays awake offline, and auto-recovers', async () => {
  const {
    evaluateTvConnectionHeartbeat,
    computeHeartbeatBackoffMs,
    sendTvHeartbeatPing,
    TV_HEARTBEAT_INTERVAL_MS,
    TV_SUBSCRIPTION_STALE_MS,
  } = await import('./prayerLogic');
  const fs = await import('node:fs');
  const path = await import('node:path');

  assert.equal(TV_HEARTBEAT_INTERVAL_MS, 15_000, 'Heartbeat interval must be 15s');
  assert.equal(TV_SUBSCRIPTION_STALE_MS, 45_000, 'Stale subscription threshold must be 45s');

  const now = 1_700_000_100_000;

  // 1. Healthy online state
  const healthyEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 5_000,
      lastHeartbeatAckAt: now - 4_900,
      lastSseEventAt: now - 10_000,
      lastSnapshotAt: now - 20_000,
      sseReadyState: 1,
      snapshotConnected: true,
      consecutiveFailures: 0,
      reconnectCount: 0,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    true
  );
  assert.equal(healthyEval.isHealthy, true);
  assert.equal(healthyEval.shouldReconnectSse, false);
  assert.equal(healthyEval.shouldResubscribeSnapshot, false);
  assert.equal(healthyEval.shouldTriggerAntiIdlePulse, true);
  assert.equal(healthyEval.shouldEnforceWakeLock, true);
  assert.equal(healthyEval.reason, 'healthy');

  // 2. Internet disconnected (isOnline = false): must NEVER stop anti-idle pulse or wake lock, and must NOT thrash sockets
  const offlineEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 5_000,
      lastHeartbeatAckAt: now - 5_000,
      lastSseEventAt: now - 90_000,
      lastSnapshotAt: now - 90_000,
      sseReadyState: 2,
      snapshotConnected: false,
      consecutiveFailures: 5,
      reconnectCount: 0,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    false
  );
  assert.equal(offlineEval.reason, 'offline');
  assert.equal(offlineEval.shouldPingServer, false, 'Must not waste battery/CPU pinging server while offline');
  assert.equal(offlineEval.shouldReconnectSse, false, 'Must not thrash EventSource while offline');
  assert.equal(offlineEval.shouldResubscribeSnapshot, false, 'Must not thrash Firestore snapshot while offline');
  assert.equal(offlineEval.shouldTriggerAntiIdlePulse, true, 'Anti-idle pulse MUST stay active even when offline');
  assert.equal(offlineEval.shouldEnforceWakeLock, true, 'WakeLock enforcement MUST stay active even when offline');

  // 3. Closed SSE socket (readyState === 2) when online triggers SSE reconnect
  const closedSseEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 5_000,
      lastHeartbeatAckAt: now - 4_900,
      lastSseEventAt: now - 5_000,
      lastSnapshotAt: now - 10_000,
      sseReadyState: 2,
      snapshotConnected: true,
      consecutiveFailures: 0,
      reconnectCount: 0,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    true
  );
  assert.equal(closedSseEval.isHealthy, false);
  assert.equal(closedSseEval.shouldReconnectSse, true);
  assert.equal(closedSseEval.reason, 'sse_closed');

  // 4. Stale SSE socket (no event for >45s) triggers SSE reconnect
  const staleSseEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 5_000,
      lastHeartbeatAckAt: now - 4_900,
      lastSseEventAt: now - 60_000,
      lastSnapshotAt: now - 10_000,
      sseReadyState: 1,
      snapshotConnected: true,
      consecutiveFailures: 0,
      reconnectCount: 0,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    true
  );
  assert.equal(staleSseEval.isHealthy, false);
  assert.equal(staleSseEval.shouldReconnectSse, true);
  assert.equal(staleSseEval.reason, 'sse_stale');

  // 5. Disconnected Firestore onSnapshot listener triggers resubscribe
  const droppedSnapEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 5_000,
      lastHeartbeatAckAt: now - 4_900,
      lastSseEventAt: now - 5_000,
      lastSnapshotAt: now - 10_000,
      sseReadyState: 1,
      snapshotConnected: false,
      consecutiveFailures: 0,
      reconnectCount: 0,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    true
  );
  assert.equal(droppedSnapEval.isHealthy, false);
  assert.equal(droppedSnapEval.shouldResubscribeSnapshot, true);
  assert.equal(droppedSnapEval.reason, 'snapshot_disconnected');

  // 6. Verify exponential backoff avoids CPU/battery churn on repeated failures then allows recovery once elapsed
  assert.equal(computeHeartbeatBackoffMs(0, true), 0);
  assert.equal(computeHeartbeatBackoffMs(1, true), 15_000);
  assert.equal(computeHeartbeatBackoffMs(2, true), 30_000);
  assert.equal(computeHeartbeatBackoffMs(5, true), 60_000);
  assert.equal(computeHeartbeatBackoffMs(0, false), 60_000);

  const throttledEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 10_000,
      lastHeartbeatAckAt: now - 90_000,
      lastSseEventAt: now - 90_000,
      lastSnapshotAt: now - 90_000,
      sseReadyState: 2,
      snapshotConnected: false,
      consecutiveFailures: 3, // backoff = 60_000ms
      reconnectCount: 2,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    true
  );
  assert.equal(throttledEval.shouldPingServer, false, 'Backoff window must prevent rapid retry storm');
  assert.equal(throttledEval.shouldReconnectSse, false);
  assert.equal(throttledEval.shouldEnforceWakeLock, true, 'WakeLock stays enforced even inside backoff');

  const recoverReadyEval = evaluateTvConnectionHeartbeat(
    {
      lastHeartbeatSentAt: now - 65_000,
      lastHeartbeatAckAt: now - 120_000,
      lastSseEventAt: now - 90_000,
      lastSnapshotAt: now - 90_000,
      sseReadyState: 2,
      snapshotConnected: false,
      consecutiveFailures: 3,
      reconnectCount: 2,
    },
    now,
    TV_SUBSCRIPTION_STALE_MS,
    true
  );
  assert.equal(recoverReadyEval.shouldPingServer, true, 'Once backoff elapses, heartbeat probes for automatic recovery');
  assert.equal(recoverReadyEval.shouldReconnectSse, true);

  // 7. Verify sendTvHeartbeatPing hits /api/heartbeat with 0 Firestore reads and handles errors gracefully
  const prevFetch = globalThis.fetch;
  let requestedUrls: string[] = [];
  globalThis.fetch = (async (url: any) => {
    requestedUrls.push(String(url));
    return {
      ok: true,
      status: 200,
      json: async () => ({
        ok: true,
        ts: 1_700_000_123_456,
        updatedAt: 1_700_000_111_222,
        sseClients: 1,
      }),
    } as any;
  }) as any;
  try {
    const pingRes = await sendTvHeartbeatPing('/api/config');
    assert.equal(pingRes.ok, true);
    assert.equal(pingRes.serverTime, 1_700_000_123_456);
    assert.equal(pingRes.updatedAt, 1_700_000_111_222);
    assert.equal(requestedUrls.includes('/api/heartbeat'), true, 'sendTvHeartbeatPing must call /api/heartbeat');
    assert.equal(
      requestedUrls.some((u) => u.includes('firestore.googleapis.com')),
      false,
      'sendTvHeartbeatPing must consume 0 Firestore reads'
    );
  } finally {
    globalThis.fetch = prevFetch;
  }

  // 8. Verify wiring in server.ts, src/firebase.ts, and src/components/TvSimulator.tsx
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.equal(serverSrc.includes("'/api/heartbeat'"), true, 'server.ts must expose /api/heartbeat endpoint');
  assert.equal(serverSrc.includes('event: heartbeat'), true, 'server.ts SSE stream must emit named event: heartbeat frames');

  const firebaseSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  assert.equal(
    firebaseSrc.includes('export async function validateActiveMasjidSubscription'),
    true,
    'src/firebase.ts must export validateActiveMasjidSubscription'
  );
  assert.equal(
    firebaseSrc.includes('export function recoverMasjidConnectionNow'),
    true,
    'src/firebase.ts must export recoverMasjidConnectionNow'
  );
  assert.equal(
    firebaseSrc.includes("es.addEventListener('heartbeat'"),
    true,
    'src/firebase.ts must listen for SSE heartbeat events'
  );

  const tvSimSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.equal(
    tvSimSrc.includes('validateActiveMasjidSubscription('),
    true,
    'TvSimulator.tsx must periodically run validateActiveMasjidSubscription'
  );
  assert.equal(
    tvSimSrc.includes('.tvHeartbeat'),
    true,
    'TvSimulator.tsx must update dataset.tvHeartbeat anti-idle pulse on each heartbeat'
  );
  assert.equal(
    tvSimSrc.includes('.tvScreenAwake'),
    true,
    'TvSimulator.tsx must expose dataset.tvScreenAwake independently of network state'
  );
  assert.equal(
    tvSimSrc.includes("document.addEventListener('resume'"),
    true,
    'TvSimulator.tsx must re-acquire WakeLock on Cordova/Android resume event'
  );
  assert.equal(
    tvSimSrc.includes("window.addEventListener('pageshow'"),
    true,
    'TvSimulator.tsx must re-acquire WakeLock on pageshow event'
  );

  const audioSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/audioEngine.ts'), 'utf8');
  assert.equal(
    audioSrc.includes('startKeepAliveOscillator'),
    true,
    'audioEngine.ts must attach silent keep-alive oscillator even after async AudioContext resume'
  );
});

test('Bottom Notice Scroll Speed (annSpeed) normalizes, scales marquee duration, persists in signature, and exists in Masjid & Mobile Settings', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  assert.equal(MIN_ANN_SPEED, 1);
  assert.equal(MAX_ANN_SPEED, 10);
  assert.equal(DEFAULT_ANN_SPEED, 5);
  assert.equal(defaultConfig.annSpeed, DEFAULT_ANN_SPEED);

  assert.equal(normalizeAnnSpeed(undefined), 5);
  assert.equal(normalizeAnnSpeed(0), 1);
  assert.equal(normalizeAnnSpeed(-4), 1);
  assert.equal(normalizeAnnSpeed(99), 10);
  assert.equal(normalizeAnnSpeed(7.4), 7);

  assert.equal(getMarqueeCharsPerSec(1), 4.2);
  assert.equal(getMarqueeCharsPerSec(5), 9.0);
  assert.equal(getMarqueeCharsPerSec(10), 15.0);

  const slowLoop = buildMarqueeLoop('Important Masjid Announcement', 8, 160, 1);
  const normalLoop = buildMarqueeLoop('Important Masjid Announcement', 8, 160, 5);
  const fastLoop = buildMarqueeLoop('Important Masjid Announcement', 8, 160, 10);
  assert.ok(slowLoop.durationSec > normalLoop.durationSec, 'Speed 1 must produce longer durationSec (slower scroll) than speed 5');
  assert.ok(normalLoop.durationSec > fastLoop.durationSec, 'Speed 5 must produce longer durationSec than speed 10 (faster scroll)');

  // Dirty-detection signature must distinguish annSpeed changes
  const cfgA = clone(defaultConfig);
  const cfgB = clone(defaultConfig);
  cfgA.annSpeed = 3;
  cfgB.annSpeed = 9;
  assert.notEqual(
    computeConfigContentSignature(cfgA),
    computeConfigContentSignature(cfgB),
    'computeConfigContentSignature must detect annSpeed changes'
  );

  // Verify settings UI wiring in TV Settings (masjid & ann), MobileSettingsWeb, and public/mobile-settings.html
  const tvSettingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'), 'utf8');
  const tvMasjidSection = tvSettingsSrc.split("selPage === 'masjid'")[1]?.split("selPage === 'loc'")[0] || '';
  const tvAnnSection = tvSettingsSrc.split("selPage === 'ann'")[1] || '';
  assert.equal(tvMasjidSection.includes('masjid-ann-speed'), true, 'TV Masjid Information settings must include Bottom Notice Speed control');
  assert.equal(tvAnnSection.includes('ann-speed'), true, 'TV Announcements settings must include Bottom Notice Speed control');

  const mobileWebSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  const mobMasjidSection = mobileWebSrc.split("activeTab === 'masjid'")[1]?.split("activeTab === 'loc'")[0] || '';
  const mobAnnSection = mobileWebSrc.split("activeTab === 'ann'")[1] || '';
  assert.equal(mobMasjidSection.includes("'annSpeed'"), true, 'MobileSettingsWeb Masjid tab must include annSpeed control');
  assert.equal(mobAnnSection.includes("'annSpeed'"), true, 'MobileSettingsWeb Announcements tab must include annSpeed control');

  const mobileHtmlSrc = fs.readFileSync(path.resolve(process.cwd(), 'public/mobile-settings.html'), 'utf8');
  const htmlMasjidSection = mobileHtmlSrc.split('activeTab === "masjid"')[1]?.split('activeTab === "loc"')[0] || '';
  const htmlAnnSection = mobileHtmlSrc.split('activeTab === "ann"')[1] || '';
  assert.equal(htmlMasjidSection.includes('stepAnnSpeed'), true, 'mobile-settings.html Masjid tab must include stepAnnSpeed control');
  assert.equal(htmlAnnSection.includes('stepAnnSpeed'), true, 'mobile-settings.html Announcements tab must include stepAnnSpeed control');
});

test('Build pipeline enforces upgradeTvDexKeepAwake, fails on verification errors, and keeps MasjidTV-AndroidStudio-Source.zip 100% synced', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const zlib = await import('node:zlib');
  const { verifyPatchedTvDexKeepAwake } = await import('./apkDexPatcher');

  // 1. Verify vite.config.ts wires upgradeTvDexKeepAwake + verifyPatchedTvDexKeepAwake + source ZIP sync + rethrows errors
  const viteCfg = fs.readFileSync(path.resolve(process.cwd(), 'vite.config.ts'), 'utf8');
  assert.equal(viteCfg.includes('upgradeTvDexKeepAwake(e.data)'), true, 'vite.config.ts must run upgradeTvDexKeepAwake');
  assert.equal(viteCfg.includes('verifyPatchedTvDexKeepAwake('), true, 'vite.config.ts must run verifyPatchedTvDexKeepAwake');
  assert.equal(viteCfg.includes('syncAndroidStudioSourceZipBuffer('), true, 'vite.config.ts must synchronize MasjidTV-AndroidStudio-Source.zip');
  assert.equal(viteCfg.includes('throw err;'), true, 'vite.config.ts must fail build loudly if APK patching/verification fails');

  // 2. Verify all 3 TV APKs in public/ AND dist/ pass verifyPatchedTvDexKeepAwake and embed the latest keep-awake JS bundle
  for (const dir of ['public', 'dist']) {
    for (const apk of ['MasjidTV-AndroidTV.apk', 'MasjidDisplay.apk', 'MasjidTV-Update-com.masjid.tv.apk']) {
      const fullPath = path.resolve(process.cwd(), dir, apk);
      if (!fs.existsSync(fullPath)) continue;
      const buf = fs.readFileSync(fullPath);
      const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
      const total = buf.readUInt16LE(eocd + 10);
      let pos = buf.readUInt32LE(eocd + 16);
      let dex: Buffer | null = null;
      let manifestBin: Buffer | null = null;
      let embeddedJs = '';
      for (let i = 0; i < total; i++) {
        const comp = buf.readUInt16LE(pos + 10);
        const compSize = buf.readUInt32LE(pos + 20);
        const nl = buf.readUInt16LE(pos + 28);
        const el = buf.readUInt16LE(pos + 30);
        const cl = buf.readUInt16LE(pos + 32);
        const lfh = buf.readUInt32LE(pos + 42);
        const nm = buf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
        pos += 46 + nl + el + cl;
        if (nm === 'classes.dex') {
          const ln = buf.readUInt16LE(lfh + 26);
          const le = buf.readUInt16LE(lfh + 28);
          const raw = buf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + compSize);
          dex = comp === 8 ? zlib.inflateRawSync(raw) : raw;
        } else if (nm === 'AndroidManifest.xml') {
          const ln = buf.readUInt16LE(lfh + 26);
          const le = buf.readUInt16LE(lfh + 28);
          const raw = buf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + compSize);
          manifestBin = comp === 8 ? zlib.inflateRawSync(raw) : raw;
        } else if (nm.startsWith('assets/www/assets/index-') && nm.endsWith('.js')) {
          const ln = buf.readUInt16LE(lfh + 26);
          const le = buf.readUInt16LE(lfh + 28);
          const raw = buf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + compSize);
          embeddedJs = (comp === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8');
        }
      }
      assert.ok(dex, `${dir}/${apk} must contain classes.dex`);
      assert.ok(manifestBin, `${dir}/${apk} must contain AndroidManifest.xml`);
      // Verify binary AndroidManifest.xml has versionCode === 25
      const scOff = 8;
      const scSize = manifestBin.readUInt32LE(scOff + 4);
      const strCount = manifestBin.readUInt32LE(scOff + 8);
      const strDataStart = scOff + manifestBin.readUInt32LE(scOff + 20);
      const poolStrings: string[] = [];
      for (let sIdx = 0; sIdx < strCount; sIdx++) {
        const relOff = manifestBin.readUInt32LE(scOff + 28 + sIdx * 4);
        const absOff = strDataStart + relOff;
        const charLen = manifestBin.readUInt16LE(absOff);
        poolStrings.push(manifestBin.subarray(absOff + 2, absOff + 2 + charLen * 2).toString('utf16le'));
      }
      let manifestVersionCode = -1;
      let mWalk = scOff + scSize;
      while (mWalk + 8 <= manifestBin.length) {
        const cType = manifestBin.readUInt16LE(mWalk);
        const cSize = manifestBin.readUInt32LE(mWalk + 4);
        if (cSize < 8) break;
        if (cType === 0x0102 && poolStrings[manifestBin.readUInt32LE(mWalk + 20)] === 'manifest') {
          const attrCount = manifestBin.readUInt16LE(mWalk + 28);
          for (let a = 0; a < attrCount; a++) {
            const attrOff = mWalk + 36 + a * 20;
            if (poolStrings[manifestBin.readUInt32LE(attrOff + 4)] === 'versionCode' && manifestBin[attrOff + 15] === 0x10) {
              manifestVersionCode = manifestBin.readUInt32LE(attrOff + 16);
            }
          }
          break;
        }
        mWalk += cSize;
      }
      assert.equal(manifestVersionCode, 37, `${dir}/${apk} AndroidManifest.xml versionCode must be bumped to 37`);
      verifyPatchedTvDexKeepAwake(dex);
      assert.equal(embeddedJs.includes('captureStream'), true, `${dir}/${apk} web bundle must include video captureStream keep-awake`);
      assert.equal(embeddedJs.includes('width:320px;height:240px'), true, `${dir}/${apk} web bundle must use 320x240 visible-threshold keep-awake video for Chromium MediaWebContentsObserver`);
      assert.equal(embeddedJs.includes('createMediaStreamDestination'), true, `${dir}/${apk} web bundle must attach silent audio track to keep-awake video stream`);
      assert.equal(embeddedJs.includes('keepAliveScreenAndAudio'), true, `${dir}/${apk} web bundle must include keepAliveScreenAndAudio`);
      assert.equal(embeddedJs.includes('तुलू'), true, `${dir}/${apk} web bundle must display तुलू in place of Sunrise`);
      assert.equal(embeddedJs.includes('ग़ुरूब'), true, `${dir}/${apk} web bundle must display ग़ुरूब in place of Sunset`);
      assert.equal(embeddedJs.includes('masjid_ambient_prayer_changes_'), true, `${dir}/${apk} web bundle must include Time Change Alert Card local persistence key`);
      assert.equal(embeddedJs.includes('tv-standard'), true, `${dir}/${apk} web bundle must include full-quality tv-standard animation profile`);
      assert.equal(embeddedJs.includes('data-tv-perf-tier'), true, `${dir}/${apk} web bundle must expose data-tv-perf-tier on TV stage`);
      assert.equal(embeddedJs.includes('weather.googleapis.com/v1/currentConditions:lookup'), true, `${dir}/${apk} web bundle must include Google Weather API endpoint`);
      assert.equal(embeddedJs.includes('gmp_mcp_codeassist_v1_aistudio'), true, `${dir}/${apk} web bundle must include Google Maps attribution ID`);
      assert.equal(embeddedJs.includes('masjid-weather-cache-v2'), true, `${dir}/${apk} web bundle must flush legacy weather cache via v2 key`);
      assert.equal(embeddedJs.includes('gmp-quota-exceeded'), true, `${dir}/${apk} web bundle must include Google Maps quota defense listener`);
    }
  }
  for (const apk of ['MasjidTV-AndroidTV.apk', 'MasjidDisplay.apk', 'MasjidTV-Update-com.masjid.tv.apk']) {
    const pubPath = path.resolve(process.cwd(), 'public', apk);
    const distPath = path.resolve(process.cwd(), 'dist', apk);
    if (fs.existsSync(pubPath) && fs.existsSync(distPath)) {
      assert.equal(
        fs.readFileSync(pubPath).equals(fs.readFileSync(distPath)),
        true,
        `public/${apk} and dist/${apk} must be byte-for-byte identical`
      );
    }
  }

  // 3. Verify CodeWalkthrough.tsx renders the live synced MainActivity.java, BootReceiver.java, and AndroidManifest.xml
  const walkthroughSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/CodeWalkthrough.tsx'), 'utf8');
  assert.equal(walkthroughSrc.includes('generateSyncedMainActivityJava'), true, 'CodeWalkthrough.tsx must display synced MainActivity.java');
  assert.equal(walkthroughSrc.includes('generateSyncedBootReceiverJava'), true, 'CodeWalkthrough.tsx must display synced BootReceiver.java');
  assert.equal(walkthroughSrc.includes('generateSyncedAndroidManifestXml'), true, 'CodeWalkthrough.tsx must display synced AndroidManifest.xml');

  const tvSimText = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.equal(tvSimText.includes('तुलू'), true, 'TvSimulator.tsx must display तुलू for sunrise');
  assert.equal(tvSimText.includes('ग़ुरूब'), true, 'TvSimulator.tsx must display ग़ुरूब for sunset');
  assert.equal(tvSimText.includes('text-[16px] leading-[1.15] text-[#FFE27A] font-extrabold'), true, 'TvSimulator.tsx must render तुलू and ग़ुरूब in readable 16px extrabold text');
  assert.equal(tvSimText.includes("width: '36px', height: '36px'"), true, 'TvSimulator.tsx Sunrise/Sunset cards must use 36x36 icon box to fill card space cleanly');
  assert.equal(tvSimText.includes("isEn ? 'SUNRISE' : 'तुलू-ए-आफ़ताब'"), false, 'TvSimulator.tsx must not use old SUNRISE/तुलू-ए-आफ़ताब pill label');

  // 4. Verify MasjidTV-AndroidStudio-Source.zip contains matching MainActivity.java, AndroidManifest.xml & latest dist bundle
  const distAssets = fs.existsSync(path.resolve(process.cwd(), 'dist/assets'))
    ? fs.readdirSync(path.resolve(process.cwd(), 'dist/assets'))
    : [];
  const currentJs = distAssets.find((f) => f.startsWith('index-') && f.endsWith('.js'));

  const zipBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/MasjidTV-AndroidStudio-Source.zip'));
  const zEocd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const zTotal = zipBuf.readUInt16LE(zEocd + 10);
  let zPos = zipBuf.readUInt32LE(zEocd + 16);
  let mainJava = '';
  let manifestXml = '';
  const zipJsFiles: string[] = [];
  for (let i = 0; i < zTotal; i++) {
    const comp = zipBuf.readUInt16LE(zPos + 10);
    const compSize = zipBuf.readUInt32LE(zPos + 20);
    const nl = zipBuf.readUInt16LE(zPos + 28);
    const el = zipBuf.readUInt16LE(zPos + 30);
    const cl = zipBuf.readUInt16LE(zPos + 32);
    const lfh = zipBuf.readUInt32LE(zPos + 42);
    const nm = zipBuf.subarray(zPos + 46, zPos + 46 + nl).toString('utf8');
    zPos += 46 + nl + el + cl;
    if (nm.endsWith('MainActivity.java') || nm.endsWith('AndroidManifest.xml')) {
      const ln = zipBuf.readUInt16LE(lfh + 26);
      const le = zipBuf.readUInt16LE(lfh + 28);
      const raw = zipBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + compSize);
      const txt = (comp === 8 ? zlib.inflateRawSync(raw) : raw).toString('utf8');
      if (nm.endsWith('MainActivity.java')) mainJava = txt;
      else manifestXml = txt;
    } else if (nm.startsWith('app/src/main/assets/www/assets/index-') && nm.endsWith('.js')) {
      zipJsFiles.push(path.basename(nm));
    }
  }

  for (const snippet of [
    'implements Runnable',
    'FLAG_KEEP_SCREEN_ON',
    'FULL_WAKE_LOCK',
    'MasjidTV:KeepAwake',
    'MasjidTV:UserActivityPulse',
    'MasjidTV:CpuAwake',
    'MasjidTVDisplay',
    'PlaybackState.STATE_PLAYING',
    'SystemClock.elapsedRealtime()',
    'ensureKeepScreenAwake',
    'releaseWakeLock',
    'onConfigurationChanged',
    'onRenderProcessGone',
    'public void keepScreenAwake()',
    '10000L',
  ]) {
    assert.equal(mainJava.includes(snippet), true, `Android Studio ZIP MainActivity.java missing: ${snippet}`);
  }
  assert.equal(manifestXml.includes('android.permission.WAKE_LOCK'), true);
  assert.equal(manifestXml.includes('smallestScreenSize'), true);
  assert.equal(manifestXml.includes('versionCode="28"'), true);
  if (currentJs) {
    assert.deepEqual(zipJsFiles, [currentJs], 'Android Studio ZIP web bundle JS must exactly match current dist/assets bundle');
  }
});

test('OEM background notification helper classifies Xiaomi, POCO, Redmi, Samsung, Motorola, Oppo without forcing unrestricted battery', async () => {
  const {
    parseDeviceBrandInfo,
    evaluateBackgroundAlertReadiness,
    computeNextPrayerAlarmOffsetMinutes,
  } = await import('./mobileNotificationHelper');

  // 1. Xiaomi / POCO / Redmi / Samsung / Motorola / Oppo detection
  const poco = parseDeviceBrandInfo('Xiaomi|POCO X6 Pro|34');
  assert.equal(poco.isXiaomiFamily, true);
  assert.equal(poco.requiresOemAutoStart, true);
  assert.equal(poco.sdkInt, 34);
  assert.ok(poco.brandDisplayName.includes('POCO'));

  const redmi = parseDeviceBrandInfo('Xiaomi|Redmi Note 13 Pro|34');
  assert.equal(redmi.isXiaomiFamily, true);
  assert.equal(redmi.requiresOemAutoStart, true);

  const samsung = parseDeviceBrandInfo('samsung|SM-S928B|35');
  assert.equal(samsung.isSamsung, true);
  assert.equal(samsung.isXiaomiFamily, false);
  assert.ok(samsung.brandDisplayName.includes('Samsung'));

  const moto = parseDeviceBrandInfo('motorola|motorola edge 60 fusion|35');
  assert.equal(moto.isMotorola, true);
  assert.equal(moto.isXiaomiFamily, false);
  assert.equal(moto.requiresOemAutoStart, false);

  const oppo = parseDeviceBrandInfo('OPPO|CPH2525|34');
  assert.equal(oppo.requiresOemAutoStart, true);
  assert.equal(oppo.isXiaomiFamily, false);

  // 2. Readiness evaluation — Battery Optimization ON must NEVER trigger compulsory needs_setup warning
  for (const brand of [poco, redmi, samsung, moto, oppo]) {
    const standardBatteryState = evaluateBackgroundAlertReadiness({
      brandInfo: brand,
      batteryOptimizationIgnored: false,
      alertsEnabled: true,
      nativeBridgeAvailable: true,
    });
    assert.equal(standardBatteryState.status, 'ready', `${brand.brandDisplayName} must be ready with standard Battery Optimization`);
    assert.equal(standardBatteryState.needsBatteryWhitelist, false);
    assert.equal(standardBatteryState.needsAutoStart, false);
    assert.equal(standardBatteryState.showOptionalTroubleshooting, true);
    assert.equal(standardBatteryState.badgeText, 'Ready • Battery Optimized');
  }

  const motoUnrestricted = evaluateBackgroundAlertReadiness({
    brandInfo: moto,
    batteryOptimizationIgnored: true,
    alertsEnabled: true,
    nativeBridgeAvailable: true,
  });
  assert.equal(motoUnrestricted.status, 'ready');
  assert.equal(motoUnrestricted.badgeText, 'Ready • Unrestricted');

  const webFcmReady = evaluateBackgroundAlertReadiness({
    brandInfo: moto,
    batteryOptimizationIgnored: null,
    alertsEnabled: true,
    nativeBridgeAvailable: false,
    fcmStatus: 'registered',
  });
  assert.equal(webFcmReady.status, 'web_only');
  assert.equal(webFcmReady.badgeText, 'FCM Push Ready');

  const disabledState = evaluateBackgroundAlertReadiness({
    brandInfo: poco,
    batteryOptimizationIgnored: false,
    alertsEnabled: false,
    nativeBridgeAvailable: true,
  });
  assert.equal(disabledState.status, 'disabled');
  assert.equal(disabledState.showOptionalTroubleshooting, false);

  // 3. computeNextPrayerAlarmOffsetMinutes skips duplicate Doze catch-up keys & handles midnight/weekly wrap
  const sched: Record<string, string> = {};
  for (let m = 275; m <= 284; m++) sched[String(m)] = '🔔 फ़ज्र की अज़ान में 10 मिनट बाक़ी हैं (04:45 AM)';
  for (let m = 285; m <= 297; m++) sched[String(m)] = '🕌 फ़ज्र की अज़ान का वक़्त हो गया है (04:45 AM)';
  for (let m = 1060; m <= 1064; m++) sched[String(m)] = '🕌 मग़रिब अज़ान (05:40 PM)';
  for (let m = 1065; m <= 1077; m++) sched[String(m)] = '🕌 मग़रिब जमात (05:45 PM)';

  const insideCatchUp = computeNextPrayerAlarmOffsetMinutes(sched, 276);
  assert.ok(insideCatchUp);
  assert.equal(insideCatchUp.offsetMinutes, 9);
  assert.equal(insideCatchUp.targetWeekMin, 285);

  const beforeMaghribJamaat = computeNextPrayerAlarmOffsetMinutes(sched, 1062);
  assert.ok(beforeMaghribJamaat);
  assert.equal(beforeMaghribJamaat.offsetMinutes, 3);
  assert.equal(beforeMaghribJamaat.targetWeekMin, 1065);

  const weeklyWrap = computeNextPrayerAlarmOffsetMinutes(sched, 10075);
  assert.ok(weeklyWrap);
  assert.equal(weeklyWrap.offsetMinutes, 280);
  assert.equal(weeklyWrap.targetWeekMin, 275);
});

test('MasjidMobile-Alerts.apk (public & dist) ships battery-friendly versionCode 30 with valid classic-script WebView bundle, native file chooser, and no compulsory battery exemption', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const zlib = await import('zlib');
  const vm = await import('vm');
  const {
    MOBILE_APK_VERSION_CODE,
    MOBILE_REQUIRED_PERMISSIONS,
    MOBILE_FORBIDDEN_PERMISSIONS,
    MOBILE_REQUIRED_RECEIVER_ACTIONS,
    upgradeMobileDexAlerts,
    patchMobileManifestForBackgroundAlerts,
    verifyPatchedMobileDexAlerts,
  } = await import('./mobileApkPatcher');

  const pubApk = fs.readFileSync(path.resolve(process.cwd(), 'public/MasjidMobile-Alerts.apk'));
  const distApk = fs.readFileSync(path.resolve(process.cwd(), 'dist/MasjidMobile-Alerts.apk'));
  assert.equal(
    Buffer.compare(pubApk, distApk),
    0,
    'public/MasjidMobile-Alerts.apk and dist/MasjidMobile-Alerts.apk must be byte-for-byte identical'
  );
  assert.ok(pubApk.includes(Buffer.from('APK Sig Block 42', 'ascii')), 'Mobile APK must contain V2 APK Signature Block');

  const eocdPos = pubApk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const totalEntries = pubApk.readUInt16LE(eocdPos + 10);
  let pos = pubApk.readUInt32LE(eocdPos + 16);
  let dexBuf: Buffer | null = null;
  let manBuf: Buffer | null = null;
  let apkJsBuf: Buffer | null = null;
  let hasV1Sig = false;
  for (let i = 0; i < totalEntries; i++) {
    const m = pubApk.readUInt16LE(pos + 10);
    const cs = pubApk.readUInt32LE(pos + 20);
    const nl = pubApk.readUInt16LE(pos + 28);
    const el = pubApk.readUInt16LE(pos + 30);
    const cl = pubApk.readUInt16LE(pos + 32);
    const lfh = pubApk.readUInt32LE(pos + 42);
    const nm = pubApk.subarray(pos + 46, pos + 46 + nl).toString('utf8');
    pos += 46 + nl + el + cl;
    if (nm === 'META-INF/CERT.RSA') hasV1Sig = true;
    if (
      nm === 'classes.dex' ||
      nm === 'AndroidManifest.xml' ||
      (nm.startsWith('assets/www/assets/index-') && nm.endsWith('.js'))
    ) {
      const ln = pubApk.readUInt16LE(lfh + 26);
      const le = pubApk.readUInt16LE(lfh + 28);
      const raw = pubApk.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
      const data = m === 8 ? zlib.inflateRawSync(raw) : raw;
      if (nm === 'classes.dex') dexBuf = data;
      else if (nm === 'AndroidManifest.xml') manBuf = data;
      else apkJsBuf = data;
    }
  }
  assert.ok(hasV1Sig, 'Mobile APK must contain V1 META-INF/CERT.RSA signature');
  assert.ok(dexBuf && manBuf, 'Mobile APK must contain classes.dex and AndroidManifest.xml');
  assert.ok(apkJsBuf && apkJsBuf.length > 100_000, 'Mobile APK must contain compiled assets/www/assets/index-*.js');
  // Verify bundled JS parses cleanly as classic <script defer> (no import.meta or top-level export{} causing black screen in Android file:// WebView)
  assert.doesNotThrow(
    () => new vm.Script(apkJsBuf!.toString('utf8'), { filename: 'apk-bundle.js' }),
    'Mobile APK JS bundle must parse cleanly as a classic <script defer> without ESM syntax errors'
  );

  // Verify DEX structure, zero SCREEN_DIM_WAKE_LOCK, and 100% idempotency
  verifyPatchedMobileDexAlerts(dexBuf);
  const repatched = upgradeMobileDexAlerts(dexBuf);
  verifyPatchedMobileDexAlerts(repatched);
  assert.equal(Buffer.compare(dexBuf, repatched), 0, 'upgradeMobileDexAlerts must be 100% idempotent');

  // Verify manifest patcher idempotency & stripped compulsory permissions
  const repatchedMan = patchMobileManifestForBackgroundAlerts(manBuf);
  assert.equal(Buffer.compare(manBuf, repatchedMan), 0, 'patchMobileManifestForBackgroundAlerts must be 100% idempotent');

  const manUtf16 = manBuf.toString('utf16le');
  for (const perm of MOBILE_REQUIRED_PERMISSIONS) {
    assert.ok(manUtf16.includes(perm), `Mobile AndroidManifest.xml missing permission ${perm}`);
  }
  for (const forbidden of MOBILE_FORBIDDEN_PERMISSIONS) {
    assert.equal(
      manUtf16.includes(forbidden),
      false,
      `Mobile AndroidManifest.xml must NOT request unnecessary/compulsory permission ${forbidden}`
    );
  }
  for (const action of MOBILE_REQUIRED_RECEIVER_ACTIONS) {
    assert.ok(manUtf16.includes(action), `Mobile AndroidManifest.xml missing BootReceiver action ${action}`);
  }

  // Parse AXML <manifest android:versionCode> precisely
  const scOff = 8;
  const scSize = manBuf.readUInt32LE(scOff + 4);
  const strCount = manBuf.readUInt32LE(scOff + 8);
  const strDataStart = scOff + manBuf.readUInt32LE(scOff + 20);
  const poolStrings: string[] = [];
  for (let i = 0; i < strCount; i++) {
    const rel = manBuf.readUInt32LE(scOff + 28 + i * 4);
    const abs = strDataStart + rel;
    const cl = manBuf.readUInt16LE(abs);
    poolStrings.push(manBuf.subarray(abs + 2, abs + 2 + cl * 2).toString('utf16le'));
  }
  let walk = scOff + scSize;
  let foundVersionCode = -1;
  while (walk + 8 <= manBuf.length) {
    const ct = manBuf.readUInt16LE(walk);
    const cs = manBuf.readUInt32LE(walk + 4);
    if (ct === 0x0102 && poolStrings[manBuf.readUInt32LE(walk + 20)] === 'manifest') {
      const ac = manBuf.readUInt16LE(walk + 28);
      for (let a = 0; a < ac; a++) {
        const ao = walk + 36 + a * 20;
        if (poolStrings[manBuf.readUInt32LE(ao + 4)] === 'versionCode' && manBuf[ao + 15] === 0x10) {
          foundVersionCode = manBuf.readUInt32LE(ao + 16);
        }
      }
      break;
    }
    walk += cs;
  }
  assert.equal(foundVersionCode, MOBILE_APK_VERSION_CODE, `Mobile APK versionCode must be ${MOBILE_APK_VERSION_CODE}`);
});

test('FCM HTTP v1 payload config, token refresh lifecycle, Service Worker hygiene, and zero mobile wake locks', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const {
    FCM_NOTIFICATION_CHANNEL_ID,
    isValidFcmToken,
    sanitizeFcmPlatform,
    sanitizeDeviceBrand,
    buildFcmV1MessagePayload,
    shouldRefreshFcmToken,
    isPermanentFcmError,
  } = await import('./fcmPushHelper');

  // 1. Token validation
  const validToken = 'fcm_DeviceToken_1234567890:APA91bG-TestTokenValue_ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  assert.equal(isValidFcmToken(validToken), true);
  assert.equal(isValidFcmToken('short'), false);
  assert.equal(isValidFcmToken('bad token with spaces and <script>'), false);

  // 2. Platform & brand sanitization
  assert.equal(sanitizeFcmPlatform('PWA'), 'pwa');
  assert.equal(sanitizeFcmPlatform('android'), 'android');
  assert.equal(sanitizeFcmPlatform('malicious'), 'web');
  assert.equal(sanitizeDeviceBrand('POCO <X6>\nPro'), 'POCO X6 Pro');

  // 3. Canonical FCM HTTP v1 payload verification
  const envelope = buildFcmV1MessagePayload({
    token: validToken,
    alertId: 'notice-eid-2026',
    title: '📢 मस्जिद ऐलान',
    body: 'ईद की नमाज़ सुबह 7:30 बजे अदा की जाएगी।',
    sentAtMs: 1700000000000,
  });
  assert.equal(envelope.message.token, validToken);
  assert.equal(envelope.message.android.priority, 'HIGH');
  assert.equal(envelope.message.android.notification.channel_id, FCM_NOTIFICATION_CHANNEL_ID);
  assert.equal(envelope.message.android.notification.visibility, 'PUBLIC');
  assert.equal(envelope.message.android.notification.notification_priority, 'PRIORITY_MAX');
  assert.equal(envelope.message.webpush.headers.Urgency, 'high');
  assert.equal(envelope.message.notification.title, '📢 मस्जिद ऐलान');
  assert.equal(envelope.message.data.channelId, FCM_NOTIFICATION_CHANNEL_ID);
  assert.equal(envelope.message.data.url, '/?mobile=1');

  // 4. Token refresh policy
  const now = 1_700_000_000_000;
  assert.equal(
    shouldRefreshFcmToken({ currentToken: validToken, lastSyncedToken: null, lastSyncedAtMs: 0, nowMs: now }),
    true
  );
  assert.equal(
    shouldRefreshFcmToken({
      currentToken: validToken,
      lastSyncedToken: validToken,
      lastSyncedAtMs: now - 3600_000,
      nowMs: now,
    }),
    false
  );
  assert.equal(
    shouldRefreshFcmToken({
      currentToken: validToken,
      lastSyncedToken: validToken,
      lastSyncedAtMs: now - 25 * 3600_000,
      nowMs: now,
    }),
    true
  );

  // 5. Permanent FCM token error classification
  assert.equal(isPermanentFcmError(404, '{"error":{"details":[{"errorCode":"UNREGISTERED"}]}}'), true);
  assert.equal(isPermanentFcmError(400, '{"error":{"status":"INVALID_ARGUMENT"}}'), true);
  assert.equal(isPermanentFcmError(503, '{"error":{"status":"UNAVAILABLE"}}'), false);

  // 6. Service Worker & Mobile WebView battery hygiene checks
  const swSource = fs.readFileSync(path.resolve(process.cwd(), 'public/sw.js'), 'utf8');
  assert.equal(swSource.includes('fetchedFirestoreOk'), false, 'public/sw.js must not reference undefined fetchedFirestoreOk');
  assert.equal(swSource.includes('setInterval('), false, 'public/sw.js must not run a persistent setInterval polling loop');

  const fcmSwSource = fs.readFileSync(path.resolve(process.cwd(), 'public/firebase-messaging-sw.js'), 'utf8');
  assert.equal(fcmSwSource.includes("addEventListener('push'"), true);
  assert.equal(fcmSwSource.includes("addEventListener('notificationclick'"), true);
  assert.equal(fcmSwSource.includes('setInterval('), false);

  const mobileSource = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  assert.equal(
    mobileSource.includes('__masjidApkKeepAliveCtx'),
    false,
    'MobileSettingsWeb.tsx must not run silent AudioContext keep-alive on mobile phones'
  );
  assert.equal(
    mobileSource.includes("wakeLock.request('screen')"),
    false,
    'MobileSettingsWeb.tsx must not hold a screen wakeLock on mobile phones'
  );

  // 7. Isolation guard: Masjid TV & Firestore remain untouched on static-phosphene-3wpgt,
  // while Mobile FCM uses the dedicated secondary 'masjid-mobile-fcm' app on masjidtvclock.
  const tvFirebaseCfg = JSON.parse(
    fs.readFileSync(path.resolve(process.cwd(), 'firebase-applet-config.json'), 'utf8')
  );
  assert.equal(
    tvFirebaseCfg.projectId,
    'static-phosphene-3wpgt',
    'Masjid TV firebase-applet-config.json must remain untouched on static-phosphene-3wpgt'
  );

  const firebaseTs = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  assert.equal(firebaseTs.includes('const app = initializeApp(firebaseConfig);'), true);
  assert.equal(firebaseTs.includes("MOBILE_FCM_APP_NAME = 'masjid-mobile-fcm'"), true);
  assert.equal(firebaseTs.includes("projectId: 'masjidtvclock'"), true);
  assert.equal(firebaseTs.includes("messagingSenderId: '973723039688'"), true);
  assert.equal(
    firebaseTs.includes('getMessaging(app)'),
    false,
    'Mobile FCM must use the dedicated secondary masjid-mobile-fcm app, never the primary TV app'
  );
  assert.equal(firebaseTs.includes('getMessaging(getMobileFcmApp())'), true);
  assert.equal(firebaseTs.includes("import('firebase/messaging')"), false, 'firebase.ts must not use dynamic import() which splits chunks and breaks classic <script defer> APK WebView');
  assert.equal(firebaseTs.includes('import.meta'), false, 'firebase.ts must not use import.meta which fails classic <script defer> parsing in Android APK WebView');

  // 8. Server-side TV->Mobile notification reliability improvements (Firestore watcher + 20-min /api/native-alert window)
  const serverTs = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  assert.equal(serverTs.includes('const NATIVE_ALERT_CHANGE_WINDOW_MS = 20 * 60 * 1000;'), true);
  assert.equal(serverTs.includes('const firestoreWatcherTimer = setInterval('), true);
  assert.equal(serverTs.includes('firestoreWatcherTimer.unref?.();'), true);
  assert.equal(serverTs.includes('activeChangeAlerts'), true);
  assert.equal(/from\s+['"]\.\.?\//.test(serverTs), false, 'server.ts must remain 100% self-contained with zero relative imports');
});

test('Permanent Right-Side Sehri & Iftar Card and Relocated Left-Side Prayer Start/End Card handle Automatic Mode, Ramadan Manual Mode, and constant Jumuah cleanly', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const {
    resolveDailySehriIftar,
    buildLeftCardSlides,
    buildLeftBottomSlides,
    computeHijriAndRamadan,
    fmt12,
  } = await import('./prayerLogic');

  const cfg = clone(defaultConfig);
  const nonRamadanHijri = computeHijriAndRamadan(new Date('2026-11-22T06:00:00Z'), 0);
  assert.equal(nonRamadanHijri.isRamadan, false);

  // 1. Non-Ramadan Automatic Mode: Sehri = Fajr Adhan - 3m, Iftar = Maghrib Adhan (never Jamaat)
  cfg.prayers[0].adhan = '04:50';
  cfg.prayers[0].jamaat = '05:20';
  cfg.prayers[3].adhan = '17:03';
  cfg.prayers[3].jamaat = '17:05';
  cfg.ram.sehriAdjustmentMin = 0;
  cfg.ram.iftarAdjustmentMin = 0;
  const dailyRes = resolveDailySehriIftar(cfg, nonRamadanHijri, '2026-11-22');
  assert.equal(dailyRes.sehriEnd, '04:47');
  assert.equal(dailyRes.iftar, '17:03');
  assert.equal(dailyRes.mode, 'automatic');
  assert.equal(dailyRes.isRamadan, false);
  assert.equal(dailyRes.rozaDay, null);
  assert.equal(dailyRes.missingManualEntry, false);
  assert.deepEqual(fmt12(dailyRes.sehriEnd), { time: '04:47', period: 'AM' });
  assert.deepEqual(fmt12(dailyRes.iftar), { time: '05:03', period: 'PM' });

  // 2. Natural Hijri Ramadan date in Automatic Mode exposes rozaDay while still calculating Fajr-3m / Maghrib
  const ramadanHijri = {
    ...nonRamadanHijri,
    month: 9,
    monthName: 'Ramadan',
    day: 12,
    isRamadan: true,
    autoRozaDay: 12,
    autoRemainingDays: 18,
  };
  const ramAutoRes = resolveDailySehriIftar(cfg, ramadanHijri, '2027-02-19');
  assert.equal(ramAutoRes.isRamadan, true);
  assert.equal(ramAutoRes.rozaDay, 12);
  assert.equal(ramAutoRes.mode, 'automatic');
  assert.equal(ramAutoRes.sehriEnd, '04:47');
  assert.equal(ramAutoRes.iftar, '17:03');

  // 3. Ramadan Manual Mode overrides Automatic Mode as final values without applying adjustments
  const manualRamCfg = clone(cfg);
  manualRamCfg.ram.on = true;
  manualRamCfg.ram.rozaDayOn = true;
  manualRamCfg.ram.sehriAdjustmentMin = 5;
  manualRamCfg.ram.iftarAdjustmentMin = -4;
  manualRamCfg.ram.manualTimetable = {
    enabled: true,
    hijriYear: 1448,
    startDate: '2027-02-08',
    totalDays: 30,
    entries: {
      '2027-02-19': { sehriEnd: '04:28', iftar: '18:06' },
    },
    updatedAt: 1700000000000,
  };
  const ramManualRes = resolveDailySehriIftar(manualRamCfg, ramadanHijri, '2027-02-19');
  assert.equal(ramManualRes.isRamadan, true);
  assert.equal(ramManualRes.mode, 'ramadan_manual');
  assert.equal(ramManualRes.rozaDay, 12);
  assert.equal(ramManualRes.sehriEnd, '04:28');
  assert.equal(ramManualRes.iftar, '18:06');
  assert.equal(ramManualRes.source, 'ramadan_manual');

  // 4. Left card slides omit duplicate 'ramadan' Sehri/Iftar slide when includeRamadanScheduleSlide: false
  const noDupSlides = buildLeftCardSlides(manualRamCfg, ramadanHijri, 'en', {
    includeRamadanScheduleSlide: false,
  });
  assert.equal(noDupSlides.some((s) => s.type === 'jumah'), true);
  assert.equal(noDupSlides.some((s) => s.type === 'ramadan'), false);
  assert.equal(noDupSlides.some((s) => s.type === 'ram_count'), true);

  // 5. buildLeftBottomSlides keeps Jumu'ah strictly out of transitions and cycles only Prayer Start/End + active special slides
  const sampleWindow = {
    name: 'अस्र',
    en: 'ASR',
    start: '15:24',
    end: '17:00',
    isUpcoming: false,
    currentIndex: 2,
    nextIndex: 3,
  };
  manualRamCfg.sp.tar.on = true;
  manualRamCfg.sp.tar.time = '20:30';
  const bottomSlides = buildLeftBottomSlides(manualRamCfg, ramadanHijri, sampleWindow, 'en');
  assert.equal(bottomSlides[0].type, 'prayer_window');
  assert.equal(bottomSlides[0].title, 'ASR');
  assert.equal(bottomSlides[0].badge, 'CURRENT');
  assert.equal(bottomSlides[0].rows[0].val, '03:24');
  assert.equal(bottomSlides[0].rows[1].val, '05:00');
  assert.equal(bottomSlides.some((s) => (s as any).type === 'jumah'), false, 'Jumuah must stay constant on top and never appear in bottom transitions');
  assert.equal(bottomSlides.some((s) => (s as any).type === 'ramadan'), false, 'Duplicate Sehri/Iftar slide must not appear in bottom transitions');
  assert.equal(bottomSlides.some((s) => s.type === 'ram_count'), true);
  assert.equal(bottomSlides.some((s) => s.type === 'tar'), true);

  // 6. Structural verification of TvSimulator.tsx
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const leftCardIdx = tvSrc.indexOf('data-testid="tv-left-jumuah-card"');
  const leftJumuahConstIdx = tvSrc.indexOf('data-testid="tv-left-jumuah-constant"');
  const leftPrayerIdx = tvSrc.indexOf('data-testid="tv-left-prayer-window"');
  const rightCardIdx = tvSrc.indexOf('data-testid="tv-sehri-iftar-card"');
  assert.ok(leftCardIdx > 0 && leftJumuahConstIdx > leftCardIdx && leftPrayerIdx > leftJumuahConstIdx && rightCardIdx > leftPrayerIdx);

  const jumuahTopSlice = tvSrc.slice(leftJumuahConstIdx, leftPrayerIdx);
  assert.equal(jumuahTopSlice.includes('tv-jumuah-slide'), false, 'Constant Jumuah top section must NOT have slide transitions');

  const bottomAreaSlice = tvSrc.slice(leftPrayerIdx, rightCardIdx);
  assert.equal(bottomAreaSlice.includes('tv-jumuah-slide'), true, 'Bottom prayer start/end area MUST host the slide transitions exclusively');

  const rightCardSlice = tvSrc.slice(rightCardIdx, tvSrc.indexOf('{sharedAmbientOverlayNode}', rightCardIdx));
  assert.equal(rightCardSlice.includes('SEHRI & IFTAR'), true);
  assert.equal(rightCardSlice.includes('SEHRI END'), true);
  assert.equal(rightCardSlice.includes('IFTAR'), true);
  assert.equal(rightCardSlice.includes('apiPrayerWindow'), false, 'Right-side Sehri & Iftar card must NOT depend on active prayer start/end info');
});

test('Complete Sehri & Iftar Automatic Calculation, Independent Adjustments, 29/30-Day Ramadan Manual Timetable, Priority, Persistence, Offline Sync & Midnight Rollover', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const {
    calculateAutoSehriEnd,
    calculateAutoIftar,
    generateRamadanScheduleRows,
    validateRamadanTimetable,
    updateSingleRamadanDayEntry,
    copyPreviousRamadanDayEntry,
    resolveDailySehriIftar,
    serializeConfigToRawSchema,
    parseRawSchemaToConfig,
    computeConfigContentSignature,
    computeHijriAndRamadan,
    queuePendingOfflineConfigSync,
    getPendingOfflineConfigSync,
    clearPendingOfflineConfigSync,
    addDaysToIsoDate,
  } = await import('./prayerLogic');

  // 1 & 3. Automatic Sehri End (-3m default) + independent positive/negative adjustments + hour & midnight transitions
  assert.equal(calculateAutoSehriEnd('04:45', 0), '04:42');
  assert.equal(calculateAutoSehriEnd('04:45', 2), '04:44');
  assert.equal(calculateAutoSehriEnd('04:45', -2), '04:40');
  assert.equal(calculateAutoSehriEnd('05:00', 0), '04:57', 'Hour boundary deduction must roll back cleanly');
  assert.equal(calculateAutoSehriEnd('00:02', 0), '23:59', 'Midnight boundary deduction must wrap to previous day');
  assert.equal(calculateAutoSehriEnd('00:01', -5), '23:53', 'Midnight + negative adjustment wraparound');

  // 2 & 3. Automatic Iftar (= Maghrib Adhan, never Jamaat) + independent positive/negative adjustments
  assert.equal(calculateAutoIftar('17:09', 0), '17:09');
  assert.equal(calculateAutoIftar('17:09', 3), '17:12');
  assert.equal(calculateAutoIftar('17:09', -2), '17:07');
  assert.equal(calculateAutoIftar('23:58', 5), '00:03', 'Iftar midnight rollover must wrap cleanly');

  // Verify Iftar strictly tracks Maghrib Adhan and ignores Maghrib Jamaat changes
  const cfg = clone(defaultConfig);
  cfg.prayers[3].auto = false;
  cfg.prayers[0].adhan = '04:45';
  cfg.prayers[0].jamaat = '05:15';
  cfg.prayers[3].adhan = '17:09';
  cfg.prayers[3].jamaat = '17:20';
  const nonRamHijri = computeHijriAndRamadan(new Date('2026-11-22T06:00:00Z'), 0);
  const autoRes1 = resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22');
  assert.equal(autoRes1.sehriEnd, '04:42');
  assert.equal(autoRes1.iftar, '17:09');
  assert.equal(cfg.prayers[0].adhan, '04:45', 'Fajr Adhan must never be mutated');
  assert.equal(cfg.prayers[3].adhan, '17:09', 'Maghrib Adhan must never be mutated');

  // Updating Maghrib Adhan updates Iftar automatically; updating Maghrib Jamaat does NOT
  cfg.prayers[3].jamaat = '17:25';
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').iftar, '17:09');
  cfg.prayers[3].adhan = '17:14';
  cfg.prayers[3].jo = 11;
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').iftar, '17:14');

  // 4. Independent Reset check: resetting Sehri adjustment leaves Iftar adjustment intact
  cfg.ram.sehriAdjustmentMin = 2;
  cfg.ram.iftarAdjustmentMin = 3;
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').sehriEnd, '04:44');
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').iftar, '17:17');
  cfg.ram.sehriAdjustmentMin = 0; // Independent Sehri reset
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').sehriEnd, '04:42');
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').iftar, '17:17');
  cfg.ram.iftarAdjustmentMin = 0; // Independent Iftar reset
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2026-11-22').iftar, '17:14');

  // 5. Full 29-day Ramadan timetable generation & validation
  const start29 = '2027-02-08';
  const entries29: Record<string, { sehriEnd: string; iftar: string }> = {};
  for (let i = 0; i < 29; i++) {
    const dk = addDaysToIsoDate(start29, i);
    entries29[dk] = {
      sehriEnd: `04:${String(59 - i).padStart(2, '0')}`,
      iftar: `17:${String(30 + i).padStart(2, '0')}`,
    };
  }
  const table29 = {
    enabled: true,
    hijriYear: 1448,
    startDate: start29,
    totalDays: 29 as const,
    entries: entries29,
    updatedAt: 1700000001000,
  };
  const rows29 = generateRamadanScheduleRows(table29);
  assert.equal(rows29.length, 29);
  assert.equal(rows29[0].date, '2027-02-08');
  assert.equal(rows29[28].date, '2027-03-08');
  assert.equal(rows29[28].isLastDay, true);
  assert.equal(validateRamadanTimetable(table29).valid, true);
  assert.equal(validateRamadanTimetable(table29).completedDays, 29);

  // 6. Full 30-day Ramadan timetable generation & validation
  const entries30 = { ...entries29, '2027-03-09': { sehriEnd: '04:29', iftar: '17:59' } };
  const table30 = {
    enabled: true,
    hijriYear: 1448,
    startDate: start29,
    totalDays: 30 as const,
    entries: entries30,
    updatedAt: 1700000002000,
  };
  const rows30 = generateRamadanScheduleRows(table30);
  assert.equal(rows30.length, 30);
  assert.equal(rows30[29].date, '2027-03-09');
  assert.equal(rows30[29].isLastDay, true);
  assert.equal(validateRamadanTimetable(table30).valid, true);

  // 7. Individual date editing does NOT overwrite unrelated dates + Copy Previous Day works
  const singleEdit = updateSingleRamadanDayEntry(table30, '2027-02-22', {
    sehriEnd: '04:41',
    iftar: '17:48',
  });
  assert.equal(singleEdit.ok, true);
  assert.equal(singleEdit.timetable?.entries['2027-02-22'].sehriEnd, '04:41');
  assert.equal(singleEdit.timetable?.entries['2027-02-22'].iftar, '17:48');
  assert.equal(singleEdit.timetable?.entries['2027-02-08'].sehriEnd, '04:59', 'Day 1 must remain untouched');
  assert.equal(singleEdit.timetable?.entries['2027-03-09'].iftar, '17:59', 'Day 30 must remain untouched');

  const copiedPrev = copyPreviousRamadanDayEntry(singleEdit.timetable!, '2027-02-23');
  assert.deepEqual(copiedPrev, { sehriEnd: '04:41', iftar: '17:48' });

  // 8 & 9. Automatic day selection (Day 1, Day 2, Day 15, Last Day) & Manual Mode priority (no auto adjustments applied!)
  cfg.ram.sehriAdjustmentMin = 10;
  cfg.ram.iftarAdjustmentMin = -10;
  cfg.ram.manualTimetable = singleEdit.timetable!;

  const day1 = resolveDailySehriIftar(cfg, nonRamHijri, '2027-02-08');
  assert.equal(day1.mode, 'ramadan_manual');
  assert.equal(day1.rozaDay, 1);
  assert.equal(day1.sehriEnd, '04:59', 'Day 1 manual timing must NOT have +10m auto adjustment applied');
  assert.equal(day1.iftar, '17:30', 'Day 1 manual timing must NOT have -10m auto adjustment applied');

  const day2 = resolveDailySehriIftar(cfg, nonRamHijri, '2027-02-09');
  assert.equal(day2.rozaDay, 2);
  assert.equal(day2.sehriEnd, '04:58');
  assert.equal(day2.iftar, '17:31');

  const day15 = resolveDailySehriIftar(cfg, nonRamHijri, '2027-02-22');
  assert.equal(day15.rozaDay, 15);
  assert.equal(day15.sehriEnd, '04:41');
  assert.equal(day15.iftar, '17:48');

  const lastDay30 = resolveDailySehriIftar(cfg, nonRamHijri, '2027-03-09');
  assert.equal(lastDay30.rozaDay, 30);
  assert.equal(lastDay30.sehriEnd, '04:29');
  assert.equal(lastDay30.iftar, '17:59');

  // 10. Automatic switch back to Automatic Mode after Ramadan ends OR when disabled, preserving saved entries
  const afterRamadan = resolveDailySehriIftar(cfg, nonRamHijri, '2027-03-10');
  assert.equal(afterRamadan.mode, 'automatic');
  assert.equal(afterRamadan.sehriEnd, '04:52'); // 04:45 - 3 + 10
  assert.equal(afterRamadan.iftar, '17:04');    // 17:14 - 10
  assert.equal(Object.keys(cfg.ram.manualTimetable.entries).length, 30, 'Saved Ramadan entries must remain preserved after Ramadan ends');

  // When 29-day Ramadan is selected, Day 30 date (2027-03-09) automatically returns to Automatic Mode
  cfg.ram.manualTimetable.totalDays = 29;
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2027-03-08').mode, 'ramadan_manual');
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2027-03-09').mode, 'automatic');
  cfg.ram.manualTimetable.totalDays = 30;

  // Disabling Manual Mode returns to Automatic Mode while preserving entries
  cfg.ram.manualTimetable.enabled = false;
  assert.equal(resolveDailySehriIftar(cfg, nonRamHijri, '2027-02-08').mode, 'automatic');
  assert.equal(cfg.ram.manualTimetable.entries['2027-02-08'].sehriEnd, '04:59');
  cfg.ram.manualTimetable.enabled = true;

  // 13. Missing-entry & invalid-format validation (never silently substitutes incorrect time!)
  const badEdit = updateSingleRamadanDayEntry(cfg.ram.manualTimetable, '2027-02-10', {
    sehriEnd: '25:99',
    iftar: '',
  });
  assert.equal(badEdit.ok, false);
  assert.ok(badEdit.errors.length >= 2);

  const missingCfg = clone(cfg);
  delete missingCfg.ram.manualTimetable!.entries['2027-02-12'];
  const missingValidation = validateRamadanTimetable(missingCfg.ram.manualTimetable!);
  assert.equal(missingValidation.valid, false);
  assert.equal(missingValidation.missingDates.length, 1);
  assert.equal(missingValidation.missingDates[0].date, '2027-02-12');

  const missingDayResolution = resolveDailySehriIftar(missingCfg, nonRamHijri, '2027-02-12');
  assert.equal(missingDayResolution.mode, 'ramadan_manual');
  assert.equal(missingDayResolution.missingManualEntry, true);
  assert.equal(missingDayResolution.source, 'ramadan_manual_missing');
  assert.equal(missingDayResolution.sehriEnd, '', 'Must NOT silently substitute automatic time for missing manual Sehri');
  assert.equal(missingDayResolution.iftar, '', 'Must NOT silently substitute automatic time for missing manual Iftar');
  assert.deepEqual(missingDayResolution.missingFields, ['sehriEnd', 'iftar']);

  // 14. Exact IST midnight transition: 2027-02-08 23:59:59 IST -> 2027-02-09 00:00:01 IST
  const beforeMidnightIst = new Date('2027-02-08T18:29:59.000Z'); // 23:59:59 IST on 2027-02-08
  const afterMidnightIst = new Date('2027-02-08T18:30:01.000Z');  // 00:00:01 IST on 2027-02-09
  const resBeforeMid = resolveDailySehriIftar(cfg, nonRamHijri, beforeMidnightIst);
  const resAfterMid = resolveDailySehriIftar(cfg, nonRamHijri, afterMidnightIst);
  assert.equal(resBeforeMid.rozaDay, 1);
  assert.equal(resBeforeMid.sehriEnd, '04:59');
  assert.equal(resAfterMid.rozaDay, 2);
  assert.equal(resAfterMid.sehriEnd, '04:58');

  // 11. Firebase raw schema & content signature persistence round-trip
  const sigBefore = computeConfigContentSignature(cfg);
  const raw = serializeConfigToRawSchema(cfg);
  assert.equal(raw.ram.sehriAdj, 10);
  assert.equal(raw.ram.iftarAdj, -10);
  assert.equal(raw.ram.manualTimetable.enabled, true);
  assert.equal(raw.ram.manualTimetable.hijriYear, 1448);
  assert.equal(raw.ram.manualTimetable.startDate, '2027-02-08');
  assert.equal(raw.ram.manualTimetable.totalDays, 30);
  assert.equal(Object.keys(raw.ram.manualTimetable.entries).length, 30);

  const restored = parseRawSchemaToConfig(raw);
  assert.equal(restored.ram.sehriAdjustmentMin, 10);
  assert.equal(restored.ram.iftarAdjustmentMin, -10);
  assert.equal(restored.ram.manualTimetable?.enabled, true);
  assert.equal(restored.ram.manualTimetable?.entries['2027-02-22'].sehriEnd, '04:41');
  assert.equal(computeConfigContentSignature(restored), sigBefore);

  // Modifying one adjustment changes content signature cleanly
  const mutated = clone(restored);
  mutated.ram.sehriAdjustmentMin = 11;
  assert.notEqual(computeConfigContentSignature(mutated), sigBefore);

  // 12. Offline queue & reconnection sync wiring check
  const store = new Map<string, string>();
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
  };
  g.window = { localStorage: g.localStorage };
  try {
    queuePendingOfflineConfigSync(cfg);
    const queued = getPendingOfflineConfigSync();
    assert.ok(queued, 'Offline save must queue pending sync record');
    assert.equal(queued?.rawSchema.ram.manualTimetable.totalDays, 30);
    clearPendingOfflineConfigSync();
    assert.equal(getPendingOfflineConfigSync(), null);
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }

  // Structural check: firebase.ts flushes offline queue on online recovery, and SettingsPage + MobileSettingsWeb include SehriIftarSettingsPanel
  const fbSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/firebase.ts'), 'utf8');
  assert.equal(fbSrc.includes('flushPendingOfflineConfigSync()'), true);
  const settingsSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'), 'utf8');
  assert.equal(settingsSrc.includes("id: 'sehri'"), true);
  assert.equal(settingsSrc.includes('<SehriIftarSettingsPanel'), true);
  assert.equal(settingsSrc.includes("tvId: 'ram-sehri'"), false, 'Other Prayers must not include redundant Sehri ends stepper');
  assert.equal(settingsSrc.includes("tvId: 'ram-iftar'"), false, 'Other Prayers must not include redundant Iftar time stepper');
  assert.equal(settingsSrc.includes("'ram-auto-toggle'"), true, 'Other Prayers must preserve Auto Hijri counter');
  assert.equal(settingsSrc.includes("tvId: 'ram-rozaDay'"), true, 'Other Prayers must preserve Today\'s Fast');
  assert.equal(settingsSrc.includes("tvId: 'ram-remDays'"), true, 'Other Prayers must preserve Days Remaining');
  const mobileSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  assert.equal(mobileSrc.includes('<SehriIftarSettingsPanel'), true);
  assert.equal(mobileSrc.includes("'Sehri Ends (सेहरी आख़िरी)'"), false, 'Mobile Ramadan card must not duplicate legacy Sehri stepper');
  assert.equal(mobileSrc.includes("'Iftar Time (इफ़्तार वक़्त)'"), false, 'Mobile Ramadan card must not duplicate legacy Iftar stepper');
  assert.equal(mobileSrc.includes("'ram.rozaDay'"), true, 'Mobile Ramadan card must preserve Today\'s Fast');
  assert.equal(mobileSrc.includes("'ram.remDays'"), true, 'Mobile Ramadan card must preserve Days Remaining');
});

test('24/7 Screen-Awake Full-Stack Audit: Native TV APKs (public & dist), 5s WebView Watchdog, WakeLock Timeout/Recovery, Auto-Resume Keep-Alive Video, Browser MediaSession & Mobile Isolation', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const zlib = await import('zlib');
  const { verifyPatchedTvDexKeepAwake } = await import('./apkDexPatcher');

  // 1. Verify Web/TV WebView keep-awake watchdog, WakeLock timeout protection, and full event recovery in TvSimulator.tsx
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.equal(tvSrc.includes('wakeWatchdogTimer = setInterval'), true, 'TvSimulator must run a dedicated 5s wake watchdog timer');
  assert.equal(tvSrc.includes('}, 5_000);'), true, 'Wake watchdog interval must be 5 seconds');
  assert.equal(tvSrc.includes("Promise.race([\n          reqPromise,"), true, 'navigator.wakeLock.request must be timeout-guarded so it never stalls');
  assert.equal(tvSrc.includes("AndroidStorage?.keepScreenAwake?.()"), true, 'TvSimulator must call native AndroidStorage.keepScreenAwake()');
  assert.equal(tvSrc.includes("tvAudio.keepAliveScreenAndAudio()"), true, 'TvSimulator must call tvAudio.keepAliveScreenAndAudio()');
  for (const evt of ["'focus'", "'blur'", "'pageshow'", "'online'", "'offline'", "'visibilitychange'", "'fullscreenchange'", "'resume'", "'release'"]) {
    assert.equal(tvSrc.includes(evt), true, `TvSimulator keep-awake must recover on ${evt}`);
  }

  // 2. Verify audioEngine.ts video auto-resume, reconnect, unmute on unlock, 1 Hz oscillator, and browser MediaSession
  const audioSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/audioEngine.ts'), 'utf8');
  assert.equal(audioSrc.includes("data-masjid-keep-awake-video"), true);
  assert.equal(audioSrc.includes("video.addEventListener('pause', autoResumeVideo)"), true);
  assert.equal(audioSrc.includes("video.addEventListener('ended', autoResumeVideo)"), true);
  assert.equal(audioSrc.includes("video.addEventListener('stalled', autoResumeVideo)"), true);
  assert.equal(audioSrc.includes('this.keepAliveVideo.isConnected === false'), true);
  assert.equal(audioSrc.includes("ms.playbackState = 'playing'"), true);
  assert.equal(audioSrc.includes('public getKeepAliveStatus()'), true);

  // 3. Verify all 3 TV APKs in BOTH public/ and dist/ carry valid patched DEX + WAKE_LOCK + BOOT permissions
  const extractEntry = (apkBuf: Buffer, targetName: string): Buffer | null => {
    const eocd = apkBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const total = apkBuf.readUInt16LE(eocd + 10);
    let pos = apkBuf.readUInt32LE(eocd + 16);
    for (let i = 0; i < total; i++) {
      const m = apkBuf.readUInt16LE(pos + 10);
      const cs = apkBuf.readUInt32LE(pos + 20);
      const nl = apkBuf.readUInt16LE(pos + 28);
      const el = apkBuf.readUInt16LE(pos + 30);
      const cl = apkBuf.readUInt16LE(pos + 32);
      const lfh = apkBuf.readUInt32LE(pos + 42);
      const nm = apkBuf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
      pos += 46 + nl + el + cl;
      if (nm === targetName) {
        const ln = apkBuf.readUInt16LE(lfh + 26);
        const le = apkBuf.readUInt16LE(lfh + 28);
        const raw = apkBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
        return m === 8 ? zlib.inflateRawSync(raw) : raw;
      }
    }
    return null;
  };

  const tvApkPaths = [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
    'dist/MasjidTV-AndroidTV.apk',
    'dist/MasjidDisplay.apk',
    'dist/MasjidTV-Update-com.masjid.tv.apk',
  ];
  for (const relPath of tvApkPaths) {
    const absPath = path.resolve(process.cwd(), relPath);
    assert.equal(fs.existsSync(absPath), true, `${relPath} must exist`);
    const buf = fs.readFileSync(absPath);
    const dex = extractEntry(buf, 'classes.dex');
    const man = extractEntry(buf, 'AndroidManifest.xml');
    assert.ok(dex, `${relPath} must contain classes.dex`);
    assert.ok(man, `${relPath} must contain AndroidManifest.xml`);
    verifyPatchedTvDexKeepAwake(dex!);
    const manText = man!.toString('utf16le') + man!.toString('utf8');
    assert.equal(manText.includes('android.permission.WAKE_LOCK'), true, `${relPath} must declare WAKE_LOCK permission`);
    assert.equal(manText.includes('android.permission.RECEIVE_BOOT_COMPLETED'), true, `${relPath} must declare RECEIVE_BOOT_COMPLETED`);
  }

  // 4. Confirm MobileSettingsWeb never holds a screen WakeLock (protects phone battery)
  const mobileSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  assert.equal(mobileSrc.includes("wakeLock.request('screen')"), false);
});

test('Ramadan Sehri/Iftar Countdowns, Unified Iftar & Maghrib Adhan Overlap Logic, and Dedicated Sehri/Iftar Pages', async () => {
  const {
    isIftarSameAsMaghribAdhan,
    resolveRamadanSpecialScreen,
  } = await import('./prayerLogic');

  // 1. Overlap detector (exact match, <=60s tolerance, and >60s separation)
  assert.equal(isIftarSameAsMaghribAdhan('18:10', '18:10'), true);
  assert.equal(isIftarSameAsMaghribAdhan('18:11', '18:10'), true);
  assert.equal(isIftarSameAsMaghribAdhan('18:12', '18:10'), false);
  assert.equal(isIftarSameAsMaghribAdhan('', '18:10'), false);

  // 2. Non-Ramadan day must completely bypass Ramadan special screens (100% untouched normal behavior)
  const nonRam = resolveRamadanSpecialScreen({
    isRamadanActive: false,
    sehriEndHHMM: '04:42',
    iftarHHMM: '18:10',
    fajrAdhanHHMM: '04:45',
    maghribAdhanHHMM: '18:10',
    maghribJamaatHHMM: '18:12',
    nowSec: toMin('18:09') * 60,
    athanCountdownMin: 3,
    jamaatCountdownMin: 3,
  });
  assert.equal(nonRam.countdown, null);
  assert.equal(nonRam.activePage, null);
  assert.equal(nonRam.suppressPrayerAthanCountdown, false);
  assert.equal(nonRam.suppressPrayerJamaatCountdown, false);

  // 3. Same-time Iftar === Maghrib Adhan (17:03) with SHORT 2m Maghrib Jamaat offset (17:05)
  const baseShortEvening = {
    isRamadanActive: true,
    sehriEndHHMM: '04:42',
    iftarHHMM: '17:03',
    fajrAdhanHHMM: '04:45',
    maghribAdhanHHMM: '17:03',
    maghribJamaatHHMM: '17:05',
    athanCountdownMin: 3,
    jamaatCountdownMin: 3,
    rozaDay: 14,
  };

  // 3a. 90s before Iftar/Maghrib Adhan -> Unified IFTAR_MAGHRIB countdown (no duplicate Maghrib Adhan timer)
  const evCd = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('17:01') * 60 + 30 });
  assert.equal(evCd.countdown?.kind, 'IFTAR_MAGHRIB');
  assert.equal(evCd.countdown?.remainingSecs, 90);
  assert.equal(evCd.countdown?.overlapsMaghribAdhan, true);
  assert.equal(evCd.countdown?.rozaDay, 14);
  assert.equal(evCd.suppressPrayerAthanCountdown, true);
  assert.equal(evCd.activePage, null);

  // 3b. Exact 17:03:00 and 17:03:01 -> 2-second 00:00 chime hold
  const evZero0 = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('17:03') * 60 });
  const evZero1 = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('17:03') * 60 + 1 });
  assert.equal(evZero0.countdown?.kind, 'IFTAR_MAGHRIB');
  assert.equal(evZero0.countdown?.remainingSecs, 0);
  assert.equal(evZero1.countdown?.remainingSecs, 0);

  // 3c. Immediately at 17:03:02 -> Dedicated Iftar Active Page (58s duration) leaving 60s for Maghrib Jamaat Countdown!
  const evActiveStart = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('17:03') * 60 + 2 });
  assert.equal(evActiveStart.countdown, null);
  assert.equal(evActiveStart.activePage?.kind, 'IFTAR');
  assert.equal(evActiveStart.activePage?.overlapsMaghribAdhan, true);
  assert.equal(evActiveStart.activePage?.durationSec, 58);
  assert.equal(evActiveStart.activePage?.remainingSecs, 58);
  assert.equal(evActiveStart.activePage?.nextEventKind, 'MAGHRIB_JAMAAT');
  assert.equal(evActiveStart.activePage?.nextEventHHMM, '17:05');
  assert.equal(evActiveStart.activePage?.nextEventInSecs, 118);
  assert.equal(evActiveStart.suppressPrayerJamaatCountdown, true);

  // 3d. At 17:04:00 (60s before Maghrib Jamaat) -> Iftar Page hands off cleanly to Maghrib Jamaat Countdown!
  const evHandoff = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('17:04') * 60 });
  assert.equal(evHandoff.countdown, null);
  assert.equal(evHandoff.activePage, null);
  assert.equal(evHandoff.suppressPrayerJamaatCountdown, false);

  // 4. Same-time Iftar === Maghrib Adhan (18:10) with LONG 10m Maghrib Jamaat offset (18:20)
  const baseLongEvening = {
    ...baseShortEvening,
    iftarHHMM: '18:10',
    maghribAdhanHHMM: '18:10',
    maghribJamaatHHMM: '18:20',
  };
  const evLongActive = resolveRamadanSpecialScreen({ ...baseLongEvening, nowSec: toMin('18:10') * 60 + 2 });
  assert.equal(evLongActive.activePage?.kind, 'IFTAR');
  assert.equal(evLongActive.activePage?.durationSec, 180, 'Long 10m offset gives full 3m Iftar Active Page');
  assert.equal(evLongActive.activePage?.nextEventInSecs, 598);
  // After 3 minutes (18:13:02), returns cleanly to dashboard before 18:17 Maghrib Jamaat countdown
  const evLongDone = resolveRamadanSpecialScreen({ ...baseLongEvening, nowSec: toMin('18:13') * 60 + 2 });
  assert.equal(evLongDone.activePage, null);
  assert.equal(evLongDone.countdown, null);

  // 5. Different-time Iftar (18:14) vs Maghrib Adhan (18:10) -> standalone IFTAR kind (not unified)
  const evDiff = resolveRamadanSpecialScreen({
    ...baseLongEvening,
    iftarHHMM: '18:14',
    maghribAdhanHHMM: '18:10',
    maghribJamaatHHMM: '18:25',
    nowSec: toMin('18:12') * 60,
  });
  assert.equal(evDiff.iftarOverlapsMaghribAdhan, false);
  assert.equal(evDiff.countdown?.kind, 'IFTAR');
  assert.equal(evDiff.countdown?.overlapsMaghribAdhan, false);

  // 6. Morning Timeline: Sehri End (04:42) -> Dedicated Sehri Ended Page (60s) -> Fajr Adhan Countdown (04:45)
  const sehriCd = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('04:40') * 60 });
  assert.equal(sehriCd.countdown?.kind, 'SEHRI');
  assert.equal(sehriCd.countdown?.remainingSecs, 120);
  assert.equal(sehriCd.countdown?.secondaryKind, 'FAJR_ADHAN');
  assert.equal(sehriCd.countdown?.secondaryTimeHHMM, '04:45');
  assert.equal(sehriCd.suppressPrayerAthanCountdown, true);

  const sehriZero = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('04:42') * 60 });
  assert.equal(sehriZero.countdown?.kind, 'SEHRI');
  assert.equal(sehriZero.countdown?.remainingSecs, 0);

  const sehriActive = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('04:42') * 60 + 2 });
  assert.equal(sehriActive.countdown, null);
  assert.equal(sehriActive.activePage?.kind, 'SEHRI');
  assert.equal(sehriActive.activePage?.durationSec, 60);
  assert.equal(sehriActive.activePage?.nextEventKind, 'FAJR_ADHAN');
  assert.equal(sehriActive.activePage?.nextEventHHMM, '04:45');
  assert.equal(sehriActive.activePage?.nextEventInSecs, 178);
  assert.equal(sehriActive.suppressPrayerAthanCountdown, true);

  // At 04:43:02 (after 60s Sehri Page), hands off cleanly to Fajr Adhan Countdown!
  const sehriHandoff = resolveRamadanSpecialScreen({ ...baseShortEvening, nowSec: toMin('04:43') * 60 + 2 });
  assert.equal(sehriHandoff.activePage, null);
  assert.equal(sehriHandoff.countdown, null);
  assert.equal(sehriHandoff.suppressPrayerAthanCountdown, false);

  // 7. Active Namaz priority: never interrupt an in-progress Jamaat
  const duringNamaz = resolveRamadanSpecialScreen({
    ...baseShortEvening,
    nowSec: toMin('17:03') * 60 + 10,
    isActiveNamaz: true,
  });
  assert.equal(duringNamaz.countdown, null);
  assert.equal(duringNamaz.activePage, null);

  // 8. Midnight wraparound (Sehri at 00:01, now at 23:59:30 -> 90s remaining)
  const midnightSehri = resolveRamadanSpecialScreen({
    ...baseShortEvening,
    sehriEndHHMM: '00:01',
    fajrAdhanHHMM: '00:04',
    nowSec: toMin('23:59') * 60 + 30,
  });
  assert.equal(midnightSehri.countdown?.kind, 'SEHRI');
  assert.equal(midnightSehri.countdown?.remainingSecs, 90);

  // 9. Missing manual Ramadan entry safety (empty sehri/iftar never crashes or fabricates times)
  const missingEntry = resolveRamadanSpecialScreen({
    ...baseShortEvening,
    sehriEndHHMM: '',
    iftarHHMM: '',
    nowSec: toMin('17:02') * 60,
  });
  assert.equal(missingEntry.countdown, null);
  assert.equal(missingEntry.activePage, null);

  // 10. Strict Ramadan-month-only gating: rest of the year stays completely silent even if config.ram.on === true
  const fs = await import('fs');
  const path = await import('path');
  const { isRamadanMonthActive, resolveDailySehriIftar } = await import('./prayerLogic');
  const nonRamCfg = clone(defaultConfig);
  nonRamCfg.ram.on = true;
  const baseHijri = computeHijriAndRamadan(new Date('2026-11-23T12:00:00Z'), 0);
  const nonRamDaily = resolveDailySehriIftar(
    nonRamCfg,
    { ...baseHijri, isRamadan: false, autoRozaDay: 0 },
    '2026-11-23'
  );
  assert.equal(isRamadanMonthActive(nonRamDaily), false, 'Rest of the year must remain silent even if ram.on is true');
  const ramMonthDaily = resolveDailySehriIftar(
    nonRamCfg,
    { ...baseHijri, monthIndex: 8, monthName: 'Ramadan', isRamadan: true, autoRozaDay: 10 },
    '2026-03-01'
  );
  assert.equal(isRamadanMonthActive(ramMonthDaily), true, 'Ramadan month activates Sehri/Iftar countdown & pages');

  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.equal(
    tvSrc.includes('const isRamadanSpecialActive = isRamadanMonthActive(dailySehriIftar);'),
    true,
    'TvSimulator must gate Sehri/Iftar countdown & bells strictly on isRamadanMonthActive(dailySehriIftar)'
  );
  assert.equal(
    tvSrc.includes('dailySehriIftar.isRamadan || config.ram.on'),
    false,
    'TvSimulator must NOT activate Sehri/Iftar countdowns outside Ramadan month via config.ram.on'
  );
});

test('Runtime Screen-Awake Engine (TvAudioPlayer): Keep-Alive Video, Autoplay Muted Fallback, Unlock Unmute, Pause Auto-Resume, Dead Track Recovery, DOM Re-Attach, Interrupted AudioContext & MediaSession', async () => {
  const { TvAudioPlayer } = await import('./audioEngine');

  const g = globalThis as any;
  const prevWin = g.window;
  const prevDoc = g.document;
  const prevNavDesc = Object.getOwnPropertyDescriptor(g, 'navigator');
  const prevAudio = g.Audio;
  const prevMediaStream = g.MediaStream;

  let captureStreamCalls = 0;
  let resumeCalls = 0;
  let oscCreatedCount = 0;
  let rejectUnmutedPlay = true;
  let createdVideo: any = null;
  let createdCanvas: any = null;
  const appendedNodes: any[] = [];
  const actionHandlers: Record<string, Function> = {};

  class MockMediaStream {
    active = true;
    private videoTracks: any[];
    private audioTracks: any[];
    constructor(vTracks: any[] = [{ kind: 'video', readyState: 'live' }], aTracks: any[] = []) {
      this.videoTracks = vTracks;
      this.audioTracks = aTracks;
    }
    getVideoTracks() {
      return this.videoTracks;
    }
    getAudioTracks() {
      return this.audioTracks;
    }
    addTrack(track: any) {
      if (track.kind === 'audio') this.audioTracks.push(track);
      else this.videoTracks.push(track);
    }
  }

  class MockAudioContext {
    state: string = 'suspended';
    currentTime = 0;
    destination = {};
    resume() {
      resumeCalls++;
      this.state = 'running';
      return Promise.resolve();
    }
    createOscillator() {
      oscCreatedCount++;
      const osc: any = {
        type: 'sine',
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
        start() {},
        stop() {},
        onended: null,
      };
      return osc;
    }
    createGain() {
      return {
        gain: { value: 1, setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        connect() {},
      };
    }
    createMediaStreamDestination() {
      return {
        stream: new MockMediaStream([], [{ kind: 'audio', readyState: 'live' }]),
      };
    }
    decodeAudioData() {
      return Promise.resolve({});
    }
  }

  const makeMockVideo = () => {
    const listeners: Record<string, Function[]> = {};
    const attrs: Record<string, string> = {};
    const video: any = {
      muted: false,
      defaultMuted: false,
      volume: 1,
      loop: false,
      playsInline: false,
      paused: true,
      ended: false,
      isConnected: true,
      srcObject: null,
      style: { cssText: '' },
      playCalls: 0,
      setAttribute(k: string, v: string) {
        attrs[k] = v;
      },
      getAttribute(k: string) {
        return attrs[k];
      },
      addEventListener(ev: string, fn: Function) {
        if (!listeners[ev]) listeners[ev] = [];
        listeners[ev].push(fn);
      },
      dispatch(ev: string) {
        for (const fn of listeners[ev] || []) fn();
      },
      play() {
        video.playCalls++;
        if (rejectUnmutedPlay && !video.muted) {
          video.paused = true;
          return Promise.reject(new Error('NotAllowedError'));
        }
        video.paused = false;
        video.ended = false;
        return Promise.resolve();
      },
    };
    return video;
  };

  try {
    g.MediaStream = MockMediaStream;
    g.Audio = class {
      preload = '';
      volume = 1;
      currentTime = 0;
      pause() {}
      play() {
        return Promise.resolve();
      }
    };
    const mockMediaSession: any = {
      metadata: null,
      playbackState: 'none',
      setActionHandler(action: string, fn: Function) {
        actionHandlers[action] = fn;
      },
    };
    Object.defineProperty(g, 'navigator', {
      value: { mediaSession: mockMediaSession },
      configurable: true,
      writable: true,
    });
    g.window = {
      location: { protocol: 'https:' },
      AudioContext: MockAudioContext,
      MediaMetadata: class {
        title: string;
        constructor(init: any) {
          this.title = init.title;
        }
      },
      addEventListener() {},
      removeEventListener() {},
    };
    g.document = {
      body: {
        appendChild(node: any) {
          node.isConnected = true;
          appendedNodes.push(node);
          return node;
        },
      },
      createElement(tag: string) {
        if (tag === 'canvas') {
          createdCanvas = {
            width: 0,
            height: 0,
            getContext() {
              return { fillStyle: '', fillRect() {} };
            },
            captureStream() {
              captureStreamCalls++;
              return new MockMediaStream([{ kind: 'video', readyState: 'live' }], []);
            },
          };
          return createdCanvas;
        }
        if (tag === 'video') {
          createdVideo = makeMockVideo();
          return createdVideo;
        }
        return {};
      },
    };

    const player = new TvAudioPlayer();

    // 1. Initial call with autoplay policy blocking unmuted video -> falls back to muted playing + MediaSession playing
    player.keepAliveScreenAndAudio();
    await new Promise((r) => setTimeout(r, 20));

    assert.ok(createdVideo, 'Must create keep-alive HTMLVideoElement');
    assert.equal(createdVideo.getAttribute('data-masjid-keep-awake-video'), 'true');
    assert.equal(createdVideo.style.cssText.includes('width:320px;height:240px'), true);
    assert.equal(createdVideo.muted, true, 'Must gracefully fall back to muted playback when unmuted autoplay rejects');
    assert.equal(createdVideo.paused, false, 'Keep-alive video must be actively playing after muted fallback');
    assert.equal(captureStreamCalls, 1, 'Must capture initial canvas stream');
    assert.equal(mockMediaSession.playbackState, 'playing', 'Browser MediaSession must report playing');
    assert.ok(mockMediaSession.metadata, 'Browser MediaSession metadata must be populated');
    assert.equal(typeof actionHandlers.play, 'function', 'Browser MediaSession must register play action handler');
    assert.equal(oscCreatedCount >= 1, true, '1 Hz keep-alive oscillator must start after AudioContext resumes');

    const status1 = player.getKeepAliveStatus();
    assert.equal(status1.videoConnected, true);
    assert.equal(status1.videoPlaying, true);
    assert.equal(status1.videoStreamLive, true);
    assert.equal(status1.oscillatorActive, true);
    assert.equal(status1.mediaSessionPlaying, true);

    // 2. Simulate user unlock -> must upgrade video back to unmuted + attach audio track
    rejectUnmutedPlay = false;
    player.unlock();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(createdVideo.muted, false, 'Must upgrade keep-alive video to unmuted after user unlock');
    assert.equal(createdVideo.srcObject.getAudioTracks().length >= 1, true, 'Must attach WebAudio keep-alive audio track');

    // 3. Simulate unexpected OS/browser pause -> autoResumeVideo immediately resumes
    createdVideo.paused = true;
    createdVideo.dispatch('pause');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(createdVideo.paused, false, 'Video pause event must immediately auto-resume');

    // 4. Simulate dead/ended MediaStreamTrack (GPU/WebView pipeline reset) -> must re-capture fresh live stream & resume
    createdVideo.srcObject.active = false;
    createdVideo.srcObject.getVideoTracks()[0].readyState = 'ended';
    createdVideo.ended = true;
    createdVideo.paused = true;
    createdVideo.dispatch('ended');
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(captureStreamCalls, 2, 'Ended MediaStreamTrack must trigger fresh canvas.captureStream(15)');
    assert.equal(createdVideo.paused, false, 'Recovered video stream must resume playing');
    assert.equal(player.getKeepAliveStatus().videoStreamLive, true);

    // 5. Simulate DOM detachment -> next watchdog tick re-attaches video to document.body
    const beforeAttachCount = appendedNodes.length;
    createdVideo.isConnected = false;
    player.keepAliveScreenAndAudio();
    assert.equal(appendedNodes.length, beforeAttachCount + 1, 'Detached keep-alive video must re-attach to document.body');

    // 6. Simulate AudioContext 'interrupted' state -> keepAliveScreenAndAudio resumes AudioContext
    const ctxRef = (player as any).audioCtx;
    const prevResumeCalls = resumeCalls;
    ctxRef.state = 'interrupted';
    player.keepAliveScreenAndAudio();
    await new Promise((r) => setTimeout(r, 10));
    assert.equal(resumeCalls > prevResumeCalls, true, 'Interrupted AudioContext must be resumed');
    assert.equal(ctxRef.state, 'running');

    // Stop internal canvas timer so Node exits cleanly
    const timer = (player as any).keepAliveCanvasTimer;
    if (timer) clearInterval(timer);
  } finally {
    g.window = prevWin;
    g.document = prevDoc;
    if (prevNavDesc) {
      Object.defineProperty(g, 'navigator', prevNavDesc);
    } else {
      delete g.navigator;
    }
    g.Audio = prevAudio;
    g.MediaStream = prevMediaStream;
  }
});

test('Complete APK & Native DEX Verification: Idempotent Patching, Lifecycle Call-Graph Audit (onPause Never Releases WakeLock), V1+V2 Signatures, All 4 TV Backgrounds, Source ZIP Parity & Mobile APK Isolation', async () => {
  const fs = await import('fs');
  const path = await import('path');
  const zlib = await import('zlib');
  const { upgradeTvDexKeepAwake, verifyPatchedTvDexKeepAwake } = await import('./apkDexPatcher');
  const { verifyPatchedMobileDexAlerts } = await import('./mobileApkPatcher');

  const unpackZip = (zipBuf: Buffer): Map<string, Buffer> => {
    const eocd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert.ok(eocd > 0, 'ZIP/APK must contain EOCD header');
    const total = zipBuf.readUInt16LE(eocd + 10);
    let pos = zipBuf.readUInt32LE(eocd + 16);
    const map = new Map<string, Buffer>();
    for (let i = 0; i < total; i++) {
      const m = zipBuf.readUInt16LE(pos + 10);
      const cs = zipBuf.readUInt32LE(pos + 20);
      const nl = zipBuf.readUInt16LE(pos + 28);
      const el = zipBuf.readUInt16LE(pos + 30);
      const cl = zipBuf.readUInt16LE(pos + 32);
      const lfh = zipBuf.readUInt32LE(pos + 42);
      const nm = zipBuf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
      pos += 46 + nl + el + cl;
      const ln = zipBuf.readUInt16LE(lfh + 26);
      const le = zipBuf.readUInt16LE(lfh + 28);
      const raw = zipBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
      map.set(nm, m === 8 ? zlib.inflateRawSync(raw) : raw);
    }
    return map;
  };

  const getCalledMethodNames = (summary: ReturnType<typeof verifyPatchedTvDexKeepAwake>, clsName: string, methodName: string): Set<string> => {
    const cls = summary.classes.find((c) => c.cls === clsName);
    assert.ok(cls, `Class ${clsName} missing`);
    const m = [...cls!.directMethods, ...cls!.virtualMethods].find((x) => x.method.name === methodName);
    assert.ok(m?.code, `Method ${clsName}->${methodName} missing`);
    const called = new Set<string>();
    const insns = m!.code!.insns;
    // Scan invoke-* opcodes (0x6e..0x72)
    let pc = 0;
    while (pc < insns.length) {
      const op = insns[pc] & 0xff;
      let len = 1;
      if (op === 0x00 && (insns[pc] >>> 8) !== 0) {
        // payload
        break;
      } else if (op >= 0x6e && op <= 0x72) {
        called.add(summary.methods[insns[pc + 1]].name);
        len = 3;
      } else if (op === 0x14 || op === 0x17 || op === 0x26 || (op >= 0x74 && op <= 0x78)) {
        len = 3;
      } else if (op === 0x18) {
        len = 5;
      } else if (
        op === 0x02 || op === 0x05 || op === 0x08 || op === 0x13 || op === 0x15 || op === 0x16 ||
        op === 0x19 || op === 0x1a || op === 0x1c || op === 0x1f || op === 0x20 || op === 0x22 ||
        op === 0x23 || op === 0x29 || (op >= 0x2d && op <= 0x3d) || (op >= 0x44 && op <= 0x6d) ||
        (op >= 0x90 && op <= 0xaf) || (op >= 0xd0 && op <= 0xe2)
      ) {
        len = 2;
      }
      pc += len;
    }
    return called;
  };

  const requiredTvBgs = [
    'bg-countdown.jpg',
    'bg-namaz.jpg',
    'bg-sehri.jpg',
    'bg-iftar.jpg',
  ];
  const MAX_CLOUD_RUN_SAFE_APK_BYTES = 15 * 1024 * 1024;

  // 1. Audit all 3 TV APKs in both public/ and dist/
  const tvApks = [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
    'dist/MasjidTV-AndroidTV.apk',
    'dist/MasjidDisplay.apk',
    'dist/MasjidTV-Update-com.masjid.tv.apk',
  ];

  for (const relPath of tvApks) {
    const abs = path.resolve(process.cwd(), relPath);
    assert.equal(fs.existsSync(abs), true, `${relPath} must exist`);
    const apkBuf = fs.readFileSync(abs);
    assert.equal(
      apkBuf.length < MAX_CLOUD_RUN_SAFE_APK_BYTES,
      true,
      `${relPath} (${(apkBuf.length / (1024 * 1024)).toFixed(2)} MB) must stay under 15 MB so Cloud Run 32 MB download limit is never exceeded`
    );
    // V2 APK Signing Block magic
    assert.equal(apkBuf.includes(Buffer.from('APK Sig Block 42', 'ascii')), true, `${relPath} must carry APK Signature Scheme v2 block`);

    const entries = unpackZip(apkBuf);
    // V1 signature entries
    assert.ok(entries.has('META-INF/MANIFEST.MF'), `${relPath} missing V1 MANIFEST.MF`);
    assert.ok(entries.has('META-INF/CERT.SF'), `${relPath} missing V1 CERT.SF`);
    assert.ok(entries.has('META-INF/CERT.RSA'), `${relPath} missing V1 CERT.RSA`);

    // DEX verification + idempotency
    const dex = entries.get('classes.dex')!;
    const summary = verifyPatchedTvDexKeepAwake(dex);
    const repatched = upgradeTvDexKeepAwake(dex);
    verifyPatchedTvDexKeepAwake(repatched);

    // Exact lifecycle guarantees: onPause/onStart/onResume/onWindowFocusChanged keep screen awake; onPause NEVER releases WakeLock
    const onPauseCalls = getCalledMethodNames(summary, 'Lcom/masjid/tv/MainActivity;', 'onPause');
    assert.equal(onPauseCalls.has('run'), true, `${relPath}: MainActivity.onPause must call run()`);
    assert.equal(onPauseCalls.has('releaseWakeLock'), false, `${relPath}: MainActivity.onPause must NEVER release WakeLock`);

    const onFocusCalls = getCalledMethodNames(summary, 'Lcom/masjid/tv/MainActivity;', 'onWindowFocusChanged');
    assert.equal(onFocusCalls.has('run'), true, `${relPath}: MainActivity.onWindowFocusChanged must call run()`);

    const onResumeCalls = getCalledMethodNames(summary, 'Lcom/masjid/tv/MainActivity;', 'onResume');
    assert.equal(onResumeCalls.has('run'), true, `${relPath}: MainActivity.onResume must call run()`);
    assert.equal(onResumeCalls.has('resumeTimers'), true, `${relPath}: MainActivity.onResume must call resumeTimers()`);

    const onDestroyCalls = getCalledMethodNames(summary, 'Lcom/masjid/tv/MainActivity;', 'onDestroy');
    assert.equal(onDestroyCalls.has('releaseWakeLock'), true, `${relPath}: MainActivity.onDestroy must clean up WakeLocks`);

    // Latest compiled JS bundle inside APK must contain hardened keep-awake code
    const jsEntryName = Array.from(entries.keys()).find(
      (k) => k.startsWith('assets/www/assets/index-') && k.endsWith('.js')
    );
    assert.ok(jsEntryName, `${relPath} missing compiled JS bundle`);
    const jsText = entries.get(jsEntryName!)!.toString('utf8');
    assert.equal(jsText.includes('data-masjid-keep-awake-video'), true, `${relPath} JS bundle missing keep-awake video`);
    assert.equal(jsText.includes('tvKeepAliveVideo'), true, `${relPath} JS bundle missing hardened tvKeepAliveVideo telemetry`);
    assert.equal(jsText.includes('Masjid TV 24/7 Display'), true, `${relPath} JS bundle missing MediaSession keep-awake`);

    // All 4 optimized TV backgrounds must be bundled inside assets/www/assets/
    for (const bg of requiredTvBgs) {
      assert.equal(
        entries.has(`assets/www/assets/${bg}`),
        true,
        `${relPath} must bundle optimized TV background ${bg}`
      );
    }
  }

  // 2. Audit MasjidTV-AndroidStudio-Source.zip in both public/ and dist/
  for (const zipRel of ['public/MasjidTV-AndroidStudio-Source.zip', 'dist/MasjidTV-AndroidStudio-Source.zip']) {
    const abs = path.resolve(process.cwd(), zipRel);
    assert.equal(fs.existsSync(abs), true, `${zipRel} must exist`);
    const entries = unpackZip(fs.readFileSync(abs));
    const maJava = entries.get('app/src/main/java/com/masjid/tv/MainActivity.java')?.toString('utf8') || '';
    assert.equal(maJava.includes('MasjidTV:KeepAwake'), true, `${zipRel} MainActivity.java missing KeepAwake`);
    assert.equal(maJava.includes('MasjidTV:UserActivityPulse'), true, `${zipRel} MainActivity.java missing UserActivityPulse`);
    assert.equal(maJava.includes('MasjidTV:CpuAwake'), true, `${zipRel} MainActivity.java missing CpuAwake`);
    assert.equal(maJava.includes('MasjidTVDisplay'), true, `${zipRel} MainActivity.java missing MediaSession`);
    assert.equal(maJava.includes('setMediaPlaybackRequiresUserGesture(false)'), true, `${zipRel} MainActivity.java missing autoplay unlock`);
    const manXml = entries.get('app/src/main/AndroidManifest.xml')?.toString('utf8') || '';
    assert.equal(manXml.includes('android.permission.WAKE_LOCK'), true);
    assert.equal(manXml.includes('android.permission.RECEIVE_BOOT_COMPLETED'), true);
    for (const bg of requiredTvBgs) {
      assert.equal(
        entries.has(`app/src/main/assets/www/assets/${bg}`),
        true,
        `${zipRel} must bundle optimized TV background ${bg}`
      );
    }
  }

  // 3. Audit MasjidMobile-Alerts.apk isolation in both public/ and dist/
  for (const mobRel of ['public/MasjidMobile-Alerts.apk', 'dist/MasjidMobile-Alerts.apk']) {
    const abs = path.resolve(process.cwd(), mobRel);
    assert.equal(fs.existsSync(abs), true, `${mobRel} must exist`);
    const mobBuf = fs.readFileSync(abs);
    assert.equal(mobBuf.length < MAX_CLOUD_RUN_SAFE_APK_BYTES, true, `${mobRel} must stay under 15 MB`);
    assert.equal(mobBuf.includes(Buffer.from('APK Sig Block 42', 'ascii')), true, `${mobRel} missing V2 signature`);
    const entries = unpackZip(mobBuf);
    const dex = entries.get('classes.dex')!;
    const mobSummary = verifyPatchedMobileDexAlerts(dex);
    assert.equal(mobSummary.strings.includes('MasjidTV:KeepAwake'), false, `${mobRel} must NOT hold TV screen WakeLock`);
    assert.equal(mobSummary.strings.includes('MasjidTV:UserActivityPulse'), false, `${mobRel} must NOT pulse TV UserActivity WakeLock`);
    const hasTvBgAsset = Array.from(entries.keys()).some(
      (k) => k.includes('assets/aistudio/') || (k.includes('assets/bg-') && k.endsWith('.jpg'))
    );
    assert.equal(hasTvBgAsset, false, `${mobRel} must NOT bundle TV-only background images`);
  }
});

test('Mobile Home Screen Dual Sehri & Iftar Countdown State Machine: Phase Transitions, 1s Math & Ramadan Automatic Date Rollover', async () => {
  const {
    computeMobileSehriIftarState,
    formatCountdownHMS,
    getMobileSehriIftarState,
    defaultConfig,
    clone,
  } = await import('./prayerLogic');

  const day5 = {
    sehriEnd: '04:55',
    iftar: '17:58',
    mode: 'ramadan_manual' as const,
    isRamadan: true,
    rozaDay: 5,
    source: 'ramadan_manual' as const,
    missingManualEntry: false,
    missingFields: [],
    activeDateKey: '2027-02-12',
  };
  const day6 = {
    sehriEnd: '04:54',
    iftar: '17:59',
    mode: 'ramadan_manual' as const,
    isRamadan: true,
    rozaDay: 6,
    source: 'ramadan_manual' as const,
    missingManualEntry: false,
    missingFields: [],
    activeDateKey: '2027-02-13',
  };

  // Phase 1: Before Sehri (04:30:15 -> 24m 45s to Sehri; 13h 27m 45s to Iftar)
  const before = computeMobileSehriIftarState({
    todayInfo: day5,
    tomorrowInfo: day6,
    fallbackSehriHHMM: '04:57',
    fallbackIftarHHMM: '17:04',
    nowSec: 4 * 3600 + 30 * 60 + 15,
  });
  assert.equal(before.phase, 'BEFORE_SEHRI');
  assert.equal(before.activeEvent, 'SEHRI');
  assert.equal(before.sehri.isHighlighted, true);
  assert.equal(before.iftar.isHighlighted, false);
  assert.equal(before.sehri.targetHHMM, '04:55');
  assert.equal(before.iftar.targetHHMM, '17:58');
  assert.equal(formatCountdownHMS(before.sehri.remainingSecs), '00:24:45');
  assert.equal(formatCountdownHMS(before.iftar.remainingSecs), '13:27:45');
  assert.equal(before.isRamadan, true);
  assert.equal(before.rozaDay, 5);

  // Phase 2: After Sehri, Before Iftar (12:00:00 -> Sehri ended & targets Day 6 04:54; Iftar highlighted with 5h 58m left)
  const fasting = computeMobileSehriIftarState({
    todayInfo: day5,
    tomorrowInfo: day6,
    fallbackSehriHHMM: '04:57',
    fallbackIftarHHMM: '17:04',
    nowSec: 12 * 3600,
  });
  assert.equal(fasting.phase, 'FASTING_TO_IFTAR');
  assert.equal(fasting.activeEvent, 'IFTAR');
  assert.equal(fasting.sehri.isHighlighted, false);
  assert.equal(fasting.sehri.isCompletedToday, true);
  assert.equal(fasting.sehri.isNextDayTarget, true);
  assert.equal(fasting.sehri.targetHHMM, '04:54', 'After Sehri ends, Sehri card must target tomorrow Day 6 time');
  assert.equal(fasting.sehri.targetDateKey, '2027-02-13');
  assert.equal(fasting.iftar.isHighlighted, true);
  assert.equal(fasting.iftar.targetHHMM, '17:58');
  assert.equal(formatCountdownHMS(fasting.iftar.remainingSecs), '05:58:00');
  assert.equal(formatCountdownHMS(fasting.sehri.remainingSecs), '16:54:00');
  assert.equal(fasting.iftar.progressRatio > 0.5 && fasting.iftar.progressRatio < 0.6, true);

  // Phase 3: After Iftar (19:00:00 -> Focus switches automatically to Next Day Day 6 Sehri 04:54)
  const afterIftar = computeMobileSehriIftarState({
    todayInfo: day5,
    tomorrowInfo: day6,
    fallbackSehriHHMM: '04:57',
    fallbackIftarHHMM: '17:04',
    nowSec: 19 * 3600,
  });
  assert.equal(afterIftar.phase, 'AFTER_IFTAR');
  assert.equal(afterIftar.activeEvent, 'SEHRI');
  assert.equal(afterIftar.sehri.isHighlighted, true);
  assert.equal(afterIftar.sehri.isNextDayTarget, true);
  assert.equal(afterIftar.sehri.targetHHMM, '04:54');
  assert.equal(afterIftar.sehri.targetDateKey, '2027-02-13');
  assert.equal(formatCountdownHMS(afterIftar.sehri.remainingSecs), '09:54:00');
  assert.equal(afterIftar.iftar.isHighlighted, false);
  assert.equal(afterIftar.iftar.isCompletedToday, true);
  assert.equal(afterIftar.iftar.isNextDayTarget, true);
  assert.equal(afterIftar.iftar.targetHHMM, '17:59', 'After Iftar, Iftar card rolls to Day 6 Iftar');
  assert.equal(afterIftar.rozaDay, 6);

  // End-to-end getMobileSehriIftarState using existing prayer-time config
  const cfg = clone(defaultConfig);
  cfg.prayers[0].adhan = '05:00'; // Auto Sehri End = 04:57
  cfg.prayers[3].adhan = '17:04'; // Auto Iftar = 17:04
  cfg.ram.sehriAdjustmentMin = 0;
  cfg.ram.iftarAdjustmentMin = 0;
  // 2026-11-25 10:00:00 IST = 2026-11-25T04:30:00Z
  const liveState = getMobileSehriIftarState(cfg, new Date('2026-11-25T04:30:00Z'));
  assert.equal(liveState.phase, 'FASTING_TO_IFTAR');
  assert.equal(liveState.sehri.todayHHMM, '04:57');
  assert.equal(liveState.iftar.targetHHMM, '17:04');
  assert.equal(liveState.iftar.isHighlighted, true);
});

test('Separate Customizable Sehri & Iftar Alerts: Foreground Triggers, Persistence & Native Android Closed-App Alarm Sync', async () => {
  const {
    checkDueSehriIftarAlerts,
    buildSehriIftarWeeklyNativeTriggers,
    syncNativeAndroidPrayerSchedule,
    loadUserReminderPrefs,
    saveUserReminderPrefs,
    DEFAULT_USER_REMINDER_PREFS,
    defaultConfig,
    clone,
  } = await import('./prayerLogic');

  const customPrefs = {
    sehriEnabled: true,
    sehriAdvanceMin: 30,
    sehriAtEndTime: true,
    iftarEnabled: true,
    iftarAdvanceMin: 20,
    iftarAtStartTime: true,
  };

  // 1. Custom 30m Sehri advance alert at 04:27:10 (for 04:57 Sehri)
  const fired = new Set<string>();
  const dueSehriAdv = checkDueSehriIftarAlerts({
    sehriEndHHMM: '04:57',
    iftarHHMM: '17:04',
    alertsMasterEnabled: true,
    prefs: customPrefs,
    nowSec: 4 * 3600 + 27 * 60 + 10,
    dateKey: '2026-11-25',
    alreadyFiredKeys: fired,
    lang: 'hi',
  });
  assert.equal(dueSehriAdv.length, 1);
  assert.equal(dueSehriAdv[0].eventKind, 'SEHRI');
  assert.equal(dueSehriAdv[0].leadMin, 30);
  assert.equal(dueSehriAdv[0].key, '2026-11-25-SEHRI-ADV-30');
  assert.equal(dueSehriAdv[0].title.includes('30'), true);

  // Deduplication prevents double firing
  fired.add(dueSehriAdv[0].key);
  const dueAgain = checkDueSehriIftarAlerts({
    sehriEndHHMM: '04:57',
    iftarHHMM: '17:04',
    alertsMasterEnabled: true,
    prefs: customPrefs,
    nowSec: 4 * 3600 + 27 * 60 + 25,
    dateKey: '2026-11-25',
    alreadyFiredKeys: fired,
    lang: 'hi',
  });
  assert.equal(dueAgain.length, 0);

  // 2. Independent toggle: disabling Sehri does NOT disable Iftar 20m advance alert
  const dueIftarOnly = checkDueSehriIftarAlerts({
    sehriEndHHMM: '04:57',
    iftarHHMM: '17:04',
    alertsMasterEnabled: true,
    prefs: { ...customPrefs, sehriEnabled: false },
    nowSec: 16 * 3600 + 44 * 60 + 5,
    dateKey: '2026-11-25',
    lang: 'en',
  });
  assert.equal(dueIftarOnly.length, 1);
  assert.equal(dueIftarOnly[0].eventKind, 'IFTAR');
  assert.equal(dueIftarOnly[0].leadMin, 20);
  assert.equal(dueIftarOnly[0].title.includes('Iftar in 20 min'), true);

  // 3. Weekly native triggers & syncNativeAndroidPrayerSchedule merge with Maghrib without overwriting
  const triggers = buildSehriIftarWeeklyNativeTriggers({
    dayTimings: [{ dayIndex: 0, sehriEnd: '04:57', iftar: '17:04' }],
    prefs: customPrefs,
    lang: 'hi',
  });
  assert.equal(triggers.length, 4, 'Should emit Sehri -30m, Sehri 0m, Iftar -20m, and Iftar 0m');
  assert.equal(triggers.some((t) => t.weekMin === 4 * 60 + 27), true);
  assert.equal(triggers.some((t) => t.weekMin === 4 * 60 + 57), true);
  assert.equal(triggers.some((t) => t.weekMin === 16 * 60 + 44), true);
  assert.equal(triggers.some((t) => t.weekMin === 17 * 60 + 4), true);

  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const lsStore = new Map<string, string>();
  const androidStore = new Map<string, string>();
  let scheduleAlarmsCalls = 0;
  const mockLs = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => { lsStore.set(k, String(v)); },
    removeItem: (k: string) => { lsStore.delete(k); },
    clear: () => lsStore.clear(),
  };

  try {
    g.localStorage = mockLs;
    g.window = {
      localStorage: mockLs,
      AndroidStorage: {
        getItem: (k: string) => androidStore.get(k) ?? null,
        setItem: (k: string, v: string | null) => {
          if (v === null) androidStore.delete(k);
          else androidStore.set(k, String(v));
        },
        scheduleAlarmsNow: () => { scheduleAlarmsCalls += 1; },
      },
    };

    // Persistence round-trip
    saveUserReminderPrefs({ ...DEFAULT_USER_REMINDER_PREFS, ...customPrefs });
    const reloaded = loadUserReminderPrefs();
    assert.equal(reloaded.sehriAdvanceMin, 30);
    assert.equal(reloaded.iftarAdvanceMin, 20);
    assert.equal(reloaded.sehriEnabled, true);
    assert.equal(reloaded.iftarEnabled, true);

    // Sync to AndroidStorage and confirm merged Maghrib Adhan + Iftar exact trigger & custom advance triggers
    const cfg = clone(defaultConfig);
    cfg.prayers[0].adhan = '05:00';
    cfg.prayers[3].adhan = '17:04';
    syncNativeAndroidPrayerSchedule(cfg, true, 'hi', reloaded);

    assert.equal(scheduleAlarmsCalls >= 1, true, 'Must arm native Android AlarmManager.setAlarmClock()');
    const sehriAdvKey = String(4 * 60 + 27); // Thursday 04:27
    const iftarExactKey = String(17 * 60 + 4); // Thursday 17:04 (collides with Maghrib Adhan 17:04)
    assert.equal(
      (androidStore.get(sehriAdvKey) || '').includes('30 मिनट'),
      true,
      'AndroidStorage must contain custom 30m Sehri advance alarm'
    );
    const mergedIftarMaghrib = androidStore.get(iftarExactKey) || '';
    assert.equal(
      mergedIftarMaghrib.includes('इफ़्तार') && mergedIftarMaghrib.includes('मग़रिब'),
      true,
      'Same-minute Maghrib Adhan and Iftar triggers must merge without dropping either'
    );
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('multiUserLogic validates Masjid IDs, generates safe codes, resolves URL priority, and scopes storage keys without breaking default', async () => {
  const {
    DEFAULT_MASJID_ID,
    CITY_PRESETS,
    MAX_SAVED_MASJIDS,
    isValidMasjidId,
    normalizeMasjidId,
    generateMasjidCode,
    getScopedStorageKey,
    appendMasjidIdQuery,
    resolveInitialMasjidId,
    normalizeSavedMasjidsList,
    upsertSavedMasjid,
    removeSavedMasjid,
    createInitialMasjidConfigForUser,
    buildMasjidShareUrls,
    isWorkspaceOwnerOrAdmin,
    canUserEditMasjidWorkspace,
  } = await import('./multiUserLogic');

  // 1. Strict ID validation (blocks path traversal, spaces, empty, >64 chars)
  assert.equal(isValidMasjidId('default'), true);
  assert.equal(isValidMasjidId('jama-masjid-delhi-42'), true);
  assert.equal(isValidMasjidId('masjid_01_A'), true);
  assert.equal(isValidMasjidId(''), false);
  assert.equal(isValidMasjidId('../etc/passwd'), false);
  assert.equal(isValidMasjidId('has space'), false);
  assert.equal(isValidMasjidId('a'.repeat(65)), false);
  assert.equal(normalizeMasjidId('  ../bad  '), DEFAULT_MASJID_ID);
  assert.equal(normalizeMasjidId('  ranchi-jama  '), 'ranchi-jama');

  // 2. Code generation produces valid Masjid IDs
  const genCode = generateMasjidCode('Masjid-e-Noor', 'New Delhi');
  assert.equal(isValidMasjidId(genCode), true);
  assert.notEqual(genCode, DEFAULT_MASJID_ID);
  assert.ok(genCode.includes('masjid-e-noor'));

  // 3. Storage key & URL query scoping preserve 'default' backward compatibility
  assert.equal(getScopedStorageKey('masjid_v6_cfg', 'default'), 'masjid_v6_cfg');
  assert.equal(getScopedStorageKey('masjid_v6_cfg', 'ranchi-jama'), 'masjid_v6_cfg__ranchi-jama');
  assert.equal(appendMasjidIdQuery('/api/config', 'default'), '/api/config');
  assert.equal(appendMasjidIdQuery('/api/config', 'ranchi-jama'), '/api/config?masjidId=ranchi-jama');
  assert.equal(appendMasjidIdQuery('/api/config?v=1', 'ranchi-jama'), '/api/config?v=1&masjidId=ranchi-jama');

  // 4. URL query resolution beats stored Masjid ID
  assert.equal(resolveInitialMasjidId('?mobile=1&masjidId=mumbai-01', 'ranchi-jama'), 'mumbai-01');
  assert.equal(resolveInitialMasjidId('?tv=1&masjid=patna-central', 'ranchi-jama'), 'patna-central');
  assert.equal(resolveInitialMasjidId('?mobile=1', 'ranchi-jama'), 'ranchi-jama');
  assert.equal(resolveInitialMasjidId('?masjidId=../hack', 'ranchi-jama'), 'ranchi-jama');

  // 5. City presets & isolated initial config generation
  assert.ok(CITY_PRESETS.length >= 15, 'Should provide rich multi-city presets');
  const delhiPreset = CITY_PRESETS.find((c) => c.id === 'delhi-dl');
  assert.ok(delhiPreset, 'Must include New Delhi preset');
  const customCfg = createInitialMasjidConfigForUser({
    masjidName: 'Masjid-e-Bilal, Okhla',
    city: delhiPreset!.city,
    state: delhiPreset!.state,
    country: delhiPreset!.country,
    lat: delhiPreset!.lat,
    lng: delhiPreset!.lng,
    language: 'hi',
    mobilePin: '4321',
    presetId: delhiPreset!.id,
  });
  assert.equal(customCfg.masjid, 'Masjid-e-Bilal, Okhla');
  assert.equal(customCfg.loc.city, 'New Delhi');
  assert.equal(customCfg.loc.lat, delhiPreset!.lat);
  assert.equal(customCfg.mobilePin, '4321');
  // Weak PINs (1234 / 7860) fall back to 1995
  const weakPinCfg = createInitialMasjidConfigForUser({
    masjidName: 'Test Masjid',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.076,
    lng: 72.8777,
    mobilePin: '1234',
  });
  assert.equal(weakPinCfg.mobilePin, '1995');

  // 6. Share URLs
  const urlsDefault = buildMasjidShareUrls('https://masjid.app', 'default');
  assert.equal(urlsDefault.mobileUrl, 'https://masjid.app/?mobile=1');
  assert.equal(urlsDefault.tvUrl, 'https://masjid.app/?tv=1');
  const urlsCustom = buildMasjidShareUrls('https://masjid.app/', 'delhi-okhla');
  assert.equal(urlsCustom.mobileUrl, 'https://masjid.app/?mobile=1&masjid=delhi-okhla');
  assert.equal(urlsCustom.tvUrl, 'https://masjid.app/?tv=1&masjid=delhi-okhla');

  // 7. Saved list deduplication, max bound (20), and default protection
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const lsStore = new Map<string, string>();
  const mockLs = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => { lsStore.set(k, String(v)); },
    removeItem: (k: string) => { lsStore.delete(k); },
    clear: () => lsStore.clear(),
  };
  try {
    g.localStorage = mockLs;
    g.window = { localStorage: mockLs };

    let list = normalizeSavedMasjidsList([]);
    assert.equal(list.some((e) => e.id === DEFAULT_MASJID_ID), true);
    for (let i = 0; i < 25; i++) {
      list = upsertSavedMasjid({
        id: `masjid-${i}`,
        name: `Masjid ${i}`,
        city: 'City',
        role: 'follower',
        addedAt: 1000 + i,
      });
    }
    assert.ok(list.length <= MAX_SAVED_MASJIDS, 'Saved list must enforce MAX_SAVED_MASJIDS bound');
    assert.equal(list.some((e) => e.id === DEFAULT_MASJID_ID), true, 'Default masjid must never be evicted');
    const afterRemoveDefault = removeSavedMasjid(DEFAULT_MASJID_ID);
    assert.equal(afterRemoveDefault.some((e) => e.id === DEFAULT_MASJID_ID), true);
    const afterRemoveCustom = removeSavedMasjid('masjid-24');
    assert.equal(afterRemoveCustom.some((e) => e.id === 'masjid-24'), false);
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }

  // 8. Owner & super-admin workspace edit guards
  assert.equal(
    isWorkspaceOwnerOrAdmin({
      masjidId: 'delhi-okhla',
      ownerId: 'uid-owner',
      currentUserUid: 'uid-owner',
      currentUserEmail: 'user@example.com',
    }),
    true
  );
  assert.equal(
    isWorkspaceOwnerOrAdmin({
      masjidId: 'delhi-okhla',
      ownerId: 'uid-owner',
      currentUserUid: 'uid-other',
      currentUserEmail: 'user@example.com',
    }),
    false
  );
  assert.equal(
    isWorkspaceOwnerOrAdmin({
      masjidId: 'delhi-okhla',
      ownerId: 'uid-owner',
      currentUserUid: 'uid-super',
      currentUserEmail: 'egsk2026@gmail.com',
    }),
    true
  );
  assert.equal(
    canUserEditMasjidWorkspace({
      masjidId: 'default',
      ownerId: 'masjid_pin_admin',
      currentUserUid: null,
      currentUserEmail: null,
      isPinUnlocked: true,
    }),
    false
  );
  assert.equal(
    canUserEditMasjidWorkspace({
      masjidId: 'default',
      ownerId: 'masjid_pin_admin',
      currentUserUid: 'uid-admin',
      currentUserEmail: 'egsk2026@gmail.com',
      isPinUnlocked: false,
    }),
    true
  );
  assert.equal(
    canUserEditMasjidWorkspace({
      masjidId: 'delhi-okhla',
      ownerId: 'uid-owner',
      currentUserUid: null,
      currentUserEmail: null,
      isPinUnlocked: true,
    }),
    false
  );
  assert.equal(
    canUserEditMasjidWorkspace({
      masjidId: 'delhi-okhla',
      ownerId: 'uid-owner',
      currentUserUid: 'uid-owner',
      currentUserEmail: 'user@example.com',
      isPinUnlocked: false,
    }),
    true
  );
});

test('loadConfigFromStorage and saveConfigToStorage strictly isolate custom masjid workspaces from default', async () => {
  const { loadConfigFromStorage, saveConfigToStorage } = await import('./prayerLogic');
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const lsStore = new Map<string, string>();
  const mockLs = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => { lsStore.set(k, String(v)); },
    removeItem: (k: string) => { lsStore.delete(k); },
    clear: () => lsStore.clear(),
  };

  try {
    g.localStorage = mockLs;
    g.window = { localStorage: mockLs };

    const defaultCfg = clone(defaultConfig);
    defaultCfg.masjid = 'Jama Masjid Kodwatand, Lalpania';
    defaultCfg.prayers[0].adhan = '04:45';
    defaultCfg.prayers[0].offset = 30;
    defaultCfg.prayers[0].jamaat = '05:15';
    saveConfigToStorage(defaultCfg, false, { skipNativeScheduleSync: true, masjidId: 'default' });

    const mumbaiCfg = clone(defaultConfig);
    mumbaiCfg.masjid = 'Haji Ali Masjid, Mumbai';
    mumbaiCfg.loc.city = 'Mumbai';
    mumbaiCfg.prayers[0].adhan = '05:15';
    mumbaiCfg.prayers[0].offset = 30;
    mumbaiCfg.prayers[0].jamaat = '05:45';
    saveConfigToStorage(mumbaiCfg, false, { skipNativeScheduleSync: true, masjidId: 'mumbai-haji-ali' });

    const loadedDefault = loadConfigFromStorage('default');
    const loadedMumbai = loadConfigFromStorage('mumbai-haji-ali');

    assert.equal(loadedDefault.masjid, 'Jama Masjid Kodwatand, Lalpania');
    assert.equal(loadedDefault.prayers[0].jamaat, '05:15');
    assert.equal(loadedMumbai.masjid, 'Haji Ali Masjid, Mumbai');
    assert.equal(loadedMumbai.loc.city, 'Mumbai');
    assert.equal(loadedMumbai.prayers[0].jamaat, '05:45');
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('TV Themes registry preserves Gold Dust default + all 11 uploaded MasjidThemePack themes and round-trips tvThemeOptions', async () => {
  const {
    DEFAULT_TV_THEME_ID,
    DEFAULT_TV_THEME_OPTIONS,
    TV_THEMES,
    isValidTvThemeId,
    normalizeTvThemeId,
    normalizeTvThemeOptions,
    getTvThemeById,
    mapWmoWeatherCodeToCondition,
    resolveEffectiveWeatherCondition,
    resolveEffectiveParticleStyle,
    resolveEffectiveClockFace,
    resolveAutoPrayerTimeThemeId,
    resolveActiveTvTheme,
    serializeConfigToRawSchema,
    parseRawSchemaToConfig,
    hasConfigChangedSinceLastSave,
    loadConfigFromStorage,
    saveConfigToStorage,
  } = await import('./prayerLogic');

  // 1. Default theme must be Gold Dust
  assert.equal(DEFAULT_TV_THEME_ID, 'gold-dust');
  const goldDust = getTvThemeById('gold-dust');
  assert.equal(goldDust.id, 'gold-dust');
  assert.equal(goldDust.name, 'Gold Dust');
  assert.equal(goldDust.isDefault, true);
  assert.equal(goldDust.source, 'builtin');
  assert.equal(goldDust.layoutMode, 'standard');
  assert.equal(goldDust.useGlassCards, false);
  assert.equal(goldDust.defaultClockFace, 'classic-gold');
  assert.equal(goldDust.cardRgb, '7, 24, 18');
  assert.equal(goldDust.accentPrimary, '#F5C518');

  // 2. Registry includes Gold Dust + 11 Themes-1 uploaded themes + 19 Themes-2 uploaded themes + 18 Themes-3 Apple Liquid Glass themes + 1 Theme-4 Masjid Horizon Dynamic + 4 Theme-5 themes (54 total)
  assert.equal(TV_THEMES.length, 54);
  const uploadedIds = [
    'midnight',
    'fajr',
    'dhuhr',
    'asr',
    'maghrib',
    'emerald',
    'obsidian',
    'classic',
    'ramadan',
    'eid_fitr',
    'eid_adha',
    'electric_purple',
    'tvos_dark_glass',
    'visionos_clear_frost',
    'standby_night_red',
    'daylight_ceramic_white',
    'macos_tahoe_emerald',
    'natural_titanium',
    'desert_titanium_gold',
    'space_black_macbook',
    'midnight_anodized_blue',
    'watch_ultra_wayfinder',
    'tahajjud_indigo_aerial',
    'fajr_rose_gold',
    'asr_golden_warmth',
    'maghrib_twilight_violet',
    'makkah_kiswah_gold',
    'alaqsa_cobalt_gold',
    'apple_park_sage',
    'hig_contrast_dark',
  ];
  for (const id of uploadedIds) {
    assert.equal(isValidTvThemeId(id), true, `Uploaded theme ${id} must be registered`);
    const t = getTvThemeById(id);
    assert.equal(t.source, 'uploaded-pack');
    assert.equal(t.layoutMode, 'standard');
    assert.equal(t.useGlassCards, true);
    assert.equal(t.defaultClockFace, 'pack-white');
    assert.ok(t.exportedTheme, `Uploaded theme ${id} must preserve original exportedTheme`);
    assert.equal(t.cardRgb, t.exportedTheme.cardPalette.cardRgb);
    assert.equal(
      t.accentPrimary,
      t.appleTheme ? t.appleTheme.accentGold : t.exportedTheme.cardPalette.accentColor
    );
  }

  // 3. Normalization handles uploaded IDs, legacy aliases, and falls back safely to Gold Dust
  assert.equal(isValidTvThemeId('gold-dust'), true);
  assert.equal(isValidTvThemeId('midnight'), true);
  assert.equal(isValidTvThemeId('unknown-theme'), false);
  assert.equal(normalizeTvThemeId('  MIDNIGHT '), 'midnight');
  assert.equal(normalizeTvThemeId('royal-midnight'), 'midnight');
  assert.equal(normalizeTvThemeId('madinah-emerald'), 'emerald');
  assert.equal(normalizeTvThemeId('kaaba-obsidian'), 'obsidian');
  assert.equal(normalizeTvThemeId(undefined), 'gold-dust');
  assert.equal(normalizeTvThemeId(''), 'gold-dust');
  assert.equal(normalizeTvThemeId('nonexistent'), 'gold-dust');

  // 4. Weather WMO mapping, particle style, clock face & auto prayer-time sky
  assert.equal(mapWmoWeatherCodeToCondition(0), 'clear');
  assert.equal(mapWmoWeatherCodeToCondition(2), 'cloudy');
  assert.equal(mapWmoWeatherCodeToCondition(45), 'mist');
  assert.equal(mapWmoWeatherCodeToCondition(63), 'rain');
  assert.equal(mapWmoWeatherCodeToCondition(75), 'snow');
  assert.equal(mapWmoWeatherCodeToCondition(95), 'storm');

  const autoWeatherOpts = normalizeTvThemeOptions({ weatherEffectsEnabled: true, weatherConditionMode: 'auto' });
  assert.equal(resolveEffectiveWeatherCondition(autoWeatherOpts, 95), 'storm');
  const forcedRainOpts = normalizeTvThemeOptions({ weatherEffectsEnabled: true, weatherConditionMode: 'rain' });
  assert.equal(resolveEffectiveWeatherCondition(forcedRainOpts, 0), 'rain');

  assert.equal(resolveEffectiveParticleStyle(getTvThemeById('midnight'), DEFAULT_TV_THEME_OPTIONS), 'fireflies');
  assert.equal(resolveEffectiveParticleStyle(getTvThemeById('ramadan'), DEFAULT_TV_THEME_OPTIONS), 'both');
  assert.equal(
    resolveEffectiveParticleStyle(getTvThemeById('midnight'), normalizeTvThemeOptions({ particleMode: 'off' })),
    'off'
  );
  assert.equal(resolveEffectiveClockFace(getTvThemeById('gold-dust'), DEFAULT_TV_THEME_OPTIONS), 'classic-gold');
  assert.equal(resolveEffectiveClockFace(getTvThemeById('midnight'), DEFAULT_TV_THEME_OPTIONS), 'pack-white');
  assert.equal(
    resolveEffectiveClockFace(getTvThemeById('midnight'), normalizeTvThemeOptions({ clockStyle: 'classic-gold' })),
    'classic-gold'
  );

  assert.equal(resolveAutoPrayerTimeThemeId(0), 'fajr');
  assert.equal(resolveAutoPrayerTimeThemeId(1), 'dhuhr');
  assert.equal(resolveAutoPrayerTimeThemeId(2), 'asr');
  assert.equal(resolveAutoPrayerTimeThemeId(3), 'maghrib');
  assert.equal(resolveAutoPrayerTimeThemeId(4), 'midnight');
  assert.equal(
    resolveActiveTvTheme('gold-dust', normalizeTvThemeOptions({ autoTimeTheme: true }), 3).id,
    'maghrib'
  );

  // 5. Raw schema round-trip, legacy default preservation & content signature diffing
  const cfgDefault = clone(defaultConfig);
  assert.equal(cfgDefault.tvTheme, 'gold-dust');
  const rawLegacy = serializeConfigToRawSchema(cfgDefault);
  delete (rawLegacy.ui as any).tvTheme;
  delete (rawLegacy.ui as any).tvThemeOptions;
  const parsedLegacy = parseRawSchemaToConfig(rawLegacy);
  assert.equal(parsedLegacy.tvTheme, 'gold-dust');
  assert.equal(parsedLegacy.tvThemeOptions?.weatherEffectsEnabled, true);

  const cfgCustom = clone(defaultConfig);
  cfgCustom.tvTheme = 'maghrib';
  cfgCustom.tvThemeOptions = {
    weatherEffectsEnabled: true,
    weatherConditionMode: 'storm',
    particleMode: 'fireflies',
    autoTimeTheme: false,
    cardOpacity: 84,
    clockStyle: 'pack-white',
    appleDialStyle: 'apple-smoked',
  };
  assert.equal(hasConfigChangedSinceLastSave(cfgDefault, cfgCustom), true);
  const rawCustom = serializeConfigToRawSchema(cfgCustom);
  assert.equal(rawCustom.ui.tvTheme, 'maghrib');
  assert.equal(rawCustom.ui.tvThemeOptions.weatherEffectsEnabled, true);
  assert.equal(rawCustom.ui.tvThemeOptions.weatherConditionMode, 'storm');
  const parsedCustom = parseRawSchemaToConfig(rawCustom);
  assert.equal(parsedCustom.tvTheme, 'maghrib');
  assert.deepEqual(parsedCustom.tvThemeOptions, cfgCustom.tvThemeOptions);
  const reparsedCustom = parseRawSchemaToConfig(serializeConfigToRawSchema(parsedCustom));
  assert.equal(hasConfigChangedSinceLastSave(parsedCustom, reparsedCustom), false);

  // 6. Storage isolation round-trip
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const lsStore = new Map<string, string>();
  const mockLs = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => { lsStore.set(k, String(v)); },
    removeItem: (k: string) => { lsStore.delete(k); },
    clear: () => lsStore.clear(),
  };
  try {
    g.localStorage = mockLs;
    g.window = { localStorage: mockLs };
    saveConfigToStorage(cfgCustom, false, { skipNativeScheduleSync: true, masjidId: 'theme-test-masjid' });
    const restored = loadConfigFromStorage('theme-test-masjid');
    assert.equal(restored.tvTheme, 'maghrib');
    assert.equal(restored.tvThemeOptions?.weatherEffectsEnabled, true);
    assert.equal(restored.tvThemeOptions?.weatherConditionMode, 'storm');
    assert.equal(restored.tvThemeOptions?.cardOpacity, 84);
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }
});

test('TV SettingsPage exposes Themes customization options (Weather Effects, Particles, Auto Sky, Clock, Opacity) and TvSimulator renders uploaded MasjidThemePack layers', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const tvSettingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'),
    'utf8'
  );
  const tvSimSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );

  assert.ok(tvSettingsSrc.includes("id: 'themes'"), 'SettingsPage NAV_ITEMS must include Themes tab');
  assert.ok(tvSettingsSrc.includes("label: 'Themes'"), 'SettingsPage Themes tab label must be Themes');
  assert.ok(tvSettingsSrc.includes('theme-opt-weather-toggle'), 'SettingsPage must expose Weather Effects toggle');
  assert.ok(tvSettingsSrc.includes('theme-opt-weather-mode'), 'SettingsPage must expose Weather Condition selector');
  assert.ok(tvSettingsSrc.includes('theme-opt-auto-sky'), 'SettingsPage must expose Auto Prayer-Time Sky toggle');
  assert.ok(tvSettingsSrc.includes('theme-opt-particles'), 'SettingsPage must expose Ambient Particles selector');
  assert.ok(tvSettingsSrc.includes('theme-opt-clock'), 'SettingsPage must expose Clock Dial selector');
  assert.ok(tvSettingsSrc.includes('theme-opt-opacity'), 'SettingsPage must expose Card Opacity selector');

  assert.ok(tvSimSrc.includes('data-tv-theme={activeTheme.id}'), 'TvSimulator must apply data-tv-theme');
  assert.ok(tvSimSrc.includes('<MosqueSkyBackground'), 'TvSimulator must render original uploaded MosqueSkyBackground');
  assert.ok(tvSimSrc.includes('<WeatherAtmosphereOverlay'), 'TvSimulator must render uploaded WeatherAtmosphereOverlay');
  assert.ok(tvSimSrc.includes('<FireflyParticleOverlay'), 'TvSimulator must render uploaded FireflyParticleOverlay');
  assert.ok(tvSimSrc.includes('<PackAnalogClock'), 'TvSimulator must render uploaded PackAnalogClock');
  assert.ok(tvSimSrc.includes('<PackCountdownRing'), 'TvSimulator must render uploaded PackCountdownRing for themed Countdown Clock page');
  assert.ok(
    tvSimSrc.includes('resolveSpecialPagesThemeConfig(activeTheme)'),
    'TvSimulator must resolve Countdown and Active Namaz page styles via resolveSpecialPagesThemeConfig'
  );
  assert.ok(
    tvSimSrc.includes('data-countdown-theme-style={specialPagesTheme.countdownStyle}'),
    'TvSimulator must bind data-countdown-theme-style to specialPagesTheme.countdownStyle'
  );
  assert.ok(
    tvSimSrc.includes('data-active-namaz-theme-style={specialPagesTheme.activeNamazStyle}'),
    'TvSimulator must bind data-active-namaz-theme-style to specialPagesTheme.activeNamazStyle'
  );

  // Verify Gold Dust <-> Classic Dust Countdown & Active Namaz page swap
  const { getTvThemeById, resolveSpecialPagesThemeConfig, TV_THEMES } = await import('./tvThemes');
  const goldDustSpecial = resolveSpecialPagesThemeConfig(getTvThemeById('gold-dust'));
  assert.deepEqual(goldDustSpecial, {
    countdownStyle: 'pack-horological',
    activeNamazStyle: 'pack-glass',
    specialPagesPackThemeId: 'classic',
    useLegacyPhotoBackdrops: false,
  });

  const classicDustSpecial = resolveSpecialPagesThemeConfig(getTvThemeById('classic'));
  assert.deepEqual(classicDustSpecial, {
    countdownStyle: 'gold-dust',
    activeNamazStyle: 'gold-dust',
    specialPagesPackThemeId: null,
    useLegacyPhotoBackdrops: true,
  });

  const { getSubmenuIdForTheme: getSubmenuForTest70 } = await import('./tvThemes');

  // Themes-1 uploaded themes retain their own Countdown & Active Namaz designs unchanged,
  // while Themes-2 & Themes-3 both use the dedicated apple-liquid-glass Countdown & Active Namaz screens
  for (const theme of TV_THEMES) {
    if (theme.id === 'gold-dust' || theme.id === 'classic' || theme.id === 'theme5_cold_fusion') continue;
    const cfg = resolveSpecialPagesThemeConfig(theme);
    const sub = getSubmenuForTest70(theme.id);
    if (sub === 'themes-2' || sub === 'themes-3' || sub === 'themes-5') {
      assert.equal(cfg.countdownStyle, 'apple-liquid-glass', `${theme.id} (${sub}) uses apple-liquid-glass countdown`);
      assert.equal(cfg.activeNamazStyle, 'apple-liquid-glass', `${theme.id} (${sub}) uses apple-liquid-glass active namaz`);
      assert.equal(cfg.specialPagesPackThemeId, null, `${theme.id} (${sub}) does not use legacy pack theme id`);
      assert.equal(cfg.useLegacyPhotoBackdrops, false, `${theme.id} (${sub}) does not use legacy photo backdrops`);
      continue;
    }
    if (sub === 'themes-4') {
      assert.equal(cfg.countdownStyle, 'pack-horological', `${theme.id} (${sub}) uses dynamic horological countdown ring over horizon blur`);
      assert.equal(cfg.activeNamazStyle, 'pack-glass', `${theme.id} (${sub}) uses dynamic horizon glass active namaz card`);
      assert.equal(cfg.specialPagesPackThemeId, null, `${theme.id} (${sub}) does not use legacy pack theme id`);
      assert.equal(cfg.useLegacyPhotoBackdrops, false, `${theme.id} (${sub}) does not override dynamic sky with legacy photo backdrops`);
      continue;
    }
    assert.equal(cfg.countdownStyle, 'pack-horological', `${theme.id} keeps pack-horological countdown`);
    assert.equal(cfg.activeNamazStyle, 'pack-glass', `${theme.id} keeps pack-glass active namaz`);
    assert.equal(cfg.specialPagesPackThemeId, theme.exportedId, `${theme.id} uses its own exported palette`);
    assert.equal(cfg.useLegacyPhotoBackdrops, false, `${theme.id} does not use legacy photo backdrops`);
  }

  const themePackSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'),
    'utf8'
  );
  assert.ok(themePackSrc.includes('export function CountdownRing('), 'MasjidThemePack must export CountdownRing');
  assert.ok(themePackSrc.includes('export function CountdownClockPage('), 'MasjidThemePack must export CountdownClockPage');
  assert.ok(themePackSrc.includes('export function ActiveNamazPage('), 'MasjidThemePack must export ActiveNamazPage');

  // Verify Chromium backdrop-filter frosted glass guards (no Backdrop Root on .tv-screen-layer or inactive blur overlay)
  const indexCssSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/index.css'),
    'utf8'
  );
  const tvLayerBlock = indexCssSrc.match(/\.tv-screen-layer\s*\{[\s\S]*?\}/)?.[0] ?? '';
  assert.ok(tvLayerBlock.length > 0, '.tv-screen-layer rule must exist in src/index.css');
  assert.ok(
    !tvLayerBlock.includes('will-change') && !tvLayerBlock.includes('backface-visibility'),
    '.tv-screen-layer must not set will-change or backface-visibility so backdrop-filter frosted glass renders'
  );
  assert.ok(
    tvSimSrc.includes("visibility: isBlurOverlayActive ? 'visible' : 'hidden'") &&
      tvSimSrc.includes(": 'none';"),
    'tv-countdown-blur-overlay must disable backdropFilter and hide when inactive on Main Screen'
  );
  assert.ok(
    !tvSimSrc.includes('LOCAL TIME • मौजूदा वक़्त') && !themePackSrc.includes('LOCAL TIME • मौजूदा वक़्त'),
    'All Countdown Clock pages must use the unified classic stacked left label and bottom-left bold digital time'
  );
  // Verify CURRENT (मौजूदा) regular prayer card is preserved and highlighted in distinct Emerald-Mint (#2FE6A1)
  assert.ok(
    themePackSrc.includes('export function getCurrentCardGlassStyle('),
    'MasjidThemePack must export getCurrentCardGlassStyle for frosted-glass CURRENT cards'
  );
  assert.ok(
    tvSimSrc.includes('currentCardBgStyle') &&
      tvSimSrc.includes("data-prayer-state={effectiveNxt ? 'next' : effectiveCur ? 'current' : 'idle'}") &&
      tvSimSrc.includes("'मौजूदा'"),
    'TvSimulator must render मौजूदा badge and apply currentCardBgStyle with distinct colour'
  );
  const goldDustTheme = getTvThemeById('gold-dust');
  assert.equal(goldDustTheme.currentCardBorder, 'rgba(47, 230, 161, 0.62)');
  assert.notEqual(goldDustTheme.currentCardBorder, goldDustTheme.nextCardBorder);
  // Verify Active Namaz page main rectangle is translucent frosted glass (never opaque, no nested backdrop-filter over tv-countdown-blur-overlay)
  assert.ok(
    tvSimSrc.includes('data-testid="tv-active-namaz-card"') &&
      tvSimSrc.includes('rgba(4, 28, 36, 0.36)') &&
      tvSimSrc.includes('linear-gradient(155deg, rgba(255,255,255,0.14)'),
    'Active Namaz page bigger rectangle must use translucent frosted glass across all themes'
  );
});

test('Clear-sky auto-fireflies (95% intensity / 5% reduction, 67% movement speed) and thunderstorm lightning (>=10s interval) work deterministically', async () => {
  const {
    FIREFLY_INTENSITY,
    FIREFLY_SPEED_SCALE,
    MIN_LIGHTNING_INTERVAL_SEC,
    getStormLightningState,
  } = await import('../components/MasjidThemePack');
  const { resolveClearSkyFirefliesActive } = await import('./tvThemes');

  // 1. Firefly intensity is reduced by only 5% from original (0.95) and movement speed is 67% (0.67 = 59% + 8%)
  assert.equal(FIREFLY_INTENSITY, 0.95, 'Firefly intensity must be 95% (0.95 — 5% reduction from original)');
  assert.equal(FIREFLY_SPEED_SCALE, 0.67, 'Firefly movement speed scale must be 67% (0.67)');

  // 2. Automatically activates fireflies ONLY during clear-sky weather, strictly off during rain/storm/snow/cloudy/mist
  assert.equal(resolveClearSkyFirefliesActive(true, 'clear', 'both', true), true);
  assert.equal(resolveClearSkyFirefliesActive(true, 'clear', 'bokeh', true), true);
  assert.equal(resolveClearSkyFirefliesActive(true, 'rain', 'both', true), false);
  assert.equal(resolveClearSkyFirefliesActive(true, 'storm', 'both', true), false);
  assert.equal(resolveClearSkyFirefliesActive(true, 'snow', 'both', true), false);
  assert.equal(resolveClearSkyFirefliesActive(true, 'cloudy', 'fireflies', true), false);
  assert.equal(resolveClearSkyFirefliesActive(true, 'mist', 'fireflies', true), false);
  assert.equal(resolveClearSkyFirefliesActive(true, 'clear', 'off', true), false);
  assert.equal(resolveClearSkyFirefliesActive(true, 'clear', 'both', false), false);
  assert.equal(resolveClearSkyFirefliesActive(false, 'rain', 'fireflies', true), false);
  assert.equal(resolveClearSkyFirefliesActive(false, 'clear', 'fireflies', true), true);

  // 3. Thunderstorm lightning strikes realistically with >= 10s minimum interval between strikes
  assert.equal(MIN_LIGHTNING_INTERVAL_SEC, 10);
  assert.equal(getStormLightningState(1.5, 0).active, false, 'No lightning when stormIntensity is 0');

  const strikes: { start: number; end: number; maxSegments: number }[] = [];
  let inStrike = false;
  let curStart = 0;
  let curMaxSegs = 0;

  for (let step = 0; step <= 2400; step++) {
    const t = Number((step * 0.05).toFixed(2));
    const st = getStormLightningState(t, 0.9);
    if (st.active) {
      if (!inStrike) {
        inStrike = true;
        curStart = t;
        curMaxSegs = st.segments.length;
      } else {
        curMaxSegs = Math.max(curMaxSegs, st.segments.length);
      }
    } else if (inStrike) {
      strikes.push({ start: curStart, end: t, maxSegments: curMaxSegs });
      inStrike = false;
    }
  }

  assert.ok(strikes.length >= 8, `Expected at least 8 thunderstorm strikes over 120s, got ${strikes.length}`);
  for (let i = 0; i < strikes.length; i++) {
    assert.ok(
      strikes[i].maxSegments >= 4,
      `Strike ${i} must have realistic forked trunk + branch segments (got ${strikes[i].maxSegments})`
    );
    if (i > 0) {
      const quietGap = strikes[i].start - strikes[i - 1].end;
      const startToStart = strikes[i].start - strikes[i - 1].start;
      assert.ok(
        quietGap >= 10.0,
        `Quiet interval between strike ${i - 1} (end ${strikes[i - 1].end}s) and strike ${i} (start ${strikes[i].start}s) must be >= 10s, got ${quietGap.toFixed(2)}s`
      );
      assert.ok(
        startToStart >= 10.0,
        `Start-to-start interval between strikes must be >= 10s, got ${startToStart.toFixed(2)}`
      );
    }
  }
});

test('Ambient Card: Cycle-based, countdown-driven Time Change Alerts (genuine-only, 20m/2m post-Active Namaz, 15m/1m x 5 pre-Athan, countdown expiry across all 5 prayers, zero daily repetition, prohibited periods & anti-overlap)', async () => {
  const {
    AMBIENT_NOTIFICATION_INTERVAL_SEC,
    AMBIENT_NOTIFICATION_DISPLAY_SEC,
    PRAYER_CHANGE_DISPLAY_SEC,
    PRAYER_CHANGE_INITIAL_DELAY_SEC,
    PRAYER_CHANGE_TOTAL_DURATION_SEC,
    PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC,
    PRAYER_CHANGE_POST_NAMAZ_INTERVAL_SEC,
    PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC,
    PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC,
    PRAYER_CHANGE_PRE_ATHAN_MAX_REPS,
    PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC,
    DEFAULT_PROHIBITED_PRAYER_TIMES,
    normalizeProhibitedPrayerTimes,
    updateProhibitedPeriodStart,
    updateProhibitedPeriodEnd,
    updateProhibitedPeriodDuration,
    detectPrayerTimeChanges: detectAmbientPrayerChanges,
    mergePrayerTimeChangeRecords,
    isPrayerChangeExpired,
    partitionPrayerChangesByExpiry,
    pruneExpiredPrayerChanges,
    getPrayerChangeCountdownSec,
    getActiveProhibitedPeriod,
    evaluateAmbientCardState,
  } = await import('./ambientCardLogic');

  assert.equal(AMBIENT_NOTIFICATION_INTERVAL_SEC, 60);
  assert.equal(AMBIENT_NOTIFICATION_DISPLAY_SEC, 12, 'Prohibited alert display duration must remain 12s');
  assert.equal(PRAYER_CHANGE_DISPLAY_SEC, 15, 'Time Change Alert Card display duration must be 15s');
  assert.equal(PRAYER_CHANGE_INITIAL_DELAY_SEC, 300, 'Time Change Alert Card initial delay must be 5 minutes (300s)');
  assert.equal(PRAYER_CHANGE_POST_NAMAZ_DURATION_SEC, 1200, 'Post-Active Namaz window constant kept intact (1200s)');
  assert.equal(PRAYER_CHANGE_TOTAL_DURATION_SEC, 1200);
  assert.equal(PRAYER_CHANGE_POST_NAMAZ_INTERVAL_SEC, 120, 'All-day Time Change Alert interval must be 2 minutes (120s)');
  assert.equal(PRAYER_CHANGE_PRE_ATHAN_LEAD_SEC, 900, 'Pre-Athan lead must be 15 minutes (900s)');
  assert.equal(PRAYER_CHANGE_PRE_ATHAN_INTERVAL_SEC, 60, 'Pre-Athan interval must be 1 minute (60s)');
  assert.equal(PRAYER_CHANGE_PRE_ATHAN_MAX_REPS, 5, 'Pre-Athan must stop after 5 repetitions');
  assert.equal(PRAYER_CHANGE_PRE_ATHAN_EXPIRY_COUNTDOWN_SEC, 645);

  // 1. Prohibited prayer time helpers & MasjidConfig round-trip persistence
  const baseCfg = clone(defaultConfig);
  const baseZawal = normalizeProhibitedPrayerTimes(baseCfg.prohibitedPrayerTimes).periods.zawal;
  const shiftedStart = updateProhibitedPeriodStart(baseZawal, '12:00');
  assert.equal(shiftedStart.startTime, '12:00');
  assert.equal(shiftedStart.durationMin, 15);
  assert.equal(shiftedStart.endTime, '12:15');

  const extendedEnd = updateProhibitedPeriodEnd(shiftedStart, '12:25');
  assert.equal(extendedEnd.endTime, '12:25');
  assert.equal(extendedEnd.durationMin, 25);

  const customDur = updateProhibitedPeriodDuration(extendedEnd, 20);
  assert.equal(customDur.durationMin, 20);
  assert.equal(customDur.endTime, '12:20');

  const editedCfg = clone(baseCfg);
  editedCfg.prohibitedPrayerTimes = normalizeProhibitedPrayerTimes(DEFAULT_PROHIBITED_PRAYER_TIMES);
  editedCfg.prohibitedPrayerTimes.periods.zawal = customDur;
  editedCfg.prohibitedPrayerTimes.periods.sunrise.enabled = false;

  const rawSchema = serializeConfigToRawSchema(editedCfg);
  const parsedBack = parseRawSchemaToConfig(rawSchema);
  assert.equal(parsedBack.prohibitedPrayerTimes?.periods.zawal.startTime, '12:00');
  assert.equal(parsedBack.prohibitedPrayerTimes?.periods.zawal.endTime, '12:20');
  assert.equal(parsedBack.prohibitedPrayerTimes?.periods.zawal.durationMin, 20);
  assert.equal(parsedBack.prohibitedPrayerTimes?.periods.sunrise.enabled, false);
  assert.notEqual(
    computeConfigContentSignature(baseCfg),
    computeConfigContentSignature(editedCfg),
    'Editing prohibited prayer times must update config content signature for immediate sync'
  );

  // 2. Genuine Prayer Time Change detection vs routine/automatic daily timetable updates
  const prayersPrev = clone(defaultConfig.prayers);
  // Predictable schedule: Fajr 05:00/05:15, Dhuhr 12:30/13:00, Asr 15:45/16:15, Maghrib 17:30/17:35, Isha 19:00/19:30
  prayersPrev[0] = { ...prayersPrev[0], en: 'FAJR', adhan: '05:00', jamaat: '05:15', auto: false };
  prayersPrev[1] = { ...prayersPrev[1], en: 'DHUHR', adhan: '12:30', jamaat: '13:00', auto: false };
  prayersPrev[2] = { ...prayersPrev[2], en: 'ASR', adhan: '15:45', jamaat: '16:15', auto: false };
  prayersPrev[3] = { ...prayersPrev[3], en: 'MAGHRIB', adhan: '17:30', jamaat: '17:35', auto: true, offset: 2, jo: 5 };
  prayersPrev[4] = { ...prayersPrev[4], en: 'ISHA', adhan: '19:00', jamaat: '19:30', auto: false };

  // 2a. Hydration (`isAutomaticUpdate: true`) and explicit opt-out (`ignoreAutoSyncedPrayers: true`) still produce ZERO alerts,
  //     while normal automatic sunset adjustments on auto-Maghrib DO trigger Time Alert records with updated times.
  const dailyAutoMaghribNext = clone(prayersPrev);
  dailyAutoMaghribNext[3].adhan = '17:31';
  dailyAutoMaghribNext[3].jamaat = '17:36';
  assert.equal(
    detectAmbientPrayerChanges(prayersPrev, dailyAutoMaghribNext, new Date(2026, 10, 26, 5, 30, 0), {
      isAutomaticUpdate: true,
    }).length,
    0,
    'Hydration updates (`isAutomaticUpdate: true`) must NOT trigger Time Change Alert'
  );
  assert.equal(
    detectAmbientPrayerChanges(prayersPrev, dailyAutoMaghribNext, new Date(2026, 10, 26, 5, 30, 0), {
      ignoreAutoSyncedPrayers: true,
      prevSunset: '17:28',
      nextSunset: '17:29',
    }).length,
    0,
    'Explicit `ignoreAutoSyncedPrayers: true` opt-out must skip unchanged auto-synced shifts'
  );
  const autoSunsetDetected = detectAmbientPrayerChanges(
    prayersPrev,
    dailyAutoMaghribNext,
    new Date(2026, 10, 26, 5, 30, 0),
    {
      isAutomaticUpdate: false,
      ignoreAutoSyncedPrayers: false,
      prevSunset: '17:28',
      nextSunset: '17:29',
    }
  );
  assert.equal(autoSunsetDetected.length, 2, 'Automatic sunset shift on auto-Maghrib must trigger Time Alert for Adhan and Jamaat');
  assert.equal(autoSunsetDetected[0].prayerKey, 'maghrib');
  assert.equal(autoSunsetDetected[0].field, 'adhan');
  assert.equal(autoSunsetDetected[0].oldTime, '17:30');
  assert.equal(autoSunsetDetected[0].newTime, '17:31');
  assert.equal(autoSunsetDetected[1].field, 'jamaat');
  assert.equal(autoSunsetDetected[1].oldTime, '17:35');
  assert.equal(autoSunsetDetected[1].newTime, '17:36');

  // If Maghrib later shifts automatically again while the Time Alert card is active, the card must show the latest live times
  const laterAutoMaghrib = clone(dailyAutoMaghribNext);
  laterAutoMaghrib[3].adhan = '17:33';
  laterAutoMaghrib[3].jamaat = '17:38';
  const liveSyncedEval = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 5, 30, 2),
    prayers: laterAutoMaghrib,
    prayerChanges: autoSunsetDetected,
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
  });
  assert.equal(liveSyncedEval.open, true);
  assert.equal(liveSyncedEval.prayerChange?.currentAdhanTime, '17:33');
  assert.equal(liveSyncedEval.prayerChange?.currentJamaatTime, '17:38');
  assert.deepEqual(liveSyncedEval.prayerChange?.adhanChange, { oldTime: '17:30', newTime: '17:33' });
  assert.deepEqual(liveSyncedEval.prayerChange?.jamaatChange, { oldTime: '17:35', newTime: '17:38' });

  // 2b. Genuine manual prayer time change (Maghrib Jama'at manually changed early morning at 05:30)
  const prayersNext = clone(prayersPrev);
  prayersNext[3].auto = false;
  prayersNext[3].jamaat = '17:40';
  const changedAt = new Date(2026, 10, 26, 5, 30, 0);
  const detected = detectAmbientPrayerChanges(prayersPrev, prayersNext, changedAt);
  assert.equal(detected.length, 1);
  assert.equal(detected[0].prayerKey, 'maghrib');
  assert.equal(detected[0].field, 'jamaat');
  assert.equal(detected[0].oldTime, '17:35');
  assert.equal(detected[0].newTime, '17:40');
  assert.equal(detected[0].source, 'manual');
  assert.ok(detected[0].signature, 'Genuine change record must include a stable expiry signature');

  const disabledProhibited = {
    ...normalizeProhibitedPrayerTimes(DEFAULT_PROHIBITED_PRAYER_TIMES),
    enabled: false,
  };

  // 3. All-Day 2-Minute Interval Display (both before and after Active Namaz, continuously all day until expiry):
  //    Change made at 05:30:00 -> displays throughout the day at 2-minute intervals (05:30, 05:32, ..., 06:00, ...)
  const morningSlotEval = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 6, 0, 2),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
  });
  assert.equal(morningSlotEval.open, true, 'Must display throughout the entire day on 2-minute intervals even before Active Namaz');
  assert.equal(morningSlotEval.kind, 'prayer_change');
  assert.equal(morningSlotEval.prayerChange?.remainingDisplaySec, 13);

  const morningGapEval = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 6, 1, 0),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
  });
  assert.equal(morningGapEval.open, false, 'Must stay closed between 2-minute intervals');
  assert.equal(morningGapEval.nextAppearanceInSec, 60, 'Next 2-minute appearance at 06:02 must be 60s away');

  // After Dhuhr Active Namaz finishes at 13:05:00 -> respects 5-min (300s) post-Namaz buffer, then displays 15s every 2 min (120s) all day
  const dhuhrFinishMs = new Date(2026, 10, 26, 13, 5, 0).getTime();

  // During initial 5-minute post-Namaz buffer (t = +0s .. +299s) -> MUST STAY HIDDEN with exact nextAppearanceInSec
  for (const [delaySec, expectedWait] of [
    [0, 300],
    [60, 240],
    [120, 180],
    [299, 1],
  ] as const) {
    const waitingEval = evaluateAmbientCardState({
      nowDate: new Date(dhuhrFinishMs + delaySec * 1000),
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: dhuhrFinishMs,
      isPriorityScreenActive: false,
    });
    assert.equal(
      waitingEval.open,
      false,
      `Time Change Alert Card must remain hidden during initial 5-minute delay (t=+${delaySec}s)`
    );
    assert.equal(
      waitingEval.nextAppearanceInSec,
      expectedWait,
      `At t=+${delaySec}s, nextAppearanceInSec must point directly to end of 5-minute delay (${expectedWait}s)`
    );
  }

  // t = +300s..+314s (5m00s..5m14s) -> OPEN for exactly 15s (cycle 0)
  const post0 = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + 300 * 1000),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(post0.open, true);
  assert.equal(post0.kind, 'prayer_change');
  assert.equal(post0.prayerChange?.triggerPhase, 'post_namaz');
  assert.equal(post0.prayerChange?.cycleIndex, 0);
  assert.equal(post0.prayerChange?.remainingDisplaySec, 15);

  const post14 = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + 314 * 1000),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(post14.open, true, 'Must stay open on the 15th second (t=+314s)');
  assert.equal(post14.prayerChange?.remainingDisplaySec, 1);

  // t = +315s..+419s -> CLOSED until the 2-minute (120s) interval arrives at t = +420s
  const post15 = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + 315 * 1000),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(post15.open, false, 'Must close right after 15 seconds (t=+315s)');
  assert.equal(post15.nextAppearanceInSec, 105, 'Next 2-minute appearance must be 105s away after 15s display');

  // t = +420s..+434s (7m00s..7m14s, +2 min after cycle 0) -> OPEN (cycle 1, 15s display)
  const post2m = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + 423 * 1000),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(post2m.open, true, 'At +2 min after first appearance (t=+423s), alert must OPEN (2-minute interval)');
  assert.equal(post2m.prayerChange?.cycleIndex, 1);
  assert.equal(post2m.prayerChange?.remainingDisplaySec, 12);

  // Continues throughout the entire day beyond the old 20-minute window (e.g., +25m and +125m after Dhuhr)!
  const post25m = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + (300 + 1200) * 1000),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(post25m.open, true, 'Must continue displaying at 2-minute intervals beyond 20 minutes');
  assert.equal(post25m.prayerChange?.cycleIndex, 10);

  const post2Hours = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + (300 + 7200) * 1000),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(post2Hours.open, true, 'Must continue displaying throughout the entire day at 2-minute intervals');
  assert.equal(post2Hours.prayerChange?.cycleIndex, 60);

  // 4. Rule 2 & Rule 3 — Pre-Athan Notifications (15 min before Athan, 1-min intervals, 5 reps max) & Countdown Expiry:
  //    Maghrib Athan is 17:30:00 -> Pre-Athan fires at 17:15, 17:16, 17:17, 17:18, 17:19 (5 reps),
  //    then stops automatically and expires via countdown at 17:19:12 (648s remaining, during Asr)!
  //    16 minutes before Athan (17:14:00 is an even 2-min all-day slot, NOT pre_athan; 17:14:30 is closed)
  const beforePreAthanEvenSlot = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 17, 14, 0),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
  });
  assert.notEqual(
    beforePreAthanEvenSlot.prayerChange?.triggerPhase,
    'pre_athan',
    'Pre-Athan must NOT fire before 15 minutes remaining'
  );
  assert.equal(
    evaluateAmbientCardState({
      nowDate: new Date(2026, 10, 26, 17, 14, 30),
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    }).open,
    false,
    'Pre-Athan must NOT fire at 15m30s remaining'
  );

  // Verify all 5 exact 1-minute repetitions (17:15, 17:16, 17:17, 17:18, 17:19), each visible for 15s (:00..:14)
  for (let rep = 0; rep < 5; rep++) {
    const repTime = new Date(2026, 10, 26, 17, 15 + rep, 2);
    const ev = evaluateAmbientCardState({
      nowDate: repTime,
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    });
    assert.equal(ev.open, true, `Pre-Athan repetition ${rep + 1} must be open at 17:${15 + rep}:02`);
    assert.equal(ev.kind, 'prayer_change');
    assert.equal(ev.prayerChange?.triggerPhase, 'pre_athan');
    assert.equal(ev.prayerChange?.cycleIndex, rep);
    assert.equal(ev.prayerChange?.repetitionNumber, rep + 1);
    assert.equal(ev.prayerChange?.maxRepetitions, 5);
    assert.equal(ev.prayerChange?.remainingDisplaySec, 13);

    // Final second of 15s display (:14s) must still be open
    const endOfDisplayEv = evaluateAmbientCardState({
      nowDate: new Date(2026, 10, 26, 17, 15 + rep, 14),
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    });
    assert.equal(endOfDisplayEv.open, true, `Pre-Athan rep ${rep + 1} must stay open at :14s (15s duration)`);
    assert.equal(endOfDisplayEv.prayerChange?.remainingDisplaySec, 1);

    // Mid-minute quiet gap (at :15s and :20s) must be closed
    const quietEv = evaluateAmbientCardState({
      nowDate: new Date(2026, 10, 26, 17, 15 + rep, 15),
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    });
    assert.equal(quietEv.open, false, `Pre-Athan gap after rep ${rep + 1} must be closed at :15s`);
  }

  // Immediately after 5th repetition finishes (17:19:15 -> countdownSec = 645s, still during Asr):
  // sequence stops automatically & record is expired via countdown!
  assert.equal(
    getPrayerChangeCountdownSec(detected[0], prayersNext, new Date(2026, 10, 26, 17, 19, 15)),
    645
  );
  assert.equal(
    isPrayerChangeExpired(detected[0], prayersNext, new Date(2026, 10, 26, 17, 19, 14)),
    false,
    'Still active on the final second of the 5th pre-Athan 15s repetition'
  );
  assert.equal(
    isPrayerChangeExpired(detected[0], prayersNext, new Date(2026, 10, 26, 17, 19, 15)),
    true,
    'Must expire via countdown right after 5th pre-Athan repetition completes (during Asr)'
  );
  // Zero 6th repetition at 17:20, 17:25, 17:30, or next day!
  for (const checkDate of [
    new Date(2026, 10, 26, 17, 20, 0),
    new Date(2026, 10, 26, 17, 25, 0),
    new Date(2026, 10, 26, 17, 30, 0),
    new Date(2026, 10, 26, 19, 40, 0),
    new Date(2026, 10, 27, 16, 25, 0),
    new Date(2026, 10, 27, 17, 15, 0),
  ]) {
    assert.equal(
      isPrayerChangeExpired(detected[0], prayersNext, checkDate),
      true,
      `Must stay expired at ${checkDate.toISOString()}`
    );
    assert.equal(
      evaluateAmbientCardState({
        nowDate: checkDate,
        prayers: prayersNext,
        prohibitedConfig: disabledProhibited,
        prayerChanges: detected,
        lastActiveNamazFinishedAtMs: checkDate.getTime() - 2000,
        isPriorityScreenActive: false,
      }).open,
      false,
      `Must never reactivate at ${checkDate.toISOString()}`
    );
  }

  // 5. Rule 1 & Rule 5 — User's exact Maghrib example AND uniform one-time cycle across ALL 5 daily prayers!
  //    Example: Maghrib time changed during Maghrib (Day 1 17:40) ->
  //    active during Day 1 Isha, Day 2 Fajr, Day 2 Dhuhr, Day 2 Asr -> expires during Day 2 Asr -> NEVER repeats Day 3!
  const maghribEveningChange = detectAmbientPrayerChanges(
    prayersPrev,
    prayersNext,
    new Date(2026, 10, 26, 17, 40, 0)
  );
  assert.equal(maghribEveningChange.length, 1);
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 26, 19, 45, 0)), false, 'Active during Day 1 Isha');
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 27, 5, 30, 0)), false, 'Active during Day 2 Fajr');
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 27, 13, 15, 0)), false, 'Active during Day 2 Dhuhr');
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 27, 16, 30, 0)), false, 'Active during Day 2 Asr');
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 27, 17, 15, 0)), false, 'Pre-Athan active during Day 2 Asr');
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 27, 17, 19, 15)), true, 'Expires during Day 2 Asr via countdown');
  assert.equal(isPrayerChangeExpired(maghribEveningChange[0], prayersNext, new Date(2026, 10, 28, 16, 30, 0)), true, 'NEVER repeats on Day 3');

  // Verify persisted expired signature blocks reactivation
  const { active: afterExpireActive, newlyExpired } = partitionPrayerChangesByExpiry(
    maghribEveningChange,
    prayersNext,
    new Date(2026, 10, 27, 17, 19, 15)
  );
  assert.equal(afterExpireActive.length, 0);
  assert.equal(newlyExpired.length, 1);
  assert.equal(newlyExpired[0].expired, true);
  const expiredSigs = new Set(newlyExpired.map((r) => r.signature!));
  assert.equal(
    detectAmbientPrayerChanges(prayersPrev, prayersNext, new Date(2026, 10, 26, 17, 40, 0), {
      expiredSignatures: expiredSigs,
    }).length,
    0,
    'Expired change signature must never reactivate for the same change'
  );

  // Verify one-time countdown expiry uniformly across ALL 5 prayers (Fajr, Dhuhr, Asr, Maghrib, Isha)
  const allChangedNext = clone(prayersPrev);
  allChangedNext[0].adhan = '05:02';
  allChangedNext[1].jamaat = '13:05';
  allChangedNext[2].jamaat = '16:20';
  allChangedNext[3].auto = false;
  allChangedNext[3].adhan = '17:32';
  allChangedNext[4].jamaat = '19:35';
  const earlyChanges = detectAmbientPrayerChanges(prayersPrev, allChangedNext, new Date(2026, 10, 26, 4, 0, 0));
  assert.equal(earlyChanges.length, 5);
  // At 04:30: all 5 still active (Fajr expires at 05:02 - 10m45s = 04:51:15)
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 26, 4, 30, 0)).length, 5);
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 26, 4, 51, 15)).length, 4, 'Fajr expired via countdown');
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 26, 12, 19, 15)).length, 3, 'Dhuhr expired via countdown');
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 26, 15, 34, 15)).length, 2, 'Asr expired via countdown');
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 26, 17, 21, 15)).length, 1, 'Maghrib expired via countdown');
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 26, 18, 49, 15)).length, 0, 'Isha expired via countdown');
  // Day +1: ALL 5 remain permanently expired (0 alerts!)
  assert.equal(pruneExpiredPrayerChanges(earlyChanges, allChangedNext, new Date(2026, 10, 27, 4, 30, 0)).length, 0, 'No daily repetition on Day +1');

  // 6. Prohibited Prayer Notification Scheduling (12s/60s continuously UNTIL period ends)
  const customProhibited = normalizeProhibitedPrayerTimes(DEFAULT_PROHIBITED_PRAYER_TIMES);
  customProhibited.periods.zawal = updateProhibitedPeriodDuration(
    updateProhibitedPeriodStart(customProhibited.periods.zawal, '11:50'),
    25 // 11:50 -> 12:15 (25 minutes)
  );
  assert.equal(getActiveProhibitedPeriod(customProhibited, 11 * 3600 + 49 * 60 + 59), null);
  assert.equal(
    evaluateAmbientCardState({
      nowDate: new Date(2026, 10, 26, 11, 50, 3),
      prayers: prayersNext,
      prohibitedConfig: customProhibited,
      prayerChanges: [],
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    }).kind,
    'prohibited'
  );
  assert.equal(
    evaluateAmbientCardState({
      nowDate: new Date(2026, 10, 26, 11, 50, 14),
      prayers: prayersNext,
      prohibitedConfig: customProhibited,
      prayerChanges: [],
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    }).open,
    false
  );
  const lateProhib = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 12, 14, 4),
    prayers: prayersNext,
    prohibitedConfig: customProhibited,
    prayerChanges: [],
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
  });
  assert.equal(lateProhib.open, true);
  assert.equal(lateProhib.kind, 'prohibited');
  assert.equal(lateProhib.prohibited?.period.key, 'zawal');
  assert.equal(
    evaluateAmbientCardState({
      nowDate: new Date(2026, 10, 26, 12, 15, 0),
      prayers: prayersNext,
      prohibitedConfig: customProhibited,
      prayerChanges: [],
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
    }).open,
    false,
    'Prohibited notification must stop strictly when the prohibited period ends'
  );

  const zawalDisabled = {
    ...customProhibited,
    periods: {
      ...customProhibited.periods,
      zawal: { ...customProhibited.periods.zawal, enabled: false },
    },
  };
  assert.equal(getActiveProhibitedPeriod(zawalDisabled, 11 * 3600 + 50 * 60 + 2), null);

  // 7. Priority & Anti-Overlap (Active Namaz suppresses Ambient Card; never overlaps prohibited + prayer_change)
  const suppressedByNamaz = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 11, 50, 2),
    prayers: prayersNext,
    prohibitedConfig: customProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: new Date(2026, 10, 26, 11, 50, 0).getTime(),
    isPriorityScreenActive: true,
  });
  assert.equal(suppressedByNamaz.open, false);
  assert.equal(suppressedByNamaz.suppressedByPriorityScreen, true);

  const overlapSlot = evaluateAmbientCardState({
    nowDate: new Date(2026, 10, 26, 11, 50, 2),
    prayers: prayersNext,
    prohibitedConfig: customProhibited,
    prayerChanges: detected,
    lastActiveNamazFinishedAtMs: new Date(2026, 10, 26, 11, 50, 0).getTime(),
    isPriorityScreenActive: false,
  });
  assert.equal(overlapSlot.open, true);
  assert.equal(overlapSlot.kind, 'prohibited');
  assert.equal(overlapSlot.prayerChange, null, 'Must never render both prohibited and prayer_change simultaneously');

  // Multiple prayer changes merge cleanly without duplicate entries for same prayer+field
  const merged = mergePrayerTimeChangeRecords(detected, [
    { ...detected[0], id: 'newer-maghrib-jamaat', newTime: '17:45', changedAtMs: changedAt.getTime() + 60_000 },
  ]);
  assert.equal(merged.length, 1);
  assert.equal(merged[0].newTime, '17:45');

  // 8. Timed manual preview counts down 15 -> 1 (auto-closes at 15s) for prayer_change, and 12 -> 1 (auto-closes at 12s) for prohibited
  const previewStartMs = new Date(2026, 10, 26, 14, 0, 0).getTime();
  for (const [kind, expectedDur] of [
    ['prayer_change', 15],
    ['prohibited', 12],
  ] as const) {
    const at0 = evaluateAmbientCardState({
      nowDate: new Date(previewStartMs),
      prayers: prayersNext,
      prohibitedConfig: customProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
      manualPreviewKind: kind,
      manualPreviewStartedAtMs: previewStartMs,
    });
    assert.equal(at0.open, true);
    assert.equal(
      kind === 'prayer_change' ? at0.prayerChange?.remainingDisplaySec : at0.prohibited?.remainingDisplaySec,
      expectedDur
    );

    const at5 = evaluateAmbientCardState({
      nowDate: new Date(previewStartMs + 5000),
      prayers: prayersNext,
      prohibitedConfig: customProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
      manualPreviewKind: kind,
      manualPreviewStartedAtMs: previewStartMs,
    });
    assert.equal(at5.open, true);
    assert.equal(
      kind === 'prayer_change' ? at5.prayerChange?.remainingDisplaySec : at5.prohibited?.remainingDisplaySec,
      expectedDur - 5
    );

    const atEnd = evaluateAmbientCardState({
      nowDate: new Date(previewStartMs + expectedDur * 1000),
      prayers: prayersNext,
      prohibitedConfig: customProhibited,
      prayerChanges: detected,
      lastActiveNamazFinishedAtMs: 0,
      isPriorityScreenActive: false,
      manualPreviewKind: kind,
      manualPreviewStartedAtMs: previewStartMs,
    });
    assert.equal(atEnd.open, false, `${kind} timed preview must auto-close at ${expectedDur}s`);
  }

  // 9. Combined Adhan + Jama'at change for the same prayer pairs both into one Time Alert (and default preview shows both)
  const bothChangedNext = clone(prayersPrev);
  bothChangedNext[3].auto = false;
  bothChangedNext[3].adhan = '17:34';
  bothChangedNext[3].jamaat = '17:42';
  const bothDetected = detectAmbientPrayerChanges(prayersPrev, bothChangedNext, changedAt);
  assert.equal(bothDetected.length, 2);
  const combinedEval = evaluateAmbientCardState({
    nowDate: new Date(dhuhrFinishMs + 302 * 1000),
    prayers: bothChangedNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: bothDetected,
    lastActiveNamazFinishedAtMs: dhuhrFinishMs,
    isPriorityScreenActive: false,
  });
  assert.equal(combinedEval.open, true);
  assert.equal(combinedEval.kind, 'prayer_change');
  assert.deepEqual(combinedEval.prayerChange?.adhanChange, { oldTime: '17:30', newTime: '17:34' });
  assert.deepEqual(combinedEval.prayerChange?.jamaatChange, { oldTime: '17:35', newTime: '17:42' });

  const defaultPreviewEval = evaluateAmbientCardState({
    nowDate: new Date(previewStartMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges: [],
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
    manualPreviewKind: 'prayer_change',
    manualPreviewStartedAtMs: previewStartMs,
  });
  assert.ok(defaultPreviewEval.prayerChange?.adhanChange, 'Default Time Alert preview must include Adhan time change');
  assert.ok(defaultPreviewEval.prayerChange?.jamaatChange, 'Default Time Alert preview must include Jamaat time change');
});

test('Unified AmbientCardTimerManager: 12s display, 2-min post-Namaz / 1-min pre-Athan cadence, synchronized open/close transitions, re-entry safety, priority suppression, and zero idle renders', async () => {
  const {
    AMBIENT_TIMER_CONFIG,
    AmbientCardTimerManager,
    computeIntervalCycleWindow,
  } = await import('./ambientTimerManager');
  const {
    DEFAULT_PROHIBITED_PRAYER_TIMES,
    detectPrayerTimeChanges: detectAmbientPrayerChanges,
  } = await import('./ambientCardLogic');

  // 1. Unified computeIntervalCycleWindow math: 12s prohibited / 15s prayer_change display, 5-min initial delay, 2-min post-Namaz / 1-min pre-Athan
  assert.equal(AMBIENT_TIMER_CONFIG.displayDurationSec, 12);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangeDisplayDurationSec, 15);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangeInitialDelaySec, 300);
  assert.equal(AMBIENT_TIMER_CONFIG.intervalSec, 60);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangePostNamazIntervalSec, 120);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangePostNamazDurationSec, 1200);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangePreAthanLeadSec, 900);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangePreAthanIntervalSec, 60);
  assert.equal(AMBIENT_TIMER_CONFIG.prayerChangePreAthanMaxReps, 5);

  const w0 = computeIntervalCycleWindow(0, { intervalSec: 120, totalDurationSec: 1200, repeat: true });
  assert.equal(w0.isActive, true);
  assert.equal(w0.cycleIndex, 0);
  assert.equal(w0.remainingDisplaySec, 12);
  assert.equal(w0.nextAppearanceInSec, 0);

  const w11 = computeIntervalCycleWindow(11, { intervalSec: 120, totalDurationSec: 1200, repeat: true });
  assert.equal(w11.isActive, true);
  assert.equal(w11.remainingDisplaySec, 1);

  const w12 = computeIntervalCycleWindow(12, { intervalSec: 120, totalDurationSec: 1200, repeat: true });
  assert.equal(w12.isActive, false);
  assert.equal(w12.isExpired, false);
  assert.equal(w12.remainingDisplaySec, 0);
  assert.equal(w12.nextAppearanceInSec, 108, 'At t=12s, next 2-minute appearance must be 108s away');

  const w120 = computeIntervalCycleWindow(120, { intervalSec: 120, totalDurationSec: 1200, repeat: true });
  assert.equal(w120.isActive, true);
  assert.equal(w120.cycleIndex, 1);
  assert.equal(w120.remainingDisplaySec, 12);

  // Last 5 seconds of a prohibited window clamp remainingDisplaySec to remainingTotalSec
  const wClamped = computeIntervalCycleWindow(120, { totalDurationSec: 125, repeat: true });
  assert.equal(wClamped.isActive, true);
  assert.equal(wClamped.remainingDisplaySec, 5);

  const wExpired = computeIntervalCycleWindow(1200, { intervalSec: 120, totalDurationSec: 1200, repeat: true });
  assert.equal(wExpired.isActive, false);
  assert.equal(wExpired.isExpired, true);
  assert.equal(wExpired.nextAppearanceInSec, null);

  // Deterministic fake scheduler (clock + setTimeout + rAF)
  let virtualNowMs = new Date(2026, 10, 26, 14, 0, 0).getTime();
  let nextHandleId = 1;
  const timeouts = new Map<number, { runAtMs: number; cb: () => void }>();
  const rafs = new Map<number, () => void>();

  const scheduler = {
    now: () => virtualNowMs,
    setTimeout: (cb: () => void, delayMs: number) => {
      const id = nextHandleId++;
      timeouts.set(id, { runAtMs: virtualNowMs + Math.max(0, delayMs), cb });
      return id;
    },
    clearTimeout: (handle: unknown) => {
      timeouts.delete(handle as number);
    },
    requestAnimationFrame: (cb: () => void) => {
      const id = nextHandleId++;
      rafs.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (handle: unknown) => {
      rafs.delete(handle as number);
    },
  };

  const flushRafFrame = () => {
    const entries = Array.from(rafs.entries());
    rafs.clear();
    for (const [, cb] of entries) cb();
  };

  const advanceTimeMs = (ms: number) => {
    const target = virtualNowMs + ms;
    while (true) {
      let soonestId: number | null = null;
      let soonestAt = Infinity;
      for (const [id, item] of timeouts.entries()) {
        if (item.runAtMs <= target && item.runAtMs < soonestAt) {
          soonestAt = item.runAtMs;
          soonestId = id;
        }
      }
      if (soonestId === null) break;
      const item = timeouts.get(soonestId)!;
      timeouts.delete(soonestId);
      virtualNowMs = item.runAtMs;
      item.cb();
    }
    virtualNowMs = target;
  };

  const prayersPrev = [
    { en: 'Fajr', name: 'फ़ज्र', adhan: '05:00', jamaat: '05:30', on: true },
    { en: 'Dhuhr', name: 'ज़ोहर', adhan: '13:00', jamaat: '13:15', on: true },
    { en: 'Asr', name: 'अस्र', adhan: '15:35', jamaat: '15:50', on: true },
    { en: 'Maghrib', name: 'मग़रिब', adhan: '17:30', jamaat: '17:35', on: true },
    { en: 'Isha', name: 'इशा', adhan: '19:00', jamaat: '19:15', on: true },
  ];
  const prayersNext = clone(prayersPrev);
  prayersNext[3].adhan = '17:34';
  prayersNext[3].jamaat = '17:40';

  const disabledProhibited = {
    ...DEFAULT_PROHIBITED_PRAYER_TIMES,
    enabled: false,
  };
  const changeDate = new Date(2026, 10, 26, 13, 0, 0);
  const prayerChanges = detectAmbientPrayerChanges(prayersPrev, prayersNext, changeDate);
  const activeNamazFinishedAtMs = new Date(2026, 10, 26, 14, 0, 0).getTime();

  const manager = new AmbientCardTimerManager({
    scheduler,
    enableAutoTick: false,
  });

  let emitCount = 0;
  const unsub = manager.subscribe(() => {
    emitCount += 1;
  });

  // 2. Initial 5-minute delay emits ZERO renders while staying hidden, then opens at t=+300s (15s display)
  const emitsBeforeInitialDelay = emitCount;
  for (let s = 0; s <= 295; s += 5) {
    virtualNowMs = activeNamazFinishedAtMs + s * 1000;
    manager.syncContext({
      nowDate: new Date(virtualNowMs),
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges,
      lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
      isPriorityScreenActive: false,
    });
  }
  assert.equal(manager.getSnapshot().phase, 'hidden', 'Must stay hidden throughout the 5-minute initial delay');
  assert.equal(emitCount, emitsBeforeInitialDelay, '5-minute initial delay must emit ZERO subscriber updates');

  // Synchronized opening transition at t=+300s: hidden -> entering -> (2 rAFs) -> open
  virtualNowMs = activeNamazFinishedAtMs + 300_000;
  manager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: false,
  });

  let snap = manager.getSnapshot();
  assert.equal(snap.phase, 'entering', 'Must enter in entering phase so closed transform paints before expanding');
  assert.equal(snap.isMounted, true);
  assert.equal(snap.isStageOpen, false);
  assert.equal(snap.remainingDisplaySec, 15);
  assert.equal(snap.displayProgress, 1);

  flushRafFrame();
  assert.equal(manager.getSnapshot().phase, 'entering', 'Second frame still pending');
  flushRafFrame();
  snap = manager.getSnapshot();
  assert.equal(snap.phase, 'open', 'Must promote smoothly to open after enter frames');
  assert.equal(snap.isStageOpen, true);
  assert.equal(snap.rightPanelMode, 'next_prayer');

  // 3. Synchronized 5-second right-panel flip while open (no separate component setInterval)
  virtualNowMs += 5000;
  manager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: false,
  });
  snap = manager.getSnapshot();
  assert.equal(snap.remainingDisplaySec, 10);
  assert.equal(snap.rightPanelMode, 'jumuah', 'Right panel flips cleanly at 5s driven by unified manager');

  // 4. At t=315s (+15s after delay): transitions to 'closing' while preserving renderedEvaluation, then unmounts after 1240ms
  virtualNowMs = activeNamazFinishedAtMs + 315_000;
  manager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: false,
  });
  snap = manager.getSnapshot();
  assert.equal(snap.phase, 'closing');
  assert.equal(snap.isMounted, true, 'Must stay mounted during 1150ms shrink-to-center closing animation');
  assert.equal(snap.isStageOpen, false);
  assert.equal(snap.renderedEvaluation.kind, 'prayer_change', 'Must preserve alert content while closing');

  // Still closing at +1100ms
  advanceTimeMs(1100);
  assert.equal(manager.getSnapshot().phase, 'closing');
  assert.equal(manager.getSnapshot().isMounted, true);

  // Unmounts cleanly once 1240ms (1150ms CSS + 90ms buffer) completes
  advanceTimeMs(150);
  assert.equal(manager.getSnapshot().phase, 'hidden');
  assert.equal(manager.getSnapshot().isMounted, false);

  // 5. UI Thread Responsiveness: idle ticks during the 105s wait between 2-minute intervals emit ZERO renders!
  const emitsBeforeIdle = emitCount;
  for (let s = 318; s <= 417; s += 3) {
    virtualNowMs = activeNamazFinishedAtMs + s * 1000;
    manager.syncContext({
      nowDate: new Date(virtualNowMs),
      prayers: prayersNext,
      prohibitedConfig: disabledProhibited,
      prayerChanges,
      lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
      isPriorityScreenActive: false,
    });
  }
  assert.equal(emitCount, emitsBeforeIdle, 'Idle seconds between 2-minute intervals must emit ZERO subscriber updates');

  // 6. At t=420s (5m delay + 2-minute all-day interval): re-opens cleanly for cycle 1 (15s display)
  virtualNowMs = activeNamazFinishedAtMs + 420_000;
  manager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: false,
  });
  assert.equal(manager.getSnapshot().phase, 'entering');
  assert.equal(manager.getSnapshot().cycleIndex, 1);
  assert.equal(manager.getSnapshot().remainingDisplaySec, 15);
  flushRafFrame();
  flushRafFrame();
  assert.equal(manager.getSnapshot().phase, 'open');

  // 7. Re-entry during 'closing' cancels pending unmount timer cleanly
  virtualNowMs = activeNamazFinishedAtMs + 435_000;
  manager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: false,
  });
  assert.equal(manager.getSnapshot().phase, 'closing');
  advanceTimeMs(500);
  manager.startPreview('prohibited', virtualNowMs);
  assert.equal(manager.getSnapshot().phase, 'open', 'Reopening during closing must resume directly into open');
  assert.equal(manager.getSnapshot().renderedEvaluation.kind, 'prohibited');
  // Advance past the cancelled old unmount timer — must NOT unmount!
  advanceTimeMs(900);
  assert.equal(manager.getSnapshot().phase, 'open', 'Cancelled unmount timer must never unmount reopened card');

  // 8. Priority screen activation immediately suppresses and clears active preview
  manager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: true,
  });
  assert.equal(manager.getSnapshot().phase, 'closing');
  assert.equal(manager.getSnapshot().previewKind, 'none');
  advanceTimeMs(1300);
  assert.equal(manager.getSnapshot().phase, 'hidden');

  // 9. Adaptive auto-tick mode sleeps directly across 5-minute delay, displays 15s, and cleans up on dispose()
  const autoManager = new AmbientCardTimerManager({
    scheduler,
    enableAutoTick: true,
  });
  virtualNowMs = activeNamazFinishedAtMs;
  autoManager.syncContext({
    nowDate: new Date(virtualNowMs),
    prayers: prayersNext,
    prohibitedConfig: disabledProhibited,
    prayerChanges,
    lastActiveNamazFinishedAtMs: activeNamazFinishedAtMs,
    isPriorityScreenActive: false,
  });
  assert.equal(autoManager.getSnapshot().phase, 'hidden', 'Auto-tick must wait 5 minutes before opening');
  advanceTimeMs(299_000);
  assert.equal(autoManager.getSnapshot().phase, 'hidden', 'Auto-tick must still be hidden at 4m59s');
  advanceTimeMs(1_000);
  assert.equal(autoManager.getSnapshot().phase, 'entering', 'Auto-tick must wake cleanly at 5m00s');
  flushRafFrame();
  flushRafFrame();
  assert.equal(autoManager.getSnapshot().phase, 'open');
  assert.equal(autoManager.getSnapshot().remainingDisplaySec, 15);
  advanceTimeMs(14_000);
  assert.equal(autoManager.getSnapshot().phase, 'open', 'Auto-tick must stay open at 14s');
  advanceTimeMs(1_000);
  assert.equal(autoManager.getSnapshot().phase, 'closing', 'Auto-tick must close automatically after 15s');
  advanceTimeMs(1_300);
  assert.equal(autoManager.getSnapshot().phase, 'hidden');

  unsub();
  manager.dispose();
  autoManager.dispose();
  assert.equal(timeouts.size, 0, 'dispose() must cancel every pending setTimeout');
  assert.equal(rafs.size, 0, 'dispose() must cancel every pending requestAnimationFrame');
});

test('Weather-Based Animation Rules: clear-sky-only fireflies, <=12°C auto-snowfall, single exclusive animation, and non-overlapping smooth transitions', async () => {
  const {
    SNOWFALL_TEMP_THRESHOLD_C,
    WEATHER_POLL_INTERVAL_MS,
    isSnowfallTemperature,
    resolveSingleWeatherAnimation,
    WeatherAnimationTransitionController,
  } = await import('./weatherAnimationLogic');
  const { WEATHER_ATMOSPHERE_PRESETS } = await import('../components/MasjidThemePack');
  const { resolveEffectiveWeatherCondition, DEFAULT_TV_THEME_OPTIONS } = await import('./tvThemes');

  assert.equal(SNOWFALL_TEMP_THRESHOLD_C, 12);
  assert.equal(WEATHER_POLL_INTERVAL_MS, 5 * 60 * 1000);

  // 1. Firefly effect enabled ONLY on clear sky (>12°C), strictly OFF on rain/storm/snow/cloudy/mist
  const clearWarm = resolveSingleWeatherAnimation({
    weatherEffectsEnabled: true,
    weatherConditionMode: 'auto',
    liveWeatherCode: 0,
    temperatureCelsius: 13,
    particleStyle: 'fireflies',
    enableDust: true,
  });
  assert.equal(clearWarm.resolvedCondition, 'clear');
  assert.equal(clearWarm.activeAnimation, 'fireflies');
  assert.equal(clearWarm.isFirefliesActive, true);
  assert.equal(clearWarm.isSnowfallActive, false);
  assert.equal(clearWarm.activeAnimationCount, 1);

  for (const [code, expected] of [
    [61, 'rain'],
    [95, 'storm'],
    [73, 'snow'],
    [3, 'cloudy'],
    [45, 'mist'],
  ] as const) {
    const res = resolveSingleWeatherAnimation({
      weatherEffectsEnabled: true,
      weatherConditionMode: 'auto',
      liveWeatherCode: code,
      temperatureCelsius: 20,
      particleStyle: 'fireflies',
      enableDust: true,
    });
    assert.equal(res.resolvedCondition, expected);
    assert.equal(res.activeAnimation, expected);
    assert.equal(res.isFirefliesActive, false, `Fireflies must be strictly OFF during ${expected}`);
    assert.equal(res.activeAnimationCount, 1, 'Strictly one animation may run at a time');
  }

  // 2. Snowfall effect automatically activates whenever temperature reaches 12°C or below
  assert.equal(isSnowfallTemperature(15), false);
  assert.equal(isSnowfallTemperature(14), false);
  assert.equal(isSnowfallTemperature(13), false);
  assert.equal(isSnowfallTemperature(12.1), false);
  assert.equal(isSnowfallTemperature(12), true);
  assert.equal(isSnowfallTemperature(11), true);
  assert.equal(isSnowfallTemperature(10.5), true);
  assert.equal(isSnowfallTemperature(0), true);
  assert.equal(isSnowfallTemperature(-5), true);

  assert.equal(resolveEffectiveWeatherCondition(DEFAULT_TV_THEME_OPTIONS, 0, 14), 'clear');
  assert.equal(resolveEffectiveWeatherCondition(DEFAULT_TV_THEME_OPTIONS, 0, 13), 'clear');
  assert.equal(resolveEffectiveWeatherCondition(DEFAULT_TV_THEME_OPTIONS, 0, 12.1), 'clear');
  assert.equal(resolveEffectiveWeatherCondition(DEFAULT_TV_THEME_OPTIONS, 0, 12), 'snow');
  assert.equal(resolveEffectiveWeatherCondition(DEFAULT_TV_THEME_OPTIONS, 61, 10), 'snow');

  const coldClear = resolveSingleWeatherAnimation({
    weatherEffectsEnabled: true,
    weatherConditionMode: 'auto',
    liveWeatherCode: 0, // clear sky WMO code, but 12°C!
    temperatureCelsius: 12,
    particleStyle: 'fireflies',
    enableDust: true,
  });
  assert.equal(coldClear.resolvedCondition, 'snow');
  assert.equal(coldClear.activeAnimation, 'snow');
  assert.equal(coldClear.isSnowfallActive, true);
  assert.equal(coldClear.isFirefliesActive, false, 'Fireflies must turn off when <=12°C activates snowfall');
  assert.equal(coldClear.triggeredByColdTemperature, true);
  assert.equal(coldClear.activeAnimationCount, 1);

  const coldRain = resolveSingleWeatherAnimation({
    weatherEffectsEnabled: true,
    weatherConditionMode: 'auto',
    liveWeatherCode: 61, // rain code + 12°C -> strictly snowfall only, no rain+snow overlap
    temperatureCelsius: 12,
    particleStyle: 'both',
    enableDust: true,
  });
  assert.equal(coldRain.activeAnimation, 'snow');
  assert.equal(coldRain.isSnowfallActive, true);
  assert.equal(coldRain.activeAnimationCount, 1);

  // 3. WEATHER_ATMOSPHERE_PRESETS contain zero overlapping secondary mist/starlight effects
  assert.equal(WEATHER_ATMOSPHERE_PRESETS.clear.starlightBoost, 0);
  assert.equal(WEATHER_ATMOSPHERE_PRESETS.cloudy.mistIntensity, 0);
  assert.equal(WEATHER_ATMOSPHERE_PRESETS.rain.mistIntensity, 0);
  assert.equal(WEATHER_ATMOSPHERE_PRESETS.storm.mistIntensity, 0);
  assert.equal(WEATHER_ATMOSPHERE_PRESETS.snow.mistIntensity, 0);
  assert.equal(WEATHER_ATMOSPHERE_PRESETS.snow.starlightBoost, 0);

  // 4. Sequential Fade-Out -> Atomic Swap -> Fade-In Transition Controller prevents overlap & unnecessary interruptions
  let nowMs = 0;
  let nextId = 1;
  const timers = new Map<number, { runAt: number; cb: () => void }>();
  const rafs = new Map<number, () => void>();
  const scheduler = {
    setTimeout: (cb: () => void, delayMs: number) => {
      const id = nextId++;
      timers.set(id, { runAt: nowMs + Math.max(0, delayMs), cb });
      return id;
    },
    clearTimeout: (h: unknown) => { timers.delete(h as number); },
    requestAnimationFrame: (cb: () => void) => {
      const id = nextId++;
      rafs.set(id, cb);
      return id;
    },
    cancelAnimationFrame: (h: unknown) => { rafs.delete(h as number); },
  };
  const flushRaf = () => {
    const list = Array.from(rafs.values());
    rafs.clear();
    for (const cb of list) cb();
  };
  const advanceMs = (ms: number) => {
    const end = nowMs + ms;
    while (true) {
      let id: number | null = null;
      let soonest = Infinity;
      for (const [k, v] of timers.entries()) {
        if (v.runAt <= end && v.runAt < soonest) { soonest = v.runAt; id = k; }
      }
      if (id === null) break;
      const item = timers.get(id)!;
      timers.delete(id);
      nowMs = item.runAt;
      item.cb();
    }
    nowMs = end;
  };

  const ctrl = new WeatherAnimationTransitionController('fireflies', {
    fadeOutMs: 280,
    fadeInMs: 360,
    scheduler,
  });
  let updates = 0;
  const unsubCtrl = ctrl.subscribe(() => { updates += 1; });

  // Identical poll tick does NOT interrupt or re-emit
  ctrl.setTarget('fireflies');
  assert.equal(updates, 0, 'Same weather condition must not interrupt running animation');
  assert.equal(ctrl.getSnapshot().displayedAnimation, 'fireflies');
  assert.equal(ctrl.getSnapshot().opacity, 1);

  // Switch fireflies -> snow (e.g. temperature drops to 11°C)
  ctrl.setTarget('snow');
  assert.equal(ctrl.getSnapshot().phase, 'fading-out');
  assert.equal(ctrl.getSnapshot().displayedAnimation, 'fireflies', 'Only outgoing fireflies render while fading out');
  assert.equal(ctrl.getSnapshot().opacity, 0);

  // Halfway through fade-out: still only fireflies (no overlap!)
  advanceMs(150);
  assert.equal(ctrl.getSnapshot().displayedAnimation, 'fireflies');

  // Fade-out completes -> atomic swap to snow at opacity 0 -> rAF reveals opacity 1 -> steady
  advanceMs(140);
  assert.equal(ctrl.getSnapshot().displayedAnimation, 'snow');
  assert.equal(ctrl.getSnapshot().phase, 'fading-in');
  assert.equal(ctrl.getSnapshot().opacity, 0);

  flushRaf();
  assert.equal(ctrl.getSnapshot().displayedAnimation, 'snow');
  assert.equal(ctrl.getSnapshot().opacity, 1);

  advanceMs(360);
  assert.equal(ctrl.getSnapshot().phase, 'steady');
  assert.equal(ctrl.getSnapshot().displayedAnimation, 'snow');

  unsubCtrl();
  ctrl.dispose();
  assert.equal(timers.size, 0);
  assert.equal(rafs.size, 0);
});

test('TV Splash Screen uses silent, watermark-free 60fps video intro with smooth pull-back framing and removes previous static splash', async () => {
  const fs = await import('fs');
  const { execFileSync } = await import('child_process');
  const {
    DEFAULT_SPLASH_FRAMING_CONFIG,
    resolveSplashFramingPhase,
  } = await import('./splashFramingLogic');

  // Verify framing pull-back state machine
  assert.equal(resolveSplashFramingPhase(0), 'intro');
  assert.equal(resolveSplashFramingPhase(4.8), 'intro');
  assert.equal(resolveSplashFramingPhase(Number.NaN), 'intro');
  assert.equal(resolveSplashFramingPhase(DEFAULT_SPLASH_FRAMING_CONFIG.pullbackStartSec), 'settled');
  assert.equal(resolveSplashFramingPhase(7.5), 'settled');
  assert.equal(
    DEFAULT_SPLASH_FRAMING_CONFIG.settledScale,
    1,
    'Settled scale must remain full-bleed 1.0 edge-to-edge so no dark/black rectangular box appears around the animation'
  );
  assert.equal(
    DEFAULT_SPLASH_FRAMING_CONFIG.settledTranslateYPx,
    0,
    'Settled vertical translate must stay 0 to avoid exposing top/bottom stage edges'
  );

  const splashVideoPath = 'public/assets/splash-intro.mp4';
  assert.equal(fs.existsSync(splashVideoPath), true, 'Processed splash-intro.mp4 must exist');
  const stats = fs.statSync(splashVideoPath);
  assert.equal(stats.size > 100_000, true, 'Processed splash-intro.mp4 must be a valid non-empty MP4');

  // Verify via ffprobe that the processed MP4 has 0 audio streams and 1 smooth 60fps H.264 video stream with readable ending hold
  const probeRaw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'format=duration:stream=codec_type,codec_name,width,height,r_frame_rate', '-of', 'json', splashVideoPath],
    { encoding: 'utf8' }
  );
  const probe = JSON.parse(probeRaw) as {
    format?: { duration?: string };
    streams: Array<{ codec_type: string; codec_name: string; width?: number; height?: number; r_frame_rate?: string }>;
  };
  const audioStreams = probe.streams.filter(s => s.codec_type === 'audio');
  const videoStreams = probe.streams.filter(s => s.codec_type === 'video');
  assert.equal(audioStreams.length, 0, 'Splash video must have zero audio streams');
  assert.equal(videoStreams.length, 1, 'Splash video must have exactly one video stream');
  assert.equal(videoStreams[0].codec_name, 'h264');
  assert.equal(videoStreams[0].width, 1280);
  assert.equal(videoStreams[0].height, 720);
  assert.equal(videoStreams[0].r_frame_rate, '60/1', 'Splash video must be smoothed to 60fps');
  assert.equal(Number(probe.format?.duration || 0) >= 8.8, true, 'Splash video must hold final settled text long enough to read comfortably');

  // Verify TvSimulator replaced the old static splash with the silent video splash + pull-back framing
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.equal(tvSrc.includes('src="./assets/splash-intro.mp4"'), true, 'TvSimulator must render splash-intro.mp4');
  assert.equal(tvSrc.includes('data-testid="tv-splash-video"'), true, 'TvSimulator must expose tv-splash-video testid');
  assert.equal(tvSrc.includes('tv-splash-video-layer'), true, 'TvSimulator must use smooth splash video transition class');
  assert.equal(tvSrc.includes('tv-splash-video-settled'), true, 'TvSimulator must apply smooth settled pull-back class');
  assert.equal(tvSrc.includes('resolveSplashFramingPhase'), true, 'TvSimulator must drive pull-back via resolveSplashFramingPhase');
  assert.equal(tvSrc.includes('video.muted = true;'), true, 'TvSimulator must enforce muted playback on video ref');
  assert.equal(tvSrc.includes('video.volume = 0;'), true, 'TvSimulator must enforce zero volume on video ref');
  assert.equal(tvSrc.includes('alt="Splash Background"'), false, 'Old static Splash Background image must be removed from TvSimulator');
  assert.equal(tvSrc.includes('Preparing prayer times…'), false, 'Old Preparing prayer times text must be removed from TvSimulator');
  assert.equal(tvSrc.includes('splashAnimPhase'), false, 'Old splashAnimPhase state must be removed from TvSimulator');

  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  assert.equal(cssSrc.includes('.tv-splash-video-layer'), true, 'index.css must define .tv-splash-video-layer smooth transition');
  assert.equal(cssSrc.includes('.tv-splash-video-stage'), true, 'index.css must define seamless emerald .tv-splash-video-stage backdrop');
  assert.equal(cssSrc.includes('.tv-splash-video-settled'), true, 'index.css must define .tv-splash-video-settled reduced-scale framing');
});

test('Bottom scrolling ticker uses smooth 60Hz-aligned pixel velocity, exact sub-pixel loop measurement, and seamless phase preservation', async () => {
  const fs = await import('fs');
  const {
    getMarqueePixelsPerSec,
    computeSmoothMarqueeTiming,
    computeSeamlessProgressMs,
    shouldRestartMarqueeAnimation,
    splitMarqueeHalves,
  } = await import('./marqueeScrollLogic');

  // Velocity scales monotonically and aligns default speed 5 to 60 px/sec (1.00 px/frame at 60Hz)
  assert.equal(getMarqueePixelsPerSec(1), 28);
  assert.equal(getMarqueePixelsPerSec(5), 60);
  assert.equal(getMarqueePixelsPerSec(10), 100);
  assert.ok(getMarqueePixelsPerSec(1) < getMarqueePixelsPerSec(5));
  assert.ok(getMarqueePixelsPerSec(5) < getMarqueePixelsPerSec(10));

  // Exact pixel timing computes clean sub-pixel shift and linear duration
  const timing = computeSmoothMarqueeTiming(1200.5, 5, 20);
  assert.equal(timing.shiftPx, 1200.5);
  assert.equal(timing.pxPerSec, 60);
  assert.equal(timing.durationMs, Math.round((1200.5 / 60) * 1000));

  // Invalid / zero width falls back safely without NaN or 0ms spin
  const fallbackTiming = computeSmoothMarqueeTiming(0, 5, 18);
  assert.equal(fallbackTiming.shiftPx, 0);
  assert.equal(fallbackTiming.durationMs, 18000);

  // Seamless phase preservation keeps exact relative progress across font/width updates
  assert.equal(computeSeamlessProgressMs(5000, 20000, 24000), 6000);
  assert.equal(computeSeamlessProgressMs(25000, 20000, 24000), 6000);
  assert.equal(computeSeamlessProgressMs(null, 20000, 24000), 0);

  // Restart guard suppresses redundant cancel/recreate hitches when measurements match
  assert.equal(shouldRestartMarqueeAnimation(1200, 20000, 1200.3, 20005, true), false);
  assert.equal(shouldRestartMarqueeAnimation(1200, 20000, 1202.0, 20033, true), true);
  assert.equal(shouldRestartMarqueeAnimation(1200, 20000, 1200, 20000, false), true);

  // Symmetric half splitting preserves identical halves
  const split = splitMarqueeHalves(['a', 'a', 'a', 'a']);
  assert.deepEqual(split.firstHalf, ['a', 'a']);
  assert.deepEqual(split.secondHalf, ['a', 'a']);

  // Verify TvSimulator & index.css wiring
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.equal(tvSrc.includes('computeSmoothMarqueeTiming'), true, 'TvSimulator must use computeSmoothMarqueeTiming');
  assert.equal(tvSrc.includes('computeSeamlessProgressMs'), true, 'TvSimulator must preserve marquee phase seamlessly');
  assert.equal(tvSrc.includes('shouldRestartMarqueeAnimation'), true, 'TvSimulator must guard against redundant marquee animation restarts');
  assert.equal(tvSrc.includes('trackEl.animate('), true, 'TvSimulator must drive marquee on GPU compositor via Web Animations API');
  assert.equal(tvSrc.includes('tv-marquee-viewport'), true, 'TvSimulator must isolate marquee viewport with soft edge mask');
  assert.equal(tvSrc.includes('data-testid="tv-marquee-track"'), true, 'TvSimulator must expose tv-marquee-track testid');

  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  assert.equal(cssSrc.includes('.tv-marquee-viewport'), true, 'index.css must define .tv-marquee-viewport');
  assert.equal(cssSrc.includes('.tv-marquee-track'), true, 'index.css must define .tv-marquee-track');
  assert.equal(cssSrc.includes('text-rendering: optimizeSpeed'), true, 'index.css must enable optimizeSpeed for GPU glyph atlas caching on Android TV');
  const vpStart = cssSrc.indexOf('.tv-marquee-viewport');
  const vpEnd = cssSrc.indexOf('.tv-marquee-track');
  const vpCss = cssSrc.slice(vpStart, vpEnd);
  assert.equal(vpCss.includes('mask-image'), false, '.tv-marquee-viewport must avoid per-frame mask-image alpha blitting');
});

test('Smart AI Voice Assistant validates Hindi/Hinglish prayer time commands, requires confirmation, preserves unrelated settings, supports undo, and wires Android TV remote mic & Gemini routes safely', async () => {
  const fs = await import('fs');
  const {
    normalizePrayerKey,
    resolveContextualPrayerTime24,
    shiftPrayerTime24,
    buildProposedPrayerChanges,
    applyVoicePrayerChanges,
    revertVoicePrayerChanges,
    detectConfirmationIntent,
    buildVoiceSuccessReply,
    loadVoiceChangeHistory,
    saveVoiceChangeHistory,
  } = await import('./voiceAssistantLogic');

  // 1. Hindi, Hinglish, Urdu-inflected & English prayer normalization
  assert.equal(normalizePrayerKey('Fajr'), 'fajr');
  assert.equal(normalizePrayerKey('फ़ज्र'), 'fajr');
  assert.equal(normalizePrayerKey('Zohar'), 'zuhr');
  assert.equal(normalizePrayerKey('Dhuhr'), 'zuhr');
  assert.equal(normalizePrayerKey('अस्र'), 'asr');
  assert.equal(normalizePrayerKey('मग़रिब'), 'maghrib');
  assert.equal(normalizePrayerKey('Esha'), 'isha');
  assert.equal(normalizePrayerKey('sabhi'), 'all');
  assert.equal(normalizePrayerKey('सभी'), 'all');
  assert.equal(normalizePrayerKey('unknown_word'), null);

  // 2. Contextual AM/PM resolution and sensible prayer window enforcement
  assert.deepEqual(resolveContextualPrayerTime24('5:15', 'fajr', 'unspecified'), { time24: '05:15' });
  assert.deepEqual(resolveContextualPrayerTime24('1:30', 'zuhr', 'unspecified'), { time24: '13:30' });
  assert.deepEqual(resolveContextualPrayerTime24('11:45', 'zuhr', 'unspecified'), { time24: '11:45' });
  assert.deepEqual(resolveContextualPrayerTime24('7:00', 'maghrib', 'unspecified'), { time24: '19:00' });
  assert.equal(resolveContextualPrayerTime24('10:00', 'fajr', 'PM').time24, null, 'Fajr at 10 PM must be rejected');

  // 3. Relative minute shifting with ±120 min and prayer window safety limits
  assert.deepEqual(shiftPrayerTime24('16:30', 10, 'asr'), { time24: '16:40' });
  assert.deepEqual(shiftPrayerTime24('20:15', -15, 'isha'), { time24: '20:00' });
  assert.equal(shiftPrayerTime24('05:00', 180, 'fajr').time24, null, 'Shift > 120 minutes must be rejected');

  // 4. Proposal building: single fixed time, all-prayers shift, and Jamaat-before-Adhan warning
  const cfg = clone(defaultConfig);
  cfg.prayers[0].adhan = '05:00';
  cfg.prayers[0].jamaat = '05:30';
  cfg.prayers[1].adhan = '12:30';
  cfg.prayers[1].jamaat = '13:15';
  cfg.prayers[2].adhan = '16:30';
  cfg.prayers[2].jamaat = '16:45';
  cfg.prayers[3].adhan = '18:20';
  cfg.prayers[3].jamaat = '18:25';
  cfg.prayers[4].adhan = '19:45';
  cfg.prayers[4].jamaat = '20:00';
  cfg.annText = 'Unrelated announcement must stay intact';
  cfg.hijriOffset = -1;

  const fajrFixed = buildProposedPrayerChanges(cfg.prayers, [
    { prayer: 'fajr', field: 'jamaat', mode: 'set_fixed', time: '5:45', meridiem: 'unspecified' },
  ]);
  assert.equal(fajrFixed.changes.length, 1);
  assert.equal(fajrFixed.changes[0].oldTime24, '05:30');
  assert.equal(fajrFixed.changes[0].newTime24, '05:45');
  assert.equal(fajrFixed.changes[0].newTime12, '05:45 AM');
  assert.equal(fajrFixed.safetyWarning, undefined);

  const allShift = buildProposedPrayerChanges(cfg.prayers, [
    { prayer: 'all', field: 'jamaat', mode: 'shift_minutes', deltaMinutes: 5 },
  ]);
  assert.equal(allShift.changes.length, 5, 'All-prayers command must generate 5 validated prayer changes');
  assert.equal(allShift.changes[0].newTime24, '05:35');
  assert.equal(allShift.changes[4].newTime24, '20:05');

  const unsafeOrder = buildProposedPrayerChanges(cfg.prayers, [
    { prayer: 'fajr', field: 'jamaat', mode: 'set_fixed', time: '4:45', meridiem: 'AM' },
  ]);
  assert.equal(unsafeOrder.changes.length, 1);
  assert.ok(unsafeOrder.safetyWarning?.includes('se pehle ho rahi hai'), 'Must surface safety warning when Jamaat < Adhan');

  // 5. Non-destructive application & exact Undo reversion
  const appliedCfg = applyVoicePrayerChanges(cfg, fajrFixed.changes);
  assert.equal(appliedCfg.prayers[0].jamaat, '05:45');
  assert.equal(appliedCfg.prayers[0].adhan, '05:00');
  assert.equal(appliedCfg.prayers[0].offset, 45, 'Fajr Jamaat offset must stay synchronized with new gap');
  assert.equal(appliedCfg.annText, cfg.annText, 'Unrelated settings must never be modified');
  assert.equal(appliedCfg.hijriOffset, cfg.hijriOffset, 'Hijri offset must remain preserved');
  assert.equal(cfg.prayers[0].jamaat, '05:30', 'Original config object must not be mutated in place');

  const historyEntry = {
    id: 'vh-1',
    timestampIso: new Date().toISOString(),
    utterance: 'Fajr ki jamaat 5:45 kar do',
    summary: 'Fajr Jamaat: 05:30 AM → 05:45 AM',
    changes: fajrFixed.changes,
    undone: false,
  };
  const revertedCfg = revertVoicePrayerChanges(appliedCfg, historyEntry);
  assert.equal(revertedCfg.prayers[0].jamaat, '05:30', 'Undo must restore previous prayer time exactly');
  assert.equal(revertedCfg.prayers[0].offset, 30, 'Undo must restore previous Jamaat offset');

  // 6. Hindi / Hinglish / English confirmation & cancellation detection
  assert.equal(detectConfirmationIntent('Haan'), 'confirm');
  assert.equal(detectConfirmationIntent('जी हाँ'), 'confirm');
  assert.equal(detectConfirmationIntent('Haan kar do'), 'confirm');
  assert.equal(detectConfirmationIntent('Yes'), 'confirm');
  assert.equal(detectConfirmationIntent('Nahi cancel karo'), 'cancel');
  assert.equal(detectConfirmationIntent('रद्द करो'), 'cancel');
  assert.equal(detectConfirmationIntent('Asr ka time 4:45 kar do'), null);

  assert.ok(buildVoiceSuccessReply(fajrFixed.changes, 'hinglish').includes('05:45 AM'));
  assert.ok(buildVoiceSuccessReply(fajrFixed.changes, 'hi').includes('फ़ज्र'));

  // 7. Scoped history persistence (with mock storage)
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  const store = new Map<string, string>();
  const mockLs = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
  };
  g.localStorage = mockLs;
  g.window = { localStorage: mockLs, location: { search: '' } };
  try {
    saveVoiceChangeHistory([historyEntry]);
    const loaded = loadVoiceChangeHistory();
    assert.equal(loaded.length, 1);
    assert.equal(loaded[0].changes[0].newTime24, '05:45');
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }

  // 8. Verify server-side Gemini routes, Android TV remote mic hooks, and UI safety guardrails
  const serverSrc = fs.readFileSync('server.ts', 'utf8');
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  const overlaySrc = fs.readFileSync('src/components/VoiceAssistantOverlay.tsx', 'utf8');
  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  const metaSrc = fs.readFileSync('metadata.json', 'utf8');

  assert.equal(serverSrc.includes("app.post('/api/ai/voice-command'"), true);
  assert.equal(serverSrc.includes("app.post('/api/ai/voice-transcribe'"), true);
  assert.equal(serverSrc.includes("app.post('/api/ai/voice-tts'"), true);
  assert.equal(serverSrc.includes("'gemini-3.5-transcribe'"), true);
  assert.equal(serverSrc.includes("'gemini-3.8-flash-lite-tts'"), true);
  assert.equal(overlaySrc.includes('@google/genai'), false, 'Client VoiceAssistantOverlay must never import @google/genai');
  assert.equal(overlaySrc.includes('tv-voice-confirm-card'), true, 'VoiceAssistantOverlay must render mandatory confirmation card');
  assert.equal(overlaySrc.includes('tv-voice-confirm-btn'), true);
  assert.equal(overlaySrc.includes('tv-voice-cancel-btn'), true);
  assert.equal(overlaySrc.includes('tv-voice-history-btn'), true);
  assert.equal(tvSrc.includes('VoiceAssistantOverlay'), true);
  assert.equal(tvSrc.includes('keyCode === 231'), true, 'TvSimulator must bind Android TV KEYCODE_VOICE_ASSIST (231)');
  assert.equal(tvSrc.includes('keyCode === 84'), true, 'TvSimulator must bind Android TV KEYCODE_SEARCH (84)');
  assert.equal(tvSrc.includes('data-testid="tv-open-voice-assistant-btn"'), true);
  assert.equal(cssSrc.includes('.tv-voice-wave-bar'), true);
  assert.equal(metaSrc.includes('"microphone"'), true, 'metadata.json must request microphone permission');
});

test('Countdown Clock & Active Namaz pages avoid nested backdrop-filter over tv-countdown-blur-overlay across all themes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const tvSimSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );
  const themePackSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'),
    'utf8'
  );

  // 1. Single full-screen blur overlay remains intact for Countdown / Active Namaz
  assert.ok(
    tvSimSrc.includes('data-testid="tv-countdown-blur-overlay"') &&
      tvSimSrc.includes('backdropFilter: blurValue'),
    'tv-countdown-blur-overlay must remain the single backdrop-filter layer'
  );

  // 1b. Classic Dust bg-countdown.jpg and bg-namaz.jpg apply direct Gaussian blur + overscan scale
  // and tv-canvas-stage avoids backfaceVisibility: hidden so Android TV WebView never drops blur
  const stageIdx = tvSimSrc.indexOf('data-testid="tv-canvas-stage"');
  const stageSlice = tvSimSrc.slice(stageIdx, stageIdx + 950);
  assert.equal(
    stageSlice.includes("backfaceVisibility: 'hidden'"),
    false,
    'tv-canvas-stage must not set backfaceVisibility: hidden (breaks backdrop-filter blur on Android TV WebView)'
  );
  const cdBgIdx = tvSimSrc.indexOf('alt="Countdown Clock Background"');
  const nmBgIdx = tvSimSrc.indexOf('alt="Active Namaz Background"');
  assert.ok(
    tvSimSrc.slice(cdBgIdx, cdBgIdx + 420).includes("filter: 'blur(10px) saturate(130%)'"),
    'Classic Dust bg-countdown.jpg must apply guaranteed Gaussian blur filter'
  );
  assert.ok(
    tvSimSrc.slice(nmBgIdx, nmBgIdx + 420).includes("filter: 'blur(10px) saturate(130%)'"),
    'Classic Dust bg-namaz.jpg must apply guaranteed Gaussian blur filter'
  );

  // 2. Countdown page (both Theme Pack and Classic Gold Dust) must contain ZERO nested backdrop-filter declarations
  const cdStart = tvSimSrc.indexOf('data-testid="tv-countdown-page"');
  const activeStart = tvSimSrc.indexOf('data-testid="tv-active-namaz-page"');
  const ramadanStart = tvSimSrc.indexOf('<RamadanActiveScreen');
  assert.ok(cdStart > 0 && activeStart > cdStart && ramadanStart > activeStart, 'Screen markers must exist in order');

  const countdownSlice = tvSimSrc.slice(cdStart, activeStart);
  const activeNamazSlice = tvSimSrc.slice(activeStart, ramadanStart);

  assert.equal(
    /backdropFilter|WebkitBackdropFilter|backdrop-blur/.test(countdownSlice),
    false,
    'tv-countdown-page must never stack nested backdrop-filter over tv-countdown-blur-overlay (causes Android Chromium/Brave scaled clip-rect artifacts)'
  );
  // Masjid Horizon Dynamic explicitly turns OFF tv-countdown-blur-overlay on Active Namaz so its single-layer card frost never nests over tv-countdown-blur-overlay
  assert.ok(
    tvSimSrc.includes(': isMasjidHorizonActive') &&
      tvSimSrc.includes('? isCountdownScreen || isRamadanActiveScreen || isSehriBgActive || isIftarBgActive'),
    'Masjid Horizon Dynamic must disable tv-countdown-blur-overlay on Active Namaz so card glass blur is strictly single-layer'
  );
  const activeNamazWithoutHorizonSingleLayer = activeNamazSlice.replace(
    /backdropFilter:\s*'blur\(8px\) saturate\(150%\)',\s*WebkitBackdropFilter:\s*'blur\(8px\) saturate\(150%\)',/,
    ''
  );
  assert.equal(
    /backdropFilter|WebkitBackdropFilter|backdrop-blur/.test(activeNamazWithoutHorizonSingleLayer),
    false,
    'tv-active-namaz-page must never stack nested backdrop-filter over tv-countdown-blur-overlay'
  );

  // 3. MasjidThemePack CountdownClockPage & ActiveNamazPage must match with zero nested backdrop-filter
  const packCdStart = themePackSrc.indexOf('export function CountdownClockPage(');
  const packEnd = themePackSrc.indexOf('export interface ExportedAmbientReminderItem');
  assert.ok(packCdStart > 0 && packEnd > packCdStart, 'MasjidThemePack special pages slice must exist');
  const packSpecialSlice = themePackSrc.slice(packCdStart, packEnd);
  assert.equal(
    /backdropFilter|WebkitBackdropFilter|backdrop-blur/.test(packSpecialSlice),
    false,
    'MasjidThemePack CountdownClockPage and ActiveNamazPage must not use nested backdrop-filter'
  );
});

test('Presentation Mode pure logic handles slide normalization, ordering, deck removal, clock formatting, and legacy PPT records', async () => {
  const {
    normalizePresentationConfig,
    sanitizePresentationMeta,
    getVisiblePresentationSlides,
    movePresentationSlide,
    replacePresentationSlide,
    removePresentationSlide,
    removePresentationDeck,
    getNextPresentationSlideIndex,
    formatDigitalClockParts,
    parsePptBinaryRecords,
  } = await import('./presentation');

  // 1. Meta sanitization clamps interval and falls back cleanly on invalid values
  const meta = sanitizePresentationMeta({
    intervalSeconds: 2,
    transition: 'invalid',
    fitMode: 'cover',
    paused: true,
    loop: false,
    activeDeckId: '  deck-a  ',
    currentSlideIndex: -5,
  });
  assert.equal(meta.intervalSeconds, 4);
  assert.equal(meta.transition, 'fade');
  assert.equal(meta.fitMode, 'cover');
  assert.equal(meta.paused, true);
  assert.equal(meta.loop, false);
  assert.equal(meta.activeDeckId, 'deck-a');
  assert.equal(meta.currentSlideIndex, 0);

  // 2. Normalization builds missing deck summaries and drops invalid slides
  const cfg = normalizePresentationConfig({
    intervalSeconds: 15,
    transition: 'zoom',
    slides: [
      { id: 's1', deckId: 'd1', deckName: 'Deck One', title: 'Slide 1', imageDataUrl: 'data:image/png;base64,AAA', enabled: true },
      { id: 'bad', deckId: 'd1', deckName: 'Deck One', title: 'Empty', imageDataUrl: '' },
      { id: 's2', deckId: 'd1', deckName: 'Deck One', title: 'Slide 2', imageDataUrl: 'data:image/png;base64,BBB', enabled: false },
      { id: 's3', deckId: 'd2', deckName: 'Deck Two', title: 'Slide 3', imageDataUrl: 'data:image/png;base64,CCC', enabled: true },
    ],
  });
  assert.equal(cfg.slides.length, 3);
  assert.equal(cfg.decks.length, 2);
  assert.equal(getVisiblePresentationSlides(cfg).map((s) => s.id).join(','), 's1,s3');

  // 3. Reorder, replace, slide removal, and deck removal
  const moved = movePresentationSlide(cfg.slides, 's3', 'up');
  assert.deepEqual(moved.map((s) => s.id), ['s1', 's3', 's2']);

  const replaced = replacePresentationSlide(cfg.slides, 's2', {
    ...cfg.slides[0],
    id: 'new-id',
    title: 'Replacement',
    enabled: true,
  });
  const replacedS2 = replaced.find((s) => s.id === 's2');
  assert.equal(replacedS2?.title, 'Replacement');
  assert.equal(replacedS2?.enabled, false, 'replacePresentationSlide preserves existing enabled state');

  const afterRemoveSlide = removePresentationSlide(cfg, 's3');
  assert.equal(afterRemoveSlide.decks.length, 1);
  assert.equal(afterRemoveSlide.decks[0].id, 'd1');

  const afterRemoveDeck = removePresentationDeck({ ...cfg, activeDeckId: 'd1' }, 'd1');
  assert.equal(afterRemoveDeck.activeDeckId, null);
  assert.deepEqual(afterRemoveDeck.slides.map((s) => s.id), ['s3']);

  // 4. Slide index wrapping vs clamped non-looping
  assert.equal(getNextPresentationSlideIndex(2, 3, 1, true), 0);
  assert.equal(getNextPresentationSlideIndex(0, 3, -1, true), 2);
  assert.equal(getNextPresentationSlideIndex(2, 3, 1, false), 2);
  assert.equal(getNextPresentationSlideIndex(0, 3, -1, false), 0);

  // 5. Digital clock formatting
  assert.deepEqual(formatDigitalClockParts(new Date(2026, 10, 27, 0, 5)), { digits: '12:05', period: 'AM' });
  assert.deepEqual(formatDigitalClockParts(new Date(2026, 10, 27, 13, 42)), { digits: '01:42', period: 'PM' });

  // 6. Legacy .ppt binary extractor reads UTF-16LE TextCharsAtom, ASCII TextBytesAtom, and PNG streams
  const text16 = 'Jumuah Khutbah';
  const rec16Len = text16.length * 2;
  const text8 = 'Silence mobile phones';
  const rec8Len = text8.length;
  const fakePng = Uint8Array.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x00,
    0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  const buf = new Uint8Array(8 + rec16Len + 8 + rec8Len + 2 + fakePng.length);
  const dv = new DataView(buf.buffer);
  let off = 0;
  dv.setUint16(off, 0, true);
  dv.setUint16(off + 2, 0x0fa0, true);
  dv.setUint32(off + 4, rec16Len, true);
  off += 8;
  for (let i = 0; i < text16.length; i++) {
    dv.setUint16(off + i * 2, text16.charCodeAt(i), true);
  }
  off += rec16Len;
  dv.setUint16(off, 0, true);
  dv.setUint16(off + 2, 0x0fa8, true);
  dv.setUint32(off + 4, rec8Len, true);
  off += 8;
  for (let i = 0; i < text8.length; i++) {
    buf[off + i] = text8.charCodeAt(i);
  }
  off += rec8Len + 2;
  buf.set(fakePng, off);

  const extracted = parsePptBinaryRecords(buf);
  assert.equal(extracted.textBlocks.includes('Jumuah Khutbah'), true);
  assert.equal(extracted.textBlocks.includes('Silence mobile phones'), true);
  assert.equal(extracted.images.length, 1);
  assert.equal(extracted.images[0].mimeType, 'image/png');
});

test('Presentation Mode persists in MasjidConfig schema, removes ALL background animations in TvSimulator, and hardens server asset routes', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    defaultConfig,
    clone,
    serializeConfigToRawSchema,
    parseRawSchemaToConfig,
    hasConfigChangedSinceLastSave,
  } = await import('./prayerLogic');

  // 1. MasjidConfig round-trips bgMode='presentation' and presentationMeta
  const cfg = clone(defaultConfig);
  cfg.bgMode = 'presentation';
  cfg.presentationMeta = {
    intervalSeconds: 15,
    transition: 'slide',
    fitMode: 'cover',
    paused: false,
    loop: true,
    activeDeckId: 'deck-1',
    currentSlideIndex: 2,
    updatedAt: 1730000000000,
  };
  const serialized = serializeConfigToRawSchema(cfg);
  const parsedCompact = parseRawSchemaToConfig(serialized);
  assert.equal(parsedCompact.bgMode, 'presentation');
  assert.equal(parsedCompact.presentationMeta?.intervalSeconds, 15);
  assert.equal(parsedCompact.presentationMeta?.transition, 'slide');

  const parsedFull = parseRawSchemaToConfig(cfg);
  assert.equal(parsedFull.bgMode, 'presentation');
  assert.equal(parsedFull.presentationMeta?.fitMode, 'cover');

  // 2. TvSimulator strictly removes ALL background animations when Presentation Mode is active
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.ok(tvSrc.includes('const isPresentationModeActive = config.bgMode === \'presentation\';'));
  assert.ok(tvSrc.includes('const allowBackgroundAnimations = !isPresentationModeActive;'));
  assert.ok(tvSrc.includes('data-tv-presentation={isPresentationModeActive ? \'active\' : \'inactive\'}'));
  assert.ok(tvSrc.includes('data-tv-bg-animations={allowBackgroundAnimations ? \'enabled\' : \'disabled\'}'));
  assert.ok(tvSrc.includes('data-testid="tv-presentation-static-backdrop"'));

  // Every animation mount point must be gated by allowBackgroundAnimations
  const weatherLayerIdx = tvSrc.indexOf('data-testid="tv-active-weather-layer"');
  assert.ok(weatherLayerIdx > 0 && tvSrc.slice(weatherLayerIdx - 220, weatherLayerIdx).includes('allowBackgroundAnimations'));
  const backDustIdx = tvSrc.indexOf('<DustCanvas layer="back"');
  assert.ok(backDustIdx > 0 && tvSrc.slice(backDustIdx - 240, backDustIdx).includes('allowBackgroundAnimations'));
  const frontWeatherCommentIdx = tvSrc.indexOf('Subtle Foreground Precipitation Depth Layer');
  assert.ok(frontWeatherCommentIdx > 0 && tvSrc.slice(frontWeatherCommentIdx, frontWeatherCommentIdx + 240).includes('allowBackgroundAnimations'));
  const frontDustIdx = tvSrc.indexOf('<DustCanvas\n              layer="front"');
  assert.ok(frontDustIdx > 0 && tvSrc.slice(frontDustIdx - 240, frontDustIdx).includes('allowBackgroundAnimations'));

  // 3. Hardened presentation routes inside self-contained server.ts: path confinement, raster-only allowlist (no SVG XSS), nosniff
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  const presStart = serverSrc.indexOf('const registerPresentationRoutes =');
  assert.ok(presStart > 0, 'server.ts must define self-contained registerPresentationRoutes');
  const routeSlice = serverSrc.slice(presStart, presStart + 5200);
  assert.ok(routeSlice.includes('startsWith(`${ASSETS_DIR}${path.sep}`)'));
  assert.equal(routeSlice.includes('svg+xml'), false, 'Server presentation asset route must not write raw SVG files');
  assert.ok(routeSlice.includes('X-Content-Type-Options'));
  assert.ok(routeSlice.includes("express.json({ limit: '25mb' })"));

  // 4. Regression: activating Presentation Mode changes config content signature, survives Firestore REST sanitization, and is not clobbered on TvSimulator mount
  const cfgAuto = clone(defaultConfig);
  cfgAuto.bgMode = 'auto';
  const cfgPres = clone(defaultConfig);
  cfgPres.bgMode = 'presentation';
  assert.equal(hasConfigChangedSinceLastSave(cfgAuto, cfgPres), true, 'Toggling bgMode must change content signature');
  const prayerLogicSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/prayerLogic.ts'), 'utf8');
  const appSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/App.tsx'), 'utf8');
  assert.ok(prayerLogicSrc.includes('export function getLocalConfigUpdatedAt'));
  assert.ok(tvSrc.includes('getLocalConfigUpdatedAt(activeMasjidId)'));
  assert.ok(appSrc.includes("activeTab === 'presentation'"));

  // 5. PresentationView displays the Sehri & Iftar card instead of the Prayer Start/End Time card
  const presViewSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/PresentationView.tsx'), 'utf8');
  assert.ok(presViewSrc.includes('data-testid="presentation-sehri-iftar-card"'));
  assert.ok(presViewSrc.includes('data-testid="presentation-sehri-end-time"'));
  assert.ok(presViewSrc.includes('data-testid="presentation-iftar-time"'));
  assert.equal(presViewSrc.includes('presentation-active-window'), false, 'Prayer start/end card must be removed from PresentationView');
  assert.equal(presViewSrc.includes('solarWindow'), false, 'solarWindow prop must be removed from PresentationView');
  assert.ok(tvSrc.includes('sehriIftar={dailySehriIftar}'));
});

test('Smooth 60fps Lag-Free Animations: zero 32ms judder, batched rain strokes, sprite-cached mist/snow, zero shadowBlur stalls, and GPU-composited CSS transitions', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const packSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'), 'utf8');
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const presSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/PresentationView.tsx'), 'utf8');
  const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');

  // 1. MasjidThemePack: memoized sky/overlays, pre-rendered mist & snow sprites, batched rain, zero storm shadowBlur, no 32ms judder
  assert.ok(packSrc.includes('export const FireflyParticleOverlay = React.memo('));
  assert.ok(packSrc.includes('export const WeatherAtmosphereOverlay = React.memo('));
  assert.ok(packSrc.includes('export const MosqueSkyBackground = React.memo('));
  assert.equal(packSrc.includes('now - lastDraw < 32'), false, 'Must not use 32ms frame-skip threshold that causes 60Hz stutter');
  assert.ok(packSrc.includes('const mistSprite = document.createElement(\'canvas\')'));
  assert.ok(packSrc.includes('const snowSpriteBank = buildSnowflakeSpriteBank('));
  assert.ok(packSrc.includes('Batched 3-bucket stroke pass'));
  assert.equal(packSrc.includes('ctx.shadowBlur = pass.blur'), false, 'Storm lightning must not use slow per-frame ctx.shadowBlur');

  // 2. DustCanvas: native 60fps without 32ms judder or per-frame small.slice() GC churn
  const dustBlock = tvSrc.slice(tvSrc.indexOf('const DustCanvas = React.memo('), tvSrc.indexOf('const DEFAULT_CLOCK_PALETTE'));
  assert.equal(dustBlock.includes('time - lastDrawTime < 32'), false, 'DustCanvas must run at native smooth 60fps');
  assert.equal(dustBlock.includes('small.slice('), false, 'DustCanvas must not allocate new arrays via small.slice() every frame');
  assert.ok(dustBlock.includes("contain: 'strict'"));

  // 3. PresentationView: GPU scaleX progress bar instead of layout-thrashing width animation
  assert.ok(presSrc.includes('transform: scaleX(0)'));
  assert.ok(presSrc.includes('transform: scaleX(1)'));
  assert.equal(presSrc.includes('from { width: 0%; }'), false, 'Presentation progress bar must animate GPU transform instead of width');

  // 4. index.css: zero main-thread box-shadow / border-radius animations
  const dotBlinkBlock = cssSrc.slice(cssSrc.indexOf('@keyframes jamaatDotBlink'), cssSrc.indexOf('@keyframes jamaatHaloPulse'));
  assert.equal(dotBlinkBlock.includes('box-shadow'), false, 'jamaatDotBlink must animate opacity/transform only, not box-shadow');
  const ambientStageBlock = cssSrc.slice(cssSrc.indexOf('.tv-ambient-stage {'), cssSrc.indexOf('.tv-middle-row-cards'));
  assert.equal(ambientStageBlock.includes('border-radius 580ms'), false, 'tv-ambient-stage must not animate border-radius');
  assert.equal(ambientStageBlock.includes('border-radius 1150ms'), false, 'tv-ambient-stage-closed must not animate border-radius');
});

test('Mobile App Admin Presentation Mode: PPT/PPTX & image uploads, full playback/fit/transition/deck/slide controls, live TV sync, and Android APK asset URL resolution', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    resolvePresentationApiBase,
    resolvePresentationAssetUrl,
  } = await import('./presentationStorage');

  // 1. Pure URL resolution logic for same-origin web, custom sync URLs, and file:// Android APKs
  assert.equal(
    resolvePresentationApiBase('', { protocol: 'https:' }),
    '',
    'Same-origin web should use relative /api/presentations'
  );
  assert.equal(
    resolvePresentationApiBase('https://masjid.example.com/api/config', { protocol: 'https:' }),
    'https://masjid.example.com',
    'Custom sync URL must strip /api/config suffix cleanly'
  );
  const apkBase = resolvePresentationApiBase('', { protocol: 'file:' });
  assert.ok(apkBase.startsWith('https://'), 'Standalone file:// Android APK must resolve to Cloud Sync origin');

  assert.equal(
    resolvePresentationAssetUrl('/api/presentations/assets/slide_1.png', '', { protocol: 'https:' }),
    '/api/presentations/assets/slide_1.png',
    'Same-origin web keeps relative asset path'
  );
  assert.equal(
    resolvePresentationAssetUrl('/api/presentations/assets/slide_1.png', 'https://masjid.example.com/api/config', { protocol: 'https:' }),
    'https://masjid.example.com/api/presentations/assets/slide_1.png',
    'Cross-origin custom sync resolves full asset URL'
  );
  assert.equal(
    resolvePresentationAssetUrl('/api/presentations/assets/slide_1.png', '', { protocol: 'file:' }),
    `${apkBase}/api/presentations/assets/slide_1.png`,
    'file:// APK resolves full Cloud Sync asset URL'
  );
  assert.equal(
    resolvePresentationAssetUrl('data:image/png;base64,abc', '', { protocol: 'file:' }),
    'data:image/png;base64,abc',
    'Inline data URLs remain untouched'
  );

  // 2. MobileSettingsWeb exposes Presentation Mode in ONE place only (bottom admin tab 'presentation', not duplicated in left drawer)
  const mobileSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobileSettingsWeb.tsx'), 'utf8');
  assert.ok(mobileSrc.includes("id: 'presentation'"), 'MOBILE_TABS must include presentation tab');
  assert.ok(mobileSrc.includes('MobilePresentationPanel'), 'MobileSettingsWeb must render MobilePresentationPanel');
  assert.equal(mobileSrc.includes('data-testid="menu-item-presentation-mode"'), false, 'Presentation Mode must NOT be duplicated in left navigation drawer');
  assert.ok(mobileSrc.includes('handleSyncPresentationToTv'), 'MobileSettingsWeb must wire live presentation sync callback');
  assert.ok(mobileSrc.includes('grid-cols-7'), 'Bottom navigation must accommodate all 7 admin tabs cleanly');

  // 3. MobilePresentationPanel provides PPT/PPTX + any-image uploads and all necessary Presentation Mode controls
  const panelSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MobilePresentationPanel.tsx'), 'utf8');
  assert.ok(panelSrc.includes('accept="*/*"'), 'Primary upload input must accept */* so OS pickers never grey out valid image or PPT formats');
  assert.ok(panelSrc.includes('accept="image/*"'), 'Gallery upload input must accept image/*');
  assert.ok(panelSrc.includes('data-testid="mobile-upload-ppt-btn"'));
  assert.ok(panelSrc.includes('data-testid="mobile-upload-image-btn"'));
  assert.ok(panelSrc.includes('data-testid="mobile-toggle-presentation-mode-btn"'));
  assert.ok(panelSrc.includes('data-testid="mobile-pres-prev-btn"'));
  assert.ok(panelSrc.includes('data-testid="mobile-pres-pause-btn"'));
  assert.ok(panelSrc.includes('data-testid="mobile-pres-next-btn"'));
  assert.ok(panelSrc.includes('data-testid="mobile-pres-loop-btn"'));
  assert.ok(panelSrc.includes('mobile-pres-interval-'));
  assert.ok(panelSrc.includes('mobile-pres-transition-'));
  assert.ok(panelSrc.includes('mobile-pres-fit-'));
  assert.ok(panelSrc.includes('movePresentationSlide'));
  assert.ok(panelSrc.includes('replacePresentationSlide'));
  assert.ok(panelSrc.includes('removePresentationSlide'));
  assert.ok(panelSrc.includes('removePresentationDeck'));
  assert.equal(panelSrc.includes('window.confirm'), false, 'Must use inline confirmation instead of window.confirm');
  assert.equal(panelSrc.includes('window.alert'), false, 'Must never call window.alert');

  // 4. TvSimulator reacts live to remote Mobile Admin presentationMeta changes and slide uploads
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.ok(tvSrc.includes('lastAppliedRemotePresTsRef'), 'TvSimulator must track and apply remote Mobile Admin presentationMeta updates');
  assert.ok(tvSrc.includes('meta.currentSlideIndex'), 'TvSimulator must mirror remote Prev/Next slide jumps from Mobile Admin');
});

test('Interlocking Circular Bezel Center Clock & Connected Countdown Wing applies uniformly across all themes while leaving other cards unchanged', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.ok(tvSrc.includes('data-testid="tv-center-clock-card"'));
  assert.ok(tvSrc.includes('data-testid="tv-center-clock-bezel"'));
  assert.ok(tvSrc.includes('data-testid="tv-center-countdown-wing"'));
  assert.ok(tvSrc.includes('data-testid="tv-center-prayer-badge"'));
  assert.ok(tvSrc.includes('data-testid="tv-center-countdown-digits"'));

  // Seamless radial cutout mask prevents glass double-darkening behind the 202px bezelless clock, centered on the 160px wing (shorter than the 184px Sehri/Iftar card)
  assert.ok(tvSrc.includes("top: '25px'"), 'Center countdown wing must be vertically inset (top: 25px) inside the 210px row');
  assert.ok(tvSrc.includes("height: '160px'"), 'Center countdown wing must be 160px tall (shorter than the 184px Sehri/Iftar card)');
  assert.ok(tvSrc.includes('radial-gradient(circle 100.5px at 0px 80px, transparent 0, transparent 100.5px, #000 101px)'));
  // Uses crisp white PackAnalogClock edge-to-edge (size=212 inside 202px bezelless circle) across all themes by default
  assert.ok(tvSrc.includes("themeOptions.clockStyle === 'classic-gold'"));
  assert.ok(
    tvSrc.includes('<PackAnalogClock') &&
      tvSrc.includes('date={istClock.istDate}') &&
      tvSrc.includes('size={212}') &&
      tvSrc.includes('className="shrink-0 block"') &&
      !tvSrc.includes('dialCenter={horizonSpec?.cardPalette.dialCenter}') &&
      !tvSrc.includes('dialEdge={horizonSpec?.cardPalette.dialEdge}'),
    'Center clock must render PackAnalogClock at size={212} in crisp pure white across all day phases'
  );
  // Golden accent countdown color, extra-large typography (>= 60px), bezelless clock, and side-card preservation
  const centerBlock = tvSrc.slice(
    tvSrc.indexOf('data-testid="tv-center-clock-card"'),
    tvSrc.indexOf('data-testid="tv-sehri-iftar-card"')
  );
  const clockBlock = centerBlock.slice(centerBlock.indexOf('data-testid="tv-center-clock-bezel"'));
  assert.equal(clockBlock.includes('borderWidth'), false, 'Center clock must have no outer bezel border');
  assert.equal(clockBlock.includes('ring-1'), false, 'Center clock must have no inner double-border ring');
  assert.ok(clockBlock.includes("width: '202px'"), 'Bezelless center clock must be sized at 202px (4% smaller than 210px)');
  const digitsBlock = centerBlock.slice(
    centerBlock.indexOf('data-testid="tv-center-countdown-digits"'),
    centerBlock.indexOf('data-testid="tv-center-clock-bezel"')
  );
  assert.equal(digitsBlock.includes("contain: 'layout paint'"), false, 'Countdown digits must not clip glyphs with paint containment');
  assert.ok(digitsBlock.includes("lineHeight: '1.18'"), 'Countdown digits must have generous lineHeight (>= 1.18) so top curves are never clipped');
  assert.ok(digitsBlock.includes("overflow: 'visible'"), 'Countdown digits must keep overflow visible');
  assert.ok(centerBlock.includes('color: activeTheme.accentPrimary'), 'Center countdown digits must use active theme golden accent');
  assert.ok(centerBlock.includes("fontSize: '62px'"), 'Center countdown digits must render extra-large (62px) for high visibility');
  assert.ok(centerBlock.includes("borderWidth: activeAppleTheme ? '1.5px 1.5px 1.5px 0' : '1px 1px 1px 0'"), 'Connected countdown wing must use unified borderWidth shorthand');
  assert.ok(centerBlock.includes("borderRadius: '0 32px 32px 0'"), 'Connected countdown wing must have rounded right corners');
  assert.ok(centerBlock.includes('...centerWingBgStyle'), 'Countdown wing must inherit active theme centerWingBgStyle');
  assert.ok(centerBlock.includes('text-[26px]'), 'Theme-1/Theme-2 target prayer time must use enlarged 26px digits');
  assert.ok(centerBlock.includes('text-[15px]'), 'Theme-1/Theme-2 target prayer period must use enlarged 15px label');
  assert.ok(centerBlock.includes("transform: 'translate3d(0, 5px, 0)'"), 'Theme-1/Theme-2 target prayer time must be lowered with balanced alignment');
  assert.ok(digitsBlock.includes("transform: 'translate3d(0, 7px, 0)'"), 'Theme-1/Theme-2 countdown digits must be lowered consistently');

  const liquidSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'), 'utf8');
  const liquidCapsuleBlock = liquidSrc.slice(
    liquidSrc.indexOf('data-testid="tv-liquid-center-capsule"'),
    liquidSrc.indexOf('AppleLiquidCenterCapsule.displayName')
  );
  assert.ok(liquidCapsuleBlock.includes('text-[26px]'), 'Theme-3 target prayer time must use enlarged 26px digits');
  assert.ok(liquidCapsuleBlock.includes('text-[15px]'), 'Theme-3 target prayer period must use enlarged 15px label');
  assert.ok(liquidCapsuleBlock.includes("transform: 'translate3d(0, 5px, 0)'"), 'Theme-3 target prayer time must be lowered with balanced alignment');
  assert.ok(liquidCapsuleBlock.includes("transform: 'translate3d(0, 7px, 0)'"), 'Theme-3 countdown digits must be lowered consistently');

  assert.ok(tvSrc.includes('data-testid="tv-left-jumuah-card"'), 'Left Jumuah card must remain intact');
  assert.ok(tvSrc.includes('data-testid="tv-sehri-iftar-card"'), 'Right Sehri & Iftar card must remain intact');
});

test('TV menu Themes option exposes Themes-1 (12 original themes), Themes-2 (19 new themes: Electric Purple + 18 Apple TV themes), and Themes-3 (empty) with clean Countdown Clock Page', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    APPLE_THEMES,
    TV_THEMES,
    TV_THEME_SUBMENUS,
    DEFAULT_TV_THEME_SUBMENU_ID,
    getTvThemeSubmenuById,
    getThemesForSubmenu,
    getSubmenuIdForTheme,
    getTvThemeById,
    resolveSpecialPagesThemeConfig,
  } = await import('./tvThemes');

  assert.equal(DEFAULT_TV_THEME_SUBMENU_ID, 'themes-1');
  assert.equal(TV_THEME_SUBMENUS.length, 5, 'Themes must define 5 submenus (Themes-1..3 + Theme-4 + Theme-5)');
  assert.deepEqual(
    TV_THEME_SUBMENUS.map((s) => ({ id: s.id, label: s.label })),
    [
      { id: 'themes-1', label: 'Themes-1' },
      { id: 'themes-2', label: 'Themes-2' },
      { id: 'themes-3', label: 'Themes-3' },
      { id: 'themes-4', label: 'Theme-4' },
      { id: 'themes-5', label: 'Theme-5' },
    ]
  );

  // Themes-1 holds all 12 original themes unchanged
  const expectedThemes1Ids = [
    'gold-dust',
    'midnight',
    'fajr',
    'dhuhr',
    'asr',
    'maghrib',
    'emerald',
    'obsidian',
    'classic',
    'ramadan',
    'eid_fitr',
    'eid_adha',
  ];
  const themes1 = getThemesForSubmenu('themes-1');
  assert.equal(themes1.length, 12);
  assert.deepEqual(
    themes1.map((t) => t.id),
    expectedThemes1Ids
  );

  // Themes-2 holds all 19 newly added themes verbatim (Electric Purple + 18 Apple TV themes)
  const expectedThemes2Ids = [
    'electric_purple',
    'tvos_dark_glass',
    'visionos_clear_frost',
    'standby_night_red',
    'daylight_ceramic_white',
    'macos_tahoe_emerald',
    'natural_titanium',
    'desert_titanium_gold',
    'space_black_macbook',
    'midnight_anodized_blue',
    'watch_ultra_wayfinder',
    'tahajjud_indigo_aerial',
    'fajr_rose_gold',
    'asr_golden_warmth',
    'maghrib_twilight_violet',
    'makkah_kiswah_gold',
    'alaqsa_cobalt_gold',
    'apple_park_sage',
    'hig_contrast_dark',
  ];
  const themes2 = getThemesForSubmenu('themes-2');
  assert.equal(themes2.length, 19);
  assert.equal(APPLE_THEMES.length, 18);
  assert.deepEqual(
    themes2.map((t) => t.id),
    expectedThemes2Ids
  );
  assert.equal(
    TV_THEMES.length,
    themes1.length +
      themes2.length +
      getThemesForSubmenu('themes-3').length +
      getThemesForSubmenu('themes-4').length +
      getThemesForSubmenu('themes-5').length
  );

  // Verify every Themes-2 theme resolves submenu, authentic Apple TV metadata/tokens (for 18 Apple themes), and clean special pages
  for (const t of themes2) {
    assert.equal(getSubmenuIdForTheme(t.id), 'themes-2');
    assert.equal(t.useGlassCards, true);
    if (t.id === 'electric_purple') {
      assert.equal(t.useSvgMosqueBackdrop, true);
      assert.equal(t.appleTheme, null);
      assert.equal(t.accentPrimary, '#8B5CF6');
      assert.equal(t.cardRgb, '31, 61, 43');
    } else {
      assert.ok(t.appleTheme, `${t.id} must expose appleTheme on TvThemeDefinition`);
      assert.ok(t.exportedTheme?.appleTheme, `${t.id} must preserve appleTheme metadata`);
      assert.equal(t.useSvgMosqueBackdrop, false, `${t.id} must use AppleTvBackground instead of MosqueSkyBackground`);
      assert.equal(t.backdropOverlay, 'none', `${t.id} must not muddy AppleTvBackground with dark overlay`);
      assert.equal(t.previewGradient, t.appleTheme.bg);
      assert.equal(t.accentPrimary, t.appleTheme.accentGold);
      assert.equal(t.nextCardBorder, t.appleTheme.nextBorder);
      assert.equal(t.currentCardBorder, t.appleTheme.activeBorder);
    }
    const special = resolveSpecialPagesThemeConfig(getTvThemeById(t.id));
    assert.equal(special.countdownStyle, 'apple-liquid-glass');
    assert.equal(special.activeNamazStyle, 'apple-liquid-glass');
    assert.equal(special.specialPagesPackThemeId, null);
    assert.equal(special.useLegacyPhotoBackdrops, false);
  }
  const watchUltra = getTvThemeById('watch_ultra_wayfinder');
  assert.equal(watchUltra.appleTheme?.nextBorder, '#FF6B00');
  assert.equal(watchUltra.appleTheme?.activeBorder, '#10B981');
  assert.equal(watchUltra.appleTheme?.centerBorder, '#FF6B00');
  const daylightCeramic = getTvThemeById('daylight_ceramic_white');
  assert.equal(daylightCeramic.appleTheme?.isLight, true);
  assert.equal(daylightCeramic.appleTheme?.textMain, '#111827');

  assert.equal(getSubmenuIdForTheme('gold-dust'), 'themes-1');
  assert.equal(getSubmenuIdForTheme('midnight'), 'themes-1');

  // Themes-3 now holds all 18 Apple tvOS 26 / visionOS Liquid Glass themes
  assert.equal(getThemesForSubmenu('themes-3').length, 18);
  assert.equal(getTvThemeSubmenuById('themes-2').label, 'Themes-2');
  assert.equal(getTvThemeSubmenuById('themes-3').label, 'Themes-3');

  // Theme-4 holds Masjid Horizon Dynamic with its dynamic 5-phase sky, shooting star & daytime airplane overlays
  const themes4 = getThemesForSubmenu('themes-4');
  assert.equal(getTvThemeSubmenuById('themes-4').label, 'Theme-4');
  assert.equal(themes4.length, 1);
  assert.equal(themes4[0].id, 'masjid_horizon');
  assert.equal(themes4[0].name, 'Masjid Horizon Dynamic');
  assert.equal(themes4[0].source, 'horizon-dynamic');
  assert.equal(themes4[0].backdropOverlay, 'none');
  assert.equal(getSubmenuIdForTheme('masjid_horizon'), 'themes-4');
  const horizonSpecial = resolveSpecialPagesThemeConfig(themes4[0]);
  assert.equal(horizonSpecial.countdownStyle, 'pack-horological');
  assert.equal(horizonSpecial.activeNamazStyle, 'pack-glass');
  assert.equal(horizonSpecial.useLegacyPhotoBackdrops, false);

  // Verify SettingsPage renders sidebar submenu + top switcher bar + D-pad navigation hooks + AppleTvBackground & MasjidHorizonBackground mini previews
  const settingsSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/SettingsPage.tsx'),
    'utf8'
  );
  assert.ok(settingsSrc.includes('data-testid="tv-themes-sidebar-submenu"'), 'Sidebar must render Themes submenu group');
  assert.ok(settingsSrc.includes('data-testid="tv-themes-submenu-bar"'), 'Content area must render synced Themes-1/2/3/Theme-4 switcher bar');
  assert.ok(settingsSrc.includes("if (id === 'nav-themes-1') return 'themes-1'"), 'D-pad handler must map nav-themes-1');
  assert.ok(settingsSrc.includes("if (id === 'nav-themes-2') return 'themes-2'"), 'D-pad handler must map nav-themes-2');
  assert.ok(settingsSrc.includes("if (id === 'nav-themes-3') return 'themes-3'"), 'D-pad handler must map nav-themes-3');
  assert.ok(settingsSrc.includes("if (id === 'nav-themes-4') return 'themes-4'"), 'D-pad handler must map nav-themes-4');
  assert.ok(settingsSrc.includes('data-testid={`tv-themes-empty-${activeSubmenu.id}`}'), 'Empty future-ready submenu state must render cleanly');
  assert.ok(settingsSrc.includes('<AppleTvBackground theme={apple} compact />'), 'SettingsPage must render authentic AppleTvBackground previews');
  assert.ok(settingsSrc.includes('<MasjidHorizonBackground spec={horizonSpecPreview} compact />'), 'SettingsPage must render MasjidHorizonBackground preview for Theme-4');

  // Verify TvSimulator renders AppleTvBackground, MasjidHorizonBackground, ShootingStarOverlay, DaytimeAirplaneOverlay, solid ticker pill, and keeps Countdown Clock Page free of extra clutter
  const tvSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );
  assert.ok(tvSrc.includes('data-testid="tv-apple-backdrop"'), 'TvSimulator must render AppleTvBackground for Apple TV themes');
  assert.ok(tvSrc.includes('<AppleTvBackground'), 'TvSimulator must mount AppleTvBackground component');
  assert.ok(tvSrc.includes('<MasjidHorizonBackground'), 'TvSimulator must mount MasjidHorizonBackground component');
  assert.ok(tvSrc.includes('<ShootingStarOverlay'), 'TvSimulator must mount ShootingStarOverlay component');
  assert.ok(tvSrc.includes('<DaytimeAirplaneOverlay'), 'TvSimulator must mount DaytimeAirplaneOverlay component');
  assert.ok(tvSrc.includes('yOffset={isActiveNamazScreen ? -35 : 0}'), 'DaytimeAirplaneOverlay must lift by -35px on Active Namaz screen');
  assert.equal(tvSrc.includes('dialEdge={horizonSpec?.cardPalette.dialEdge}'), false, 'PackAnalogClock must stay pure white across all Masjid Horizon day/night phases');
  assert.ok(tvSrc.includes('bgImage={horizonSpec ? horizonSpec.glassBackground : undefined}'), 'BottomAnnouncementTicker must receive Masjid Horizon glassBackground');
  assert.ok(tvSrc.includes('solidLabelPill={Boolean(activeAppleTheme || isTheme5BotanicalActive || isTheme5MistyCanopyActive)}'), 'TvSimulator must render solid ticker notice pill on Apple TV themes');
  const countdownSection = tvSrc.slice(
    tvSrc.indexOf('data-testid="tv-countdown-page"'),
    tvSrc.indexOf('data-testid="tv-active-namaz-page"')
  );
  assert.equal(countdownSection.includes('LOCAL TIME • मौजूदा वक़्त'), false, 'Countdown page must not contain extra LOCAL TIME header');
  assert.equal(countdownSection.includes('ATHAN TIME'), false, 'Countdown page must not contain extra ATHAN TIME card');
  assert.equal(countdownSection.includes('JAMAAT TIME'), false, 'Countdown page must not contain extra JAMAAT TIME card');
  assert.equal(countdownSection.includes('जमात • JAMAAT'), false, 'Countdown page must not contain extra companion prayer row');
});

test('Themes-3 Apple tvOS 26 / visionOS Liquid Glass pack defines all 18 themes, localStorage index & dial persistence, D-Pad cycling, fused watch capsule, and Liquid Glass Countdown/Active Namaz screens', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    APPLE_LIQUID_THEMES,
    APPLE_LIQUID_THEME_INDEX_STORAGE_KEY,
    APPLE_LIQUID_DIAL_STYLE_STORAGE_KEY,
    cycleAppleLiquidThemeIndex,
    getAppleLiquidThemeById,
    getAppleLiquidThemeByIndex,
    loadAppleLiquidThemeIndex,
    saveAppleLiquidThemeIndex,
    loadAppleLiquidDialStyle,
    saveAppleLiquidDialStyle,
  } = await import('../themes/appleThemes');
  const {
    THEMES_3_LIST,
    getSubmenuIdForTheme,
    getTvThemeById,
    normalizeTvThemeOptions,
    resolveSpecialPagesThemeConfig,
  } = await import('./tvThemes');

  assert.equal(APPLE_LIQUID_THEMES.length, 18, 'src/themes/appleThemes.ts must define exactly 18 Liquid Glass themes');
  assert.equal(THEMES_3_LIST.length, 18, 'Themes-3 submenu must expose all 18 Liquid Glass themes');

  const expectedNames = [
    'tvOS 26 Dark Glass',
    'visionOS Clear Frost',
    'StandBy Night Red OLED',
    'Daylight Ceramic White',
    'macOS Tahoe Tinted Emerald',
    'Natural Titanium',
    'Desert Titanium Gold',
    'Space Black MacBook Pro',
    'Midnight Anodized Blue',
    'Apple Watch Ultra Wayfinder',
    'Tahajjud Deep Indigo',
    'Fajr Dawn Rose-Gold',
    'Asr Golden Hour',
    'Maghrib Twilight Violet',
    'Makkah Kiswah Pitch & 24K Gold',
    'Al-Aqsa Cobalt & Gold',
    'Apple Park Glass & Sage',
    'HIG Increased Contrast Dark',
  ];
  assert.deepEqual(
    APPLE_LIQUID_THEMES.map((t) => t.name),
    expectedNames
  );

  const requiredTokens = [
    'bg',
    'glow1',
    'glow2',
    'cardBg',
    'cardBorder',
    'nextBg',
    'nextBorder',
    'activeBg',
    'activeBorder',
    'centerBg',
    'centerBorder',
    'textMain',
    'accentGold',
    'accentEmerald',
    'badgeTextDark',
    'tickerBg',
  ] as const;

  for (let i = 0; i < APPLE_LIQUID_THEMES.length; i++) {
    const t = APPLE_LIQUID_THEMES[i];
    assert.equal(t.index, i);
    for (const key of requiredTokens) {
      assert.equal(typeof t[key], 'string', `${t.name} missing token ${key}`);
      assert.ok(t[key].length > 0, `${t.name} has empty token ${key}`);
    }
    assert.equal(getSubmenuIdForTheme(t.id), 'themes-3');
    assert.equal(getAppleLiquidThemeById(t.id)?.name, t.name);
    const resolved = getTvThemeById(t.id);
    assert.equal(resolved.layoutMode, 'apple-liquid-glass');
    const special = resolveSpecialPagesThemeConfig(resolved);
    assert.equal(special.countdownStyle, 'apple-liquid-glass');
    assert.equal(special.activeNamazStyle, 'apple-liquid-glass');
    assert.equal(special.useLegacyPhotoBackdrops, false);
  }

  // D-Pad Left/Right wrap-around cycling math
  assert.equal(cycleAppleLiquidThemeIndex(0, -1), 17);
  assert.equal(cycleAppleLiquidThemeIndex(17, 1), 0);
  assert.equal(cycleAppleLiquidThemeIndex(9, 1), 10);
  assert.equal(getAppleLiquidThemeByIndex(17).name, 'HIG Increased Contrast Dark');
  assert.equal(getAppleLiquidThemeByIndex(-1).name, 'HIG Increased Contrast Dark');

  // Deterministic localStorage persistence for theme index & watch dial style
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
  };
  assert.equal(loadAppleLiquidThemeIndex(mockStorage), 0);
  saveAppleLiquidThemeIndex(9, mockStorage);
  assert.equal(mem.get(APPLE_LIQUID_THEME_INDEX_STORAGE_KEY), '9');
  assert.equal(loadAppleLiquidThemeIndex(mockStorage), 9);

  assert.equal(loadAppleLiquidDialStyle(mockStorage), 'apple-smoked');
  saveAppleLiquidDialStyle('meridian-ivory', mockStorage);
  assert.equal(mem.get(APPLE_LIQUID_DIAL_STYLE_STORAGE_KEY), 'meridian-ivory');
  assert.equal(loadAppleLiquidDialStyle(mockStorage), 'meridian-ivory');

  const optsIvory = normalizeTvThemeOptions({ appleDialStyle: 'meridian-ivory' });
  assert.equal(optsIvory.appleDialStyle, 'meridian-ivory');
  const optsSmoked = normalizeTvThemeOptions({ appleDialStyle: 'apple-smoked' });
  assert.equal(optsSmoked.appleDialStyle, 'apple-smoked');

  // Verify AppleLiquidGlassComponents renders fused capsule, sweeping dial, Countdown Takeover, and Active Namaz sanctuary without nested backdropFilter on special pages
  const compSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'),
    'utf8'
  );
  assert.ok(compSrc.includes("APPLE_LIQUID_GLASS_FILTER = 'blur(24px) saturate(180%)'"));
  assert.ok(compSrc.includes('data-testid="tv-liquid-center-capsule"'));
  assert.ok(compSrc.includes('data-testid="tv-liquid-capsule-divider"'));
  assert.ok(compSrc.includes('data-testid="tv-apple-watch-dial"'));
  assert.ok(compSrc.includes('data-testid="tv-liquid-countdown-takeover"'));
  assert.ok(compSrc.includes('data-testid="tv-liquid-countdown-circle"'));
  assert.ok(compSrc.includes('data-testid="tv-liquid-countdown-emerald-dot"'));
  assert.ok(
    compSrc.includes("style={{ top: 'calc(50% - 14px)' }}") &&
      compSrc.includes('className="absolute left-[26px] -translate-y-1/2 flex flex-col items-start text-left max-w-[232px]"'),
    'AppleLiquidCountdownTakeover must align tv-countdown-label at extreme left-centre matching Theme 1'
  );
  assert.ok(compSrc.includes('const strokeWidth = 24;'));
  assert.ok(compSrc.includes('data-testid="tv-liquid-active-prayer-name"'));
  assert.ok(compSrc.includes('data-testid="tv-liquid-active-footer"'));
  assert.ok(compSrc.includes('मोबाइल बंद रखें या मोबाइल साइलेंट रखें।'));
  assert.ok(compSrc.includes('सफ़ सीधी और मुकम्मल करें।'));
  assert.ok(compSrc.includes('डैशबोर्ड पर वापस लौट रहे हैं:'));
  const takeoverStart = compSrc.indexOf('export const AppleLiquidCountdownTakeover');
  const specialPagesCompSlice = compSrc.slice(takeoverStart);
  assert.equal(
    /backdropFilter|WebkitBackdropFilter|backdrop-blur/.test(specialPagesCompSlice),
    false,
    'AppleLiquidCountdownTakeover and AppleLiquidActiveNamazScreen must not nest backdrop-filter over tv-countdown-blur-overlay'
  );

  // Verify Themes-2 (all 19 themes including Electric Purple) shares the exact same Liquid Glass Countdown & Active Namaz interface,
  // while Themes-1 (all 12 themes) remains untouched
  const { THEMES_1_LIST, THEMES_2_LIST, resolveLiquidSpecialPageTheme } = await import('./tvThemes');
  for (const t1 of THEMES_1_LIST) {
    assert.equal(resolveLiquidSpecialPageTheme(t1), null, `Themes-1 theme ${t1.id} must not use Liquid Glass takeover`);
  }
  assert.equal(THEMES_2_LIST.length, 19);
  for (const t2 of THEMES_2_LIST) {
    const resolvedPalette = resolveLiquidSpecialPageTheme(t2);
    assert.ok(resolvedPalette, `Themes-2 theme ${t2.id} must resolve a Liquid Glass special-page palette`);
    assert.ok(resolvedPalette.centerBg.length > 0 && resolvedPalette.accentGold.length > 0 && resolvedPalette.accentEmerald.length > 0);
    const special = resolveSpecialPagesThemeConfig(t2);
    assert.equal(special.countdownStyle, 'apple-liquid-glass');
    assert.equal(special.activeNamazStyle, 'apple-liquid-glass');
  }
});

test('Countdown Clock progressive bar fills in ascending order (0% -> 100%) with synchronized arc and tip knob', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { computeAscendingCountdownProgress } = await import('../themes/appleThemes');

  // Start of countdown (remaining == span) => 0%
  assert.equal(computeAscendingCountdownProgress(90, 90), 0);
  assert.equal(computeAscendingCountdownProgress(180, 180), 0);
  // 25% elapsed => 0.25
  assert.ok(Math.abs(computeAscendingCountdownProgress(67.5, 90) - 0.25) < 1e-9);
  // Halfway elapsed => 0.50
  assert.equal(computeAscendingCountdownProgress(45, 90), 0.5);
  // 75% elapsed => 0.75
  assert.ok(Math.abs(computeAscendingCountdownProgress(22.5, 90) - 0.75) < 1e-9);
  // Target reached (remaining == 0) => 100%
  assert.equal(computeAscendingCountdownProgress(0, 90), 1);

  // Monotonically ascending as countdown ticks down toward 0
  let prev = -1;
  for (let rem = 90; rem >= 0; rem -= 5) {
    const ratio = computeAscendingCountdownProgress(rem, 90);
    assert.ok(ratio > prev, `Progress must strictly ascend as remaining drops (${rem}s -> ${ratio})`);
    prev = ratio;
  }

  // Safe clamping for out-of-range and degenerate inputs
  assert.equal(computeAscendingCountdownProgress(120, 90), 0);
  assert.equal(computeAscendingCountdownProgress(-5, 90), 1);
  assert.equal(computeAscendingCountdownProgress(0, 0), 1);

  // Verify AppleLiquidCountdownTakeover wires ascending progress to CometTrailProgressRing (Theme-2 & Theme-3)
  const compSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/AppleLiquidGlassComponents.tsx'),
    'utf8'
  );
  const cometCompSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/CometTrailProgressRing.tsx'),
    'utf8'
  );
  assert.ok(compSrc.includes('computeAscendingCountdownProgress(clampedCd, spanSeconds)'));
  assert.ok(compSrc.includes('data-progress-direction="ascending"'));
  assert.ok(compSrc.includes('<CometTrailProgressRing'));
  assert.ok(cometCompSrc.includes('data-testid="tv-liquid-countdown-arc"'));
  assert.ok(cometCompSrc.includes('data-comet-effect="true"'));
  assert.ok(cometCompSrc.includes('drawCometTrailProgressRing'));
});

test('Ambient Card, Time Alert Card, and Prohibited Prayer Time Card match Theme-2 & Theme-3 while preserving Theme-1 untouched', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    THEMES_1_LIST,
    THEMES_2_LIST,
    THEMES_3_LIST,
    getTvThemeById,
    resolveAmbientCardThemeStyle,
  } = await import('./tvThemes');

  // Strict Theme-1 preservation: ALL 12 Theme-1 themes must return null so Theme-1 code path stays untouched
  assert.equal(THEMES_1_LIST.length, 12);
  for (const t1 of THEMES_1_LIST) {
    assert.equal(
      resolveAmbientCardThemeStyle(t1),
      null,
      `Theme-1 theme "${t1.id}" must return null to preserve Theme-1 untouched`
    );
  }

  // Theme-2: all 19 themes (Electric Purple + 18 Apple TV themes) adapt cleanly
  assert.equal(THEMES_2_LIST.length, 19);
  for (const t2 of THEMES_2_LIST) {
    const style = resolveAmbientCardThemeStyle(t2);
    assert.ok(style, `Theme-2 theme "${t2.id}" must resolve an AmbientCardThemeVariant`);
    assert.equal(style.family, 'theme-2');
    assert.equal(style.themeId, t2.id);
    assert.equal(style.useAppleWatchDial, false, `Theme-2 "${t2.id}" keeps Theme-2 analog clock style`);
    assert.equal(style.outerRadiusPx, 14);
    assert.ok(style.surfaceBg.length > 0 && style.alertBorder.length > 0 && style.prohibitedBorder.length > 0);
    assert.ok(style.cardShadow.length > 0 && style.alertShadow.length > 0 && style.prohibitedShadow.length > 0);
  }

  // Verify specific Theme-2 palettes
  const t2Electric = resolveAmbientCardThemeStyle(getTvThemeById('electric_purple'));
  assert.ok(t2Electric);
  assert.equal(t2Electric.alertBorder, '#8B5CF6');
  assert.equal(t2Electric.showGeometricFiligree, true);

  const t2Ceramic = resolveAmbientCardThemeStyle(getTvThemeById('daylight_ceramic_white'));
  assert.ok(t2Ceramic);
  assert.equal(t2Ceramic.isLight, true);
  assert.equal(t2Ceramic.textMain, '#111827');
  assert.equal(t2Ceramic.accentGold, '#B45309');

  const t2Wayfinder = resolveAmbientCardThemeStyle(getTvThemeById('watch_ultra_wayfinder'));
  assert.ok(t2Wayfinder);
  assert.equal(t2Wayfinder.alertBorder, '#FF6B00');
  assert.equal(t2Wayfinder.accentEmerald, '#10B981');

  // Theme-3: all 18 Apple Liquid Glass themes adapt cleanly with 3D Liquid Glass depth & Apple Watch dial
  assert.equal(THEMES_3_LIST.length, 18);
  for (const t3 of THEMES_3_LIST) {
    const style = resolveAmbientCardThemeStyle(t3);
    assert.ok(style, `Theme-3 theme "${t3.id}" must resolve an AmbientCardThemeVariant`);
    assert.equal(style.family, 'theme-3');
    assert.equal(style.themeId, t3.id);
    assert.equal(style.useAppleWatchDial, true, `Theme-3 "${t3.id}" must use AppleLiquidWatchDial`);
    assert.equal(style.outerRadiusPx, 17);
    assert.equal(style.backdropFilter, 'blur(24px) saturate(180%)');
    assert.equal(style.showGeometricFiligree, false);
    assert.equal(style.textMain, t3.liquidGlassTheme?.textMain);
    assert.equal(style.accentGold, t3.liquidGlassTheme?.accentGold);
  }

  const t3Ceramic = resolveAmbientCardThemeStyle(getTvThemeById('lg_daylight_ceramic_white'));
  assert.ok(t3Ceramic);
  assert.equal(t3Ceramic.isLight, true);
  assert.equal(t3Ceramic.textMain, '#111827');

  // Verify TvSimulator passes themeVariant & appleDialStyle into AmbientCard
  const tvSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'),
    'utf8'
  );
  assert.ok(tvSrc.includes('resolveAmbientCardThemeStyle(activeTheme)'));
  assert.ok(tvSrc.includes('themeVariant={ambientThemeVariant}'));
  assert.ok(tvSrc.includes('appleDialStyle={appleDialStyle}'));
});

test('All TV APKs (public & dist) and Android Studio Source ZIP embed the exact latest web bundle (Themes-2/3, ascending countdown, Ambient/Alert/Prohibited cards & 24/7 screen-awake)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const zlib = await import('node:zlib');

  const distAssetsDir = path.resolve(process.cwd(), 'dist/assets');
  assert.equal(fs.existsSync(distAssetsDir), true, 'dist/assets must exist after build');
  const distJsName = fs.readdirSync(distAssetsDir).find((f) => f.startsWith('index-') && f.endsWith('.js'));
  assert.ok(distJsName, 'dist/assets must contain compiled index-*.js');
  const distJsBuf = fs.readFileSync(path.join(distAssetsDir, distJsName!));
  const distJsStr = distJsBuf.toString('utf8');

  const requiredFeatureMarkers = [
    'data-progress-direction',
    'data-ambient-theme-family',
    'lg_tvos_dark_glass',
    'lg_hig_contrast_dark',
    'daylight_ceramic_white',
    'electric_purple',
    'tv-liquid-countdown-circle',
    'tv-apple-watch-dial',
    'data-masjid-keep-awake-video',
    'tvScreenAwake',
    'keepScreenAwake',
  ];
  for (const marker of requiredFeatureMarkers) {
    assert.equal(distJsStr.includes(marker), true, `Latest dist JS must include ${marker}`);
  }

  const extractZipEntry = (zipBuf: Buffer, predicate: (name: string) => boolean): { name: string; data: Buffer } | null => {
    const eocd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert.ok(eocd >= 0, 'Valid ZIP EOCD required');
    const total = zipBuf.readUInt16LE(eocd + 10);
    let pos = zipBuf.readUInt32LE(eocd + 16);
    for (let i = 0; i < total; i++) {
      const m = zipBuf.readUInt16LE(pos + 10);
      const cs = zipBuf.readUInt32LE(pos + 20);
      const nl = zipBuf.readUInt16LE(pos + 28);
      const el = zipBuf.readUInt16LE(pos + 30);
      const cl = zipBuf.readUInt16LE(pos + 32);
      const lfh = zipBuf.readUInt32LE(pos + 42);
      const nm = zipBuf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
      pos += 46 + nl + el + cl;
      if (predicate(nm)) {
        const ln = zipBuf.readUInt16LE(lfh + 26);
        const le = zipBuf.readUInt16LE(lfh + 28);
        const raw = zipBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
        return { name: nm, data: m === 8 ? zlib.inflateRawSync(raw) : raw };
      }
    }
    return null;
  };

  const tvApks = [
    'public/MasjidTV-AndroidTV.apk',
    'public/MasjidDisplay.apk',
    'public/MasjidTV-Update-com.masjid.tv.apk',
    'dist/MasjidTV-AndroidTV.apk',
    'dist/MasjidDisplay.apk',
    'dist/MasjidTV-Update-com.masjid.tv.apk',
  ];
  for (const relApk of tvApks) {
    const apkBuf = fs.readFileSync(path.resolve(process.cwd(), relApk));
    const entry = extractZipEntry(apkBuf, (n) => n === `assets/www/assets/${distJsName}`);
    assert.ok(entry, `${relApk} must embed latest compiled JS bundle assets/www/assets/${distJsName}`);
    assert.equal(
      Buffer.compare(entry!.data, distJsBuf),
      0,
      `${relApk} embedded JS bundle must be byte-for-byte identical to dist/assets/${distJsName}`
    );
  }

  for (const relZip of ['public/MasjidTV-AndroidStudio-Source.zip', 'dist/MasjidTV-AndroidStudio-Source.zip']) {
    const zipBuf = fs.readFileSync(path.resolve(process.cwd(), relZip));
    const entry = extractZipEntry(zipBuf, (n) => n.endsWith(`/assets/${distJsName}`));
    assert.ok(entry, `${relZip} must embed latest compiled JS bundle ${distJsName}`);
    assert.equal(Buffer.compare(entry!.data, distJsBuf), 0, `${relZip} JS bundle must match dist/assets/${distJsName}`);
  }
});

test('APK Splash Screen, Native WebView File Chooser & PPTX/Image Magic-Byte Sniffing, Single Mobile Presentation Entry, and Theme-2/3 Hindi Sunrise/Sunset + Weather Parity', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const zlib = await import('node:zlib');
  const { detectPresentationFileKind } = await import('./pptxParser');
  const { verifyPatchedTvDexKeepAwake } = await import('./apkDexPatcher');
  const { verifyPatchedMobileDexAlerts, MOBILE_APK_VERSION_CODE } = await import('./mobileApkPatcher');

  // 1. Magic-byte detection works even when Android WebView strips filename extensions or sends application/octet-stream
  const pkZipFile = new File([new Uint8Array([0x50, 0x4b, 0x03, 0x04, 0x14, 0x00, 0x00, 0x00])], 'document_4912', {
    type: 'application/octet-stream',
  });
  assert.equal(await detectPresentationFileKind(pkZipFile), 'pptx', 'PK zip magic bytes must detect as pptx without extension');

  const olePptFile = new File([new Uint8Array([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1])], 'content_99', {
    type: '',
  });
  assert.equal(await detectPresentationFileKind(olePptFile), 'ppt', 'OLE2 magic bytes must detect as ppt without extension');

  const pngFile = new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])], 'picked_image', {
    type: 'application/octet-stream',
  });
  assert.equal(await detectPresentationFileKind(pngFile), 'image', 'PNG magic bytes must detect as image without extension');

  const jpegFile = new File([new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0x00, 0x10])], 'photo', {
    type: '',
  });
  assert.equal(await detectPresentationFileKind(jpegFile), 'image', 'JPEG magic bytes must detect as image without extension');

  // 2. TV APKs bundle splash-intro.mp4 uncompressed (method 0, single copy) & TV DEX passes .mp4 + file chooser verification
  const listZipEntries = (zipBuf: Buffer): { name: string; method: number; uncompSize: number; data: Buffer }[] => {
    const eocd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert.ok(eocd >= 0, 'Valid ZIP EOCD required');
    const total = zipBuf.readUInt16LE(eocd + 10);
    let pos = zipBuf.readUInt32LE(eocd + 16);
    const out: { name: string; method: number; uncompSize: number; data: Buffer }[] = [];
    for (let i = 0; i < total; i++) {
      const m = zipBuf.readUInt16LE(pos + 10);
      const cs = zipBuf.readUInt32LE(pos + 20);
      const us = zipBuf.readUInt32LE(pos + 24);
      const nl = zipBuf.readUInt16LE(pos + 28);
      const el = zipBuf.readUInt16LE(pos + 30);
      const cl = zipBuf.readUInt16LE(pos + 32);
      const lfh = zipBuf.readUInt32LE(pos + 42);
      const nm = zipBuf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
      pos += 46 + nl + el + cl;
      const ln = zipBuf.readUInt16LE(lfh + 26);
      const le = zipBuf.readUInt16LE(lfh + 28);
      const raw = zipBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
      out.push({ name: nm, method: m, uncompSize: us, data: m === 8 ? zlib.inflateRawSync(raw) : raw });
    }
    return out;
  };

  for (const relApk of ['public/MasjidTV-AndroidTV.apk', 'public/MasjidDisplay.apk', 'public/MasjidTV-Update-com.masjid.tv.apk']) {
    const entries = listZipEntries(fs.readFileSync(path.resolve(process.cwd(), relApk)));
    const splashEntries = entries.filter((e) => e.name === 'assets/www/assets/splash-intro.mp4');
    assert.equal(splashEntries.length, 1, `${relApk} must contain exactly 1 assets/www/assets/splash-intro.mp4 entry`);
    assert.equal(splashEntries[0].method, 0, `${relApk} splash-intro.mp4 must be stored uncompressed (method 0) for native Android MediaPlayer`);
    assert.ok(splashEntries[0].uncompSize > 100_000, `${relApk} splash-intro.mp4 must be non-empty`);
    const dexEntry = entries.find((e) => e.name === 'classes.dex');
    assert.ok(dexEntry, `${relApk} must contain classes.dex`);
    verifyPatchedTvDexKeepAwake(dexEntry!.data);
  }

  // 3. Mobile APK DEX contains native WebView FileChooserChromeClient + getDefaultVideoPoster + onActivityResult + openExternalUrl
  assert.equal(MOBILE_APK_VERSION_CODE, 59, 'MOBILE_APK_VERSION_CODE must be bumped to 59');
  const mobileEntries = listZipEntries(fs.readFileSync(path.resolve(process.cwd(), 'public/MasjidMobile-Alerts.apk')));
  const mobileDex = mobileEntries.find((e) => e.name === 'classes.dex');
  assert.ok(mobileDex, 'MasjidMobile-Alerts.apk must contain classes.dex');
  verifyPatchedMobileDexAlerts(mobileDex!.data);
  const mobileJs = mobileEntries.find((e) => e.name.startsWith('assets/www/assets/index-') && e.name.endsWith('.js'));
  assert.ok(mobileJs, 'MasjidMobile-Alerts.apk must contain bundled JS');
  assert.equal(
    mobileJs!.data.toString('utf8').includes('1-Tap Preset Notices'),
    false,
    'MasjidMobile-Alerts.apk Notice tab must NOT include 1-Tap Preset Notices'
  );

  // 4. Splash video suppresses Android WebView default play icon & player UI at every layer (poster, opacity reveal, CSS shadow-DOM, WebChromeClient.getDefaultVideoPoster)
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const cssSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/index.css'), 'utf8');
  assert.equal(tvSrc.includes('data-testid="tv-splash-designed-fallback"'), false, 'TvSimulator must NOT show the previous static splash animation before the main video animation');
  assert.ok(tvSrc.includes('data-testid="tv-splash-video"'), 'TvSimulator must render only the main splash video animation');
  assert.ok(tvSrc.includes('poster="data:image/png;base64,'), 'Splash video must define transparent 1x1 PNG poster so WebView never renders default play icon');
  assert.ok(tvSrc.includes('splashVideoReady ? \'opacity-100\' : \'opacity-0\''), 'Splash video must stay invisible until first frame is ready to play');
  assert.ok(tvSrc.includes('controlsList="nodownload noplaybackrate noremoteplayback nofullscreen"'), 'Splash video must disable all browser video controls');
  assert.ok(cssSrc.includes('::-webkit-media-controls-start-playback-button'), 'index.css must hide WebKit/Chromium media start-playback overlay button');
  assert.ok(cssSrc.includes('::-webkit-media-controls-overlay-play-button'), 'index.css must hide WebKit/Chromium media overlay play button');

  const headerStart = tvSrc.indexOf('{/* Pills: Sunrise, Sunset, Weather */}');
  const headerEnd = tvSrc.indexOf('data-testid="tv-left-jumuah-card"');
  assert.ok(headerStart > 0 && headerEnd > headerStart, 'Header section markers must exist');
  const headerSection = tvSrc.slice(headerStart, headerEnd);

  // Theme-2 & Theme-3 (activeAppleTheme) checks
  assert.ok(headerSection.includes('data-testid="tv-sunrise-label"'), 'Theme-2/3 must render tv-sunrise-label');
  assert.ok(headerSection.includes('data-testid="tv-sunset-label"'), 'Theme-2/3 must render tv-sunset-label');
  assert.equal((headerSection.match(/तुलू/g) || []).length, 2, 'Both Theme-2/3 and Theme-1 sunrise pills must display Hindi तुलू');
  assert.equal((headerSection.match(/ग़ुरूब/g) || []).length, 2, 'Both Theme-2/3 and Theme-1 sunset pills must display Hindi ग़ुरूब');
  assert.equal(headerSection.includes('SUNRISE'), false, 'Header pills must not display English SUNRISE label');
  assert.equal(headerSection.includes('SUNSET'), false, 'Header pills must not display English SUNSET label');
  assert.equal(headerSection.includes('CLEAR SKY'), false, 'Weather card must not display CLEAR SKY');
  assert.equal(headerSection.includes('presentationWeatherLabel'), false, 'Weather card must not display Clear/condition text');

  // Theme-1 untouched checks
  assert.ok(headerSection.includes('text-[16px] leading-[1.15] text-[#FFE27A] font-extrabold tracking-wide whitespace-nowrap'), 'Theme-1 sunrise/sunset label styling must remain untouched');
  assert.ok(headerSection.includes('displayedWeatherIcon'), 'Theme-1 weather card must remain icon + temperature only');
  assert.ok(headerSection.includes('{displayedTempC}'), 'Theme-1 temperature display must remain intact');
});

test('Presentation Mode accepts any image format, self-adjusts resolution cleanly, and syncs live via Cloud Firestore across Mobile and TV APKs', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    computeAutoAdjustedImageDimensions,
    sanitizePresentationDocId,
    PRESENTATION_STAGE_W,
    PRESENTATION_STAGE_H,
  } = await import('./presentation');
  const { detectPresentationFileKind } = await import('./pptxParser');

  // 1. Self-adjusting resolution math across every image shape & resolution
  const fourK = computeAutoAdjustedImageDimensions(4032, 3024);
  assert.equal(fourK.width, 960);
  assert.equal(fourK.height, 720);
  assert.equal(fourK.aspectMode, 'landscape');
  assert.equal(fourK.wasResized, true);
  assert.equal(fourK.wasUpscaled, false);

  const portraitPhone = computeAutoAdjustedImageDimensions(1080, 2400);
  assert.equal(portraitPhone.width, 324);
  assert.equal(portraitPhone.height, 720);
  assert.equal(portraitPhone.aspectMode, 'portrait');
  assert.equal(portraitPhone.wasResized, true);

  const squarePoster = computeAutoAdjustedImageDimensions(1080, 1080);
  assert.equal(squarePoster.width, 720);
  assert.equal(squarePoster.height, 720);
  assert.equal(squarePoster.aspectMode, 'square');

  const ultrawide = computeAutoAdjustedImageDimensions(3840, 960);
  assert.equal(ultrawide.width, 1280);
  assert.equal(ultrawide.height, 320);
  assert.equal(ultrawide.aspectMode, 'ultrawide');

  const tinyWhatsApp = computeAutoAdjustedImageDimensions(240, 180);
  assert.equal(tinyWhatsApp.width, 720);
  assert.equal(tinyWhatsApp.height, 540);
  assert.equal(tinyWhatsApp.wasUpscaled, true);
  assert.ok(tinyWhatsApp.scale <= 3, 'Upscaling must stay capped at <= 3x to avoid blurry artifacts');

  const exactHd = computeAutoAdjustedImageDimensions(PRESENTATION_STAGE_W, PRESENTATION_STAGE_H);
  assert.equal(exactHd.width, 1280);
  assert.equal(exactHd.height, 720);
  assert.equal(exactHd.wasResized, false);

  // 2. Any image format detection (AVIF/HEIC ftyp, TIFF, ICO, SVG XML, JFIF)
  const heicMagic = new File(
    [new Uint8Array([0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63])],
    'IMG_9912',
    { type: 'application/octet-stream' }
  );
  assert.equal(await detectPresentationFileKind(heicMagic), 'image', 'HEIC/AVIF ftyp magic bytes must detect as image');

  const tiffMagic = new File([new Uint8Array([0x49, 0x49, 0x2a, 0x00, 0x08, 0x00])], 'scan', { type: '' });
  assert.equal(await detectPresentationFileKind(tiffMagic), 'image', 'TIFF magic bytes must detect as image');

  const svgMagic = new File([new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"></svg>')], 'poster', {
    type: 'application/octet-stream',
  });
  assert.equal(await detectPresentationFileKind(svgMagic), 'image', 'SVG XML magic bytes must detect as image');

  const jfifFile = new File([new Uint8Array([0x00])], 'masjid_flyer.jfif', { type: '' });
  assert.equal(await detectPresentationFileKind(jfifFile), 'image', '.jfif extension must detect as image');

  assert.equal(sanitizePresentationDocId('deck 1 / slide#2!'), 'deck-1-slide-2');

  // 3. Cross-device Cloud Firestore sync & ambient auto-fit framing wired end-to-end
  const storageSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/utils/presentationStorage.ts'), 'utf8');
  assert.ok(storageSrc.includes('savePresentationToFirestore'), 'presentationStorage must save slides to Cloud Firestore');
  assert.ok(storageSrc.includes('loadPresentationFromFirestore'), 'presentationStorage must load slides from Cloud Firestore');
  assert.ok(storageSrc.includes('subscribePresentationFromFirestore'), 'presentationStorage must subscribe to live Cloud Firestore updates');

  const presViewSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/PresentationView.tsx'), 'utf8');
  assert.ok(presViewSrc.includes('blur-xl opacity-30'), 'PresentationView must render blurred ambient backdrop behind contain-fitted images');
});

test('Android TV Splash Screen eliminates per-frame video mask blitting, hardware decoder contention, and playback freezes', async () => {
  const fs = await import('fs');
  const { execFileSync } = await import('child_process');

  // 1. Splash MP4 must be hardware-decoder-friendly Main profile with 0 B-frames and compact bitrate (<2.5 MB)
  const splashPath = 'public/assets/splash-intro.mp4';
  const stat = fs.statSync(splashPath);
  assert.ok(stat.size < 2_500_000, `Optimized splash-intro.mp4 should be <2.5MB for fast TV decoding (got ${stat.size})`);
  const probeRaw = execFileSync(
    'ffprobe',
    ['-v', 'error', '-show_entries', 'stream=profile,has_b_frames,codec_name,width,height,r_frame_rate', '-of', 'json', splashPath],
    { encoding: 'utf8' }
  );
  const stream = JSON.parse(probeRaw).streams[0];
  assert.equal(stream.codec_name, 'h264');
  assert.equal(stream.has_b_frames, 0, 'Splash video must have 0 B-frames to prevent TV decoder reordering stalls');
  assert.equal(stream.width, 1280);
  assert.equal(stream.height, 720);
  assert.equal(stream.r_frame_rate, '60/1');

  // 2. CSS .tv-splash-video-settled must NOT apply mask-image, mask-composite, or shrink below scale(1) into a visible rectangular box
  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  const settledStart = cssSrc.indexOf('.tv-splash-video-settled');
  const settledEnd = cssSrc.indexOf('}', settledStart);
  const settledBlock = cssSrc.slice(settledStart, settledEnd);
  assert.equal(settledBlock.includes('mask-image'), false, '.tv-splash-video-settled must NOT apply mask-image on playing video');
  assert.equal(settledBlock.includes('mask-composite'), false, '.tv-splash-video-settled must NOT apply mask-composite on playing video');
  assert.equal(settledBlock.includes('scale(0.84)'), false, '.tv-splash-video-settled must NOT shrink video to scale(0.84) exposing a dark rectangular frame');
  assert.ok(settledBlock.includes('scale(1)'), '.tv-splash-video-settled must remain full-bleed scale(1) edge-to-edge');
  assert.ok(cssSrc.includes('background-color: #012313;'), '.tv-splash-video-stage must match exact splash video emerald #012313');

  // 3. TvSimulator & audioEngine give splash exclusive video decoder priority, stall watchdog, emerald poster, and zero dark border strips
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(tvSrc.includes('tvAudio.setSplashPlaybackActive(true)'), 'TvSimulator must grant splash exclusive video decoder priority');
  assert.ok(tvSrc.includes('tvAudio.setSplashPlaybackActive(false)'), 'TvSimulator must release splash decoder lock once done');
  assert.ok(tvSrc.includes('stallWatchdogTimer'), 'TvSimulator must run splash playback stall recovery watchdog');
  assert.ok(tvSrc.includes('onStalled='), 'TvSimulator splash video must handle onStalled recovery');
  assert.equal(
    tvSrc.includes('linear-gradient(to right, #002014 0%, transparent 100%)'),
    false,
    'TvSimulator must NOT paint dark #002014 rectangular edge border bars over splash video'
  );
  assert.ok(
    tvSrc.includes('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNgVBYGAABgADi+qogqAAAAAElFTkSuQmCC'),
    'Splash video poster must be exact emerald #012313 (never pure black #000000)'
  );

  const audioSrc = fs.readFileSync('src/utils/audioEngine.ts', 'utf8');
  assert.ok(audioSrc.includes('setSplashPlaybackActive'), 'TvAudioPlayer must expose setSplashPlaybackActive()');
});

test('TV Settings Remote Navigation supports deterministic row-aware D-pad controls across all Sehri & Iftar settings and clean focus recovery', async () => {
  const fs = await import('fs');
  const {
    shiftIsoDateByDays,
    resolveRowAwareFocusTarget,
    resolveRecoveredTvFocusId,
  } = await import('./tvRemoteNav');

  // 1. ISO date stepping for TV remote Start Date +/- controls
  assert.equal(shiftIsoDateByDays('2026-02-18', 1), '2026-02-19');
  assert.equal(shiftIsoDateByDays('2026-03-01', -1), '2026-02-28');
  assert.equal(shiftIsoDateByDays('2026-12-31', 1), '2027-01-01');

  // 2. Row-aware D-pad navigation matches Sehri & Iftar multi-row grid cleanly
  const sampleNodes = [
    { id: 'btn-save-all', row: null, col: null, cx: 880, cy: 30, left: 820, right: 940, top: 16, bottom: 44, isContent: true },
    { id: 'btn-save-sehri-adjustments', row: 0, col: 0, cx: 860, cy: 120, left: 790, right: 930, top: 105, bottom: 135, isContent: true },
    { id: 'btn-reset-sehri-adj', row: 1, col: 0, cx: 480, cy: 170, left: 450, right: 510, top: 158, bottom: 182, isContent: true },
    { id: 'btn-reset-iftar-adj', row: 1, col: 1, cx: 880, cy: 170, left: 850, right: 910, top: 158, bottom: 182, isContent: true },
    { id: 'btn-sehri-adj-minus', row: 2, col: 0, cx: 260, cy: 215, left: 244, right: 276, top: 200, bottom: 230, isContent: true },
    { id: 'btn-sehri-adj-plus', row: 2, col: 1, cx: 350, cy: 215, left: 334, right: 366, top: 200, bottom: 230, isContent: true },
    { id: 'btn-iftar-adj-minus', row: 2, col: 2, cx: 650, cy: 215, left: 634, right: 666, top: 200, bottom: 230, isContent: true },
    { id: 'btn-iftar-adj-plus', row: 2, col: 3, cx: 740, cy: 215, left: 724, right: 756, top: 200, bottom: 230, isContent: true },
  ];

  // RIGHT/LEFT traverse same row; LEFT from col 0 returns cleanly to nav-sehri sidebar
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-sehri-adj-minus', 'RIGHT', 'nav-sehri'), 'btn-sehri-adj-plus');
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-sehri-adj-plus', 'RIGHT', 'nav-sehri'), 'btn-iftar-adj-minus');
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-sehri-adj-plus', 'LEFT', 'nav-sehri'), 'btn-sehri-adj-minus');
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-sehri-adj-minus', 'LEFT', 'nav-sehri'), 'nav-sehri');

  // DOWN/UP move between adjacent rows picking closest horizontal control; UP from row 0 hits btn-save-all
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-save-sehri-adjustments', 'DOWN', 'nav-sehri'), 'btn-reset-iftar-adj');
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-save-sehri-adjustments', 'UP', 'nav-sehri'), 'btn-save-all');
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-reset-sehri-adj', 'DOWN', 'nav-sehri'), 'btn-sehri-adj-plus');
  assert.equal(resolveRowAwareFocusTarget(sampleNodes, 'btn-iftar-adj-plus', 'UP', 'nav-sehri'), 'btn-reset-iftar-adj');

  // 3. Focus recovery never snaps blindly to nav-prayers when a content node disappears
  assert.equal(
    resolveRecoveredTvFocusId(
      ['nav-prayers', 'nav-sehri', 'btn-save-all', 'btn-save-sehri-adjustments'],
      ['btn-save-all', 'btn-save-sehri-adjustments'],
      'disappeared-button',
      'nav-sehri'
    ),
    'btn-save-sehri-adjustments'
  );
  assert.equal(
    resolveRecoveredTvFocusId(
      ['nav-prayers', 'nav-sehri', 'btn-save-all'],
      ['btn-save-all'],
      'nav-missing-sub',
      'nav-sehri'
    ),
    'nav-sehri'
  );

  // 4. Verify SehriIftarSettingsPanel & SettingsPage wire all TV remote attributes & focus ring
  const sehriSrc = fs.readFileSync('src/components/SehriIftarSettingsPanel.tsx', 'utf8');
  for (const tvId of [
    'btn-save-sehri-adjustments',
    'btn-reset-sehri-adj',
    'btn-sehri-adj-minus',
    'btn-sehri-adj-plus',
    'btn-reset-iftar-adj',
    'btn-iftar-adj-minus',
    'btn-iftar-adj-plus',
    'toggle-ramadan-manual-mode',
    'btn-save-ramadan-timetable',
    'btn-ram-year-minus',
    'btn-ram-year-plus',
    'btn-ram-date-minus',
    'btn-ram-date-plus',
    'btn-ram-sehri-minus-',
    'btn-ram-iftar-plus-',
    'btn-ram-save-day-',
  ]) {
    assert.ok(sehriSrc.includes(tvId), `SehriIftarSettingsPanel must expose TV remote control ${tvId}`);
  }
  assert.ok(sehriSrc.includes("'data-tv-row': row"), 'SehriIftarSettingsPanel must attach data-tv-row for deterministic D-pad grid traversal');

  const settingsSrc = fs.readFileSync('src/components/SettingsPage.tsx', 'utf8');
  assert.ok(settingsSrc.includes('resolveRowAwareFocusTarget'), 'SettingsPage must use resolveRowAwareFocusTarget');
  assert.ok(settingsSrc.includes('focusedId={focusedId}'), 'SettingsPage must pass focusedId to SehriIftarSettingsPanel');
  assert.ok(settingsSrc.includes('onFocusId={setFocusedId}'), 'SettingsPage must pass onFocusId to SehriIftarSettingsPanel');
});

test('Bottom notice ticker avoids contain:strict tile stalls, measures untransformed stride, and self-recovers from pause/WebView freezes', async () => {
  const fs = await import('fs');

  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  const vpStart = cssSrc.indexOf('.tv-marquee-viewport');
  const vpEnd = cssSrc.indexOf('}', vpStart);
  const vpBlock = cssSrc.slice(vpStart, vpEnd);
  assert.equal(vpBlock.includes('contain: strict'), false, '.tv-marquee-viewport must NOT use contain: strict (causes Android TV tile stalls)');
  assert.ok(vpBlock.includes('contain: layout style'), '.tv-marquee-viewport must use contain: layout style');

  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(tvSrc.includes('secondHalfEl.offsetLeft - firstHalfEl.offsetLeft'), 'BottomAnnouncementTicker must measure untransformed offsetLeft stride first');
  assert.ok(tvSrc.includes('const itemsKey = useMemo'), 'BottomAnnouncementTicker must key WAAPI effect on primitive itemsKey');
  assert.ok(tvSrc.includes('ensureMarqueeRunningRef'), 'BottomAnnouncementTicker must recover when paused flips false with no active animation');
  assert.ok(tvSrc.includes('livenessTimer'), 'BottomAnnouncementTicker must run a lightweight liveness watchdog for TV WebViews');
  assert.ok(tvSrc.includes("addEventListener('visibilitychange', handleVisibilityResume)"), 'BottomAnnouncementTicker must resume cleanly on visibilitychange');
});

test('Android TV 60fps scrolling ticker eliminates backdrop-filter GPU readbacks, cuts particle canvas bandwidth, avoids z-50 overdraw, and uses GPU glyph atlas caching', async () => {
  const fs = await import('fs');
  const {
    isAndroidTvWebViewRuntime,
    computeCompactMarqueeCopies,
  } = await import('./marqueeScrollLogic');

  // 1. Runtime Android TV WebView detector distinguishes TV APK/WebView from desktop/Node
  assert.equal(isAndroidTvWebViewRuntime(null), false);
  assert.equal(isAndroidTvWebViewRuntime({ navigator: { userAgent: 'Mozilla/5.0 (X11; Linux x86_64) Chrome/120.0' } }), false);
  assert.equal(isAndroidTvWebViewRuntime({ __MASJID_TV_APK__: true }), true);
  assert.equal(
    isAndroidTvWebViewRuntime({ navigator: { userAgent: 'Mozilla/5.0 (Linux; Android 11; TCL GoogleTV Build/RTM) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/100.0 Safari/537.36' } }),
    true
  );

  // 2. Compact marquee copy calculator prevents bloated >4096px GPU textures on long Hindi notices while keeping short notices gapless
  assert.equal(computeCompactMarqueeCopies(15, 860, 8), 6);
  assert.equal(computeCompactMarqueeCopies(105, 860, 8), 2);
  assert.equal(computeCompactMarqueeCopies(140, 860, 8), 1);

  // 3. CSS uses optimizeSpeed (Skia GPU glyph atlas caching) instead of geometricPrecision vector paths on scrolling text
  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  const trackStart = cssSrc.indexOf('.tv-marquee-track');
  const trackEnd = cssSrc.indexOf('}', trackStart);
  const trackCss = cssSrc.slice(trackStart, trackEnd);
  assert.equal(trackCss.includes('geometricPrecision'), false, '.tv-marquee-track must not use geometricPrecision (disables Android GPU glyph atlas)');
  assert.ok(trackCss.includes('text-rendering: optimizeSpeed'), '.tv-marquee-track must use text-rendering: optimizeSpeed');

  // 4. TvSimulator & MasjidThemePack avoid per-frame backdropFilter readbacks on Android TV WebView,
  //    render soft particle canvases at 480x270 (75% less GPU upload bandwidth), and stop z-50 front dust above the bottom ticker
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(tvSrc.includes('isAndroidTvWebViewRuntime()'), 'TvSimulator must detect Android TV WebView to skip per-frame card backdropFilter readbacks');
  assert.ok(tvSrc.includes('avoidBottomTicker={Boolean(config.annEnabled && isMainScreen)}'), 'Foreground z-50 DustCanvas must not overlap the bottom ticker');
  assert.ok(tvSrc.includes('computeCompactMarqueeCopies'), 'BottomAnnouncementTicker must compact marquee copies for Android TV GPU texture limits');

  const dustBlock = tvSrc.slice(tvSrc.indexOf('const DustCanvas = React.memo('), tvSrc.indexOf('const DEFAULT_CLOCK_PALETTE'));
  assert.ok(
    dustBlock.includes('width={tvProfile.dustWidth}') && dustBlock.includes('height={tvProfile.dustHeight}'),
    'DustCanvas must use adaptive TV backing resolution (480x270 on T6C/desktop, 384x216 on T6D)'
  );
  assert.ok(
    dustBlock.includes('ctx.setTransform(bufW / DW, 0, 0, bufH / DH, 0, 0)'),
    'DustCanvas must preserve 960x540 logical coordinates via adaptive canvas transform'
  );

  const packSrc = fs.readFileSync('src/components/MasjidThemePack.tsx', 'utf8');
  assert.ok(packSrc.includes('isAndroidTvWebViewRuntime()'), 'MasjidThemePack glass card helpers must skip per-frame backdropFilter on Android TV WebView');
  const ffBlock = packSrc.slice(packSrc.indexOf('export const FireflyParticleOverlay = React.memo('), packSrc.indexOf("export type WeatherCondition = 'clear'"));
  assert.ok(
    ffBlock.includes('width={tvProfile.fireflyWidth}') && ffBlock.includes('height={tvProfile.fireflyHeight}'),
    'FireflyParticleOverlay must use adaptive TV backing resolution (480x270 on T6C/desktop, 384x216 on T6D)'
  );
});

test('Android TV broadcast-grade ticker uses single-texture bitmap tiles, 60Hz physical-pixel velocity snapping, native keep-awake bypass, and zero ambient/presentation blur bottlenecks', async () => {
  const fs = await import('fs');
  const {
    snapTvMarqueeVelocity,
    computeBitmapTilePlan,
    shouldSkipWebKeepAwakeVideo,
  } = await import('./marqueeScrollLogic');

  // 1. 60Hz physical-pixel velocity snapping removes 1px/2px pulldown judder across 720p, 1080p, and 4K TVs
  assert.equal(snapTvMarqueeVelocity(44, 1.3333333, 60), 45); // 720p: 1.000 physical px/frame
  assert.equal(snapTvMarqueeVelocity(44, 2, 60), 30); // 1080p: 1.000 physical px/frame
  assert.equal(snapTvMarqueeVelocity(60, 2, 60), 60); // 1080p: 2.000 physical px/frame
  assert.equal(snapTvMarqueeVelocity(44, 4, 60), 45); // 4K: 3.000 physical px/frame
  assert.equal(snapTvMarqueeVelocity(44, 0, 60), 44); // invalid scale falls back safely

  // 2. Single-texture bitmap tile plan stays strictly <= 3840px (under Mali 4096px GPU texture cap)
  //    and uses minimal 1-tile stride for normal notices while covering the entire viewport seamlessly
  const hindiPlan = computeBitmapTilePlan(735, 883, 2, 1, 3840);
  assert.equal(hindiPlan.canUseBitmap, true);
  assert.equal(hindiPlan.firstHalfTiles, 1);
  assert.equal(hindiPlan.secondHalfTiles, 2);
  assert.ok(hindiPlan.tileWidthPx <= 3840, `tileWidthPx ${hindiPlan.tileWidthPx} must fit Mali <=3840px texture limit`);

  const shortPlan = computeBitmapTilePlan(180, 883, 2, 1, 3840);
  assert.equal(shortPlan.canUseBitmap, true);
  assert.ok(shortPlan.firstHalfTiles >= 3, 'Short notice must repeat in firstHalf so shift >= 420px');
  assert.ok(shortPlan.secondHalfTiles * 180 >= 883, 'secondHalf must cover entire viewport width');

  const ultraLongPlan = computeBitmapTilePlan(2800, 883, 2, 1, 3840);
  assert.equal(ultraLongPlan.canUseBitmap, false, 'Ultra-long notice (>2400px) must fall back to DOM text');

  // 3. Redundant 15fps captureStream() keep-awake video is bypassed ONLY when native TV APK bridge is present
  assert.equal(shouldSkipWebKeepAwakeVideo(null), false);
  assert.equal(shouldSkipWebKeepAwakeVideo({ __MASJID_TV_APK__: true }), false);
  assert.equal(shouldSkipWebKeepAwakeVideo({ AndroidStorage: { keepScreenAwake: () => {} } }), false);
  assert.equal(
    shouldSkipWebKeepAwakeVideo({ __MASJID_TV_APK__: true, AndroidStorage: { keepScreenAwake: () => {} } }),
    true
  );

  // 4. Verify wiring across TvSimulator, audioEngine, MasjidThemePack, PresentationView, and index.css
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(tvSrc.includes('computeBitmapTilePlan('), 'BottomAnnouncementTicker must plan single-texture GPU bitmap tiles');
  assert.ok(tvSrc.includes('snapTvMarqueeVelocity('), 'BottomAnnouncementTicker must snap Android TV scroll speed to 60Hz physical pixels');
  assert.ok(tvSrc.includes("data-marquee-mode={bitmapStrip ? 'bitmap' : 'dom'}"), 'tv-marquee-track must expose data-marquee-mode');
  assert.ok(tvSrc.includes('lastCheckedAnimTimeRef.current = null'), 'BottomAnnouncementTicker must reset watchdog baseline on unpause');

  const audioSrc = fs.readFileSync('src/utils/audioEngine.ts', 'utf8');
  assert.ok(audioSrc.includes('shouldSkipWebKeepAwakeVideo()'), 'audioEngine must bypass redundant 15fps captureStream video inside native TV APK');

  const presSrc = fs.readFileSync('src/components/PresentationView.tsx', 'utf8');
  assert.ok(presSrc.includes('isAndroidTvWebViewRuntime()'), 'PresentationView must skip full-stage blur-xl GPU filter on Android TV WebView');

  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  const vpStart = cssSrc.indexOf('.tv-marquee-viewport');
  const vpEnd = cssSrc.indexOf('}', vpStart);
  const vpCss = cssSrc.slice(vpStart, vpEnd);
  assert.equal(vpCss.includes('translate3d'), false, '.tv-marquee-viewport must not create a redundant nested composited transform surface');
  assert.ok(cssSrc.includes('.tv-marquee-bitmap-tile'), 'index.css must style .tv-marquee-bitmap-tile cleanly');
});

test('Default Masjid cloud lock prevents new TV/Mobile installs from overwriting live timings and wires TV Masjid Code Switcher', async () => {
  const { shouldSyncTvEditToCloud, canUserEditMasjidWorkspace } = await import('./multiUserLogic');

  // Unauthenticated TV & Mobile installs on default must NEVER sync edits to cloud
  assert.equal(
    shouldSyncTvEditToCloud({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: null, currentUserEmail: null }),
    false
  );
  assert.equal(
    shouldSyncTvEditToCloud({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: 'stranger-1', currentUserEmail: 'newuser@gmail.com' }),
    false
  );
  assert.equal(
    canUserEditMasjidWorkspace({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: 'stranger-1', currentUserEmail: 'newuser@gmail.com', isPinUnlocked: true }),
    false
  );

  // Verified Admin (egsk2026@gmail.com) CAN publish to default
  assert.equal(
    shouldSyncTvEditToCloud({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: 'admin-1', currentUserEmail: 'egsk2026@gmail.com' }),
    true
  );

  // Custom Masjid owner CAN sync their own Masjid, while non-owners CANNOT
  assert.equal(
    shouldSyncTvEditToCloud({ masjidId: 'masjid-ranchi-01', ownerId: 'owner-1', currentUserUid: 'owner-1', currentUserEmail: 'imam@example.com' }),
    true
  );
  assert.equal(
    shouldSyncTvEditToCloud({ masjidId: 'masjid-ranchi-01', ownerId: 'owner-1', currentUserUid: 'stranger-2', currentUserEmail: 'other@example.com' }),
    false
  );

  // Static verification: TvSimulator gates cloud pushes behind canSyncTvToCloudRef, server verifies Bearer tokens, SettingsPage has workspace panel
  const fs = await import('node:fs');
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(tvSrc.includes('shouldSyncTvEditToCloud('), 'TvSimulator must check shouldSyncTvEditToCloud');
  assert.ok(tvSrc.includes('if (canSyncTvToCloudRef.current)'), 'TvSimulator handleSettingsSave must gate cloud push behind verified owner/admin state');
  assert.equal(tvSrc.includes('saveConfigToStorage(newCfg, true,'), false, 'TvSimulator must never unconditionally push default edits to cloud');

  const settingsSrc = fs.readFileSync('src/components/SettingsPage.tsx', 'utf8');
  assert.equal(settingsSrc.includes("id: 'workspace'"), false, 'Single-user TV SettingsPage must not expose Masjid Workspace (Code) menu section');
  assert.equal(settingsSrc.includes('TvMasjidWorkspacePanel'), false, 'Single-user TV SettingsPage must not render TvMasjidWorkspacePanel');
  assert.equal(settingsSrc.includes('btn-open-workspace-banner'), false, 'Single-user TV SettingsPage must not show Connect Code banner');
  assert.equal(tvSrc.includes('tv-masjid-switcher-btn'), false, 'Single-user TV app must not show Masjid switcher / pairing button');

  const serverSrc = fs.readFileSync('server.ts', 'utf8');
  assert.ok(serverSrc.includes('verifyFirebaseBearerToken'), 'server.ts must verify Firebase Bearer tokens on mutations');
  assert.ok(serverSrc.includes('SERVER_SUPER_ADMIN_EMAIL'), 'server.ts must enforce super admin ownership on default Masjid writes');
});

test('Mobile Sky Redesign: atmospheric sky state, prayer arc windows, urgent 10-min spotlight, roza progress, and MobileSkyHome integration', async () => {
  const {
    cubicBezierPoint,
    computeSkyAtmosphereState,
    computeMobilePrayerArcWindow,
    computeUrgentSpotlight,
    computeRozaProgressPct,
    getMobileWeatherDescription,
    formatShortCityLabel,
    PRAYER_ARC_P0,
    PRAYER_ARC_P3,
  } = await import('./mobileSkyLogic');

  // 1. Cubic Bézier arc endpoints and midpoint symmetry
  const pStart = cubicBezierPoint(0);
  const pMid = cubicBezierPoint(0.5);
  const pEnd = cubicBezierPoint(1);
  assert.deepEqual(pStart, PRAYER_ARC_P0);
  assert.deepEqual(pEnd, PRAYER_ARC_P3);
  assert.equal(pMid.x, 190);
  assert.equal(pMid.y < pStart.y, true, 'Midpoint of prayer arc must peak above endpoints');

  // 2. Sky atmosphere state across Day, Golden Hour (sunrise & sunset), and Night
  const noonSky = computeSkyAtmosphereState(12 * 60, '06:00', '18:00');
  assert.equal(noonSky.isNight, false);
  assert.equal(noonSky.isGolden, false);
  assert.equal(Math.abs(noonSky.skyArcProgress - 0.5) < 0.01, true);

  const sunriseGolden = computeSkyAtmosphereState(6 * 60 + 20, '06:00', '18:00');
  assert.equal(sunriseGolden.isNight, false);
  assert.equal(sunriseGolden.isGolden, true);

  const sunsetGolden = computeSkyAtmosphereState(17 * 60 + 30, '06:00', '18:00');
  assert.equal(sunsetGolden.isNight, false);
  assert.equal(sunsetGolden.isGolden, true);

  const nightSky = computeSkyAtmosphereState(21 * 60, '06:00', '18:00');
  assert.equal(nightSky.isNight, true);
  assert.equal(nightSky.isGolden, false);

  // 3. Prayer arc windows (including Friday Jumu'ah awareness & post-midnight Isha wrap)
  const testCfg = clone(defaultConfig);
  testCfg.sunrise = '06:12';
  testCfg.prayers[0].adhan = '05:00';
  testCfg.prayers[1].adhan = '13:00';
  testCfg.prayers[2].adhan = '15:35';
  testCfg.prayers[3].adhan = '17:03';
  testCfg.prayers[4].adhan = '19:00';
  testCfg.jumah.adhan = '12:45';
  testCfg.jumah.on = true;

  const dhuhrWin = computeMobilePrayerArcWindow(testCfg, 14 * 3600, false);
  assert.equal(dhuhrWin.id, 'dhuhr');
  assert.equal(dhuhrWin.en, 'DHUHR');
  assert.equal(dhuhrWin.progress > 0 && dhuhrWin.progress < 1, true);

  const jumuahWin = computeMobilePrayerArcWindow(testCfg, 14 * 3600, true);
  assert.equal(jumuahWin.id, 'jumuah');
  assert.equal(jumuahWin.en, 'JUMUAH');

  const lateNightIshaWin = computeMobilePrayerArcWindow(testCfg, 2 * 3600, false);
  assert.equal(lateNightIshaWin.id, 'isha');
  assert.equal(lateNightIshaWin.progress > 0.5, true);

  // 4. Urgent 10-minute spotlight picks soonest event <= 600s and returns null above threshold
  const baseSehriState = {
    sehri: { targetHHMM: '04:55', remainingSecs: 3600, kind: 'SEHRI' },
    iftar: { targetHHMM: '17:05', remainingSecs: 7200, kind: 'IFTAR' },
    activeEvent: 'SEHRI',
  } as any;

  assert.equal(
    computeUrgentSpotlight({
      sehriState: baseSehriState,
      nextPrayerNameHi: 'अस्र',
      nextPrayerEn: 'ASR',
      nextPrayerType: 'JAMAAT',
      nextPrayerTimeHHMM: '15:50',
      nextPrayerSec: 900,
    }),
    null,
    'No spotlight when all events are > 10 minutes away'
  );

  const prayerUrgent = computeUrgentSpotlight({
    sehriState: baseSehriState,
    nextPrayerNameHi: 'अस्र',
    nextPrayerEn: 'ASR',
    nextPrayerType: 'JAMAAT',
    nextPrayerTimeHHMM: '15:50',
    nextPrayerSec: 420,
  });
  assert.ok(prayerUrgent);
  assert.equal(prayerUrgent!.type, 'prayer');
  assert.equal(prayerUrgent!.mmss, '07:00');
  assert.equal(prayerUrgent!.pct, 70);

  const iftarWins = computeUrgentSpotlight({
    sehriState: {
      ...baseSehriState,
      iftar: { targetHHMM: '17:05', remainingSecs: 180, kind: 'IFTAR' },
    },
    nextPrayerNameHi: 'मग़रिब',
    nextPrayerEn: 'MAGHRIB',
    nextPrayerType: 'ATHAN',
    nextPrayerTimeHHMM: '17:05',
    nextPrayerSec: 300,
  });
  assert.ok(iftarWins);
  assert.equal(iftarWins!.type, 'iftar');
  assert.equal(iftarWins!.mmss, '03:00');

  // 5. Roza progress & weather / city helpers
  assert.equal(computeRozaProgressPct(11 * 3600, '05:00', '17:00'), 50);
  assert.equal(getMobileWeatherDescription(0, false, false), 'Clear Sky');
  assert.equal(getMobileWeatherDescription(0, true, false), 'Clear Night');
  assert.equal(getMobileWeatherDescription(0, false, true), 'Golden Hour');
  assert.equal(getMobileWeatherDescription(61, false, false), 'Rainy');
  assert.equal(formatShortCityLabel({ ...testCfg, loc: { ...testCfg.loc, city: 'Bokaro' } }), 'Bokaro, IN');

  // 6. Static wiring checks on MobileSettingsWeb & MobileSkyHome
  const fs = await import('node:fs');
  const mobileSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  const skyHomeSrc = fs.readFileSync('src/components/MobileSkyHome.tsx', 'utf8');
  assert.ok(mobileSrc.includes('<MobileSkyHome'), 'MobileSettingsWeb must render redesigned MobileSkyHome');
  assert.ok(mobileSrc.includes('sheetOnly'), 'MobileSettingsWeb must mount MobileSehriIftarCards in sheetOnly mode');
  assert.ok(skyHomeSrc.includes('computeSkyAtmosphereState'), 'MobileSkyHome must compute dynamic atmospheric sky');
  assert.ok(skyHomeSrc.includes('computeMobilePrayerArcWindow'), 'MobileSkyHome must render live prayer progress arc');
  assert.ok(skyHomeSrc.includes('computeUrgentSpotlight'), 'MobileSkyHome must wire 10-minute urgent spotlight');
  assert.ok(skyHomeSrc.includes('menu-item-toggle-alerts'), 'MobileSkyHome Alerts sheet must expose master alerts toggle');
  assert.ok(skyHomeSrc.includes('admin-pin-box-'), 'MobileSkyHome Admin Login must expose 4-digit Master Password PIN boxes');
  assert.equal(skyHomeSrc.includes('admin-pin-keypad'), false, 'MobileSkyHome Admin Login must NOT render on-screen numeric keypad');
  assert.ok(skyHomeSrc.includes('admin-pin-submit-btn'), 'MobileSkyHome Admin Login must expose Unlock Admin Panel button');
  assert.equal(skyHomeSrc.includes('#C2410C'), false, 'MobileSkyHome Admin Login must NOT use red/rust accents');
  assert.equal(skyHomeSrc.includes('mobile-masjid-switcher-btn'), false, 'MobileSkyHome bottom dock must be simple 4-item single-user dock without + Masjid switcher');
  assert.equal(skyHomeSrc.includes('admin-login-google-btn'), false, 'MobileSkyHome Admin Login must not require Google Sign-In');
});

test('99. Delegated Admin Access: Co-Admin Email Keys, Revocable Access Keys, Pure-TS SHA-256, APK Detection & Security Invariants', async () => {
  const crypto = await import('node:crypto');
  const fs = await import('node:fs');
  const {
    AUTHORIZED_WEB_PORTAL_URL,
    normalizeCoAdminEmail,
    emailToCoAdminKey,
    generateDelegatedAccessKey,
    normalizeDelegatedAccessKey,
    isValidDelegatedAccessKeyFormat,
    isValidKeyHashHex,
    maskAccessKeyPreview,
    sha256HexSync,
    hashDelegatedAccessKeySha256,
    isGooglePopupBlockedEnvironment,
    buildAuthorizedWebPortalUrl,
    getActiveDelegatedAccessSession,
    setActiveDelegatedAccessSession,
    clearActiveDelegatedAccessSession,
  } = await import('./delegatedAccessLogic');
  const { canUserEditMasjidWorkspace, isWorkspaceOwnerOrAdmin } = await import('./multiUserLogic');

  // 1. Co-Admin email normalization & deterministic Firestore key encoding (must match firestore.rules)
  assert.equal(normalizeCoAdminEmail('  Imam.Sahib+Masjid@Gmail.COM '), 'imam.sahib+masjid@gmail.com');
  assert.equal(normalizeCoAdminEmail('not-an-email'), null);
  assert.equal(
    emailToCoAdminKey('Imam.Sahib+1@Gmail.com'),
    'imam_dot_sahib_plus_1_at_gmail_dot_com'
  );
  assert.equal(emailToCoAdminKey('bad@@email'), null);

  // 2. High-entropy Delegated Access Key generation, normalization, validation & masking
  const generatedKey = generateDelegatedAccessKey();
  assert.equal(isValidDelegatedAccessKeyFormat(generatedKey), true, `Generated key must be valid: ${generatedKey}`);
  const compactKey = generatedKey.replace(/-/g, '').toLowerCase();
  assert.equal(normalizeDelegatedAccessKey(compactKey), generatedKey);
  assert.equal(isValidDelegatedAccessKeyFormat('MSJ-0000-1111-OOOO-LLLL'), false, 'Ambiguous chars 0/1/O/L rejected');
  assert.equal(isValidDelegatedAccessKeyFormat('INVALID-KEY'), false);

  const preview = maskAccessKeyPreview(generatedKey);
  assert.ok(preview.includes('-****-****-'), `Preview must mask middle segments: ${preview}`);
  assert.notEqual(preview, generatedKey);

  // 3. Pure-TS SHA-256 fallback (for Android file:// WebView where crypto.subtle is undefined) matches Node crypto
  const nodeHash = crypto.createHash('sha256').update(generatedKey).digest('hex');
  assert.equal(sha256HexSync(generatedKey), nodeHash, 'Pure-TS SHA-256 must match FIPS 180-4 Node crypto');
  assert.equal(
    sha256HexSync(''),
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
    'SHA-256 empty string vector must match standard'
  );
  const asyncHash = await hashDelegatedAccessKeySha256(compactKey);
  assert.equal(asyncHash, nodeHash);
  assert.equal(isValidKeyHashHex(asyncHash), true);
  assert.equal(isValidKeyHashHex('not-a-hash'), false);

  // 4. APK / file:// / Android WebView / Standalone PWA Google Sign-In popup environment detection & Chrome portal URL builder
  const apkDetect = isGooglePopupBlockedEnvironment({ protocol: 'file:', hostname: '', isApkFlag: true });
  assert.equal(apkDetect.blocked, true);
  assert.equal(apkDetect.reason, 'apk_webview');
  assert.ok(apkDetect.portalUrl.startsWith(AUTHORIZED_WEB_PORTAL_URL));

  const wvUaDetect = isGooglePopupBlockedEnvironment({
    protocol: 'https:',
    hostname: 'example.run.app',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7; wv) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
    isApkFlag: false,
  });
  assert.equal(wvUaDetect.blocked, true, 'Android WebView UA (; wv) must block broken popup');
  assert.equal(wvUaDetect.reason, 'apk_webview');

  const pwaDetect = isGooglePopupBlockedEnvironment({
    protocol: 'https:',
    hostname: 'example.run.app',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
    isApkFlag: false,
    isStandalonePwa: true,
  });
  assert.equal(pwaDetect.blocked, true, 'Mobile standalone PWA must block broken cross-origin auth popup');
  assert.equal(pwaDetect.reason, 'standalone_pwa');

  const webDetect = isGooglePopupBlockedEnvironment({
    protocol: 'https:',
    hostname: 'example.run.app',
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/120.0.0.0 Mobile Safari/537.36',
    isApkFlag: false,
    isStandalonePwa: false,
  });
  assert.equal(webDetect.blocked, false);
  assert.equal(webDetect.reason, 'none');

  assert.equal(buildAuthorizedWebPortalUrl('default'), `${AUTHORIZED_WEB_PORTAL_URL}/?mobile=1`);
  assert.equal(
    buildAuthorizedWebPortalUrl('masjid-noor-4821'),
    `${AUTHORIZED_WEB_PORTAL_URL}/?mobile=1&masjid=masjid-noor-4821`
  );

  // 5. Strict in-memory DelegatedAccessSession isolation per masjidId
  clearActiveDelegatedAccessSession();
  assert.equal(getActiveDelegatedAccessSession('default'), null);
  setActiveDelegatedAccessSession({
    masjidId: 'default',
    rawKey: generatedKey,
    keyHash: nodeHash,
    label: 'Imam Phone APK',
    keyPreview: preview,
    verifiedAt: Date.now(),
  });
  assert.equal(getActiveDelegatedAccessSession('default')?.label, 'Imam Phone APK');
  assert.equal(getActiveDelegatedAccessSession('other-masjid-123'), null, 'Key for default must not authorize other Masjid');
  clearActiveDelegatedAccessSession();
  assert.equal(getActiveDelegatedAccessSession('default'), null);

  // 6. Tiered permission helpers: Owner vs Co-Admin vs Delegated Access Key vs Stranger
  assert.equal(
    isWorkspaceOwnerOrAdmin({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: 'imam-1', currentUserEmail: 'imam@gmail.com' }),
    false,
    'Co-Admin is NOT Owner (cannot delete Masjid or manage keys)'
  );
  assert.equal(
    canUserEditMasjidWorkspace({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: 'imam-1', currentUserEmail: 'imam@gmail.com', isCoAdmin: true }),
    true,
    'Verified Co-Admin CAN edit prayer timings'
  );
  assert.equal(
    canUserEditMasjidWorkspace({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: null, currentUserEmail: null, hasDelegatedAccessKey: true }),
    true,
    'Verified Delegated Access Key CAN edit prayer timings in APK without Google account'
  );
  assert.equal(
    canUserEditMasjidWorkspace({ masjidId: 'default', ownerId: 'masjid_pin_admin', currentUserUid: null, currentUserEmail: null, isCoAdmin: false, hasDelegatedAccessKey: false }),
    false,
    'Stranger without Owner/Co-Admin/Access Key cannot edit default Masjid'
  );

  // 6b. APK Chrome OAuth Handoff helpers, pure-TS authenticated cipher & strict in-memory ApkGoogleSession store
  const {
    isValidApkAuthSessionId,
    generateApkAuthHandoffSecret,
    deriveApkAuthDocId,
    encryptApkAuthPayload,
    decryptApkAuthPayload,
    buildApkAuthHandoffUrl,
    buildPreviewFallbackAuthUrl,
    buildReturnToAndroidApkIntentUrl,
    DEV_PREVIEW_WEB_PORTAL_URL,
    MOBILE_APK_PACKAGE_ID,
    getActiveApkGoogleSession,
    setActiveApkGoogleSession,
    clearActiveApkGoogleSession,
  } = await import('./delegatedAccessLogic');
  const sampleSessionId = 'a'.repeat(64);
  assert.equal(isValidApkAuthSessionId(sampleSessionId), true);
  assert.equal(isValidApkAuthSessionId('too-short'), false);
  const secret1 = generateApkAuthHandoffSecret();
  const secret2 = generateApkAuthHandoffSecret();
  assert.match(secret1, /^[a-f0-9]{64}$/);
  assert.notEqual(secret1, secret2, 'Generated handoff secrets must be unique 256-bit random values');
  const derivedDocId = deriveApkAuthDocId(secret1);
  assert.match(derivedDocId, /^[a-f0-9]{64}$/);
  assert.notEqual(derivedDocId, secret1, 'Derived Firestore docId must not equal raw handoff secret');
  assert.equal(deriveApkAuthDocId(secret1), derivedDocId, 'deriveApkAuthDocId must be deterministic');

  const samplePayload = {
    uid: 'uid-owner-42',
    email: 'egsk2026@gmail.com',
    emailVerified: true,
    displayName: 'Masjid Admin 🕌',
    idToken: 'eyJhbGciOiJSUzI1NiJ9.super_secret_firebase_id_token.sig12345',
    isOwner: true,
    isCoAdmin: false,
    masjidId: 'default',
    expiresAt: Date.now() + 300_000,
  };
  const encrypted = encryptApkAuthPayload(secret1, samplePayload);
  assert.ok(encrypted.ciphertext.length >= 16);
  assert.match(encrypted.mac, /^[a-f0-9]{64}$/);
  assert.equal(encrypted.ciphertext.includes('egsk2026@gmail.com'), false, 'Ciphertext must never expose email in plaintext');
  assert.equal(encrypted.ciphertext.includes('super_secret_firebase_id_token'), false, 'Ciphertext must never expose idToken in plaintext');
  const decrypted = decryptApkAuthPayload<typeof samplePayload>(secret1, encrypted.ciphertext, encrypted.mac);
  assert.deepEqual(decrypted, samplePayload, 'Decrypted payload must match original payload byte-for-byte');
  // Tamper & wrong-key rejection
  assert.equal(decryptApkAuthPayload(secret2, encrypted.ciphertext, encrypted.mac), null, 'Wrong secret must be rejected');
  assert.equal(decryptApkAuthPayload(secret1, encrypted.ciphertext + 'A', encrypted.mac), null, 'Tampered ciphertext must be rejected');
  assert.equal(decryptApkAuthPayload(secret1, encrypted.ciphertext, '0'.repeat(64)), null, 'Invalid MAC must be rejected');

  assert.equal(
    buildApkAuthHandoffUrl(sampleSessionId, 'default'),
    `${AUTHORIZED_WEB_PORTAL_URL}/apk-auth?apkAuth=${sampleSessionId}`
  );
  assert.equal(
    buildApkAuthHandoffUrl(sampleSessionId, 'masjid-noor-4821'),
    `${AUTHORIZED_WEB_PORTAL_URL}/apk-auth?apkAuth=${sampleSessionId}&masjid=masjid-noor-4821`
  );
  assert.equal(
    buildPreviewFallbackAuthUrl(`${AUTHORIZED_WEB_PORTAL_URL}/apk-auth?apkAuth=${sampleSessionId}`),
    `${DEV_PREVIEW_WEB_PORTAL_URL}/apk-auth?apkAuth=${sampleSessionId}`
  );
  const returnIntentUrl = buildReturnToAndroidApkIntentUrl();
  assert.ok(returnIntentUrl.startsWith('intent:#Intent;'), 'Return intent must use Android intent:// launcher scheme');
  assert.ok(returnIntentUrl.includes(`package=${MOBILE_APK_PACKAGE_ID};`), 'Return intent must target com.masjid.alerts.app');
  assert.ok(returnIntentUrl.endsWith(';end'), 'Return intent must end with ;end');

  const appSrcForHandoff = fs.readFileSync('src/App.tsx', 'utf8');
  const swSrcForCache = fs.readFileSync('public/sw.js', 'utf8');
  const handoffSrc = fs.readFileSync('src/components/ApkAuthHandoffScreen.tsx', 'utf8');
  assert.ok(appSrcForHandoff.includes("window.location.pathname === '/apk-auth'"), 'App.tsx must handle /apk-auth directly at root without splash');
  assert.ok(handoffSrc.includes('buildReturnToAndroidApkIntentUrl'), 'ApkAuthHandoffScreen must return user to Android APK after sign-in');
  assert.ok(handoffSrc.includes('MasjidLineArtEmblem'), 'ApkAuthHandoffScreen must render minimal Mosque line-art emblem');
  assert.ok(swSrcForCache.includes("masjid-mobile-pwa-v7"), 'sw.js cache version must be bumped to v7');
  clearActiveApkGoogleSession();
  assert.equal(getActiveApkGoogleSession(), null);
  setActiveApkGoogleSession({
    uid: 'uid-owner-1',
    email: 'egsk2026@gmail.com',
    emailVerified: true,
    displayName: 'Masjid Owner',
    idToken: 'eyJ.mock.token',
    isOwner: true,
    isCoAdmin: false,
    masjidId: 'default',
    verifiedAt: Date.now(),
  });
  assert.equal(getActiveApkGoogleSession()?.email, 'egsk2026@gmail.com');
  clearActiveApkGoogleSession();
  assert.equal(getActiveApkGoogleSession(), null);

  // 7. Static security & UI invariants across server.ts, delegatedAccessLogic.ts, firebase.ts, MobileSkyHome.tsx & MasjidWorkspaceModal.tsx
  const serverSrc = fs.readFileSync('server.ts', 'utf8');
  const delegatedSrc = fs.readFileSync('src/utils/delegatedAccessLogic.ts', 'utf8');
  const firebaseSrc = fs.readFileSync('src/firebase.ts', 'utf8');
  const modalSrc = fs.readFileSync('src/components/MasjidWorkspaceModal.tsx', 'utf8');
  const skySrc = fs.readFileSync('src/components/MobileSkyHome.tsx', 'utf8');

  assert.ok(serverSrc.includes('/api/masjid-access-keys/verify'), 'server.ts must expose access key verification endpoint');
  assert.ok(serverSrc.includes('/api/apk-auth/start'), 'server.ts must expose APK OAuth start endpoint');
  assert.ok(serverSrc.includes('/api/apk-auth/complete'), 'server.ts must expose APK OAuth complete endpoint');
  assert.ok(serverSrc.includes('/api/apk-auth/poll'), 'server.ts must expose APK OAuth poll endpoint');
  assert.ok(serverSrc.includes('X-Masjid-Access-Key'), 'server.ts must support X-Masjid-Access-Key header');
  assert.ok(serverSrc.includes('verifyMasjidCoAdminInFirestore'), 'server.ts must verify Co-Admins via Firestore');
  assert.ok(!delegatedSrc.includes('localStorage.'), 'Raw keys and APK ID tokens must NEVER be persisted in localStorage');
  assert.ok(!delegatedSrc.includes('sessionStorage.'), 'Raw keys and APK ID tokens must NEVER be persisted in sessionStorage');
  assert.ok(firebaseSrc.includes('startApkGoogleSignInHandoff'), 'firebase.ts must expose Chrome OAuth handoff starter');
  assert.ok(firebaseSrc.includes('generateApkAuthHandoffSecret'), 'firebase.ts must start APK Google Sign-In locally with zero server dependency');
  assert.ok(firebaseSrc.includes('apk_auth_sessions'), 'firebase.ts must store and poll encrypted APK OAuth handoff sessions directly in Cloud Firestore');
  assert.ok(serverSrc.includes('verifyMasjidMasterPinHeader'), 'server.ts must authorize default Masjid Master Password (1995) PIN header');
  assert.equal(skySrc.includes('admin-pin-keypad'), false, 'MobileSkyHome Admin Login must omit on-screen numeric keypad');
  assert.ok(skySrc.includes('admin-pin-submit-btn'), 'MobileSkyHome Admin Login must render Unlock Admin Panel button');
  assert.ok(!skySrc.includes('admin-login-google-btn'), 'MobileSkyHome Admin Login must stay simple PIN-only without Google Sign-In');
  assert.ok(!modalSrc.includes('workspace-tab-access'), 'Masjid Creation modal must not show cluttered Switch/Access tabs');
  assert.ok(modalSrc.includes('startApkGoogleSignInHandoff'), 'Masjid Creation modal must support APK Chrome Google Sign-In');

  // 8. Verify public/MasjidMobile-Alerts.apk & dist/MasjidMobile-Alerts.apk embed the EXACT latest dist/assets/index-*.js
  //    containing the redesigned MobileSkyHome and simple Master Password (1995) Admin Login
  const pathMod = await import('node:path');
  const zlibMod = await import('node:zlib');
  const distAssetsDir = pathMod.resolve(process.cwd(), 'dist/assets');
  const latestJsFile = fs.readdirSync(distAssetsDir).find((f) => f.startsWith('index-') && f.endsWith('.js'));
  assert.ok(latestJsFile, 'dist/assets/index-*.js must exist after build');
  const expectedZipJsPath = `assets/www/assets/${latestJsFile}`;

  for (const apkRel of ['public/MasjidMobile-Alerts.apk', 'dist/MasjidMobile-Alerts.apk']) {
    const buf = fs.readFileSync(pathMod.resolve(process.cwd(), apkRel));
    const eocd = buf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    assert.ok(eocd >= 0, `${apkRel} must be a valid ZIP/APK`);
    const total = buf.readUInt16LE(eocd + 10);
    let pos = buf.readUInt32LE(eocd + 16);
    let foundJs: string | null = null;
    let foundHtml: string | null = null;
    for (let i = 0; i < total; i++) {
      const m = buf.readUInt16LE(pos + 10);
      const cs = buf.readUInt32LE(pos + 20);
      const nl = buf.readUInt16LE(pos + 28);
      const el = buf.readUInt16LE(pos + 30);
      const cl = buf.readUInt16LE(pos + 32);
      const lfh = buf.readUInt32LE(pos + 42);
      const nm = buf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
      pos += 46 + nl + el + cl;
      if (nm === expectedZipJsPath || nm === 'assets/www/index.html') {
        const ln = buf.readUInt16LE(lfh + 26);
        const le = buf.readUInt16LE(lfh + 28);
        const raw = buf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
        const txt = (m === 8 ? zlibMod.inflateRawSync(raw) : raw).toString('utf8');
        if (nm === expectedZipJsPath) foundJs = txt;
        if (nm === 'assets/www/index.html') foundHtml = txt;
      }
    }
    assert.ok(foundJs, `${apkRel} must embed exact latest bundle ${expectedZipJsPath}`);
    assert.ok(foundHtml && foundHtml.includes(`./assets/${latestJsFile}`), `${apkRel} index.html must reference ${latestJsFile}`);
    assert.ok(foundJs!.includes('mobile-sky-home'), `${apkRel} bundle must include redesigned MobileSkyHome UI`);
    assert.ok(foundJs!.includes('admin-pin-submit-btn'), `${apkRel} bundle must include simple Master Password (1995) Admin Login`);
    assert.equal(foundJs!.includes('admin-pin-keypad'), false, `${apkRel} bundle must NOT include on-screen numeric keypad`);
    assert.ok(foundJs!.includes('admin-pin-settings-card'), `${apkRel} bundle must include Admin Password PIN settings card`);
    assert.ok(foundJs!.includes('admin-home-button'), `${apkRel} bundle must include simplified Admin Home button`);
    assert.ok(foundJs!.includes('home-cal') && foundJs!.includes('-grid'), `${apkRel} bundle must include interactive monthly calendar grid`);
  }
});

test('Calendar logic computes accurate Gregorian dates, leap years, weekdays, month/year rollovers, and exact Hijri Islamic event dates without 30-day drift', async () => {
  const {
    isLeapYear,
    getDaysInMonth,
    shiftCalendarMonth,
    parseIsoDate,
    getWeekdayIndex,
    getWeekdayShortForIsoDate,
    formatReadableGregorianDate,
    buildMonthCalendarGrid,
  } = await import('./calendarLogic');
  const { computeHijriAndRamadan, getRamadanAndIslamicEventsCompanion } = await import('./prayerLogic');

  // 1. Leap year rules (standard + century + 400-year rules)
  assert.equal(isLeapYear(2024), true);
  assert.equal(isLeapYear(2026), false);
  assert.equal(isLeapYear(2028), true);
  assert.equal(isLeapYear(2000), true);
  assert.equal(isLeapYear(1900), false);
  assert.equal(isLeapYear(2100), false);

  // 2. Exact days per month
  assert.equal(getDaysInMonth(2024, 1), 29, 'Feb 2024 must have 29 days');
  assert.equal(getDaysInMonth(2026, 1), 28, 'Feb 2026 must have 28 days');
  assert.equal(getDaysInMonth(2028, 1), 29, 'Feb 2028 must have 29 days');
  assert.equal(getDaysInMonth(2026, 3), 30, 'Apr 2026 must have 30 days');
  assert.equal(getDaysInMonth(2026, 11), 31, 'Dec 2026 must have 31 days');

  // 3. Strict ISO date validation
  assert.deepEqual(parseIsoDate('2026-12-04'), { year: 2026, monthIndex0: 11, day: 4 });
  assert.equal(parseIsoDate('2026-02-29'), null, 'Non-leap Feb 29 must be rejected');
  assert.deepEqual(parseIsoDate('2024-02-29'), { year: 2024, monthIndex0: 1, day: 29 });
  assert.equal(parseIsoDate('2026-04-31'), null, 'April 31 must be rejected');

  // 4. Month & year navigation rollovers
  assert.deepEqual(shiftCalendarMonth(2026, 11, 1), { year: 2027, monthIndex0: 0 });
  assert.deepEqual(shiftCalendarMonth(2026, 0, -1), { year: 2025, monthIndex0: 11 });
  assert.deepEqual(shiftCalendarMonth(2026, 11, 12), { year: 2027, monthIndex0: 11 });
  assert.deepEqual(shiftCalendarMonth(2026, 11, -12), { year: 2025, monthIndex0: 11 });

  // 5. Exact weekday alignment (pure UTC, immune to browser TZ/DST)
  assert.equal(getWeekdayIndex(2026, 11, 4), 5, '2026-12-04 must be Friday (5)');
  assert.equal(getWeekdayShortForIsoDate('2026-12-04'), 'Fri');
  assert.equal(formatReadableGregorianDate('2026-12-04'), 'Friday, 4 Dec 2026');
  assert.equal(getWeekdayShortForIsoDate('2027-01-01'), 'Fri');
  assert.equal(getWeekdayShortForIsoDate('2024-02-29'), 'Thu');

  // 6. Full monthly calendar grid structure (Dec 2026: starts Tue Dec 1 -> 2 leading Nov days, 31 Dec days, 2 trailing Jan days = 35 cells)
  const dec2026 = buildMonthCalendarGrid(2026, 11, '2026-12-04', 0);
  assert.equal(dec2026.monthTitle, 'December 2026');
  assert.equal(dec2026.cells.length, 35);
  assert.equal(dec2026.cells[0].isoDate, '2026-11-29');
  assert.equal(dec2026.cells[0].inCurrentMonth, false);
  assert.equal(dec2026.cells[2].isoDate, '2026-12-01');
  assert.equal(dec2026.cells[2].weekdayIndex, 2, 'Dec 1, 2026 must align to Tuesday');
  assert.equal(dec2026.cells[2].inCurrentMonth, true);
  const todayCell = dec2026.cells.find((c) => c.isoDate === '2026-12-04');
  assert.ok(todayCell && todayCell.isToday && todayCell.isFriday, '2026-12-04 must be marked Today & Friday');
  assert.equal(dec2026.cells[32].isoDate, '2026-12-31');
  assert.equal(dec2026.cells[34].isoDate, '2027-01-02');
  assert.equal(dec2026.cells[34].inCurrentMonth, false);

  // 7. Leap-year February 2024 grid must contain Feb 29
  const feb2024 = buildMonthCalendarGrid(2024, 1, '2024-02-15', 0);
  const inMonthFeb2024 = feb2024.cells.filter((c) => c.inCurrentMonth);
  assert.equal(inMonthFeb2024.length, 29);
  assert.equal(inMonthFeb2024[28].isoDate, '2024-02-29');

  // 8. Verify getRamadanAndIslamicEventsCompanion has ZERO 30-day off-by-one-month bug
  const baseDate = new Date(2026, 11, 4, 12, 0, 0); // Dec 4, 2026
  const companion = getRamadanAndIslamicEventsCompanion(baseDate, 0);
  const baseUtc = Date.UTC(2026, 11, 4);
  for (const ev of companion.upcomingEvents) {
    assert.ok(ev.gregorianDateIso, `${ev.id} must include exact gregorianDateIso`);
    assert.ok(ev.gregorianDateLabel, `${ev.id} must include readable gregorianDateLabel`);
    const parsed = parseIsoDate(ev.gregorianDateIso!);
    assert.ok(parsed, `${ev.id} gregorianDateIso must be a valid calendar date`);
    const targetUtc = Date.UTC(parsed!.year, parsed!.monthIndex0, parsed!.day);
    const exactDiffDays = Math.round((targetUtc - baseUtc) / 86400000);
    assert.equal(ev.daysRemaining, exactDiffDays, `${ev.id} daysRemaining must equal exact UTC day delta`);
    const verifyHijri = computeHijriAndRamadan(new Date(parsed!.year, parsed!.monthIndex0, parsed!.day, 12, 0, 0), 0);
    assert.equal(verifyHijri.monthIndex + 1, ev.hijriMonth, `${ev.id} Hijri month must match on ${ev.gregorianDateIso}`);
    assert.equal(verifyHijri.day, ev.hijriDay, `${ev.id} Hijri day must match on ${ev.gregorianDateIso}`);
  }
  // On the exact day of an event (e.g. 1st Ramadan), daysRemaining MUST be 0 (not 30!)
  const ramEv = companion.upcomingEvents.find((e) => e.id === 'ramadan-start')!;
  const ramParsed = parseIsoDate(ramEv.gregorianDateIso!)!;
  const onRamadanDay1 = getRamadanAndIslamicEventsCompanion(
    new Date(ramParsed.year, ramParsed.monthIndex0, ramParsed.day, 12, 0, 0),
    0
  );
  assert.equal(
    onRamadanDay1.upcomingEvents.find((e) => e.id === 'ramadan-start')?.daysRemaining,
    0,
    'On 1st Ramadan itself, daysRemaining must be exactly 0 (not shifted by 30 days)'
  );
});

test('Admin Page 1995 header removes hamburger menu, Masjid name, Back and Refresh buttons and displays only Masjid logo, Home button, and Save & Sync', async () => {
  const fs = await import('node:fs');
  const mobileSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  const headerStart = mobileSrc.indexOf('data-testid="mobile-admin-header"');
  assert.ok(headerStart > 0, 'MobileSettingsWeb must contain mobile-admin-header');
  const headerEnd = mobileSrc.indexOf('</header>', headerStart);
  assert.ok(headerEnd > headerStart, 'mobile-admin-header must close cleanly');
  const headerBlock = mobileSrc.slice(headerStart, headerEnd);

  assert.equal(headerBlock.includes('left-menu-button'), false, 'Admin header must NOT contain hamburger menu button');
  assert.equal(headerBlock.includes('<Menu '), false, 'Admin header must NOT render Menu icon');
  assert.equal(headerBlock.includes('<h1'), false, 'Admin header must NOT display Masjid name beside logo');
  assert.equal(headerBlock.includes('<ArrowLeft'), false, 'Admin header must NOT render Back (ArrowLeft) button');
  assert.equal(headerBlock.includes('<RefreshCw'), false, 'Admin header must NOT render Refresh (RefreshCw) button');
  assert.equal(headerBlock.includes('data-testid="admin-header-logo"'), true, 'Admin header must display Masjid logo');
  assert.equal(headerBlock.includes('data-testid="admin-home-button"'), true, 'Admin header must render Home button');
  assert.equal(headerBlock.includes('<Home '), true, 'Admin header Home button must use Home icon');
  assert.equal(headerBlock.includes('data-testid="admin-save-sync-button"'), true, 'Admin header must retain Save & Sync button');
});

test('Ramadan Sehri & Iftar CSV template, UTF-8 parser, flexible date/time normalization, validation, and timetable population', async () => {
  const {
    RAMADAN_CSV_TEMPLATE_HEADERS,
    buildRamadanCsvTemplate,
    parseRawCsvText,
    normalizeFlexibleCsvDate,
    normalizeFlexibleCsvTime,
    detectCsvColumnsDeterministic,
    buildCsvImportPreview,
    revalidateCsvPreviewRows,
    applyCsvPreviewToTimetable,
  } = await import('./ramadanCsvLogic');
  const { normalizeRamadanManualTimetable } = await import('./prayerLogic');

  const baseTimetable = normalizeRamadanManualTimetable({
    enabled: false,
    hijriYear: 1448,
    startDate: '2027-02-08',
    totalDays: 30,
    entries: {
      '2027-02-08': { sehriEnd: '04:55', iftar: '17:48' },
    },
  });

  // 1. UTF-8 BOM CSV template contains exact required headers and 30 pre-populated dates
  const templateCsv = buildRamadanCsvTemplate(baseTimetable);
  assert.equal(templateCsv.startsWith('\uFEFF'), true, 'CSV template must include UTF-8 BOM');
  const parsedTemplate = parseRawCsvText(templateCsv);
  assert.deepEqual(
    parsedTemplate.headers,
    [...RAMADAN_CSV_TEMPLATE_HEADERS],
    'CSV template headers must be Date, Sehri End Time, Iftar Time'
  );
  assert.equal(parsedTemplate.rows.length, 30, 'CSV template must list all 30 Ramadan dates');
  assert.deepEqual(parsedTemplate.rows[0], ['2027-02-08', '04:55', '17:48']);
  assert.deepEqual(parsedTemplate.rows[1], ['2027-02-09', '', '']);

  // 2. Flexible date & time normalization rejects invalid calendar dates and bad times
  assert.equal(normalizeFlexibleCsvDate('2027-02-08'), '2027-02-08');
  assert.equal(normalizeFlexibleCsvDate('08/02/2027'), '2027-02-08');
  assert.equal(normalizeFlexibleCsvDate('8 Feb 2027'), '2027-02-08');
  assert.equal(normalizeFlexibleCsvDate('Feb 8, 2027'), '2027-02-08');
  assert.equal(normalizeFlexibleCsvDate('2027-02-29'), null, '2027 is not a leap year');
  assert.equal(normalizeFlexibleCsvDate('2027-04-31'), null, 'April has only 30 days');

  assert.equal(normalizeFlexibleCsvTime('04:55', 'sehri'), '04:55');
  assert.equal(normalizeFlexibleCsvTime('4:55 AM', 'sehri'), '04:55');
  assert.equal(normalizeFlexibleCsvTime('5:48 PM', 'iftar'), '17:48');
  assert.equal(normalizeFlexibleCsvTime('5.48 pm', 'iftar'), '17:48');
  assert.equal(normalizeFlexibleCsvTime('5:48', 'iftar'), '17:48');
  assert.equal(normalizeFlexibleCsvTime('25:99', 'sehri'), null);
  assert.equal(normalizeFlexibleCsvTime('not-a-time', 'iftar'), null);

  // 3. Deterministic column detection works for renamed English, Hinglish, and Hindi UTF-8 headers
  const renamedCsv = parseRawCsvText(
    '\uFEFFRoza Tarikh,Sahur Close,Maghrib Iftar\r\n08/02/2027,4:55 AM,5:48 PM\r\n09/02/2027,4:54 AM,5:49 PM\r\n'
  );
  const renamedMap = detectCsvColumnsDeterministic(renamedCsv.headers, renamedCsv.rows);
  assert.deepEqual(renamedMap, { dateCol: 0, sehriCol: 1, iftarCol: 2 });

  const hindiCsv = parseRawCsvText(
    'तारीख;सेहरी आख़िरी;इफ़्तार वक्त\n2027-02-08;04:55;17:48\n'
  );
  assert.equal(hindiCsv.delimiter, ';');
  const hindiMap = detectCsvColumnsDeterministic(hindiCsv.headers, hindiCsv.rows);
  assert.deepEqual(hindiMap, { dateCol: 0, sehriCol: 1, iftarCol: 2 });

  // 4. Preview highlights invalid dates, invalid times, Sehri >= Iftar, duplicates, and missing dates
  const messyCsv = parseRawCsvText(
    [
      'Date,Sehri End Time,Iftar Time',
      '2027-02-08,04:55,17:48',
      '2027-02-08,04:54,17:49', // duplicate date
      '2027-02-09,25:99,17:50', // invalid sehri
      '2027-02-10,18:30,17:51', // sehri >= iftar
      '2027-02-29,04:50,17:52', // invalid date
    ].join('\n')
  );
  const messyPreview = buildCsvImportPreview(
    messyCsv,
    { dateCol: 0, sehriCol: 1, iftarCol: 2 },
    '2027-02-08',
    30
  );
  assert.equal(messyPreview.canConfirmImport, false, 'Cannot confirm while errors or duplicates exist');
  assert.deepEqual(messyPreview.duplicateDates, ['2027-02-08']);
  assert.equal(messyPreview.rows[0].issues.includes('duplicate_date'), true);
  assert.equal(messyPreview.rows[1].issues.includes('duplicate_date'), true);
  assert.equal(messyPreview.rows[2].issues.includes('invalid_sehri'), true);
  assert.equal(messyPreview.rows[3].issues.includes('invalid_order'), true);
  assert.equal(messyPreview.rows[4].issues.includes('invalid_date'), true);
  assert.ok(messyPreview.missingDates.length > 20, 'Missing dates in 30-day range must be flagged');

  // 5. Fixing all rows enables confirmation and populates full 30-day timetable cleanly
  const fullMonthLines = ['Date,Sehri End Time,Iftar Time'];
  for (let i = 0; i < 30; i++) {
    const d = new Date(Date.UTC(2027, 1, 8 + i));
    const iso = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
    fullMonthLines.push(`${iso},04:${String(55 - Math.min(i, 30)).padStart(2, '0')},17:${String(48 + Math.min(i, 11)).padStart(2, '0')}`);
  }
  const fullParsed = parseRawCsvText(fullMonthLines.join('\n'));
  const fullAnalysis = revalidateCsvPreviewRows(
    fullParsed.rows.map((cols, idx) => ({
      rowId: `r-${idx}`,
      sourceRowNumber: idx + 2,
      rawDate: cols[0],
      rawSehri: cols[1],
      rawIftar: cols[2],
    })),
    '2027-02-08',
    30
  );
  assert.equal(fullAnalysis.canConfirmImport, true);
  assert.equal(fullAnalysis.validCount, 30);
  assert.equal(fullAnalysis.missingDates.length, 0);
  assert.equal(fullAnalysis.duplicateDates.length, 0);

  const populated = applyCsvPreviewToTimetable(baseTimetable, fullAnalysis, {
    enableManualMode: true,
  });
  assert.equal(populated.enabled, true);
  assert.equal(populated.startDate, '2027-02-08');
  assert.equal(populated.totalDays, 30);
  assert.equal(Object.keys(populated.entries).length, 30);
  assert.deepEqual(populated.entries['2027-02-08'], { sehriEnd: '04:55', iftar: '17:48' });
  assert.deepEqual(populated.entries['2027-03-09'], { sehriEnd: '04:26', iftar: '17:59' });
});

test('Ramadan CSV import integrates server-side Gemini AI route and keeps existing manual timetable inputs intact', async () => {
  const fs = await import('node:fs');
  const serverSrc = fs.readFileSync('server.ts', 'utf8');
  const panelSrc = fs.readFileSync('src/components/SehriIftarSettingsPanel.tsx', 'utf8');
  const csvUiSrc = fs.readFileSync('src/components/RamadanCsvImportSection.tsx', 'utf8');

  assert.equal(
    serverSrc.includes("app.post('/api/ai/recognize-ramadan-csv'"),
    true,
    'server.ts must define POST /api/ai/recognize-ramadan-csv'
  );
  const routeStart = serverSrc.indexOf("app.post('/api/ai/recognize-ramadan-csv'");
  const routeSlice = serverSrc.slice(routeStart, routeStart + 3800);
  assert.equal(routeSlice.includes("model: 'gemini-4-hydrogen'"), true, 'CSV AI route must use gemini-4-hydrogen');
  assert.equal(routeSlice.includes('responseSchema'), true, 'CSV AI route must enforce structured JSON responseSchema');

  assert.equal(panelSrc.includes('<RamadanCsvImportSection'), true, 'SehriIftarSettingsPanel must mount RamadanCsvImportSection');
  assert.equal(panelSrc.includes('btn-save-ramadan-timetable'), true, 'Existing Save Ramadan Timetable button must remain intact');
  assert.equal(panelSrc.includes('ramadan-row-'), true, 'Existing manual Ramadan day entry rows must remain intact');

  assert.equal(csvUiSrc.includes('btn-download-ramadan-csv-template'), true, 'CSV UI must render Download CSV Template button');
  assert.equal(csvUiSrc.includes('btn-upload-ramadan-csv'), true, 'CSV UI must render Upload CSV File button');
  assert.equal(csvUiSrc.includes('ramadan-csv-preview-panel'), true, 'CSV UI must render preview & confirmation panel');
});

test('Mobile app applies Apple iOS 26 / visionOS Liquid Glass material across cards, floating dock, sheets, and admin header', async () => {
  const fs = await import('node:fs');
  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  const skyHomeSrc = fs.readFileSync('src/components/MobileSkyHome.tsx', 'utf8');
  const mobileAdminSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');

  for (const cls of [
    '.apple-liquid-glass',
    '.apple-liquid-glass-dark',
    '.apple-liquid-glass-pill',
    '.apple-liquid-glass-dock',
    '.apple-liquid-glass-dock-dark',
    '.apple-liquid-dock-active',
    '.apple-liquid-glass-sheet',
    '.apple-liquid-glass-modal',
    'prefers-reduced-motion: reduce',
  ]) {
    assert.equal(cssSrc.includes(cls), true, `index.css must define ${cls}`);
  }

  assert.equal(skyHomeSrc.includes('data-glass-style="apple-liquid-glass"'), true);
  assert.equal(skyHomeSrc.includes('apple-liquid-glass-dock'), true);
  assert.equal(skyHomeSrc.includes('apple-liquid-dock-active'), true);
  assert.equal(skyHomeSrc.includes('apple-liquid-glass-modal'), true);
  assert.equal(skyHomeSrc.includes('apple-liquid-glass-pill'), true);

  assert.equal(mobileAdminSrc.includes('data-glass-style="apple-liquid-glass"'), true);
  assert.equal(mobileAdminSrc.includes('apple-liquid-glass-dock'), true);
  assert.equal(mobileAdminSrc.includes('Tap to Continue'), false, 'Mobile splash screen must not render Tap to Continue button');
  assert.equal(mobileAdminSrc.includes('splash-enter-btn'), false, 'Mobile splash screen must not render splash-enter-btn');
});

test('Mobile splash screen uses fast pure-SVG Jama Masjid emblem with zero video overhead and clean Mobile APK packaging', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');

  const splashSrc = fs.readFileSync('src/components/MobileSplashScreen.tsx', 'utf8');
  const mobileSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  const cssSrc = fs.readFileSync('src/index.css', 'utf8');

  // Verify dedicated lightweight pure-SVG splash component contains exact user emblem elements
  assert.equal(splashSrc.includes('data-testid="mobile-splash-screen"'), true);
  assert.equal(splashSrc.includes('data-testid="mobile-splash-emblem"'), true);
  assert.equal(splashSrc.includes('viewBox="0 0 400 400"'), true);
  assert.equal(splashSrc.includes('id="ms-goldRingGrad"'), true);
  assert.equal(splashSrc.includes('id="ms-domeGreenGrad"'), true);
  assert.equal(splashSrc.includes('id="ms-minaretWallGrad"'), true);
  assert.equal(splashSrc.includes('id="ms-terracottaGrad"'), true);
  assert.equal(splashSrc.includes('id="ms-innerRingClip"'), true);
  assert.equal(splashSrc.includes('id="ms-onionDomeClip"'), true);
  assert.equal(splashSrc.includes('masjid-sp-1'), true);
  assert.equal(splashSrc.includes('masjid-sp-6'), true);
  assert.equal(splashSrc.includes('Jama Masjid App'), true);
  assert.equal(splashSrc.includes('<video'), false, 'MobileSplashScreen must never render a <video> element');

  // Verify MobileSettingsWeb wires MobileSplashScreen with fast auto-dismiss and zero MP4 video refs
  assert.equal(mobileSrc.includes('<MobileSplashScreen'), true);
  assert.equal(mobileSrc.includes('MOBILE_SPLASH_AUTO_DISMISS_MS'), true);
  assert.equal(mobileSrc.includes('data-testid="mobile-splash-video"'), false);
  assert.equal(mobileSrc.includes('mobile-splash.mp4'), false);

  // Verify CSS defines the warm off-white radial gradient and clockwise stroke-draw entrance keyframes
  assert.equal(cssSrc.includes('radial-gradient(circle at 50% 45%, #FFF8E6 0%, #FDFBF7 52%, #F9F6F0 100%)'), true);
  assert.equal(cssSrc.includes('@keyframes msGlowPulseIn'), true);
  assert.equal(cssSrc.includes('@keyframes msRingDrawClockwise'), true);
  assert.equal(cssSrc.includes('@keyframes msElementRiseIn'), true);
  assert.equal(cssSrc.includes('@keyframes msSparklePop'), true);
  assert.equal(cssSrc.includes('@keyframes msTitleFadeUp'), true);
  assert.equal(cssSrc.includes('#1D1D1F'), true, 'Title must use crisp Apple charcoal #1D1D1F matching reference video');
  assert.equal(splashSrc.includes('mobile-splash-ring-arc'), true, 'Ring must use clockwise stroke-draw arc path');
  assert.equal(splashSrc.includes('masjid-mobile-splash-bar'), false, 'Reference video has no accent underline bar under Jama Masjid App');
  assert.equal(cssSrc.includes('.mobile-splash-video-media'), false, 'Obsolete mobile video splash CSS should be removed');

  const serverSrc = fs.readFileSync('server.ts', 'utf8');

  // Verify old slow mobile-splash.mp4 file is completely deleted from public/ and dist/
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'public/assets/mobile-splash.mp4')), false, 'Old public/assets/mobile-splash.mp4 must be removed from project');
  assert.equal(fs.existsSync(path.resolve(process.cwd(), 'dist/assets/mobile-splash.mp4')), false, 'Old dist/assets/mobile-splash.mp4 must not exist');

  // Verify server.ts refuses stale Mobile APKs and auto-builds fresh APKs if dist/ is missing or stale
  assert.equal(serverSrc.includes('isFreshNewMobileApk'), true, 'server.ts must validate Mobile APK freshness before serving');
  assert.equal(serverSrc.includes('ensureFreshApksReady'), true, 'server.ts must auto-build fresh APKs when dist/ is missing or stale');

  // Verify both public and dist Mobile APKs are v52 and pack ZERO mobile-splash.mp4 entries
  for (const apkRel of ['public/MasjidMobile-Alerts.apk', 'dist/MasjidMobile-Alerts.apk']) {
    const apk = fs.readFileSync(path.resolve(process.cwd(), apkRel));
    const eocdOffset = apk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
    const total = apk.readUInt16LE(eocdOffset + 10);
    let pos = apk.readUInt32LE(eocdOffset + 16);
    let mp4Matches = 0;
    for (let i = 0; i < total; i++) {
      const nameLen = apk.readUInt16LE(pos + 28);
      const extraLen = apk.readUInt16LE(pos + 30);
      const commentLen = apk.readUInt16LE(pos + 32);
      const name = apk.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
      pos += 46 + nameLen + extraLen + commentLen;
      if (name.endsWith('mobile-splash.mp4')) {
        mp4Matches++;
      }
    }
    assert.equal(mp4Matches, 0, `${apkRel} must contain 0 mobile-splash.mp4 entries`);
  }
});

test('Time Change Alert Card reliably appears after Settings delay, second edits, post-quiet-buffer edits, and Mobile Web / Config Studio tab switches', async () => {
  const fs = await import('node:fs');
  const {
    detectPrayerTimeChanges,
    evaluateAmbientCardState,
    persistManualPrayerTimeChangesToStorage,
  } = await import('./ambientCardLogic');

  const basePrayers = [
    { name: 'फज्र', en: 'FAJR', adhan: '04:45', jamaat: '05:15', on: true },
    { name: 'ज़ुहर', en: 'DHUHR', adhan: '12:15', jamaat: '12:45', on: true },
    { name: 'अस्र', en: 'ASR', adhan: '15:45', jamaat: '16:00', on: true },
    { name: 'मग़रिब', en: 'MAGHRIB', adhan: '17:15', jamaat: '17:20', on: true, auto: false },
    { name: 'इशा', en: 'ISHA', adhan: '19:00', jamaat: '19:15', on: true },
  ];

  // 1. Multiple edits: older change at 08:00:00 (2 min ago), new edit at 08:02:00 -> MUST appear immediately at 08:02:00
  const edit1Prayers = basePrayers.map((p, idx) => (idx === 1 ? { ...p, jamaat: '12:50' } : p));
  const edit2Prayers = edit1Prayers.map((p, idx) => (idx === 2 ? { ...p, jamaat: '16:10' } : p));
  const c1 = detectPrayerTimeChanges(basePrayers, edit1Prayers, new Date('2026-12-10T08:00:00'));
  const c2 = detectPrayerTimeChanges(edit1Prayers, edit2Prayers, new Date('2026-12-10T08:02:00'));
  const combined = [...c2, ...c1];

  const evalImmediate = evaluateAmbientCardState({
    nowDate: new Date('2026-12-10T08:02:00'),
    prayers: edit2Prayers,
    prayerChanges: combined,
    lastActiveNamazFinishedAtMs: 0,
    isPriorityScreenActive: false,
  });
  assert.equal(evalImmediate.open, true, 'New manual change made mid-gap must open immediately');
  assert.equal(evalImmediate.kind, 'prayer_change');

  // 2. Fresh manual edit made hours AFTER an earlier Active Namaz finished (quiet buffer already passed) MUST appear immediately
  const dhuhrEndedMs = new Date('2026-12-10T13:00:00').getTime();
  const lateEditPrayers = basePrayers.map((p, idx) => (idx === 4 ? { ...p, jamaat: '19:30' } : p));
  const lateChange = detectPrayerTimeChanges(basePrayers, lateEditPrayers, new Date('2026-12-10T16:02:00'));
  const evalLate = evaluateAmbientCardState({
    nowDate: new Date('2026-12-10T16:02:00'),
    prayers: lateEditPrayers,
    prayerChanges: lateChange,
    lastActiveNamazFinishedAtMs: dhuhrEndedMs,
    isPriorityScreenActive: false,
  });
  assert.equal(evalLate.open, true, 'Fresh manual edit hours after earlier Active Namaz must appear immediately');
  assert.equal(evalLate.kind, 'prayer_change');

  // While a change made DURING the 5-minute post-Active-Namaz quiet buffer still respects the quiet buffer
  const duringQuietChange = detectPrayerTimeChanges(basePrayers, lateEditPrayers, new Date('2026-12-10T13:02:00'));
  const evalQuiet = evaluateAmbientCardState({
    nowDate: new Date('2026-12-10T13:02:00'),
    prayers: lateEditPrayers,
    prayerChanges: duringQuietChange,
    lastActiveNamazFinishedAtMs: dhuhrEndedMs,
    isPriorityScreenActive: false,
  });
  assert.equal(evalQuiet.open, false, 'Must still respect 5-minute quiet buffer right after Active Namaz');

  const evalAfterQuiet = evaluateAmbientCardState({
    nowDate: new Date('2026-12-10T13:05:00'),
    prayers: lateEditPrayers,
    prayerChanges: duringQuietChange,
    lastActiveNamazFinishedAtMs: dhuhrEndedMs,
    isPriorityScreenActive: false,
  });
  assert.equal(evalAfterQuiet.open, true, 'Must appear right when 5-minute quiet buffer ends');

  // 3. persistManualPrayerTimeChangesToStorage writes whole-second aligned records to masjid-scoped localStorage
  const lsStore = new Map<string, string>();
  const g = globalThis as any;
  const prevWin = g.window;
  const prevLs = g.localStorage;
  g.localStorage = {
    getItem: (k: string) => lsStore.get(k) ?? null,
    setItem: (k: string, v: string) => lsStore.set(k, String(v)),
    removeItem: (k: string) => lsStore.delete(k),
  };
  g.window = { localStorage: g.localStorage };
  try {
    const saved = persistManualPrayerTimeChangesToStorage(
      'default',
      basePrayers,
      edit1Prayers,
      new Date('2026-12-10T09:10:05.789')
    );
    assert.equal(saved.length, 1);
    assert.equal(saved[0].prayerKey, 'dhuhr');
    assert.equal(saved[0].changedAtMs % 1000, 0, 'Persisted changedAtMs must be whole-second aligned');
    const storedRaw = lsStore.get('masjid_ambient_prayer_changes_default');
    assert.ok(storedRaw && storedRaw.includes('dhuhr'));
  } finally {
    g.window = prevWin;
    g.localStorage = prevLs;
  }

  // 4. Verify wiring across TV Settings close re-anchor, MobileSettingsWeb, and ConfigEditor
  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  const mobileSrc = fs.readFileSync('src/components/MobileSettingsWeb.tsx', 'utf8');
  const configSrc = fs.readFileSync('src/components/ConfigEditor.tsx', 'utf8');
  assert.equal(tvSrc.includes('settingsOpenedAtIstMsRef'), true, 'TvSimulator must re-anchor changes when Settings closes');
  assert.equal(tvSrc.includes('isFreshRemoteUpdateOverCachedLocal'), true, 'TvSimulator must detect fresh remote Mobile App updates over cached local config');
  assert.equal(mobileSrc.includes('persistManualPrayerTimeChangesToStorage'), true, 'MobileSettingsWeb must persist manual prayer changes to TV ambient queue');
  assert.equal(configSrc.includes('persistManualPrayerTimeChangesToStorage'), true, 'ConfigEditor must persist manual prayer changes to TV ambient queue');
});

test('MasjidHorizonCountdownScreen builds closed 12-lobe scalloped rosette dial, avoids nested backdrop-filter, and wires exclusively to Theme-4', async () => {
  const fs = await import('node:fs');
  const {
    buildScallopedRosettePath,
    resolveHorizonCountdownProgressPalette,
  } = await import('../components/MasjidHorizonCountdownScreen');

  const pathD = buildScallopedRosettePath(221, 221, 152, 13.5, 12, 180);
  assert.ok(pathD.startsWith('M') && pathD.endsWith('Z'), 'Scalloped rosette SVG path must be closed');
  const coords = [...pathD.matchAll(/[ML]([\d.]+),([\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  assert.equal(coords.length, 180, 'Rosette path must emit 180 smooth sample points');
  const radii = coords.map(([x, y]) => Math.hypot(x - 221, y - 221));
  const minR = Math.min(...radii);
  const maxR = Math.max(...radii);
  assert.ok(minR >= 137 && minR <= 140, `Expected valley radius near 138.5, got ${minR}`);
  assert.ok(maxR >= 164 && maxR <= 167, `Expected peak radius near 165.5, got ${maxR}`);

  // All 5 prayer phases produce distinct non-urgent progress bar gradients
  const phases = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  const phaseSignatures = new Set(
    phases.map((p) => {
      const pal = resolveHorizonCountdownProgressPalette(p, false);
      assert.equal(pal.isUrgent, false);
      return pal.gradientStops.join('|');
    })
  );
  assert.equal(phaseSignatures.size, 5, 'Every prayer phase (Fajr/Dhuhr/Asr/Maghrib/Isha) must have a distinct progress bar color gradient');
  const fajrPal = resolveHorizonCountdownProgressPalette('fajr', false);
  assert.deepEqual(
    fajrPal.gradientStops,
    ['#D946EF', '#F472B6', '#FFCF9E'],
    'Fajr progress bar must use high-contrast Dawn Orchid-Rose-Peach gradient against indigo twilight dial'
  );

  // Final-minute (<= 60s) rule matches all other themes uniformly across every phase
  for (const p of phases) {
    const urgent = resolveHorizonCountdownProgressPalette(p, true);
    assert.equal(urgent.isUrgent, true);
    assert.deepEqual(urgent.gradientStops, ['#F43F5E', '#FB923C', '#FACC15']);
    assert.equal(urgent.accentColor, '#FB7185');
  }

  const horizonCdSrc = fs.readFileSync('src/components/MasjidHorizonCountdownScreen.tsx', 'utf8');
  assert.equal(
    /backdropFilter|WebkitBackdropFilter|backdrop-blur/.test(horizonCdSrc),
    false,
    'MasjidHorizonCountdownScreen must not nest backdrop-filter over tv-countdown-blur-overlay'
  );
  assert.ok(horizonCdSrc.includes('data-weather-surface="countdown-card"'), 'Circular dial must tag weather surface for rain/snow physics');
  assert.ok(horizonCdSrc.includes('data-weather-shape="circle"'), 'Circular dial must tag circle shape for curved bezel droplets');
  // Must match all other themes' exact content & positions (except the scalloped countdown clock itself) with zero extra cards/captions
  assert.equal(horizonCdSrc.includes('LOCAL TIME • मौजूदा वक़्त'), false, 'Extra LOCAL TIME caption must be removed to match other themes');
  assert.equal(horizonCdSrc.includes('JAMAAT TIME'), false, 'Extra Jamaat/Adhan frosted card must be removed to match other themes');
  assert.equal(horizonCdSrc.includes('countdown-horizon-time-card'), false, 'Extra time card must be removed');
  assert.equal(horizonCdSrc.includes('marginLeft'), false, 'Countdown dial must be dead-center matching other themes');
  assert.ok(horizonCdSrc.includes("top: 'calc(50% - 14px)'"), 'Left prayer label must match vertical center position of other themes');
  assert.ok(horizonCdSrc.includes('left-[26px]'), 'Left prayer label must align at left-[26px] matching other themes');

  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(tvSrc.includes('<MasjidHorizonCountdownScreen'), 'TvSimulator must render MasjidHorizonCountdownScreen when horizonSpec is active');
  assert.ok(tvSrc.includes('data-testid="tv-time-theme-demo-toggle"'), 'TvSimulator must expose Time Theme Demo Mode toggle');

  // Verify pure Time Theme Demo Mode cycling logic across all 5 prayer phases
  const {
    TIME_THEME_DEMO_ORDER,
    getNextTimeThemeDemoPhase,
    getPrayerIndexForDemoPhase,
  } = await import('./timeThemeDemo');
  assert.deepEqual(TIME_THEME_DEMO_ORDER, ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']);
  assert.equal(getNextTimeThemeDemoPhase(null), 'fajr');
  assert.equal(getNextTimeThemeDemoPhase('auto'), 'fajr');
  assert.equal(getNextTimeThemeDemoPhase('fajr'), 'dhuhr');
  assert.equal(getNextTimeThemeDemoPhase('dhuhr'), 'asr');
  assert.equal(getNextTimeThemeDemoPhase('asr'), 'maghrib');
  assert.equal(getNextTimeThemeDemoPhase('maghrib'), 'isha');
  assert.equal(getNextTimeThemeDemoPhase('isha'), 'fajr');
  assert.equal(getPrayerIndexForDemoPhase('auto'), null);
  assert.equal(getPrayerIndexForDemoPhase('fajr'), 0);
  assert.equal(getPrayerIndexForDemoPhase('dhuhr'), 1);
  assert.equal(getPrayerIndexForDemoPhase('asr'), 2);
  assert.equal(getPrayerIndexForDemoPhase('maghrib'), 3);
  assert.equal(getPrayerIndexForDemoPhase('isha'), 4);

  // Verify phase-harmonized NEXT/CURRENT prayer badge box colors on Masjid Horizon Dynamic
  const { resolveHorizonPrayerBadgeStyle } = await import('./horizonBadgeStyle');
  const nextBadgeBackgrounds = new Set(
    phases.map((p) => {
      const nextStyle = resolveHorizonPrayerBadgeStyle(p, false);
      const curStyle = resolveHorizonPrayerBadgeStyle(p, true);
      assert.ok(nextStyle.background.includes('linear-gradient'), `NEXT badge for ${p} must use luminous gradient`);
      assert.notEqual(nextStyle.background, curStyle.background, `NEXT and CURRENT badges must visually distinguish in ${p}`);
      assert.equal(curStyle.borderColor, '#6EE7B7', 'CURRENT badge uses crisp emerald-teal jewel border matching sapphire glass card');
      return nextStyle.background;
    })
  );
  assert.equal(nextBadgeBackgrounds.size, 5, 'Every prayer phase must have its own tailored NEXT badge color');
  assert.ok(tvSrc.includes('resolveHorizonPrayerBadgeStyle'), 'TvSimulator must apply resolveHorizonPrayerBadgeStyle to Theme-4 prayer badges');
});

test('TV all-white text policy applies exclusively to Masjid Horizon Dynamic while preserving original colors on all other themes', async () => {
  const fs = await import('node:fs');
  const {
    TV_ALL_WHITE_TEXT_ENABLED,
    TV_PURE_WHITE_TEXT,
    resolveTvWhiteTextActive,
    resolveWhiteTextPillSurface,
  } = await import('./tvWhiteTextPolicy');
  const { resolveHorizonPrayerBadgeStyle } = await import('./horizonBadgeStyle');

  assert.equal(TV_ALL_WHITE_TEXT_ENABLED, true);
  assert.equal(TV_PURE_WHITE_TEXT, '#FFFFFF');
  assert.equal(resolveTvWhiteTextActive(true), true, 'Masjid Horizon theme must activate pure white TV text');
  assert.equal(resolveTvWhiteTextActive(false), false, 'Every non-Masjid-Horizon theme must keep its original text colors untouched');

  const pill = resolveWhiteTextPillSurface('#F5D78E');
  assert.equal(pill.color, '#FFFFFF');
  assert.equal(pill.borderColor, '#F5D78E');
  assert.ok(pill.backgroundColor.includes('rgba('), 'High-contrast pill must use deep translucent dark backing');

  const phases = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
  for (const p of phases) {
    assert.equal(resolveHorizonPrayerBadgeStyle(p, false).color, '#FFFFFF', `NEXT badge for ${p} must use pure #FFFFFF text`);
    assert.equal(resolveHorizonPrayerBadgeStyle(p, true).color, '#FFFFFF', `CURRENT badge for ${p} must use pure #FFFFFF text`);
  }

  const cssSrc = fs.readFileSync('src/index.css', 'utf8');
  assert.ok(
    cssSrc.includes('[data-testid="tv-canvas-stage"][data-tv-white-text="true"] [data-tv-display-screen] *:not(svg):not(svg *)'),
    'index.css must scope pure white text strictly to data-tv-white-text="true" while excluding SVG clocks/icons'
  );
  assert.ok(cssSrc.includes('color: #FFFFFF !important;'), 'index.css must enforce pure #FFFFFF display text when active');

  const tvSrc = fs.readFileSync('src/components/TvSimulator.tsx', 'utf8');
  assert.ok(
    tvSrc.includes('resolveTvWhiteTextActive(Boolean(horizonSpec))'),
    'TvSimulator must activate white text ONLY when Masjid Horizon (horizonSpec) is active'
  );
  assert.ok(tvSrc.includes('data-tv-white-text={isTvWhiteTextActive'), 'TvSimulator must bind data-tv-white-text on tv-canvas-stage');
  assert.ok(tvSrc.includes('data-tv-display-screen="main"'), 'Main screen must opt into white text display layer');
  assert.ok(tvSrc.includes('data-tv-display-screen="countdown"'), 'Countdown screen must opt into white text display layer');
  assert.ok(tvSrc.includes('data-tv-display-screen="active-namaz"'), 'Active namaz screen must opt into white text display layer');

  const ramadanSrc = fs.readFileSync('src/components/RamadanActiveScreen.tsx', 'utf8');
  assert.ok(ramadanSrc.includes('data-tv-display-screen="ramadan-active"'), 'RamadanActiveScreen must opt into white text display layer');

  const packSrc = fs.readFileSync('src/components/MasjidThemePack.tsx', 'utf8');
  assert.ok(
    packSrc.includes("color: v ? v.rightBadgeText : '#FFFFFF'"),
    'MasjidThemePack AmbientCard right badge must preserve each non-Horizon theme original rightBadgeText'
  );

  // Verify Islamic calendar (Hijri date) renders in sky-harmonized colors for Masjid Horizon and preserves original themeAccentColor on all other themes
  const {
    HORIZON_ISLAMIC_CALENDAR_COLORS,
    resolveIslamicCalendarColor,
  } = await import('./tvWhiteTextPolicy');
  const horizonColors = new Set(
    phases.map((p) => resolveIslamicCalendarColor({ themeId: 'masjid_horizon', horizonVariant: p }))
  );
  assert.equal(horizonColors.size, 5, 'All 5 Masjid Horizon phases must produce distinct Hijri calendar colors');
  for (const p of phases) {
    assert.equal(
      resolveIslamicCalendarColor({ themeId: 'masjid_horizon', horizonVariant: p }),
      HORIZON_ISLAMIC_CALENDAR_COLORS[p]
    );
    assert.notEqual(HORIZON_ISLAMIC_CALENDAR_COLORS[p].toUpperCase(), '#FFFFFF');
  }
  assert.equal(
    resolveIslamicCalendarColor({ themeId: 'gold-dust', themeAccentColor: '#F5C518' }),
    '#F5C518',
    'Non-Horizon themes must preserve their exact original accent color for Hijri date'
  );
  assert.equal(
    resolveIslamicCalendarColor({ themeId: 'lg_macos_tahoe_emerald', themeAccentColor: '#D4AF37' }),
    '#D4AF37',
    'Apple Liquid Glass themes must preserve their exact original accentGold untouched'
  );
  assert.ok(
    cssSrc.includes(':not([data-tv-hijri-accent="true"])'),
    'index.css must exempt data-tv-hijri-accent="true" from the all-white text override'
  );
  assert.ok(
    tvSrc.includes('data-tv-hijri-accent="true"'),
    'TvSimulator must mark Hijri calendar spans with data-tv-hijri-accent="true"'
  );
});

test('Theme-4 (Masjid Horizon Dynamic) matches Ambient, Time Alert, and Prohibited cards to all 5 dynamic prayer-time phases', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const { getTvThemeById, resolveAmbientCardThemeStyle } = await import('./tvThemes');
  const { getMasjidHorizonSpec, MASJID_HORIZON_VARIANT_ORDER } = await import('./masjidHorizonTheme');
  const { resolveHorizonPrayerBadgeStyle } = await import('./horizonBadgeStyle');

  const horizonTheme = getTvThemeById('masjid_horizon');
  assert.equal(horizonTheme.source, 'horizon-dynamic');

  const alertGradients = new Set<string>();
  const alertBadges = new Set<string>();
  const rightPanels = new Set<string>();

  for (const phase of MASJID_HORIZON_VARIANT_ORDER) {
    const spec = getMasjidHorizonSpec(phase);
    const style = resolveAmbientCardThemeStyle({ ...horizonTheme, horizonSpec: spec });
    assert.ok(style, `Theme-4 phase "${phase}" must resolve an AmbientCardThemeVariant`);
    assert.equal(style.family, 'theme-4');
    assert.equal(style.themeId, 'masjid_horizon');
    assert.equal(style.isLight, false);
    assert.equal(style.useAppleWatchDial, false, 'Theme-4 must keep the pure white analog clock face');
    assert.equal(style.showGeometricFiligree, false, 'Theme-4 cards use clean modern sapphire frosted glass');
    assert.equal(style.outerRadiusPx, 14);
    assert.equal(style.innerRadiusPx, 12);

    // Outer glass & right-panel hero card match Theme-4 main screen exactly
    assert.equal(style.surfaceGradient, spec.glassBackground);
    assert.equal(style.surfaceBorder, spec.edgeBorder);
    assert.equal(style.rightPanelGradient, spec.highlightBackground);
    assert.equal(style.rightPanelBorder, spec.highlightBorder);
    assert.equal(style.rightPanelShadow, spec.highlightShadow);

    // Time Alert & Ambient Reflection badges match Theme-4 jewel pill style
    const expectedNextBadge = resolveHorizonPrayerBadgeStyle(phase, false);
    assert.equal(style.alertBorder, spec.highlightBorder);
    assert.equal(style.alertBadgeBg, expectedNextBadge.background);
    assert.equal(style.alertBadgeBorder, expectedNextBadge.borderColor);
    assert.equal(style.alertBadgeText, '#FFFFFF');
    assert.equal(style.reflectionBadgeBg, expectedNextBadge.background);
    assert.equal(style.rightBadgeBg, expectedNextBadge.background);

    // Prohibited card uses crisp crimson-ruby jewel styling over sapphire glass
    assert.ok(style.prohibitedBadgeBg.includes('linear-gradient'));
    assert.equal(style.prohibitedBadgeText, '#FFFFFF');
    assert.ok(style.prohibitedBoxBg.includes('rgba('));
    assert.ok(style.prohibitedProgressGradient.includes('linear-gradient'));

    alertGradients.add(style.alertProgressGradient);
    alertBadges.add(style.alertBadgeBg);
    rightPanels.add(style.rightPanelGradient);
  }

  assert.equal(alertGradients.size, 5, 'All 5 phases must have distinct Time Alert progress bar gradients');
  assert.equal(alertBadges.size, 5, 'All 5 phases must have distinct phase-matched jewel badge gradients');
  assert.equal(rightPanels.size, 5, 'All 5 phases must have distinct right-panel hero card gradients');

  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const packSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'), 'utf8');
  assert.ok(tvSrc.includes('horizonSpec,'), 'TvSimulator must attach horizonSpec onto activeTheme');
  assert.ok(packSrc.includes("const isTheme4 = v?.family === 'theme-4'"), 'AmbientCard must detect theme-4 family');
});

test('Weather & Prayer-Time Rules: Fireflies strictly during clear Maghrib/Isha/Fajr (never Dhuhr/Asr), and weather blocks Fireflies, Shooting Star, and Plane', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    isFireflyPrayerTimeAllowed,
    resolveSingleWeatherAnimation,
  } = await import('./weatherAnimationLogic');

  // Rule 1: Firefly prayer-time restrictions
  assert.equal(isFireflyPrayerTimeAllowed({ horizonPhase: 'dhuhr' }), false);
  assert.equal(isFireflyPrayerTimeAllowed({ horizonPhase: 'asr' }), false);
  assert.equal(isFireflyPrayerTimeAllowed({ horizonPhase: 'maghrib' }), true);
  assert.equal(isFireflyPrayerTimeAllowed({ horizonPhase: 'isha' }), true);
  assert.equal(isFireflyPrayerTimeAllowed({ horizonPhase: 'fajr' }), true);

  assert.equal(isFireflyPrayerTimeAllowed({ activePrayerEn: 'Dhuhr' }), false);
  assert.equal(isFireflyPrayerTimeAllowed({ activePrayerEn: "Jumu'ah" }), false);
  assert.equal(isFireflyPrayerTimeAllowed({ activePrayerEn: 'Asr' }), false);
  assert.equal(isFireflyPrayerTimeAllowed({ activePrayerEn: 'Maghrib' }), true);
  assert.equal(isFireflyPrayerTimeAllowed({ activePrayerEn: 'Isha' }), true);
  assert.equal(isFireflyPrayerTimeAllowed({ activePrayerEn: 'Fajr' }), true);

  assert.equal(isFireflyPrayerTimeAllowed({ currentPrayerIndex: 1 }), false); // Dhuhr
  assert.equal(isFireflyPrayerTimeAllowed({ currentPrayerIndex: 2 }), false); // Asr
  assert.equal(isFireflyPrayerTimeAllowed({ currentPrayerIndex: 0 }), true);  // Fajr
  assert.equal(isFireflyPrayerTimeAllowed({ currentPrayerIndex: 3 }), true);  // Maghrib
  assert.equal(isFireflyPrayerTimeAllowed({ currentPrayerIndex: 4 }), true);  // Isha

  // Clear sky during Dhuhr & Asr -> Fireflies OFF
  for (const daytimePhase of ['dhuhr', 'asr'] as const) {
    const res = resolveSingleWeatherAnimation({
      weatherEffectsEnabled: true,
      weatherConditionMode: 'auto',
      liveWeatherCode: 0,
      temperatureCelsius: 24,
      particleStyle: 'fireflies',
      enableDust: true,
      horizonPhase: daytimePhase,
    });
    assert.equal(res.resolvedCondition, 'clear');
    assert.equal(res.isFirefliesActive, false, `Fireflies must be OFF during clear ${daytimePhase}`);
    assert.equal(res.activeAnimation, 'none');
  }

  // Clear sky during Maghrib, Isha, Fajr -> Fireflies ON; any non-clear weather -> Fireflies OFF
  for (const nightPhase of ['maghrib', 'isha', 'fajr'] as const) {
    const clearRes = resolveSingleWeatherAnimation({
      weatherEffectsEnabled: true,
      weatherConditionMode: 'auto',
      liveWeatherCode: 0,
      temperatureCelsius: 22,
      particleStyle: 'fireflies',
      enableDust: true,
      horizonPhase: nightPhase,
    });
    assert.equal(clearRes.resolvedCondition, 'clear');
    assert.equal(clearRes.isFirefliesActive, true, `Fireflies must be ON during clear ${nightPhase}`);

    for (const blockedWeather of ['rain', 'storm', 'cloudy', 'snow', 'mist'] as const) {
      const blockedRes = resolveSingleWeatherAnimation({
        weatherEffectsEnabled: true,
        weatherConditionMode: 'auto',
        liveWeatherCode: 0,
        temperatureCelsius: 22,
        particleStyle: 'fireflies',
        enableDust: true,
        manualDemoCondition: blockedWeather,
        horizonPhase: nightPhase,
      });
      assert.equal(blockedRes.resolvedCondition, blockedWeather);
      assert.equal(
        blockedRes.isFirefliesActive,
        false,
        `Fireflies must be OFF during ${blockedWeather} on ${nightPhase}`
      );
    }
  }

  // Verify TvSimulator wires prayer time into weather manager and weatherCondition into Shooting Star & Plane
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  assert.ok(tvSrc.includes('horizonPhase: horizonVariant'), 'TvSimulator must pass horizonPhase to weather manager');
  assert.ok(tvSrc.includes('weatherCondition: effectiveWeatherCondition'), 'TvSimulator must pass effectiveWeatherCondition to Shooting Star and Plane');

  // Verify Dust effect (back and front DustCanvas) is strictly disabled on Masjid Horizon Dynamic (Theme-4)
  const backDustGuard = tvSrc.slice(tvSrc.indexOf('<DustCanvas layer="back"') - 360, tvSrc.indexOf('<DustCanvas layer="back"'));
  const frontDustGuard = tvSrc.slice(tvSrc.indexOf('<DustCanvas\n              layer="front"') - 380, tvSrc.indexOf('<DustCanvas\n              layer="front"'));
  assert.ok(backDustGuard.includes("activeTheme.source !== 'horizon-dynamic'"), 'Background DustCanvas must be disabled on Masjid Horizon Dynamic');
  assert.ok(frontDustGuard.includes("activeTheme.source !== 'horizon-dynamic'"), 'Foreground DustCanvas must be disabled on Masjid Horizon Dynamic');
});

test('Enlarged Time Change Card and Prohibited Card time displays apply universally across all themes (Themes-1, Themes-2, Themes-3, and Theme-4)', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const {
    THEMES_1_LIST,
    THEMES_2_LIST,
    THEMES_3_LIST,
    THEMES_4_LIST,
    THEMES_5_LIST,
    TV_THEMES,
  } = await import('./tvThemes');

  assert.equal(
    TV_THEMES.length,
    THEMES_1_LIST.length +
      THEMES_2_LIST.length +
      THEMES_3_LIST.length +
      THEMES_4_LIST.length +
      THEMES_5_LIST.length,
    'All 5 theme families must be represented in TV_THEMES'
  );

  // Single unified AmbientCard renders Time Change and Prohibited cards for every TV theme
  const tvSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TvSimulator.tsx'), 'utf8');
  const ambientCardMounts = tvSrc.match(/<AmbientCard\b/g) ?? [];
  assert.equal(ambientCardMounts.length, 1, 'TvSimulator must mount a single shared AmbientCard across all themes');

  const packSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/MasjidThemePack.tsx'), 'utf8');
  const prayerChangeStart = packSrc.indexOf('data-testid="ambient-prayer-change-notice"');
  const prohibitedStart = packSrc.indexOf('data-testid="ambient-prohibited-notice"');
  const reflectionStart = packSrc.indexOf("// Default: Qur'anic Verse or Prophetic Hadith Reflection");
  assert.ok(prayerChangeStart > 0 && prohibitedStart > prayerChangeStart && reflectionStart > prohibitedStart);

  const prayerChangeSection = packSrc.slice(prayerChangeStart, prohibitedStart);
  const prohibitedSection = packSrc.slice(prohibitedStart, reflectionStart);

  // Time Change Card enlarged time typography & widened non-wrapping container apply unconditionally to all themes
  assert.ok(prayerChangeSection.includes('data-testid="ambient-prayer-change-time-box"'));
  assert.ok(prayerChangeSection.includes('maxWidth: fullScreen ? 560 : 452'));
  assert.ok(prayerChangeSection.includes('fontSize: fullScreen ? 48 : 36'));
  assert.ok(prayerChangeSection.includes('fontSize: fullScreen ? 44 : 33'));
  assert.ok(prayerChangeSection.includes('fontSize: fullScreen ? 56 : 42'));
  assert.ok(prayerChangeSection.includes("flexWrap: 'nowrap'"));
  assert.ok(prayerChangeSection.includes("whiteSpace: 'nowrap'"));

  // Prohibited Card enlarged 3-column time typography & widened non-wrapping container apply unconditionally to all themes
  assert.ok(prohibitedSection.includes('data-testid="ambient-prohibited-time-box"'));
  assert.ok(prohibitedSection.includes('maxWidth: fullScreen ? 560 : 452'));
  const prohibTimeMatches = prohibitedSection.match(/fontSize:\s*fullScreen\s*\?\s*44\s*:\s*31/g) ?? [];
  assert.equal(prohibTimeMatches.length, 3, 'All 3 Prohibited Card time values (BEGINS, ENDS, REMAINING) must use enlarged 31px/44px typography across all themes');
});

test('Ramadan Maghrib Athan Last-Minute Tick-Tick Alert resolves independently from regular prayer tick volumes and persists across raw/full schemas', async () => {
  const cfg = clone(defaultConfig);

  // 1. Defaults are enabled at 50% (distinct & audible from a distance), while regular tickVolumes keep 6-key shape
  assert.equal(DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_ENABLED, true);
  assert.equal(DEFAULT_RAMADAN_MAGHRIB_ATHAN_TICK_VOLUME, 50);
  assert.deepEqual(normalizeRamadanMaghribAthanTickSettings(cfg.ram), {
    enabled: true,
    volume: 50,
  });
  assert.deepEqual(cfg.tickVolumes, {
    fajr: 5,
    dhuhr: 8,
    asr: 8,
    maghrib: 8,
    isha: 8,
    jumuah: 15,
  });

  // 2. Clamping and legacy fallback behavior
  assert.deepEqual(
    normalizeRamadanMaghribAthanTickSettings({
      maghribAthanTickEnabled: false,
      maghribAthanTickVolume: 140,
    }),
    { enabled: false, volume: 100 }
  );
  assert.deepEqual(
    normalizeRamadanMaghribAthanTickSettings({
      maghribTickOn: 1,
      maghribTickVol: -12,
    }),
    { enabled: true, volume: 0 }
  );

  // 3. Resolution across Ramadan vs Non-Ramadan & Athan vs Jamaat vs Sehri
  cfg.tickVolumes.maghrib = 8;
  cfg.tickVolumes.fajr = 6;
  cfg.ram.maghribAthanTickEnabled = true;
  cfg.ram.maghribAthanTickVolume = 78;

  // Ramadan unified Iftar & Maghrib Athan countdown uses dedicated Ramadan Maghrib Athan volume
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Maghrib',
      countdownType: 'IFTAR_MAGHRIB',
      isRamadanActive: true,
    }),
    78
  );

  // Ramadan standalone Maghrib Athan countdown (when Iftar differs from Maghrib Athan) ALSO uses dedicated volume
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Maghrib',
      countdownType: 'ATHAN',
      isRamadanActive: true,
    }),
    78
  );

  // Ramadan Maghrib Jama'at still uses regular tickVolumes.maghrib (not the Ramadan Athan setting)
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Maghrib',
      countdownType: 'JAMAAT',
      isRamadanActive: true,
    }),
    8
  );

  // Ramadan Sehri still uses regular tickVolumes.fajr
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Fajr',
      countdownType: 'SEHRI',
      isRamadanActive: true,
    }),
    6
  );

  // Non-Ramadan Maghrib Athan uses regular tickVolumes.maghrib
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Maghrib',
      countdownType: 'ATHAN',
      isRamadanActive: false,
    }),
    8
  );

  // Disabled Ramadan Maghrib Athan Tick-Tick Alert silences ticks (returns 0%) without affecting regular Maghrib volume
  cfg.ram.maghribAthanTickEnabled = false;
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Maghrib',
      countdownType: 'IFTAR_MAGHRIB',
      isRamadanActive: true,
    }),
    0
  );
  assert.equal(
    resolveCountdownTickVolumePercent({
      config: cfg,
      prayerEn: 'Maghrib',
      countdownType: 'ATHAN',
      isRamadanActive: false,
    }),
    8
  );

  // 4. Schema round-trip, signature detection, and Firestore commit payload
  cfg.prayers[3].auto = false;
  cfg.ram.maghribAthanTickEnabled = true;
  cfg.ram.maghribAthanTickVolume = 85;
  const raw = serializeConfigToRawSchema(cfg);
  assert.equal(raw.ram.maghribAthanTickEnabled, 1);
  assert.equal(raw.ram.maghribAthanTickVolume, 85);

  const parsed = parseRawSchemaToConfig(raw);
  assert.equal(parsed.ram.maghribAthanTickEnabled, true);
  assert.equal(parsed.ram.maghribAthanTickVolume, 85);
  assert.equal(parsed.tickVolumes.maghrib, 8);
  assert.equal(hasConfigChangedSinceLastSave(cfg, parsed), false);

  const toggledOff = clone(parsed);
  toggledOff.ram.maghribAthanTickEnabled = false;
  assert.equal(hasConfigChangedSinceLastSave(parsed, toggledOff), true);

  const volChanged = clone(parsed);
  volChanged.ram.maghribAthanTickVolume = 60;
  assert.equal(hasConfigChangedSinceLastSave(parsed, volChanged), true);

  // Legacy raw doc missing the new keys produces same content signature as parsed default config
  const legacyBase = clone(defaultConfig);
  legacyBase.prayers[3].auto = false;
  const legacyRaw = serializeConfigToRawSchema(legacyBase);
  delete legacyRaw.ram.maghribAthanTickEnabled;
  delete legacyRaw.ram.maghribAthanTickVolume;
  const parsedLegacy = parseRawSchemaToConfig(legacyRaw);
  assert.equal(computeConfigContentSignature(legacyRaw), computeConfigContentSignature(parsedLegacy));

  // Verify pushConfigToFirestoreRest commits maghribAthanTickEnabled & maghribAthanTickVolume inside payload.ram
  resetFirestoreBackoffForTest();
  const prevFetch = globalThis.fetch;
  let committedBody = '';
  globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input);
    const method = (init?.method || 'GET').toUpperCase();
    if (url.includes(':commit')) {
      committedBody = String(init?.body || '');
      return new Response(JSON.stringify({ writeResults: [{}] }), { status: 200 });
    }
    if (method === 'GET') {
      return new Response(JSON.stringify({ fields: { ownerId: { stringValue: 'masjid_pin_admin' } } }), { status: 200 });
    }
    return new Response('{}', { status: 200 });
  }) as typeof fetch;

  try {
    await pushConfigToFirestoreRest(raw);
    assert.ok(committedBody.includes('maghribAthanTickEnabled'));
    assert.ok(committedBody.includes('maghribAthanTickVolume'));
  } finally {
    globalThis.fetch = prevFetch;
    resetFirestoreBackoffForTest();
  }
});
