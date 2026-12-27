/**
 * Pure URL, header, byte-range, and Android browser detection helpers for the
 * MasjidTV Direct Mobile APK Download Feature.
 *
 * Design goals:
 * - Single permanent, version-less HTTPS URL (`/download/mobile.apk` + `/download/mobile` alias)
 *   that ALWAYS streams the latest signed Mobile APK directly with HTTP 200 OK (zero redirects,
 *   zero intermediate landing pages, zero stale browser caching).
 * - Native one-click browser download on Android phones (Chrome, Samsung Internet, Firefox,
 *   Edge, Brave, Opera, and in-app browsers) so the standard Android download confirmation dialog
 *   triggers immediately and users can tap "Open" to install right away.
 */

export const MOBILE_APK_DIRECT_PATH = '/MasjidMobile-Alerts.apk';
export const MOBILE_APK_SHORT_PATH = '/download/mobile';
export const MOBILE_APK_ALIAS_PATHS = [
  '/MasjidMobile-Alerts.apk',
  '/download/mobile',
  '/download/mobile.apk',
  '/download/masjid-mobile.apk',
  '/mobile.apk',
] as const;

export const MOBILE_APK_DOWNLOAD_FILENAME = 'MasjidMobile-Alerts.apk';
export const MOBILE_APK_SOURCE_FILENAME = 'MasjidMobile-Alerts.apk';
export const ANDROID_APK_MIME_TYPE = 'application/vnd.android.package-archive';

/** Permanent deployed HTTPS origin used when sharing links from local dev */
export const DEFAULT_PUBLIC_HTTPS_ORIGIN =
  'https://ais-pre-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app';

export interface MobileApkMetadata {
  downloadPath: string;
  shortPath: string;
  filename: string;
  sourceFilename: string;
  versionCode: number;
  sizeBytes: number;
  sizeLabel: string;
  sha256: string;
  updatedAt: string;
  minAndroid: string;
}

export interface ParsedByteRange {
  ok: true;
  start: number;
  end: number;
  length: number;
}

export interface InvalidByteRange {
  ok: false;
  totalSize: number;
}

/**
 * Formats an APK byte count into a clean human-readable MB label (e.g. "7.9 MB").
 */
export function formatApkFileSizeMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '7.9 MB';
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

/**
 * Validates and normalizes an http(s) origin string, rejecting unsafe schemes
 * like `javascript:` or `data:`.
 */
export function normalizeSafeHttpOrigin(rawOrigin?: string | null): string {
  if (!rawOrigin || typeof rawOrigin !== 'string') return '';
  const trimmed = rawOrigin.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.origin;
  } catch {
    return '';
  }
}

/**
 * Resolves the best HTTPS origin for permanent shareable links.
 * - On deployed public HTTPS hosts (including custom domains, Cloud Run, and `ais-pre-*` shared apps),
 *   uses the active `https://` origin directly.
 * - On localhost, non-HTTPS origins, or private developer-only `ais-dev-*` preview hosts (which
 *   require Google AI Studio login and block public downloads), falls back to the public HTTPS origin
 *   so copied links stay directly usable on any Android phone.
 */
export function resolveShareableHttpsOrigin(
  currentOrigin?: string | null,
  fallbackHttpsOrigin: string = DEFAULT_PUBLIC_HTTPS_ORIGIN
): string {
  const safeCurrent = normalizeSafeHttpOrigin(currentOrigin);
  const isPrivateDevPreviewOrigin = /^https:\/\/ais-dev-/i.test(safeCurrent);
  if (safeCurrent.startsWith('https://') && !isPrivateDevPreviewOrigin) {
    return safeCurrent;
  }
  const safeFallback = normalizeSafeHttpOrigin(fallbackHttpsOrigin);
  if (safeFallback.startsWith('https://')) {
    return safeFallback;
  }
  return safeCurrent;
}

/**
 * Builds the permanent, version-less direct download URL for the latest Mobile APK.
 * Releasing a new APK replaces the file served at this exact URL so existing links never break.
 */
export function buildPermanentMobileApkUrl(origin?: string | null): string {
  const safeOrigin = normalizeSafeHttpOrigin(origin);
  if (!safeOrigin) {
    return MOBILE_APK_DIRECT_PATH;
  }
  return `${safeOrigin}${MOBILE_APK_DIRECT_PATH}`;
}

/**
 * Returns true if the pathname matches one of the permanent Mobile APK direct-download routes.
 */
export function isPermanentMobileApkPath(pathname: string): boolean {
  const clean = String(pathname || '').split('?')[0].replace(/\/+$/, '').toLowerCase();
  return (
    clean === '/masjidmobile-alerts.apk' ||
    clean === '/download/mobile' ||
    clean === '/download/mobile.apk' ||
    clean === '/download/masjid-mobile.apk' ||
    clean === '/mobile.apk'
  );
}

/**
 * Validates an APK filename requested via `/api/download-apk/:filename` to prevent
 * path traversal, header injection, or non-APK file disclosure.
 */
export function sanitizeRequestedApkFilename(rawName?: string | null): string | null {
  if (!rawName || typeof rawName !== 'string') return null;
  const trimmed = rawName.trim();
  if (!trimmed || trimmed.includes('/') || trimmed.includes('\\') || trimmed.includes('..')) {
    return null;
  }
  if (!/^[a-zA-Z0-9._-]+\.apk$/i.test(trimmed)) {
    return null;
  }
  return trimmed;
}

/**
 * Parses a single HTTP `Range: bytes=start-end` header for resumable Android downloads.
 * Supports `bytes=0-1023`, `bytes=1024-`, and suffix `bytes=-512`.
 */
export function parseByteRangeHeader(
  rangeHeader: string | undefined | null,
  totalSize: number
): ParsedByteRange | InvalidByteRange | null {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  if (!Number.isFinite(totalSize) || totalSize <= 0) {
    return { ok: false, totalSize: 0 };
  }
  const trimmed = rangeHeader.trim();
  const match = /^bytes=(\d*)-(\d*)$/i.exec(trimmed);
  if (!match) {
    return { ok: false, totalSize };
  }
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) {
    return { ok: false, totalSize };
  }

  let start: number;
  let end: number;

  if (!rawStart && rawEnd) {
    // Suffix byte range: last N bytes
    const suffixLen = Number(rawEnd);
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) {
      return { ok: false, totalSize };
    }
    start = Math.max(0, totalSize - suffixLen);
    end = totalSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : totalSize - 1;
    if (
      !Number.isFinite(start) ||
      !Number.isFinite(end) ||
      start < 0 ||
      start >= totalSize ||
      end < start
    ) {
      return { ok: false, totalSize };
    }
    end = Math.min(totalSize - 1, end);
  }

  return {
    ok: true,
    start,
    end,
    length: end - start + 1,
  };
}

/**
 * Builds Android-compatible HTTP response headers for immediate one-click APK downloads.
 * - `application/vnd.android.package-archive` triggers Android Package Installer cleanly.
 * - `Content-Disposition: attachment` forces immediate download instead of rendering/previewing.
 * - `no-store, no-cache, must-revalidate, max-age=0` ensures new APK releases at the same URL
 *   are always delivered fresh to every user.
 */
export function buildMobileApkDownloadHeaders(params: {
  filename?: string;
  contentLength: number;
  sha256?: string;
  versionCode?: number;
  lastModified?: string;
}): Record<string, string> {
  const safeFilename =
    sanitizeRequestedApkFilename(params.filename) || MOBILE_APK_DOWNLOAD_FILENAME;
  const encodedFilename = encodeURIComponent(safeFilename);
  const headers: Record<string, string> = {
    'Content-Type': ANDROID_APK_MIME_TYPE,
    'Content-Disposition': `attachment; filename="${safeFilename}"; filename*=UTF-8''${encodedFilename}`,
    'Content-Length': String(Math.max(0, Math.floor(params.contentLength))),
    'Accept-Ranges': 'bytes',
    'Cache-Control': 'no-store, no-cache, must-revalidate, max-age=0',
    Pragma: 'no-cache',
    Expires: '0',
    'X-Content-Type-Options': 'nosniff',
  };
  if (params.sha256) {
    headers['ETag'] = `"${params.sha256.slice(0, 32)}"`;
    headers['X-APK-Sha256'] = params.sha256;
  }
  if (typeof params.versionCode === 'number' && Number.isFinite(params.versionCode)) {
    headers['X-APK-Version-Code'] = String(params.versionCode);
  }
  if (params.lastModified) {
    headers['Last-Modified'] = params.lastModified;
  }
  return headers;
}

/**
 * Decides whether clicking a Mobile APK download link should let the browser perform a
 * native zero-JS direct download immediately vs. using a JS fetch+Blob fallback.
 *
 * - On any normal top-level browser tab (Android Chrome, Samsung Internet, Firefox, Edge,
 *   Brave, Opera, WhatsApp/Telegram in-app browsers, or Desktop), native direct
 *   `<a href="/MasjidMobile-Alerts.apk">` triggers immediate download via Android Download Manager
 *   with the standard browser confirmation dialog and direct "Open" -> Package Installer.
 * - Inside a cross-origin preview iframe (such as AI Studio preview on Android or Desktop),
 *   Android Download Manager does not inherit partitioned iframe cookies and gets bounced to
 *   `aistudio.google.com` ("Page not found"). Returning `false` inside iframes routes the tap
 *   through the authenticated in-frame `fetch(..., { credentials: 'include' })` + PK-verified Blob
 *   download so the real APK saves reliably without leaving the app.
 */
export function shouldUseNativeDirectApkDownload(env?: {
  userAgent?: string;
  isInIframe?: boolean;
}): boolean {
  let inIframe = env?.isInIframe;
  if (typeof inIframe === 'undefined') {
    try {
      inIframe = typeof window !== 'undefined' && window.self !== window.top;
    } catch {
      inIframe = true;
    }
  }
  if (inIframe) {
    return false;
  }
  return true;
}

/**
 * Builds a clean WhatsApp share URL containing the permanent direct HTTPS Mobile APK link.
 */
export function buildMobileApkWhatsAppShareUrl(
  directApkUrl: string,
  masjidName = 'MasjidTV'
): string {
  const cleanName = String(masjidName || 'MasjidTV').trim() || 'MasjidTV';
  const safeUrl = directApkUrl.startsWith('https://') || directApkUrl.startsWith('http://')
    ? directApkUrl
    : buildPermanentMobileApkUrl(DEFAULT_PUBLIC_HTTPS_ORIGIN);
  const message = `${cleanName} Mobile App (Android APK) — Tap link to download directly:\n${safeUrl}`;
  return `https://wa.me/?text=${encodeURIComponent(message)}`;
}
