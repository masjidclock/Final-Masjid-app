/**
 * Pure, decoupled logic & in-memory session store for:
 *  1. Co-Admin email normalization & Firestore-safe document key encoding
 *  2. Delegated Admin Access Keys (high-entropy passkeys for Android APK & password-free admin sharing)
 *  3. Pure-JS SHA-256 fallback so hashing works reliably even inside Android file:// WebViews
 *     where window.crypto.subtle is unavailable.
 *  4. Detection of Android APK / unauthorized-domain environments where Google Sign-In popups are blocked.
 *
 * Security invariant: Raw Delegated Access Keys are NEVER persisted to localStorage or sessionStorage;
 * active delegated sessions live strictly in JS/React memory and are cleared on lock or sign-out.
 */

import { DEFAULT_MASJID_ID, normalizeMasjidId } from './multiUserLogic';

export const AUTHORIZED_WEB_PORTAL_URL =
  'https://ais-pre-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app';
export const DEV_PREVIEW_WEB_PORTAL_URL =
  'https://ais-dev-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app';

export const DELEGATED_KEY_PREFIX = 'MSJ';
// Unambiguous Crockford-like alphabet (no 0/O, 1/I/L) -> 32 symbols = 5 bits/char * 16 chars = 80 bits entropy
const KEY_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const ACCESS_KEY_REGEX = /^MSJ-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SHA256_HEX_REGEX = /^[a-f0-9]{64}$/;

export interface DelegatedAccessSession {
  masjidId: string;
  rawKey: string;
  keyHash: string;
  label: string;
  keyPreview: string;
  verifiedAt: number;
}

export interface MasjidCoAdminRecord {
  emailKey: string;
  masjidId: string;
  ownerId: string;
  email: string;
  label: string;
  createdAt?: number;
}

export interface MasjidAccessKeyRecord {
  keyHash: string;
  masjidId: string;
  ownerId: string;
  label: string;
  keyPreview: string;
  active: boolean;
  createdAt?: number;
}

/** Validates and normalizes an email address for Co-Admin delegation. */
export function normalizeCoAdminEmail(rawEmail: string): string | null {
  const cleaned = String(rawEmail || '').trim().toLowerCase();
  if (!cleaned || cleaned.length > 96) return null;
  if (!EMAIL_REGEX.test(cleaned)) return null;
  return cleaned;
}

/**
 * Deterministically encodes a lowercase email into a Firestore document ID matching ^[a-zA-Z0-9_-]{3,128}$.
 * Mirrors the exact transformation in firestore.rules:
 *   email.lower().replace('@', '_at_').replace('\\.', '_dot_').replace('\\+', '_plus_')
 */
export function emailToCoAdminKey(rawEmail: string): string | null {
  const email = normalizeCoAdminEmail(rawEmail);
  if (!email) return null;
  const encoded = email
    .replace(/@/g, '_at_')
    .replace(/\./g, '_dot_')
    .replace(/\+/g, '_plus_');
  if (encoded.length < 3 || encoded.length > 128 || !/^[a-zA-Z0-9_-]+$/.test(encoded)) {
    return null;
  }
  return encoded;
}

/** Normalizes user-entered Access Key input (strips whitespace, uppercases, formats dashes if omitted). */
export function normalizeDelegatedAccessKey(raw: string): string {
  const stripped = String(raw || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '');
  if (stripped.length === 19 && stripped.startsWith(DELEGATED_KEY_PREFIX)) {
    const body = stripped.slice(3);
    return `${DELEGATED_KEY_PREFIX}-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}-${body.slice(12, 16)}`;
  }
  return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
}

/** Strictly checks that a Delegated Access Key matches the canonical MSJ-XXXX-XXXX-XXXX-XXXX format. */
export function isValidDelegatedAccessKeyFormat(key: string): boolean {
  return ACCESS_KEY_REGEX.test(normalizeDelegatedAccessKey(key));
}

export function isValidKeyHashHex(hash: string): boolean {
  return typeof hash === 'string' && SHA256_HEX_REGEX.test(hash);
}

/** Produces a safe non-secret preview (e.g. "MSJ-7K4P-••••-••••-V3N6") for Owner key management lists. */
export function maskAccessKeyPreview(rawKey: string): string {
  const norm = normalizeDelegatedAccessKey(rawKey);
  if (!isValidDelegatedAccessKeyFormat(norm)) return 'MSJ-••••-••••-••••-••••';
  const parts = norm.split('-');
  return `${parts[0]}-${parts[1]}-****-****-${parts[4]}`;
}

/** Generates a cryptographically strong Delegated Admin Access Key (80-bit entropy). */
export function generateDelegatedAccessKey(): string {
  const bytes = new Uint8Array(16);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let chars = '';
  for (let i = 0; i < 16; i++) {
    chars += KEY_ALPHABET[bytes[i] % KEY_ALPHABET.length];
  }
  return `${DELEGATED_KEY_PREFIX}-${chars.slice(0, 4)}-${chars.slice(4, 8)}-${chars.slice(8, 12)}-${chars.slice(12, 16)}`;
}

// Pure-TypeScript FIPS 180-4 SHA-256 fallback for non-HTTPS file:// Android WebViews where crypto.subtle is undefined
const SHA256_K = new Uint32Array([
  0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
  0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
  0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
  0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
  0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
  0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
  0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
  0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
]);

export function sha256HexSync(input: string): string {
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const bitLen = data.length * 8;
  const paddedLen = Math.ceil((data.length + 9) / 64) * 64;
  const padded = new Uint8Array(paddedLen);
  padded.set(data);
  padded[data.length] = 0x80;

  const view = new DataView(padded.buffer);
  const hiBits = Math.floor(bitLen / 0x100000000);
  const loBits = bitLen >>> 0;
  view.setUint32(paddedLen - 8, hiBits, false);
  view.setUint32(paddedLen - 4, loBits, false);

  let h0 = 0x6a09e667;
  let h1 = 0xbb67ae85;
  let h2 = 0x3c6ef372;
  let h3 = 0xa54ff53a;
  let h4 = 0x510e527f;
  let h5 = 0x9b05688c;
  let h6 = 0x1f83d9ab;
  let h7 = 0x5be0cd19;

  const w = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));

  for (let offset = 0; offset < paddedLen; offset += 64) {
    for (let i = 0; i < 16; i++) {
      w[i] = view.getUint32(offset + i * 4, false);
    }
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }

    let a = h0;
    let b = h1;
    let c = h2;
    let d = h3;
    let e = h4;
    let f = h5;
    let g = h6;
    let h = h7;

    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const temp1 = (h + S1 + ch + SHA256_K[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const temp2 = (S0 + maj) >>> 0;

      h = g;
      g = f;
      f = e;
      e = (d + temp1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (temp1 + temp2) >>> 0;
    }

    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
    h5 = (h5 + f) >>> 0;
    h6 = (h6 + g) >>> 0;
    h7 = (h7 + h) >>> 0;
  }

  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

/** Computes the lowercase 64-char SHA-256 hex digest of a normalized Delegated Access Key. */
export async function hashDelegatedAccessKeySha256(rawKey: string): Promise<string> {
  const normalized = normalizeDelegatedAccessKey(rawKey);
  try {
    if (typeof globalThis.crypto !== 'undefined' && globalThis.crypto.subtle?.digest) {
      const bytes = new TextEncoder().encode(normalized);
      const digest = await globalThis.crypto.subtle.digest('SHA-256', bytes);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    }
  } catch {
    // Fall back to deterministic pure-TS SHA-256 in file:// WebView
  }
  return sha256HexSync(normalized);
}

/**
 * Detects whether the current runtime blocks Firebase Google Sign-In popups or triggers
 * Firebase's hosted "/__/auth/handler" "The requested action is invalid." screen
 * (Android APK file:// WebView, Android WebView UA "; wv)", or mobile standalone PWA).
 */
export function isGooglePopupBlockedEnvironment(params?: {
  protocol?: string;
  hostname?: string;
  href?: string;
  userAgent?: string;
  isApkFlag?: boolean;
  isStandalonePwa?: boolean;
}): {
  blocked: boolean;
  reason: 'apk_webview' | 'file_protocol' | 'standalone_pwa' | 'none';
  portalUrl: string;
} {
  const protocol =
    params?.protocol ?? (typeof window !== 'undefined' ? window.location.protocol : 'https:');
  const hostname =
    params?.hostname ?? (typeof window !== 'undefined' ? window.location.hostname : '');
  const href =
    params?.href ?? (typeof window !== 'undefined' ? window.location.href : '');
  const userAgent =
    params?.userAgent ?? (typeof navigator !== 'undefined' ? navigator.userAgent : '');
  const isApkFlag =
    params?.isApkFlag ??
    (typeof window !== 'undefined' &&
      (Boolean((window as any).__MASJID_FORCE_MOBILE__) ||
        Boolean((window as any).__MASJID_TV_APK__) ||
        Boolean((window as any).AndroidStorage)));
  const isAndroidWebViewUa =
    /;\s*wv\)/i.test(userAgent) ||
    /android_asset/i.test(href) ||
    (/\bAndroid\b/i.test(userAgent) && /\bVersion\/\d+\.\d+\b/i.test(userAgent));
  const isMobileUa = /Android|iPhone|iPad|iPod/i.test(userAgent);
  const isStandalonePwa =
    params?.isStandalonePwa ??
    (typeof window !== 'undefined' &&
      (Boolean(window.matchMedia?.('(display-mode: standalone)')?.matches) ||
        Boolean((window.navigator as any)?.standalone)));

  const portalUrl = `${AUTHORIZED_WEB_PORTAL_URL}/?mobile=1`;
  if (protocol === 'file:' || !hostname || /android_asset/i.test(href)) {
    return {
      blocked: true,
      reason: isApkFlag || isAndroidWebViewUa ? 'apk_webview' : 'file_protocol',
      portalUrl,
    };
  }
  if (isAndroidWebViewUa) {
    return { blocked: true, reason: 'apk_webview', portalUrl };
  }
  if (isApkFlag && protocol !== 'http:' && protocol !== 'https:') {
    return { blocked: true, reason: 'apk_webview', portalUrl };
  }
  if (isStandalonePwa && isMobileUa) {
    return { blocked: true, reason: 'standalone_pwa', portalUrl };
  }
  return { blocked: false, reason: 'none', portalUrl };
}

/** Builds a direct Mobile Web Portal URL targeting the active Masjid so Owners can sign in via Chrome. */
export function buildAuthorizedWebPortalUrl(masjidId?: string | null): string {
  const norm = normalizeMasjidId(masjidId);
  if (norm === DEFAULT_MASJID_ID) {
    return `${AUTHORIZED_WEB_PORTAL_URL}/?mobile=1`;
  }
  return `${AUTHORIZED_WEB_PORTAL_URL}/?mobile=1&masjid=${encodeURIComponent(norm)}`;
}

const APK_AUTH_SESSION_ID_REGEX = /^[a-f0-9]{32,128}$/i;

export function isValidApkAuthSessionId(raw: unknown): raw is string {
  return typeof raw === 'string' && APK_AUTH_SESSION_ID_REGEX.test(raw.trim());
}

/** Generates a 256-bit (64 lowercase hex char) ephemeral secret locally inside the APK with zero server calls. */
export function generateApkAuthHandoffSecret(): string {
  const bytes = new Uint8Array(32);
  if (typeof globalThis.crypto !== 'undefined' && typeof globalThis.crypto.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < bytes.length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/** Derives the 64-char hex Firestore document ID for /apk_auth_sessions/{docId} from the ephemeral handoff secret. */
export function deriveApkAuthDocId(handoffSecret: string): string {
  return sha256HexSync(`apk-auth-doc-v1:${handoffSecret.trim().toLowerCase()}`);
}

function hexToBytes(hex: string): Uint8Array {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function bytesToBase64(bytes: Uint8Array): string {
  if (typeof Buffer !== 'undefined') {
    return Buffer.from(bytes).toString('base64');
  }
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  return btoa(bin);
}

function base64ToBytes(b64: string): Uint8Array {
  if (typeof Buffer !== 'undefined') {
    return new Uint8Array(Buffer.from(b64, 'base64'));
  }
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

function constantTimeEqualHex(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

function xorWithSha256Keystream(handoffSecret: string, input: Uint8Array): Uint8Array {
  const normSecret = handoffSecret.trim().toLowerCase();
  const out = new Uint8Array(input.length);
  let blockIdx = 0;
  for (let offset = 0; offset < input.length; offset += 32) {
    const ksBytes = hexToBytes(sha256HexSync(`apk-auth-ks-v1:${normSecret}:${blockIdx}`));
    const chunkLen = Math.min(32, input.length - offset);
    for (let i = 0; i < chunkLen; i++) {
      out[offset + i] = input[offset + i] ^ ksBytes[i];
    }
    blockIdx += 1;
  }
  return out;
}

/**
 * Pure-TS authenticated encryption (SHA-256 CTR + Encrypt-then-MAC) for Chrome-to-APK handoff.
 * Works identically in HTTPS Chrome and non-HTTPS file:// Android WebView (no crypto.subtle dependency).
 */
export function encryptApkAuthPayload(
  handoffSecret: string,
  payload: Record<string, unknown>
): { ciphertext: string; mac: string } {
  const normSecret = handoffSecret.trim().toLowerCase();
  const plainBytes = new TextEncoder().encode(JSON.stringify(payload));
  const cipherBytes = xorWithSha256Keystream(normSecret, plainBytes);
  const ciphertext = bytesToBase64(cipherBytes);
  const mac = sha256HexSync(`apk-auth-mac-v1:${normSecret}:${ciphertext}`);
  return { ciphertext, mac };
}

/** Verifies MAC in constant time and decrypts an APK handoff payload, returning null on tampering or wrong secret. */
export function decryptApkAuthPayload<T = Record<string, unknown>>(
  handoffSecret: string,
  ciphertext: string,
  mac: string
): T | null {
  const normSecret = handoffSecret.trim().toLowerCase();
  if (!isValidApkAuthSessionId(normSecret) || !ciphertext || !isValidKeyHashHex(mac)) {
    return null;
  }
  const expectedMac = sha256HexSync(`apk-auth-mac-v1:${normSecret}:${ciphertext}`);
  if (!constantTimeEqualHex(expectedMac, mac.trim().toLowerCase())) {
    return null;
  }
  try {
    const cipherBytes = base64ToBytes(ciphertext);
    const plainBytes = xorWithSha256Keystream(normSecret, cipherBytes);
    const jsonText = new TextDecoder().decode(plainBytes);
    const parsed = JSON.parse(jsonText);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as T;
  } catch {
    return null;
  }
}

export const MOBILE_APK_PACKAGE_ID = 'com.masjid.alerts.app';

/** Builds an Android Intent URI that brings the running Jama Masjid APK task back to the foreground without recreating MainActivity. */
export function buildReturnToAndroidApkIntentUrl(packageId: string = MOBILE_APK_PACKAGE_ID): string {
  const safePkg = String(packageId || MOBILE_APK_PACKAGE_ID).replace(/[^a-zA-Z0-9._]/g, '') || MOBILE_APK_PACKAGE_ID;
  return `intent:#Intent;action=android.intent.action.MAIN;category=android.intent.category.LAUNCHER;package=${safePkg};launchFlags=0x34000000;end`;
}

/** Builds the external Chrome handoff URL that completes Google Sign-In for an Android APK session. */
export function buildApkAuthHandoffUrl(
  sessionId: string,
  masjidId?: string | null,
  baseOrigin: string = AUTHORIZED_WEB_PORTAL_URL
): string {
  const cleanOrigin = String(baseOrigin || AUTHORIZED_WEB_PORTAL_URL).replace(/\/+$/, '');
  const norm = normalizeMasjidId(masjidId);
  const params = new URLSearchParams();
  params.set('apkAuth', sessionId.trim());
  if (norm !== DEFAULT_MASJID_ID) {
    params.set('masjid', norm);
  }
  return `${cleanOrigin}/apk-auth?${params.toString()}`;
}

/** Rewrites an APK handoff URL to the live dev preview origin while keeping the exact same ephemeral secret. */
export function buildPreviewFallbackAuthUrl(handoffUrl: string): string {
  try {
    const parsed = new URL(handoffUrl);
    const preview = new URL(DEV_PREVIEW_WEB_PORTAL_URL);
    return `${preview.origin}${parsed.pathname}${parsed.search}`;
  } catch {
    return `${DEV_PREVIEW_WEB_PORTAL_URL}/apk-auth`;
  }
}

/**
 * Opens an external HTTPS/HTTP URL in the phone's real browser (Chrome) via native Android
 * Intent.ACTION_VIEW bridge when running inside MasjidMobile-Alerts.apk, falling back to a
 * synthetic anchor click in web browsers (never uses window.open).
 */
export function openExternalBrowserUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!/^https?:\/\//i.test(trimmed)) return false;
  if (typeof window === 'undefined') return false;
  try {
    const bridge = (window as any).AndroidStorage;
    if (bridge && typeof bridge.openExternalUrl === 'function') {
      bridge.openExternalUrl(trimmed);
      return true;
    }
  } catch {
    // Fall through to anchor navigation fallback
  }
  try {
    const a = document.createElement('a');
    a.href = trimmed;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.style.display = 'none';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return true;
  } catch {
    return false;
  }
}

// =============================================================================
// Strict In-Memory Delegated Access Session Store (NEVER writes to localStorage)
// =============================================================================
let activeDelegatedSession: DelegatedAccessSession | null = null;
const sessionListeners = new Set<(session: DelegatedAccessSession | null) => void>();

export function getActiveDelegatedAccessSession(masjidId?: string | null): DelegatedAccessSession | null {
  if (!activeDelegatedSession) return null;
  if (masjidId) {
    const norm = normalizeMasjidId(masjidId);
    if (activeDelegatedSession.masjidId !== norm) return null;
  }
  return activeDelegatedSession;
}

export function setActiveDelegatedAccessSession(session: DelegatedAccessSession | null): void {
  activeDelegatedSession = session ? { ...session, masjidId: normalizeMasjidId(session.masjidId) } : null;
  sessionListeners.forEach((fn) => {
    try {
      fn(activeDelegatedSession);
    } catch {
      // ignore listener errors
    }
  });
}

export function clearActiveDelegatedAccessSession(): void {
  setActiveDelegatedAccessSession(null);
}

export function subscribeDelegatedAccessSession(
  listener: (session: DelegatedAccessSession | null) => void
): () => void {
  sessionListeners.add(listener);
  listener(activeDelegatedSession);
  return () => {
    sessionListeners.delete(listener);
  };
}

// =============================================================================
// Strict In-Memory APK Google Sign-In Session Store (NEVER writes to localStorage)
// Populated exclusively via verified Chrome OAuth handoff (/api/apk-auth/poll).
// =============================================================================
export interface ApkGoogleSession {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  photoURL?: string;
  idToken: string;
  isOwner: boolean;
  isCoAdmin: boolean;
  masjidId: string;
  verifiedAt: number;
}

let activeApkGoogleSession: ApkGoogleSession | null = null;
const apkGoogleListeners = new Set<(session: ApkGoogleSession | null) => void>();

export function getActiveApkGoogleSession(): ApkGoogleSession | null {
  return activeApkGoogleSession;
}

export function setActiveApkGoogleSession(session: ApkGoogleSession | null): void {
  activeApkGoogleSession = session
    ? { ...session, masjidId: normalizeMasjidId(session.masjidId) }
    : null;
  apkGoogleListeners.forEach((fn) => {
    try {
      fn(activeApkGoogleSession);
    } catch {
      // ignore listener errors
    }
  });
}

export function clearActiveApkGoogleSession(): void {
  setActiveApkGoogleSession(null);
}

export function subscribeApkGoogleSession(
  listener: (session: ApkGoogleSession | null) => void
): () => void {
  apkGoogleListeners.add(listener);
  listener(activeApkGoogleSession);
  return () => {
    apkGoogleListeners.delete(listener);
  };
}
