import { defaultConfig, clone, type MasjidConfig, type AppLanguage } from './prayerLogic';

export const DEFAULT_MASJID_ID = 'default';
export const ACTIVE_MASJID_STORAGE_KEY = 'masjid_active_id_v1';
export const SAVED_MASJIDS_STORAGE_KEY = 'masjid_saved_list_v1';
export const MAX_SAVED_MASJIDS = 20;
export const SUPER_ADMIN_EMAIL = 'egsk2026@gmail.com';

export interface CityPreset {
  id: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  timezone: string;
  prayers: {
    fajr: [string, string];
    dhuhr: [string, string];
    asr: [string, string];
    maghrib: [string, string];
    isha: [string, string];
    jumah: [string, string];
  };
}

export const CITY_PRESETS: readonly CityPreset[] = [
  {
    id: 'lalpania-jh',
    city: 'Lalpania',
    state: 'Jharkhand',
    country: 'India',
    lat: 23.7294,
    lng: 85.8165,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:45', '05:15'],
      dhuhr: ['13:00', '13:15'],
      asr: ['15:45', '16:00'],
      maghrib: ['18:09', '18:11'],
      isha: ['19:15', '19:30'],
      jumah: ['12:15', '13:00'],
    },
  },
  {
    id: 'ranchi-jh',
    city: 'Ranchi',
    state: 'Jharkhand',
    country: 'India',
    lat: 23.3441,
    lng: 85.3096,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:48', '05:15'],
      dhuhr: ['13:00', '13:15'],
      asr: ['16:15', '16:30'],
      maghrib: ['18:12', '18:15'],
      isha: ['19:30', '19:45'],
      jumah: ['12:30', '13:15'],
    },
  },
  {
    id: 'patna-br',
    city: 'Patna',
    state: 'Bihar',
    country: 'India',
    lat: 25.5941,
    lng: 85.1376,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:45', '05:15'],
      dhuhr: ['13:00', '13:15'],
      asr: ['16:15', '16:30'],
      maghrib: ['18:14', '18:17'],
      isha: ['19:30', '19:45'],
      jumah: ['12:30', '13:15'],
    },
  },
  {
    id: 'kolkata-wb',
    city: 'Kolkata',
    state: 'West Bengal',
    country: 'India',
    lat: 22.5726,
    lng: 88.3639,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:35', '05:00'],
      dhuhr: ['12:45', '13:00'],
      asr: ['16:00', '16:15'],
      maghrib: ['17:58', '18:01'],
      isha: ['19:15', '19:30'],
      jumah: ['12:30', '13:15'],
    },
  },
  {
    id: 'delhi-dl',
    city: 'New Delhi',
    state: 'Delhi',
    country: 'India',
    lat: 28.6139,
    lng: 77.209,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:10', '05:35'],
      dhuhr: ['13:15', '13:30'],
      asr: ['16:45', '17:00'],
      maghrib: ['18:45', '18:48'],
      isha: ['20:00', '20:15'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'mumbai-mh',
    city: 'Mumbai',
    state: 'Maharashtra',
    country: 'India',
    lat: 19.076,
    lng: 72.8777,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:25', '05:50'],
      dhuhr: ['13:15', '13:30'],
      asr: ['16:45', '17:00'],
      maghrib: ['18:55', '18:58'],
      isha: ['20:15', '20:30'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'hyderabad-ts',
    city: 'Hyderabad',
    state: 'Telangana',
    country: 'India',
    lat: 17.385,
    lng: 78.4867,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:05', '05:30'],
      dhuhr: ['13:00', '13:15'],
      asr: ['16:30', '16:45'],
      maghrib: ['18:35', '18:38'],
      isha: ['19:45', '20:00'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'bengaluru-ka',
    city: 'Bengaluru',
    state: 'Karnataka',
    country: 'India',
    lat: 12.9716,
    lng: 77.5946,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:10', '05:30'],
      dhuhr: ['13:00', '13:15'],
      asr: ['16:30', '16:45'],
      maghrib: ['18:32', '18:35'],
      isha: ['19:45', '20:00'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'lucknow-up',
    city: 'Lucknow',
    state: 'Uttar Pradesh',
    country: 'India',
    lat: 26.8467,
    lng: 80.9462,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:55', '05:25'],
      dhuhr: ['13:00', '13:15'],
      asr: ['16:30', '16:45'],
      maghrib: ['18:30', '18:33'],
      isha: ['19:45', '20:00'],
      jumah: ['12:30', '13:15'],
    },
  },
  {
    id: 'bhopal-mp',
    city: 'Bhopal',
    state: 'Madhya Pradesh',
    country: 'India',
    lat: 23.2599,
    lng: 77.4126,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:10', '05:35'],
      dhuhr: ['13:15', '13:30'],
      asr: ['16:45', '17:00'],
      maghrib: ['18:40', '18:43'],
      isha: ['20:00', '20:15'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'jaipur-rj',
    city: 'Jaipur',
    state: 'Rajasthan',
    country: 'India',
    lat: 26.9124,
    lng: 75.7873,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:15', '05:40'],
      dhuhr: ['13:15', '13:30'],
      asr: ['16:45', '17:00'],
      maghrib: ['18:48', '18:51'],
      isha: ['20:00', '20:15'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'ahmedabad-gj',
    city: 'Ahmedabad',
    state: 'Gujarat',
    country: 'India',
    lat: 23.0225,
    lng: 72.5714,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:25', '05:50'],
      dhuhr: ['13:15', '13:30'],
      asr: ['16:45', '17:00'],
      maghrib: ['18:58', '19:01'],
      isha: ['20:15', '20:30'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'chennai-tn',
    city: 'Chennai',
    state: 'Tamil Nadu',
    country: 'India',
    lat: 13.0827,
    lng: 80.2707,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:55', '05:20'],
      dhuhr: ['12:45', '13:00'],
      asr: ['16:15', '16:30'],
      maghrib: ['18:22', '18:25'],
      isha: ['19:30', '19:45'],
      jumah: ['12:30', '13:15'],
    },
  },
  {
    id: 'srinagar-jk',
    city: 'Srinagar',
    state: 'Jammu & Kashmir',
    country: 'India',
    lat: 34.0837,
    lng: 74.7973,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['05:15', '05:40'],
      dhuhr: ['13:15', '13:30'],
      asr: ['16:45', '17:00'],
      maghrib: ['18:55', '18:58'],
      isha: ['20:15', '20:30'],
      jumah: ['12:45', '13:30'],
    },
  },
  {
    id: 'guwahati-as',
    city: 'Guwahati',
    state: 'Assam',
    country: 'India',
    lat: 26.1445,
    lng: 91.7362,
    timezone: 'Asia/Kolkata',
    prayers: {
      fajr: ['04:20', '04:45'],
      dhuhr: ['12:30', '12:45'],
      asr: ['15:45', '16:00'],
      maghrib: ['17:45', '17:48'],
      isha: ['19:00', '19:15'],
      jumah: ['12:15', '13:00'],
    },
  },
  {
    id: 'dubai-ae',
    city: 'Dubai',
    state: 'Dubai',
    country: 'UAE',
    lat: 25.2048,
    lng: 55.2708,
    timezone: 'Asia/Dubai',
    prayers: {
      fajr: ['04:55', '05:15'],
      dhuhr: ['12:30', '12:45'],
      asr: ['15:50', '16:10'],
      maghrib: ['18:35', '18:40'],
      isha: ['19:50', '20:10'],
      jumah: ['12:30', '13:00'],
    },
  },
  {
    id: 'makkah-sa',
    city: 'Makkah',
    state: 'Makkah Province',
    country: 'Saudi Arabia',
    lat: 21.4225,
    lng: 39.8262,
    timezone: 'Asia/Riyadh',
    prayers: {
      fajr: ['04:50', '05:15'],
      dhuhr: ['12:25', '12:45'],
      asr: ['15:45', '16:05'],
      maghrib: ['18:40', '18:45'],
      isha: ['20:10', '20:30'],
      jumah: ['12:15', '12:45'],
    },
  },
  {
    id: 'london-uk',
    city: 'London',
    state: 'England',
    country: 'United Kingdom',
    lat: 51.5072,
    lng: -0.1276,
    timezone: 'Europe/London',
    prayers: {
      fajr: ['05:00', '05:30'],
      dhuhr: ['13:00', '13:15'],
      asr: ['16:30', '16:45'],
      maghrib: ['19:30', '19:35'],
      isha: ['21:00', '21:15'],
      jumah: ['13:00', '13:30'],
    },
  },
];

export interface SavedMasjidEntry {
  id: string;
  name: string;
  city: string;
  role: 'default' | 'owner' | 'follower';
  ownerId?: string;
  addedAt: number;
}

export const DEFAULT_SAVED_MASJID_ENTRY: SavedMasjidEntry = {
  id: DEFAULT_MASJID_ID,
  name: defaultConfig.masjid,
  city: defaultConfig.loc.city,
  role: 'default',
  ownerId: 'masjid_pin_admin',
  addedAt: 0,
};

/** Strictly validates a Masjid workspace ID (URL-safe & Firestore document ID safe, 1..64 chars). */
export function isValidMasjidId(id: unknown): id is string {
  if (typeof id !== 'string') return false;
  const trimmed = id.trim();
  return trimmed.length >= 1 && trimmed.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(trimmed);
}

/** Normalizes any input into a safe Masjid ID, falling back to 'default'. */
export function normalizeMasjidId(id?: string | null): string {
  if (typeof id !== 'string') return DEFAULT_MASJID_ID;
  const trimmed = id.trim();
  return isValidMasjidId(trimmed) ? trimmed : DEFAULT_MASJID_ID;
}

/** Generates a clean, readable, unique Masjid Code slug (e.g. "masjid-e-noor-delhi-4821"). */
export function generateMasjidCode(
  masjidName: string,
  city?: string,
  randomSuffix?: string
): string {
  const slugify = (text: string, maxLen: number) =>
    text
      .toLowerCase()
      .normalize('NFKD')
      .replace(/[^\x00-\x7F]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, maxLen);

  const namePart = slugify(masjidName || '', 24) || 'masjid';
  const cityPart = slugify(city || '', 14);
  const suffix =
    randomSuffix && /^[a-zA-Z0-9]{2,8}$/.test(randomSuffix)
      ? randomSuffix.toLowerCase()
      : String(1000 + Math.floor(Math.random() * 9000));

  const combined = [namePart, cityPart, suffix].filter(Boolean).join('-').slice(0, 48);
  const cleaned = combined.replace(/-+$/g, '');
  return isValidMasjidId(cleaned) && cleaned !== DEFAULT_MASJID_ID ? cleaned : `masjid-${suffix}`;
}

/** Returns backward-compatible storage key for 'default' and isolated key for custom masjids. */
export function getScopedStorageKey(baseKey: string, masjidId?: string | null): string {
  const norm = normalizeMasjidId(masjidId);
  return norm === DEFAULT_MASJID_ID ? baseKey : `${baseKey}__${norm}`;
}

/** Appends ?masjidId=... (or &masjidId=...) ONLY for non-default masjids so default URLs stay 100% unchanged. */
export function appendMasjidIdQuery(url: string, masjidId?: string | null): string {
  const norm = normalizeMasjidId(masjidId);
  if (norm === DEFAULT_MASJID_ID) return url;
  if (/[?&]masjidId=/.test(url)) return url;
  const sep = url.includes('?') ? '&' : '?';
  return `${url}${sep}masjidId=${encodeURIComponent(norm)}`;
}

/** Resolves initial active Masjid ID with URL ?masjid= taking priority over stored preference. */
export function resolveInitialMasjidId(
  searchStr?: string | null,
  storedMasjidId?: string | null
): string {
  if (searchStr) {
    try {
      const params = new URLSearchParams(searchStr.startsWith('?') ? searchStr : `?${searchStr}`);
      const fromUrl = params.get('masjid') || params.get('masjidId');
      if (fromUrl && isValidMasjidId(fromUrl)) {
        return fromUrl.trim();
      }
    } catch {
      // ignore malformed query
    }
  }
  if (storedMasjidId && isValidMasjidId(storedMasjidId)) {
    return storedMasjidId.trim();
  }
  return DEFAULT_MASJID_ID;
}

/** Reads the active Masjid ID from the current browser environment (URL > AndroidStorage > localStorage > 'default'). */
export function getActiveMasjidIdFromEnv(): string {
  if (typeof window === 'undefined') return DEFAULT_MASJID_ID;
  let stored: string | null = null;
  try {
    const bridge = (window as any).AndroidStorage;
    if (bridge && typeof bridge.getItem === 'function') {
      stored = bridge.getItem(ACTIVE_MASJID_STORAGE_KEY);
    }
  } catch {
    // ignore
  }
  if (!stored) {
    try {
      stored = window.localStorage.getItem(ACTIVE_MASJID_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
  return resolveInitialMasjidId(window.location?.search || '', stored);
}

/** Persists the active Masjid ID in localStorage (and AndroidStorage if present) and syncs URL query safely. */
export function setActiveMasjidIdInStorage(masjidId: string, syncUrl: boolean = true): string {
  const norm = normalizeMasjidId(masjidId);
  if (typeof window === 'undefined') return norm;
  try {
    window.localStorage.setItem(ACTIVE_MASJID_STORAGE_KEY, norm);
  } catch {
    // ignore storage errors
  }
  try {
    const bridge = (window as any).AndroidStorage;
    if (bridge && typeof bridge.setItem === 'function') {
      bridge.setItem(ACTIVE_MASJID_STORAGE_KEY, norm);
    }
  } catch {
    // ignore bridge errors
  }
  if (
    syncUrl &&
    window.history &&
    typeof window.history.replaceState === 'function' &&
    (window.location.protocol === 'http:' || window.location.protocol === 'https:')
  ) {
    try {
      const url = new URL(window.location.href);
      if (norm === DEFAULT_MASJID_ID) {
        url.searchParams.delete('masjid');
        url.searchParams.delete('masjidId');
      } else {
        url.searchParams.set('masjid', norm);
        url.searchParams.delete('masjidId');
      }
      window.history.replaceState({}, '', url.toString());
    } catch {
      // ignore history errors in sandboxed iframes
    }
  }
  return norm;
}

/** Loads the user's saved/followed/owned Masjid quick-switch list from localStorage. */
export function loadSavedMasjidsList(): SavedMasjidEntry[] {
  if (typeof window === 'undefined') return [DEFAULT_SAVED_MASJID_ENTRY];
  try {
    const raw = window.localStorage.getItem(SAVED_MASJIDS_STORAGE_KEY);
    if (!raw) return [DEFAULT_SAVED_MASJID_ENTRY];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [DEFAULT_SAVED_MASJID_ENTRY];
    return normalizeSavedMasjidsList(parsed);
  } catch {
    return [DEFAULT_SAVED_MASJID_ENTRY];
  }
}

/** Deduplicates, validates, bounds (<= 20), and always guarantees the default masjid entry is present. */
export function normalizeSavedMasjidsList(entries: unknown[]): SavedMasjidEntry[] {
  const byId = new Map<string, SavedMasjidEntry>();
  byId.set(DEFAULT_MASJID_ID, { ...DEFAULT_SAVED_MASJID_ENTRY });

  for (const item of entries) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Partial<SavedMasjidEntry>;
    if (!isValidMasjidId(rec.id)) continue;
    const id = rec.id.trim();
    const role: SavedMasjidEntry['role'] =
      id === DEFAULT_MASJID_ID
        ? 'default'
        : rec.role === 'owner'
        ? 'owner'
        : 'follower';
    const existing = byId.get(id);
    const mergedRole: SavedMasjidEntry['role'] =
      existing?.role === 'owner' || role === 'owner'
        ? id === DEFAULT_MASJID_ID
          ? 'default'
          : 'owner'
        : role;
    byId.set(id, {
      id,
      name: String(rec.name || existing?.name || id).trim().slice(0, 120) || id,
      city: String(rec.city || existing?.city || '').trim().slice(0, 80),
      role: mergedRole,
      ownerId: typeof rec.ownerId === 'string' && rec.ownerId.trim() ? rec.ownerId.trim() : existing?.ownerId,
      addedAt: typeof rec.addedAt === 'number' && Number.isFinite(rec.addedAt) ? rec.addedAt : Date.now(),
    });
  }

  const all = Array.from(byId.values());
  const defaultEntry = all.find((x) => x.id === DEFAULT_MASJID_ID) || DEFAULT_SAVED_MASJID_ENTRY;
  const others = all
    .filter((x) => x.id !== DEFAULT_MASJID_ID)
    .sort((a, b) => {
      if (a.role === 'owner' && b.role !== 'owner') return -1;
      if (b.role === 'owner' && a.role !== 'owner') return 1;
      return b.addedAt - a.addedAt;
    })
    .slice(0, MAX_SAVED_MASJIDS - 1);

  return [defaultEntry, ...others];
}

export function saveSavedMasjidsList(list: SavedMasjidEntry[]): SavedMasjidEntry[] {
  const normalized = normalizeSavedMasjidsList(list);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SAVED_MASJIDS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }
  return normalized;
}

export function upsertSavedMasjid(entry: SavedMasjidEntry): SavedMasjidEntry[] {
  const current = loadSavedMasjidsList();
  return saveSavedMasjidsList([...current, entry]);
}

export function removeSavedMasjid(masjidId: string): SavedMasjidEntry[] {
  const norm = normalizeMasjidId(masjidId);
  if (norm === DEFAULT_MASJID_ID) return loadSavedMasjidsList();
  const current = loadSavedMasjidsList().filter((item) => item.id !== norm);
  return saveSavedMasjidsList(current);
}

/** Creates a complete, schema-valid initial MasjidConfig for a newly created user Masjid workspace. */
export function createInitialMasjidConfigForUser(params: {
  masjidName: string;
  masjidShort?: string;
  city: string;
  state: string;
  country: string;
  lat: number;
  lng: number;
  language?: AppLanguage;
  mobilePin?: string;
  presetId?: string;
}): MasjidConfig {
  const cfg = clone(defaultConfig);
  const cleanName = params.masjidName.trim().slice(0, 120) || 'My Masjid';
  const cleanCity = params.city.trim().slice(0, 60) || 'New Delhi';
  const cleanState = params.state.trim().slice(0, 60) || 'India';
  const cleanCountry = params.country.trim().slice(0, 60) || 'India';
  const cleanShort = (params.masjidShort || cleanCity).trim().slice(0, 80) || cleanCity;
  const cleanLat = Number.isFinite(params.lat) ? Math.max(-90, Math.min(90, params.lat)) : 28.6139;
  const cleanLng = Number.isFinite(params.lng) ? Math.max(-180, Math.min(180, params.lng)) : 77.209;
  const cleanPin =
    params.mobilePin &&
    /^[0-9]{4}$/.test(params.mobilePin) &&
    params.mobilePin !== '1234' &&
    params.mobilePin !== '7860'
      ? params.mobilePin
      : '1995';

  cfg.masjid = cleanName;
  cfg.masjidShort = cleanShort;
  cfg.masjidAddr = [cleanCity, cleanState, cleanCountry].filter(Boolean).join(', ').slice(0, 200);
  cfg.lat = cleanLat;
  cfg.lon = cleanLng;
  cfg.loc = {
    ...cfg.loc,
    country: cleanCountry,
    state: cleanState,
    city: cleanCity,
    lat: cleanLat,
    lng: cleanLng,
  };
  cfg.language = params.language === 'en' ? 'en' : 'hi';
  cfg.mobilePin = cleanPin;
  cfg.annEnabled = true;
  cfg.annText =
    cfg.language === 'hi'
      ? `अस्सलामु अलैकुम • ${cleanName}, ${cleanCity} में आपका इस्तक़बाल है। नमाज़ के दौरान मोबाइल फ़ोन साइलेंट रखें।`
      : `Assalamu Alaikum • Welcome to ${cleanName}, ${cleanCity}. Please keep mobile phones on silent inside the Masjid.`;

  const preset =
    (params.presetId ? CITY_PRESETS.find((p) => p.id === params.presetId) : undefined) ||
    CITY_PRESETS.find((p) => p.city.toLowerCase() === cleanCity.toLowerCase());

  if (preset) {
    const mapOrder: Array<[number, keyof CityPreset['prayers']]> = [
      [0, 'fajr'],
      [1, 'dhuhr'],
      [2, 'asr'],
      [3, 'maghrib'],
      [4, 'isha'],
    ];
    for (const [idx, key] of mapOrder) {
      const [adhan, jamaat] = preset.prayers[key];
      if (cfg.prayers[idx]) {
        cfg.prayers[idx].adhan = adhan;
        cfg.prayers[idx].jamaat = jamaat;
        const [ah, am] = adhan.split(':').map(Number);
        const [jh, jm] = jamaat.split(':').map(Number);
        const diff = ((jh * 60 + jm) - (ah * 60 + am) + 1440) % 1440;
        if (idx === 3) {
          cfg.prayers[idx].jo = Math.min(60, diff);
        } else {
          cfg.prayers[idx].offset = Math.min(120, diff);
        }
      }
    }
    const [jAdhan, jJamaat] = preset.prayers.jumah;
    cfg.jumah.adhan = jAdhan;
    cfg.jumah.jamaat = jJamaat;
    const [jah, jam] = jAdhan.split(':').map(Number);
    const [jjh, jjm] = jJamaat.split(':').map(Number);
    cfg.jumah.offset = ((jjh * 60 + jjm) - (jah * 60 + jam) + 1440) % 1440;
    cfg.ram.sehri = preset.prayers.fajr[0];
    cfg.ram.iftar = preset.prayers.maghrib[0];
  }

  return cfg;
}

/** Builds shareable Mobile Worshipper & Android TV Display links for any Masjid Code. */
export function buildMasjidShareUrls(
  origin: string,
  masjidId: string
): { masjidCode: string; mobileUrl: string; tvUrl: string } {
  const norm = normalizeMasjidId(masjidId);
  const cleanOrigin = (origin || '').replace(/\/+$/, '');
  if (norm === DEFAULT_MASJID_ID) {
    return {
      masjidCode: norm,
      mobileUrl: `${cleanOrigin}/?mobile=1`,
      tvUrl: `${cleanOrigin}/?tv=1`,
    };
  }
  const encoded = encodeURIComponent(norm);
  return {
    masjidCode: norm,
    mobileUrl: `${cleanOrigin}/?mobile=1&masjid=${encoded}`,
    tvUrl: `${cleanOrigin}/?tv=1&masjid=${encoded}`,
  };
}

/** Determines whether the current signed-in user owns or is super-admin of the given Masjid workspace. */
export function isWorkspaceOwnerOrAdmin(params: {
  masjidId: string;
  ownerId?: string | null;
  currentUserUid?: string | null;
  currentUserEmail?: string | null;
}): boolean {
  const email = (params.currentUserEmail || '').trim().toLowerCase();
  if (email && email === SUPER_ADMIN_EMAIL) return true;
  if (!params.currentUserUid) return false;
  if (params.ownerId && params.ownerId === params.currentUserUid) return true;
  return false;
}

/**
 * Determines whether cloud editing/saving is permitted for the active Masjid workspace.
 * Allowed for:
 *  1. Verified Masjid Owner or Super Admin (Google Account)
 *  2. Verified Co-Admin invited by their own Google email (without sharing owner password)
 *  3. Verified Delegated Admin Access Key holder (for Android APK or passwordless delegation)
 */
export function canUserEditMasjidWorkspace(params: {
  masjidId: string;
  ownerId?: string | null;
  currentUserUid?: string | null;
  currentUserEmail?: string | null;
  isPinUnlocked?: boolean;
  isCoAdmin?: boolean;
  hasDelegatedAccessKey?: boolean;
}): boolean {
  if (isWorkspaceOwnerOrAdmin(params)) return true;
  if (params.isCoAdmin && params.currentUserUid) return true;
  if (params.hasDelegatedAccessKey) return true;
  return false;
}

/**
 * Determines whether edits made inside TV Settings should push to Cloud Firestore / relay server.
 * Unauthenticated TV devices (such as a newly installed Masjid TV APK) always keep local changes
 * isolated on that TV device and NEVER push to the cloud.
 */
export function shouldSyncTvEditToCloud(params: {
  masjidId: string;
  ownerId?: string | null;
  currentUserUid?: string | null;
  currentUserEmail?: string | null;
  isCoAdmin?: boolean;
  hasDelegatedAccessKey?: boolean;
}): boolean {
  return canUserEditMasjidWorkspace(params);
}
