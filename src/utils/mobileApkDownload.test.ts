import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ANDROID_APK_MIME_TYPE,
  DEFAULT_PUBLIC_HTTPS_ORIGIN,
  MOBILE_APK_DIRECT_PATH,
  MOBILE_APK_DOWNLOAD_FILENAME,
  buildMobileApkDownloadHeaders,
  buildMobileApkWhatsAppShareUrl,
  buildPermanentMobileApkUrl,
  formatApkFileSizeMb,
  isPermanentMobileApkPath,
  normalizeSafeHttpOrigin,
  parseByteRangeHeader,
  resolveShareableHttpsOrigin,
  sanitizeRequestedApkFilename,
  shouldUseNativeDirectApkDownload,
} from './mobileApkDownload';

test('buildPermanentMobileApkUrl produces a stable version-less HTTPS direct download link and rejects unsafe schemes', () => {
  assert.equal(
    buildPermanentMobileApkUrl('https://masjid.example.com/some/path?x=1'),
    'https://masjid.example.com/MasjidMobile-Alerts.apk'
  );
  assert.equal(buildPermanentMobileApkUrl(''), MOBILE_APK_DIRECT_PATH);
  assert.equal(buildPermanentMobileApkUrl('javascript:alert(1)'), MOBILE_APK_DIRECT_PATH);
  assert.equal(buildPermanentMobileApkUrl('data:text/html,hi'), MOBILE_APK_DIRECT_PATH);
  assert.equal(normalizeSafeHttpOrigin('https://masjid.example.com/'), 'https://masjid.example.com');
  assert.equal(normalizeSafeHttpOrigin('ftp://masjid.example.com'), '');

  assert.equal(
    resolveShareableHttpsOrigin('https://custom.masjid.org'),
    'https://custom.masjid.org'
  );
  assert.equal(
    resolveShareableHttpsOrigin('https://ais-pre-example.asia-northeast1.run.app'),
    'https://ais-pre-example.asia-northeast1.run.app'
  );
  assert.equal(
    resolveShareableHttpsOrigin('https://ais-dev-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app'),
    DEFAULT_PUBLIC_HTTPS_ORIGIN
  );
  assert.equal(
    resolveShareableHttpsOrigin('http://localhost:3000'),
    DEFAULT_PUBLIC_HTTPS_ORIGIN
  );
});

test('isPermanentMobileApkPath recognizes all permanent mobile direct-download aliases', () => {
  assert.equal(isPermanentMobileApkPath('/MasjidMobile-Alerts.apk'), true);
  assert.equal(isPermanentMobileApkPath('/download/mobile'), true);
  assert.equal(isPermanentMobileApkPath('/download/mobile/'), true);
  assert.equal(isPermanentMobileApkPath('/download/mobile.apk'), true);
  assert.equal(isPermanentMobileApkPath('/download/masjid-mobile.apk?ref=wa'), true);
  assert.equal(isPermanentMobileApkPath('/mobile.apk'), true);
  assert.equal(isPermanentMobileApkPath('/download/tv.apk'), false);
  assert.equal(isPermanentMobileApkPath('/mobile'), false);
});

test('sanitizeRequestedApkFilename blocks path traversal, control characters, and non-APK files', () => {
  assert.equal(sanitizeRequestedApkFilename('MasjidMobile-Alerts.apk'), 'MasjidMobile-Alerts.apk');
  assert.equal(sanitizeRequestedApkFilename('MasjidTV-Mobile.apk'), 'MasjidTV-Mobile.apk');
  assert.equal(sanitizeRequestedApkFilename('../server.ts'), null);
  assert.equal(sanitizeRequestedApkFilename('../../etc/passwd.apk'), null);
  assert.equal(sanitizeRequestedApkFilename('sub/dir.apk'), null);
  assert.equal(sanitizeRequestedApkFilename('evil\r\nHeader.apk'), null);
  assert.equal(sanitizeRequestedApkFilename('index.html'), null);
});

test('parseByteRangeHeader accurately parses valid ranges and rejects malformed or out-of-bounds ranges', () => {
  assert.equal(parseByteRangeHeader(undefined, 8_000_000), null);

  assert.deepEqual(parseByteRangeHeader('bytes=0-1023', 8_000_000), {
    ok: true,
    start: 0,
    end: 1023,
    length: 1024,
  });
  assert.deepEqual(parseByteRangeHeader('bytes=7999000-', 8_000_000), {
    ok: true,
    start: 7_999_000,
    end: 7_999_999,
    length: 1000,
  });
  assert.deepEqual(parseByteRangeHeader('bytes=-512', 8_000_000), {
    ok: true,
    start: 7_999_488,
    end: 7_999_999,
    length: 512,
  });
  assert.deepEqual(parseByteRangeHeader('bytes=9000000-9000100', 8_000_000), {
    ok: false,
    totalSize: 8_000_000,
  });
  assert.deepEqual(parseByteRangeHeader('bytes=500-100', 8_000_000), {
    ok: false,
    totalSize: 8_000_000,
  });
  assert.deepEqual(parseByteRangeHeader('items=0-10', 8_000_000), {
    ok: false,
    totalSize: 8_000_000,
  });
});

test('buildMobileApkDownloadHeaders sets Android Package Installer MIME, attachment disposition, and no-cache headers', () => {
  const headers = buildMobileApkDownloadHeaders({
    filename: MOBILE_APK_DOWNLOAD_FILENAME,
    contentLength: 8_245_120,
    sha256: 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789',
    versionCode: 50,
    lastModified: 'Mon, 07 Dec 2026 08:19:00 GMT',
  });

  assert.equal(headers['Content-Type'], ANDROID_APK_MIME_TYPE);
  assert.equal(
    headers['Content-Disposition'],
    'attachment; filename="MasjidMobile-Alerts.apk"; filename*=UTF-8\'\'MasjidMobile-Alerts.apk'
  );
  assert.equal(headers['Content-Length'], '8245120');
  assert.equal(headers['Accept-Ranges'], 'bytes');
  assert.ok(headers['Cache-Control'].includes('no-store'));
  assert.ok(headers['Cache-Control'].includes('no-cache'));
  assert.equal(headers['X-Content-Type-Options'], 'nosniff');
  assert.equal(headers['X-APK-Version-Code'], '50');
  assert.equal(headers['ETag'], '"abcdef0123456789abcdef0123456789"');
});

test('shouldUseNativeDirectApkDownload uses native download on top-level Android/desktop tabs and safe Blob fallback inside cross-origin preview iframes', () => {
  // Top-level Android Chrome / Samsung Internet -> native zero-JS direct download
  assert.equal(
    shouldUseNativeDirectApkDownload({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
      isInIframe: false,
    }),
    true
  );
  assert.equal(
    shouldUseNativeDirectApkDownload({
      userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-S918B) SamsungBrowser/23.0 Mobile Safari/537.36',
      isInIframe: false,
    }),
    true
  );
  // Desktop top-level tab -> native direct download
  assert.equal(
    shouldUseNativeDirectApkDownload({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36',
      isInIframe: false,
    }),
    true
  );
  // Sandboxed cross-origin preview iframe (Android OR Desktop) -> authenticated JS Blob fallback
  // so Android DownloadManager never drops partitioned iframe cookies and redirects to aistudio.google.com
  assert.equal(
    shouldUseNativeDirectApkDownload({
      userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/126.0.0.0 Mobile Safari/537.36',
      isInIframe: true,
    }),
    false
  );
  assert.equal(
    shouldUseNativeDirectApkDownload({
      userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/126.0.0.0 Safari/537.36',
      isInIframe: true,
    }),
    false
  );
});

test('formatApkFileSizeMb and buildMobileApkWhatsAppShareUrl format sizes and share links safely', () => {
  assert.equal(formatApkFileSizeMb(8_283_750), '7.9 MB');
  assert.equal(formatApkFileSizeMb(0), '7.9 MB');

  const waUrl = buildMobileApkWhatsAppShareUrl(
    'https://masjid.example.com/MasjidMobile-Alerts.apk',
    'Jama Masjid Kodwatand'
  );
  assert.ok(waUrl.startsWith('https://wa.me/?text='));
  assert.ok(decodeURIComponent(waUrl).includes('https://masjid.example.com/MasjidMobile-Alerts.apk'));
  assert.ok(decodeURIComponent(waUrl).includes('Jama Masjid Kodwatand'));
});

test('server.ts and MobileApkDirectDownloadCard wire permanent direct APK routes with path confinement, PK validation, and zero TV fallback for mobile links', async () => {
  const fs = await import('node:fs');
  const path = await import('node:path');
  const serverSrc = fs.readFileSync(path.resolve(process.cwd(), 'server.ts'), 'utf8');
  const cardSrc = fs.readFileSync(
    path.resolve(process.cwd(), 'src/components/MobileApkDirectDownloadCard.tsx'),
    'utf8'
  );

  const { MOBILE_APK_VERSION_CODE } = await import('./mobileApkPatcher');
  assert.ok(serverSrc.includes('MOBILE_APK_ALIAS_PATHS'), 'server.ts must register all permanent mobile APK aliases');
  assert.ok(serverSrc.includes("'/MasjidMobile-Alerts.apk'"), 'server.ts must serve /MasjidMobile-Alerts.apk directly');
  assert.ok(serverSrc.includes("app.get('/api/mobile-apk/info'"), 'server.ts must expose /api/mobile-apk/info metadata endpoint');
  assert.ok(serverSrc.includes('isConfinedToDir('), 'server.ts must enforce path confinement on APK file resolution');
  assert.ok(serverSrc.includes('hasValidApkZipHeader('), 'server.ts must verify PK\\x03\\x04 header before serving APK');
  assert.ok(serverSrc.includes('buildMobileApkDownloadHeaders('), 'server.ts must send Android-compatible MIME/attachment/no-cache headers');
  assert.ok(
    serverSrc.includes(`const SERVER_MOBILE_APK_VERSION_CODE = ${MOBILE_APK_VERSION_CODE};`),
    'server.ts SERVER_MOBILE_APK_VERSION_CODE must match MOBILE_APK_VERSION_CODE'
  );
  assert.ok(
    serverSrc.includes('matchesDistBundle'),
    'server.ts must verify candidate APKs match the active dist JS bundle when present'
  );
  assert.ok(
    serverSrc.includes('const effectiveAllowTvFallback = isMobileRequest ? false : allowTvFallback;'),
    'server.ts must never fall back to TV APK for any mobile APK request'
  );

  assert.ok(cardSrc.includes('href={MOBILE_APK_DIRECT_PATH}'), 'Direct download anchor must point directly to permanent /MasjidMobile-Alerts.apk URL');
  assert.ok(cardSrc.includes('shouldUseNativeDirectApkDownload()'), 'Direct download anchor must allow immediate native Android browser download');
});

