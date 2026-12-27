import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import os from 'os';
import path from 'path';
import zlib from 'zlib';
import { spawn } from 'child_process';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

const MOBILE_APK_DIRECT_PATH = '/MasjidMobile-Alerts.apk';
const MOBILE_APK_SHORT_PATH = '/download/mobile';
const MOBILE_APK_ALIAS_PATHS = [
  '/MasjidMobile-Alerts.apk',
  '/download/mobile',
  '/download/mobile.apk',
  '/download/masjid-mobile.apk',
  '/mobile.apk',
] as const;
const MOBILE_APK_DOWNLOAD_FILENAME = 'MasjidMobile-Alerts.apk';
const MOBILE_APK_SOURCE_FILENAME = 'MasjidMobile-Alerts.apk';
const ANDROID_APK_MIME_TYPE = 'application/vnd.android.package-archive';
const SERVER_MOBILE_APK_VERSION_CODE = 59;

function formatServerApkFileSizeMb(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '7.9 MB';
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function sanitizeRequestedApkFilename(rawName?: string | null): string | null {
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

function parseServerByteRangeHeader(
  rangeHeader: string | undefined | null,
  totalSize: number
): { ok: true; start: number; end: number; length: number } | { ok: false; totalSize: number } | null {
  if (!rangeHeader || typeof rangeHeader !== 'string') return null;
  if (!Number.isFinite(totalSize) || totalSize <= 0) return { ok: false, totalSize: 0 };
  const match = /^bytes=(\d*)-(\d*)$/i.exec(rangeHeader.trim());
  if (!match) return { ok: false, totalSize };
  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) return { ok: false, totalSize };
  let start: number;
  let end: number;
  if (!rawStart && rawEnd) {
    const suffixLen = Number(rawEnd);
    if (!Number.isFinite(suffixLen) || suffixLen <= 0) return { ok: false, totalSize };
    start = Math.max(0, totalSize - suffixLen);
    end = totalSize - 1;
  } else {
    start = Number(rawStart);
    end = rawEnd ? Number(rawEnd) : totalSize - 1;
    if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize || end < start) {
      return { ok: false, totalSize };
    }
    end = Math.min(totalSize - 1, end);
  }
  return { ok: true, start, end, length: end - start + 1 };
}

function buildMobileApkDownloadHeaders(params: {
  filename?: string;
  contentLength: number;
  sha256?: string;
  versionCode?: number;
  lastModified?: string;
}): Record<string, string> {
  const safeFilename = sanitizeRequestedApkFilename(params.filename) || MOBILE_APK_DOWNLOAD_FILENAME;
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

type VoicePrayerKey = 'fajr' | 'zuhr' | 'asr' | 'maghrib' | 'isha';
type VoiceTargetKey = VoicePrayerKey | 'all';
type VoiceFieldKey = 'adhan' | 'jamaat';
type VoiceLanguageStyle = 'hi' | 'hinglish' | 'en';

interface VoicePrayerMeta {
  index: number;
  key: VoicePrayerKey;
  nameEn: string;
  nameHi: string;
  minMinutes: number;
  maxMinutes: number;
  defaultPeriod: 'AM' | 'PM';
}

interface VoiceRawOperation {
  prayer: VoiceTargetKey;
  field: VoiceFieldKey;
  mode: 'set_fixed' | 'shift_minutes';
  time?: string;
  meridiem?: 'AM' | 'PM' | 'unspecified';
  deltaMinutes?: number;
}

interface VoiceProposedChange {
  prayerIndex: number;
  prayerKey: VoicePrayerKey;
  prayerNameEn: string;
  prayerNameHi: string;
  field: VoiceFieldKey;
  oldTime24: string;
  newTime24: string;
  oldTime12: string;
  newTime12: string;
  deltaMinutes: number;
  mode: 'set_fixed' | 'shift_minutes';
}

const VOICE_PRAYER_METAS: readonly VoicePrayerMeta[] = [
  { index: 0, key: 'fajr', nameEn: 'Fajr', nameHi: 'फ़ज्र', minMinutes: 150, maxMinutes: 450, defaultPeriod: 'AM' },
  { index: 1, key: 'zuhr', nameEn: 'Zuhr', nameHi: 'ज़ोहर', minMinutes: 690, maxMinutes: 960, defaultPeriod: 'PM' },
  { index: 2, key: 'asr', nameEn: 'Asr', nameHi: 'अस्र', minMinutes: 870, maxMinutes: 1140, defaultPeriod: 'PM' },
  { index: 3, key: 'maghrib', nameEn: 'Maghrib', nameHi: 'मग़रिब', minMinutes: 990, maxMinutes: 1230, defaultPeriod: 'PM' },
  { index: 4, key: 'isha', nameEn: 'Isha', nameHi: 'इशा', minMinutes: 1080, maxMinutes: 1435, defaultPeriod: 'PM' },
];

function voiceToMin(hhmm: string): number {
  const m = String(hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return NaN;
  const h = Number(m[1]);
  const min = Number(m[2]);
  if (h < 0 || h > 23 || min < 0 || min > 59) return NaN;
  return h * 60 + min;
}

function voiceMinToHHMM(totalMin: number): string {
  const norm = ((Math.round(totalMin) % 1440) + 1440) % 1440;
  return `${String(Math.floor(norm / 60)).padStart(2, '0')}:${String(norm % 60).padStart(2, '0')}`;
}

function voiceFmt12(hhmm: string): string {
  const total = voiceToMin(hhmm);
  if (!Number.isFinite(total)) return hhmm;
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  const period = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${period}`;
}

function normalizePrayerKey(raw: unknown): VoiceTargetKey | null {
  const s = String(raw || '').trim().toLowerCase().replace(/[^a-z\u0900-\u097f]/g, '');
  if (!s) return null;
  if (['all', 'sabhi', 'sab', 'sari', 'saari', 'सभी', 'सब', 'सारी', 'har', 'pancho', 'paanchon'].includes(s)) return 'all';
  if (['fajr', 'fajar', 'fazr', 'fajir', 'subah', 'subh', 'फ़ज्र', 'फज्र', 'फजर', 'फ़जर'].includes(s)) return 'fajr';
  if (['zuhr', 'dhuhr', 'zohar', 'zohr', 'johar', 'duhr', 'duhar', 'dopahar', 'ज़ुहर', 'जुहर', 'ज़ोहर', 'जोहर'].includes(s)) return 'zuhr';
  if (['asr', 'asar', 'ashar', 'asir', 'अस्र', 'असर'].includes(s)) return 'asr';
  if (['maghrib', 'magrib', 'maghreb', 'magreb', 'shaam', 'sham', 'मग़रिब', 'मगरिब', 'मग़रेब'].includes(s)) return 'maghrib';
  if (['isha', 'esha', 'ishaa', 'eshaa', 'raat', 'ईशा', 'इशा', 'इशां'].includes(s)) return 'isha';
  return null;
}

function resolveVoicePrayerTime24(
  rawTime: string | undefined,
  prayerKey: VoicePrayerKey,
  explicitMeridiem: 'AM' | 'PM' | 'unspecified' = 'unspecified'
): { time24: string | null; reason?: string } {
  const meta = VOICE_PRAYER_METAS.find((m) => m.key === prayerKey);
  if (!meta) return { time24: null, reason: 'invalid_prayer' };
  if (!rawTime || typeof rawTime !== 'string') return { time24: null, reason: 'missing_time' };

  const cleaned = rawTime.trim().toUpperCase().replace(/\./g, ':');
  const match = cleaned.match(/^(\d{1,2})(?::(\d{1,2}))?\s*(AM|PM)?$/);
  if (!match) return { time24: null, reason: 'invalid_format' };

  let hour = Number(match[1]);
  const minute = match[2] !== undefined ? Number(match[2]) : 0;
  const embedded = match[3] as 'AM' | 'PM' | undefined;
  const meridiem = embedded || explicitMeridiem || 'unspecified';

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59 || hour < 0 || hour > 23) {
    return { time24: null, reason: 'out_of_range' };
  }

  if (meridiem === 'AM') {
    if (hour > 12) return { time24: null, reason: 'invalid_12h_am' };
    if (hour === 12) hour = 0;
  } else if (meridiem === 'PM') {
    if (hour < 12) hour += 12;
  } else if (hour >= 1 && hour <= 12) {
    if (prayerKey === 'fajr') {
      if (hour === 12) return { time24: null, reason: 'ambiguous_fajr_12' };
    } else if (prayerKey === 'zuhr') {
      if (hour >= 1 && hour <= 4) hour += 12;
    } else if (hour >= 1 && hour <= 11) {
      hour += 12;
    }
  }

  const totalMin = hour * 60 + minute;
  if (totalMin < meta.minMinutes || totalMin > meta.maxMinutes) {
    return { time24: null, reason: 'outside_prayer_window' };
  }
  return { time24: voiceMinToHHMM(totalMin) };
}

function buildProposedPrayerChanges(
  prayers: Array<{ name: string; hindi: string; adhan: string; jamaat: string }>,
  operations: VoiceRawOperation[]
): { changes: VoiceProposedChange[]; errorReason?: string; safetyWarning?: string } {
  if (!Array.isArray(prayers) || prayers.length < 5) {
    return { changes: [], errorReason: 'invalid_prayer_schedule' };
  }
  if (!Array.isArray(operations) || operations.length === 0) {
    return { changes: [], errorReason: 'no_operations' };
  }

  const simulated = prayers.map((p) => ({ ...p }));
  const changeMap = new Map<string, VoiceProposedChange>();

  for (const op of operations) {
    const target = normalizePrayerKey(op.prayer);
    if (!target) return { changes: [], errorReason: 'ambiguous_prayer' };
    if (op.field !== 'adhan' && op.field !== 'jamaat') return { changes: [], errorReason: 'ambiguous_field' };

    const metas = target === 'all' ? VOICE_PRAYER_METAS : VOICE_PRAYER_METAS.filter((m) => m.key === target);
    for (const meta of metas) {
      const originalPrayer = prayers[meta.index];
      const workingPrayer = simulated[meta.index];
      if (!originalPrayer || !workingPrayer) continue;
      const oldTime24 = originalPrayer[op.field];
      const currentWorking24 = workingPrayer[op.field];
      let newTime24 = oldTime24;

      if (op.mode === 'set_fixed') {
        const resolved = resolveVoicePrayerTime24(op.time, meta.key, op.meridiem || 'unspecified');
        if (!resolved.time24) return { changes: [], errorReason: resolved.reason || 'invalid_time' };
        newTime24 = resolved.time24;
      } else if (op.mode === 'shift_minutes') {
        const delta = Math.round(Number(op.deltaMinutes || 0));
        const curMin = voiceToMin(currentWorking24);
        if (!Number.isFinite(curMin)) return { changes: [], errorReason: 'invalid_current_time' };
        if (!Number.isFinite(delta) || delta === 0 || Math.abs(delta) > 120) {
          return { changes: [], errorReason: 'delta_too_large' };
        }
        const shiftedMin = curMin + delta;
        if (shiftedMin < meta.minMinutes || shiftedMin > meta.maxMinutes) {
          return { changes: [], errorReason: 'outside_prayer_window' };
        }
        newTime24 = voiceMinToHHMM(shiftedMin);
      } else {
        return { changes: [], errorReason: 'invalid_mode' };
      }

      workingPrayer[op.field] = newTime24;
      const deltaMinutes = voiceToMin(newTime24) - voiceToMin(oldTime24);
      changeMap.set(`${meta.index}:${op.field}`, {
        prayerIndex: meta.index,
        prayerKey: meta.key,
        prayerNameEn: meta.nameEn,
        prayerNameHi: meta.nameHi,
        field: op.field,
        oldTime24,
        newTime24,
        oldTime12: voiceFmt12(oldTime24),
        newTime12: voiceFmt12(newTime24),
        deltaMinutes,
        mode: op.mode,
      });
    }
  }

  const changes = Array.from(changeMap.values()).filter((c) => c.oldTime24 !== c.newTime24);
  if (changes.length === 0) return { changes: [], errorReason: 'already_at_target_time' };

  const touched = new Set(changes.map((c) => c.prayerIndex));
  let safetyWarning: string | undefined;
  for (const idx of touched) {
    const p = simulated[idx];
    if (voiceToMin(p.jamaat) < voiceToMin(p.adhan)) {
      const meta = VOICE_PRAYER_METAS[idx];
      safetyWarning = `${meta.nameEn} Jama'at (${voiceFmt12(p.jamaat)}) Adhan (${voiceFmt12(p.adhan)}) se pehle ho rahi hai — kripya samay jaanch lein.`;
      break;
    }
  }

  return { changes, safetyWarning };
}

function detectConfirmationIntent(utterance: string): 'confirm' | 'cancel' | 'unknown' {
  const s = String(utterance || '').trim().toLowerCase().replace(/[.,!?।|"'`]/g, '').replace(/\s+/g, ' ');
  if (!s) return 'unknown';

  const cancelExact = new Set([
    'no', 'nahi', 'nahin', 'na', 'mat karo', 'mat', 'cancel', 'radd', 'radd karo', 'rehne do', 'rahne do', 'chhodo', 'chodo', 'stop', 'band karo', 'galat', 'wrong', 'नहीं', 'नही', 'ना', 'मत करो', 'रद्द', 'रद्द करो', 'रहने दो', 'छोड़ो', 'कैंसल', 'गलत',
  ]);
  if (cancelExact.has(s)) return 'cancel';

  const confirmExact = new Set([
    'yes', 'yeah', 'yep', 'ok', 'okay', 'sure', 'confirm', 'apply', 'done', 'haan', 'han', 'ha', 'hanji', 'haanji', 'haan ji', 'han ji', 'ji', 'ji haan', 'ji han', 'theek hai', 'thik hai', 'sahi hai', 'kar do', 'kardo', 'kar dijiye', 'bilkul', 'हाँ', 'हां', 'जी', 'जी हाँ', 'जी हां', 'हाँ जी', 'ठीक है', 'सही है', 'कर दो', 'कर दीजिए', 'बिल्कुल', 'कन्फर्म',
  ]);
  if (confirmExact.has(s)) return 'confirm';

  if (/\b(cancel|radd|nahi|nahin|mat karo|rehne do|rahne do)\b/.test(s) || /(नहीं|मत करो|रद्द|रहने दो|कैंसल)/.test(s)) {
    return 'cancel';
  }
  if (/^(haan|han|ji haan|yes|ok|okay|confirm|theek hai|thik hai|kar do|हाँ|हां|जी हाँ|ठीक है|कर दो)\b/.test(s)) {
    return 'confirm';
  }
  return 'unknown';
}

const FCM_NOTIFICATION_CHANNEL_ID = 'masjid_alerts_v2';
const FCM_MAX_REGISTERED_TOKENS = 500;

interface FcmRegisteredDevice {
  token: string;
  platform: 'web' | 'pwa' | 'android';
  brand: string;
  alertsEnabled: boolean;
  registeredAt: number;
  updatedAt: number;
}

function isValidFcmToken(token: unknown): token is string {
  if (typeof token !== 'string') return false;
  const trimmed = token.trim();
  return trimmed.length >= 32 && trimmed.length <= 512 && /^[A-Za-z0-9:_\-.]+$/.test(trimmed);
}

function sanitizeFcmPlatform(platform: unknown): 'web' | 'pwa' | 'android' {
  const normalized = String(platform || '').trim().toLowerCase();
  if (normalized === 'android') return 'android';
  if (normalized === 'pwa') return 'pwa';
  return 'web';
}

function sanitizeDeviceBrand(brand: unknown): string {
  const cleaned = String(brand || '')
    .replace(/[\r\n\t<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return cleaned.slice(0, 80) || 'Android / Web';
}

function buildFcmV1MessagePayload(input: {
  token: string;
  alertId: string;
  title: string;
  body: string;
  tag?: string;
  url?: string;
}) {
  const token = String(input.token || '').trim();
  const alertId = String(input.alertId || `alert-${Date.now()}`).trim().slice(0, 160);
  const title = String(input.title || 'Jama Masjid Alerts').trim().slice(0, 200);
  const body = String(input.body || '').trim().slice(0, 500);
  const tag = String(input.tag || alertId).trim().slice(0, 128);
  const url =
    typeof input.url === 'string' && input.url.startsWith('/') && !input.url.startsWith('//')
      ? input.url.slice(0, 128)
      : '/?mobile=1';
  return {
    message: {
      token,
      notification: { title, body },
      data: {
        id: alertId,
        title,
        body,
        tag,
        channelId: FCM_NOTIFICATION_CHANNEL_ID,
        url,
        sentAt: String(Date.now()),
      },
      android: {
        priority: 'HIGH' as const,
        ttl: '3600s',
        notification: {
          channel_id: FCM_NOTIFICATION_CHANNEL_ID,
          visibility: 'PUBLIC' as const,
          notification_priority: 'PRIORITY_MAX' as const,
          sound: 'default' as const,
          default_vibrate_timings: true as const,
          tag,
        },
      },
      webpush: {
        headers: { Urgency: 'high' as const, TTL: '3600' },
        notification: {
          title,
          body,
          icon: '/assets/logo.png',
          badge: '/assets/logo.png',
          tag,
          renotify: true as const,
        },
        fcm_options: { link: url },
      },
    },
  };
}

function isPermanentFcmError(statusCode: number, errorBody: string): boolean {
  const upper = String(errorBody || '').toUpperCase();
  if (
    upper.includes('UNREGISTERED') ||
    upper.includes('NOT_FOUND') ||
    upper.includes('SENDER_ID_MISMATCH') ||
    upper.includes('INVALID_ARGUMENT')
  ) {
    return true;
  }
  return statusCode === 404 || statusCode === 410;
}

type AnnouncementAiAction =
  | 'expand'
  | 'polish'
  | 'hindi'
  | 'english'
  | 'bilingual'
  | 'shorten'
  | 'jumuah'
  | 'etiquette';

interface AnnouncementAiRequestPayload {
  action: AnnouncementAiAction;
  draftText?: string;
  topic?: string;
  masjidName?: string;
  jumahAdhan?: string;
  jumahJamaat?: string;
  hijriDate?: string;
  appLanguage?: 'en' | 'hi';
  maxLength?: number;
}

const DEFAULT_ANNOUNCEMENT_MAX_LEN = 400;

function clampSafeTickerText(text: string, maxLen: number = DEFAULT_ANNOUNCEMENT_MAX_LEN): string {
  const limit = Math.max(40, Math.min(400, Math.trunc(maxLen)));
  if (text.length <= limit) return text;
  let cut = limit;
  const prev = text.charCodeAt(cut - 1);
  const cur = text.charCodeAt(cut);
  if (prev >= 0xd800 && prev <= 0xdbff && cur >= 0xdc00 && cur <= 0xdfff) {
    cut -= 1;
  }
  const sliced = text.slice(0, cut);
  const lastSpace = sliced.lastIndexOf(' ');
  if (lastSpace >= Math.floor(limit * 0.72)) {
    return sliced.slice(0, lastSpace).trimEnd();
  }
  return sliced.trimEnd();
}

function sanitizeAiAnnouncementOutput(
  rawText: string,
  maxLen: number = DEFAULT_ANNOUNCEMENT_MAX_LEN
): string {
  if (!rawText || typeof rawText !== 'string') return '';
  let cleaned = rawText
    .replace(/```(?:json|text|markdown)?/gi, '')
    .replace(/```/g, '')
    .trim();
  if (
    (cleaned.startsWith('"') && cleaned.endsWith('"')) ||
    (cleaned.startsWith("'") && cleaned.endsWith("'")) ||
    (cleaned.startsWith('“') && cleaned.endsWith('”'))
  ) {
    cleaned = cleaned.slice(1, -1).trim();
  }
  cleaned = cleaned
    .replace(/^\s*#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/__(.*?)__/g, '$1')
    .replace(/`([^`]*)`/g, '$1')
    .replace(/^\s*[-*•]\s+/gm, '')
    .trim();
  cleaned = cleaned
    .split(/\r?\n+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .join(' | ')
    .replace(/\s{2,}/g, ' ')
    .replace(/\|\s*\|/g, '|')
    .trim();
  return clampSafeTickerText(cleaned, maxLen);
}

function normalizeAiVariants(
  rawVariants: unknown,
  primary: string,
  maxLen: number = DEFAULT_ANNOUNCEMENT_MAX_LEN
): string[] {
  if (!Array.isArray(rawVariants)) return [];
  const seen = new Set<string>();
  if (primary) seen.add(primary.toLowerCase());
  const out: string[] = [];
  for (const item of rawVariants) {
    if (typeof item !== 'string') continue;
    const clean = sanitizeAiAnnouncementOutput(item, maxLen);
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(clean);
    if (out.length >= 2) break;
  }
  return out;
}

function isValidAnnouncementAiAction(action: unknown): action is AnnouncementAiAction {
  return (
    action === 'expand' ||
    action === 'polish' ||
    action === 'hindi' ||
    action === 'english' ||
    action === 'bilingual' ||
    action === 'shorten' ||
    action === 'jumuah' ||
    action === 'etiquette'
  );
}

function buildAnnouncementAiPrompt(payload: AnnouncementAiRequestPayload): {
  systemInstruction: string;
  userPrompt: string;
} {
  const maxLen = Math.max(80, Math.min(400, Math.trunc(payload.maxLength || 320)));
  const draft = (payload.draftText || '').trim().slice(0, 400);
  const topic = (payload.topic || '').trim().slice(0, 240);
  const masjidName = (payload.masjidName || 'Jama Masjid').trim();
  const jumahAdhan = (payload.jumahAdhan || '12:45').trim();
  const jumahJamaat = (payload.jumahJamaat || '13:15').trim();
  const hijriDate = (payload.hijriDate || '').trim();
  const preferredLang = payload.appLanguage === 'hi' ? 'Hindi (Devanagari)' : 'English';

  const systemInstruction = [
    `You are the official Masjid Announcement Writer for "${masjidName}".`,
    'Generate polite, clear, respectful scrolling ticker notices for a Masjid digital display screen and mobile congregation alerts.',
    `Rules:
1. Plain text ONLY. Never use markdown (**bold**, *italics*, # headings, bullets, code blocks) or outer quotation marks.
2. Keep each announcement concise and ticker-friendly (ideally 1-3 short sentences, strictly under ${maxLen} characters). Separate multiple sentences cleanly with standard sentence punctuation (। or .) or " | " so each sentence is easy to edit individually.
3. Preserve exact numbers, dates, Rupee (₹) amounts, and prayer times from the user input without inventing fake amounts or dates.
4. For Hindi text, use natural, respectful Hindustani/Hindi in crisp Devanagari script (e.g., नमाज़ी हज़रात से गुज़ारिश है, अज़ान, जमात, सफ़ सीधी करें).
5. Return valid JSON matching the schema: { "announcement": string, "variants": string[] } where "variants" has 2 concise alternative phrasings.`,
  ].join('\n');

  const contextLines = [
    `Masjid: ${masjidName}`,
    `Preferred default language: ${preferredLang}`,
    `Jumu'ah Adhan: ${jumahAdhan}, Jumu'ah Jamaat: ${jumahJamaat}`,
    hijriDate ? `Hijri Date: ${hijriDate}` : '',
    topic ? `Topic / Keywords: "${topic}"` : '',
    draft ? `Current Announcement Draft: "${draft}"` : 'Current Announcement Draft: (empty)',
  ]
    .filter(Boolean)
    .join('\n');

  let taskInstruction = '';
  switch (payload.action) {
    case 'polish':
      taskInstruction =
        'Fix grammar, spelling, clarity, and respectful Masjid tone in the current draft (or topic if draft is empty). Keep the same language as the draft (Hindi, English, or mixed Hinglish converted into clean Hindi/English).';
      break;
    case 'hindi':
      taskInstruction =
        'Translate or rewrite the current draft/topic into clear, natural, respectful Hindi (Devanagari) suitable for a Masjid TV ticker.';
      break;
    case 'english':
      taskInstruction =
        'Translate or rewrite the current draft/topic into clear, polite, concise English suitable for a Masjid TV ticker.';
      break;
    case 'bilingual':
      taskInstruction =
        'Write a crisp bilingual announcement combining a short Hindi (Devanagari) sentence and its short English equivalent separated by " | ", staying strictly under the character limit.';
      break;
    case 'shorten':
      taskInstruction =
        'Condense the current draft so it stays under 180 characters and scrolls quickly on the Masjid TV ticker while keeping every key fact, time, and figure intact.';
      break;
    case 'jumuah':
      taskInstruction = `Write a respectful Jumu'ah announcement reminding worshippers to arrive early for Khutbah, including Jumu'ah Adhan (${jumahAdhan}) and Jamaat (${jumahJamaat}), in ${preferredLang}.`;
      break;
    case 'etiquette':
      taskInstruction = `Write a polite Masjid etiquette reminder (mobile silent, straight rows/saf, cleanliness, wudu/shoe rack etiquette) in ${preferredLang}.`;
      break;
    case 'expand':
    default:
      taskInstruction = topic || draft
        ? `Expand the provided short keywords or rough note into a complete, polite Masjid announcement in ${preferredLang} (or match the note's language if clearly Hindi/Hinglish).`
        : `Write a helpful, welcoming daily Masjid announcement in ${preferredLang}.`;
      break;
  }

  return {
    systemInstruction,
    userPrompt: `${contextLines}\n\nTask: ${taskInstruction}`,
  };
}

function formatGeminiErrorMessage(err: unknown): {
  status: number;
  code: string;
  message: string;
} {
  const anyErr = err as { status?: number; code?: number | string; message?: string } | null;
  const rawMsg = String(anyErr?.message || err || 'Unknown AI error');
  const lower = rawMsg.toLowerCase();
  const numericStatus = Number(anyErr?.status || anyErr?.code || 0);

  if (numericStatus === 403 || lower.includes('permission_denied') || lower.includes('403')) {
    return {
      status: 403,
      code: 'PERMISSION_DENIED',
      message: 'Gemini API permission denied (403). Please verify your API key in Settings > Secrets.',
    };
  }
  if (lower.includes('api_key_invalid') || lower.includes('api key not valid')) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'Invalid Gemini API key or request (400). Please check your API key in Settings > Secrets.',
    };
  }
  if (numericStatus === 400) {
    return {
      status: 400,
      code: 'BAD_REQUEST',
      message: rawMsg.slice(0, 260),
    };
  }
  if (numericStatus === 503 || lower.includes('unavailable') || lower.includes('high demand') || lower.includes('overloaded')) {
    return {
      status: 503,
      code: 'MODEL_UNAVAILABLE',
      message: 'AI service is experiencing high demand. Please try again in a moment.',
    };
  }
  if (numericStatus === 429 || lower.includes('resource_exhausted') || lower.includes('quota') || lower.includes('429')) {
    return {
      status: 429,
      code: 'RESOURCE_EXHAUSTED',
      message: 'Gemini API quota or rate limit reached (429). Please wait a moment or check Settings > Secrets.',
    };
  }
  if (numericStatus === 404 || lower.includes('not_found') || lower.includes('is not found')) {
    return {
      status: 404,
      code: 'NOT_FOUND',
      message: 'Configured Gemini model was not found (404). Please verify active model configuration.',
    };
  }
  return {
    status: 502,
    code: 'AI_REQUEST_FAILED',
    message: rawMsg.length > 180 ? `${rawMsg.slice(0, 177)}...` : rawMsg,
  };
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const envPort = Number(process.env.PORT);
  const nginxPort = Number(process.env.NGINX_PORT);
  const defaultAppPort = Number(process.env.DEFAULT_APP_PORT) || 3000;
  const PORT =
    envPort > 0 && !(nginxPort > 0 && envPort === nginxPort)
      ? envPort
      : defaultAppPort;

  // Health check endpoints registered first for instant Cloud Run startup and liveness probes
  app.get(['/healthz', '/_ah/health'], (_req, res) => {
    res.status(200).send('OK');
  });

  const defaultJsonParser = express.json({ limit: '1mb' });
  app.use((req, res, next) => {
    if (req.path === '/api/presentations') {
      next();
      return;
    }
    defaultJsonParser(req, res, next);
  });

  // Hardened CORS middleware allowing authorized web portals and Android file:// WebView APKs
  const isAllowedApiOrigin = (origin: string): boolean => {
    if (!origin || origin === 'null') return true; // Android file:// WebView or non-browser client
    try {
      const parsed = new URL(origin);
      const host = parsed.hostname.toLowerCase();
      if (host === 'localhost' || host === '127.0.0.1') return true;
      if (
        parsed.protocol === 'https:' &&
        (host.endsWith('.run.app') ||
          host.endsWith('.firebaseapp.com') ||
          host.endsWith('.web.app') ||
          host.endsWith('.netlify.app') ||
          host.endsWith('.github.io') ||
          host.endsWith('.vercel.app') ||
          host.endsWith('.pages.dev'))
      ) {
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  app.use('/api', (req, res, next) => {
    const reqOrigin = typeof req.headers.origin === 'string' ? req.headers.origin.trim() : '';
    const isReadOnlyMethod = req.method === 'GET' || req.method === 'HEAD';
    if (reqOrigin && isAllowedApiOrigin(reqOrigin)) {
      res.setHeader('Access-Control-Allow-Origin', reqOrigin);
      res.setHeader('Vary', 'Origin');
    } else if (isReadOnlyMethod && !reqOrigin) {
      res.setHeader('Access-Control-Allow-Origin', '*');
    }
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Masjid-Access-Key');
    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  // Presentation Mode slide deck & raster asset persistence routes (self-contained, hardened)
  const registerPresentationRoutes = (expressApp: express.Express, dataDir: string) => {
    const MAX_SLIDES = 60;
    const MAX_SINGLE_ASSET_BYTES = 6 * 1024 * 1024;
    const SAFE_RASTER_MIME_BY_EXT: Record<string, string> = {
      png: 'image/png',
      jpg: 'image/jpeg',
      webp: 'image/webp',
      gif: 'image/gif',
    };
    const RESOLVED_DATA_DIR = path.resolve(dataDir);
    const ASSETS_DIR = path.resolve(RESOLVED_DATA_DIR, 'presentation-assets');
    const PRESENTATION_JSON_PATH = path.resolve(RESOLVED_DATA_DIR, 'presentations.json');

    const ensureDirs = async () => {
      await fs.promises.mkdir(ASSETS_DIR, { recursive: true });
    };

    const safeAssetName = (rawId: string, ext: string): string => {
      const clean = rawId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 72) || `slide_${Date.now()}`;
      return `${clean}.${ext}`;
    };

    const resolveConfinedAssetPath = (rawFilename: string) => {
      const filename = path.basename(String(rawFilename || ''));
      if (!filename || !/^[a-zA-Z0-9_-]+\.(png|jpg|webp|gif)$/i.test(filename)) {
        return null;
      }
      const ext = filename.split('.').pop()?.toLowerCase() || '';
      const contentType = SAFE_RASTER_MIME_BY_EXT[ext];
      if (!contentType) return null;
      const fullPath = path.resolve(ASSETS_DIR, filename);
      if (!fullPath.startsWith(`${ASSETS_DIR}${path.sep}`)) {
        return null;
      }
      return { filename, fullPath, contentType };
    };

    const persistInlineSlidesToAssets = async (presConfig: Record<string, unknown>) => {
      await ensureDirs();
      const rawSlides = Array.isArray(presConfig.slides) ? presConfig.slides.slice(0, MAX_SLIDES) : [];
      const keepFiles = new Set<string>();
      const updatedSlides = [];

      for (let i = 0; i < rawSlides.length; i++) {
        const item = rawSlides[i] as Record<string, unknown>;
        if (!item || typeof item !== 'object') continue;
        let url = typeof item.imageDataUrl === 'string' ? item.imageDataUrl.trim() : '';
        // Strictly allow safe raster image formats only (blocks inline SVG XSS)
        const match = url.match(/^data:image\/(png|jpeg|jpg|webp|gif);base64,([A-Za-z0-9+/=\s]+)$/i);
        if (match) {
          const rawExt = match[1].toLowerCase();
          const ext = rawExt === 'jpeg' ? 'jpg' : rawExt;
          const decoded = Buffer.from(match[2], 'base64');
          if (decoded.length === 0 || decoded.length > MAX_SINGLE_ASSET_BYTES) {
            continue;
          }
          const filename = safeAssetName(`${String(item.id || `slide_${i}`)}_${Date.now()}_${i}`, ext);
          const confined = resolveConfinedAssetPath(filename);
          if (!confined) continue;
          await fs.promises.writeFile(confined.fullPath, decoded);
          url = `/api/presentations/assets/${confined.filename}`;
          keepFiles.add(confined.filename);
        } else if (url.startsWith('/api/presentations/assets/') || /\/api\/presentations\/assets\/[a-zA-Z0-9_-]+\.(png|jpg|webp|gif)$/i.test(url)) {
          const assetMarker = '/api/presentations/assets/';
          const markerIdx = url.lastIndexOf(assetMarker);
          const rawAssetName = markerIdx >= 0 ? url.slice(markerIdx + assetMarker.length) : '';
          const existingRef = resolveConfinedAssetPath(rawAssetName);
          if (!existingRef) continue;
          url = `/api/presentations/assets/${existingRef.filename}`;
          keepFiles.add(existingRef.filename);
        } else {
          continue;
        }
        updatedSlides.push({ ...item, imageDataUrl: url });
      }

      try {
        const entries = await fs.promises.readdir(ASSETS_DIR);
        await Promise.all(
          entries
            .filter((name) => !keepFiles.has(name))
            .map((name) => {
              const target = resolveConfinedAssetPath(name);
              return target ? fs.promises.unlink(target.fullPath).catch(() => undefined) : Promise.resolve();
            })
        );
      } catch {
        // ignore cleanup errors
      }

      return { ...presConfig, slides: updatedSlides };
    };

    expressApp.get('/api/presentations/assets/:filename', async (req, res) => {
      const resolved = resolveConfinedAssetPath(String(req.params.filename || ''));
      if (!resolved) {
        res.status(400).json({ error: 'Invalid asset filename' });
        return;
      }
      try {
        await fs.promises.access(resolved.fullPath);
        res.setHeader('Content-Type', resolved.contentType);
        res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
        res.sendFile(resolved.fullPath);
      } catch {
        res.status(404).json({ error: 'Asset not found' });
      }
    });

    expressApp.get('/api/presentations', async (_req, res) => {
      try {
        const raw = await fs.promises.readFile(PRESENTATION_JSON_PATH, 'utf8');
        res.json({ config: JSON.parse(raw) });
      } catch {
        res.json({ config: null });
      }
    });

    expressApp.put('/api/presentations', express.json({ limit: '25mb' }), async (req, res) => {
      try {
        const verified = await verifyFirebaseBearerToken(req);
        const accessKeyHeader = typeof req.headers['x-masjid-access-key'] === 'string' ? req.headers['x-masjid-access-key'].trim() : '';
        let authorized = false;
        if (verified && verified.emailVerified) {
          if (verified.email === SERVER_SUPER_ADMIN_EMAIL) {
            authorized = true;
          } else {
            authorized = await verifyMasjidCoAdminInFirestore(DEFAULT_SERVER_MASJID_ID, verified);
          }
        }
        if (!authorized && accessKeyHeader) {
          const keyCheck = await verifyMasjidAccessKeyInFirestore(DEFAULT_SERVER_MASJID_ID, accessKeyHeader, req.ip || 'unknown');
          if (keyCheck.ok) authorized = true;
        }
        if (!authorized && verifyMasjidMasterPinHeader(req, defaultMasjidState)) {
          authorized = true;
        }
        if (!authorized) {
          res.status(verified ? 403 : 401).json({
            error: 'Authentication required. Enter Master Password (1995) or sign in with an authorized account.',
          });
          return;
        }
        const body = req.body as { config?: Record<string, unknown> } | Record<string, unknown>;
        const rawConfig =
          body && typeof body === 'object' && 'config' in body && body.config && typeof body.config === 'object'
            ? (body.config as Record<string, unknown>)
            : (body as Record<string, unknown>);
        if (!rawConfig || typeof rawConfig !== 'object' || Array.isArray(rawConfig)) {
          res.status(400).json({ error: 'Invalid presentation configuration payload' });
          return;
        }
        const persisted = await persistInlineSlidesToAssets(rawConfig);
        await ensureDirs();
        await fs.promises.writeFile(PRESENTATION_JSON_PATH, JSON.stringify(persisted, null, 2), 'utf8');
        res.json({ ok: true, config: persisted });
      } catch (err) {
        console.error('Failed to persist presentation config:', err);
        res.status(500).json({ error: 'Failed to save presentation deck on server' });
      }
    });
  };

  const SERVER_SUPER_ADMIN_EMAIL = 'egsk2026@gmail.com';
  const FIREBASE_PROJECT_ID = 'static-phosphene-3wpgt';
  const FIREBASE_DB_ID = 'ai-studio-masjidtvandroidt-199c8415-9d40-4401-8f32-2d003332d71e';
  const FIREBASE_WEB_API_KEY = 'AIzaSyB5zKv4OqlQ8OeZMEel1prC6ltL6SvClQc';
  const FIREBASE_AUTH_LOOKUP_URL = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${FIREBASE_WEB_API_KEY}`;

  interface VerifiedFirebaseUser {
    uid: string;
    email: string;
    emailVerified: boolean;
    displayName: string;
    photoURL: string;
    rawToken: string;
  }

  const verifiedTokenCache = new Map<string, { user: VerifiedFirebaseUser; expiresAt: number }>();

  async function verifyFirebaseBearerToken(req: express.Request): Promise<VerifiedFirebaseUser | null> {
    const header = typeof req.headers.authorization === 'string' ? req.headers.authorization.trim() : '';
    if (!header.toLowerCase().startsWith('bearer ')) return null;
    const rawToken = header.slice(7).trim();
    if (!rawToken || rawToken.length < 20 || rawToken.length > 8192) return null;

    const cacheKey = crypto.createHash('sha256').update(rawToken).digest('hex');
    const cached = verifiedTokenCache.get(cacheKey);
    const now = Date.now();
    if (cached && cached.expiresAt > now) {
      return cached.user;
    }

    try {
      const lookupRes = await fetch(FIREBASE_AUTH_LOOKUP_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken: rawToken }),
      });
      if (!lookupRes.ok) return null;
      const data = (await lookupRes.json()) as {
        users?: Array<{
          localId?: string;
          email?: string;
          emailVerified?: boolean;
          displayName?: string;
          photoUrl?: string;
          disabled?: boolean;
        }>;
      };
      const account = data?.users?.[0];
      if (!account || !account.localId || account.disabled) return null;
      const verified: VerifiedFirebaseUser = {
        uid: String(account.localId),
        email: String(account.email || '').trim().toLowerCase(),
        emailVerified: Boolean(account.emailVerified),
        displayName: String(account.displayName || '').trim().slice(0, 80),
        photoURL: String(account.photoUrl || '').trim().slice(0, 400),
        rawToken,
      };
      if (verifiedTokenCache.size >= 200) {
        const firstKey = verifiedTokenCache.keys().next().value;
        if (firstKey) verifiedTokenCache.delete(firstKey);
      }
      verifiedTokenCache.set(cacheKey, { user: verified, expiresAt: now + 60 * 1000 });
      return verified;
    } catch {
      return null;
    }
  }

  registerPresentationRoutes(app, path.join(os.tmpdir(), 'masjid-presentation-data'));

  // Persistent + in-memory Multi-Masjid Settings store for Mobile <-> TV live synchronization
  const DEFAULT_SERVER_MASJID_ID = 'default';
  const MAX_ACTIVE_MASJID_STATES = 120;
  const customConfigDir = path.join(os.tmpdir(), 'masjid-cloud-configs');
  const defaultConfigFilePath = path.join(os.tmpdir(), 'masjid-cloud-config.json');

  function normalizeServerMasjidId(raw?: unknown): string {
    if (typeof raw !== 'string') return DEFAULT_SERVER_MASJID_ID;
    const trimmed = raw.trim();
    return trimmed.length >= 1 && trimmed.length <= 64 && /^[a-zA-Z0-9_-]+$/.test(trimmed)
      ? trimmed
      : DEFAULT_SERVER_MASJID_ID;
  }

  function resolveServerMasjidFilePath(masjidId: string): string {
    const safeId = normalizeServerMasjidId(masjidId);
    if (safeId === DEFAULT_SERVER_MASJID_ID) {
      return defaultConfigFilePath;
    }
    const resolvedDir = path.resolve(customConfigDir);
    const candidate = path.resolve(resolvedDir, `${safeId}.json`);
    if (!candidate.startsWith(`${resolvedDir}${path.sep}`)) {
      return defaultConfigFilePath;
    }
    return candidate;
  }

  function readMasjidConfigFromDisk(masjidId: string): Record<string, any> | null {
    try {
      const fp = resolveServerMasjidFilePath(masjidId);
      if (fs.existsSync(fp)) {
        const parsed = JSON.parse(fs.readFileSync(fp, 'utf-8'));
        if (parsed && typeof parsed === 'object') return parsed;
      }
    } catch {
      // ignore corrupt temp cache
    }
    return null;
  }

  function writeMasjidConfigToDisk(masjidId: string, payload: Record<string, any>): void {
    try {
      const safeId = normalizeServerMasjidId(masjidId);
      if (safeId !== DEFAULT_SERVER_MASJID_ID) {
        fs.mkdirSync(customConfigDir, { recursive: true });
      }
      const fp = resolveServerMasjidFilePath(safeId);
      fs.writeFileSync(fp, JSON.stringify(payload, null, 2), 'utf-8');
    } catch {
      // Ignore write error if read-only fs
    }
  }

  const getFirestoreDocUrlForMasjid = (masjidId: string) =>
    `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${encodeURIComponent(
      normalizeServerMasjidId(masjidId)
    )}?key=${FIREBASE_WEB_API_KEY}`;
  const FIRESTORE_DOC_URL = getFirestoreDocUrlForMasjid(DEFAULT_SERVER_MASJID_ID);

  async function fetchMasjidOwnerIdFromFirestore(masjidId: string): Promise<string | null> {
    try {
      const res = await fetch(getFirestoreDocUrlForMasjid(masjidId), { cache: 'no-store' });
      if (!res.ok) return null;
      const doc = (await res.json()) as any;
      const ownerId = doc?.fields?.ownerId?.stringValue;
      return typeof ownerId === 'string' && ownerId.trim() ? ownerId.trim() : null;
    } catch {
      return null;
    }
  }

  const SERVER_ACCESS_KEY_REGEX = /^MSJ-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;
  const accessKeyRateLimits = new Map<string, { fails: number; resetAt: number }>();
  const accessKeyVerifyCache = new Map<
    string,
    { ok: boolean; label: string; keyPreview: string; expiresAt: number }
  >();

  function serverEmailToCoAdminKey(email: string): string | null {
    const clean = String(email || '').trim().toLowerCase();
    if (!clean || clean.length < 5 || clean.length > 96 || !clean.includes('@')) return null;
    const encoded = clean
      .replace(/@/g, '_at_')
      .replace(/\./g, '_dot_')
      .replace(/\+/g, '_plus_');
    return /^[a-zA-Z0-9_-]{3,128}$/.test(encoded) ? encoded : null;
  }

  function serverNormalizeAccessKey(raw: string): string {
    const stripped = String(raw || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (stripped.length === 19 && stripped.startsWith('MSJ')) {
      const body = stripped.slice(3);
      return `MSJ-${body.slice(0, 4)}-${body.slice(4, 8)}-${body.slice(8, 12)}-${body.slice(12, 16)}`;
    }
    return String(raw || '').trim().toUpperCase().replace(/\s+/g, '');
  }

  async function verifyMasjidCoAdminInFirestore(
    masjidId: string,
    verified: VerifiedFirebaseUser
  ): Promise<boolean> {
    if (!verified.emailVerified) return false;
    const emailKey = serverEmailToCoAdminKey(verified.email);
    if (!emailKey) return false;
    const safeId = normalizeServerMasjidId(masjidId);
    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${encodeURIComponent(
      safeId
    )}/co_admins/${encodeURIComponent(emailKey)}?key=${FIREBASE_WEB_API_KEY}`;
    try {
      const res = await fetch(url, {
        cache: 'no-store',
        headers: { Authorization: `Bearer ${verified.rawToken}` },
      });
      if (!res.ok) return false;
      const doc = (await res.json()) as any;
      const docMasjid = doc?.fields?.masjidId?.stringValue;
      const docKey = doc?.fields?.emailKey?.stringValue;
      return docMasjid === safeId && docKey === emailKey;
    } catch {
      return false;
    }
  }

  async function verifyMasjidAccessKeyInFirestore(
    masjidId: string,
    rawKey: string,
    clientIp: string
  ): Promise<{ ok: boolean; label: string; keyPreview: string; rateLimited?: boolean }> {
    const now = Date.now();
    const ipKey = String(clientIp || 'unknown').slice(0, 64);
    const rl = accessKeyRateLimits.get(ipKey);
    if (rl && rl.resetAt > now && rl.fails >= 20) {
      return { ok: false, label: '', keyPreview: '', rateLimited: true };
    }
    if (rl && rl.resetAt <= now) {
      accessKeyRateLimits.delete(ipKey);
    }

    const recordFailure = () => {
      const cur = accessKeyRateLimits.get(ipKey);
      if (!cur || cur.resetAt <= now) {
        if (accessKeyRateLimits.size >= 500) {
          const oldest = accessKeyRateLimits.keys().next().value;
          if (oldest) accessKeyRateLimits.delete(oldest);
        }
        accessKeyRateLimits.set(ipKey, { fails: 1, resetAt: now + 10 * 60 * 1000 });
      } else {
        cur.fails += 1;
      }
    };

    const normalized = serverNormalizeAccessKey(rawKey);
    if (!SERVER_ACCESS_KEY_REGEX.test(normalized)) {
      recordFailure();
      return { ok: false, label: '', keyPreview: '' };
    }

    const safeId = normalizeServerMasjidId(masjidId);
    const keyHash = crypto.createHash('sha256').update(normalized).digest('hex');
    const cacheKey = `${safeId}:${keyHash}`;
    const cached = accessKeyVerifyCache.get(cacheKey);
    if (cached && cached.expiresAt > now) {
      if (!cached.ok) recordFailure();
      return { ok: cached.ok, label: cached.label, keyPreview: cached.keyPreview };
    }

    const url = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${encodeURIComponent(
      safeId
    )}/access_keys/${encodeURIComponent(keyHash)}?key=${FIREBASE_WEB_API_KEY}`;
    try {
      const res = await fetch(url, { cache: 'no-store' });
      if (!res.ok) {
        recordFailure();
        return { ok: false, label: '', keyPreview: '' };
      }
      const doc = (await res.json()) as any;
      const fields = doc?.fields;
      const isActive = fields?.active?.booleanValue === true;
      const docMasjid = fields?.masjidId?.stringValue;
      const docHash = fields?.keyHash?.stringValue;
      const label = String(fields?.label?.stringValue || 'Delegated Admin').slice(0, 80);
      const keyPreview = String(fields?.keyPreview?.stringValue || '').slice(0, 40);
      const ok = isActive && docMasjid === safeId && docHash === keyHash;
      if (accessKeyVerifyCache.size >= 200) {
        const first = accessKeyVerifyCache.keys().next().value;
        if (first) accessKeyVerifyCache.delete(first);
      }
      accessKeyVerifyCache.set(cacheKey, {
        ok,
        label,
        keyPreview,
        expiresAt: now + 20 * 1000,
      });
      if (!ok) recordFailure();
      return { ok, label, keyPreview };
    } catch {
      return { ok: false, label: '', keyPreview: '' };
    }
  }

  interface MasjidServerState {
    masjidId: string;
    config: Record<string, any> | null;
    sseClients: Set<express.Response>;
    lastFirestoreFetchMs: number;
    lastFirestoreUpdateTimeMs: number;
    lastSeenFirestoreUpdateTimeIso: string;
    lastLocalPostAtMs: number;
    lastSeenNotice: string | null;
    lastSeenPrayers: Record<string, ServerPrayerSnap> | null;
    latestNoticeAlert: { id: string; title: string; body: string; createdAt: number } | null;
    latestTimeChangeAlert: { id: string; title: string; body: string; createdAt: number } | null;
    lastAccessedAt: number;
  }

  const masjidStates = new Map<string, MasjidServerState>();
  let firestoreBackoffUntilMs = 0;
  let pendingTestAlert: { id: string; title: string; body: string; readyAt: number; expiresAt: number } | null = null;
  let nativeAlertsEnabled = true;

  function getMasjidState(rawMasjidId?: unknown): MasjidServerState {
    const safeId = normalizeServerMasjidId(rawMasjidId);
    const existing = masjidStates.get(safeId);
    if (existing) {
      existing.lastAccessedAt = Date.now();
      return existing;
    }
    if (masjidStates.size >= MAX_ACTIVE_MASJID_STATES) {
      let evictKey: string | null = null;
      let oldestAccess = Infinity;
      for (const [k, st] of masjidStates.entries()) {
        if (k === DEFAULT_SERVER_MASJID_ID || st.sseClients.size > 0) continue;
        if (st.lastAccessedAt < oldestAccess) {
          oldestAccess = st.lastAccessedAt;
          evictKey = k;
        }
      }
      if (evictKey) masjidStates.delete(evictKey);
    }
    const created: MasjidServerState = {
      masjidId: safeId,
      config: readMasjidConfigFromDisk(safeId),
      sseClients: new Set<express.Response>(),
      lastFirestoreFetchMs: 0,
      lastFirestoreUpdateTimeMs: 0,
      lastSeenFirestoreUpdateTimeIso: '',
      lastLocalPostAtMs: 0,
      lastSeenNotice: null,
      lastSeenPrayers: null,
      latestNoticeAlert: null,
      latestTimeChangeAlert: null,
      lastAccessedAt: Date.now(),
    };
    masjidStates.set(safeId, created);
    return created;
  }

  const defaultMasjidState = getMasjidState(DEFAULT_SERVER_MASJID_ID);

  function toFirestoreValueServer(val: any): Record<string, any> {
    if (val === null || val === undefined) return { nullValue: null };
    if (typeof val === 'boolean') return { booleanValue: val };
    if (typeof val === 'number') {
      return Number.isInteger(val) ? { integerValue: String(val) } : { doubleValue: val };
    }
    if (typeof val === 'string') return { stringValue: val };
    if (Array.isArray(val)) return { arrayValue: { values: val.map(toFirestoreValueServer) } };
    if (typeof val === 'object') {
      const fields: Record<string, any> = {};
      for (const [k, v] of Object.entries(val)) {
        if (v !== undefined) fields[k] = toFirestoreValueServer(v);
      }
      return { mapValue: { fields } };
    }
    return { stringValue: String(val) };
  }

  function fromFirestoreValueServer(v: any): any {
    if (!v || typeof v !== 'object') return undefined;
    if ('nullValue' in v) return null;
    if ('booleanValue' in v) return Boolean(v.booleanValue);
    if ('integerValue' in v) return Number(v.integerValue);
    if ('doubleValue' in v) return Number(v.doubleValue);
    if ('stringValue' in v) return String(v.stringValue);
    if ('timestampValue' in v) return String(v.timestampValue);
    if ('arrayValue' in v) {
      const arr = v.arrayValue?.values || [];
      return arr.map(fromFirestoreValueServer);
    }
    if ('mapValue' in v) {
      const fields = v.mapValue?.fields || {};
      const out: Record<string, any> = {};
      for (const k of Object.keys(fields)) {
        out[k] = fromFirestoreValueServer(fields[k]);
      }
      return out;
    }
    return undefined;
  }

  function minTo12Server(m: number): string {
    const norm = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(norm / 60);
    const mm = norm % 60;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${String(h12).padStart(2, '0')}:${String(mm).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`;
  }

  function minTo24Server(m: number): string {
    const norm = ((m % 1440) + 1440) % 1440;
    const h = Math.floor(norm / 60);
    const mm = norm % 60;
    return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }

  interface ServerPrayerSnap {
    t: number;
    j: number;
    auto?: boolean;
    off?: number;
    jo?: number;
    ssOff?: number;
  }

  // Per-masjid prayer/notice tracking lives inside MasjidServerState.

  function extractPrayersMapServer(rawCfg: any): Record<string, ServerPrayerSnap> | null {
    if (!rawCfg || !rawCfg.pr || typeof rawCfg.pr !== 'object') return null;
    const out: Record<string, ServerPrayerSnap> = {};
    for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha']) {
      const p = rawCfg.pr[k];
      if (p && p.t !== undefined && p.j !== undefined) {
        out[k] = {
          t: ((Number(p.t) % 1440) + 1440) % 1440,
          j: ((Number(p.j) % 1440) + 1440) % 1440,
          auto: k === 'maghrib' ? Boolean(p.auto !== 0 && p.auto !== false) : undefined,
          off: p.off !== undefined ? Number(p.off) : undefined,
          jo: p.jo !== undefined ? Number(p.jo) : undefined,
          ssOff: rawCfg.loc ? Number(rawCfg.loc.sunsetOffsetMin ?? 2) : 2,
        };
      }
    }
    if (rawCfg.jumuah && rawCfg.jumuah.t !== undefined && rawCfg.jumuah.j !== undefined) {
      out.jumuah = {
        t: ((Number(rawCfg.jumuah.t) % 1440) + 1440) % 1440,
        j: ((Number(rawCfg.jumuah.j) % 1440) + 1440) % 1440,
      };
    }
    return Object.keys(out).length > 0 ? out : null;
  }

  let lastPublishedAlertId = '';
  const FIRESTORE_COMMIT_URL = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents:commit?key=${FIREBASE_WEB_API_KEY}`;
  const FIRESTORE_DOC_NAME = `projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/default`;
  const SERVER_MUTABLE_FIRESTORE_FIELDS = [
    'masjidName',
    'masjidSub',
    'masjidAddr',
    'annText',
    'annOn',
    'mobilePin',
    'payload',
  ];

  function verifyMasjidMasterPinHeader(req: express.Request, state: MasjidServerState): boolean {
    if (state.masjidId !== DEFAULT_SERVER_MASJID_ID) return false;
    const rawPin = typeof req.headers['x-masjid-pin'] === 'string' ? req.headers['x-masjid-pin'].trim() : '';
    if (!/^\d{4}$/.test(rawPin)) return false;
    if (rawPin === '1234' || rawPin === '7860') return false;
    if (rawPin === '1995') return true;
    const configuredPin = typeof state.config?.pin === 'string' ? state.config.pin.trim() : '';
    return (
      /^\d{4}$/.test(configuredPin) &&
      configuredPin !== '1234' &&
      configuredPin !== '7860' &&
      rawPin === configuredPin
    );
  }

  async function pushConfigFromServerToFirestore(
    rawPayload: Record<string, any>,
    bearerToken?: string,
    masjidId: string = DEFAULT_SERVER_MASJID_ID
  ): Promise<boolean> {
    const now = Date.now();
    const safeId = normalizeServerMasjidId(masjidId);
    if (now < firestoreBackoffUntilMs || (!bearerToken && safeId !== DEFAULT_SERVER_MASJID_ID)) return false;
    const docName = `projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${safeId}`;
    try {
      const src = rawPayload.rawSchema && typeof rawPayload.rawSchema === 'object' ? rawPayload.rawSchema : rawPayload;
      if (!src || (!src.pr && !src.masjid)) return false;
      const cleanPin =
        typeof src.pin === 'string' &&
        /^\d{4}$/.test(src.pin) &&
        src.pin !== '1234' &&
        src.pin !== '7860'
          ? src.pin
          : '1995';
      const sanitizedPayload: Record<string, any> = {
        masjid: src.masjid,
        pr: src.pr,
        jumuah: src.jumuah,
        sp: src.sp,
        ram: src.ram,
        cd: src.cd,
        loc: src.loc,
        api: src.api,
        hijriOffset: typeof src.hijriOffset === 'number' && !Number.isNaN(src.hijriOffset) ? src.hijriOffset : 0,
        dur: src.dur,
        ann: src.ann,
        pin: cleanPin,
        alert: Array.isArray(src.alert) && src.alert.length >= 3 ? src.alert.slice(0, 3).map(String) : undefined,
        bgLogs: Array.isArray(src.bgLogs) ? src.bgLogs.slice(0, 80) : undefined,
        lang: src.lang || src.ui?.lang || src.language,
        tickVolume: src.tickVolume ?? src.ui?.tickVolume,
        tickVolumes: src.tickVolumes || src.ui?.tickVolumes,
        ui: src.ui,
        updatedAt: typeof rawPayload.updatedAt === 'number' && rawPayload.updatedAt > 0 ? rawPayload.updatedAt : now,
      };
      const trimStr = (val: any, fb: string, max: number) =>
        String(val || fb).trim().slice(0, max) || fb;
      const fields: Record<string, any> = {
        masjidName: { stringValue: trimStr(src.masjid?.name, 'Jama Masjid Kodwatand, Lalpania', 120) },
        masjidSub: { stringValue: trimStr(src.masjid?.sub, 'Lalpania', 80) },
        masjidAddr: { stringValue: trimStr(src.masjid?.addr, 'Kodwatand, Lalpania, Bokaro, Jharkhand, India', 200) },
        annText: { stringValue: trimStr(src.ann?.text, 'Welcome to Jama Masjid', 500) },
        annOn: { booleanValue: Boolean(src.ann?.on) },
        mobilePin: { stringValue: cleanPin },
        payload: toFirestoreValueServer(sanitizedPayload),
      };
      const commitHeaders: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (bearerToken) {
        commitHeaders['Authorization'] = `Bearer ${bearerToken}`;
      }
      const commitRes = await fetch(FIRESTORE_COMMIT_URL, {
        method: 'POST',
        headers: commitHeaders,
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: docName,
                fields,
              },
              updateMask: { fieldPaths: SERVER_MUTABLE_FIRESTORE_FIELDS },
              updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
            },
          ],
        }),
      });
      if (commitRes.status === 429 || commitRes.status === 403) {
        firestoreBackoffUntilMs = Date.now() + 30 * 1000;
        return false;
      }
      if (commitRes.ok) {
        try {
          const commitData = (await commitRes.json()) as any;
          const newUpdateTime = commitData?.writeResults?.[0]?.updateTime;
          if (newUpdateTime) {
            defaultMasjidState.lastSeenFirestoreUpdateTimeIso = String(newUpdateTime);
            const ms = Date.parse(defaultMasjidState.lastSeenFirestoreUpdateTimeIso);
            if (Number.isFinite(ms) && ms > 0) {
              defaultMasjidState.lastFirestoreUpdateTimeMs = ms;
            }
          }
        } catch {
          // ignore parse error
        }
      }
      return commitRes.ok;
    } catch {
      return false;
    }
  }

  async function publishAlertToFirestore(id: string, title: string, body: string) {
    if (!id || lastPublishedAlertId === id) return;
    const now = Date.now();
    if (now < firestoreBackoffUntilMs) return;
    lastPublishedAlertId = id;
    try {
      const getRes = await fetch(FIRESTORE_DOC_URL, { cache: 'no-store' });
      if (getRes.status === 429 || getRes.status === 403) {
        firestoreBackoffUntilMs = now + 30 * 1000;
        return;
      }
      if (!getRes.ok) return;
      const existingDoc = (await getRes.json()) as any;
      const fields = existingDoc?.fields;
      if (!fields || !fields.payload?.mapValue?.fields) return;
      fields.payload.mapValue.fields.alert = {
        arrayValue: {
          values: [
            { stringValue: id },
            { stringValue: title },
            { stringValue: body },
          ],
        },
      };
      const commitRes = await fetch(FIRESTORE_COMMIT_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: FIRESTORE_DOC_NAME,
                fields: { payload: fields.payload },
              },
              updateMask: { fieldPaths: ['payload'] },
              updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
            },
          ],
        }),
      });
      if (commitRes.status === 429 || commitRes.status === 403) {
        firestoreBackoffUntilMs = Date.now() + 30 * 1000;
      }
    } catch {
      // Ignore network error
    }
  }

  // =========================================================================
  // Firebase Cloud Messaging (FCM) HTTP v1 Registry & High-Priority Dispatch
  // Uses Node crypto RS256 OAuth2 JWT + process.env.FCM_SERVICE_ACCOUNT_JSON
  // =========================================================================
  const fcmTokensFile = path.join(os.tmpdir(), 'masjid-fcm-tokens-v1.json');
  const fcmTokenRegistry = new Map<string, FcmRegisteredDevice>();

  try {
    if (fs.existsSync(fcmTokensFile)) {
      const parsed = JSON.parse(fs.readFileSync(fcmTokensFile, 'utf8'));
      if (Array.isArray(parsed)) {
        for (const item of parsed) {
          if (item && isValidFcmToken(item.token)) {
            fcmTokenRegistry.set(item.token, {
              token: item.token,
              platform: sanitizeFcmPlatform(item.platform),
              brand: sanitizeDeviceBrand(item.brand),
              alertsEnabled: item.alertsEnabled !== false,
              registeredAt: Number(item.registeredAt) || Date.now(),
              updatedAt: Number(item.updatedAt) || Date.now(),
            });
          }
        }
      }
    }
  } catch {
    // ignore corrupt temp cache
  }

  function persistFcmTokenRegistry() {
    try {
      const list = Array.from(fcmTokenRegistry.values()).slice(-FCM_MAX_REGISTERED_TOKENS);
      fs.writeFileSync(fcmTokensFile, JSON.stringify(list), 'utf8');
    } catch {
      // ignore disk errors
    }
  }

  interface ParsedFcmServiceAccount {
    projectId: string;
    clientEmail: string;
    privateKey: string;
  }

  function getFcmServiceAccount(): ParsedFcmServiceAccount | null {
    const raw = String(process.env.FCM_SERVICE_ACCOUNT_JSON || '').trim();
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw);
      const projectId = String(parsed.project_id || '').trim();
      const clientEmail = String(parsed.client_email || '').trim();
      const privateKey = String(parsed.private_key || '').replace(/\\n/g, '\n').trim();
      if (!projectId || !clientEmail || !privateKey.includes('PRIVATE KEY')) return null;
      return { projectId, clientEmail, privateKey };
    } catch {
      return null;
    }
  }

  let cachedFcmAccessToken: { token: string; expiresAtMs: number } | null = null;

  async function getFcmOAuthAccessToken(sa: ParsedFcmServiceAccount): Promise<string | null> {
    const nowSec = Math.floor(Date.now() / 1000);
    if (cachedFcmAccessToken && Date.now() < cachedFcmAccessToken.expiresAtMs - 60_000) {
      return cachedFcmAccessToken.token;
    }
    try {
      const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT' })).toString('base64url');
      const claimSet = Buffer.from(
        JSON.stringify({
          iss: sa.clientEmail,
          scope: 'https://www.googleapis.com/auth/firebase.messaging',
          aud: 'https://oauth2.googleapis.com/token',
          iat: nowSec,
          exp: nowSec + 3600,
        })
      ).toString('base64url');
      const signingInput = `${header}.${claimSet}`;
      const signer = crypto.createSign('RSA-SHA256');
      signer.update(signingInput);
      signer.end();
      const signature = signer.sign(sa.privateKey).toString('base64url');
      const jwtAssertion = `${signingInput}.${signature}`;

      const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
          assertion: jwtAssertion,
        }),
      });
      if (!tokenRes.ok) return null;
      const tokenJson = (await tokenRes.json()) as { access_token?: string; expires_in?: number };
      if (!tokenJson?.access_token) return null;
      cachedFcmAccessToken = {
        token: tokenJson.access_token,
        expiresAtMs: Date.now() + Math.max(300, Number(tokenJson.expires_in) || 3500) * 1000,
      };
      return cachedFcmAccessToken.token;
    } catch {
      return null;
    }
  }

  async function dispatchFcmBroadcast(
    alertId: string,
    title: string,
    body: string
  ): Promise<{ sent: number; pruned: number; skippedReason?: string }> {
    const targets = Array.from(fcmTokenRegistry.values()).filter((d) => d.alertsEnabled);
    if (targets.length === 0) return { sent: 0, pruned: 0, skippedReason: 'no_registered_devices' };
    const sa = getFcmServiceAccount();
    if (!sa) return { sent: 0, pruned: 0, skippedReason: 'fcm_service_account_unconfigured' };
    const accessToken = await getFcmOAuthAccessToken(sa);
    if (!accessToken) return { sent: 0, pruned: 0, skippedReason: 'oauth_token_unavailable' };

    const endpoint = `https://fcm.googleapis.com/v1/projects/${encodeURIComponent(sa.projectId)}/messages:send`;
    let sent = 0;
    let pruned = 0;

    await Promise.all(
      targets.map(async (device) => {
        try {
          const envelope = buildFcmV1MessagePayload({
            token: device.token,
            alertId,
            title,
            body,
            tag: alertId,
            url: '/?mobile=1',
          });
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(envelope),
          });
          if (res.ok) {
            sent += 1;
          } else {
            const errTxt = await res.text().catch(() => '');
            if (isPermanentFcmError(res.status, errTxt)) {
              fcmTokenRegistry.delete(device.token);
              pruned += 1;
            }
          }
        } catch {
          // ignore transient per-device error
        }
      })
    );

    if (pruned > 0) {
      persistFcmTokenRegistry();
    }
    return { sent, pruned };
  }

  function updateNoticeTracking(state: MasjidServerState, payload: Record<string, any> | null) {
    if (!payload || typeof payload !== 'object') return;
    const rawCfg = payload.rawSchema && typeof payload.rawSchema === 'object' ? payload.rawSchema : payload;
    const nextNotice = String(rawCfg?.ann?.text ?? payload.annText ?? '').trim();
    const isOn = rawCfg?.ann ? Boolean(rawCfg.ann.on) : true;
    const isDefaultMasjid = state.masjidId === DEFAULT_SERVER_MASJID_ID;
    if (isOn && nextNotice) {
      if (state.lastSeenNotice !== null && state.lastSeenNotice !== '' && state.lastSeenNotice !== nextNotice) {
        const noticeId = `notice-${state.masjidId}-${nextNotice}`;
        if (!state.latestNoticeAlert || state.latestNoticeAlert.id !== noticeId) {
          state.latestNoticeAlert = {
            id: noticeId,
            title: '📢 मस्जिद ऐलान',
            body: nextNotice,
            createdAt: Date.now(),
          };
          if (!Array.isArray(rawCfg.alert) || rawCfg.alert.length < 3) {
            rawCfg.alert = [state.latestNoticeAlert.id, state.latestNoticeAlert.title, state.latestNoticeAlert.body];
            payload.alert = rawCfg.alert;
          }
          if (isDefaultMasjid) {
            void dispatchFcmBroadcast(state.latestNoticeAlert.id, state.latestNoticeAlert.title, state.latestNoticeAlert.body);
          }
        }
      }
      state.lastSeenNotice = nextNotice;
    }

    const nextPrayers = extractPrayersMapServer(rawCfg);
    if (nextPrayers && state.lastSeenPrayers) {
      const labels: Record<string, [string, string]> = {
        fajr: ['फ़ज्र', 'FAJR'],
        dhuhr: ['ज़ोहर', 'DHUHR'],
        asr: ['अस्र', 'ASR'],
        maghrib: ['मग़रिब', 'MAGHRIB'],
        isha: ['इशा', 'ISHA'],
        jumuah: ['जुम्मा', 'JUMUAH'],
      };
      const changedParts: string[] = [];
      const sigParts: string[] = [];
      for (const k of ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha', 'jumuah']) {
        const prevP = state.lastSeenPrayers[k];
        const nextP = nextPrayers[k];
        if (prevP && nextP && (prevP.t !== nextP.t || prevP.j !== nextP.j)) {
          const [hi, en] = labels[k] || [k, k.toUpperCase()];
          changedParts.push(`${hi}: अज़ान ${minTo12Server(nextP.t)}, जमात ${minTo12Server(nextP.j)}`);
          sigParts.push(`${en}-${minTo24Server(nextP.t)}-${minTo24Server(nextP.j)}`);
        }
      }
      if (changedParts.length > 0) {
        const tcId = `timechange-${state.masjidId}-${sigParts.join('_')}`;
        if (!state.latestTimeChangeAlert || state.latestTimeChangeAlert.id !== tcId) {
          state.latestTimeChangeAlert = {
            id: tcId,
            title: '🕌 नमाज़ के वक़्त में बदलाव',
            body: changedParts.join(' | '),
            createdAt: Date.now(),
          };
          if (!Array.isArray(rawCfg.alert) || rawCfg.alert.length < 3) {
            rawCfg.alert = [state.latestTimeChangeAlert.id, state.latestTimeChangeAlert.title, state.latestTimeChangeAlert.body];
            payload.alert = rawCfg.alert;
          }
          if (isDefaultMasjid) {
            void dispatchFcmBroadcast(state.latestTimeChangeAlert.id, state.latestTimeChangeAlert.title, state.latestTimeChangeAlert.body);
          }
        }
      }
    }
    if (nextPrayers) {
      state.lastSeenPrayers = nextPrayers;
    }
  }

  if (defaultMasjidState.config) {
    updateNoticeTracking(defaultMasjidState, defaultMasjidState.config);
  }

  const SERVER_FIRESTORE_POLL_INTERVAL_MS = 60 * 1000;
  const NATIVE_ALERT_CHANGE_WINDOW_MS = 20 * 60 * 1000;

  function broadcastConfigSse(state: MasjidServerState, payload: Record<string, any> | null) {
    if (!payload || state.sseClients.size === 0) return;
    const msg = `data: ${JSON.stringify(payload)}\n\n`;
    for (const client of state.sseClients) {
      try {
        client.write(msg);
      } catch {
        state.sseClients.delete(client);
      }
    }
  }

  async function syncFromFirestoreIfNeeded(state: MasjidServerState, force = false) {
    const now = Date.now();
    if (now < firestoreBackoffUntilMs) return;
    if (!force && state.config && now - state.lastFirestoreFetchMs < SERVER_FIRESTORE_POLL_INTERVAL_MS) return;
    state.lastFirestoreFetchMs = now;
    try {
      const res = await fetch(getFirestoreDocUrlForMasjid(state.masjidId), { cache: 'no-store' });
      if (res.status === 429 || res.status === 403) {
        firestoreBackoffUntilMs = now + 30 * 1000;
        return;
      }
      if (res.ok) {
        const docData = (await res.json()) as any;
        if (docData?.fields?.payload) {
          const payload = fromFirestoreValueServer(docData.fields.payload);
          if (payload && typeof payload === 'object') {
            const remoteUpdateTimeIso = String(docData.updateTime || '');
            const parsedRemoteMs = remoteUpdateTimeIso ? Date.parse(remoteUpdateTimeIso) : NaN;
            if (state.lastFirestoreUpdateTimeMs === 0 && state.config) {
              state.lastFirestoreUpdateTimeMs =
                Number(state.config.firestoreUpdateTimeMs) ||
                Number(state.config.updatedAt) ||
                0;
            }
            const hasValidRemoteMs = Number.isFinite(parsedRemoteMs) && parsedRemoteMs > 0;
            const isChangedFirestoreRev =
              Boolean(remoteUpdateTimeIso) && remoteUpdateTimeIso !== state.lastSeenFirestoreUpdateTimeIso;
            const isNewerThanLastRemote =
              (hasValidRemoteMs && parsedRemoteMs > state.lastFirestoreUpdateTimeMs) ||
              (state.lastSeenFirestoreUpdateTimeIso !== '' && isChangedFirestoreRev);
            const isNotJustPostedLocally = now - state.lastLocalPostAtMs > 1500;

            if (!state.config || (isChangedFirestoreRev && (isNewerThanLastRemote || isNotJustPostedLocally))) {
              const payloadUpdatedAt = Number(payload.updatedAt) || 0;
              const remoteTs = Math.max(hasValidRemoteMs ? parsedRemoteMs : 0, payloadUpdatedAt) || now;
              if (hasValidRemoteMs) {
                state.lastFirestoreUpdateTimeMs = parsedRemoteMs;
              }
              if (remoteUpdateTimeIso) {
                state.lastSeenFirestoreUpdateTimeIso = remoteUpdateTimeIso;
              }
              const nextConfig: Record<string, any> = {
                ...payload,
                masjidId: state.masjidId,
                ownerId: docData?.fields?.ownerId?.stringValue || payload.ownerId,
                rawSchema: payload,
                firestoreUpdateTimeMs: hasValidRemoteMs ? parsedRemoteMs : undefined,
                updatedAt: remoteTs,
              };
              state.config = nextConfig;
              updateNoticeTracking(state, nextConfig);
              broadcastConfigSse(state, nextConfig);
              writeMasjidConfigToDisk(state.masjidId, nextConfig);
            } else {
              if (hasValidRemoteMs && parsedRemoteMs > state.lastFirestoreUpdateTimeMs) {
                state.lastFirestoreUpdateTimeMs = parsedRemoteMs;
              }
              if (remoteUpdateTimeIso && !state.lastSeenFirestoreUpdateTimeIso) {
                state.lastSeenFirestoreUpdateTimeIso = remoteUpdateTimeIso;
              }
            }
          }
        }
      }
    } catch {
      // Ignore network error
    }
  }

  // Server-side Firestore watcher: detects TV-originated prayer time or notice changes
  // written directly to Firestore across active Masjid workspaces
  let firestoreWatcherInFlight = false;
  const firestoreWatcherTimer = setInterval(() => {
    if (firestoreWatcherInFlight) return;
    const hasActiveFcmDevices =
      Boolean(getFcmServiceAccount()) &&
      Array.from(fcmTokenRegistry.values()).some((d) => d.alertsEnabled);
    const activeStates = Array.from(masjidStates.values()).filter(
      (st) => st.sseClients.size > 0 || (st.masjidId === DEFAULT_SERVER_MASJID_ID && hasActiveFcmDevices)
    );
    if (activeStates.length === 0) return;
    firestoreWatcherInFlight = true;
    void Promise.all(activeStates.map((st) => syncFromFirestoreIfNeeded(st, false))).finally(() => {
      firestoreWatcherInFlight = false;
    });
  }, SERVER_FIRESTORE_POLL_INTERVAL_MS);
  firestoreWatcherTimer.unref?.();

  app.get('/api/config/stream', (req, res) => {
    const state = getMasjidState(req.query.masjidId ?? req.query.masjid);
    res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();
    state.sseClients.add(res);
    try {
      res.write(
        `event: heartbeat\ndata: ${JSON.stringify({
          ts: Date.now(),
          masjidId: state.masjidId,
          updatedAt: Number(state.config?.updatedAt) || 0,
        })}\n\n`
      );
      if (state.config) {
        res.write(`data: ${JSON.stringify(state.config)}\n\n`);
      }
    } catch {
      // Ignore initial write error
    }
    const heartbeat = setInterval(() => {
      try {
        res.write(
          `: ping\n\nevent: heartbeat\ndata: ${JSON.stringify({
            ts: Date.now(),
            masjidId: state.masjidId,
            updatedAt: Number(state.config?.updatedAt) || 0,
          })}\n\n`
        );
      } catch {
        clearInterval(heartbeat);
        state.sseClients.delete(res);
      }
    }, 15000);
    req.on('close', () => {
      clearInterval(heartbeat);
      state.sseClients.delete(res);
    });
  });

  app.get(['/api/heartbeat', '/api/config/heartbeat'], (req, res) => {
    const state = getMasjidState(req.query.masjidId ?? req.query.masjid);
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      ok: true,
      masjidId: state.masjidId,
      ts: Date.now(),
      updatedAt: Number(state.config?.updatedAt) || 0,
      sseClients: state.sseClients.size,
    });
  });

  app.get('/api/config', async (req, res) => {
    const state = getMasjidState(req.query.masjidId ?? req.query.masjid);
    res.setHeader('Cache-Control', 'no-store');
    await syncFromFirestoreIfNeeded(state, !state.config);
    if (!state.config) {
      res.json({ ok: true, empty: true, masjidId: state.masjidId, updatedAt: 0 });
      return;
    }
    res.json(state.config);
  });

  // =========================================================================
  // Android APK External-Browser Google Sign-In Handoff (Device-Code Pattern)
  // Allows MasjidMobile-Alerts.apk to sign in via real Chrome on authorized HTTPS
  // domain without WebView disallowed_useragent errors. Single-use, 5-min TTL.
  // =========================================================================
  interface ApkAuthHandoffSession {
    sessionId: string;
    pollSecret: string;
    masjidId: string;
    status: 'pending' | 'completed';
    createdAt: number;
    expiresAt: number;
    completed?: {
      idToken: string;
      user: {
        uid: string;
        email: string;
        emailVerified: boolean;
        displayName: string;
        photoURL: string;
        isOwner: boolean;
        isCoAdmin: boolean;
        masjidId: string;
      };
    };
  }

  const apkAuthSessions = new Map<string, ApkAuthHandoffSession>();
  const apkAuthStartLimits = new Map<string, { count: number; resetAt: number }>();
  const APK_AUTH_SESSION_TTL_MS = 5 * 60 * 1000;
  const APK_AUTH_COMPLETED_TTL_MS = 2 * 60 * 1000;
  const APK_AUTH_MAX_SESSIONS = 200;

  function pruneExpiredApkAuthSessions(now: number) {
    for (const [sid, sess] of apkAuthSessions.entries()) {
      if (sess.expiresAt <= now) {
        apkAuthSessions.delete(sid);
      }
    }
  }

  function safeEqualHex(a: string, b: string): boolean {
    if (!a || !b || a.length !== b.length) return false;
    try {
      return crypto.timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'));
    } catch {
      return false;
    }
  }

  app.post('/api/apk-auth/start', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    pruneExpiredApkAuthSessions(now);

    const ipKey = String(req.ip || 'unknown').slice(0, 64);
    const rl = apkAuthStartLimits.get(ipKey);
    if (rl && rl.resetAt > now && rl.count >= 25) {
      res.status(429).json({ ok: false, error: 'Too many sign-in attempts. Please wait a few minutes.' });
      return;
    }
    if (!rl || rl.resetAt <= now) {
      if (apkAuthStartLimits.size >= 500) {
        const oldest = apkAuthStartLimits.keys().next().value;
        if (oldest) apkAuthStartLimits.delete(oldest);
      }
      apkAuthStartLimits.set(ipKey, { count: 1, resetAt: now + 5 * 60 * 1000 });
    } else {
      rl.count += 1;
    }

    if (apkAuthSessions.size >= APK_AUTH_MAX_SESSIONS) {
      const oldestSid = apkAuthSessions.keys().next().value;
      if (oldestSid) apkAuthSessions.delete(oldestSid);
    }

    const safeMasjidId = normalizeServerMasjidId(req.body?.masjidId ?? req.query.masjidId);
    const sessionId = crypto.randomBytes(32).toString('hex');
    const pollSecret = crypto.randomBytes(32).toString('hex');
    apkAuthSessions.set(sessionId, {
      sessionId,
      pollSecret,
      masjidId: safeMasjidId,
      status: 'pending',
      createdAt: now,
      expiresAt: now + APK_AUTH_SESSION_TTL_MS,
    });

    const hostHeader = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';
    const isLocalHost = /^localhost(?::\d+)?$|^127\.0\.0\.1(?::\d+)?$/i.test(hostHeader);
    const baseOrigin =
      isLocalHost && hostHeader
        ? `http://${hostHeader}`
        : hostHeader && hostHeader.endsWith('.run.app')
        ? `https://${hostHeader}`
        : 'https://ais-pre-fg4hsuowbca4b4tigz6jpf-525340461074.asia-northeast1.run.app';
    const qs = new URLSearchParams({ mobile: '1', apkAuth: sessionId });
    if (safeMasjidId !== DEFAULT_SERVER_MASJID_ID) {
      qs.set('masjid', safeMasjidId);
    }
    const authorizeUrl = `${baseOrigin}/?${qs.toString()}`;

    res.json({
      ok: true,
      sessionId,
      pollSecret,
      authorizeUrl,
      expiresInSec: Math.floor(APK_AUTH_SESSION_TTL_MS / 1000),
    });
  });

  app.post('/api/apk-auth/complete', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    pruneExpiredApkAuthSessions(now);

    const sessionId = typeof req.body?.sessionId === 'string' ? req.body.sessionId.trim() : '';
    if (!/^[a-f0-9]{64}$/i.test(sessionId)) {
      res.status(400).json({ ok: false, error: 'Invalid sign-in session ID.' });
      return;
    }

    const session = apkAuthSessions.get(sessionId);
    if (!session || session.expiresAt <= now) {
      apkAuthSessions.delete(sessionId);
      res.status(404).json({ ok: false, error: 'This sign-in session has expired. Please tap Continue with Google again in the app.' });
      return;
    }
    if (session.status === 'completed') {
      res.status(409).json({ ok: false, error: 'This sign-in session was already completed.' });
      return;
    }

    const verified = await verifyFirebaseBearerToken(req);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ ok: false, error: 'Valid Google sign-in token is required.' });
      return;
    }

    const safeMasjidId = normalizeServerMasjidId(req.body?.masjidId ?? session.masjidId);
    let isOwner = verified.email === SERVER_SUPER_ADMIN_EMAIL;
    if (!isOwner && safeMasjidId !== DEFAULT_SERVER_MASJID_ID) {
      const firestoreOwnerId = await fetchMasjidOwnerIdFromFirestore(safeMasjidId);
      if (firestoreOwnerId && firestoreOwnerId === verified.uid) {
        isOwner = true;
      }
    }
    const isCoAdmin = isOwner ? false : await verifyMasjidCoAdminInFirestore(safeMasjidId, verified);

    const userPayload = {
      uid: verified.uid,
      email: verified.email,
      emailVerified: verified.emailVerified,
      displayName: verified.displayName || verified.email.split('@')[0] || 'Admin',
      photoURL: verified.photoURL || '',
      isOwner,
      isCoAdmin,
      masjidId: safeMasjidId,
    };

    session.status = 'completed';
    session.masjidId = safeMasjidId;
    session.expiresAt = now + APK_AUTH_COMPLETED_TTL_MS;
    session.completed = {
      idToken: verified.rawToken,
      user: userPayload,
    };

    res.json({ ok: true, user: userPayload });
  });

  app.get('/api/apk-auth/poll', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const now = Date.now();
    pruneExpiredApkAuthSessions(now);

    const sessionId = typeof req.query.sessionId === 'string' ? req.query.sessionId.trim() : '';
    const pollSecret = typeof req.query.pollSecret === 'string' ? req.query.pollSecret.trim() : '';
    if (!/^[a-f0-9]{64}$/i.test(sessionId) || !/^[a-f0-9]{64}$/i.test(pollSecret)) {
      res.status(400).json({ ok: false, status: 'invalid' });
      return;
    }

    const session = apkAuthSessions.get(sessionId);
    if (!session || session.expiresAt <= now) {
      apkAuthSessions.delete(sessionId);
      res.status(404).json({ ok: false, status: 'expired' });
      return;
    }

    if (!safeEqualHex(session.pollSecret, pollSecret)) {
      res.status(403).json({ ok: false, status: 'forbidden' });
      return;
    }

    if (session.status !== 'completed' || !session.completed) {
      res.json({ ok: true, status: 'pending' });
      return;
    }

    // Single-use delivery: remove immediately after handing verified token back to the originating APK
    const delivered = session.completed;
    apkAuthSessions.delete(sessionId);
    res.json({
      ok: true,
      status: 'completed',
      idToken: delivered.idToken,
      user: delivered.user,
    });
  });

  // =========================================================================
  // Bearer-Authenticated Access Key & Workspace Firestore REST Proxy Routes
  // Strictly forwards caller's own verified Firebase ID token so firestore.rules
  // remains 100% authoritative (supports Android APK Google-handoff sessions).
  // =========================================================================
  app.get('/api/masjid-access-keys', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const verified = await verifyFirebaseBearerToken(req);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ ok: false, error: 'Google Owner sign-in required.' });
      return;
    }
    const safeId = normalizeServerMasjidId(req.query.masjidId ?? req.query.masjid);
    const isSuper = verified.email === SERVER_SUPER_ADMIN_EMAIL;
    const parentDoc = `projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${safeId}`;
    const runQueryUrl = `https://firestore.googleapis.com/v1/${parentDoc}:runQuery?key=${FIREBASE_WEB_API_KEY}`;

    const structuredQuery: Record<string, any> = {
      from: [{ collectionId: 'access_keys' }],
    };
    if (!isSuper) {
      structuredQuery.where = {
        fieldFilter: {
          field: { fieldPath: 'ownerId' },
          op: 'EQUAL',
          value: { stringValue: verified.uid },
        },
      };
    }

    try {
      const qRes = await fetch(runQueryUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${verified.rawToken}`,
        },
        body: JSON.stringify({ structuredQuery }),
      });
      if (!qRes.ok) {
        const status = qRes.status === 403 ? 403 : 502;
        res.status(status).json({ ok: false, error: 'Could not load Admin Access Keys.' });
        return;
      }
      const rows = (await qRes.json()) as Array<{ document?: { name?: string; fields?: Record<string, any> } }>;
      const keys: Array<{
        keyHash: string;
        masjidId: string;
        ownerId: string;
        label: string;
        keyPreview: string;
        active: boolean;
        createdAt?: number;
      }> = [];
      for (const row of rows || []) {
        const f = row?.document?.fields;
        if (!f) continue;
        if (f.active?.booleanValue === false) continue;
        const docName = String(row.document?.name || '');
        const fallbackId = docName.split('/').pop() || '';
        const createdTs = f.createdAt?.timestampValue ? Date.parse(f.createdAt.timestampValue) : undefined;
        keys.push({
          keyHash: String(f.keyHash?.stringValue || fallbackId),
          masjidId: String(f.masjidId?.stringValue || safeId),
          ownerId: String(f.ownerId?.stringValue || ''),
          label: String(f.label?.stringValue || 'Admin Key'),
          keyPreview: String(f.keyPreview?.stringValue || 'MSJ-****-****-****-****'),
          active: f.active?.booleanValue !== false,
          createdAt: Number.isFinite(createdTs) ? createdTs : undefined,
        });
      }
      keys.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
      res.json({ ok: true, keys });
    } catch {
      res.status(502).json({ ok: false, error: 'Unable to reach Firestore to list Access Keys.' });
    }
  });

  app.post('/api/masjid-access-keys', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const verified = await verifyFirebaseBearerToken(req);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ ok: false, error: 'Google Owner sign-in required.' });
      return;
    }
    const safeId = normalizeServerMasjidId(req.body?.masjidId ?? req.query.masjidId);
    const keyHash = String(req.body?.keyHash || '').trim().toLowerCase();
    const keyPreview = String(req.body?.keyPreview || '').trim().slice(0, 40);
    const label = String(req.body?.label || 'Admin Device').trim().slice(0, 80) || 'Admin Device';
    if (!/^[a-f0-9]{64}$/.test(keyHash) || keyPreview.length < 8) {
      res.status(400).json({ ok: false, error: 'Invalid Access Key metadata.' });
      return;
    }

    const docName = `projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${safeId}/access_keys/${keyHash}`;
    try {
      const commitRes = await fetch(FIRESTORE_COMMIT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${verified.rawToken}`,
        },
        body: JSON.stringify({
          writes: [
            {
              update: {
                name: docName,
                fields: {
                  keyHash: { stringValue: keyHash },
                  masjidId: { stringValue: safeId },
                  ownerId: { stringValue: verified.uid },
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
      if (!commitRes.ok) {
        const status = commitRes.status === 403 ? 403 : 502;
        res.status(status).json({
          ok: false,
          error:
            status === 403
              ? 'Only the Masjid Owner can generate Admin Access Keys.'
              : 'Could not save Admin Access Key.',
        });
        return;
      }
      res.json({
        ok: true,
        record: {
          keyHash,
          masjidId: safeId,
          ownerId: verified.uid,
          label,
          keyPreview,
          active: true,
          createdAt: Date.now(),
        },
      });
    } catch {
      res.status(502).json({ ok: false, error: 'Unable to save Admin Access Key right now.' });
    }
  });

  app.delete('/api/masjid-access-keys/:keyHash', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const verified = await verifyFirebaseBearerToken(req);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ ok: false, error: 'Google Owner sign-in required.' });
      return;
    }
    const safeId = normalizeServerMasjidId(req.query.masjidId ?? req.query.masjid);
    const keyHash = String(req.params.keyHash || '').trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(keyHash)) {
      res.status(400).json({ ok: false, error: 'Invalid Access Key hash.' });
      return;
    }

    const delUrl = `https://firestore.googleapis.com/v1/projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${encodeURIComponent(
      safeId
    )}/access_keys/${encodeURIComponent(keyHash)}?key=${FIREBASE_WEB_API_KEY}`;
    try {
      const delRes = await fetch(delUrl, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${verified.rawToken}` },
      });
      if (!delRes.ok && delRes.status !== 404) {
        const status = delRes.status === 403 ? 403 : 502;
        res.status(status).json({ ok: false, error: 'Could not revoke Admin Access Key.' });
        return;
      }
      accessKeyVerifyCache.delete(`${safeId}:${keyHash}`);
      res.json({ ok: true });
    } catch {
      res.status(502).json({ ok: false, error: 'Unable to revoke Admin Access Key right now.' });
    }
  });

  app.post('/api/masjid-workspaces/create', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const verified = await verifyFirebaseBearerToken(req);
    if (!verified || !verified.emailVerified) {
      res.status(401).json({ ok: false, error: 'Please sign in with Google first.' });
      return;
    }
    const rawId = typeof req.body?.masjidId === 'string' ? req.body.masjidId.trim() : '';
    const safeId = normalizeServerMasjidId(rawId);
    if (!rawId || rawId !== safeId || safeId === DEFAULT_SERVER_MASJID_ID) {
      res.status(400).json({ ok: false, error: 'Please choose a valid Masjid Code (not "default").' });
      return;
    }
    const fieldsInput = req.body?.fields;
    if (!fieldsInput || typeof fieldsInput !== 'object' || !fieldsInput.payload) {
      res.status(400).json({ ok: false, error: 'Invalid Masjid configuration.' });
      return;
    }
    const docName = `projects/${FIREBASE_PROJECT_ID}/databases/${FIREBASE_DB_ID}/documents/masjid_configs/${safeId}`;
    const trimStr = (val: unknown, fb: string, max: number) =>
      String(val || fb).trim().slice(0, max) || fb;
    const cleanPin =
      typeof fieldsInput.mobilePin === 'string' &&
      /^\d{4}$/.test(fieldsInput.mobilePin) &&
      fieldsInput.mobilePin !== '1234' &&
      fieldsInput.mobilePin !== '7860'
        ? fieldsInput.mobilePin
        : '1995';
    try {
      const commitRes = await fetch(FIRESTORE_COMMIT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${verified.rawToken}`,
        },
        body: JSON.stringify({
          writes: [
            {
              currentDocument: { exists: false },
              update: {
                name: docName,
                fields: {
                  masjidName: { stringValue: trimStr(fieldsInput.masjidName, 'Jama Masjid', 120) },
                  masjidSub: { stringValue: trimStr(fieldsInput.masjidSub, 'Masjid', 80) },
                  masjidAddr: { stringValue: trimStr(fieldsInput.masjidAddr, 'India', 200) },
                  annText: { stringValue: trimStr(fieldsInput.annText, 'Welcome to Masjid', 500) },
                  annOn: { booleanValue: Boolean(fieldsInput.annOn) },
                  mobilePin: { stringValue: cleanPin },
                  ownerId: { stringValue: verified.uid },
                  payload: toFirestoreValueServer(fieldsInput.payload),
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
      if (!commitRes.ok) {
        if (commitRes.status === 409 || commitRes.status === 412) {
          res.status(409).json({ ok: false, error: `Masjid Code "${safeId}" is already in use.` });
          return;
        }
        res.status(commitRes.status === 403 ? 403 : 502).json({
          ok: false,
          error: 'Could not create Masjid workspace.',
        });
        return;
      }
      res.json({ ok: true, masjidId: safeId, ownerId: verified.uid });
    } catch {
      res.status(502).json({ ok: false, error: 'Unable to create Masjid workspace right now.' });
    }
  });

  app.post('/api/masjid-access-keys/verify', async (req, res) => {
    const rawMasjidId = req.body?.masjidId ?? req.query.masjidId ?? req.query.masjid;
    const rawKey =
      (typeof req.headers['x-masjid-access-key'] === 'string' ? req.headers['x-masjid-access-key'] : '') ||
      (typeof req.body?.accessKey === 'string' ? req.body.accessKey : '');
    const safeId = normalizeServerMasjidId(rawMasjidId);
    const result = await verifyMasjidAccessKeyInFirestore(safeId, rawKey, req.ip || 'unknown');
    if (result.rateLimited) {
      res.status(429).json({
        ok: false,
        error: 'Too many invalid key attempts. Please wait a few minutes and try again.',
      });
      return;
    }
    if (!result.ok) {
      res.status(401).json({
        ok: false,
        error: 'Invalid or revoked Admin Access Key for this Masjid.',
      });
      return;
    }
    res.json({
      ok: true,
      masjidId: safeId,
      label: result.label,
      keyPreview: result.keyPreview,
    });
  });

  const handleSaveConfig: express.RequestHandler = async (req, res) => {
    if (!req.body || typeof req.body !== 'object') {
      res.status(400).json({ error: 'Invalid configuration payload' });
      return;
    }
    const state = getMasjidState(req.query.masjidId ?? req.query.masjid ?? req.body.masjidId);
    const verified = await verifyFirebaseBearerToken(req);
    const accessKeyHeader =
      typeof req.headers['x-masjid-access-key'] === 'string'
        ? req.headers['x-masjid-access-key'].trim()
        : '';

    let authorized = false;
    if (verified && verified.emailVerified) {
      const isSuperAdmin = verified.email === SERVER_SUPER_ADMIN_EMAIL;
      if (isSuperAdmin) {
        authorized = true;
      } else if (state.masjidId !== DEFAULT_SERVER_MASJID_ID) {
        const firestoreOwnerId = await fetchMasjidOwnerIdFromFirestore(state.masjidId);
        if (firestoreOwnerId && firestoreOwnerId === verified.uid) {
          authorized = true;
        }
      }
      if (!authorized) {
        authorized = await verifyMasjidCoAdminInFirestore(state.masjidId, verified);
      }
    }

    if (!authorized && accessKeyHeader) {
      const keyResult = await verifyMasjidAccessKeyInFirestore(
        state.masjidId,
        accessKeyHeader,
        req.ip || 'unknown'
      );
      if (keyResult.rateLimited) {
        res.status(429).json({
          error: 'Too many invalid access key attempts. Please try again later.',
        });
        return;
      }
      if (keyResult.ok) {
        authorized = true;
      }
    }

    if (!authorized && verifyMasjidMasterPinHeader(req, state)) {
      authorized = true;
    }

    if (!authorized) {
      res.status(verified ? 403 : 401).json({
        error:
          'Authentication required. Enter Master Password (1995) or sign in with an authorized account.',
      });
      return;
    }

    const { __clientPushedFirestore, ...cleanBody } = req.body;
    const now = Date.now();
    const clientUpdatedAt = Number(cleanBody.updatedAt) || 0;
    const prevUpdatedAt = Number(state.config?.updatedAt) || 0;
    const monotonicUpdatedAt = Math.max(now, clientUpdatedAt, prevUpdatedAt + 1);
    state.lastLocalPostAtMs = now;
    const prevUi = state.config?.ui && typeof state.config.ui === 'object' ? state.config.ui : state.config?.rawSchema?.ui;
    const incomingUi = cleanBody.ui && typeof cleanBody.ui === 'object' ? cleanBody.ui : null;
    const hasIncomingTheme =
      (typeof cleanBody.tvTheme === 'string' && cleanBody.tvTheme.trim().length > 0) ||
      (typeof incomingUi?.tvTheme === 'string' && incomingUi.tvTheme.trim().length > 0);
    const mergedUi =
      !hasIncomingTheme && prevUi && typeof prevUi.tvTheme === 'string' && prevUi.tvTheme.trim().length > 0
        ? {
            ...(incomingUi || {}),
            tvTheme: prevUi.tvTheme,
            ...(incomingUi?.tvThemeOptions === undefined && prevUi.tvThemeOptions !== undefined
              ? { tvThemeOptions: prevUi.tvThemeOptions }
              : {}),
          }
        : incomingUi;
    const payload = {
      ...cleanBody,
      ...(mergedUi ? { ui: mergedUi } : {}),
      masjidId: state.masjidId,
      updatedAt: monotonicUpdatedAt,
    };
    state.config = payload;
    updateNoticeTracking(state, payload);
    broadcastConfigSse(state, state.config);
    writeMasjidConfigToDisk(state.masjidId, payload);
    if (!__clientPushedFirestore) {
      if (verified?.rawToken || state.masjidId === DEFAULT_SERVER_MASJID_ID) {
        void pushConfigFromServerToFirestore(payload, verified?.rawToken || '', state.masjidId);
      }
    }
    res.json({ ok: true, masjidId: state.masjidId, updatedAt: payload.updatedAt, rawSchema: payload });
  };

  app.post('/api/config', handleSaveConfig);
  app.put('/api/config', handleSaveConfig);

  // Native Android Background Receiver & ServiceWorker Push Poll Endpoint
  const handleNativeAlert: express.RequestHandler = async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');

    if (req.query.alertsEnabled !== undefined || req.body?.alertsEnabled !== undefined) {
      const val = req.query.alertsEnabled ?? req.body?.alertsEnabled;
      nativeAlertsEnabled = val !== '0' && val !== 'false' && val !== false;
      res.send(nativeAlertsEnabled ? 'ENABLED\n1\nENABLED\nENABLED' : 'NONE\n0\nNONE\nNONE');
      return;
    }

    if (!nativeAlertsEnabled) {
      res.send('NONE\n0\nNONE\nNONE');
      return;
    }

    const triggerTest = req.query.triggerTest === '1' || req.body?.triggerTest === true;
    if (triggerTest) {
      const delayMs = Number(req.query.delayMs ?? req.body?.delayMs ?? 5000);
      const now = Date.now();
      pendingTestAlert = {
        id: `test-${now}`,
        title: '🔔 फ़ज्र अज़ान (10m बाक़ी)',
        body: 'फ़ज्र की अज़ान में 10 मिनट बाक़ी हैं • 24/7 Background Alerts Active',
        readyAt: now + Math.max(0, delayMs),
        expiresAt: now + 90000,
      };
      void publishAlertToFirestore(pendingTestAlert.id, pendingTestAlert.title, pendingTestAlert.body);
      void dispatchFcmBroadcast(pendingTestAlert.id, pendingTestAlert.title, pendingTestAlert.body);
      res.send(`SCHEDULED\n${pendingTestAlert.id}\n${pendingTestAlert.title}\n${pendingTestAlert.body}`);
      return;
    }

    const state = getMasjidState(req.query.masjidId ?? req.query.masjid ?? req.body?.masjidId);
    await syncFromFirestoreIfNeeded(state, false);

    const now = Date.now();
    if (pendingTestAlert && now >= pendingTestAlert.readyAt && now <= pendingTestAlert.expiresAt) {
      res.send(`ALERT\n${pendingTestAlert.id}\n${pendingTestAlert.title}\n${pendingTestAlert.body}`);
      return;
    }

    const rawCfg =
      state.config?.rawSchema && typeof state.config.rawSchema === 'object'
        ? state.config.rawSchema
        : state.config;

    // Fallback default prayer schedule if cloudConfigStore hasn't been populated yet
    const pr = rawCfg?.pr || {
      fajr: { t: 285, j: 315, on: 1 },
      dhuhr: { t: 780, j: 795, on: 1 },
      asr: { t: 945, j: 960, on: 1 },
      maghrib: { t: 1089, j: 1091, on: 1 },
      isha: { t: 1155, j: 1170, on: 1 },
    };
    const jumuah = rawCfg?.jumuah || { t: 735, j: 780, on: 1 };

    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
      weekday: 'short',
    }).formatToParts(new Date(now));
    const y = parts.find((p) => p.type === 'year')?.value || '2026';
    const mo = parts.find((p) => p.type === 'month')?.value || '01';
    const da = parts.find((p) => p.type === 'day')?.value || '01';
    const h = parseInt(parts.find((p) => p.type === 'hour')?.value || '0', 10) % 24;
    const m = parseInt(parts.find((p) => p.type === 'minute')?.value || '0', 10);
    const wk = parts.find((p) => p.type === 'weekday')?.value || '';
    const ymd = `${y}-${mo}-${da}`;
    const nowMin = h * 60 + m;
    const isFri = wk === 'Fri';

    const keys = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'] as const;
    const labels: Record<string, [string, string]> = {
      fajr: ['फ़ज्र', 'FAJR'],
      dhuhr: ['ज़ोहर', 'DHUHR'],
      asr: ['अस्र', 'ASR'],
      maghrib: ['मग़रिब', 'MAGHRIB'],
      isha: ['इशा', 'ISHA'],
    };

    // 1. Check scheduled Athan & Jamaat triggers first (so time-change alerts never block regular prayer alerts, and <10m intervals never skip Athan or Jamaat)
    const exactMatches: Array<{ id: string; title: string; body: string }> = [];
    const catchUpMatches: Array<{ id: string; title: string; body: string }> = [];

    for (const k of keys) {
      const p = isFri && k === 'dhuhr' && jumuah && jumuah.on !== 0 ? jumuah : pr[k];
      if (!p || p.on === 0) continue;
      const lbl = isFri && k === 'dhuhr' && jumuah && jumuah.on !== 0 ? ['जुम्मा', 'JUMUAH'] : labels[k];
      const aTrigger10 = (Number(p.t) - 10 + 1440) % 1440;
      const aTrigger0 = ((Number(p.t) % 1440) + 1440) % 1440;
      const jTrigger10 = (Number(p.j) - 10 + 1440) % 1440;
      const jTrigger0 = ((Number(p.j) % 1440) + 1440) % 1440;

      const items = [
        {
          trig: aTrigger10,
          id: `${ymd}-${lbl[1]}-ATHAN-10`,
          title: `🔔 ${lbl[0]} अज़ान (10m बाक़ी)`,
          body: `${lbl[0]} की अज़ान में 10 मिनट बाक़ी हैं (${minTo12Server(Number(p.t))})`,
        },
        {
          trig: aTrigger0,
          id: `${ymd}-${lbl[1]}-ATHAN-0`,
          title: `🕌 ${lbl[0]} अज़ान • ${minTo12Server(Number(p.t))}`,
          body: `${lbl[0]} की अज़ान का वक़्त हो गया है (${minTo12Server(Number(p.t))})`,
        },
        {
          trig: jTrigger10,
          id: `${ymd}-${lbl[1]}-JAMAAT-10`,
          title: `🔔 ${lbl[0]} जमात (10m बाक़ी)`,
          body: `${lbl[0]} की जमात में 10 मिनट बाक़ी हैं (${minTo12Server(Number(p.j))})`,
        },
        {
          trig: jTrigger0,
          id: `${ymd}-${lbl[1]}-JAMAAT-0`,
          title: `🕌 ${lbl[0]} जमात • ${minTo12Server(Number(p.j))}`,
          body: `${lbl[0]} की जमात खड़ी हो रही है (${minTo12Server(Number(p.j))})`,
        },
      ];

      for (const item of items) {
        if (nowMin === item.trig) {
          exactMatches.push(item);
        } else if (nowMin === (item.trig + 1) % 1440) {
          catchUpMatches.push(item);
        }
      }
    }

    const activePrayerMatches = exactMatches.length > 0 ? exactMatches : catchUpMatches;
    if (activePrayerMatches.length > 0) {
      const combinedId = activePrayerMatches.map((m) => m.id).join('+');
      const combinedTitle = activePrayerMatches.map((m) => m.title).join(' • ');
      const combinedBody = activePrayerMatches.map((m) => m.body).join(' • ');
      void publishAlertToFirestore(combinedId, combinedTitle, combinedBody);
      res.send(`ALERT\n${combinedId}\n${combinedTitle}\n${combinedBody}`);
      return;
    }

    // 2. Check Prayer Time Change or Notice alerts (20-minute window to cover 15-min battery-friendly APK sync;
    // deterministic IDs ensure each phone fires strictly once, and newest alert takes priority)
    const activeChangeAlerts = [state.latestTimeChangeAlert, state.latestNoticeAlert]
      .filter((a): a is { id: string; title: string; body: string; createdAt: number } =>
        Boolean(a && now - a.createdAt <= NATIVE_ALERT_CHANGE_WINDOW_MS)
      )
      .sort((a, b) => b.createdAt - a.createdAt);

    if (activeChangeAlerts.length > 0) {
      const latest = activeChangeAlerts[0];
      res.send(`ALERT\n${latest.id}\n${latest.title}\n${latest.body}`);
      return;
    }

    res.send('NONE\n0\nNONE\nNONE');
  };

  app.get('/api/native-alert', handleNativeAlert);
  app.post('/api/native-alert', handleNativeAlert);

  // Firebase Cloud Messaging (FCM) Device Token Registration & Status Endpoints
  const MOBILE_FCM_CLIENT_PROJECT_ID = 'masjidtvclock';
  app.get('/api/fcm/status', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const activeDevices = Array.from(fcmTokenRegistry.values()).filter((d) => d.alertsEnabled).length;
    const sa = getFcmServiceAccount();
    const publicVapidKey = String(process.env.VITE_FIREBASE_VAPID_KEY || '').trim();
    const firestoreProjectId = FIREBASE_PROJECT_ID;
    const fcmProjectId = sa?.projectId || null;
    let oauthReady: boolean | null = null;
    if (req.query.checkAuth === '1' && sa) {
      const tok = await getFcmOAuthAccessToken(sa);
      oauthReady = Boolean(tok);
    }
    res.json({
      ok: true,
      fcmServerConfigured: Boolean(sa),
      vapidConfigured: Boolean(publicVapidKey),
      publicVapidKey: publicVapidKey || null,
      fcmProjectId,
      mobileFcmClientProjectId: MOBILE_FCM_CLIENT_PROJECT_ID,
      firestoreProjectId,
      appProjectId: firestoreProjectId,
      projectMatch: Boolean(fcmProjectId && fcmProjectId === MOBILE_FCM_CLIENT_PROJECT_ID),
      oauthReady,
      registeredDevices: activeDevices,
      channelId: FCM_NOTIFICATION_CHANNEL_ID,
      priority: 'HIGH',
      firestoreWatcherActive: true,
      firestoreWatcherIntervalSec: Math.round(SERVER_FIRESTORE_POLL_INTERVAL_MS / 1000),
      nativeAlertWindowMinutes: Math.round(NATIVE_ALERT_CHANGE_WINDOW_MS / 60000),
    });
  });

  app.post('/api/fcm/register', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawToken = req.body?.token;
    if (!isValidFcmToken(rawToken)) {
      res.status(400).json({ ok: false, error: 'Invalid FCM registration token format.' });
      return;
    }
    const token = rawToken.trim();
    const now = Date.now();
    const existing = fcmTokenRegistry.get(token);
    if (!existing && fcmTokenRegistry.size >= FCM_MAX_REGISTERED_TOKENS) {
      // Evict oldest entry to keep registry bounded
      const oldestKey = fcmTokenRegistry.keys().next().value;
      if (oldestKey) fcmTokenRegistry.delete(oldestKey);
    }
    fcmTokenRegistry.set(token, {
      token,
      platform: sanitizeFcmPlatform(req.body?.platform),
      brand: sanitizeDeviceBrand(req.body?.brand),
      alertsEnabled: req.body?.alertsEnabled !== false,
      registeredAt: existing?.registeredAt ?? now,
      updatedAt: now,
    });
    persistFcmTokenRegistry();
    res.json({
      ok: true,
      registeredDevices: fcmTokenRegistry.size,
      channelId: FCM_NOTIFICATION_CHANNEL_ID,
      fcmServerConfigured: Boolean(getFcmServiceAccount()),
    });
  });

  app.post('/api/fcm/unregister', (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const rawToken = req.body?.token;
    if (!isValidFcmToken(rawToken)) {
      res.status(400).json({ ok: false, error: 'Invalid FCM registration token format.' });
      return;
    }
    const removed = fcmTokenRegistry.delete(rawToken.trim());
    if (removed) persistFcmTokenRegistry();
    res.json({ ok: true, removed });
  });

  // Server-Side Gemini AI Assistant for Jama Masjid Kodwatand, TTPS Lalpania
  app.post('/api/ai/masjid-assistant', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const mode = String(req.body?.mode || 'seasonal_jamaat');
    const contextData = req.body?.context || {};

    let prompt = '';
    let fallbackText = '';

    if (mode === 'seasonal_jamaat') {
      const sunrise = String(contextData.sunrise || '05:57');
      const sunset = String(contextData.sunset || '17:08');
      const suggestions = Array.isArray(contextData.suggestions) ? contextData.suggestions : [];
      const summaryLines = suggestions
        .map(
          (s: any) =>
            `${s.prayerNameHi} (${s.prayerNameEn}): Current Jamaat ${s.currentJamaat} -> Suggested ${s.suggestedJamaat} (shift ${s.shiftMinutes >= 0 ? '+' : ''}${s.shiftMinutes} min)`
        )
        .join('; ');
      prompt = `You are the AI Committee Assistant for Jama Masjid Kodwatand, TTPS Lalpania (Bokaro, Jharkhand, India).
Today's Sunrise in Lalpania is ${sunrise} and Sunset is ${sunset}.
Calculated seasonal Jamaat recommendations: ${summaryLines || 'All Jamaat times are currently aligned with Sunrise/Sunset.'}
Write a concise, respectful 2-3 sentence advisory in simple Hindi (Devanagari) followed by 1 short English summary sentence explaining why shifting Fajr, Asr, or Isha Jamaat by 5-10 minutes helps worshippers in Lalpania during this season, and remind the Imam/Committee they can approve with 1 click.`;
      fallbackText =
        suggestions.length > 0
          ? `🕌 ललपनिया / बोकारो के मौजूदा सूर्योदय (${sunrise}) और सूर्यास्त (${sunset}) के मुताबिक़ नमाज़ियों की आसानी के लिए ${suggestions.map((s: any) => `${s.prayerNameHi} (${s.suggestedJamaat})`).join(', ')} के जमात वक़्त में 5–10 मिनट का बदलाव मुनासिब है। इमाम साहब या कमेटी एक क्लिक ("Approve & Apply") से इसे लागू कर सकते हैं।\n(Based on Lalpania's seasonal Sunrise & Sunset shift, adjusting Jamaat by 5–10 minutes keeps ample buffer before Tulu-e-Aftab and Gurub-e-Aftab.)`
          : `✅ माशाअल्लाह! ललपनिया के मौजूदा सूर्योदय (${sunrise}) और सूर्यास्त (${sunset}) के मुताबिक़ फ़ज्र, अस्र और इशा की जमात का वक़्त बिल्कुल मुनासिब है। अभी किसी बदलाव की ज़रूरत नहीं है।`;
    } else if (mode === 'ramadan_companion') {
      const hijriDate = String(contextData.hijriDate || '1447 AH');
      const nextEventName = String(contextData.nextEventName || 'Ramadan');
      const daysLeft = Number(contextData.daysLeft ?? 15);
      prompt = `You are the Islamic Companion for Jama Masjid Kodwatand, TTPS Lalpania.
Today's Hijri date is ${hijriDate}. The upcoming Islamic occasion is ${nextEventName} in ${daysLeft} days.
Write a short, heartwarming 2-3 sentence spiritual reminder in simple Hindi (Devanagari) about preparing for ${nextEventName}, the importance of punctual Jamaat prayer and Dua, plus 1 short English line.`;
      fallbackText = `🌙 आज हिजरी तारीख़ ${hijriDate} है और आगामी मुबारक मौक़ा "${nextEventName}" (${daysLeft} दिन बाक़ी) क़रीब आ रहा है। अल्लाह तआला हम सबको जमात के साथ पाबंदी से नमाज़ पढ़ने, नेक अमल करने और दुआओं में मस्जिद व उम्मत को याद रखने की तौफ़ीक़ अता फ़रमाए। आमीन!`;
    } else if (mode === 'zakat_advisor') {
      const netWorth = Number(contextData.netZakatableWorthInr || 0);
      const zakatDue = Number(contextData.zakatPayableInr || 0);
      const isFarz = Boolean(contextData.isZakatFarz);
      const fitrahTotal = Number(contextData.totalFitrahInr || 0);
      prompt = `You are the Hanafi Zakat & Sadqah-e-Fitr Advisor for Jama Masjid Kodwatand, TTPS Lalpania.
A worshipper calculated: Net Zakatable Wealth = ₹${netWorth.toLocaleString('en-IN')}, Zakat Eligibility (Hanafi Silver Nisab 52.5 Tola / 612.36g) = ${isFarz ? 'Eligible (Farz)' : 'Below Nisab'}, 2.5% Zakat = ₹${zakatDue.toLocaleString('en-IN')}, Sadqah-e-Fitr Total = ₹${fitrahTotal.toLocaleString('en-IN')}.
Give a clear, reassuring 2-3 sentence explanation in simple Hindi (Devanagari) of who deserves Zakat/Fitrah (गरीब, यतीम, मिस्कीन, ज़रूरतमंद) and why paying Sadqah-e-Fitr before Eid Namaz is important.`;
      fallbackText = isFarz
        ? `🧮 हनफ़ी निसाब (52.5 तोला चाँदी) के मुताबिक़ आपकी कुल ज़कात ₹${zakatDue.toLocaleString('en-IN')} (2.5%) और सदक़ा-ए-फ़ित्र ₹${fitrahTotal.toLocaleString('en-IN')} बनता है। ज़कात और फ़ितरा अपने इलाक़े के ग़रीबों, यतीमों, मिस्कीनों और मदरसे के ज़रूरतमंद तलबा को दें, और सदक़ा-ए-फ़ित्र ईद की नमाज़ से पहले अदा करना वाजिब है।`
        : `🧮 आपकी कुल मालियत अभी चाँदी के निसाब (52.5 तोला / 612.36 ग्राम) से कम है, इसलिए आप पर 2.5% ज़कात फ़र्ज़ नहीं है; अलबत्ता नफ़्ल सदक़ा और रमज़ान में सदक़ा-ए-फ़ित्र (₹${fitrahTotal.toLocaleString('en-IN')}) अदा करना बहुत सवाब का काम है।`;
    } else {
      res.status(400).json({ ok: false, error: 'Unsupported AI mode' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.json({ ok: true, text: fallbackText, source: 'fallback' });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: prompt,
        config: {
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
        },
      });
      const aiText = (response.text || '').trim();
      res.json({
        ok: true,
        text: aiText || fallbackText,
        source: aiText ? 'gemini' : 'fallback',
      });
    } catch {
      res.json({ ok: true, text: fallbackText, source: 'fallback' });
    }
  });

  // Server-Side Gemini AI Announcement Writer for MASJID TV Settings & Mobile Admin
  app.post('/api/ai/announcement-assist', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const action = isValidAnnouncementAiAction(body.action) ? body.action : 'expand';
    const maxLen = Math.max(
      80,
      Math.min(DEFAULT_ANNOUNCEMENT_MAX_LEN, Number(body.maxLength) || DEFAULT_ANNOUNCEMENT_MAX_LEN)
    );

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        ok: false,
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const { systemInstruction, userPrompt } = buildAnnouncementAiPrompt({
      action,
      draftText: typeof body.draftText === 'string' ? body.draftText : '',
      topic: typeof body.topic === 'string' ? body.topic : '',
      masjidName: typeof body.masjidName === 'string' ? body.masjidName : 'Jama Masjid',
      jumahAdhan: typeof body.jumahAdhan === 'string' ? body.jumahAdhan : '12:45',
      jumahJamaat: typeof body.jumahJamaat === 'string' ? body.jumahJamaat : '13:15',
      hijriDate: typeof body.hijriDate === 'string' ? body.hijriDate : '',
      appLanguage: body.appLanguage === 'hi' ? 'hi' : 'en',
      maxLength: maxLen,
    });

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const invokeGemini = async () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              announcement: {
                type: Type.STRING,
                description: 'Primary ticker-ready announcement text (plain text, no markdown).',
              },
              variants: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 2 concise alternative phrasings.',
              },
            },
            required: ['announcement', 'variants'],
          },
        },
      });

    try {
      let response;
      try {
        response = await invokeGemini();
      } catch (firstErr) {
        const info = formatGeminiErrorMessage(firstErr);
        if (info.status === 400 || info.status === 403 || info.status === 404 || info.status === 429) {
          throw firstErr;
        }
        await new Promise((r) => setTimeout(r, 350));
        response = await invokeGemini();
      }

      const rawText = (response.text ?? '').trim();
      let parsedAnnouncement = '';
      let parsedVariants: unknown = [];

      if (rawText) {
        try {
          const json = JSON.parse(rawText);
          parsedAnnouncement = sanitizeAiAnnouncementOutput(
            typeof json?.announcement === 'string' ? json.announcement : rawText,
            maxLen
          );
          parsedVariants = json?.variants;
        } catch {
          parsedAnnouncement = sanitizeAiAnnouncementOutput(rawText, maxLen);
        }
      }

      if (!parsedAnnouncement) {
        res.status(502).json({
          ok: false,
          code: 'EMPTY_AI_RESPONSE',
          error: 'AI returned an empty announcement. Please try again.',
        });
        return;
      }

      const variants = normalizeAiVariants(parsedVariants, parsedAnnouncement, maxLen);
      res.json({
        ok: true,
        announcement: parsedAnnouncement,
        variants,
        source: 'gemini',
      });
    } catch (err) {
      const errInfo = formatGeminiErrorMessage(err);
      res.status(errInfo.status).json({
        ok: false,
        code: errInfo.code,
        error: errInfo.message,
      });
    }
  });

  // Direct UTF-8 (with BOM) Ramadan CSV Template Attachment Download (Mobile APK, Mobile Browsers, & Desktop)
  const handleRamadanCsvTemplateDownload = (req: express.Request, res: express.Response) => {
    const rawYear = Number.parseInt(String(req.query.hijriYear ?? '1448'), 10);
    const hijriYear = Number.isFinite(rawYear) && rawYear >= 1400 && rawYear <= 1600 ? rawYear : 1448;
    const rawStart = String(req.query.startDate ?? '').trim();
    const startMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(rawStart);
    let startUtcMs = Date.UTC(2027, 1, 8);
    if (startMatch) {
      const y = Number.parseInt(startMatch[1], 10);
      const m = Number.parseInt(startMatch[2], 10);
      const d = Number.parseInt(startMatch[3], 10);
      const probe = new Date(Date.UTC(y, m - 1, d));
      if (probe.getUTCFullYear() === y && probe.getUTCMonth() === m - 1 && probe.getUTCDate() === d) {
        startUtcMs = probe.getTime();
      }
    }
    const totalDays = String(req.query.totalDays ?? '30') === '29' ? 29 : 30;
    const rawCompact = typeof req.query.e === 'string' ? req.query.e.slice(0, 1400) : '';
    const tokens = rawCompact ? rawCompact.split(',').slice(0, totalDays) : [];
    const expandHHMM = (digits: string): string => {
      const clean = digits.replace(/\D/g, '');
      if (clean.length !== 4) return '';
      const hh = Number.parseInt(clean.slice(0, 2), 10);
      const mm = Number.parseInt(clean.slice(2, 4), 10);
      if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return '';
      return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
    };

    const lines: string[] = ['Date,Sehri End Time,Iftar Time'];
    for (let i = 0; i < totalDays; i++) {
      const dt = new Date(startUtcMs + i * 86_400_000);
      const iso = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}-${String(
        dt.getUTCDate()
      ).padStart(2, '0')}`;
      const tok = tokens[i] || '';
      const [rawS = '', rawI = ''] = tok.split('-');
      lines.push(`${iso},${expandHHMM(rawS)},${expandHHMM(rawI)}`);
    }

    const csvBuf = Buffer.from(`\uFEFF${lines.join('\r\n')}\r\n`, 'utf8');
    const filename = `Ramadan-${hijriYear}-Sehri-Iftar-Template.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Length', String(csvBuf.length));
    res.setHeader('Cache-Control', 'no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (req.method === 'HEAD') {
      res.status(200).end();
      return;
    }
    res.status(200).send(csvBuf);
  };
  app.get('/api/ramadan-csv-template', handleRamadanCsvTemplateDownload);
  app.head('/api/ramadan-csv-template', handleRamadanCsvTemplateDownload);

  // Server-Side Gemini AI Column Recognition for Ramadan Sehri & Iftar CSV Uploads
  app.post('/api/ai/recognize-ramadan-csv', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};

    if (!Array.isArray(body.headers) || body.headers.length === 0) {
      res.status(400).json({
        ok: false,
        code: 'INVALID_HEADERS',
        error: 'CSV headers must be a non-empty array.',
      });
      return;
    }

    const headers: string[] = body.headers
      .slice(0, 25)
      .map((h: unknown) => (typeof h === 'string' ? h.trim().slice(0, 80) : ''));

    if (headers.every((h) => !h)) {
      res.status(400).json({
        ok: false,
        code: 'EMPTY_HEADERS',
        error: 'CSV header row is empty.',
      });
      return;
    }

    const sampleRows: string[][] = Array.isArray(body.sampleRows)
      ? body.sampleRows
          .slice(0, 5)
          .filter((r: unknown): r is unknown[] => Array.isArray(r))
          .map((row: unknown[]) =>
            row
              .slice(0, headers.length)
              .map((cell: unknown) => (typeof cell === 'string' ? cell.trim().slice(0, 80) : ''))
          )
      : [];

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        ok: false,
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const systemInstruction = [
      'You identify column indices in a Masjid Ramadan Sehri & Iftar CSV file.',
      'You MUST inspect BOTH the column header names (which may be renamed, abbreviated, or in English, Hindi, Urdu, Hinglish, or Arabic) AND the sample cell values.',
      'Identify 3 distinct 0-based column indices:',
      '1. dateColIndex: Calendar date column (e.g., Date, Tarikh, Roza Date, तारीख, 2027-02-08, 08/02/2027).',
      '2. sehriColIndex: Pre-dawn Sehri/Suhoor/Sahur/Imsak end time column (early morning time, e.g., 04:45, 4:45 AM, सेहरी).',
      '3. iftarColIndex: Sunset Iftar/Maghrib opening time column (evening time, e.g., 17:58, 5:58 PM, इफ़्तार).',
      'Return -1 for any column that genuinely does not exist. Never assign the same non-negative index to two fields.',
      'Keep notes to one brief plain-text sentence (under 110 characters).',
    ].join('\n');

    const userPrompt = JSON.stringify({
      headers: headers.map((name, index) => ({ index, name })),
      sampleRows,
    });

    const invokeGemini = async () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              dateColIndex: {
                type: Type.INTEGER,
                description: '0-based index of the Date column, or -1 if not found.',
              },
              sehriColIndex: {
                type: Type.INTEGER,
                description: '0-based index of the Sehri End Time column, or -1 if not found.',
              },
              iftarColIndex: {
                type: Type.INTEGER,
                description: '0-based index of the Iftar Time column, or -1 if not found.',
              },
              confidence: {
                type: Type.STRING,
                description: 'One of: high, medium, low.',
              },
              notes: {
                type: Type.STRING,
                description: 'Short plain-text explanation of how columns were matched.',
              },
            },
            required: ['dateColIndex', 'sehriColIndex', 'iftarColIndex', 'confidence', 'notes'],
          },
        },
      });

    try {
      let response;
      try {
        response = await invokeGemini();
      } catch (firstErr) {
        const info = formatGeminiErrorMessage(firstErr);
        if (info.status === 400 || info.status === 403 || info.status === 404 || info.status === 429) {
          throw firstErr;
        }
        await new Promise((r) => setTimeout(r, 350));
        response = await invokeGemini();
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        res.status(502).json({
          ok: false,
          code: 'EMPTY_AI_RESPONSE',
          error: 'AI returned an empty column recognition response.',
        });
        return;
      }

      const parsed = JSON.parse(rawText);
      const clampIndex = (val: unknown): number => {
        if (typeof val !== 'number' || !Number.isInteger(val)) return -1;
        if (val < 0 || val >= headers.length) return -1;
        return val;
      };

      const dateCol = clampIndex(parsed?.dateColIndex);
      let sehriCol = clampIndex(parsed?.sehriColIndex);
      let iftarCol = clampIndex(parsed?.iftarColIndex);

      // Guarantee distinct non-negative column indices
      if (sehriCol !== -1 && sehriCol === dateCol) sehriCol = -1;
      if (iftarCol !== -1 && (iftarCol === dateCol || iftarCol === sehriCol)) iftarCol = -1;

      const confidenceRaw = typeof parsed?.confidence === 'string' ? parsed.confidence.toLowerCase() : 'medium';
      const confidence: 'high' | 'medium' | 'low' =
        confidenceRaw === 'high' || confidenceRaw === 'low' ? confidenceRaw : 'medium';
      const notes =
        typeof parsed?.notes === 'string'
          ? parsed.notes.replace(/[\r\n]+/g, ' ').trim().slice(0, 140)
          : '';

      res.json({
        ok: true,
        mapping: { dateCol, sehriCol, iftarCol },
        confidence,
        notes,
        source: 'gemini-ai',
      });
    } catch (err) {
      const errInfo = formatGeminiErrorMessage(err);
      res.status(errInfo.status).json({
        ok: false,
        code: errInfo.code,
        error: errInfo.message,
      });
    }
  });

  // Server-Side Gemini AI Smart Voice Assistant for Athan & Jamaat Time Management
  app.post('/api/ai/voice-command', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const utterance = typeof body.utterance === 'string' ? body.utterance.trim().slice(0, 400) : '';
    const appLanguage: 'en' | 'hi' = body.appLanguage === 'en' ? 'en' : 'hi';
    const rawPrayers = Array.isArray(body.prayers) ? body.prayers : [];
    const pendingChanges: VoiceProposedChange[] = Array.isArray(body.pendingChanges)
      ? body.pendingChanges.slice(0, 10)
      : [];
    const history = Array.isArray(body.history) ? body.history.slice(-6) : [];

    if (!utterance) {
      res.status(400).json({ ok: false, code: 'EMPTY_UTTERANCE', error: 'Voice command cannot be empty.' });
      return;
    }

    if (rawPrayers.length < 5) {
      res.status(400).json({ ok: false, code: 'INVALID_PRAYERS', error: 'Current 5-prayer schedule is required.' });
      return;
    }

    const sanitizedPrayers = rawPrayers.slice(0, 5).map((p: Record<string, unknown>, idx: number) => ({
      name: String(p?.name || VOICE_PRAYER_METAS[idx].nameEn).slice(0, 40),
      hindi: String(p?.hindi || VOICE_PRAYER_METAS[idx].nameHi).slice(0, 40),
      adhan: /^\d{2}:\d{2}$/.test(String(p?.adhan || '')) ? String(p.adhan) : '05:00',
      jamaat: /^\d{2}:\d{2}$/.test(String(p?.jamaat || '')) ? String(p.jamaat) : '05:30',
    }));

    // Fast, deterministic confirmation/cancellation handling when changes are already pending
    if (pendingChanges.length > 0) {
      const quickDecision = detectConfirmationIntent(utterance);
      const hasDevanagari = /[\u0900-\u097F]/.test(utterance);
      const replyLang: VoiceLanguageStyle = hasDevanagari ? 'hi' : appLanguage === 'en' ? 'en' : 'hinglish';
      if (quickDecision === 'confirm') {
        res.json({
          ok: true,
          intent: 'confirm_pending',
          language: replyLang,
          replyText:
            replyLang === 'hi'
              ? 'जी, बदलाव लागू किया जा रहा है।'
              : replyLang === 'en'
                ? 'Applying your confirmed prayer time update.'
                : 'Ji, aapka badlav apply kiya ja raha hai.',
          needsClarification: false,
          changes: pendingChanges,
          source: 'gemini',
        });
        return;
      }
      if (quickDecision === 'cancel') {
        res.json({
          ok: true,
          intent: 'cancel_pending',
          language: replyLang,
          replyText:
            replyLang === 'hi'
              ? 'ठीक है, बदलाव रद्द कर दिया गया है। कोई समय नहीं बदला गया।'
              : replyLang === 'en'
                ? 'Okay, cancelled. No prayer times were changed.'
                : 'Theek hai, badlav cancel kar diya gaya hai. Koi waqt nahi badla gaya.',
          needsClarification: false,
          changes: [],
          source: 'gemini',
        });
        return;
      }
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        ok: false,
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    const scheduleSummary = sanitizedPrayers
      .map(
        (p: { name: string; hindi: string; adhan: string; jamaat: string }, idx: number) =>
          `${idx + 1}. ${VOICE_PRAYER_METAS[idx].key.toUpperCase()} (${p.name} / ${p.hindi}): Adhan=${p.adhan}, Jamaat=${p.jamaat}`
      )
      .join('\n');

    const pendingSummary =
      pendingChanges.length > 0
        ? `\nCurrently awaiting user confirmation for:\n${pendingChanges
            .map((c) => `- ${c.prayerNameEn} ${c.field}: ${c.oldTime12} -> ${c.newTime12}`)
            .join('\n')}`
        : '';

    const conversationContext =
      history.length > 0
        ? `\nRecent conversation:\n${history
            .map((m: { role?: string; text?: string }) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${String(m.text || '').slice(0, 200)}`)
            .join('\n')}`
        : '';

    const systemInstruction = [
      'You are the Smart AI Masjid Voice Assistant for an Android TV Prayer Clock.',
      'You understand Hindi (Devanagari), Hinglish (Roman Hindi), Urdu-inflected Hindi, and English naturally.',
      'Handle everyday conversational speech, accent variations, and Hindi time phrases:',
      '- Prayer aliases: Fajr/Fajar/Fazar/फ़ज्र -> "fajr"; Zuhr/Zohar/Dhuhr/ज़ोहर -> "zuhr"; Asr/Asar/अस्र -> "asr"; Maghrib/Magrib/मग़रिब -> "maghrib"; Isha/Esha/इशा -> "isha"; all prayers / sabhi namazon / saari namazen / paanchon namaz -> "all".',
      '- Field aliases: Azaan/Adhan/Azan/अज़ान -> "adhan"; Jamaat/Jamat/जमात/namaz -> "jamaat".',
      '- Hindi clock expressions: "sawa 5" = "5:15", "saadhe 1" = "1:30", "paune 7" = "6:45", "dedh baje" = "1:30", "dhai baje" = "2:30", "7 baje" = "7:00".',
      '- Relative shifts: "aage kar do / late kar do / badha do / baad kar do" = POSITIVE deltaMinutes (+N); "peeche kar do / jaldi kar do / pehle kar do / kam kar do / ghata do" = NEGATIVE deltaMinutes (-N).',
      '- CRITICAL RULE FOR CHANGES: Whenever the user clearly specifies a prayer (or all prayers), Adhan/Jamaat, and a fixed time or minute shift, you MUST set intent="propose_change", needsClarification=false, AND populate the "operations" array with at least one operation object!',
      '  Examples:',
      '  1) "Fajr ki jamaat 5:45 kar do" -> intent="propose_change", needsClarification=false, operations=[{"prayer":"fajr","field":"jamaat","mode":"set_fixed","time":"5:45","meridiem":"unspecified"}], replyText="Kya aap Fajr ki jamaat ka waqt 5:45 AM karna chahte hain?"',
      '  2) "Asr ki azaan 10 minute aage kar do" -> intent="propose_change", needsClarification=false, operations=[{"prayer":"asr","field":"adhan","mode":"shift_minutes","deltaMinutes":10}], replyText="Kya aap Asr ki azaan ka waqt 10 minute aage karna chahte hain?"',
      '  3) "Aaj se sabhi namazon ki jamaat 5 minute aage kar do" -> intent="propose_change", needsClarification=false, operations=[{"prayer":"all","field":"jamaat","mode":"shift_minutes","deltaMinutes":5}], replyText="Kya aap sabhi namazon ki jamaat ka waqt 5 minute aage karna chahte hain?"',
      '- NEVER apply changes directly; always ask a polite confirmation question in replyText repeating the exact prayer, Adhan/Jamaat type, and resulting 12-hour time with AM/PM.',
      '- For questions like "Fajr ka jamaat time kya hai?", return intent="query_time", operations=[], needsClarification=false, and answer directly using the Current Schedule below (convert 24h times to clear 12h AM/PM).',
      '- If the user asks to undo / revert the last change ("pichla badlav wapas karo", "undo kar do"), return intent="undo_last", operations=[], needsClarification=false.',
      '- If there are pending changes awaiting confirmation and the user agrees ("haan", "yes", "kar do"), return intent="confirm_pending", operations=[]. If they decline ("nahi", "cancel"), return intent="cancel_pending", operations=[].',
      '- CRITICAL SAFETY: ONLY use intent="clarify" (with needsClarification=true, operations=[]) if the prayer name, Adhan vs Jamaat, or target time/minutes is genuinely missing or ambiguous.',
      '- Language matching: Match the user script/style. If the user spoke Devanagari Hindi, respond in clean Devanagari Hindi (language="hi"). If Hinglish, respond in natural warm Hinglish (language="hinglish"). If pure English, respond in English (language="en"). Keep replyText concise (1-2 sentences, easy to read aloud via TTS).',
    ].join('\n');

    const userPrompt = [
      `Current Masjid Prayer Schedule (24-hour HH:MM):`,
      scheduleSummary,
      pendingSummary,
      conversationContext,
      `\nLatest User Voice Command: "${utterance}"`,
    ]
      .filter(Boolean)
      .join('\n');

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });

    const invokeVoiceGemini = async () =>
      ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: userPrompt,
        config: {
          systemInstruction,
          thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              intent: {
                type: Type.STRING,
                enum: [
                  'propose_change',
                  'query_time',
                  'confirm_pending',
                  'cancel_pending',
                  'clarify',
                  'undo_last',
                  'unsupported',
                ],
                description: 'Classified user intent',
              },
              language: {
                type: Type.STRING,
                enum: ['hi', 'hinglish', 'en'],
                description: 'Response language style matching the user',
              },
              replyText: {
                type: Type.STRING,
                description:
                  'Natural conversational response or confirmation question in the user language (1-2 short sentences, plain text only).',
              },
              needsClarification: {
                type: Type.BOOLEAN,
              },
              clarificationQuestion: {
                type: Type.STRING,
              },
              operations: {
                type: Type.ARRAY,
                description:
                  'Required non-empty list of prayer timing edits whenever intent is propose_change; empty array otherwise.',
                items: {
                  type: Type.OBJECT,
                  properties: {
                    prayer: {
                      type: Type.STRING,
                      enum: ['fajr', 'zuhr', 'asr', 'maghrib', 'isha', 'all'],
                    },
                    field: {
                      type: Type.STRING,
                      enum: ['adhan', 'jamaat'],
                    },
                    mode: {
                      type: Type.STRING,
                      enum: ['set_fixed', 'shift_minutes'],
                    },
                    time: {
                      type: Type.STRING,
                      description: 'Target time such as 5:15, 13:30, or 7:00 when mode is set_fixed',
                    },
                    meridiem: {
                      type: Type.STRING,
                      enum: ['AM', 'PM', 'unspecified'],
                    },
                    deltaMinutes: {
                      type: Type.INTEGER,
                      description: 'Signed minute offset when mode is shift_minutes (+10 for later, -10 for earlier)',
                    },
                  },
                  required: ['prayer', 'field', 'mode'],
                },
              },
            },
            required: ['intent', 'language', 'replyText', 'needsClarification', 'operations'],
          },
        },
      });

    try {
      let response: Awaited<ReturnType<typeof invokeVoiceGemini>> | null = null;
      let lastErr: unknown = null;
      const retryDelays = [0, 700, 1400];
      for (let attempt = 0; attempt < retryDelays.length; attempt++) {
        if (retryDelays[attempt] > 0) {
          await new Promise((r) => setTimeout(r, retryDelays[attempt]));
        }
        try {
          response = await invokeVoiceGemini();
          lastErr = null;
          break;
        } catch (err) {
          lastErr = err;
          const info = formatGeminiErrorMessage(err);
          if (info.status === 400 || info.status === 403 || info.status === 404 || info.status === 429) {
            break;
          }
        }
      }
      if (!response) {
        throw lastErr;
      }

      const rawText = (response.text || '').trim();
      const parsed = JSON.parse(rawText || '{}') as {
        intent?: string;
        language?: string;
        replyText?: string;
        needsClarification?: boolean;
        clarificationQuestion?: string;
        operations?: Array<Record<string, unknown>>;
      };

      const language: VoiceLanguageStyle =
        parsed.language === 'hi' || parsed.language === 'en' ? parsed.language : 'hinglish';
      let intent = String(parsed.intent || 'clarify');
      let replyText = String(parsed.replyText || '').trim();
      let needsClarification = Boolean(parsed.needsClarification);
      let clarificationQuestion = parsed.clarificationQuestion
        ? String(parsed.clarificationQuestion).trim()
        : undefined;
      let changes: VoiceProposedChange[] = [];
      let safetyWarning: string | undefined;

      if (intent === 'propose_change') {
        const rawOps: VoiceRawOperation[] = Array.isArray(parsed.operations)
          ? parsed.operations
              .map((op) => {
                const prayer = normalizePrayerKey(op?.prayer);
                const field = op?.field === 'adhan' || op?.field === 'jamaat' ? op.field : null;
                const mode = op?.mode === 'set_fixed' || op?.mode === 'shift_minutes' ? op.mode : null;
                if (!prayer || !field || !mode) return null;
                const meridiem =
                  op?.meridiem === 'AM' || op?.meridiem === 'PM' ? op.meridiem : 'unspecified';
                return {
                  prayer,
                  field,
                  mode,
                  time: typeof op?.time === 'string' ? op.time : undefined,
                  meridiem,
                  deltaMinutes:
                    typeof op?.deltaMinutes === 'number' && Number.isFinite(op.deltaMinutes)
                      ? Math.round(op.deltaMinutes)
                      : undefined,
                } as VoiceRawOperation;
              })
              .filter((x): x is VoiceRawOperation => x !== null)
          : [];

        const validated = buildProposedPrayerChanges(sanitizedPrayers, rawOps);
        if (validated.changes.length === 0) {
          intent = 'clarify';
          needsClarification = true;
          if (validated.errorReason === 'already_at_target_time') {
            replyText =
              language === 'hi'
                ? 'यह नमाज़ पहले से ही उसी समय पर सेट है। क्या आप कोई और समय रखना चाहते हैं?'
                : language === 'en'
                  ? 'That prayer is already set to that exact time. Would you like a different time?'
                  : 'Yeh namaz pehle se usi waqt par set hai. Kya aap koi aur samay set karna chahte hain?';
          } else if (validated.errorReason === 'outside_prayer_window' || validated.errorReason === 'delta_too_large') {
            replyText =
              language === 'hi'
                ? 'यह समय इस नमाज़ के सामान्य वक़्त से बाहर लग रहा है। कृपया सही AM/PM और समय दोबारा बताएँ।'
                : language === 'en'
                  ? 'That time seems outside the normal window for this prayer. Please clarify the exact time with AM or PM.'
                  : 'Yeh waqt is namaz ke normal time se bahar lag raha hai. Kripya sahi time aur AM/PM dobara batayein.';
          } else {
            replyText =
              clarificationQuestion ||
              replyText ||
              (language === 'hi'
                ? 'कृपया नमाज़ का नाम, अज़ान या जमात, और सही समय स्पष्ट रूप से बताएँ।'
                : 'Kripya namaz ka naam, Azaan ya Jamaat, aur sahi samay saaf batayein.');
          }
          clarificationQuestion = replyText;
        } else {
          changes = validated.changes;
          safetyWarning = validated.safetyWarning;
          // Ensure the confirmation prompt always reflects the exact validated 12h time
          if (!replyText) {
            const first = changes[0];
            replyText =
              changes.length === 1
                ? language === 'hi'
                  ? `क्या आप ${first.prayerNameHi} की ${first.field === 'adhan' ? 'अज़ान' : 'जमात'} का वक़्त ${first.newTime12} करना चाहते हैं?`
                  : `Kya aap ${first.prayerNameEn} ki ${first.field === 'adhan' ? 'azaan' : 'jamaat'} ka waqt ${first.newTime12} karna chahte hain?`
                : language === 'hi'
                  ? `क्या आप इन ${changes.length} नमाज़ों के समय में बदलाव की पुष्टि करते हैं?`
                  : `Kya aap in ${changes.length} namazon ke waqt mein badlav confirm karna chahte hain?`;
          }
        }
      } else if (intent === 'confirm_pending') {
        changes = pendingChanges;
      }

      res.json({
        ok: true,
        intent,
        language,
        replyText:
          replyText ||
          (language === 'hi'
            ? 'कृपया अपना आदेश दोबारा बोलें।'
            : 'Kripya apna command dobara bolein.'),
        needsClarification,
        clarificationQuestion,
        safetyWarning,
        changes,
        source: 'gemini',
      });
    } catch (err) {
      const errInfo = formatGeminiErrorMessage(err);
      res.status(errInfo.status).json({
        ok: false,
        code: errInfo.code,
        error: errInfo.message,
      });
    }
  });

  // Server-Side Audio Transcription Fallback for Android TV WebView / Browsers without SpeechRecognition
  app.post('/api/ai/voice-transcribe', express.json({ limit: '5mb' }), async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const audioBase64 = typeof body.audioBase64 === 'string' ? body.audioBase64.trim() : '';
    const rawMime = typeof body.mimeType === 'string' ? body.mimeType.trim().toLowerCase().split(';')[0] : 'audio/webm';
    const allowedMimes = new Set(['audio/webm', 'audio/ogg', 'audio/wav', 'audio/mp4', 'audio/mpeg']);
    const mimeType = allowedMimes.has(rawMime) ? rawMime : 'audio/webm';

    if (!audioBase64 || audioBase64.length < 100 || audioBase64.length > 4_500_000) {
      res.status(400).json({ ok: false, code: 'INVALID_AUDIO', error: 'Valid audio clip is required.' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        ok: false,
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured. Please check Settings > Secrets.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const response = await ai.models.generateContent({
        model: 'gemini-3.5-transcribe',
        contents: {
          parts: [
            {
              inlineData: {
                mimeType,
                data: audioBase64,
              },
            },
            {
              text: 'Transcribe this Hindi, Hinglish, or English voice command for a Masjid prayer clock accurately. Preserve prayer names (Fajr, Zuhr, Asr, Maghrib, Isha, Azaan, Jamaat) and exact numbers/times. Return only the spoken transcript with no commentary.',
            },
          ],
        },
      });
      const transcript = (response.text || '').trim();
      res.json({ ok: true, transcript, source: 'gemini' });
    } catch (err) {
      const errInfo = formatGeminiErrorMessage(err);
      res.status(errInfo.status).json({
        ok: false,
        code: errInfo.code,
        error: errInfo.message,
      });
    }
  });

  // Server-Side Natural Hindi/Hinglish Text-to-Speech (gemini-3.8-flash-lite-tts)
  app.post('/api/ai/voice-tts', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const body = req.body || {};
    const text = typeof body.text === 'string' ? body.text.trim().slice(0, 1200) : '';
    const allowedVoices = new Set(['Puck', 'Charon', 'Kore', 'Fenrir', 'Zephyr']);
    const voiceName =
      typeof body.voiceName === 'string' && allowedVoices.has(body.voiceName)
        ? body.voiceName
        : 'Kore';
    const voiceStyle =
      typeof body.style === 'string' && body.style.trim().length > 0
        ? body.style.trim().slice(0, 320)
        : 'Warm, calm, clear, respectful Hindi and Hinglish Masjid voice assistant';
    if (!text) {
      res.status(400).json({ ok: false, code: 'EMPTY_TEXT', error: 'Text is required for speech generation.' });
      return;
    }
    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        ok: false,
        code: 'MISSING_API_KEY',
        error: 'Gemini API key is not configured.',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({
        apiKey: process.env.GEMINI_API_KEY,
        apiVersion: 'v1beta',
        httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
      });
      const ttsConfig = {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      };
      let response;
      const tryTtsModel = async (modelName: string) => {
        try {
          return await ai.models.generateContent({
            model: modelName,
            contents: [
              {
                role: 'user',
                parts: [
                  {
                    text,
                    speechMetadata: {
                      style: voiceStyle,
                    },
                  } as { text: string; speechMetadata?: { style?: string } },
                ],
              },
            ],
            config: ttsConfig,
          });
        } catch (firstErr) {
          const info = formatGeminiErrorMessage(firstErr);
          if (info.status === 400) {
            return await ai.models.generateContent({
              model: modelName,
              contents: [{ role: 'user', parts: [{ text }] }],
              config: ttsConfig,
            });
          }
          throw firstErr;
        }
      };

      try {
        response = await tryTtsModel('gemini-3.8-flash-lite-tts');
      } catch (liteErr) {
        const info = formatGeminiErrorMessage(liteErr);
        if (info.status === 429) {
          response = await tryTtsModel('gemini-3.8-flash-tts');
        } else {
          throw liteErr;
        }
      }
      const inlineAudio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData;
      const base64Audio = inlineAudio?.data;
      if (!base64Audio) {
        res.status(502).json({ ok: false, code: 'EMPTY_TTS', error: 'TTS audio was not returned.' });
        return;
      }
      res.json({
        ok: true,
        audioBase64: base64Audio,
        mimeType: inlineAudio?.mimeType || 'audio/wav',
        source: 'gemini',
      });
    } catch (err) {
      const errInfo = formatGeminiErrorMessage(err);
      res.status(errInfo.status).json({
        ok: false,
        code: errInfo.code,
        error: errInfo.message,
      });
    }
  });

  const distPath = path.resolve(__dirname, 'dist');
  const publicPath = path.resolve(__dirname, 'public');
  const distIndex = path.join(distPath, 'index.html');
  const primaryApkPath = path.join(publicPath, 'MasjidTV-AndroidTV.apk');

  const apkDigestCache = new Map<string, { mtimeMs: number; size: number; sha256: string }>();
  const apkFreshnessCache = new Map<string, { mtimeMs: number; size: number; fresh: boolean }>();

  const isConfinedToDir = (candidatePath: string, baseDir: string): boolean => {
    const resolvedBase = path.resolve(baseDir);
    const resolvedCandidate = path.resolve(candidatePath);
    return resolvedCandidate.startsWith(resolvedBase + path.sep);
  };

  const hasValidApkZipHeader = (filePath: string): boolean => {
    let fd: number | null = null;
    try {
      fd = fs.openSync(filePath, 'r');
      const header = Buffer.alloc(4);
      const bytesRead = fs.readSync(fd, header, 0, 4, 0);
      return bytesRead === 4 && header[0] === 0x50 && header[1] === 0x4b && header[2] === 0x03 && header[3] === 0x04;
    } catch {
      return false;
    } finally {
      if (fd !== null) {
        try {
          fs.closeSync(fd);
        } catch {
          // ignore close error
        }
      }
    }
  };

  const getCachedApkSha256 = (filePath: string, mtimeMs: number, size: number): string => {
    const existing = apkDigestCache.get(filePath);
    if (existing && existing.mtimeMs === mtimeMs && existing.size === size) {
      return existing.sha256;
    }
    const sha256 = crypto.createHash('sha256').update(fs.readFileSync(filePath)).digest('hex');
    apkDigestCache.set(filePath, { mtimeMs, size, sha256 });
    return sha256;
  };

  const resolveValidApkFile = (
    requestedName: string,
    allowTvFallback = true
  ): { filePath: string; fileName: string; size: number; mtimeMs: number; lastModified: string; sha256: string; isMobile: boolean } | null => {
    const rawTrimmed = String(requestedName || '').trim();
    const isMobileRequest = /mobile/i.test(rawTrimmed);
    const effectiveAllowTvFallback = isMobileRequest ? false : allowTvFallback;
    const mappedName = isMobileRequest
      ? MOBILE_APK_SOURCE_FILENAME
      : rawTrimmed || 'MasjidTV-AndroidTV.apk';
    const safeName = sanitizeRequestedApkFilename(path.basename(mappedName));
    if (!safeName) {
      if (!effectiveAllowTvFallback) return null;
    }
    const resolvedName = safeName || 'MasjidTV-AndroidTV.apk';
    const distCandidate = path.resolve(distPath, resolvedName);
    const publicCandidate = path.resolve(publicPath, resolvedName);
    const hasFreshDistBuild = fs.existsSync(path.join(distPath, 'assets'));

    // Determine expected JS bundle filename from dist/index.html when present so a stale APK copy is never preferred
    let expectedDistJsMarker: string | null = null;
    if (hasFreshDistBuild && fs.existsSync(distIndex)) {
      try {
        const htmlTxt = fs.readFileSync(distIndex, 'utf8');
        const jsMatch = htmlTxt.match(/assets\/(index-[^"']+\.js)/);
        if (jsMatch && jsMatch[1]) {
          expectedDistJsMarker = `assets/www/assets/${jsMatch[1]}`;
        }
      } catch {
        expectedDistJsMarker = null;
      }
    }

    const apkContainsEntryMarker = (filePath: string, marker: string): boolean => {
      try {
        const buf = fs.readFileSync(filePath);
        return buf.includes(Buffer.from(marker, 'utf8'));
      } catch {
        return false;
      }
    };

    const isFreshNewMobileApk = (filePath: string, mtimeMs: number, size: number): boolean => {
      const cached = apkFreshnessCache.get(filePath);
      if (cached && cached.mtimeMs === mtimeMs && cached.size === size) {
        return cached.fresh;
      }
      let fresh = false;
      try {
        const apk = fs.readFileSync(filePath);
        const eocdOffset = apk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
        if (eocdOffset >= 0) {
          const total = apk.readUInt16LE(eocdOffset + 10);
          let pos = apk.readUInt32LE(eocdOffset + 16);
          let hasLegacySplashMp4 = false;
          let hasNewSvgSplash = false;
          let hasCurrentVersionCode = false;
          const verBuf = Buffer.alloc(4);
          verBuf.writeUInt32LE(SERVER_MOBILE_APK_VERSION_CODE, 0);

          for (let i = 0; i < total; i++) {
            const method = apk.readUInt16LE(pos + 10);
            const compSize = apk.readUInt32LE(pos + 20);
            const nameLen = apk.readUInt16LE(pos + 28);
            const extraLen = apk.readUInt16LE(pos + 30);
            const commentLen = apk.readUInt16LE(pos + 32);
            const lfhOff = apk.readUInt32LE(pos + 42);
            const name = apk.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
            pos += 46 + nameLen + extraLen + commentLen;

            if (name.endsWith('mobile-splash.mp4')) {
              hasLegacySplashMp4 = true;
              break;
            }
            if (name === 'AndroidManifest.xml' || name === 'assets/www/mobile-settings.html') {
              const lfhNameLen = apk.readUInt16LE(lfhOff + 26);
              const lfhExtraLen = apk.readUInt16LE(lfhOff + 28);
              const dataOff = lfhOff + 30 + lfhNameLen + lfhExtraLen;
              const raw = apk.subarray(dataOff, dataOff + compSize);
              const data = method === 8 ? zlib.inflateRawSync(raw) : raw;
              if (name === 'AndroidManifest.xml') {
                hasCurrentVersionCode = data.includes(verBuf);
              } else {
                const html = data.toString('utf8');
                hasNewSvgSplash =
                  html.includes('mobile-splash-emblem') && !html.includes('mobile-splash.mp4');
              }
            }
          }
          fresh = !hasLegacySplashMp4 && hasNewSvgSplash && hasCurrentVersionCode;
        }
      } catch {
        fresh = false;
      }
      apkFreshnessCache.set(filePath, { mtimeMs, size, fresh });
      return fresh;
    };

    const hasBundledSlideImages = (filePath: string, mtimeMs: number, size: number): boolean => {
      const cacheKey = `${filePath}#slideImgs`;
      const cached = apkFreshnessCache.get(cacheKey);
      if (cached && cached.mtimeMs === mtimeMs && cached.size === size) {
        return cached.fresh;
      }
      let fresh = false;
      try {
        const apk = fs.readFileSync(filePath);
        const eocdOffset = apk.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
        if (eocdOffset >= 0) {
          const total = apk.readUInt16LE(eocdOffset + 10);
          let pos = apk.readUInt32LE(eocdOffset + 16);
          let hasQr = false;
          let hasPhone = false;
          for (let i = 0; i < total; i++) {
            const compSize = apk.readUInt32LE(pos + 20);
            const nameLen = apk.readUInt16LE(pos + 28);
            const extraLen = apk.readUInt16LE(pos + 30);
            const commentLen = apk.readUInt16LE(pos + 32);
            const name = apk.subarray(pos + 46, pos + 46 + nameLen).toString('utf8');
            pos += 46 + nameLen + extraLen + commentLen;
            if (name === 'assets/www/assets/jama-masjid-app-qr.png' && compSize > 10_000) {
              hasQr = true;
            } else if (name === 'assets/www/assets/mobile-home-preview.png' && compSize > 50_000) {
              hasPhone = true;
            }
            if (hasQr && hasPhone) break;
          }
          fresh = hasQr && hasPhone;
        }
      } catch {
        fresh = false;
      }
      apkFreshnessCache.set(cacheKey, { mtimeMs, size, fresh });
      return fresh;
    };

    // Prefer freshly built dist/ APK when a build output exists so container-restored timestamps on public/ never shadow the latest APK
    const orderedCandidates: Array<{ filePath: string; baseDir: string }> = hasFreshDistBuild
      ? [
          { filePath: distCandidate, baseDir: distPath },
          { filePath: publicCandidate, baseDir: publicPath },
        ]
      : [
          { filePath: publicCandidate, baseDir: publicPath },
          { filePath: distCandidate, baseDir: distPath },
        ];

    const validCandidates: Array<{
      filePath: string;
      fileName: string;
      size: number;
      mtimeMs: number;
      lastModified: string;
      sha256: string;
      isMobile: boolean;
      matchesDistBundle: boolean;
      hasSlideImages: boolean;
    }> = [];

    for (const { filePath, baseDir } of orderedCandidates) {
      if (!isConfinedToDir(filePath, baseDir)) continue;
      try {
        if (fs.existsSync(filePath)) {
          const stat = fs.statSync(filePath);
          if (stat.isFile() && stat.size > 1_000_000 && stat.size < 30_000_000 && hasValidApkZipHeader(filePath)) {
            const candidateIsMobile = resolvedName.toLowerCase().includes('mobile');
            // Never serve an outdated Mobile APK (e.g. old mobile-splash.mp4 or pre-v52 build)
            if (candidateIsMobile && !isFreshNewMobileApk(filePath, stat.mtimeMs, stat.size)) {
              continue;
            }
            const sha256 = getCachedApkSha256(filePath, stat.mtimeMs, stat.size);
            const matchesDistBundle = expectedDistJsMarker
              ? apkContainsEntryMarker(filePath, expectedDistJsMarker)
              : false;
            const hasSlideImages = hasBundledSlideImages(filePath, stat.mtimeMs, stat.size);
            validCandidates.push({
              filePath,
              fileName: resolvedName,
              size: stat.size,
              mtimeMs: stat.mtimeMs,
              lastModified: stat.mtime.toUTCString(),
              sha256,
              isMobile: candidateIsMobile,
              matchesDistBundle,
              hasSlideImages,
            });
          }
        }
      } catch {
        // Ignore and try next candidate
      }
    }

    if (validCandidates.length > 0) {
      const matched =
        validCandidates.find((c) => c.matchesDistBundle && c.hasSlideImages) ||
        validCandidates.find((c) => c.hasSlideImages) ||
        validCandidates.find((c) => c.matchesDistBundle) ||
        validCandidates[0];
      return {
        filePath: matched.filePath,
        fileName: matched.fileName,
        size: matched.size,
        mtimeMs: matched.mtimeMs,
        lastModified: matched.lastModified,
        sha256: matched.sha256,
        isMobile: matched.isMobile,
      };
    }

    if (!effectiveAllowTvFallback) return null;

    for (const { filePath, baseDir } of [
      { filePath: path.resolve(distPath, 'MasjidTV-AndroidTV.apk'), baseDir: distPath },
      { filePath: primaryApkPath, baseDir: publicPath },
    ]) {
      if (!isConfinedToDir(filePath, baseDir)) continue;
      try {
        if (fs.existsSync(filePath)) {
          const stat = fs.statSync(filePath);
          if (stat.isFile() && stat.size > 1_000_000 && hasValidApkZipHeader(filePath)) {
            const sha256 = getCachedApkSha256(filePath, stat.mtimeMs, stat.size);
            return {
              filePath,
              fileName: 'MasjidTV-AndroidTV.apk',
              size: stat.size,
              mtimeMs: stat.mtimeMs,
              lastModified: stat.mtime.toUTCString(),
              sha256,
              isMobile: false,
            };
          }
        }
      } catch {
        // Ignore
      }
    }
    return null;
  };

  const streamApkBinary = (
    req: express.Request,
    res: express.Response,
    resolved: NonNullable<ReturnType<typeof resolveValidApkFile>>,
    downloadFilename?: string
  ) => {
    const outFilename = downloadFilename || resolved.fileName;
    const totalSize = resolved.size;
    const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : undefined;
    const parsedRange = parseServerByteRangeHeader(rangeHeader, totalSize);

    if (parsedRange && !parsedRange.ok) {
      res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
      return;
    }

    const headers = buildMobileApkDownloadHeaders({
      filename: outFilename,
      contentLength: parsedRange && parsedRange.ok ? parsedRange.length : totalSize,
      sha256: resolved.sha256,
      versionCode: resolved.isMobile ? SERVER_MOBILE_APK_VERSION_CODE : undefined,
      lastModified: resolved.lastModified,
    });
    for (const [k, v] of Object.entries(headers)) {
      res.setHeader(k, v);
    }

    if (parsedRange && parsedRange.ok) {
      res.status(206);
      res.setHeader('Content-Range', `bytes ${parsedRange.start}-${parsedRange.end}/${totalSize}`);
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(resolved.filePath, { start: parsedRange.start, end: parsedRange.end }).pipe(res);
      return;
    }

    res.status(200);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved.filePath).pipe(res);
  };

  // Self-healing single-flight APK freshness guard:
  // If dist/MasjidMobile-Alerts.apk is missing or stale (e.g. cold boot on Shared App / Cloud Run before build),
  // automatically trigger `vite build` once so downloads NEVER serve an outdated template APK.
  let freshApkBuildPromise: Promise<void> | null = null;
  let lastAutoBuildAttemptMs = 0;

  const needsFreshApkBuild = (): boolean => {
    const mobileDistPath = path.resolve(distPath, MOBILE_APK_SOURCE_FILENAME);
    const tvDistPath = path.resolve(distPath, 'MasjidTV-AndroidTV.apk');
    if (!fs.existsSync(mobileDistPath) || !fs.existsSync(tvDistPath) || !fs.existsSync(distIndex)) {
      return true;
    }
    const resolvedMobile = resolveValidApkFile(MOBILE_APK_SOURCE_FILENAME, false);
    if (!resolvedMobile) {
      return true;
    }
    const keySources = [
      path.resolve(__dirname, 'src/components/MobileSplashScreen.tsx'),
      path.resolve(__dirname, 'src/components/MobileSettingsWeb.tsx'),
      path.resolve(__dirname, 'src/components/MobileAppPosterA4.tsx'),
      path.resolve(__dirname, 'src/utils/mobileApkPatcher.ts'),
      path.resolve(publicPath, 'mobile-settings.html'),
      path.resolve(publicPath, 'assets/jama-masjid-app-qr.png'),
      path.resolve(publicPath, 'assets/mobile-home-preview.png'),
      path.resolve(__dirname, 'vite.config.ts'),
    ];
    for (const srcPath of keySources) {
      try {
        if (fs.existsSync(srcPath) && fs.statSync(srcPath).mtimeMs > resolvedMobile.mtimeMs + 1000) {
          return true;
        }
      } catch {
        // ignore stat error
      }
    }
    return false;
  };

  const ensureFreshApksReady = (): Promise<void> => {
    if (!needsFreshApkBuild()) {
      return Promise.resolve();
    }
    if (freshApkBuildPromise) {
      return freshApkBuildPromise;
    }
    const now = Date.now();
    if (now - lastAutoBuildAttemptMs < 30_000) {
      return Promise.resolve();
    }
    lastAutoBuildAttemptMs = now;
    const viteBin = path.resolve(__dirname, 'node_modules', 'vite', 'bin', 'vite.js');
    if (!fs.existsSync(viteBin)) {
      return Promise.resolve();
    }
    freshApkBuildPromise = new Promise<void>((resolve) => {
      try {
        const child = spawn(process.execPath, [viteBin, 'build'], {
          cwd: __dirname,
          stdio: 'ignore',
        });
        const timeout = setTimeout(() => {
          try {
            child.kill('SIGTERM');
          } catch {
            // ignore
          }
          resolve();
        }, 90_000);
        child.on('exit', () => {
          clearTimeout(timeout);
          resolve();
        });
        child.on('error', () => {
          clearTimeout(timeout);
          resolve();
        });
      } catch {
        resolve();
      }
    }).finally(() => {
      freshApkBuildPromise = null;
    });
    return freshApkBuildPromise;
  };

  // Permanent one-click HTTPS Mobile APK direct download endpoints (zero redirects, zero landing pages, always serves latest build)
  const handleDirectMobileApkDownload = async (req: express.Request, res: express.Response) => {
    await ensureFreshApksReady();
    const resolved = resolveValidApkFile(MOBILE_APK_SOURCE_FILENAME, false);
    if (!resolved) {
      res.status(404).json({ error: 'Latest Mobile APK binary not found on server' });
      return;
    }
    streamApkBinary(req, res, resolved, MOBILE_APK_DOWNLOAD_FILENAME);
  };

  for (const mobileRoute of MOBILE_APK_ALIAS_PATHS) {
    app.get(mobileRoute, handleDirectMobileApkDownload);
    app.head(mobileRoute, handleDirectMobileApkDownload);
  }

  // Live read-only metadata for the permanent Mobile APK download URL
  app.get('/api/mobile-apk/info', async (_req, res) => {
    await ensureFreshApksReady();
    const resolved = resolveValidApkFile(MOBILE_APK_SOURCE_FILENAME, false);
    if (!resolved) {
      res.status(404).json({ ok: false, error: 'Mobile APK binary not found on server' });
      return;
    }
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    res.json({
      ok: true,
      downloadPath: MOBILE_APK_DIRECT_PATH,
      shortPath: MOBILE_APK_SHORT_PATH,
      filename: MOBILE_APK_DOWNLOAD_FILENAME,
      sourceFilename: MOBILE_APK_SOURCE_FILENAME,
      versionCode: SERVER_MOBILE_APK_VERSION_CODE,
      sizeBytes: resolved.size,
      sizeLabel: formatServerApkFileSizeMb(resolved.size),
      sha256: resolved.sha256,
      updatedAt: new Date(resolved.mtimeMs).toISOString(),
      minAndroid: 'Android 5.0–15',
    });
  });

  // Dedicated binary APK download API endpoint that strictly streams the verified signed APK
  const handleApiDownloadApk = async (req: express.Request, res: express.Response) => {
    await ensureFreshApksReady();
    const requested = req.params.filename || String(req.query.file || 'MasjidTV-AndroidTV.apk');
    const resolved = resolveValidApkFile(requested);
    if (!resolved) {
      res.status(404).json({ error: 'APK binary not found on server' });
      return;
    }
    streamApkBinary(req, res, resolved, resolved.fileName);
  };
  app.get('/api/download-apk/:filename?', handleApiDownloadApk);
  app.head('/api/download-apk/:filename?', handleApiDownloadApk);

  // Dedicated Explainer MP4 streaming (4 MiB max Range chunks to stay well under Cloud Run 32 MiB limit) + attachment download
  const resolveExplainerAsset = (fileName: string): { filePath: string; size: number } | null => {
    const safeName = path.basename(fileName);
    const candidates = [
      path.join(publicPath, 'video', safeName),
      path.join(distPath, 'video', safeName),
    ];
    for (const candidate of candidates) {
      try {
        if (fs.existsSync(candidate)) {
          const stat = fs.statSync(candidate);
          if (stat.isFile() && stat.size > 0) {
            return { filePath: candidate, size: stat.size };
          }
        }
      } catch {
        // try next
      }
    }
    return null;
  };

  const streamExplainerMp4 = (req: express.Request, res: express.Response, asAttachment: boolean) => {
    const resolved = resolveExplainerAsset('MasjidTV-Hindi-Explainer.mp4');
    if (!resolved) {
      res.status(404).json({ error: 'Explainer video not found on server' });
      return;
    }

    const totalSize = resolved.size;
    res.setHeader('Content-Type', 'video/mp4');
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');

    if (asAttachment) {
      res.setHeader('Content-Disposition', 'attachment; filename="MasjidTV-Hindi-Explainer.mp4"');
      res.setHeader('Content-Length', String(totalSize));
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      if (req.method === 'HEAD') {
        res.status(200).end();
        return;
      }
      fs.createReadStream(resolved.filePath).pipe(res);
      return;
    }

    res.setHeader('Cache-Control', 'public, max-age=300');
    const rangeHeader = req.headers.range;
    if (rangeHeader) {
      const match = /^bytes=(\d*)-(\d*)$/.exec(String(rangeHeader).trim());
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const maxChunkBytes = 4 * 1024 * 1024; // 4 MiB cap per range response (fast start + Cloud Run proxy safe)
      let start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : Math.min(totalSize - 1, start + maxChunkBytes - 1);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      end = Math.min(totalSize - 1, end, start + maxChunkBytes - 1);
      const chunkLen = end - start + 1;
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(chunkLen));
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(resolved.filePath, { start, end }).pipe(res);
      return;
    }

    res.status(200);
    res.setHeader('Content-Length', String(totalSize));
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved.filePath).pipe(res);
  };

  app.get('/api/explainer-video', (req, res) => {
    const asDownload = req.query.download === '1' || req.query.download === 'true';
    streamExplainerMp4(req, res, asDownload);
  });

  app.head('/api/explainer-video', (req, res) => {
    const asDownload = req.query.download === '1' || req.query.download === 'true';
    streamExplainerMp4(req, res, asDownload);
  });

  app.get('/api/explainer-video/download', (req, res) => {
    streamExplainerMp4(req, res, true);
  });

  app.head('/api/explainer-video/download', (req, res) => {
    streamExplainerMp4(req, res, true);
  });

  app.get('/api/explainer-subtitles/download', (_req, res) => {
    const resolved = resolveExplainerAsset('MasjidTV-Hindi-Explainer.srt');
    if (!resolved) {
      res.status(404).json({ error: 'Subtitle file not found' });
      return;
    }
    res.setHeader('Content-Type', 'application/x-subrip; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="MasjidTV-Hindi-Explainer.srt"');
    res.setHeader('Content-Length', String(resolved.size));
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
    fs.createReadStream(resolved.filePath).pipe(res);
  });

  app.get('/video/MasjidTV-Hindi-Explainer.mp4', (req, res) => {
    const asDownload = req.query.download === '1' || req.query.download === 'true';
    streamExplainerMp4(req, res, asDownload);
  });

  app.head('/video/MasjidTV-Hindi-Explainer.mp4', (req, res) => {
    const asDownload = req.query.download === '1' || req.query.download === 'true';
    streamExplainerMp4(req, res, asDownload);
  });

  // Dedicated MasjidTV Instagram Post Kit asset, Reel MP4 streaming & ZIP download endpoints (web-only, iframe download safe)
  const INSTAGRAM_MIME_BY_EXT: Record<string, string> = {
    '.png': 'image/png',
    '.zip': 'application/zip',
    '.txt': 'text/plain; charset=utf-8',
    '.mp4': 'video/mp4',
    '.srt': 'application/x-subrip; charset=utf-8',
    '.vtt': 'text/vtt; charset=utf-8',
  };

  const resolveInstagramAsset = (rawFilename: string): { filePath: string; fileName: string; size: number; contentType: string; ext: string } | null => {
    const fileName = path.basename(String(rawFilename || '').trim());
    if (!fileName || !/^[a-zA-Z0-9._-]+\.(png|zip|txt|mp4|srt|vtt)$/i.test(fileName)) {
      return null;
    }
    const ext = path.extname(fileName).toLowerCase();
    const contentType = INSTAGRAM_MIME_BY_EXT[ext];
    if (!contentType) return null;
    const candidates = [
      path.join(publicPath, 'instagram', fileName),
      path.join(distPath, 'instagram', fileName),
    ];
    for (const candidate of candidates) {
      if (fs.existsSync(candidate)) {
        const stat = fs.statSync(candidate);
        if (stat.isFile() && stat.size > 0) {
          return { filePath: candidate, fileName, size: stat.size, contentType, ext };
        }
      }
    }
    return null;
  };

  const serveInstagramAsset = (req: express.Request, res: express.Response) => {
    const resolved = resolveInstagramAsset(String(req.params.filename || ''));
    if (!resolved) {
      res.status(404).json({ error: 'Instagram asset not found' });
      return;
    }
    const asDownload = req.query.download === '1' || req.query.download === 'true';
    res.setHeader('Content-Type', resolved.contentType);
    res.setHeader('Accept-Ranges', 'bytes');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', asDownload ? 'no-store, no-cache, must-revalidate' : 'public, max-age=3600');
    if (asDownload) {
      res.setHeader('Content-Disposition', `attachment; filename="${resolved.fileName}"`);
    }

    const totalSize = resolved.size;
    const rangeHeader = typeof req.headers.range === 'string' ? req.headers.range.trim() : '';
    if (!asDownload && resolved.ext === '.mp4' && rangeHeader) {
      const match = rangeHeader.match(/^bytes=(\d*)-(\d*)$/);
      if (!match) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      const maxChunkBytes = 4 * 1024 * 1024;
      const start = match[1] ? Number(match[1]) : 0;
      let end = match[2] ? Number(match[2]) : Math.min(totalSize - 1, start + maxChunkBytes - 1);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start < 0 || start >= totalSize) {
        res.status(416).setHeader('Content-Range', `bytes */${totalSize}`).end();
        return;
      }
      end = Math.min(totalSize - 1, end, start + maxChunkBytes - 1);
      res.status(206);
      res.setHeader('Content-Range', `bytes ${start}-${end}/${totalSize}`);
      res.setHeader('Content-Length', String(end - start + 1));
      if (req.method === 'HEAD') {
        res.end();
        return;
      }
      fs.createReadStream(resolved.filePath, { start, end }).pipe(res);
      return;
    }

    res.setHeader('Content-Length', String(totalSize));
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    fs.createReadStream(resolved.filePath).pipe(res);
  };

  app.get('/api/instagram-kit/:filename', serveInstagramAsset);
  app.head('/api/instagram-kit/:filename', serveInstagramAsset);

  // Google Maps Platform Weather API proxy (self-contained in server.ts, avoids browser CORS, caches 15 min per coordinate bucket)
  const SERVER_GOOGLE_WEATHER_ATTRIBUTION_HEADER = 'gmp_mcp_codeassist_v1_aistudio';
  const SERVER_GOOGLE_WEATHER_CACHE_TTL_MS = 15 * 60 * 1000;
  const googleWeatherCache = new Map<string, { ts: number; data: Record<string, unknown> }>();

  const mapServerGoogleWeatherTypeToWmoCode = (
    conditionType: string,
    qpfMm: number,
    visibilityKm?: number,
    humidity?: number
  ): number => {
    const t = conditionType.trim().toUpperCase();
    if (
      [
        'THUNDERSTORM',
        'THUNDERSHOWER',
        'LIGHT_THUNDERSTORM_RAIN',
        'SCATTERED_THUNDERSTORMS',
        'HEAVY_THUNDERSTORM',
        'HAIL',
        'HAIL_SHOWERS',
      ].includes(t)
    ) {
      return 95;
    }
    if (
      [
        'HEAVY_SNOW',
        'HEAVY_SNOW_SHOWERS',
        'SNOWSTORM',
        'SNOW_PERIODICALLY_HEAVY',
        'HEAVY_SNOW_STORM',
        'BLOWING_SNOW',
      ].includes(t)
    ) {
      return 75;
    }
    if (['SNOW', 'SNOW_SHOWERS', 'MODERATE_TO_HEAVY_SNOW', 'RAIN_AND_SNOW'].includes(t)) {
      return 73;
    }
    if (['LIGHT_SNOW', 'LIGHT_SNOW_SHOWERS', 'SCATTERED_SNOW_SHOWERS', 'LIGHT_TO_MODERATE_SNOW'].includes(t)) {
      return 71;
    }
    if (['HEAVY_RAIN', 'HEAVY_RAIN_SHOWERS', 'RAIN_PERIODICALLY_HEAVY'].includes(t)) return 65;
    if (['RAIN', 'RAIN_SHOWERS', 'WIND_AND_RAIN', 'MODERATE_TO_HEAVY_RAIN'].includes(t)) return 63;
    if (['LIGHT_RAIN', 'LIGHT_RAIN_SHOWERS', 'SCATTERED_SHOWERS', 'LIGHT_TO_MODERATE_RAIN'].includes(t)) {
      return 61;
    }
    if (t === 'CHANCE_OF_SHOWERS') return qpfMm > 0 ? 80 : 3;
    if (t === 'CHANCE_OF_SNOW_SHOWERS') return qpfMm > 0 ? 71 : 3;
    if (typeof visibilityKm === 'number' && visibilityKm <= 1.0 && (humidity ?? 0) >= 88) return 45;
    if (['CLEAR', 'CLEAR_WITH_PERIODIC_CLOUDS', 'CLEAR_WITH_OCCASIONAL_CLOUDS'].includes(t)) return 0;
    if (t === 'MOSTLY_CLEAR') return 1;
    if (['PARTLY_CLOUDY', 'PARTLY_CLEAR'].includes(t)) return 2;
    if (['MOSTLY_CLOUDY', 'CLOUDY', 'WINDY', 'CLOUDY_WITH_PERIODIC_CLEAR', 'CLOUDY_WITH_OCCASIONAL_CLEAR'].includes(t)) {
      return 3;
    }
    return t.includes('CLOUD') ? 3 : 0;
  };

  const serverWxEmoji = (code: number): string => {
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
  };

  const isServerGoogleQuotaError = (status: number, body: unknown): boolean => {
    if (status === 429) return true;
    if (!body || typeof body !== 'object') return false;
    const rec = body as Record<string, any>;
    const s1 = typeof rec.status === 'string' ? rec.status.toUpperCase() : '';
    const s2 = typeof rec.error?.status === 'string' ? rec.error.status.toUpperCase() : '';
    return (
      s1 === 'RESOURCE_EXHAUSTED' ||
      s1 === 'OVER_QUERY_LIMIT' ||
      s2 === 'RESOURCE_EXHAUSTED' ||
      s2 === 'OVER_QUERY_LIMIT' ||
      Number(rec.error?.code) === 429
    );
  };

  app.options('/api/weather/current', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Accept');
    res.status(204).end();
  });

  app.get('/api/weather/current', async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');

    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      res.status(400).json({ error: 'Invalid latitude or longitude' });
      return;
    }

    const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)}`;
    const now = Date.now();
    const cached = googleWeatherCache.get(cacheKey);
    if (cached && now - cached.ts <= SERVER_GOOGLE_WEATHER_CACHE_TTL_MS) {
      res.status(200).json({ ...cached.data, cached: true });
      return;
    }

    const apiKey = (
      process.env.VITE_GOOGLE_MAPS_API_KEY ||
      process.env.GOOGLE_MAPS_API_KEY ||
      ''
    ).trim();

    if (!apiKey) {
      res.status(503).json({ error: 'Google Maps API key not configured on server' });
      return;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const qs = new URLSearchParams({
        key: apiKey,
        'location.latitude': String(lat),
        'location.longitude': String(lng),
        unitsSystem: 'METRIC',
      });
      const url = `https://weather.googleapis.com/v1/currentConditions:lookup?${qs.toString()}`;
      const upstreamRes = await fetch(url, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
          'X-Goog-Maps-Solution-ID': SERVER_GOOGLE_WEATHER_ATTRIBUTION_HEADER,
        },
        signal: controller.signal,
      });

      let payload: any = null;
      try {
        payload = await upstreamRes.json();
      } catch {
        payload = null;
      }

      if (isServerGoogleQuotaError(upstreamRes.status, payload)) {
        res.status(429).json({
          error: 'quota_exceeded',
          status: 'RESOURCE_EXHAUSTED',
        });
        return;
      }

      if (!upstreamRes.ok) {
        if (cached) {
          res.status(200).json({ ...cached.data, cached: true, stale: true });
          return;
        }
        res.status(upstreamRes.status >= 400 ? upstreamRes.status : 502).json({
          error: 'Google Weather API request failed',
          upstreamStatus: upstreamRes.status,
        });
        return;
      }

      const tempDegrees = Number(payload?.temperature?.degrees);
      if (!Number.isFinite(tempDegrees)) {
        if (cached) {
          res.status(200).json({ ...cached.data, cached: true, stale: true });
          return;
        }
        res.status(502).json({ error: 'Unexpected Google Weather API payload' });
        return;
      }

      const feelsLikeRaw = Number(payload?.feelsLikeTemperature?.degrees);
      const humidityRaw = Number(payload?.relativeHumidity);
      const windRaw = Number(payload?.wind?.speed?.value);
      const qpfRaw = Number(payload?.precipitation?.qpf?.quantity);
      const visibilityRaw = Number(payload?.visibility?.distance);

      const conditionType =
        typeof payload?.weatherCondition?.type === 'string' && payload.weatherCondition.type.trim()
          ? payload.weatherCondition.type.trim().toUpperCase()
          : 'TYPE_UNSPECIFIED';
      const conditionText =
        typeof payload?.weatherCondition?.description?.text === 'string' &&
        payload.weatherCondition.description.text.trim()
          ? payload.weatherCondition.description.text.trim()
          : conditionType
              .toLowerCase()
              .replace(/_/g, ' ')
              .replace(/\b\w/g, (c: string) => c.toUpperCase());

      const weatherCode = mapServerGoogleWeatherTypeToWmoCode(
        conditionType,
        Number.isFinite(qpfRaw) ? qpfRaw : 0,
        Number.isFinite(visibilityRaw) ? visibilityRaw : undefined,
        Number.isFinite(humidityRaw) ? humidityRaw : undefined
      );

      const normalized: Record<string, unknown> = {
        temp: Math.round(tempDegrees),
        humidity: Math.round(Number.isFinite(humidityRaw) ? humidityRaw : 50),
        apparentTemp: Math.round(Number.isFinite(feelsLikeRaw) ? feelsLikeRaw : tempDegrees),
        windSpeed: Math.round(Number.isFinite(windRaw) ? windRaw : 0),
        precipitation: Number.isFinite(qpfRaw) ? qpfRaw : 0,
        weatherCode,
        icon: serverWxEmoji(weatherCode),
        source: 'google',
        conditionType,
        conditionText,
        iconBaseUri:
          typeof payload?.weatherCondition?.iconBaseUri === 'string'
            ? payload.weatherCondition.iconBaseUri
            : undefined,
        isDaytime: typeof payload?.isDaytime === 'boolean' ? payload.isDaytime : undefined,
      };

      if (googleWeatherCache.size > 500) {
        const oldestKey = googleWeatherCache.keys().next().value;
        if (oldestKey) googleWeatherCache.delete(oldestKey);
      }
      googleWeatherCache.set(cacheKey, { ts: now, data: normalized });
      res.status(200).json({ ...normalized, cached: false });
    } catch {
      if (cached) {
        res.status(200).json({ ...cached.data, cached: true, stale: true });
        return;
      }
      res.status(504).json({ error: 'Google Weather API request timed out' });
    } finally {
      clearTimeout(timeout);
    }
  });

  // Directly serve APK and ZIP binaries immediately so requests NEVER fall through to SPA index.html (~5.43 KB)
  app.use(async (req, res, next) => {
    const cleanPath = req.url ? req.url.split('?')[0] : '';
    if (cleanPath.endsWith('.apk')) {
      await ensureFreshApksReady();
      const fileName = cleanPath.split('/').pop() || 'MasjidTV-AndroidTV.apk';
      const resolved = resolveValidApkFile(fileName);
      if (resolved) {
        const outName =
          fileName.toLowerCase() === MOBILE_APK_DOWNLOAD_FILENAME.toLowerCase()
            ? MOBILE_APK_DOWNLOAD_FILENAME
            : resolved.fileName;
        streamApkBinary(req, res, resolved, outName);
        return;
      }
      res.status(404).send('APK binary not found');
      return;
    } else if (cleanPath.endsWith('.zip')) {
      const fileName = path.basename(cleanPath.split('/').pop() || 'MasjidTV-AndroidStudio-Source.zip');
      const zipCandidate = fs.existsSync(path.join(publicPath, fileName))
        ? path.join(publicPath, fileName)
        : path.join(distPath, fileName);
      if (fs.existsSync(zipCandidate)) {
        const stat = fs.statSync(zipCandidate);
        res.setHeader('Content-Type', 'application/zip');
        res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
        res.setHeader('Content-Length', String(stat.size));
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.sendFile(zipCandidate);
        return;
      }
    } else if (cleanPath === '/mobile-settings.html' && req.url?.includes('download=1')) {
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.setHeader('Content-Disposition', 'attachment; filename="index.html"');
    }
    next();
  });

  const isDevCommand = process.env.npm_lifecycle_event === 'dev';

  if (!isDevCommand && fs.existsSync(distIndex)) {
    app.use((req, res, next) => {
      const cleanPath = req.url ? req.url.split('?')[0] : '';
      if (
        cleanPath === '/' ||
        cleanPath === '/index.html' ||
        cleanPath === '/apk-auth' ||
        (req.url && req.url.includes('apkAuth='))
      ) {
        res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
        res.setHeader('Pragma', 'no-cache');
      }
      next();
    });
    app.use(express.static(distPath));
    app.use(express.static(publicPath));
    app.get('*', (_req, res) => {
      res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.sendFile(distIndex);
    });
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${PORT} (production static dist)`);
      void ensureFreshApksReady();
    });
  } else {
    app.use(express.static(publicPath));

    const disableHmrClientWsPlugin = {
      name: 'disable-hmr-client-ws',
      enforce: 'post' as const,
      transform(code: string, id: string) {
        if (id.includes('vite/dist/client/client.mjs') || id.endsWith('/@vite/client')) {
          return code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* HMR WebSocket disabled */'
          );
        }
        return null;
      },
    };

    const vitePromise = Promise.all([
      import('vite'),
      import('@vitejs/plugin-react'),
      import('@tailwindcss/vite'),
    ]).then(([{ createServer: createViteServer }, { default: react }, { default: tailwindcss }]) =>
      createViteServer({
        configFile: false,
        root: __dirname,
        base: './',
        cacheDir: path.join(os.tmpdir(), 'masjid-vite-cache'),
        plugins: [react(), tailwindcss(), disableHmrClientWsPlugin],
        resolve: {
          alias: {
            '@': path.resolve(__dirname, '.'),
          },
        },
        server: {
          middlewareMode: true,
          allowedHosts: true,
          hmr: false,
          ws: false,
          watch: null,
        },
        appType: 'spa',
      })
    );

    app.use(async (req, res, next) => {
      try {
        const vite = await vitePromise;
        vite.middlewares(req, res, next);
      } catch (err) {
        next(err);
      }
    });

    // Start listening immediately so Cloud Run startup probes succeed without waiting for Vite initialization
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`Server listening on http://0.0.0.0:${PORT}`);
      void ensureFreshApksReady();
    });
  }
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
