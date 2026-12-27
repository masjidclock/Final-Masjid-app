import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { type RamadanManualTimetable } from './prayerLogic';
import {
  buildRamadanCsvFilename,
  buildRamadanCsvTemplateDownloadUrl,
  buildRamadanCsvTemplateFromQuery,
  decodeCompactTimetableEntries,
  downloadRamadanCsvTemplateFile,
  encodeCompactTimetableEntries,
  isExactCanonicalRamadanTemplateHeaders,
  readCsvFileAsUtf8Text,
  resolveRamadanCsvAiEndpoint,
} from './ramadanCsvTransfer';
import { parseRawCsvText } from './ramadanCsvLogic';
import {
  MOBILE_APK_VERSION_CODE,
  upgradeMobileDexAlerts,
  verifyPatchedMobileDexAlerts,
} from './mobileApkPatcher';

function makeSampleTimetable(): RamadanManualTimetable {
  return {
    enabled: true,
    hijriYear: 1448,
    startDate: '2027-02-08',
    totalDays: 30,
    entries: {
      '2027-02-08': { sehriEnd: '04:55', iftar: '17:48' },
      '2027-02-09': { sehriEnd: '04:54', iftar: '17:49' },
    },
    updatedAt: 1700000000000,
  };
}

test('Compact timetable entry encoding/decoding and server query template generation round-trip cleanly', () => {
  const tt = makeSampleTimetable();
  const encoded = encodeCompactTimetableEntries(tt);
  assert.equal(encoded, '0455-1748,0454-1749');

  const decoded = decodeCompactTimetableEntries(encoded, tt.startDate, tt.totalDays);
  assert.deepEqual(decoded, {
    '2027-02-08': { sehriEnd: '04:55', iftar: '17:48' },
    '2027-02-09': { sehriEnd: '04:54', iftar: '17:49' },
  });

  const built = buildRamadanCsvTemplateFromQuery({
    hijriYear: '1448',
    startDate: '2027-02-08',
    totalDays: '30',
    e: encoded,
  });
  assert.equal(built.filename, 'Ramadan-1448-Sehri-Iftar-Template.csv');
  assert.equal(built.csvContent.startsWith('\uFEFF'), true, 'CSV template must include UTF-8 BOM');

  const parsed = parseRawCsvText(built.csvContent);
  assert.deepEqual(parsed.headers, ['Date', 'Sehri End Time', 'Iftar Time']);
  assert.equal(parsed.rows.length, 30);
  assert.deepEqual(parsed.rows[0], ['2027-02-08', '04:55', '17:48']);
  assert.deepEqual(parsed.rows[1], ['2027-02-09', '04:54', '17:49']);
  assert.deepEqual(parsed.rows[29], ['2027-03-09', '', '']);
});

test('downloadRamadanCsvTemplateFile routes across all 4 tiers (Android native MediaStore, Android external browser, Web HTTP attachment, offline Blob)', () => {
  const tt = makeSampleTimetable();

  // Tier 1: Native Android APK with AndroidStorage.saveTextFile (Android 10–15)
  let savedFileName = '';
  let savedContent = '';
  const nativeRes = downloadRamadanCsvTemplateFile(tt, {
    isNativeApk: true,
    protocol: 'file:',
    androidStorage: {
      saveTextFile: (name, content) => {
        savedFileName = name;
        savedContent = content;
        return 'SAVED_DOWNLOADS';
      },
    },
  });
  assert.equal(nativeRes.ok, true);
  assert.equal(nativeRes.method, 'android-native');
  assert.equal(savedFileName, buildRamadanCsvFilename(1448));
  assert.equal(savedContent.startsWith('\uFEFFDate,Sehri End Time,Iftar Time'), true);

  // Tier 2: Native Android APK fallback (Android 5–9 where saveTextFile returns "" or older APK)
  let externalUrlOpened = '';
  const extRes = downloadRamadanCsvTemplateFile(tt, {
    isNativeApk: true,
    protocol: 'file:',
    androidStorage: {
      saveTextFile: () => '',
    },
    openExternalUrl: (url) => {
      externalUrlOpened = url;
      return true;
    },
  });
  assert.equal(extRes.ok, true);
  assert.equal(extRes.method, 'android-external-browser');
  assert.ok(externalUrlOpened.startsWith('https://'));
  assert.ok(externalUrlOpened.includes('/api/ramadan-csv-template?'));
  assert.ok(externalUrlOpened.includes('hijriYear=1448'));
  assert.ok(externalUrlOpened.includes('e=0455-1748%2C0454-1749'));

  // Tier 3: Mobile & Desktop Web Browser (online) -> same-origin HTTP attachment download
  let webHref = '';
  let webFilename = '';
  let webIsBlob = true;
  const httpRes = downloadRamadanCsvTemplateFile(tt, {
    isNativeApk: false,
    protocol: 'https:',
    onLine: true,
    triggerAnchorDownload: (href, filename, isBlob) => {
      webHref = href;
      webFilename = filename;
      webIsBlob = isBlob;
    },
  });
  assert.equal(httpRes.ok, true);
  assert.equal(httpRes.method, 'http-attachment');
  assert.equal(webIsBlob, false);
  assert.equal(webFilename, 'Ramadan-1448-Sehri-Iftar-Template.csv');
  assert.equal(webHref, buildRamadanCsvTemplateDownloadUrl(tt, ''));

  // Tier 4: Offline Web Browser -> Blob fallback
  let blobIsBlob = false;
  let blobHref = '';
  const offlineRes = downloadRamadanCsvTemplateFile(tt, {
    isNativeApk: false,
    protocol: 'https:',
    onLine: false,
    triggerAnchorDownload: (href, _filename, isBlob) => {
      blobHref = href;
      blobIsBlob = isBlob;
    },
  });
  assert.equal(offlineRes.ok, true);
  assert.equal(offlineRes.method, 'blob');
  assert.equal(blobIsBlob, true);
  assert.ok(blobHref.startsWith('blob:'));
});

test('CSV upload helpers resolve APK cloud AI endpoint, recognize canonical template headers, and read UTF-8 files cleanly', async () => {
  assert.equal(
    resolveRamadanCsvAiEndpoint({ isNativeApk: false, protocol: 'https:' }),
    '/api/ai/recognize-ramadan-csv'
  );
  const apkEndpoint = resolveRamadanCsvAiEndpoint({ isNativeApk: true, protocol: 'file:' });
  assert.ok(apkEndpoint.startsWith('https://'));
  assert.ok(apkEndpoint.endsWith('/api/ai/recognize-ramadan-csv'));

  assert.equal(
    isExactCanonicalRamadanTemplateHeaders(['\uFEFFDate', 'Sehri End Time', 'Iftar Time']),
    true
  );
  assert.equal(
    isExactCanonicalRamadanTemplateHeaders(['Tarikh', 'Suhoor', 'Maghrib']),
    false
  );

  const sampleCsv = '\uFEFFDate,Sehri End Time,Iftar Time\r\n2027-02-08,04:55,17:48\r\n';
  const file = new File([sampleCsv], 'Ramadan-1448-Sehri-Iftar-Template.csv', {
    type: 'text/csv',
  });
  const text = await readCsvFileAsUtf8Text(file);
  assert.equal(text.replace(/^\uFEFF/, ''), sampleCsv.replace(/^\uFEFF/, ''));
});

test('Mobile APK DEX upgrader injects @JavascriptInterface saveTextFile(String, String) and passes ART DEX verification', () => {
  assert.equal(MOBILE_APK_VERSION_CODE, 59);
  const apkBuf = fs.readFileSync(path.resolve(process.cwd(), 'public/MasjidMobile-Alerts.apk'));
  const eocd = apkBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  const total = apkBuf.readUInt16LE(eocd + 10);
  let pos = apkBuf.readUInt32LE(eocd + 16);
  let rawDex: Buffer | null = null;
  for (let i = 0; i < total; i++) {
    const m = apkBuf.readUInt16LE(pos + 10);
    const cs = apkBuf.readUInt32LE(pos + 20);
    const nl = apkBuf.readUInt16LE(pos + 28);
    const el = apkBuf.readUInt16LE(pos + 30);
    const cl = apkBuf.readUInt16LE(pos + 32);
    const lfh = apkBuf.readUInt32LE(pos + 42);
    const nm = apkBuf.subarray(pos + 46, pos + 46 + nl).toString('utf8');
    pos += 46 + nl + el + cl;
    if (nm === 'classes.dex') {
      const ln = apkBuf.readUInt16LE(lfh + 26);
      const le = apkBuf.readUInt16LE(lfh + 28);
      const comp = apkBuf.subarray(lfh + 30 + ln + le, lfh + 30 + ln + le + cs);
      rawDex = m === 8 ? zlib.inflateRawSync(comp) : comp;
      break;
    }
  }
  assert.ok(rawDex, 'public/MasjidMobile-Alerts.apk must contain classes.dex');
  const upgradedDex = upgradeMobileDexAlerts(rawDex!);
  const summary = verifyPatchedMobileDexAlerts(upgradedDex);
  const bridge = summary.classes.find(
    (c) => c.cls === 'Lcom/masjid/tv/MainActivity$AndroidStorageBridge;'
  );
  assert.ok(bridge?.virtualMethods.some((m) => m.method.name === 'saveTextFile'));
});
