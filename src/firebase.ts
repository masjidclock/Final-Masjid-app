import { initializeApp, getApps, getApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
  sendSignInLinkToEmail,
  User,
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  setLogLevel,
  disableNetwork,
  enableNetwork,
  Firestore,
  doc,
  collection,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  serverTimestamp,
  onSnapshot,
} from 'firebase/firestore';
import {
  getMessaging,
  getToken,
  deleteToken,
  onMessage,
  isSupported as isMessagingSupported,
} from 'firebase/messaging';
import firebaseConfig from '../firebase-applet-config.json';
import {
  MasjidConfig,
  parseRawSchemaToConfig,
  serializeConfigToRawSchema,
  stripUndefinedDeep,
  pushConfigToFirestoreRest,
  pullConfigFromFirestoreRest,
  fetchConfigFromServer,
  isFirestoreReadBackedOff,
  computeConfigContentSignature,
  updateCachedFirestoreMetaFromSnapshot,
  DEFAULT_CLOUD_SYNC_URL,
  DEV_CLOUD_SYNC_URL,
  TvConnectionHealthState,
  TvHeartbeatEvaluation,
  evaluateTvConnectionHeartbeat,
  sendTvHeartbeatPing,
  isBrowserOnline,
  TV_SUBSCRIPTION_STALE_MS,
  syncConfigToServer,
  flushPendingOfflineConfigSync,
  registerSyncAuthTokenProvider,
  registerSyncAccessKeyProvider,
  hasExplicitTvThemeInRawSchema,
} from './utils/prayerLogic';
import {
  DEFAULT_MASJID_ID,
  isValidMasjidId,
  normalizeMasjidId,
  appendMasjidIdQuery,
  MAX_SAVED_MASJIDS,
} from './utils/multiUserLogic';
import {
  AUTHORIZED_WEB_PORTAL_URL,
  normalizeCoAdminEmail,
  emailToCoAdminKey,
  generateDelegatedAccessKey,
  normalizeDelegatedAccessKey,
  isValidDelegatedAccessKeyFormat,
  isValidKeyHashHex,
  maskAccessKeyPreview,
  hashDelegatedAccessKeySha256,
  isGooglePopupBlockedEnvironment,
  isValidApkAuthSessionId,
  generateApkAuthHandoffSecret,
  deriveApkAuthDocId,
  encryptApkAuthPayload,
  decryptApkAuthPayload,
  buildApkAuthHandoffUrl,
  getActiveDelegatedAccessSession,
  setActiveDelegatedAccessSession,
  clearActiveDelegatedAccessSession,
  getActiveApkGoogleSession,
  setActiveApkGoogleSession,
  clearActiveApkGoogleSession,
  type ApkGoogleSession,
  type DelegatedAccessSession,
  type MasjidCoAdminRecord,
  type MasjidAccessKeyRecord,
} from './utils/delegatedAccessLogic';
import {
  isValidFcmToken,
  shouldRefreshFcmToken,
  sanitizeDeviceBrand,
} from './utils/fcmPushHelper';
import type { PresentationConfig, PresentationDeckSummary, PresentationSlide } from './types/presentation';
import {
  MAX_PRESENTATION_SYNC_SLIDES,
  normalizePresentationConfig,
  sanitizePresentationDocId,
} from './utils/presentation';

// Silence @firebase/firestore internal WebChannel retry console.error spam when operating in restricted WebViews or offline mode
try {
  setLogLevel('silent');
} catch {
  // ignore
}

const app = initializeApp(firebaseConfig);

function createFirestoreInstance(): Firestore {
  try {
    const isFileOrApk =
      typeof window !== 'undefined' &&
      (window.location.protocol === 'file:' ||
        Boolean((window as any).__MASJID_TV_APK__) ||
        Boolean((window as any).__MASJID_FORCE_MOBILE__));
    return initializeFirestore(
      app,
      isFileOrApk
        ? { experimentalForceLongPolling: true }
        : { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

function isTransientOfflineError(error: unknown): boolean {
  const msg = (error instanceof Error ? error.message : String(error || '')).toLowerCase();
  const code = String((error as any)?.code || '').toLowerCase();
  return (
    code === 'unavailable' ||
    code === 'failed-precondition' ||
    msg.includes('client is offline') ||
    msg.includes('could not reach cloud firestore backend') ||
    msg.includes('unavailable') ||
    msg.includes('network error')
  );
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  if (!isTransientOfflineError(error)) {
    console.error('Firestore Error: ', JSON.stringify(errInfo));
  }
  throw new Error(JSON.stringify(errInfo));
}

export const MASJID_CONFIG_PATH = 'masjid_configs/default';

async function testConnection() {
  if (isFirestoreReadBackedOff()) return;
  try {
    await fetchConfigFromServer();
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline') &&
      !firebaseConfig.projectId
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

void testConnection();

export async function signInWithGoogleAdmin(): Promise<User> {
  const envCheck = isGooglePopupBlockedEnvironment();
  if (envCheck.blocked) {
    const err: any = new Error(
      envCheck.reason === 'standalone_pwa'
        ? 'Google Sign-In popups are restricted inside installed Home-Screen apps. Open the Web Portal in your regular Chrome browser to sign in, or activate an Admin Access Key in the Access tab.'
        : 'Google Sign-In popups are blocked inside the installed Android APK. Open the Authorized Web Portal in Chrome to sign in, or activate a Delegated Admin Access Key in the Access tab.'
    );
    err.code = 'auth/apk-webview-blocked';
    err.portalUrl = envCheck.portalUrl;
    throw err;
  }
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  try {
    const cred = await signInWithPopup(auth, provider);
    return cred.user;
  } catch (err: any) {
    const code = String(err?.code || '');
    const msg = String(err?.message || '').toLowerCase();
    if (
      code === 'auth/unauthorized-domain' ||
      code === 'auth/operation-not-supported-in-this-environment' ||
      code === 'auth/popup-blocked' ||
      msg.includes('requested action is invalid') ||
      msg.includes('unauthorized-domain')
    ) {
      const wrapped: any = new Error(
        'Google Sign-In cannot complete inside this embedded app or WebView. Open the Authorized Web Portal in regular Chrome browser to sign in, or use an Admin Access Key in the Access tab.'
      );
      wrapped.code = code === 'auth/unauthorized-domain' ? 'auth/unauthorized-domain' : 'auth/apk-webview-blocked';
      wrapped.portalUrl = `${AUTHORIZED_WEB_PORTAL_URL}/?mobile=1`;
      throw wrapped;
    }
    throw err;
  }
}

export async function signOutFirebaseAdmin(): Promise<void> {
  clearActiveDelegatedAccessSession();
  clearActiveApkGoogleSession();
  try {
    if (auth.currentUser) {
      await signOut(auth);
    }
  } catch {
    // ignore signOut errors in file:// WebView
  }
}

export function subscribeToFirebaseAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

registerSyncAuthTokenProvider(() => getCurrentFirebaseIdToken());
registerSyncAccessKeyProvider((masjidId) => getActiveDelegatedAccessSession(masjidId)?.rawKey || null);

const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;
const FIRESTORE_REST_DOC_PREFIX = `projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

function toFirestoreRestField(val: unknown): Record<string, any> {
  if (val === null || val === undefined) return { nullValue: null };
  if (typeof val === 'boolean') return { booleanValue: val };
  if (typeof val === 'number') {
    return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
  }
  if (typeof val === 'string') return { stringValue: val };
  if (Array.isArray(val)) return { arrayValue: { values: val.map(toFirestoreRestField) } };
  if (typeof val === 'object') {
    const fields: Record<string, any> = {};
    for (const [k, v] of Object.entries(val as Record<string, unknown>)) {
      if (v !== undefined) fields[k] = toFirestoreRestField(v);
    }
    return { mapValue: { fields } };
  }
  return { stringValue: String(val) };
}

function fromFirestoreRestField(v: any): any {
  if (!v || typeof v !== 'object') return undefined;
  if ('nullValue' in v) return null;
  if ('booleanValue' in v) return Boolean(v.booleanValue);
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return Number(v.doubleValue);
  if ('stringValue' in v) return String(v.stringValue);
  if ('timestampValue' in v) return String(v.timestampValue);
  if ('arrayValue' in v) {
    const arr = v.arrayValue?.values;
    return Array.isArray(arr) ? arr.map(fromFirestoreRestField) : [];
  }
  if ('mapValue' in v) {
    const fields = v.mapValue?.fields || {};
    const out: Record<string, any> = {};
    for (const [k, val] of Object.entries(fields)) {
      out[k] = fromFirestoreRestField(val);
    }
    return out;
  }
  return undefined;
}

function parseFirestoreRestFields(docObj: any): Record<string, any> {
  const fields = docObj?.fields;
  if (!fields || typeof fields !== 'object') return {};
  const out: Record<string, any> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = fromFirestoreRestField(v);
  }
  return out;
}

function buildFirestoreRestDocUrl(relativePath: string): string {
  const clean = relativePath.replace(/^\/+/, '');
  return `${FIRESTORE_REST_BASE}/${clean}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
}

function buildFirestoreRestCommitUrl(): string {
  return `${FIRESTORE_REST_BASE}:commit?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
}

function buildFirestoreRestRunQueryUrl(parentRelativePath?: string): string {
  const clean = parentRelativePath ? `/${parentRelativePath.replace(/^\/+/, '')}` : '';
  return `${FIRESTORE_REST_BASE}${clean}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
}

export interface ApkAuthStartResult {
  sessionId: string;
  pollSecret: string;
  authorizeUrl: string;
  apiBase: string;
  expiresInSec: number;
}

/**
 * Starts a cryptographic Chrome OAuth handoff session locally with ZERO server calls.
 * Generates a 256-bit ephemeral secret inside the APK, derives the unguessable Firestore docId,
 * and returns the external Chrome authorize URL immediately so Android APK sign-in never fails
 * against IAP/cookie-check proxies.
 */
export async function startApkGoogleSignInHandoff(
  masjidId: string = DEFAULT_MASJID_ID
): Promise<ApkAuthStartResult> {
  const normId = normalizeMasjidId(masjidId);
  const handoffSecret = generateApkAuthHandoffSecret();
  const docId = deriveApkAuthDocId(handoffSecret);
  const authorizeUrl = buildApkAuthHandoffUrl(handoffSecret, normId, AUTHORIZED_WEB_PORTAL_URL);
  return {
    sessionId: handoffSecret,
    pollSecret: docId,
    authorizeUrl,
    apiBase: 'firestore',
    expiresInSec: 300,
  };
}

/** Polls Cloud Firestore directly for the encrypted single-use Chrome OAuth handoff document. */
export async function pollApkGoogleSignInHandoff(
  handoffSecret: string,
  pollDocId?: string,
  _apiBase?: string
): Promise<
  | { status: 'pending' }
  | { status: 'expired' }
  | { status: 'completed'; session: ApkGoogleSession }
> {
  const cleanSecret = String(handoffSecret || '').trim().toLowerCase();
  if (!isValidApkAuthSessionId(cleanSecret)) {
    return { status: 'expired' };
  }
  const docId = pollDocId && isValidKeyHashHex(pollDocId) ? pollDocId : deriveApkAuthDocId(cleanSecret);
  const docUrl = buildFirestoreRestDocUrl(`apk_auth_sessions/${docId}`);
  try {
    const res = await fetch(docUrl, { cache: 'no-store' });
    if (res.status === 404) {
      return { status: 'pending' };
    }
    if (!res.ok) {
      return { status: 'pending' };
    }
    const rawDoc = await res.json().catch(() => null);
    const fields = parseFirestoreRestFields(rawDoc);
    const ciphertext = String(fields.ciphertext || '');
    const mac = String(fields.mac || '');
    const expiresAtMs = Number(fields.expiresAtMs || 0);
    if (!ciphertext || !mac) {
      return { status: 'pending' };
    }
    const decrypted = decryptApkAuthPayload<{
      uid: string;
      email: string;
      emailVerified: boolean;
      displayName: string;
      photoURL?: string;
      idToken: string;
      isOwner: boolean;
      isCoAdmin: boolean;
      masjidId: string;
      expiresAt: number;
    }>(cleanSecret, ciphertext, mac);
    if (!decrypted || !decrypted.idToken || !decrypted.uid) {
      return { status: 'expired' };
    }
    const effectiveExpiry = Math.min(
      expiresAtMs || Number.MAX_SAFE_INTEGER,
      Number(decrypted.expiresAt) || Number.MAX_SAFE_INTEGER
    );
    if (Date.now() > effectiveExpiry) {
      void fetch(docUrl, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${decrypted.idToken}` },
      }).catch(() => {});
      return { status: 'expired' };
    }
    const sess: ApkGoogleSession = {
      uid: String(decrypted.uid),
      email: String(decrypted.email || ''),
      emailVerified: Boolean(decrypted.emailVerified),
      displayName: String(decrypted.displayName || decrypted.email || 'Admin'),
      photoURL: typeof decrypted.photoURL === 'string' ? decrypted.photoURL : '',
      idToken: String(decrypted.idToken),
      isOwner: Boolean(decrypted.isOwner),
      isCoAdmin: Boolean(decrypted.isCoAdmin),
      masjidId: normalizeMasjidId(decrypted.masjidId),
      verifiedAt: Date.now(),
    };
    setActiveApkGoogleSession(sess);
    // Single-use cleanup: delete the encrypted handoff document immediately using the user's verified ID token
    void fetch(docUrl, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${sess.idToken}` },
    }).catch(() => {});
    return { status: 'completed', session: sess };
  } catch {
    return { status: 'pending' };
  }
}

/** Completes an APK Google Sign-In handoff from the authorized Chrome browser tab directly via Firestore. */
export async function completeApkGoogleSignInInBrowser(
  handoffSecret: string,
  masjidId: string = DEFAULT_MASJID_ID,
  forceAccountPicker: boolean = false
): Promise<{ ok: boolean; user?: { email: string; displayName: string; isOwner: boolean; isCoAdmin: boolean }; message: string }> {
  const cleanSecret = String(handoffSecret || '').trim().toLowerCase();
  if (!isValidApkAuthSessionId(cleanSecret)) {
    return {
      ok: false,
      message: 'This sign-in link is invalid or expired. Please tap Continue with Google again in the app.',
    };
  }
  let user = auth.currentUser;
  if (!user || forceAccountPicker) {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    const cred = await signInWithPopup(auth, provider);
    user = cred.user;
  }
  if (!user || !user.emailVerified) {
    return {
      ok: false,
      message: 'Please sign in with a verified Google account.',
    };
  }
  const idToken = await user.getIdToken(true);
  const normId = normalizeMasjidId(masjidId);
  const lowerEmail = String(user.email || '').trim().toLowerCase();
  const isSuper = lowerEmail === 'egsk2026@gmail.com';

  let isOwner = isSuper;
  let isCoAdmin = false;
  try {
    const masjidSnap = await getDoc(doc(db, 'masjid_configs', normId));
    if (masjidSnap.exists()) {
      const ownerId = String(masjidSnap.data()?.ownerId || '');
      if (ownerId && ownerId === user.uid) {
        isOwner = true;
      }
    }
    if (!isOwner && lowerEmail) {
      const emailKey = emailToCoAdminKey(lowerEmail);
      if (emailKey) {
        const coSnap = await getDoc(doc(db, 'masjid_configs', normId, 'co_admins', emailKey));
        isCoAdmin = coSnap.exists();
      }
    }
  } catch {
    // Allow user to still complete sign-in (e.g. for creating a brand new Masjid workspace)
  }

  const expiresAtMs = Date.now() + 5 * 60 * 1000;
  const payload = {
    uid: user.uid,
    email: user.email || '',
    emailVerified: Boolean(user.emailVerified),
    displayName: user.displayName || user.email || 'Admin',
    photoURL: user.photoURL || '',
    idToken,
    isOwner,
    isCoAdmin,
    masjidId: normId,
    expiresAt: expiresAtMs,
  };
  const { ciphertext, mac } = encryptApkAuthPayload(cleanSecret, payload);
  const docId = deriveApkAuthDocId(cleanSecret);

  try {
    await setDoc(doc(db, 'apk_auth_sessions', docId), {
      uid: user.uid,
      masjidId: normId,
      ciphertext,
      mac,
      expiresAtMs,
      createdAt: serverTimestamp(),
    });
  } catch (err: any) {
    return {
      ok: false,
      message: err?.message || 'Could not complete sign-in handoff. Please try again from the app.',
    };
  }

  return {
    ok: true,
    user: {
      email: payload.email,
      displayName: payload.displayName,
      isOwner,
      isCoAdmin,
    },
    message: 'Signed in! You can now switch back to Jama Masjid App.',
  };
}

export async function sendFirebasePasswordResetLink(
  email: string
): Promise<{ ok: boolean; message: string; code?: string }> {
  const trimmed = (email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return {
      ok: false,
      message: 'Please enter a valid email address.',
      code: 'auth/invalid-email',
    };
  }

  const continueUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?mobile=1&resetPin=1`
      : 'https://ais-pre-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app/?mobile=1&resetPin=1';

  try {
    await sendPasswordResetEmail(auth, trimmed, {
      url: continueUrl,
      handleCodeInApp: false,
    });
    return {
      ok: true,
      message: `Password reset link sent to ${trimmed} via Firebase Auth! Check your inbox (and spam folder).`,
    };
  } catch (err: any) {
    const code = err?.code || '';
    if (code === 'auth/operation-not-allowed') {
      try {
        await sendSignInLinkToEmail(auth, trimmed, {
          url: continueUrl,
          handleCodeInApp: true,
        });
        if (typeof window !== 'undefined') {
          window.localStorage.setItem('masjid-email-for-reset', trimmed);
        }
        return {
          ok: true,
          message: `Reset sign-in link sent to ${trimmed} via Firebase Auth! Check your email inbox.`,
        };
      } catch (innerErr: any) {
        return {
          ok: false,
          code: innerErr?.code || code,
          message:
            'Email/Password reset link requires Email/Password Sign-In to be enabled in your Firebase Console (Authentication → Sign-in method), or use Google Admin Recovery below.',
        };
      }
    }
    if (code === 'auth/user-not-found') {
      return {
        ok: false,
        code,
        message: `No Email/Password user found for ${trimmed} in Firebase Auth. Enable Email/Password in Firebase Console or use Google Admin Recovery below.`,
      };
    }
    return {
      ok: false,
      code,
      message: err?.message || 'Failed to send reset email via Firebase Auth.',
    };
  }
}

function sanitizePin(pin: string | undefined): string {
  return typeof pin === 'string' &&
    /^[0-9]{4}$/.test(pin) &&
    pin !== '1234' &&
    pin !== '7860'
    ? pin
    : '1995';
}

export function buildSanitizedFirestoreMasjidFields(
  cfg: MasjidConfig,
  alertTuple?: [string, string, string]
): {
  masjidName: string;
  masjidSub: string;
  masjidAddr: string;
  annText: string;
  annOn: boolean;
  mobilePin: string;
  payload: Record<string, any>;
} {
  const rawPayload = serializeConfigToRawSchema(cfg);
  const cleanPin = sanitizePin(cfg.mobilePin);
  const trimStr = (val: unknown, fb: string, max: number) =>
    String(val || fb).trim().slice(0, max) || fb;
  const sanitizedPayload: Record<string, any> = {
    masjid: rawPayload.masjid,
    pr: rawPayload.pr,
    jumuah: rawPayload.jumuah,
    sp: rawPayload.sp,
    ram: rawPayload.ram,
    cd: rawPayload.cd,
    loc: rawPayload.loc,
    api: rawPayload.api,
    hijriOffset: typeof rawPayload.hijriOffset === 'number' && !Number.isNaN(rawPayload.hijriOffset) ? rawPayload.hijriOffset : 0,
    dur: rawPayload.dur,
    ann: rawPayload.ann,
    pin: cleanPin,
    tickVolume: rawPayload.tickVolume,
    tickVolumes: rawPayload.tickVolumes,
    ui: rawPayload.ui,
    updatedAt: Date.now(),
  };
  if (rawPayload.lang !== undefined) {
    sanitizedPayload.lang = rawPayload.lang;
  }
  if (alertTuple && alertTuple.length === 3) {
    sanitizedPayload.alert = alertTuple;
  }

  return {
    masjidName: trimStr(rawPayload.masjid?.name, 'Jama Masjid', 120),
    masjidSub: trimStr(rawPayload.masjid?.sub, 'Masjid', 80),
    masjidAddr: trimStr(rawPayload.masjid?.addr, 'India', 200),
    annText: trimStr(rawPayload.ann?.text, 'Welcome to Masjid', 500),
    annOn: Boolean(rawPayload.ann?.on),
    mobilePin: cleanPin,
    payload: stripUndefinedDeep(sanitizedPayload),
  };
}

export interface MasjidWorkspaceSummary {
  id: string;
  name: string;
  city: string;
  ownerId: string;
  config: MasjidConfig;
  updatedAt: number;
}

export interface UserProfileRecord {
  uid: string;
  displayName: string;
  activeMasjidId: string;
  savedMasjidIds: string[];
}

function parseFirestoreMasjidSnapshot(
  id: string,
  data: Record<string, any>
): MasjidWorkspaceSummary | null {
  const payload = data?.payload;
  if (!payload || typeof payload !== 'object') return null;
  const rawPin = data?.mobilePin || payload.pin || '1995';
  const pinVal = rawPin === '1234' || rawPin === '7860' ? '1995' : rawPin;
  const snapUpdatedAt =
    typeof data?.updatedAt?.toMillis === 'function'
      ? data.updatedAt.toMillis()
      : Number(payload.updatedAt || Date.now());
  const updatedAtMs = Math.max(snapUpdatedAt, Number(payload.updatedAt || 0)) || Date.now();
  const config = parseRawSchemaToConfig({ ...payload, pin: pinVal, updatedAt: updatedAtMs });
  return {
    id,
    name: String(data?.masjidName || config.masjid || id).trim(),
    city: String(config.loc?.city || data?.masjidSub || '').trim(),
    ownerId: String(data?.ownerId || 'masjid_pin_admin'),
    config,
    updatedAt: updatedAtMs,
  };
}

/** Looks up any Masjid workspace in Firestore by its exact Masjid Code (works for TVs & worshippers without sign-in). */
export async function lookupMasjidByCode(masjidId: string): Promise<MasjidWorkspaceSummary | null> {
  const trimmed = String(masjidId || '').trim();
  if (!isValidMasjidId(trimmed)) return null;
  const path = `masjid_configs/${trimmed}`;
  try {
    const snap = await getDoc(doc(db, 'masjid_configs', trimmed));
    if (!snap.exists()) return null;
    return parseFirestoreMasjidSnapshot(snap.id, snap.data());
  } catch (error) {
    if (isTransientOfflineError(error)) {
      return null;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

/** Lists all Masjid workspaces owned by the currently signed-in verified user (strictly owner-scoped per Firestore rules). */
export async function listOwnedMasjidWorkspaces(): Promise<MasjidWorkspaceSummary[]> {
  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  if (!user && apkSession) {
    try {
      const res = await fetch(buildFirestoreRestRunQueryUrl(), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apkSession.idToken}`,
        },
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'masjid_configs' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'ownerId' },
                op: 'EQUAL',
                value: { stringValue: apkSession.uid },
              },
            },
          },
        }),
      });
      if (!res.ok) return [];
      const rows = await res.json().catch(() => []);
      if (!Array.isArray(rows)) return [];
      const results: MasjidWorkspaceSummary[] = [];
      for (const row of rows) {
        const docObj = row?.document;
        if (!docObj?.name) continue;
        const id = String(docObj.name).split('/').pop() || '';
        const parsed = parseFirestoreMasjidSnapshot(id, parseFirestoreRestFields(docObj));
        if (parsed) results.push(parsed);
      }
      results.sort((a, b) => b.updatedAt - a.updatedAt);
      return results;
    } catch {
      return [];
    }
  }
  if (!user) return [];
  const path = 'masjid_configs';
  try {
    const q = query(collection(db, 'masjid_configs'), where('ownerId', '==', user.uid));
    const snap = await getDocs(q);
    const results: MasjidWorkspaceSummary[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseFirestoreMasjidSnapshot(docSnap.id, docSnap.data());
      if (parsed) results.push(parsed);
    });
    results.sort((a, b) => b.updatedAt - a.updatedAt);
    return results;
  } catch (error) {
    if (isTransientOfflineError(error)) {
      return [];
    }
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

/** Creates a brand-new isolated Masjid workspace owned by the signed-in Google user. */
export async function createUserMasjidWorkspace(
  masjidId: string,
  initialCfg: MasjidConfig
): Promise<MasjidWorkspaceSummary> {
  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  if (!user && !apkSession) {
    throw new Error('Please sign in with Google before creating a new Masjid workspace.');
  }
  const cleanId = String(masjidId || '').trim();
  if (!isValidMasjidId(cleanId) || cleanId === DEFAULT_MASJID_ID) {
    throw new Error('Please choose a valid Masjid Code (letters, numbers, hyphens, underscores).');
  }

  const fields = buildSanitizedFirestoreMasjidFields(initialCfg);

  if (!user && apkSession) {
    const docUrl = buildFirestoreRestDocUrl(`masjid_configs/${cleanId}`);
    const checkRes = await fetch(docUrl, { cache: 'no-store' }).catch(() => null);
    if (checkRes && checkRes.status === 200) {
      throw new Error(`Masjid Code "${cleanId}" is already in use. Please try a different code.`);
    }
    const docName = `${FIRESTORE_REST_DOC_PREFIX}/masjid_configs/${cleanId}`;
    const restFields: Record<string, any> = {
      masjidName: { stringValue: fields.masjidName },
      masjidSub: { stringValue: fields.masjidSub },
      masjidAddr: { stringValue: fields.masjidAddr },
      annText: { stringValue: fields.annText },
      annOn: { booleanValue: Boolean(fields.annOn) },
      mobilePin: { stringValue: fields.mobilePin },
      payload: toFirestoreRestField(fields.payload),
      ownerId: { stringValue: apkSession.uid },
    };
    const commitRes = await fetch(buildFirestoreRestCommitUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apkSession.idToken}`,
      },
      body: JSON.stringify({
        writes: [
          {
            currentDocument: { exists: false },
            update: {
              name: docName,
              fields: restFields,
            },
            updateTransforms: [
              { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ],
      }),
    });
    if (!commitRes.ok) {
      if (commitRes.status === 409 || commitRes.status === 400) {
        const errBody = await commitRes.json().catch(() => ({}));
        const errText = String(errBody?.error?.message || '');
        if (errText.toLowerCase().includes('already exists')) {
          throw new Error(`Masjid Code "${cleanId}" is already in use. Please try a different code.`);
        }
      }
      if (commitRes.status === 401 || commitRes.status === 403) {
        throw new Error('Your Google sign-in session expired or lacks permission. Please sign in with Google again.');
      }
      throw new Error('Could not create Masjid workspace right now. Please check your internet connection.');
    }
    updateCachedFirestoreMetaFromSnapshot(
      apkSession.uid,
      null,
      fields.payload,
      fields.payload.updatedAt,
      cleanId
    );
    return {
      id: cleanId,
      name: fields.masjidName,
      city: initialCfg.loc?.city || fields.masjidSub,
      ownerId: apkSession.uid,
      config: initialCfg,
      updatedAt: fields.payload.updatedAt,
    };
  }

  const signedInUser = user!;
  const docPath = `masjid_configs/${cleanId}`;
  const docRef = doc(db, 'masjid_configs', cleanId);

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      throw new Error(`Masjid Code "${cleanId}" is already in use. Please try a different code.`);
    }
  } catch (error) {
    if (error instanceof Error && error.message.includes('already in use')) {
      throw error;
    }
    if (!isTransientOfflineError(error)) {
      handleFirestoreError(error, OperationType.GET, docPath);
    }
  }

  try {
    await setDoc(docRef, {
      ...fields,
      ownerId: signedInUser.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }

  updateCachedFirestoreMetaFromSnapshot(signedInUser.uid, null, fields.payload, fields.payload.updatedAt, cleanId);
  const idToken = await signedInUser.getIdToken().catch(() => '');
  void syncConfigToServer(initialCfg, undefined, undefined, cleanId, {
    skipFirestoreRest: true,
    authToken: idToken || undefined,
  }).catch(() => {});

  return {
    id: cleanId,
    name: fields.masjidName,
    city: initialCfg.loc?.city || fields.masjidSub,
    ownerId: signedInUser.uid,
    config: initialCfg,
    updatedAt: fields.payload.updatedAt,
  };
}

/** Deletes a user-owned custom Masjid workspace (never allows deleting 'default'). */
export async function deleteUserMasjidWorkspace(masjidId: string): Promise<void> {
  const cleanId = String(masjidId || '').trim();
  if (!isValidMasjidId(cleanId) || cleanId === DEFAULT_MASJID_ID) {
    throw new Error('The default Masjid workspace cannot be deleted.');
  }
  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  if (!user && apkSession) {
    const res = await fetch(buildFirestoreRestDocUrl(`masjid_configs/${cleanId}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${apkSession.idToken}` },
    });
    if (!res.ok) {
      throw new Error('Only the Masjid Owner can delete this workspace.');
    }
    return;
  }
  const docPath = `masjid_configs/${cleanId}`;
  try {
    await deleteDoc(doc(db, 'masjid_configs', cleanId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/** Loads the private per-user profile from /users/{uid}. */
export async function loadUserProfile(uid: string): Promise<UserProfileRecord | null> {
  if (!isValidMasjidId(uid)) return null;
  const docPath = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    const saved = Array.isArray(data?.savedMasjidIds)
      ? data.savedMasjidIds
          .filter((x: unknown): x is string => isValidMasjidId(x))
          .slice(0, MAX_SAVED_MASJIDS)
      : [DEFAULT_MASJID_ID];
    return {
      uid: String(data?.uid || uid),
      displayName: String(data?.displayName || 'User').slice(0, 80),
      activeMasjidId: normalizeMasjidId(data?.activeMasjidId),
      savedMasjidIds: saved,
    };
  } catch (error) {
    if (isTransientOfflineError(error)) return null;
    handleFirestoreError(error, OperationType.GET, docPath);
  }
}

/** Saves or updates the private per-user profile in /users/{uid} adhering strictly to UserProfileDoc schema. */
export async function syncUserProfile(
  user: User,
  activeMasjidId: string,
  savedMasjidIds: string[]
): Promise<void> {
  if (!user?.uid) return;
  const uid = user.uid;
  const docPath = `users/${uid}`;
  const docRef = doc(db, 'users', uid);
  const safeDisplayName =
    String(user.displayName || user.email?.split('@')[0] || 'Masjid Member')
      .trim()
      .slice(0, 80) || 'Masjid Member';
  const safeActiveId = normalizeMasjidId(activeMasjidId);
  const safeSavedIds = Array.from(
    new Set(
      [safeActiveId, ...savedMasjidIds].filter((id) => isValidMasjidId(id))
    )
  ).slice(0, MAX_SAVED_MASJIDS);

  try {
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateDoc(docRef, {
        displayName: safeDisplayName,
        activeMasjidId: safeActiveId,
        savedMasjidIds: safeSavedIds,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        uid,
        displayName: safeDisplayName,
        activeMasjidId: safeActiveId,
        savedMasjidIds: safeSavedIds,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    if (isTransientOfflineError(error)) return;
    handleFirestoreError(error, OperationType.WRITE, docPath);
  }
}

/** Returns the current signed-in Firebase user's ID token (or verified APK Google handoff token), or empty string when signed out. */
export async function getCurrentFirebaseIdToken(): Promise<string> {
  const user = auth.currentUser;
  if (user) {
    try {
      return await user.getIdToken();
    } catch {
      return '';
    }
  }
  return getActiveApkGoogleSession()?.idToken || '';
}

// =============================================================================
// Delegated Admin Access: Method 1 (Co-Admins by Their Own Google Email)
//                       & Method 2 (Revocable Delegated Admin Access Keys)
// =============================================================================

/** Checks if the currently signed-in verified Google user is an authorized Co-Admin for a Masjid. */
export async function checkIsCurrentUserCoAdmin(masjidId: string = DEFAULT_MASJID_ID): Promise<boolean> {
  const user = auth.currentUser;
  if (!user?.email || !user.emailVerified) return false;
  const normId = normalizeMasjidId(masjidId);
  const emailKey = emailToCoAdminKey(user.email);
  if (!emailKey) return false;
  try {
    const snap = await getDoc(doc(db, 'masjid_configs', normId, 'co_admins', emailKey));
    return snap.exists();
  } catch {
    return false;
  }
}

/** Lists all Co-Admins authorized for a Masjid (Owner / Super-Admin only; Pillar 8 owner-scoped query). */
export async function listMasjidCoAdmins(masjidId: string = DEFAULT_MASJID_ID): Promise<MasjidCoAdminRecord[]> {
  const user = auth.currentUser;
  if (!user) return [];
  const normId = normalizeMasjidId(masjidId);
  const isSuper = (user.email || '').trim().toLowerCase() === 'egsk2026@gmail.com';
  try {
    const colRef = collection(db, 'masjid_configs', normId, 'co_admins');
    const q = isSuper ? colRef : query(colRef, where('ownerId', '==', user.uid));
    const snap = await getDocs(q);
    const list: MasjidCoAdminRecord[] = [];
    snap.forEach((d) => {
      const data = d.data();
      list.push({
        emailKey: String(data?.emailKey || d.id),
        masjidId: String(data?.masjidId || normId),
        ownerId: String(data?.ownerId || ''),
        email: String(data?.email || ''),
        label: String(data?.label || 'Co-Admin'),
        createdAt: typeof data?.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : undefined,
      });
    });
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  } catch (error) {
    if (isTransientOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, `masjid_configs/${normId}/co_admins`);
  }
}

/** Grants a trusted person Co-Admin edit access using their OWN Google email (Owner never shares password). */
export async function addMasjidCoAdmin(
  masjidId: string,
  rawEmail: string,
  rawLabel?: string
): Promise<MasjidCoAdminRecord> {
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Sign in with the Masjid Owner Google account first.');
  }
  const normId = normalizeMasjidId(masjidId);
  const email = normalizeCoAdminEmail(rawEmail);
  const emailKey = email ? emailToCoAdminKey(email) : null;
  if (!email || !emailKey) {
    throw new Error('Please enter a valid Google email address (e.g. imam.name@gmail.com).');
  }
  const label = String(rawLabel || email.split('@')[0] || 'Co-Admin').trim().slice(0, 80) || 'Co-Admin';
  const docPath = `masjid_configs/${normId}/co_admins/${emailKey}`;
  try {
    await setDoc(doc(db, 'masjid_configs', normId, 'co_admins', emailKey), {
      emailKey,
      masjidId: normId,
      ownerId: user.uid,
      email,
      label,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      emailKey,
      masjidId: normId,
      ownerId: user.uid,
      email,
      label,
      createdAt: Date.now(),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/** Immediately revokes a Co-Admin's edit access for a Masjid. */
export async function removeMasjidCoAdmin(masjidId: string, emailKey: string): Promise<void> {
  const normId = normalizeMasjidId(masjidId);
  const cleanKey = String(emailKey || '').trim();
  if (!cleanKey) return;
  const docPath = `masjid_configs/${normId}/co_admins/${cleanKey}`;
  try {
    await deleteDoc(doc(db, 'masjid_configs', normId, 'co_admins', cleanKey));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

/** Lists all revocable Delegated Admin Access Keys for a Masjid (hashes & masked previews only; never raw keys). */
export async function listMasjidAccessKeys(
  masjidId: string = DEFAULT_MASJID_ID
): Promise<MasjidAccessKeyRecord[]> {
  const normId = normalizeMasjidId(masjidId);
  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  if (!user && apkSession) {
    const isSuper = (apkSession.email || '').trim().toLowerCase() === 'egsk2026@gmail.com';
    try {
      const structuredQuery: Record<string, any> = {
        from: [{ collectionId: 'access_keys' }],
      };
      if (!isSuper) {
        structuredQuery.where = {
          fieldFilter: {
            field: { fieldPath: 'ownerId' },
            op: 'EQUAL',
            value: { stringValue: apkSession.uid },
          },
        };
      }
      const res = await fetch(buildFirestoreRestRunQueryUrl(`masjid_configs/${normId}`), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apkSession.idToken}`,
        },
        body: JSON.stringify({ structuredQuery }),
      });
      if (!res.ok) return [];
      const rows = await res.json().catch(() => []);
      if (!Array.isArray(rows)) return [];
      const list: MasjidAccessKeyRecord[] = [];
      for (const row of rows) {
        const docObj = row?.document;
        if (!docObj?.name) continue;
        const data = parseFirestoreRestFields(docObj);
        if (data.active === false) continue;
        const docId = String(docObj.name).split('/').pop() || '';
        const createdAtMs = typeof data.createdAt === 'string' ? Date.parse(data.createdAt) : undefined;
        list.push({
          keyHash: String(data.keyHash || docId),
          masjidId: String(data.masjidId || normId),
          ownerId: String(data.ownerId || ''),
          label: String(data.label || 'Delegated Key'),
          keyPreview: String(data.keyPreview || 'MSJ-****-****-****-****'),
          active: data.active !== false,
          createdAt: Number.isFinite(createdAtMs) ? createdAtMs : undefined,
        });
      }
      list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      return list;
    } catch {
      return [];
    }
  }
  if (!user) return [];
  const isSuper = (user.email || '').trim().toLowerCase() === 'egsk2026@gmail.com';
  try {
    const colRef = collection(db, 'masjid_configs', normId, 'access_keys');
    const q = isSuper ? colRef : query(colRef, where('ownerId', '==', user.uid));
    const snap = await getDocs(q);
    const list: MasjidAccessKeyRecord[] = [];
    snap.forEach((d) => {
      const data = d.data();
      if (data?.active === false) return;
      list.push({
        keyHash: String(data?.keyHash || d.id),
        masjidId: String(data?.masjidId || normId),
        ownerId: String(data?.ownerId || ''),
        label: String(data?.label || 'Delegated Key'),
        keyPreview: String(data?.keyPreview || 'MSJ-****-****-****-****'),
        active: data?.active !== false,
        createdAt: typeof data?.createdAt?.toMillis === 'function' ? data.createdAt.toMillis() : undefined,
      });
    });
    list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
    return list;
  } catch (error) {
    if (isTransientOfflineError(error)) return [];
    handleFirestoreError(error, OperationType.LIST, `masjid_configs/${normId}/access_keys`);
  }
}

/**
 * Generates a high-entropy Delegated Admin Access Key and stores ONLY its SHA-256 hash in Firestore.
 * Returns the one-time raw key for the Owner to copy and share with an APK or trusted helper.
 */
export async function createMasjidAccessKey(
  masjidId: string,
  rawLabel?: string
): Promise<{ rawKey: string; record: MasjidAccessKeyRecord }> {
  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  if (!user && !apkSession) {
    throw new Error('Sign in with the Masjid Owner Google account first.');
  }
  const normId = normalizeMasjidId(masjidId);
  const label = String(rawLabel || 'Committee / APK Device').trim().slice(0, 80) || 'Committee / APK Device';
  const rawKey = generateDelegatedAccessKey();
  const keyHash = await hashDelegatedAccessKeySha256(rawKey);
  const keyPreview = maskAccessKeyPreview(rawKey);

  if (!user && apkSession) {
    const docName = `${FIRESTORE_REST_DOC_PREFIX}/masjid_configs/${normId}/access_keys/${keyHash}`;
    const res = await fetch(buildFirestoreRestCommitUrl(), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apkSession.idToken}`,
      },
      body: JSON.stringify({
        writes: [
          {
            currentDocument: { exists: false },
            update: {
              name: docName,
              fields: {
                keyHash: { stringValue: keyHash },
                masjidId: { stringValue: normId },
                ownerId: { stringValue: apkSession.uid },
                label: { stringValue: label },
                keyPreview: { stringValue: keyPreview },
                active: { booleanValue: true },
              },
            },
            updateTransforms: [
              { fieldPath: 'createdAt', setToServerValue: 'REQUEST_TIME' },
              { fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error('Only the Masjid Owner can generate Admin Access Keys. Please sign in with the Owner account.');
      }
      throw new Error('Could not generate Access Key right now. Please check your internet connection.');
    }
    return {
      rawKey,
      record: {
        keyHash,
        masjidId: normId,
        ownerId: apkSession.uid,
        label,
        keyPreview,
        active: true,
        createdAt: Date.now(),
      },
    };
  }

  const signedInUser = user!;
  const docPath = `masjid_configs/${normId}/access_keys/${keyHash}`;
  try {
    await setDoc(doc(db, 'masjid_configs', normId, 'access_keys', keyHash), {
      keyHash,
      masjidId: normId,
      ownerId: signedInUser.uid,
      label,
      keyPreview,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {
      rawKey,
      record: {
        keyHash,
        masjidId: normId,
        ownerId: signedInUser.uid,
        label,
        keyPreview,
        active: true,
        createdAt: Date.now(),
      },
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, docPath);
  }
}

/** Immediately revokes a Delegated Admin Access Key so it can no longer publish changes. */
export async function revokeMasjidAccessKey(masjidId: string, keyHash: string): Promise<void> {
  const normId = normalizeMasjidId(masjidId);
  const cleanHash = String(keyHash || '').trim().toLowerCase();
  if (!isValidKeyHashHex(cleanHash)) return;

  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  if (!user && apkSession) {
    const res = await fetch(buildFirestoreRestDocUrl(`masjid_configs/${normId}/access_keys/${cleanHash}`), {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${apkSession.idToken}` },
    });
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) {
        throw new Error('Only the Masjid Owner can revoke Admin Access Keys.');
      }
      throw new Error('Could not revoke Access Key right now.');
    }
    return;
  }

  const docPath = `masjid_configs/${normId}/access_keys/${cleanHash}`;
  try {
    await deleteDoc(doc(db, 'masjid_configs', normId, 'access_keys', cleanHash));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, docPath);
  }
}

function getVerifyAccessKeyEndpoints(): string[] {
  const isNativeApk =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' || Boolean((window as any).__MASJID_TV_APK__));
  const preBase = DEFAULT_CLOUD_SYNC_URL.replace(/\/api\/config\/?$/i, '');
  const devBase = DEV_CLOUD_SYNC_URL.replace(/\/api\/config\/?$/i, '');
  if (isNativeApk) {
    return [`${preBase}/api/masjid-access-keys/verify`, `${devBase}/api/masjid-access-keys/verify`];
  }
  const endpoints = ['/api/masjid-access-keys/verify'];
  if (typeof window !== 'undefined' && window.location?.origin) {
    if (!preBase.startsWith(window.location.origin)) {
      endpoints.push(`${preBase}/api/masjid-access-keys/verify`);
    }
  }
  return endpoints;
}

/**
 * Verifies a Delegated Admin Access Key against the backend relay & Firestore hash store,
 * and activates an in-memory-only DelegatedAccessSession (never stored in localStorage).
 */
export async function verifyAndActivateDelegatedAccessKey(
  masjidId: string,
  rawInputKey: string
): Promise<{ ok: boolean; session?: DelegatedAccessSession; message: string }> {
  const normId = normalizeMasjidId(masjidId);
  const normalizedKey = normalizeDelegatedAccessKey(rawInputKey);
  if (!isValidDelegatedAccessKeyFormat(normalizedKey)) {
    return {
      ok: false,
      message: 'Invalid Access Key format. Expected MSJ-XXXX-XXXX-XXXX-XXXX.',
    };
  }
  const keyHash = await hashDelegatedAccessKeySha256(normalizedKey);
  const fallbackPreview = maskAccessKeyPreview(normalizedKey);

  // 1. Primary verification via server relay (enforces rate limiting and validates live relay path)
  const endpoints = getVerifyAccessKeyEndpoints();
  let serverAnswered = false;
  for (const endpoint of endpoints) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ masjidId: normId, accessKey: normalizedKey }),
      });
      serverAnswered = true;
      const body = await res.json().catch(() => ({}));
      if (res.ok && body?.ok) {
        const session: DelegatedAccessSession = {
          masjidId: normId,
          rawKey: normalizedKey,
          keyHash,
          label: String(body.label || 'Delegated Admin'),
          keyPreview: String(body.keyPreview || fallbackPreview),
          verifiedAt: Date.now(),
        };
        setActiveDelegatedAccessSession(session);
        return {
          ok: true,
          session,
          message: `Admin Access Key verified (${session.label}). You can now edit & publish prayer timings.`,
        };
      }
      if (res.status === 429) {
        return {
          ok: false,
          message: body?.error || 'Too many failed attempts. Please wait a few minutes and try again.',
        };
      }
      if (res.status === 401 || res.status === 403 || res.status === 400) {
        return {
          ok: false,
          message: body?.error || 'Invalid or revoked Access Key for this Masjid.',
        };
      }
    } catch {
      // Try next endpoint or Firestore fallback if server is temporarily unreachable
    }
  }

  // 2. Direct Firestore hash lookup fallback only if backend relay endpoints were unreachable
  if (!serverAnswered) {
    try {
      const snap = await getDoc(doc(db, 'masjid_configs', normId, 'access_keys', keyHash));
      if (snap.exists()) {
        const data = snap.data();
        if (data?.active === true && data?.masjidId === normId) {
          const session: DelegatedAccessSession = {
            masjidId: normId,
            rawKey: normalizedKey,
            keyHash,
            label: String(data?.label || 'Delegated Admin'),
            keyPreview: String(data?.keyPreview || fallbackPreview),
            verifiedAt: Date.now(),
          };
          setActiveDelegatedAccessSession(session);
          return {
            ok: true,
            session,
            message: `Admin Access Key verified (${session.label}).`,
          };
        }
      }
      return {
        ok: false,
        message: 'Invalid or revoked Access Key for this Masjid.',
      };
    } catch {
      return {
        ok: false,
        message: 'Could not reach the server to verify this Access Key. Please check your internet connection.',
      };
    }
  }

  return {
    ok: false,
    message: 'Invalid or revoked Access Key for this Masjid.',
  };
}

export async function saveMasjidConfigToFirestore(
  cfg: MasjidConfig,
  alertTuple?: [string, string, string],
  masjidId: string = DEFAULT_MASJID_ID,
  options?: { pinUnlocked?: boolean; adminPin?: string }
): Promise<boolean> {
  const normId = normalizeMasjidId(masjidId);
  const docPath = `masjid_configs/${normId}`;
  const user = auth.currentUser;
  const apkSession = !user ? getActiveApkGoogleSession() : null;
  const delegatedSession = getActiveDelegatedAccessSession(normId);
  const effectivePin =
    options?.adminPin && /^\d{4}$/.test(options.adminPin.trim())
      ? options.adminPin.trim()
      : cfg.mobilePin && /^\d{4}$/.test(cfg.mobilePin) && cfg.mobilePin !== '1234' && cfg.mobilePin !== '7860'
        ? cfg.mobilePin
        : '1995';
  const allowDefaultPinWrite = normId === DEFAULT_MASJID_ID;

  if (!user && apkSession) {
    // Verified Android APK Google Sign-In session -> commit directly to Cloud Firestore REST API using user's own Bearer token
    const rawPayload = serializeConfigToRawSchema(cfg) as Record<string, any>;
    rawPayload.updatedAt = Date.now();
    rawPayload.__forceFirestoreWrite = true;
    if (alertTuple && alertTuple.length === 3) {
      rawPayload.alert = alertTuple;
    }
    const firestoreOk = await pushConfigToFirestoreRest(rawPayload, normId, apkSession.idToken);
    if (!firestoreOk) {
      throw new Error(
        'Permission denied: Your Google session may have expired or lacks edit rights for this Masjid. Please sign in again.'
      );
    }
    void syncConfigToServer(cfg, undefined, alertTuple, normId, {
      skipFirestoreRest: true,
      authToken: apkSession.idToken,
    }).catch(() => {});
    return true;
  }

  if (!user && delegatedSession && !allowDefaultPinWrite) {
    // Delegated Admin Access Key path (works inside Android APK & without sharing Owner Google password)
    const relayOk = await syncConfigToServer(cfg, undefined, alertTuple, normId, {
      skipFirestoreRest: true,
      accessKey: delegatedSession.rawKey,
    });
    if (!relayOk) {
      throw new Error(
        'Permission denied: Your Delegated Admin Access Key could not sync (it may have been revoked or offline).'
      );
    }
    return true;
  }

  if (!user && !allowDefaultPinWrite) {
    throw new Error(
      'Permission denied: Sign in with Google or enter an Admin Access Key to sync cloud changes.'
    );
  }

  const fields = buildSanitizedFirestoreMasjidFields(cfg, alertTuple);
  const docRef = doc(db, 'masjid_configs', normId);

  try {
    await updateDoc(docRef, {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (updateError: any) {
    const code = String(updateError?.code || '').toLowerCase();
    const msg = String(updateError?.message || '').toLowerCase();
    if (normId === DEFAULT_MASJID_ID && (code.includes('not-found') || msg.includes('no document to update'))) {
      try {
        await setDoc(docRef, {
          ...fields,
          ownerId: 'masjid_pin_admin',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (createError) {
        if (isTransientOfflineError(createError)) {
          return false;
        }
        handleFirestoreError(createError, OperationType.CREATE, docPath);
      }
    } else {
      if (isTransientOfflineError(updateError)) {
        return false;
      }
      // Fallback to Firestore REST commit for default PIN admin in standalone APK environments
      if (normId === DEFAULT_MASJID_ID && !user) {
        const rawPayload = serializeConfigToRawSchema(cfg) as Record<string, any>;
        rawPayload.updatedAt = Date.now();
        rawPayload.__forceFirestoreWrite = true;
        if (alertTuple && alertTuple.length === 3) {
          rawPayload.alert = alertTuple;
        }
        const restOk = await pushConfigToFirestoreRest(rawPayload, normId);
        if (!restOk) {
          const relayFallbackOk = await syncConfigToServer(cfg, undefined, alertTuple, normId, {
            skipFirestoreRest: true,
            adminPin: effectivePin,
          }).catch(() => false);
          if (!relayFallbackOk) {
            handleFirestoreError(updateError, OperationType.UPDATE, docPath);
          }
          return true;
        }
      } else {
        handleFirestoreError(updateError, OperationType.UPDATE, docPath);
      }
    }
  }

  updateCachedFirestoreMetaFromSnapshot(
    user?.uid || 'masjid_pin_admin',
    null,
    fields.payload,
    fields.payload.updatedAt,
    normId
  );
  const idToken = user ? await user.getIdToken().catch(() => '') : '';
  void syncConfigToServer(cfg, undefined, alertTuple, normId, {
    skipFirestoreRest: true,
    authToken: idToken || undefined,
    accessKey: delegatedSession?.rawKey || undefined,
    adminPin: allowDefaultPinWrite ? effectivePin : undefined,
  }).catch(() => {});
  return true;
}

const subscriptionHealthState: TvConnectionHealthState = {
  lastHeartbeatSentAt: 0,
  lastHeartbeatAckAt: 0,
  lastSseEventAt: 0,
  lastSnapshotAt: 0,
  sseReadyState: -1,
  snapshotConnected: false,
  consecutiveFailures: 0,
  reconnectCount: 0,
};

let activeReconnectSseHandler: (() => void) | null = null;
let activeReconnectSnapshotHandler: (() => void) | null = null;
let activeTriggerPollHandler: (() => Promise<void>) | null = null;

export function getMasjidSubscriptionHealth(): TvConnectionHealthState {
  return { ...subscriptionHealthState };
}

/**
 * Resets failure backoff and immediately re-establishes SSE and Firestore connections
 * when network connectivity returns after an offline outage.
 */
export function recoverMasjidConnectionNow(): void {
  subscriptionHealthState.consecutiveFailures = 0;
  subscriptionHealthState.lastHeartbeatSentAt = 0;
  void enableNetwork(db).catch(() => {});
  if (auth.currentUser) {
    void flushPendingOfflineConfigSync();
  }
  if (activeReconnectSseHandler) activeReconnectSseHandler();
  if (activeReconnectSnapshotHandler) activeReconnectSnapshotHandler();
  if (activeTriggerPollHandler) void activeTriggerPollHandler();
}

/**
 * Periodically validates the TV emulator's live SSE socket and Firestore onSnapshot subscription.
 * Operates completely independently of internet connectivity: when offline, avoids connection storms
 * while keeping heartbeat/anti-idle and wake-lock enforcement active, and auto-recovers once online.
 */
export async function validateActiveMasjidSubscription(
  nowMs: number = Date.now(),
  masjidId: string = DEFAULT_MASJID_ID
): Promise<{
  healthy: boolean;
  reconnectedSse: boolean;
  resubscribedSnapshot: boolean;
  updatedAt: number;
  online: boolean;
  evaluation: TvHeartbeatEvaluation;
}> {
  const normId = normalizeMasjidId(masjidId);
  const online = isBrowserOnline();
  const evaluation = evaluateTvConnectionHeartbeat(
    subscriptionHealthState,
    nowMs,
    TV_SUBSCRIPTION_STALE_MS,
    online
  );
  let reconnectedSse = false;
  let resubscribedSnapshot = false;

  if (!online) {
    return {
      healthy: false,
      reconnectedSse: false,
      resubscribedSnapshot: false,
      updatedAt: 0,
      online: false,
      evaluation,
    };
  }

  if (evaluation.shouldReconnectSse && activeReconnectSseHandler) {
    activeReconnectSseHandler();
    reconnectedSse = true;
  }
  if (evaluation.shouldResubscribeSnapshot && activeReconnectSnapshotHandler) {
    activeReconnectSnapshotHandler();
    resubscribedSnapshot = true;
  }

  if (!evaluation.shouldPingServer) {
    return {
      healthy: false,
      reconnectedSse,
      resubscribedSnapshot,
      updatedAt: 0,
      online: true,
      evaluation,
    };
  }

  subscriptionHealthState.lastHeartbeatSentAt = nowMs;
  const ping = await sendTvHeartbeatPing(undefined, normId);
  if (ping.ok) {
    subscriptionHealthState.lastHeartbeatAckAt = Date.now();
    subscriptionHealthState.consecutiveFailures = 0;
  } else {
    subscriptionHealthState.consecutiveFailures += 1;
  }

  return {
    healthy: Boolean(evaluation.isHealthy && ping.ok),
    reconnectedSse,
    resubscribedSnapshot,
    updatedAt: ping.updatedAt,
    online: true,
    evaluation,
  };
}

export function subscribeToFirestoreMasjidConfig(
  onConfigUpdate: (
    config: MasjidConfig,
    rawSchema: any,
    meta?: { masjidId: string; ownerId: string; hasExplicitTvTheme?: boolean }
  ) => void,
  masjidId: string = DEFAULT_MASJID_ID
): () => void {
  const normId = normalizeMasjidId(masjidId);
  let active = true;
  let lastUpdatedAt = 0;
  let lastConfigSig = '';
  let lastOwnerId = normId === DEFAULT_MASJID_ID ? 'masjid_pin_admin' : '';

  const applyCandidate = (
    cfg: MasjidConfig,
    updatedAtMs: number,
    ownerId?: string,
    hasExplicitTvTheme: boolean = true
  ) => {
    if (!active) return;
    if (ownerId) lastOwnerId = ownerId;
    // Never allow an older polled snapshot to overwrite a fresher real-time config
    if (lastUpdatedAt > 0 && updatedAtMs > 0 && updatedAtMs < lastUpdatedAt) {
      return;
    }
    const rawSchema = serializeConfigToRawSchema(cfg);
    if (updatedAtMs > 0) {
      rawSchema.updatedAt = updatedAtMs;
    }
    const nextSig = computeConfigContentSignature(rawSchema);
    const isNewerTimestamp = updatedAtMs > lastUpdatedAt;
    const isContentChanged = nextSig !== lastConfigSig;
    if (isNewerTimestamp || isContentChanged) {
      if (updatedAtMs > 0) {
        lastUpdatedAt = Math.max(lastUpdatedAt, updatedAtMs);
      }
      lastConfigSig = nextSig;
      onConfigUpdate(cfg, rawSchema, { masjidId: normId, ownerId: lastOwnerId, hasExplicitTvTheme });
    }
  };

  // 1. Real-time Firebase Firestore onSnapshot push stream (0 reads while idle, <200ms push when Mobile/TV saves)
  let unsubSnapshot: (() => void) | null = null;
  const connectSnapshot = () => {
    if (!active) return;
    if (unsubSnapshot) {
      try {
        unsubSnapshot();
      } catch {
        // ignore
      }
      unsubSnapshot = null;
    }
    try {
      const configDocRef = doc(db, 'masjid_configs', normId);
      subscriptionHealthState.snapshotConnected = true;
      unsubSnapshot = onSnapshot(
        configDocRef,
        (snapshot) => {
          if (!active) return;
          subscriptionHealthState.snapshotConnected = true;
          subscriptionHealthState.lastSnapshotAt = Date.now();
          if (!snapshot.exists()) return;
          const data = snapshot.data();
          const payload = data?.payload;
          if (!payload || typeof payload !== 'object') return;
          const rawPin = data?.mobilePin || payload.pin || '1995';
          const pinVal = rawPin === '1234' || rawPin === '7860' ? '1995' : rawPin;
          const snapUpdatedAt =
            typeof data?.updatedAt?.toMillis === 'function'
              ? data.updatedAt.toMillis()
              : Number(payload.updatedAt || Date.now());
          const updatedAtMs = Math.max(snapUpdatedAt, Number(payload.updatedAt || 0)) || Date.now();
          const createdAtIso =
            typeof data?.createdAt?.toDate === 'function'
              ? data.createdAt.toDate().toISOString()
              : typeof data?.createdAt === 'string'
              ? data.createdAt
              : null;
          const ownerIdVal = String(data?.ownerId || 'masjid_pin_admin');
          updateCachedFirestoreMetaFromSnapshot(
            ownerIdVal,
            createdAtIso,
            { ...payload, pin: pinVal, updatedAt: updatedAtMs },
            updatedAtMs,
            normId
          );
          const parsedCfg = parseRawSchemaToConfig({ ...payload, pin: pinVal, updatedAt: updatedAtMs });
          applyCandidate(parsedCfg, updatedAtMs, ownerIdVal, hasExplicitTvThemeInRawSchema(payload));
          // Heal local /api/config cache only when signed in as verified owner/admin (never send unauthenticated POSTs)
          const currentUser = auth.currentUser;
          const canHealRelayCache = Boolean(
            currentUser &&
              (currentUser.uid === ownerIdVal ||
                (currentUser.emailVerified &&
                  (currentUser.email || '').toLowerCase() === 'egsk2026@gmail.com'))
          );
          if (
            canHealRelayCache &&
            currentUser &&
            typeof window !== 'undefined' &&
            (window.location.protocol === 'http:' || window.location.protocol === 'https:')
          ) {
            void currentUser
              .getIdToken()
              .then((token) => {
                if (!token) return;
                return fetch(appendMasjidIdQuery('/api/config', normId), {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({
                    ...payload,
                    masjidId: normId,
                    ownerId: ownerIdVal,
                    pin: pinVal,
                    updatedAt: updatedAtMs,
                    __clientPushedFirestore: true,
                  }),
                });
              })
              .catch(() => {});
          }
        },
        (error) => {
          subscriptionHealthState.snapshotConnected = false;
          if (!isTransientOfflineError(error)) {
            // Fallback to SSE + /api/config polling silently if WebChannel is blocked
          }
        }
      );
    } catch {
      subscriptionHealthState.snapshotConnected = false;
    }
  };

  connectSnapshot();

  // 2. Real-time Server-Sent Events (/api/config/stream) for <50ms local/Cloud Run relay push + 15s socket heartbeat
  let eventSource: EventSource | null = null;
  let sseConsecutiveErrors = 0;
  let nextSseRetryAt = 0;
  let relayPollFailures = 0;
  let nextRelayPollAt = 0;
  let lastSnapshotConnectAt = Date.now();
  const isNativeApkRuntime =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' || Boolean((window as any).__MASJID_TV_APK__));

  const connectSse = (force: boolean = false) => {
    if (!active) return;
    const now = Date.now();
    if (!force && now < nextSseRetryAt) {
      return;
    }
    if (eventSource) {
      try {
        eventSource.close();
      } catch {
        // ignore
      }
      eventSource = null;
    }
    if (typeof window === 'undefined' || typeof EventSource === 'undefined') {
      subscriptionHealthState.sseReadyState = -1;
      return;
    }
    try {
      const baseSseUrl = isNativeApkRuntime ? `${DEFAULT_CLOUD_SYNC_URL}/stream` : '/api/config/stream';
      const sseUrl = appendMasjidIdQuery(baseSseUrl, normId);
      const es = new EventSource(sseUrl);
      eventSource = es;
      subscriptionHealthState.sseReadyState = es.readyState;
      subscriptionHealthState.lastSseEventAt = Date.now();

      es.onopen = () => {
        if (!active) return;
        sseConsecutiveErrors = 0;
        nextSseRetryAt = 0;
        subscriptionHealthState.sseReadyState = es.readyState;
        subscriptionHealthState.lastSseEventAt = Date.now();
      };

      es.onmessage = (ev) => {
        if (!active || !ev.data) return;
        sseConsecutiveErrors = 0;
        subscriptionHealthState.sseReadyState = es.readyState;
        subscriptionHealthState.lastSseEventAt = Date.now();
        try {
          const data = JSON.parse(ev.data);
          if (data?.empty) return;
          const raw = data?.rawSchema || data;
          if (raw && (raw.pr || raw.masjid)) {
            const ts = Number(data?.updatedAt || raw.updatedAt || Date.now());
            const parsedCfg = parseRawSchemaToConfig(raw);
            applyCandidate(
              parsedCfg,
              ts,
              typeof data?.ownerId === 'string' ? data.ownerId : undefined,
              hasExplicitTvThemeInRawSchema(raw) || hasExplicitTvThemeInRawSchema(data)
            );
          }
        } catch {
          // ignore malformed SSE frame
        }
      };

      es.addEventListener('heartbeat', (ev: MessageEvent) => {
        if (!active) return;
        sseConsecutiveErrors = 0;
        subscriptionHealthState.sseReadyState = es.readyState;
        subscriptionHealthState.lastSseEventAt = Date.now();
        subscriptionHealthState.lastHeartbeatAckAt = Date.now();
        try {
          if (ev.data) {
            const hb = JSON.parse(ev.data);
            const serverUpdatedAt = Number(hb?.updatedAt) || 0;
            if (serverUpdatedAt > lastUpdatedAt && activeTriggerPollHandler) {
              void activeTriggerPollHandler();
            }
          }
        } catch {
          // ignore heartbeat parse error
        }
      });

      es.onerror = () => {
        if (!active) return;
        sseConsecutiveErrors += 1;
        // Exponential backoff (15s -> 30s -> 60s -> 180s -> 300s cap) so unreachable/cookie-walled
        // HTTP SSE relays on Android TV APK NEVER trigger tight EventSource reconnect loops.
        const backoffMs = Math.min(300_000, 15_000 * Math.pow(2, Math.min(sseConsecutiveErrors - 1, 4)));
        nextSseRetryAt = Date.now() + backoffMs;
        if (sseConsecutiveErrors >= 2) {
          try {
            es.close();
          } catch {
            // ignore
          }
          if (eventSource === es) {
            eventSource = null;
          }
          subscriptionHealthState.sseReadyState = 2;
        } else {
          subscriptionHealthState.sseReadyState = es.readyState;
        }
      };
    } catch {
      subscriptionHealthState.sseReadyState = 2;
    }
  };

  connectSse(true);

  // 3. Resource-optimized /api/config poll fallback:
  // - When Firestore onSnapshot is live & healthy, poll HTTP relay gently every 60s (0s pressure on TV RAM/sockets).
  // - When SSE is OPEN (readyState === 1), poll gently every 14s as a lightweight safety check.
  // - When HTTP relay fails (e.g. cookie-walled preview proxy from native APK), apply exponential backoff up to 5 min.
  let isPolling = false;
  let lastPollAt = 0;
  const pollRemote = async (force: boolean = false) => {
    if (!active || isPolling) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (!isBrowserOnline()) return;
    const now = Date.now();
    const sseOpen = eventSource?.readyState === 1;
    const firestoreLive =
      subscriptionHealthState.snapshotConnected && subscriptionHealthState.lastSnapshotAt > 0;
    if (!force) {
      if (now < nextRelayPollAt) return;
      if (firestoreLive && now - lastPollAt < 60_000) return;
      if (sseOpen && now - lastPollAt < 14_000) return;
      if (isNativeApkRuntime && now - lastPollAt < 15_000) return;
    }
    lastPollAt = now;
    isPolling = true;
    try {
      const res = await fetchConfigFromServer(undefined, normId);
      if (!active) return;
      if (res) {
        relayPollFailures = 0;
        nextRelayPollAt = 0;
        applyCandidate(res.config, res.updatedAt, undefined, res.hasExplicitTvTheme !== false);
      } else {
        relayPollFailures += 1;
        const backoffMs = Math.min(300_000, 10_000 * Math.pow(2, Math.min(relayPollFailures - 1, 5)));
        nextRelayPollAt = Date.now() + backoffMs;
      }
    } catch {
      relayPollFailures += 1;
      const backoffMs = Math.min(300_000, 10_000 * Math.pow(2, Math.min(relayPollFailures - 1, 5)));
      nextRelayPollAt = Date.now() + backoffMs;
    } finally {
      isPolling = false;
    }
  };

  let lastPeriodicSnapshotReconnectAt = 0;
  activeReconnectSseHandler = () => {
    if (!active || !isBrowserOnline()) return;
    if (Date.now() < nextSseRetryAt) return;
    subscriptionHealthState.reconnectCount += 1;
    connectSse(false);
  };
  activeReconnectSnapshotHandler = () => {
    if (!active || !isBrowserOnline()) return;
    const now = Date.now();
    // CRITICAL: Never tear down a live, healthy Firestore onSnapshot WebChannel just because
    // the secondary HTTP SSE/heartbeat relay failed (e.g. cookie-walled preview proxy on Android TV APK).
    if (
      subscriptionHealthState.snapshotConnected &&
      subscriptionHealthState.lastSnapshotAt > 0
    ) {
      return;
    }
    if (
      (lastPeriodicSnapshotReconnectAt > 0 && now - lastPeriodicSnapshotReconnectAt < 60_000) ||
      now - lastSnapshotConnectAt < 45_000
    ) {
      return;
    }
    lastPeriodicSnapshotReconnectAt = now;
    lastSnapshotConnectAt = now;
    subscriptionHealthState.reconnectCount += 1;
    connectSnapshot();
  };
  activeTriggerPollHandler = () => pollRemote(true);

  const handleOfflinePause = () => {
    if (!active) return;
    if (eventSource) {
      try {
        eventSource.close();
      } catch {
        // ignore
      }
      eventSource = null;
    }
    subscriptionHealthState.sseReadyState = 2;
    subscriptionHealthState.snapshotConnected = false;
    void disableNetwork(db).catch(() => {});
  };

  const handleOnlineRecovery = () => {
    if (!active) return;
    sseConsecutiveErrors = 0;
    nextSseRetryAt = 0;
    relayPollFailures = 0;
    nextRelayPollAt = 0;
    subscriptionHealthState.consecutiveFailures = 0;
    subscriptionHealthState.lastHeartbeatSentAt = 0;
    void enableNetwork(db).catch(() => {});
    if (auth.currentUser) {
      void flushPendingOfflineConfigSync();
    }
    connectSse(true);
    lastSnapshotConnectAt = Date.now();
    connectSnapshot();
    void pollRemote(true);
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('offline', handleOfflinePause);
    window.addEventListener('online', handleOnlineRecovery);
  }
  if (!isBrowserOnline()) {
    handleOfflinePause();
  }

  void pollRemote(true);
  const intervalId = setInterval(() => {
    if (eventSource) {
      subscriptionHealthState.sseReadyState = eventSource.readyState;
    }
    void pollRemote(false);
  }, isNativeApkRuntime ? 10_000 : 2_000);

  return () => {
    active = false;
    clearInterval(intervalId);
    if (typeof window !== 'undefined') {
      window.removeEventListener('offline', handleOfflinePause);
      window.removeEventListener('online', handleOnlineRecovery);
    }
    if (activeReconnectSseHandler) activeReconnectSseHandler = null;
    if (activeReconnectSnapshotHandler) activeReconnectSnapshotHandler = null;
    if (activeTriggerPollHandler) activeTriggerPollHandler = null;
    if (unsubSnapshot) {
      try {
        unsubSnapshot();
      } catch {
        // ignore
      }
    }
    if (eventSource) {
      try {
        eventSource.close();
      } catch {
        // ignore
      }
    }
  };
}

// =============================================================================
// Firebase Cloud Messaging (FCM) Web / PWA Push Registration & Token Refresh
// Uses a dedicated secondary Firebase App ('masjid-mobile-fcm') strictly for
// Mobile Push Notifications (project: masjidtvclock) so Masjid TV & Firestore
// remain 100% untouched on the primary app (static-phosphene-3wpgt).
// Works with standard OS battery optimization — zero polling timers or wake locks.
// =============================================================================
export const MOBILE_FCM_APP_NAME = 'masjid-mobile-fcm';
export const MOBILE_FCM_FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAuhgu20hKmIadbQzDZgrRCO8aKDabDios',
  authDomain: 'masjidtvclock.firebaseapp.com',
  projectId: 'masjidtvclock',
  storageBucket: 'masjidtvclock.firebasestorage.app',
  messagingSenderId: '973723039688',
  appId: '1:973723039688:web:c6488de4ed7931ace172fd',
} as const;

function getMobileFcmApp(): FirebaseApp {
  return getApps().some((a) => a.name === MOBILE_FCM_APP_NAME)
    ? getApp(MOBILE_FCM_APP_NAME)
    : initializeApp(MOBILE_FCM_FIREBASE_CONFIG, MOBILE_FCM_APP_NAME);
}

const FCM_TOKEN_STORAGE_KEY = 'masjid-fcm-token-v2-masjidtvclock';
const FCM_SYNCED_AT_STORAGE_KEY = 'masjid-fcm-synced-at-v2-masjidtvclock';

export type WebFcmSyncStatus =
  | 'registered'
  | 'unconfigured_vapid'
  | 'permission_needed'
  | 'unsupported'
  | 'disabled'
  | 'error';

export interface WebFcmSyncResult {
  status: WebFcmSyncStatus;
  token?: string;
}

async function resolveWebPushVapidKey(): Promise<string> {
  // Fetch public VAPID key at runtime from /api/fcm/status so no ESM meta syntax
  // ever leaks into the classic <script defer> bundle used by Android WebView APKs.
  try {
    const res = await fetch('/api/fcm/status', { cache: 'no-store' });
    if (res.ok) {
      const data = await res.json();
      const runtimeKey = String(data?.publicVapidKey || '').trim();
      if (runtimeKey) return runtimeKey;
    }
  } catch {
    // ignore
  }
  return '';
}

export async function syncWebFcmRegistration(options: {
  alertsEnabled: boolean;
  brand?: string;
  forceRefresh?: boolean;
}): Promise<WebFcmSyncResult> {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') {
    return { status: 'unsupported' };
  }
  if (
    window.location.protocol !== 'https:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return { status: 'unsupported' };
  }
  if (!options.alertsEnabled) {
    await unregisterWebFcmToken();
    return { status: 'disabled' };
  }
  if (!('serviceWorker' in navigator) || !('Notification' in window)) {
    return { status: 'unsupported' };
  }
  if (Notification.permission !== 'granted') {
    return { status: 'permission_needed' };
  }
  const vapidKey = await resolveWebPushVapidKey();
  if (!vapidKey) {
    return { status: 'unconfigured_vapid' };
  }

  try {
    const supported = await isMessagingSupported();
    if (!supported) {
      return { status: 'unsupported' };
    }

    const swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
      scope: '/',
    });
    const messaging = getMessaging(getMobileFcmApp());
    const token = await getToken(messaging, {
      vapidKey,
      serviceWorkerRegistration: swReg,
    });

    if (!isValidFcmToken(token)) {
      return { status: 'error' };
    }

    const prevToken = window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
    const prevSyncedAt = Number(window.localStorage.getItem(FCM_SYNCED_AT_STORAGE_KEY) || '0');
    const needsSync =
      Boolean(options.forceRefresh) ||
      shouldRefreshFcmToken({
        currentToken: token,
        lastSyncedToken: prevToken,
        lastSyncedAtMs: prevSyncedAt,
      });

    if (needsSync) {
      const isStandalonePwa =
        window.matchMedia?.('(display-mode: standalone)')?.matches ||
        Boolean((navigator as any).standalone);
      const res = await fetch('/api/fcm/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          token,
          platform: isStandalonePwa ? 'pwa' : 'web',
          brand: sanitizeDeviceBrand(options.brand || navigator.userAgent),
          alertsEnabled: true,
        }),
      });
      if (res.ok) {
        window.localStorage.setItem(FCM_TOKEN_STORAGE_KEY, token);
        window.localStorage.setItem(FCM_SYNCED_AT_STORAGE_KEY, String(Date.now()));
      }
    }

    return { status: 'registered', token };
  } catch {
    return { status: 'error' };
  }
}

export async function unregisterWebFcmToken(): Promise<void> {
  if (typeof window === 'undefined') return;
  const cachedToken = window.localStorage.getItem(FCM_TOKEN_STORAGE_KEY);
  try {
    if (cachedToken && isValidFcmToken(cachedToken)) {
      await fetch('/api/fcm/unregister', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: cachedToken }),
      }).catch(() => {});
    }
  } finally {
    window.localStorage.removeItem(FCM_TOKEN_STORAGE_KEY);
    window.localStorage.removeItem(FCM_SYNCED_AT_STORAGE_KEY);
  }
  try {
    if (await isMessagingSupported()) {
      const messaging = getMessaging(getMobileFcmApp());
      await deleteToken(messaging).catch(() => {});
    }
  } catch {
    // ignore
  }
}

export function subscribeForegroundFcmMessages(
  onPayload: (payload: { title: string; body: string; tag: string; id: string }) => void
): () => void {
  if (typeof window === 'undefined' || !('Notification' in window)) return () => {};
  if (
    window.location.protocol !== 'https:' &&
    window.location.hostname !== 'localhost' &&
    window.location.hostname !== '127.0.0.1'
  ) {
    return () => {};
  }
  let cancelled = false;
  let unsubscribe: (() => void) | null = null;

  void (async () => {
    try {
      if (cancelled || !(await isMessagingSupported())) return;
      const messaging = getMessaging(getMobileFcmApp());
      if (cancelled) return;
      unsubscribe = onMessage(messaging, (payload) => {
        const title = String(
          payload?.notification?.title || payload?.data?.title || 'Jama Masjid Alerts'
        );
        const body = String(payload?.notification?.body || payload?.data?.body || '');
        const id = String(payload?.data?.id || payload?.data?.tag || `fcm-${Date.now()}`);
        const tag = String(payload?.data?.tag || id);
        if (body) {
          onPayload({ title, body, tag, id });
        }
      });
    } catch {
      // ignore unsupported browser
    }
  })();

  return () => {
    cancelled = true;
    if (unsubscribe) {
      try {
        unsubscribe();
      } catch {
        // ignore
      }
    }
  };
}

// =============================================================================
// Real-Time Presentation Mode Sync via Cloud Firestore
// Syncs auto-adjusted HD slide decks live across standalone Mobile APK & TV APK
// under /masjid_presentations/{masjidId} + /masjid_presentations/{masjidId}/slides/{slideId}
// =============================================================================
const RASTER_DATA_URL_PREFIX_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i;
const MAX_FIRESTORE_SLIDE_DATA_URL_CHARS = 315_000;

function isSyncableSlideDataUrl(url: string): boolean {
  const clean = String(url || '').trim();
  return (
    clean.length >= 24 &&
    clean.length <= MAX_FIRESTORE_SLIDE_DATA_URL_CHARS &&
    RASTER_DATA_URL_PREFIX_RE.test(clean)
  );
}

function buildSanitizedFirestoreSlidePayload(
  slide: PresentationSlide,
  masjidId: string,
  ownerId: string,
  index: number
) {
  const safeId = sanitizePresentationDocId(slide.id, `slide-${index + 1}`);
  const safeDeckId = sanitizePresentationDocId(slide.deckId, 'default-deck');
  return {
    id: safeId,
    masjidId,
    ownerId,
    deckId: safeDeckId,
    deckName: String(slide.deckName || 'Uploaded Presentation').trim().slice(0, 120) || 'Uploaded Presentation',
    title: String(slide.title || `Slide ${index + 1}`).trim().slice(0, 120) || `Slide ${index + 1}`,
    subtitle: String(slide.subtitle || '').trim().slice(0, 160),
    sourceType: slide.sourceType,
    slideIndex: Math.max(0, Math.min(200, Math.floor(Number(slide.slideIndex) || index))),
    imageDataUrl: slide.imageDataUrl.trim(),
    extractedText: String(slide.extractedText || '').trim().slice(0, 600),
    enabled: slide.enabled !== false,
  };
}

function buildSanitizedFirestoreDecksList(decks: PresentationDeckSummary[]) {
  return decks.slice(0, 20).map((d) => ({
    id: sanitizePresentationDocId(d.id, 'default-deck'),
    name: String(d.name || 'Uploaded Deck').trim().slice(0, 120) || 'Uploaded Deck',
    sourceType: d.sourceType,
    slideCount: Math.max(0, Math.min(200, Math.floor(Number(d.slideCount) || 0))),
    uploadedAt: Number.isFinite(d.uploadedAt) ? d.uploadedAt : Date.now(),
  }));
}

/**
 * Persists the Presentation Mode deck + individual slide documents to Cloud Firestore
 * so standalone Mobile APKs and TV APKs stay synchronized in real time across any network.
 */
export async function savePresentationToFirestore(
  cfg: PresentationConfig,
  masjidId: string = DEFAULT_MASJID_ID
): Promise<boolean> {
  const normId = normalizeMasjidId(masjidId);
  const user = auth.currentUser;
  if (!user && normId !== DEFAULT_MASJID_ID) return false;
  // On the default PIN-admin workspace, always stamp 'masjid_pin_admin' so both PIN-only
  // and signed-in Google users satisfy firestore.rules isDefaultPinAdminConfig(configId) checks.
  const ownerId =
    normId === DEFAULT_MASJID_ID ? 'masjid_pin_admin' : (user?.uid || 'masjid_pin_admin');

  const normalized = normalizePresentationConfig(cfg);
  const syncableSlides = normalized.slides
    .filter((s) => isSyncableSlideDataUrl(s.imageDataUrl))
    .slice(0, MAX_PRESENTATION_SYNC_SLIDES);

  const presDocRef = doc(db, 'masjid_presentations', normId);
  const presPath = `masjid_presentations/${normId}`;

  try {
    let prevSlideIds: string[] = [];
    let parentExists = false;
    try {
      const existingSnap = await getDoc(presDocRef);
      if (existingSnap.exists()) {
        parentExists = true;
        const data = existingSnap.data();
        if (Array.isArray(data?.slideIds)) {
          prevSlideIds = data.slideIds.filter((x: unknown): x is string => typeof x === 'string');
        }
      }
    } catch (err) {
      if (isTransientOfflineError(err)) return false;
    }

    const writeSlideTasks = syncableSlides.map(async (slide, idx) => {
      const payload = buildSanitizedFirestoreSlidePayload(slide, normId, ownerId, idx);
      const slideRef = doc(db, 'masjid_presentations', normId, 'slides', payload.id);
      const existingSlide = await getDoc(slideRef).catch(() => null);
      if (existingSlide && existingSlide.exists()) {
        await updateDoc(slideRef, {
          deckId: payload.deckId,
          deckName: payload.deckName,
          title: payload.title,
          subtitle: payload.subtitle,
          sourceType: payload.sourceType,
          slideIndex: payload.slideIndex,
          imageDataUrl: payload.imageDataUrl,
          extractedText: payload.extractedText,
          enabled: payload.enabled,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(slideRef, {
          ...payload,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
    });

    await Promise.all(writeSlideTasks);

    // Keep slideIds strictly ordered as in syncableSlides
    const orderedSlideIds = syncableSlides.map((slide, idx) =>
      sanitizePresentationDocId(slide.id, `slide-${idx + 1}`)
    );

    const activeDeckIdStr =
      normalized.activeDeckId
        ? sanitizePresentationDocId(normalized.activeDeckId, '')
        : '';

    const deckManifestFields = stripUndefinedDeep({
      intervalSeconds: Math.max(4, Math.min(180, Math.round(normalized.intervalSeconds || 12))),
      transition: normalized.transition,
      fitMode: normalized.fitMode,
      paused: Boolean(normalized.paused),
      loop: normalized.loop !== false,
      activeDeckId: activeDeckIdStr,
      decks: buildSanitizedFirestoreDecksList(normalized.decks),
      slideIds: orderedSlideIds,
      revision: Math.max(Date.now(), Number(normalized.updatedAt) || 0),
    });

    if (parentExists) {
      await updateDoc(presDocRef, {
        ...deckManifestFields,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(presDocRef, {
        masjidId: normId,
        ownerId,
        ...deckManifestFields,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    // Best-effort cleanup of removed slide docs
    const keepSet = new Set(orderedSlideIds);
    const removedIds = prevSlideIds.filter((id) => id && !keepSet.has(id));
    if (removedIds.length > 0) {
      await Promise.all(
        removedIds.map((id) =>
          deleteDoc(doc(db, 'masjid_presentations', normId, 'slides', id)).catch(() => undefined)
        )
      );
    }

    return true;
  } catch (error) {
    if (isTransientOfflineError(error)) {
      return false;
    }
    try {
      handleFirestoreError(error, OperationType.WRITE, presPath);
    } catch {
      return false;
    }
  }
}

async function assemblePresentationFromManifest(
  normId: string,
  data: Record<string, any>,
  slideCache?: Map<string, PresentationSlide>
): Promise<PresentationConfig> {
  const slideIds: string[] = Array.isArray(data?.slideIds)
    ? data.slideIds.filter((x: unknown): x is string => typeof x === 'string' && x.length > 0).slice(0, MAX_PRESENTATION_SYNC_SLIDES)
    : [];

  const fetchedSlides = await Promise.all(
    slideIds.map(async (slideId, idx) => {
      const cached = slideCache?.get(slideId);
      if (cached) return cached;
      try {
        const snap = await getDoc(doc(db, 'masjid_presentations', normId, 'slides', slideId));
        if (!snap.exists()) return null;
        const s = snap.data();
        if (!s || typeof s.imageDataUrl !== 'string' || !s.imageDataUrl) return null;
        const slide: PresentationSlide = {
          id: String(s.id || slideId),
          deckId: String(s.deckId || 'default-deck'),
          deckName: String(s.deckName || 'Uploaded Presentation'),
          title: String(s.title || `Slide ${idx + 1}`),
          subtitle: typeof s.subtitle === 'string' && s.subtitle ? s.subtitle : undefined,
          sourceType: s.sourceType || 'image',
          slideIndex: typeof s.slideIndex === 'number' ? s.slideIndex : idx,
          imageDataUrl: s.imageDataUrl,
          extractedText: typeof s.extractedText === 'string' && s.extractedText ? s.extractedText : undefined,
          enabled: s.enabled !== false,
          createdAt:
            typeof s.createdAt?.toMillis === 'function' ? s.createdAt.toMillis() : Date.now(),
        };
        slideCache?.set(slideId, slide);
        return slide;
      } catch {
        return null;
      }
    })
  );

  const slides = fetchedSlides.filter((s): s is PresentationSlide => s !== null);
  const snapUpdatedAt =
    typeof data?.updatedAt?.toMillis === 'function'
      ? data.updatedAt.toMillis()
      : Number(data?.revision || 0);
  const revision = Math.max(snapUpdatedAt, Number(data?.revision || 0)) || Date.now();

  return normalizePresentationConfig({
    intervalSeconds: data?.intervalSeconds,
    transition: data?.transition,
    fitMode: data?.fitMode,
    paused: data?.paused,
    loop: data?.loop,
    activeDeckId: typeof data?.activeDeckId === 'string' && data.activeDeckId ? data.activeDeckId : null,
    decks: Array.isArray(data?.decks) ? data.decks : [],
    slides,
    updatedAt: revision,
  });
}

/** Loads the latest Presentation Mode deck & slides for a Masjid directly from Cloud Firestore. */
export async function loadPresentationFromFirestore(
  masjidId: string = DEFAULT_MASJID_ID
): Promise<PresentationConfig | null> {
  const normId = normalizeMasjidId(masjidId);
  try {
    const snap = await getDoc(doc(db, 'masjid_presentations', normId));
    if (!snap.exists()) return null;
    return await assemblePresentationFromManifest(normId, snap.data());
  } catch (error) {
    if (isTransientOfflineError(error)) return null;
    return null;
  }
}

/**
 * Subscribes to live Cloud Firestore updates for a Masjid's Presentation Mode deck.
 * Zero reads while idle; instant push when Mobile Admin uploads or edits slides.
 */
export function subscribePresentationFromFirestore(
  masjidId: string = DEFAULT_MASJID_ID,
  onUpdate: (cfg: PresentationConfig) => void
): () => void {
  const normId = normalizeMasjidId(masjidId);
  let active = true;
  let lastRevision = 0;
  const slideCache = new Map<string, PresentationSlide>();

  let unsub: (() => void) | null = null;
  try {
    unsub = onSnapshot(
      doc(db, 'masjid_presentations', normId),
      (snapshot) => {
        if (!active || !snapshot.exists()) return;
        const data = snapshot.data();
        const rev = Math.max(
          typeof data?.updatedAt?.toMillis === 'function' ? data.updatedAt.toMillis() : 0,
          Number(data?.revision || 0)
        );
        if (rev > 0 && rev === lastRevision) return;
        lastRevision = rev;
        // Clear cached slides on revision bump so replaced/edited slide content always refreshes
        slideCache.clear();
        void assemblePresentationFromManifest(normId, data, slideCache).then((assembled) => {
          if (!active) return;
          onUpdate(assembled);
        });
      },
      () => {
        // Silently ignore transient offline listener errors; local IndexedDB cache keeps TV displaying slides
      }
    );
  } catch {
    // ignore
  }

  return () => {
    active = false;
    if (unsub) {
      try {
        unsub();
      } catch {
        // ignore
      }
    }
  };
}





