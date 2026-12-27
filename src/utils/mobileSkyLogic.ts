import {
  fmt12,
  toMin,
  type MasjidConfig,
  type MobileSehriIftarState,
} from './prayerLogic';

export interface Point2D {
  x: number;
  y: number;
}

export interface SkyAtmosphereState {
  isNight: boolean;
  isGolden: boolean;
  skyArcProgress: number;
  skyOrbX: number;
  skyOrbY: number;
  sunBeamRotateDeg: number;
}

export interface MobilePrayerArcWindow {
  id: 'fajr' | 'duha' | 'dhuhr' | 'jumuah' | 'asr' | 'maghrib' | 'isha';
  hi: string;
  en: string;
  startMin: number;
  endMin: number;
  startStr: string;
  endStr: string;
  nextLabel: string;
  progress: number;
  orbPoint: Point2D;
}

export interface MobileUrgentSpotlight {
  type: 'sehri' | 'iftar' | 'prayer';
  sec: number;
  mmss: string;
  pct: number;
  badge: string;
  title: string;
  subtitle: string;
  timeStr: string;
  note: string;
  accent: string;
  bgLight: string;
  bgDark: string;
}

export const PRAYER_ARC_P0: Point2D = { x: 24, y: 82 };
export const PRAYER_ARC_P1: Point2D = { x: 95, y: 10 };
export const PRAYER_ARC_P2: Point2D = { x: 285, y: 10 };
export const PRAYER_ARC_P3: Point2D = { x: 356, y: 82 };

export function cubicBezierPoint(
  t: number,
  p0: Point2D = PRAYER_ARC_P0,
  p1: Point2D = PRAYER_ARC_P1,
  p2: Point2D = PRAYER_ARC_P2,
  p3: Point2D = PRAYER_ARC_P3
): Point2D {
  const clamped = Math.max(0, Math.min(1, t));
  const u = 1 - clamped;
  const tt = clamped * clamped;
  const uu = u * u;
  const uuu = uu * u;
  const ttt = tt * clamped;
  return {
    x: uuu * p0.x + 3 * uu * clamped * p1.x + 3 * u * tt * p2.x + ttt * p3.x,
    y: uuu * p0.y + 3 * uu * clamped * p1.y + 3 * u * tt * p2.y + ttt * p3.y,
  };
}

export function formatSecondsToMS(diffSec: number): string {
  const s = Math.max(0, Math.floor(diffSec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function formatTime12FromHHMM(hhmm: string): string {
  const f = fmt12(hhmm);
  return `${f.time} ${f.period}`;
}

export function formatTime12FromMinutes(totalMins: number): string {
  const m = ((Math.floor(totalMins) % 1440) + 1440) % 1440;
  let h = Math.floor(m / 60);
  const min = m % 60;
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  return `${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')} ${ampm}`;
}

export function computeSkyAtmosphereState(
  nowMinutes: number,
  sunriseHHMM: string,
  sunsetHHMM: string
): SkyAtmosphereState {
  const sunriseMin = toMin(sunriseHHMM || '06:12');
  const sunsetMin = toMin(sunsetHHMM || '17:01');
  const safeSunset = sunsetMin > sunriseMin ? sunsetMin : Math.max(sunriseMin + 60, 17 * 60 + 1);
  const isNight = nowMinutes < sunriseMin || nowMinutes >= safeSunset;
  const isGolden =
    (nowMinutes >= sunriseMin && nowMinutes < sunriseMin + 75) ||
    (nowMinutes >= safeSunset - 75 && nowMinutes < safeSunset);

  let skyArcProgress = 0.5;
  if (!isNight) {
    skyArcProgress = Math.max(0, Math.min(1, (nowMinutes - sunriseMin) / Math.max(1, safeSunset - sunriseMin)));
  } else {
    const nightDur = Math.max(1, 1440 - safeSunset + sunriseMin);
    const elapsed = nowMinutes >= safeSunset ? nowMinutes - safeSunset : 1440 - safeSunset + nowMinutes;
    skyArcProgress = Math.max(0, Math.min(1, elapsed / nightDur));
  }

  return {
    isNight,
    isGolden,
    skyArcProgress,
    skyOrbX: 20 + skyArcProgress * 300,
    skyOrbY: 80 - Math.sin(skyArcProgress * Math.PI) * 44,
    sunBeamRotateDeg: -35 + skyArcProgress * 70,
  };
}

export function computeMobilePrayerArcWindow(
  cfg: MasjidConfig,
  nowSec: number,
  isFriday: boolean
): MobilePrayerArcWindow {
  const fajr = cfg.prayers[0];
  const dhuhrBase = isFriday && cfg.jumah?.on !== false ? cfg.jumah : cfg.prayers[1];
  const asr = cfg.prayers[2];
  const maghrib = cfg.prayers[3];
  const isha = cfg.prayers[4];

  const fajrStart = toMin(fajr?.adhan || '05:00');
  const sunriseMin = Math.max(fajrStart + 15, toMin(cfg.sunrise || '06:12'));
  const dhuhrStart = Math.max(sunriseMin + 15, toMin(dhuhrBase?.adhan || '13:00'));
  const asrStart = Math.max(dhuhrStart + 15, toMin(asr?.adhan || '15:35'));
  const maghribStart = Math.max(asrStart + 15, toMin(maghrib?.adhan || '17:03'));
  const ishaStart = Math.max(maghribStart + 15, toMin(isha?.adhan || '19:00'));

  const isJumuah = isFriday && cfg.jumah?.on !== false;
  const dhuhrHi = dhuhrBase?.name || (isJumuah ? 'जुम्मा' : 'ज़ोहर');
  const dhuhrEn = isJumuah ? 'JUMUAH' : 'DHUHR';

  const windows: Omit<MobilePrayerArcWindow, 'progress' | 'orbPoint'>[] = [
    {
      id: 'fajr',
      hi: fajr?.name || 'फ़ज्र',
      en: 'FAJR',
      startMin: fajrStart,
      endMin: sunriseMin,
      startStr: formatTime12FromHHMM(fajr?.adhan || '05:00'),
      endStr: formatTime12FromHHMM(cfg.sunrise || '06:12'),
      nextLabel: 'तुलू END',
    },
    {
      id: 'duha',
      hi: 'इशराक़ / चाश्त',
      en: 'MORNING',
      startMin: sunriseMin,
      endMin: dhuhrStart,
      startStr: formatTime12FromHHMM(cfg.sunrise || '06:12'),
      endStr: formatTime12FromHHMM(dhuhrBase?.adhan || '13:00'),
      nextLabel: `${dhuhrHi} NEXT`,
    },
    {
      id: isJumuah ? 'jumuah' : 'dhuhr',
      hi: dhuhrHi,
      en: dhuhrEn,
      startMin: dhuhrStart,
      endMin: asrStart,
      startStr: formatTime12FromHHMM(dhuhrBase?.adhan || '13:00'),
      endStr: formatTime12FromHHMM(asr?.adhan || '15:35'),
      nextLabel: `${asr?.name || 'अस्र'} NEXT`,
    },
    {
      id: 'asr',
      hi: asr?.name || 'अस्र',
      en: 'ASR',
      startMin: asrStart,
      endMin: maghribStart,
      startStr: formatTime12FromHHMM(asr?.adhan || '15:35'),
      endStr: formatTime12FromHHMM(maghrib?.adhan || '17:03'),
      nextLabel: `${maghrib?.name || 'मग़रिब'} NEXT`,
    },
    {
      id: 'maghrib',
      hi: maghrib?.name || 'मग़रिब',
      en: 'MAGHRIB',
      startMin: maghribStart,
      endMin: ishaStart,
      startStr: formatTime12FromHHMM(maghrib?.adhan || '17:03'),
      endStr: formatTime12FromHHMM(isha?.adhan || '19:00'),
      nextLabel: `${isha?.name || 'इशा'} NEXT`,
    },
    {
      id: 'isha',
      hi: isha?.name || 'इशा',
      en: 'ISHA',
      startMin: ishaStart,
      endMin: 1440 + fajrStart,
      startStr: formatTime12FromHHMM(isha?.adhan || '19:00'),
      endStr: formatTime12FromHHMM(fajr?.adhan || '05:00'),
      nextLabel: `${fajr?.name || 'फ़ज्र'} NEXT`,
    },
  ];

  const nowExactMin = nowSec / 60;
  const adjustedMin = nowExactMin < fajrStart ? nowExactMin + 1440 : nowExactMin;
  const active =
    windows.find((w) => adjustedMin >= w.startMin && adjustedMin < w.endMin) ||
    windows[windows.length - 1];
  const duration = Math.max(1, active.endMin - active.startMin);
  const elapsed = Math.max(0, adjustedMin - active.startMin);
  const progress = Math.max(0, Math.min(1, elapsed / duration));
  const orbPoint = cubicBezierPoint(progress);

  return {
    ...active,
    progress,
    orbPoint,
  };
}

export function computeUrgentSpotlight(params: {
  sehriState: MobileSehriIftarState;
  nextPrayerNameHi: string;
  nextPrayerEn: string;
  nextPrayerType: 'ATHAN' | 'JAMAAT';
  nextPrayerTimeHHMM: string;
  nextPrayerSec: number;
  thresholdSec?: number;
}): MobileUrgentSpotlight | null {
  const threshold = params.thresholdSec ?? 600;
  const sehriTimeStr = formatTime12FromHHMM(params.sehriState.sehri.targetHHMM);
  const iftarTimeStr = formatTime12FromHHMM(params.sehriState.iftar.targetHHMM);
  const prayerTimeStr = formatTime12FromHHMM(params.nextPrayerTimeHHMM);

  const candidates: Array<Omit<MobileUrgentSpotlight, 'mmss' | 'pct'>> = [
    {
      type: 'sehri',
      sec: params.sehriState.sehri.remainingSecs,
      badge: 'SEHRI ENDING • सेहरी आख़िरी वक़्त',
      title: 'सेहरी ख़त्म होने में',
      subtitle: 'फ़ज्र अज़ान से पहले खाना-पीना बंद करें',
      timeStr: sehriTimeStr,
      note: '💧 पानी पी लें और रोज़े की नियत कर लें',
      accent: '#38BDF8',
      bgLight: 'rgba(224, 242, 254, 0.96)',
      bgDark: 'rgba(12, 36, 56, 0.95)',
    },
    {
      type: 'iftar',
      sec: params.sehriState.iftar.remainingSecs,
      badge: 'IFTAR COUNTDOWN • इफ़्तार का वक़्त',
      title: 'इफ़्तार में बाक़ी',
      subtitle: 'मग़रिब अज़ान व रोज़ा इफ़्तार के लिए तैयार रहें',
      timeStr: iftarTimeStr,
      note: '🤲 इफ़्तार की दुआ पढ़ें • अज़ान का इंतज़ार करें',
      accent: '#F59E0B',
      bgLight: 'rgba(255, 251, 235, 0.96)',
      bgDark: 'rgba(46, 28, 12, 0.95)',
    },
    {
      type: 'prayer',
      sec: params.nextPrayerSec,
      badge: `FINAL 10 MIN • ${params.nextPrayerEn} ${params.nextPrayerType === 'ATHAN' ? 'ATHAN' : "JAMA'AT"}`,
      title: `${params.nextPrayerNameHi} ${params.nextPrayerType === 'ATHAN' ? 'अज़ान' : 'जमात'}`,
      subtitle:
        params.nextPrayerType === 'ATHAN'
          ? 'अज़ान होने में बाक़ी वक़्त'
          : 'जमात खड़ी होने में बाक़ी वक़्त',
      timeStr: prayerTimeStr,
      note: '📵 कृपया मोबाइल साइलेंट करें और सफ़ सीधी करें',
      accent: '#10B981',
      bgLight: 'rgba(236, 253, 245, 0.96)',
      bgDark: 'rgba(10, 42, 34, 0.95)',
    },
  ];

  const active = candidates
    .filter((c) => c.sec > 0 && c.sec <= threshold)
    .sort((a, b) => a.sec - b.sec)[0];

  if (!active) return null;

  const pct = Math.max(2, Math.min(100, Math.round((active.sec / threshold) * 100)));
  return {
    ...active,
    mmss: formatSecondsToMS(active.sec),
    pct,
  };
}

export function computeRozaProgressPct(
  nowSec: number,
  sehriHHMM: string,
  iftarHHMM: string
): number {
  const sehriSec = toMin(sehriHHMM || '04:57') * 60;
  const iftarSec = toMin(iftarHHMM || '17:03') * 60;
  if (iftarSec <= sehriSec) return 50;

  if (nowSec >= sehriSec && nowSec <= iftarSec) {
    return Math.max(4, Math.min(100, Math.round(((nowSec - sehriSec) / (iftarSec - sehriSec)) * 100)));
  }

  const nightSpan = 86400 - iftarSec + sehriSec;
  const elapsedNight = nowSec > iftarSec ? nowSec - iftarSec : 86400 - iftarSec + nowSec;
  return Math.max(4, Math.min(100, Math.round((elapsedNight / Math.max(1, nightSpan)) * 100)));
}

export function getMobileWeatherDescription(
  weatherCode: number | undefined,
  isNight: boolean,
  isGolden: boolean
): string {
  if (typeof weatherCode === 'number') {
    if (weatherCode === 0) {
      return isNight ? 'Clear Night' : isGolden ? 'Golden Hour' : 'Clear Sky';
    }
    if (weatherCode === 1 || weatherCode === 2) {
      return isNight ? 'Partly Clear' : 'Partly Cloudy';
    }
    if (weatherCode === 3) return 'Overcast';
    if (weatherCode === 45 || weatherCode === 48) return 'Misty / Fog';
    if (weatherCode >= 51 && weatherCode <= 57) return 'Light Drizzle';
    if (weatherCode >= 61 && weatherCode <= 67) return 'Rainy';
    if (weatherCode >= 71 && weatherCode <= 77) return 'Snowfall';
    if (weatherCode >= 80 && weatherCode <= 82) return 'Rain Showers';
    if (weatherCode >= 95) return 'Thunderstorm';
  }
  if (isNight) return 'Clear Night';
  if (isGolden) return 'Golden Hour';
  return 'Clear Sky';
}

export function formatShortCityLabel(cfg: MasjidConfig): string {
  const city = (cfg.loc?.city || '').trim();
  if (city) {
    return city.includes(',') ? city : `${city}, IN`;
  }
  const addr = (cfg.masjidAddr || '').trim();
  if (addr) {
    const parts = addr.split(',').map((s) => s.trim()).filter(Boolean);
    if (parts.length >= 2) {
      return `${parts[1]}, IN`;
    }
    return parts[0];
  }
  return 'Lalpania, IN';
}
