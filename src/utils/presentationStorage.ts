import type { PresentationConfig } from '../types/presentation';
import {
  DEFAULT_PRESENTATION_CONFIG,
  normalizePresentationConfig,
} from './presentation';
import {
  DEFAULT_CLOUD_SYNC_URL,
  loadConfigFromStorage,
  SYNC_URL_STORAGE_KEY,
} from './prayerLogic';
import { DEFAULT_MASJID_ID, normalizeMasjidId } from './multiUserLogic';
import { getActiveDelegatedAccessSession } from './delegatedAccessLogic';
import {
  getCurrentFirebaseIdToken,
  loadPresentationFromFirestore,
  savePresentationToFirestore,
  subscribePresentationFromFirestore,
} from '../firebase';

const IDB_NAME = 'masjid-tv-presentation-db';
const IDB_STORE = 'configs';
const SYNC_CHANNEL_NAME = 'masjid-tv-sync';
const FALLBACK_LS_PREFIX = 'masjid-presentation-config-fallback-v1';
const RASTER_DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,/i;

const memoryCacheByMasjid = new Map<string, PresentationConfig>();
const inFlightSavesByMasjid = new Map<string, number>();
const lastLocalSaveAtByMasjid = new Map<string, number>();

async function blobToDataUrl(blob: Blob): Promise<string | null> {
  if (typeof FileReader === 'undefined') return null;
  return new Promise((resolve) => {
    try {
      const reader = new FileReader();
      reader.onload = () => {
        resolve(typeof reader.result === 'string' ? reader.result : null);
      };
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    } catch {
      resolve(null);
    }
  });
}

/**
 * Ensures any slide whose imageDataUrl is a relative `/api/presentations/assets/...` path
 * is re-inlined as a self-contained `data:image/...` URL before syncing to Cloud Firestore,
 * preventing Firestore's inline-data-URL filter from silently dropping previously uploaded slides.
 */
export async function hydratePresentationSlidesForSync(
  cfg: PresentationConfig,
  customSyncUrl?: string
): Promise<PresentationConfig> {
  if (typeof fetch !== 'function' || cfg.slides.length === 0) return cfg;
  let changed = false;
  const hydratedSlides = await Promise.all(
    cfg.slides.map(async (slide) => {
      const rawUrl = String(slide.imageDataUrl || '').trim();
      if (!rawUrl || RASTER_DATA_URL_RE.test(rawUrl)) return slide;
      if (!rawUrl.startsWith('/api/presentations/assets/') && !/^https?:\/\//i.test(rawUrl)) {
        return slide;
      }
      try {
        const resolved = resolvePresentationAssetUrl(rawUrl, customSyncUrl);
        const resp = await fetch(resolved, { cache: 'force-cache' });
        if (!resp.ok) return slide;
        const blob = await resp.blob();
        const dataUrl = await blobToDataUrl(blob);
        if (dataUrl && RASTER_DATA_URL_RE.test(dataUrl)) {
          changed = true;
          return { ...slide, imageDataUrl: dataUrl };
        }
      } catch {
        // Keep original URL if offline/unreachable
      }
      return slide;
    })
  );
  return changed ? { ...cfg, slides: hydratedSlides } : cfg;
}

/** Pure helper deciding whether a remote server snapshot should supersede the current best presentation config. */
export function shouldAdoptRemoteServerPresentation(
  current: PresentationConfig,
  remote: PresentationConfig,
  hasFirestoreInlineSlides: boolean
): boolean {
  if (current.slides.length === 0 && remote.slides.length > 0) return true;
  if (hasFirestoreInlineSlides) {
    // Firestore holds self-contained data:image/* slides that work across Web, Mobile APK, and TV APK.
    // Never downgrade them to ephemeral /api/presentations/assets/* paths unless the server has a
    // clearly newer edit (> 5s ahead) or more slides.
    const remoteHasOnlyAssetPaths =
      remote.slides.length > 0 &&
      remote.slides.every((s) => !RASTER_DATA_URL_RE.test(String(s.imageDataUrl || '').trim()));
    if (remoteHasOnlyAssetPaths) {
      return remote.updatedAt > current.updatedAt + 5000 && remote.slides.length >= current.slides.length;
    }
  }
  return remote.updatedAt > current.updatedAt;
}

function idbKeyForMasjid(masjidId?: string): string {
  const normId = normalizeMasjidId(masjidId);
  return normId === DEFAULT_MASJID_ID ? 'default' : `masjid:${normId}`;
}

function fallbackLsKeyForMasjid(masjidId?: string): string {
  const normId = normalizeMasjidId(masjidId);
  return normId === DEFAULT_MASJID_ID ? FALLBACK_LS_PREFIX : `${FALLBACK_LS_PREFIX}:${normId}`;
}

function stripApiSuffix(rawUrl: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    return parsed.origin;
  } catch {
    return trimmed
      .replace(/\/api\/(config|presentations).*$/i, '')
      .replace(/\/+$/, '');
  }
}

/**
 * Resolves the API origin for `/api/presentations` requests.
 * - Normal web same-origin (`http://` / `https://`) without a custom sync override returns `''` (relative path).
 * - Standalone Android APKs (`file://` or `android_asset`) or explicit custom sync URLs resolve to the Cloud Sync origin.
 */
export function resolvePresentationApiBase(
  customSyncUrl?: string,
  runtimeOrigin?: { protocol?: string; origin?: string }
): string {
  const explicit = stripApiSuffix(customSyncUrl || '');
  if (explicit) return explicit;

  const stored =
    typeof window !== 'undefined'
      ? stripApiSuffix(localStorage.getItem(SYNC_URL_STORAGE_KEY) || '')
      : '';
  if (stored) return stored;

  const protocol =
    runtimeOrigin?.protocol ??
    (typeof window !== 'undefined' ? window.location.protocol : 'https:');
  if (protocol === 'file:' || protocol === 'capacitor:' || protocol === 'ionic:') {
    return stripApiSuffix(DEFAULT_CLOUD_SYNC_URL);
  }

  return '';
}

/**
 * Resolves a stored canonical slide `imageDataUrl` for rendering in `<img src>`.
 * Keeps `data:` and `http(s):` URLs untouched; prefixes relative `/api/presentations/assets/...`
 * only when running on `file://` (APK) or against a custom sync server origin.
 */
export function resolvePresentationAssetUrl(
  url: string,
  customSyncUrl?: string,
  runtimeOrigin?: { protocol?: string; origin?: string }
): string {
  const clean = String(url || '').trim();
  if (!clean) return '';
  if (/^(data:|blob:|https?:\/\/)/i.test(clean)) return clean;
  if (clean.startsWith('/api/presentations/assets/')) {
    const base = resolvePresentationApiBase(customSyncUrl, runtimeOrigin);
    return base ? `${base}${clean}` : clean;
  }
  return clean;
}

function getPresentationEndpoints(customSyncUrl?: string): string[] {
  const primaryBase = resolvePresentationApiBase(customSyncUrl);
  const endpoints: string[] = [];

  // Only hit same-origin /api/presentations or an explicit custom sync server;
  // in standalone APKs (`file://`) Firebase Firestore handles cross-device sync directly.
  const isNativeApk =
    typeof window !== 'undefined' &&
    (window.location.protocol === 'file:' ||
      window.location.protocol === 'capacitor:' ||
      window.location.protocol === 'ionic:');

  if (!isNativeApk || Boolean(stripApiSuffix(customSyncUrl || ''))) {
    endpoints.push(primaryBase ? `${primaryBase}/api/presentations` : '/api/presentations');
  }

  return endpoints;
}

function openDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readFromIdb(masjidId?: string): Promise<PresentationConfig | null> {
  const key = idbKeyForMasjid(masjidId);
  const db = await openDb();
  if (!db) {
    if (typeof window !== 'undefined') {
      try {
        const raw = localStorage.getItem(fallbackLsKeyForMasjid(masjidId));
        if (raw) return normalizePresentationConfig(JSON.parse(raw));
      } catch {
        // ignore
      }
    }
    return null;
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(key);
      req.onsuccess = () => {
        resolve(req.result ? normalizePresentationConfig(req.result) : null);
      };
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function writeToIdb(cfg: PresentationConfig, masjidId?: string): Promise<void> {
  const normId = normalizeMasjidId(masjidId);
  memoryCacheByMasjid.set(normId, cfg);
  const key = idbKeyForMasjid(normId);
  const db = await openDb();
  if (!db) {
    if (typeof window !== 'undefined') {
      try {
        localStorage.setItem(fallbackLsKeyForMasjid(normId), JSON.stringify(cfg));
      } catch {
        // ignore quota errors
      }
    }
    return;
  }

  await new Promise<void>((resolve) => {
    try {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      store.put(cfg, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

function broadcastPresentationUpdate(cfg: PresentationConfig, masjidId?: string) {
  if (typeof window === 'undefined') return;
  const normId = normalizeMasjidId(masjidId);
  try {
    if ('BroadcastChannel' in window) {
      const ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.postMessage({
        type: 'presentation-updated',
        masjidId: normId,
        updatedAt: cfg.updatedAt,
        config: cfg,
      });
      ch.close();
    }
  } catch {
    // ignore
  }
  try {
    window.dispatchEvent(
      new CustomEvent('masjid-presentation-updated', { detail: { masjidId: normId, config: cfg } })
    );
  } catch {
    // ignore
  }
}

export async function loadPresentationConfig(
  customSyncUrl?: string,
  masjidId: string = DEFAULT_MASJID_ID
): Promise<PresentationConfig> {
  const normId = normalizeMasjidId(masjidId);
  const local = await readFromIdb(normId);
  let best =
    local ||
    memoryCacheByMasjid.get(normId) || {
      ...DEFAULT_PRESENTATION_CONFIG,
      slides: [],
      decks: [],
    };

  // 1. Primary cross-device source: Cloud Firestore (works identically on Web, Mobile APK, and TV APK)
  let hasFirestoreInlineSlides = false;
  try {
    const remoteFs = await loadPresentationFromFirestore(normId);
    if (
      remoteFs &&
      (remoteFs.updatedAt > best.updatedAt ||
        (best.slides.length === 0 && remoteFs.slides.length > 0))
    ) {
      best = remoteFs;
      hasFirestoreInlineSlides = remoteFs.slides.some((s) =>
        RASTER_DATA_URL_RE.test(String(s.imageDataUrl || '').trim())
      );
      await writeToIdb(best, normId);
    } else if (remoteFs && remoteFs.slides.length > 0) {
      hasFirestoreInlineSlides = best.slides.some((s) =>
        RASTER_DATA_URL_RE.test(String(s.imageDataUrl || '').trim())
      );
    }
  } catch {
    // Offline or Firestore unavailable; fall back to local cache / HTTP endpoint
  }

  // 2. Secondary same-origin / custom server endpoint fallback (for default workspace on local dev server)
  if (normId === DEFAULT_MASJID_ID) {
    const endpoints = getPresentationEndpoints(customSyncUrl);
    for (const endpoint of endpoints) {
      try {
        const res = await fetch(endpoint, { cache: 'no-store' });
        if (res.ok) {
          const json = (await res.json()) as { config?: unknown };
          if (json && json.config) {
            const remote = normalizePresentationConfig(json.config);
            if (shouldAdoptRemoteServerPresentation(best, remote, hasFirestoreInlineSlides)) {
              best = remote;
              await writeToIdb(best, normId);
            }
          }
          break;
        }
      } catch {
        // Keep Firestore / IndexedDB cache
      }
    }
  }

  memoryCacheByMasjid.set(normId, best);
  return best;
}

export async function savePresentationConfig(
  cfg: PresentationConfig,
  customSyncUrl?: string,
  masjidId: string = DEFAULT_MASJID_ID
): Promise<PresentationConfig> {
  const normId = normalizeMasjidId(masjidId);
  const saveStart = Date.now();
  const prevBest = memoryCacheByMasjid.get(normId);
  const nextUpdatedAt = Math.max(saveStart, (prevBest?.updatedAt || 0) + 1);

  const normalizedDraft = normalizePresentationConfig({
    ...cfg,
    updatedAt: nextUpdatedAt,
  });

  inFlightSavesByMasjid.set(normId, (inFlightSavesByMasjid.get(normId) || 0) + 1);
  lastLocalSaveAtByMasjid.set(normId, saveStart);

  try {
    // Re-inline any slides previously loaded as /api/presentations/assets/... so Firestore never drops them
    const hydrated = await hydratePresentationSlidesForSync(normalizedDraft, customSyncUrl);
    const normalized = normalizePresentationConfig({
      ...hydrated,
      updatedAt: nextUpdatedAt,
    });

    await writeToIdb(normalized, normId);
    broadcastPresentationUpdate(normalized, normId);

    // 1. Primary cross-device cloud persistence via Firebase Firestore (keeps self-contained HD data URLs
    //    so standalone Android Mobile APK <-> Android TV APK sync works without any external file server!)
    await Promise.race([
      savePresentationToFirestore(normalized, normId).catch(() => false),
      new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 12000)),
    ]);

    // 2. Best-effort mirror to same-origin /api/presentations for local web server persistence
    if (normId === DEFAULT_MASJID_ID) {
      const idToken = await getCurrentFirebaseIdToken();
      const delegatedKey = getActiveDelegatedAccessSession(normId)?.rawKey || '';
      const activePin =
        (typeof window !== 'undefined' ? loadConfigFromStorage(normId).mobilePin : '') || '1995';
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'X-Masjid-Pin': activePin,
      };
      if (idToken) headers['Authorization'] = `Bearer ${idToken}`;
      if (delegatedKey) headers['X-Masjid-Access-Key'] = delegatedKey;

      const endpoints = getPresentationEndpoints(customSyncUrl);
      for (const endpoint of endpoints) {
        try {
          const res = await fetch(endpoint, {
            method: 'PUT',
            headers,
            body: JSON.stringify({ config: normalized }),
          });
          if (res.ok) break;
        } catch {
          // Ignore offline/APK HTTP mirror failures; Firestore + IndexedDB already persisted
        }
      }
    }

    lastLocalSaveAtByMasjid.set(normId, Date.now());
    return normalized;
  } finally {
    const remaining = Math.max(0, (inFlightSavesByMasjid.get(normId) || 1) - 1);
    if (remaining === 0) inFlightSavesByMasjid.delete(normId);
    else inFlightSavesByMasjid.set(normId, remaining);
  }
}

export function subscribePresentationConfig(
  onUpdate: (cfg: PresentationConfig) => void,
  masjidId: string = DEFAULT_MASJID_ID
): () => void {
  if (typeof window === 'undefined') return () => undefined;
  const normId = normalizeMasjidId(masjidId);

  const emitIfMatching = (incomingCfg: PresentationConfig, incomingMasjidId?: string) => {
    if (incomingMasjidId && normalizeMasjidId(incomingMasjidId) !== normId) return;
    const next = normalizePresentationConfig(incomingCfg);
    memoryCacheByMasjid.set(normId, next);
    void writeToIdb(next, normId);
    onUpdate(next);
  };

  let ch: BroadcastChannel | null = null;
  try {
    if ('BroadcastChannel' in window) {
      ch = new BroadcastChannel(SYNC_CHANNEL_NAME);
      ch.onmessage = (ev) => {
        if (ev.data?.type === 'presentation-updated' && ev.data?.config) {
          emitIfMatching(ev.data.config, ev.data.masjidId);
        }
      };
    }
  } catch {
    // ignore
  }

  const onCustom = (ev: Event) => {
    const detail = (ev as CustomEvent<{ masjidId?: string; config?: PresentationConfig } | PresentationConfig>).detail;
    if (!detail) return;
    if ('config' in detail && detail.config) {
      emitIfMatching(detail.config, detail.masjidId);
    } else if ('slides' in detail) {
      emitIfMatching(detail as PresentationConfig);
    }
  };
  window.addEventListener('masjid-presentation-updated', onCustom);

  // Real-time Firebase Firestore listener (enables instant Mobile APK -> TV APK live slide updates!)
  const unsubFirestore = subscribePresentationFromFirestore(normId, (remoteCfg) => {
    // Never let an echo/stale snapshot overwrite slides while a local upload/save is in flight
    if ((inFlightSavesByMasjid.get(normId) || 0) > 0) return;
    const lastLocalSave = lastLocalSaveAtByMasjid.get(normId) || 0;
    if (lastLocalSave > 0 && Date.now() - lastLocalSave < 4000) return;

    const cur = memoryCacheByMasjid.get(normId);
    if (
      !cur ||
      remoteCfg.updatedAt > cur.updatedAt ||
      (cur.slides.length === 0 && remoteCfg.slides.length > 0)
    ) {
      emitIfMatching(remoteCfg, normId);
    }
  });

  return () => {
    window.removeEventListener('masjid-presentation-updated', onCustom);
    unsubFirestore();
    if (ch) ch.close();
  };
}
