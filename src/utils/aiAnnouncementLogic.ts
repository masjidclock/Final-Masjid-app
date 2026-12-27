export type AnnouncementAiAction =
  | 'expand'
  | 'polish'
  | 'hindi'
  | 'english'
  | 'bilingual'
  | 'shorten'
  | 'jumuah'
  | 'etiquette';

export interface AnnouncementAiRequestPayload {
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

export const DEFAULT_ANNOUNCEMENT_MAX_LEN = 400;

/**
 * Clamp text cleanly without breaking UTF-16 surrogate pairs (e.g. emojis) or mid-word if close to boundary.
 */
export function clampSafeTickerText(text: string, maxLen: number = DEFAULT_ANNOUNCEMENT_MAX_LEN): string {
  const limit = Math.max(40, Math.min(400, Math.trunc(maxLen)));
  if (text.length <= limit) return text;

  let cut = limit;
  // Avoid splitting UTF-16 surrogate pair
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

/**
 * Strip markdown formatting, outer quotes, and bullet prefixes so AI output is directly ticker-ready.
 */
export function sanitizeAiAnnouncementOutput(
  rawText: string,
  maxLen: number = DEFAULT_ANNOUNCEMENT_MAX_LEN
): string {
  if (!rawText || typeof rawText !== 'string') return '';

  let cleaned = rawText
    .replace(/```(?:json|text|markdown)?/gi, '')
    .replace(/```/g, '')
    .trim();

  // Strip wrapping straight or curly quotes if the entire string is quoted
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

  // Collapse multi-line notes into clean ticker pipe separators, collapse extra spaces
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

/**
 * Deduplicate and sanitize alternative announcement variants returned alongside the primary draft.
 */
export function normalizeAiVariants(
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

/**
 * Validate requested AI action safely.
 */
export function isValidAnnouncementAiAction(action: unknown): action is AnnouncementAiAction {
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

/**
 * Build deterministic system & user prompts for the MASJID TV & Mobile Announcement AI Writer.
 */
export function buildAnnouncementAiPrompt(payload: AnnouncementAiRequestPayload): {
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

/**
 * Format Gemini SDK / HTTP errors into actionable status codes and user-visible messages.
 */
export function formatGeminiErrorMessage(err: unknown): {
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
  if (
    numericStatus === 400 ||
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid')
  ) {
    return {
      status: 400,
      code: 'API_KEY_INVALID',
      message: 'Invalid Gemini API key or request (400). Please check your API key in Settings > Secrets.',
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

/**
 * Resolve the /api/ai/announcement-assist endpoint URL for both web HTTP/HTTPS and file:// native APKs.
 */
export function resolveAnnouncementAiEndpoint(
  fallbackCloudConfigUrl: string,
  customSyncUrl?: string,
  protocol?: string
): string {
  const isFileProtocol =
    protocol === 'file:' ||
    (typeof window !== 'undefined' && window.location?.protocol === 'file:');
  if (!isFileProtocol) {
    return '/api/ai/announcement-assist';
  }
  const baseSource = (customSyncUrl || fallbackCloudConfigUrl || '').trim();
  if (/^https?:\/\//i.test(baseSource)) {
    return `${baseSource.replace(/\/api\/config\/?$/i, '').replace(/\/+$/, '')}/api/ai/announcement-assist`;
  }
  return '/api/ai/announcement-assist';
}

