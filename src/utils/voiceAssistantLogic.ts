import { fmt12, toMin, minToHHMM, type MasjidConfig, type PrayerTime } from './prayerLogic';
import { getScopedStorageKey } from './multiUserLogic';

export type VoicePrayerKey = 'fajr' | 'zuhr' | 'asr' | 'maghrib' | 'isha';
export type VoiceTimeField = 'adhan' | 'jamaat';
export type VoiceOperationMode = 'set_fixed' | 'shift_minutes';
export type VoiceLanguageStyle = 'hi' | 'hinglish' | 'en';

export type VoiceIntentKind =
  | 'propose_change'
  | 'query_time'
  | 'confirm_pending'
  | 'cancel_pending'
  | 'clarify'
  | 'undo_last'
  | 'unsupported';

export interface VoiceRawOperation {
  prayer: VoicePrayerKey | 'all';
  field: VoiceTimeField;
  mode: VoiceOperationMode;
  /** 24-hour "HH:MM" or 12-hour "H:MM" extracted by AI when mode === 'set_fixed'. */
  time?: string;
  /** Explicit meridiem if the user spoke "AM"/"PM"/"subah"/"shaam"/"raat"/"dopahar". */
  meridiem?: 'AM' | 'PM' | 'unspecified';
  /** Positive = later/aage/late, Negative = earlier/peeche/jaldi when mode === 'shift_minutes'. */
  deltaMinutes?: number;
}

export interface VoiceProposedChange {
  prayerIndex: number;
  prayerKey: VoicePrayerKey;
  prayerNameEn: string;
  prayerNameHi: string;
  field: VoiceTimeField;
  oldTime24: string;
  newTime24: string;
  oldTime12: string;
  newTime12: string;
  deltaMinutes: number;
  mode: VoiceOperationMode;
}

export interface VoiceChangeHistoryEntry {
  id: string;
  timestampIso: string;
  utterance: string;
  summary: string;
  changes: VoiceProposedChange[];
  undone?: boolean;
}

export interface VoiceAssistantApiResponse {
  ok: boolean;
  intent: VoiceIntentKind;
  language: VoiceLanguageStyle;
  replyText: string;
  needsClarification: boolean;
  clarificationQuestion?: string;
  safetyWarning?: string;
  changes: VoiceProposedChange[];
  source?: 'gemini';
  code?: string;
  error?: string;
}

export interface PrayerMeta {
  index: number;
  key: VoicePrayerKey;
  nameEn: string;
  nameHi: string;
  /** Default expected meridiem when a user says e.g. "5:15" or "1:30" without AM/PM. */
  defaultMeridiem: 'AM' | 'PM';
  /** Sensible Masjid time window in minutes since midnight [min, max] for safety validation. */
  minAllowedMin: number;
  maxAllowedMin: number;
}

export const VOICE_PRAYER_METAS: readonly PrayerMeta[] = [
  {
    index: 0,
    key: 'fajr',
    nameEn: 'Fajr',
    nameHi: 'फ़ज्र',
    defaultMeridiem: 'AM',
    minAllowedMin: 2 * 60 + 30, // 02:30 AM
    maxAllowedMin: 7 * 60 + 30, // 07:30 AM
  },
  {
    index: 1,
    key: 'zuhr',
    nameEn: 'Zuhr',
    nameHi: 'ज़ोहर',
    defaultMeridiem: 'PM',
    minAllowedMin: 11 * 60 + 30, // 11:30 AM
    maxAllowedMin: 16 * 60, // 04:00 PM
  },
  {
    index: 2,
    key: 'asr',
    nameEn: 'Asr',
    nameHi: 'अस्र',
    defaultMeridiem: 'PM',
    minAllowedMin: 14 * 60 + 30, // 02:30 PM
    maxAllowedMin: 19 * 60, // 07:00 PM
  },
  {
    index: 3,
    key: 'maghrib',
    nameEn: 'Maghrib',
    nameHi: 'मग़रिब',
    defaultMeridiem: 'PM',
    minAllowedMin: 16 * 60 + 30, // 04:30 PM
    maxAllowedMin: 20 * 60 + 30, // 08:30 PM
  },
  {
    index: 4,
    key: 'isha',
    nameEn: 'Isha',
    nameHi: 'इशा',
    defaultMeridiem: 'PM',
    minAllowedMin: 18 * 60, // 06:00 PM
    maxAllowedMin: 23 * 60 + 55, // 11:55 PM
  },
] as const;

const PRAYER_META_BY_KEY: Record<VoicePrayerKey, PrayerMeta> = {
  fajr: VOICE_PRAYER_METAS[0],
  zuhr: VOICE_PRAYER_METAS[1],
  asr: VOICE_PRAYER_METAS[2],
  maghrib: VOICE_PRAYER_METAS[3],
  isha: VOICE_PRAYER_METAS[4],
};

export const VOICE_MAX_SHIFT_MINUTES = 120;
const VOICE_HISTORY_BASE_KEY = 'masjid_voice_change_history_v1';
const VOICE_HISTORY_MAX_ITEMS = 25;

export function getPrayerMetaByKey(key: VoicePrayerKey): PrayerMeta {
  return PRAYER_META_BY_KEY[key];
}

export function formatVoiceTime12(hhmm: string): string {
  const f = fmt12(hhmm);
  return `${f.time} ${f.period}`;
}

export function normalizePrayerKey(raw: unknown): VoicePrayerKey | 'all' | null {
  const s = String(raw || '').trim().toLowerCase();
  if (!s) return null;
  if (s === 'all' || s === 'sabhi' || s === 'saari' || s === 'sari' || s === 'sab' || s === 'सभी' || s === 'every') return 'all';
  if (s.startsWith('faj') || s.startsWith('faz') || s.includes('फ़ज्र') || s.includes('फज्र')) return 'fajr';
  if (s.startsWith('zuh') || s.startsWith('zoh') || s.startsWith('dhu') || s.includes('ज़ोहर') || s.includes('जोहर') || s.includes('ज़ुहर')) return 'zuhr';
  if (s.startsWith('asr') || s.startsWith('asa') || s.includes('अस्र') || s.includes('असर')) return 'asr';
  if (s.startsWith('mag') || s.includes('मग़रिब') || s.includes('मगरिब')) return 'maghrib';
  if (s.startsWith('ish') || s.startsWith('esh') || s.includes('इशा') || s.includes('ईशा')) return 'isha';
  return null;
}

/**
 * Parses a time string ("5:15", "05:15", "13:30", "7", "7:00 PM") and resolves
 * contextual AM/PM safely for the target prayer.
 * Returns null if the format is invalid or outside safe prayer hours.
 */
export function resolveContextualPrayerTime24(
  rawTime: string | undefined,
  prayerKey: VoicePrayerKey,
  explicitMeridiem: 'AM' | 'PM' | 'unspecified' = 'unspecified'
): { time24: string | null; reason?: string } {
  if (!rawTime || typeof rawTime !== 'string') {
    return { time24: null, reason: 'missing_time' };
  }
  const cleaned = rawTime.trim().toUpperCase().replace(/\./g, ':');
  const match = cleaned.match(/^(\d{1,2})(?::(\d{1,2}))?\s*(AM|PM)?$/);
  if (!match) {
    return { time24: null, reason: 'invalid_format' };
  }

  let hour = Number(match[1]);
  const minute = match[2] !== undefined ? Number(match[2]) : 0;
  const embeddedMeridiem = match[3] as 'AM' | 'PM' | undefined;
  const meridiem: 'AM' | 'PM' | 'unspecified' = embeddedMeridiem || explicitMeridiem || 'unspecified';

  if (!Number.isInteger(hour) || !Number.isInteger(minute) || minute < 0 || minute > 59 || hour < 0 || hour > 23) {
    return { time24: null, reason: 'out_of_range' };
  }

  const meta = getPrayerMetaByKey(prayerKey);

  // Convert 12-hour input using explicit meridiem or contextual prayer meridiem
  if (meridiem === 'AM') {
    if (hour > 12) return { time24: null, reason: 'invalid_12h_am' };
    if (hour === 12) hour = 0;
  } else if (meridiem === 'PM') {
    if (hour > 12) {
      // Already 24h PM (e.g. "13:30 PM" from LLM); keep as-is
    } else if (hour < 12) {
      hour += 12;
    }
  } else {
    // No explicit AM/PM: apply intelligent prayer-context disambiguation
    if (hour >= 1 && hour <= 12) {
      if (prayerKey === 'fajr') {
        if (hour === 12) return { time24: null, reason: 'ambiguous_fajr_12' };
      } else if (prayerKey === 'zuhr') {
        if (hour === 11) {
          // 11:30–11:59 AM is valid early Zuhr; keep AM
        } else if (hour === 12) {
          // 12:xx PM noon
        } else if (hour >= 1 && hour <= 4) {
          hour += 12;
        }
      } else {
        // Asr, Maghrib, Isha are PM prayers
        if (hour >= 1 && hour <= 11) {
          hour += 12;
        }
      }
    }
  }

  const totalMin = hour * 60 + minute;
  if (totalMin < meta.minAllowedMin || totalMin > meta.maxAllowedMin) {
    return { time24: null, reason: 'outside_prayer_window' };
  }

  return { time24: minToHHMM(totalMin) };
}

/**
 * Shifts an existing "HH:MM" time by deltaMinutes safely within the prayer's valid window.
 */
export function shiftPrayerTime24(
  currentTime24: string,
  deltaMinutes: number,
  prayerKey: VoicePrayerKey
): { time24: string | null; reason?: string } {
  if (!Number.isFinite(deltaMinutes) || deltaMinutes === 0) {
    return { time24: null, reason: 'zero_delta' };
  }
  const rounded = Math.round(deltaMinutes);
  if (Math.abs(rounded) > VOICE_MAX_SHIFT_MINUTES) {
    return { time24: null, reason: 'delta_too_large' };
  }
  const baseMin = toMin(currentTime24);
  const nextMin = baseMin + rounded;
  const meta = getPrayerMetaByKey(prayerKey);
  if (nextMin < meta.minAllowedMin || nextMin > meta.maxAllowedMin) {
    return { time24: null, reason: 'outside_prayer_window' };
  }
  return { time24: minToHHMM(nextMin) };
}

/**
 * Converts validated raw AI operations into concrete, verified before/after changes
 * against the live Masjid prayer schedule. Checks safety constraints (valid range &
 * Jamaat not scheduled before Adhan).
 */
export function buildProposedPrayerChanges(
  prayers: readonly PrayerTime[],
  rawOperations: readonly VoiceRawOperation[]
): {
  changes: VoiceProposedChange[];
  errorReason?: string;
  safetyWarning?: string;
} {
  if (!Array.isArray(prayers) || prayers.length < 5) {
    return { changes: [], errorReason: 'invalid_prayer_schedule' };
  }
  if (!Array.isArray(rawOperations) || rawOperations.length === 0) {
    return { changes: [], errorReason: 'no_operations' };
  }

  // Work on a virtual copy so multiple operations in one command compose cleanly
  const simulated = prayers.map((p) => ({ ...p }));
  const changeMap = new Map<string, VoiceProposedChange>();

  for (const op of rawOperations) {
    const field: VoiceTimeField | null =
      op.field === 'adhan' || op.field === 'jamaat' ? op.field : null;
    if (!field) {
      return { changes: [], errorReason: 'ambiguous_field' };
    }
    const normalizedTarget = normalizePrayerKey(op.prayer);
    const targetKeys: VoicePrayerKey[] =
      normalizedTarget === 'all'
        ? ['fajr', 'zuhr', 'asr', 'maghrib', 'isha']
        : normalizedTarget && PRAYER_META_BY_KEY[normalizedTarget]
          ? [normalizedTarget]
          : [];
    if (targetKeys.length === 0) {
      return { changes: [], errorReason: 'ambiguous_prayer' };
    }

    for (const prayerKey of targetKeys) {
      const meta = getPrayerMetaByKey(prayerKey);
      const originalPrayer = prayers[meta.index];
      const workingPrayer = simulated[meta.index];
      if (!originalPrayer || !workingPrayer) continue;

      const oldTime24 = originalPrayer[field];
      const currentWorking24 = workingPrayer[field];

      let resolved: { time24: string | null; reason?: string };
      if (op.mode === 'set_fixed') {
        resolved = resolveContextualPrayerTime24(op.time, prayerKey, op.meridiem || 'unspecified');
      } else if (op.mode === 'shift_minutes') {
        resolved = shiftPrayerTime24(currentWorking24, Number(op.deltaMinutes), prayerKey);
      } else {
        return { changes: [], errorReason: 'invalid_mode' };
      }

      if (!resolved.time24) {
        return { changes: [], errorReason: resolved.reason || 'invalid_time' };
      }

      const newTime24 = resolved.time24;
      workingPrayer[field] = newTime24;

      const deltaMinutes = toMin(newTime24) - toMin(oldTime24);
      const mapKey = `${meta.index}:${field}`;
      changeMap.set(mapKey, {
        prayerIndex: meta.index,
        prayerKey,
        prayerNameEn: meta.nameEn,
        prayerNameHi: meta.nameHi,
        field,
        oldTime24,
        newTime24,
        oldTime12: formatVoiceTime12(oldTime24),
        newTime12: formatVoiceTime12(newTime24),
        deltaMinutes,
        mode: op.mode,
      });
    }
  }

  const changes = Array.from(changeMap.values()).filter((c) => c.oldTime24 !== c.newTime24);
  if (changes.length === 0) {
    return { changes: [], errorReason: 'already_at_target_time' };
  }

  // Safety check: ensure Jamaat is never earlier than Adhan for any modified prayer
  const touchedIndices = new Set(changes.map((c) => c.prayerIndex));
  let safetyWarning: string | undefined;
  for (const idx of touchedIndices) {
    const p = simulated[idx];
    if (toMin(p.jamaat) < toMin(p.adhan)) {
      const meta = VOICE_PRAYER_METAS[idx];
      safetyWarning = `${meta.nameEn} Jama'at (${formatVoiceTime12(p.jamaat)}) Adhan (${formatVoiceTime12(p.adhan)}) se pehle ho rahi hai — kripya samay jaanch lein.`;
      break;
    }
  }

  return { changes, safetyWarning };
}

/**
 * Applies confirmed voice changes to a MasjidConfig without touching any unrelated setting.
 */
export function applyVoicePrayerChanges(
  config: MasjidConfig,
  changes: readonly VoiceProposedChange[]
): MasjidConfig {
  if (!changes || changes.length === 0) return config;
  const nextPrayers = config.prayers.map((p) => ({ ...p }));
  let modified = false;

  for (const ch of changes) {
    if (ch.prayerIndex < 0 || ch.prayerIndex >= nextPrayers.length) continue;
    if (ch.field !== 'adhan' && ch.field !== 'jamaat') continue;
    if (!/^\d{2}:\d{2}$/.test(ch.newTime24)) continue;
    if (nextPrayers[ch.prayerIndex][ch.field] !== ch.newTime24) {
      nextPrayers[ch.prayerIndex][ch.field] = ch.newTime24;
      const diff = toMin(nextPrayers[ch.prayerIndex].jamaat) - toMin(nextPrayers[ch.prayerIndex].adhan);
      if (Number.isFinite(diff) && diff >= 0) {
        nextPrayers[ch.prayerIndex].offset = diff;
      }
      modified = true;
    }
  }

  if (!modified) return config;
  return {
    ...config,
    prayers: nextPrayers,
  };
}

/**
 * Reverts a previously applied voice change history entry cleanly back to its old times.
 */
export function revertVoicePrayerChanges(
  config: MasjidConfig,
  entry: VoiceChangeHistoryEntry
): MasjidConfig {
  if (!entry || !Array.isArray(entry.changes) || entry.changes.length === 0) return config;
  const nextPrayers = config.prayers.map((p) => ({ ...p }));
  let modified = false;

  for (const ch of entry.changes) {
    if (ch.prayerIndex < 0 || ch.prayerIndex >= nextPrayers.length) continue;
    if (ch.field !== 'adhan' && ch.field !== 'jamaat') continue;
    if (!/^\d{2}:\d{2}$/.test(ch.oldTime24)) continue;
    if (nextPrayers[ch.prayerIndex][ch.field] !== ch.oldTime24) {
      nextPrayers[ch.prayerIndex][ch.field] = ch.oldTime24;
      const diff = toMin(nextPrayers[ch.prayerIndex].jamaat) - toMin(nextPrayers[ch.prayerIndex].adhan);
      if (Number.isFinite(diff) && diff >= 0) {
        nextPrayers[ch.prayerIndex].offset = diff;
      }
      modified = true;
    }
  }

  if (!modified) return config;
  return {
    ...config,
    prayers: nextPrayers,
  };
}

/**
 * Fast, reliable confirmation/cancellation detector for Hindi, Hinglish, and English
 * when a pending change is awaiting user confirmation.
 */
export function detectConfirmationIntent(utterance: string): 'confirm' | 'cancel' | null {
  const normalized = (utterance || '')
    .trim()
    .toLowerCase()
    .replace(/[।.,!?'"`~-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!normalized) return null;

  const cancelPatterns = [
    /^(nahi|nahin|na|no|nope|cancel|stop|mat karo|mat kar|ruko|chhodo|rehne do|band karo|galat|nahi karna)$/,
    /^(नहीं|नही|ना|रद्द|रद्द करो|मत करो|रोको|छोड़ो|रहने दो|गलत)$/,
    /\b(cancel|mat karo|nahi karna|rehne do)\b/,
    /(रद्द करो|मत करो|नहीं करना)/,
  ];
  for (const rx of cancelPatterns) {
    if (rx.test(normalized)) return 'cancel';
  }

  const confirmPatterns = [
    /^(haan|ha|han|ji|ji haan|haan ji|yes|yeah|yep|ok|okay|sure|confirm|bilkul|theek hai|thik hai|sahi hai|kar do|kardo|apply|done|save)$/,
    /^(हाँ|हां|जी|जी हाँ|जी हां|हाँ जी|ठीक है|सही है|बिल्कुल|कर दो|कर दीजिए|सेव करो|कन्फर्म)$/,
    /^(haan kar do|ji haan kar do|yes confirm|ok kar do|हाँ कर दो|जी हाँ कर दो)$/,
  ];
  for (const rx of confirmPatterns) {
    if (rx.test(normalized)) return 'confirm';
  }

  return null;
}

/**
 * Formats a concise human-friendly summary of applied voice changes for the audit log.
 */
export function formatVoiceChangesSummary(
  changes: readonly VoiceProposedChange[],
  language: VoiceLanguageStyle = 'hinglish'
): string {
  if (changes.length === 0) return '';
  if (changes.length === 1) {
    const c = changes[0];
    if (language === 'hi') {
      const f = c.field === 'adhan' ? 'अज़ान' : 'जमात';
      return `${c.prayerNameHi} ${f}: ${c.oldTime12} → ${c.newTime12}`;
    }
    const f = c.field === 'adhan' ? 'Azaan' : 'Jamaat';
    return `${c.prayerNameEn} ${f}: ${c.oldTime12} → ${c.newTime12}`;
  }
  const allSameField = changes.every((c) => c.field === changes[0].field);
  const allSameDelta = changes.every((c) => c.deltaMinutes === changes[0].deltaMinutes);
  if (changes.length === 5 && allSameField && allSameDelta) {
    const sign = changes[0].deltaMinutes > 0 ? '+' : '';
    const f =
      language === 'hi'
        ? changes[0].field === 'adhan'
          ? 'अज़ान'
          : 'जमात'
        : changes[0].field === 'adhan'
          ? 'Azaan'
          : 'Jamaat';
    return language === 'hi'
      ? `सभी नमाज़ों की ${f} (${sign}${changes[0].deltaMinutes} मिनट)`
      : `All 5 Prayers ${f} (${sign}${changes[0].deltaMinutes} min)`;
  }
  return changes
    .map((c) => `${c.prayerNameEn} ${c.field === 'adhan' ? 'Azaan' : 'Jamaat'} → ${c.newTime12}`)
    .join(', ');
}

export function buildVoiceSuccessReply(
  changes: readonly VoiceProposedChange[],
  language: VoiceLanguageStyle = 'hinglish'
): string {
  if (changes.length === 1) {
    const c = changes[0];
    if (language === 'hi') {
      const f = c.field === 'adhan' ? 'अज़ान' : 'जमात';
      return `${c.prayerNameHi} की ${f} का वक़्त सफलतापूर्वक ${c.newTime12} कर दिया गया है।`;
    }
    if (language === 'en') {
      const f = c.field === 'adhan' ? 'Adhan' : "Jama'at";
      return `${c.prayerNameEn} ${f} time has been successfully updated to ${c.newTime12}.`;
    }
    const f = c.field === 'adhan' ? 'azaan' : 'jamaat';
    return `${c.prayerNameEn} ki ${f} ka waqt successfully ${c.newTime12} kar diya gaya hai.`;
  }

  const allSameField = changes.every((c) => c.field === changes[0].field);
  const allSameDelta = changes.every((c) => c.deltaMinutes === changes[0].deltaMinutes);
  if (changes.length === 5 && allSameField && allSameDelta) {
    const absMin = Math.abs(changes[0].deltaMinutes);
    const dirHi = changes[0].deltaMinutes > 0 ? 'आगे' : 'पीछे';
    const dirHing = changes[0].deltaMinutes > 0 ? 'aage' : 'peeche';
    const dirEn = changes[0].deltaMinutes > 0 ? 'later' : 'earlier';
    if (language === 'hi') {
      const f = changes[0].field === 'adhan' ? 'अज़ान' : 'जमात';
      return `सभी पाँचों नमाज़ों की ${f} का वक़्त ${absMin} मिनट ${dirHi} कर दिया गया है।`;
    }
    if (language === 'en') {
      const f = changes[0].field === 'adhan' ? 'Adhan' : "Jama'at";
      return `All five prayers' ${f} times have been updated ${absMin} minutes ${dirEn}.`;
    }
    const f = changes[0].field === 'adhan' ? 'azaan' : 'jamaat';
    return `Sabhi paanchon namazon ki ${f} ka waqt successfully ${absMin} minute ${dirHing} kar diya gaya hai.`;
  }

  if (language === 'hi') {
    return `${changes.length} नमाज़ों का वक़्त सफलतापूर्वक अपडेट कर दिया गया है।`;
  }
  if (language === 'en') {
    return `${changes.length} prayer timings have been updated successfully.`;
  }
  return `${changes.length} namazon ka waqt successfully update kar diya gaya hai.`;
}

export function loadVoiceChangeHistory(): VoiceChangeHistoryEntry[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const key = getScopedStorageKey(VOICE_HISTORY_BASE_KEY);
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0, VOICE_HISTORY_MAX_ITEMS) : [];
  } catch {
    return [];
  }
}

export function saveVoiceChangeHistory(entries: readonly VoiceChangeHistoryEntry[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const key = getScopedStorageKey(VOICE_HISTORY_BASE_KEY);
    window.localStorage.setItem(key, JSON.stringify(entries.slice(0, VOICE_HISTORY_MAX_ITEMS)));
  } catch {
    // Ignore storage quota errors
  }
}
