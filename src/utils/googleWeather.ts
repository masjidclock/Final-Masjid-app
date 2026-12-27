// Google Maps Platform Weather API client & normalization helpers
// Docs: https://developers.google.com/maps/documentation/weather/current-conditions?utm_campaign=gmp_mcp_codeassist_v1_aistudio

export const GOOGLE_WEATHER_ATTRIBUTION_HEADER = 'gmp_mcp_codeassist_v1_aistudio';
export const GOOGLE_WEATHER_CURRENT_ENDPOINT =
  'https://weather.googleapis.com/v1/currentConditions:lookup';
export const GOOGLE_WEATHER_PROXY_PATH = '/api/weather/current';
export const GOOGLE_WEATHER_HOSTED_ORIGIN =
  'https://ais-pre-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app';
export const GOOGLE_WEATHER_CACHE_TTL_MS = 15 * 60 * 1000; // 15 min (<= 96 req/day for 24/7 TV)
export const GMP_QUOTA_EXCEEDED_EVENT = 'gmp-quota-exceeded';

export interface NormalizedGoogleWeather {
  temp: number;
  humidity: number;
  apparentTemp: number;
  windSpeed: number;
  precipitation: number;
  weatherCode: number;
  icon: string;
  source: 'google';
  conditionType: string;
  conditionText: string;
  iconBaseUri?: string;
  isDaytime?: boolean;
}

export interface GoogleWeatherFetchResult {
  data: NormalizedGoogleWeather | null;
  quotaExceeded: boolean;
  fromCache?: boolean;
}

/** Weather emoji matching MasjidTV visual icons (day/night aware for clear sky) */
export function getGoogleWeatherEmoji(code: number): string {
  if (code === 0) return '☀️';
  if (code === 1) return '🌤️';
  if (code === 2) return '⛅';
  if (code === 3) return '☁️';
  if (code === 45 || code === 48) return '🌫️';
  if (code >= 51 && code <= 57) return '🌦️';
  if ((code >= 61 && code <= 67) || (code >= 80 && code <= 82)) return '🌧️';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '❄️';
  if (code >= 95) return '⛈️';
  return '☁️';
}

const CLEAR_TYPES = new Set([
  'CLEAR',
  'CLEAR_WITH_PERIODIC_CLOUDS',
  'CLEAR_WITH_OCCASIONAL_CLOUDS',
]);

const MOSTLY_CLEAR_TYPES = new Set(['MOSTLY_CLEAR']);

const PARTLY_CLOUDY_TYPES = new Set(['PARTLY_CLOUDY', 'PARTLY_CLEAR']);

const CLOUDY_TYPES = new Set([
  'MOSTLY_CLOUDY',
  'CLOUDY',
  'WINDY',
  'CLOUDY_WITH_PERIODIC_CLEAR',
  'CLOUDY_WITH_OCCASIONAL_CLEAR',
]);

const LIGHT_RAIN_TYPES = new Set([
  'LIGHT_RAIN',
  'LIGHT_RAIN_SHOWERS',
  'SCATTERED_SHOWERS',
  'LIGHT_TO_MODERATE_RAIN',
]);

const MODERATE_RAIN_TYPES = new Set([
  'RAIN',
  'RAIN_SHOWERS',
  'WIND_AND_RAIN',
  'MODERATE_TO_HEAVY_RAIN',
]);

const HEAVY_RAIN_TYPES = new Set([
  'HEAVY_RAIN',
  'HEAVY_RAIN_SHOWERS',
  'RAIN_PERIODICALLY_HEAVY',
]);

const LIGHT_SNOW_TYPES = new Set([
  'LIGHT_SNOW',
  'LIGHT_SNOW_SHOWERS',
  'SCATTERED_SNOW_SHOWERS',
  'LIGHT_TO_MODERATE_SNOW',
]);

const MODERATE_SNOW_TYPES = new Set([
  'SNOW',
  'SNOW_SHOWERS',
  'MODERATE_TO_HEAVY_SNOW',
  'RAIN_AND_SNOW',
]);

const HEAVY_SNOW_TYPES = new Set([
  'HEAVY_SNOW',
  'HEAVY_SNOW_SHOWERS',
  'SNOWSTORM',
  'SNOW_PERIODICALLY_HEAVY',
  'HEAVY_SNOW_STORM',
  'BLOWING_SNOW',
]);

const STORM_TYPES = new Set([
  'THUNDERSTORM',
  'THUNDERSHOWER',
  'LIGHT_THUNDERSTORM_RAIN',
  'SCATTERED_THUNDERSTORMS',
  'HEAVY_THUNDERSTORM',
  'HAIL',
  'HAIL_SHOWERS',
]);

/**
 * Maps Google Maps Platform Weather API `weatherCondition.type` to WMO code used by MasjidTV's
 * weather animations and icons.
 *
 * False-rain protection:
 * - `CHANCE_OF_SHOWERS` indicates a forecast probability, NOT active rainfall. Unless observed
 *   precipitation QPF (`qpfMm`) is > 0, it maps to cloudy (3) rather than rain.
 * - Similarly `CHANCE_OF_SNOW_SHOWERS` maps to cloudy (3) unless `qpfMm > 0`.
 */
export function mapGoogleWeatherTypeToWmoCode(
  conditionType?: string | null,
  options?: {
    qpfMm?: number;
    visibilityKm?: number;
    relativeHumidity?: number;
  }
): number {
  const normalized = typeof conditionType === 'string' ? conditionType.trim().toUpperCase() : '';
  const qpfMm =
    typeof options?.qpfMm === 'number' && Number.isFinite(options.qpfMm) ? options.qpfMm : 0;
  const visibilityKm =
    typeof options?.visibilityKm === 'number' && Number.isFinite(options.visibilityKm)
      ? options.visibilityKm
      : undefined;
  const humidity =
    typeof options?.relativeHumidity === 'number' && Number.isFinite(options.relativeHumidity)
      ? options.relativeHumidity
      : undefined;

  if (STORM_TYPES.has(normalized)) return 95;
  if (HEAVY_SNOW_TYPES.has(normalized)) return 75;
  if (MODERATE_SNOW_TYPES.has(normalized)) return 73;
  if (LIGHT_SNOW_TYPES.has(normalized)) return 71;

  if (HEAVY_RAIN_TYPES.has(normalized)) return 65;
  if (MODERATE_RAIN_TYPES.has(normalized)) return 63;
  if (LIGHT_RAIN_TYPES.has(normalized)) return 61;

  // Chance-only conditions must NOT trigger rain/snow animations when no precipitation is occurring
  if (normalized === 'CHANCE_OF_SHOWERS') {
    return qpfMm > 0 ? 80 : 3;
  }
  if (normalized === 'CHANCE_OF_SNOW_SHOWERS') {
    return qpfMm > 0 ? 71 : 3;
  }

  // Detect dense mist/fog from visibility + humidity on non-precipitating skies
  if (visibilityKm !== undefined && visibilityKm <= 1.0 && (humidity ?? 0) >= 88) {
    return 45;
  }

  if (CLEAR_TYPES.has(normalized)) return 0;
  if (MOSTLY_CLEAR_TYPES.has(normalized)) return 1;
  if (PARTLY_CLOUDY_TYPES.has(normalized)) return 2;
  if (CLOUDY_TYPES.has(normalized)) return 3;

  // Unknown/unspecified condition defaults conservatively to clear or cloudy (never false rain)
  return normalized.includes('CLOUD') ? 3 : 0;
}

/**
 * Checks whether an HTTP status or JSON payload indicates Google Maps Platform quota exhaustion.
 * Never triggers false positives on 404, 500, or standard network errors.
 */
export function isGoogleMapsQuotaErrorPayload(status: number, body: unknown): boolean {
  if (status === 429) return true;
  if (!body || typeof body !== 'object') return false;
  const record = body as Record<string, any>;
  const topStatus = typeof record.status === 'string' ? record.status.toUpperCase() : '';
  const nestedStatus =
    typeof record.error?.status === 'string' ? record.error.status.toUpperCase() : '';
  const topError = typeof record.error === 'string' ? record.error.toLowerCase() : '';
  const nestedCode = Number(record.error?.code);

  if (
    topStatus === 'RESOURCE_EXHAUSTED' ||
    topStatus === 'OVER_QUERY_LIMIT' ||
    nestedStatus === 'RESOURCE_EXHAUSTED' ||
    nestedStatus === 'OVER_QUERY_LIMIT' ||
    topError === 'quota_exceeded' ||
    nestedCode === 429
  ) {
    return true;
  }
  return false;
}

/** Build Google Weather API currentConditions:lookup URL (METRIC units). */
export function buildGoogleWeatherCurrentUrl(
  lat: number,
  lng: number,
  apiKey: string
): string {
  const params = new URLSearchParams({
    key: apiKey,
    'location.latitude': String(lat),
    'location.longitude': String(lng),
    unitsSystem: 'METRIC',
  });
  return `${GOOGLE_WEATHER_CURRENT_ENDPOINT}?${params.toString()}`;
}

function readFiniteNumber(val: unknown): number | undefined {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

/**
 * Defensively parses a Google Weather API `currentConditions:lookup` JSON payload
 * (or our normalized `/api/weather/current` proxy response).
 * Never throws on malformed or error payloads.
 */
export function parseGoogleCurrentConditionsResponse(
  payload: unknown
): NormalizedGoogleWeather | null {
  if (!payload || typeof payload !== 'object') return null;
  const raw = payload as Record<string, any>;

  // Already normalized by server proxy `/api/weather/current`
  if (
    raw.source === 'google' &&
    typeof raw.temp === 'number' &&
    Number.isFinite(raw.temp) &&
    typeof raw.weatherCode === 'number' &&
    Number.isFinite(raw.weatherCode)
  ) {
    return {
      temp: Math.round(raw.temp),
      humidity: Math.round(readFiniteNumber(raw.humidity) ?? 50),
      apparentTemp: Math.round(readFiniteNumber(raw.apparentTemp) ?? raw.temp),
      windSpeed: Math.round(readFiniteNumber(raw.windSpeed) ?? 0),
      precipitation: readFiniteNumber(raw.precipitation) ?? 0,
      weatherCode: Math.round(raw.weatherCode),
      icon: typeof raw.icon === 'string' && raw.icon ? raw.icon : getGoogleWeatherEmoji(raw.weatherCode),
      source: 'google',
      conditionType: typeof raw.conditionType === 'string' ? raw.conditionType : 'CLEAR',
      conditionText: typeof raw.conditionText === 'string' ? raw.conditionText : 'Clear',
      iconBaseUri: typeof raw.iconBaseUri === 'string' ? raw.iconBaseUri : undefined,
      isDaytime: typeof raw.isDaytime === 'boolean' ? raw.isDaytime : undefined,
    };
  }

  // Raw Google Weather API response
  const tempDegrees = readFiniteNumber(raw.temperature?.degrees);
  if (tempDegrees === undefined) return null;

  const feelsLikeDegrees = readFiniteNumber(raw.feelsLikeTemperature?.degrees) ?? tempDegrees;
  const humidity = readFiniteNumber(raw.relativeHumidity) ?? 50;
  const windSpeedVal = readFiniteNumber(raw.wind?.speed?.value) ?? 0;
  const qpfQty = readFiniteNumber(raw.precipitation?.qpf?.quantity) ?? 0;
  const visibilityKm = readFiniteNumber(raw.visibility?.distance);

  const conditionType =
    typeof raw.weatherCondition?.type === 'string' && raw.weatherCondition.type.trim()
      ? raw.weatherCondition.type.trim().toUpperCase()
      : 'TYPE_UNSPECIFIED';
  const conditionText =
    typeof raw.weatherCondition?.description?.text === 'string' &&
    raw.weatherCondition.description.text.trim()
      ? raw.weatherCondition.description.text.trim()
      : conditionType
          .toLowerCase()
          .replace(/_/g, ' ')
          .replace(/\b\w/g, (c: string) => c.toUpperCase());
  const iconBaseUri =
    typeof raw.weatherCondition?.iconBaseUri === 'string'
      ? raw.weatherCondition.iconBaseUri
      : undefined;
  const isDaytime = typeof raw.isDaytime === 'boolean' ? raw.isDaytime : undefined;

  const weatherCode = mapGoogleWeatherTypeToWmoCode(conditionType, {
    qpfMm: qpfQty,
    visibilityKm,
    relativeHumidity: humidity,
  });

  return {
    temp: Math.round(tempDegrees),
    humidity: Math.round(humidity),
    apparentTemp: Math.round(feelsLikeDegrees),
    windSpeed: Math.round(windSpeedVal),
    precipitation: qpfQty,
    weatherCode,
    icon: getGoogleWeatherEmoji(weatherCode),
    source: 'google',
    conditionType,
    conditionText,
    iconBaseUri,
    isDaytime,
  };
}

export function dispatchGmpQuotaExceeded(): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    window.dispatchEvent(new CustomEvent(GMP_QUOTA_EXCEEDED_EVENT));
  } catch {
    // Ignore event dispatch failure in non-DOM environments
  }
}

async function fetchJsonWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  fetchImpl: typeof fetch
): Promise<{ status: number; ok: boolean; body: unknown } | null> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetchImpl(url, {
      ...init,
      signal: controller ? controller.signal : undefined,
    });
    let body: unknown = null;
    try {
      body = await res.json();
    } catch {
      body = null;
    }
    return { status: res.status, ok: res.ok, body };
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

function getBrowserEnvGoogleMapsKey(): string {
  try {
    const env = (import.meta as any)?.env;
    if (env && typeof env.VITE_GOOGLE_MAPS_API_KEY === 'string') {
      return env.VITE_GOOGLE_MAPS_API_KEY.trim();
    }
  } catch {
    // Ignore outside Vite runtime
  }
  return '';
}

function resolveProxyEndpoints(lat: number, lng: number): string[] {
  const qs = `lat=${encodeURIComponent(String(lat))}&lng=${encodeURIComponent(String(lng))}`;
  const urls: string[] = [];

  if (typeof window !== 'undefined' && window.location) {
    const proto = window.location.protocol;
    const isHttpOrigin = proto === 'http:' || proto === 'https:';
    const isAndroidLocalAssets =
      window.location.hostname === 'appassets.androidplatform.net' ||
      proto === 'file:' ||
      proto === 'capacitor:';

    if (isHttpOrigin && !isAndroidLocalAssets) {
      urls.push(`${GOOGLE_WEATHER_PROXY_PATH}?${qs}`);
    } else {
      // Standalone Android TV / Mobile APK uses the hosted Express weather proxy first
      const customOrigin =
        typeof (window as any).__MASJID_API_ORIGIN__ === 'string' &&
        (window as any).__MASJID_API_ORIGIN__.trim()
          ? (window as any).__MASJID_API_ORIGIN__.trim().replace(/\/+$/, '')
          : GOOGLE_WEATHER_HOSTED_ORIGIN;
      urls.push(`${customOrigin}${GOOGLE_WEATHER_PROXY_PATH}?${qs}`);
    }
  } else {
    urls.push(`${GOOGLE_WEATHER_PROXY_PATH}?${qs}`);
  }

  return urls;
}

/**
 * Fetches current weather from Google Maps Platform Weather API via server-side proxy
 * (preventing CORS issues and conserving quota via server-side caching), with optional
 * direct endpoint fallback for standalone builds if an API key is available.
 */
export async function fetchGoogleWeather(
  lat: number,
  lng: number,
  options?: {
    fetchImpl?: typeof fetch;
    apiKey?: string;
    proxyUrls?: string[];
    timeoutMs?: number;
  }
): Promise<GoogleWeatherFetchResult> {
  const fetchImpl = options?.fetchImpl ?? (typeof fetch === 'function' ? fetch : undefined);
  if (!fetchImpl) return { data: null, quotaExceeded: false };
  const timeoutMs = options?.timeoutMs ?? 8000;

  const proxyUrls = options?.proxyUrls ?? resolveProxyEndpoints(lat, lng);
  for (const proxyUrl of proxyUrls) {
    const resp = await fetchJsonWithTimeout(
      proxyUrl,
      {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
        },
      },
      timeoutMs,
      fetchImpl
    );
    if (!resp) continue;

    if (isGoogleMapsQuotaErrorPayload(resp.status, resp.body)) {
      dispatchGmpQuotaExceeded();
      return { data: null, quotaExceeded: true };
    }

    if (resp.ok) {
      const parsed = parseGoogleCurrentConditionsResponse(resp.body);
      if (parsed) {
        return { data: parsed, quotaExceeded: false };
      }
    }
  }

  // Fallback to direct Weather API only if proxy is unavailable and a key is explicitly present
  const directKey = (options?.apiKey ?? getBrowserEnvGoogleMapsKey()).trim();
  if (directKey) {
    const directUrl = buildGoogleWeatherCurrentUrl(lat, lng, directKey);
    const resp = await fetchJsonWithTimeout(
      directUrl,
      {
        method: 'GET',
        cache: 'no-store',
        headers: {
          Accept: 'application/json',
          'X-Goog-Maps-Solution-ID': GOOGLE_WEATHER_ATTRIBUTION_HEADER,
        },
      },
      timeoutMs,
      fetchImpl
    );
    if (resp) {
      if (isGoogleMapsQuotaErrorPayload(resp.status, resp.body)) {
        dispatchGmpQuotaExceeded();
        return { data: null, quotaExceeded: true };
      }
      if (resp.ok) {
        const parsed = parseGoogleCurrentConditionsResponse(resp.body);
        if (parsed) {
          return { data: parsed, quotaExceeded: false };
        }
      }
    }
  }

  return { data: null, quotaExceeded: false };
}
