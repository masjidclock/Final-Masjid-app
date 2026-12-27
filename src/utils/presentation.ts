import type {
  PresentationConfig,
  PresentationDeckSummary,
  PresentationFitMode,
  PresentationSlide,
  PresentationSlideSourceType,
  PresentationSyncMeta,
  PresentationTransition,
} from '../types/presentation';
import { minToHHMM, toMin, type PrayerTime } from './prayerLogic';

export type {
  DynamicBgMode,
  PresentationCardPalette,
  PresentationConfig,
  PresentationDeckSummary,
  PresentationFitMode,
  PresentationSlide,
  PresentationSlideSourceType,
  PresentationSyncMeta,
  PresentationTransition,
} from '../types/presentation';

export const DEFAULT_PRESENTATION_CONFIG: PresentationConfig = {
  intervalSeconds: 12,
  transition: 'fade',
  fitMode: 'contain',
  paused: false,
  loop: true,
  activeDeckId: null,
  slides: [],
  decks: [],
  updatedAt: 0,
};

export const DEFAULT_PRESENTATION_META: PresentationSyncMeta = {
  intervalSeconds: 12,
  transition: 'fade',
  fitMode: 'contain',
  paused: false,
  loop: true,
  activeDeckId: null,
  currentSlideIndex: 0,
  updatedAt: 0,
  defaultSlideEnabled: true,
  defaultSlideTheme: 'cream',
};

export const PRESENTATION_STAGE_W = 1280;
export const PRESENTATION_STAGE_H = 720;
export const MAX_PRESENTATION_SYNC_SLIDES = 25;
export const MAX_SLIDE_DATA_URL_CHARS = 280_000;

export interface AutoAdjustedImageSpec {
  width: number;
  height: number;
  naturalWidth: number;
  naturalHeight: number;
  scale: number;
  aspectMode: 'landscape' | 'portrait' | 'square' | 'ultrawide';
  wasResized: boolean;
  wasUpscaled: boolean;
}

/**
 * Pure self-adjusting resolution calculator for Presentation Mode images.
 * - Downscales oversized 4K / 12MP phone photos & tall screenshots cleanly into 1280x720 HD
 *   while strictly preserving aspect ratio (zero stretching or distortion).
 * - Gently upscales small low-res images (up to 3x, capped by maxW/maxH) so posters stay legible on TV.
 */
export function computeAutoAdjustedImageDimensions(
  naturalWidth: number,
  naturalHeight: number,
  maxW: number = PRESENTATION_STAGE_W,
  maxH: number = PRESENTATION_STAGE_H,
  maxUpscaleFactor: number = 3
): AutoAdjustedImageSpec {
  const safeMaxW = Math.max(64, Math.round(Number.isFinite(maxW) ? maxW : PRESENTATION_STAGE_W));
  const safeMaxH = Math.max(64, Math.round(Number.isFinite(maxH) ? maxH : PRESENTATION_STAGE_H));
  const nw = Math.max(1, Math.round(Number.isFinite(naturalWidth) && naturalWidth > 0 ? naturalWidth : safeMaxW));
  const nh = Math.max(1, Math.round(Number.isFinite(naturalHeight) && naturalHeight > 0 ? naturalHeight : safeMaxH));

  const fitScale = Math.min(safeMaxW / nw, safeMaxH / nh);
  const scale = fitScale < 1 ? fitScale : Math.min(fitScale, Math.max(1, maxUpscaleFactor));

  const width = Math.max(2, Math.min(safeMaxW, Math.round(nw * scale)));
  const height = Math.max(2, Math.min(safeMaxH, Math.round(nh * scale)));

  const ratio = nw / nh;
  const aspectMode: AutoAdjustedImageSpec['aspectMode'] =
    ratio >= 0.9 && ratio <= 1.12
      ? 'square'
      : ratio < 0.9
      ? 'portrait'
      : ratio > 2.1
      ? 'ultrawide'
      : 'landscape';

  return {
    width,
    height,
    naturalWidth: nw,
    naturalHeight: nh,
    scale,
    aspectMode,
    wasResized: width !== nw || height !== nh,
    wasUpscaled: scale > 1.001,
  };
}

/** Sanitizes any slide or deck identifier to match Firestore isValidId (`^[a-zA-Z0-9_-]{1,128}$`). */
export function sanitizePresentationDocId(raw: string, fallback = 'slide-1'): string {
  const cleaned = String(raw || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 128);
  return cleaned || fallback;
}

const VALID_TRANSITIONS: PresentationTransition[] = ['fade', 'slide', 'zoom'];
const VALID_FIT_MODES: PresentationFitMode[] = ['contain', 'cover'];
const VALID_SOURCE_TYPES: PresentationSlideSourceType[] = ['image', 'pptx', 'ppt', 'template'];

export function sanitizePresentationMeta(raw: unknown): PresentationSyncMeta {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_PRESENTATION_META };
  const obj = raw as Record<string, unknown>;
  const intervalRaw = Number(obj.intervalSeconds);
  const intervalSeconds = Number.isFinite(intervalRaw)
    ? Math.max(4, Math.min(180, Math.round(intervalRaw)))
    : DEFAULT_PRESENTATION_META.intervalSeconds;

  const transition = VALID_TRANSITIONS.includes(obj.transition as PresentationTransition)
    ? (obj.transition as PresentationTransition)
    : DEFAULT_PRESENTATION_META.transition;

  const fitMode = VALID_FIT_MODES.includes(obj.fitMode as PresentationFitMode)
    ? (obj.fitMode as PresentationFitMode)
    : DEFAULT_PRESENTATION_META.fitMode;

  const idxRaw = Number(obj.currentSlideIndex);
  const currentSlideIndex =
    Number.isFinite(idxRaw) && idxRaw >= 0 ? Math.floor(idxRaw) : 0;

  return {
    intervalSeconds,
    transition,
    fitMode,
    paused: Boolean(obj.paused),
    loop: obj.loop !== false,
    activeDeckId:
      typeof obj.activeDeckId === 'string' && obj.activeDeckId.trim()
        ? obj.activeDeckId.trim()
        : null,
    currentSlideIndex,
    updatedAt:
      typeof obj.updatedAt === 'number' && Number.isFinite(obj.updatedAt) ? obj.updatedAt : 0,
    defaultSlideEnabled: obj.defaultSlideEnabled !== false,
    defaultSlideTheme: obj.defaultSlideTheme === 'emerald' ? 'emerald' : 'cream',
  };
}

export function normalizePresentationConfig(raw: unknown): PresentationConfig {
  if (!raw || typeof raw !== 'object') {
    return {
      ...DEFAULT_PRESENTATION_CONFIG,
      slides: [],
      decks: [],
    };
  }
  const obj = raw as Record<string, unknown>;
  const meta = sanitizePresentationMeta(obj);

  const rawSlides = Array.isArray(obj.slides) ? obj.slides : [];
  const slides: PresentationSlide[] = [];
  for (let i = 0; i < rawSlides.length; i++) {
    const item = rawSlides[i] as Record<string, unknown> | null;
    if (!item || typeof item !== 'object') continue;
    const imageDataUrl =
      typeof item.imageDataUrl === 'string' ? item.imageDataUrl.trim() : '';
    if (!imageDataUrl) continue;
    const sourceType = VALID_SOURCE_TYPES.includes(
      item.sourceType as PresentationSlideSourceType
    )
      ? (item.sourceType as PresentationSlideSourceType)
      : 'image';
    slides.push({
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : `slide-${i + 1}`,
      deckId:
        typeof item.deckId === 'string' && item.deckId.trim()
          ? item.deckId.trim()
          : 'default-deck',
      deckName:
        typeof item.deckName === 'string' && item.deckName.trim()
          ? item.deckName.trim()
          : 'Uploaded Presentation',
      title:
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim()
          : `Slide ${i + 1}`,
      subtitle:
        typeof item.subtitle === 'string' && item.subtitle.trim()
          ? item.subtitle.trim()
          : undefined,
      sourceType,
      slideIndex:
        typeof item.slideIndex === 'number' && Number.isFinite(item.slideIndex)
          ? Math.max(0, Math.floor(item.slideIndex))
          : i,
      imageDataUrl,
      extractedText:
        typeof item.extractedText === 'string' ? item.extractedText.slice(0, 600) : undefined,
      enabled: item.enabled !== false,
      createdAt:
        typeof item.createdAt === 'number' && Number.isFinite(item.createdAt)
          ? item.createdAt
          : Date.now(),
    });
  }

  const decksMap = new Map<string, PresentationDeckSummary>();
  const rawDecks = Array.isArray(obj.decks) ? obj.decks : [];
  for (const d of rawDecks) {
    if (!d || typeof d !== 'object') continue;
    const deck = d as Record<string, unknown>;
    const id = typeof deck.id === 'string' ? deck.id.trim() : '';
    if (!id) continue;
    const count = slides.filter((s) => s.deckId === id).length;
    if (count === 0) continue;
    decksMap.set(id, {
      id,
      name:
        typeof deck.name === 'string' && deck.name.trim()
          ? deck.name.trim()
          : 'Uploaded Deck',
      sourceType: VALID_SOURCE_TYPES.includes(
        deck.sourceType as PresentationSlideSourceType
      )
        ? (deck.sourceType as PresentationSlideSourceType)
        : 'image',
      slideCount: count,
      uploadedAt:
        typeof deck.uploadedAt === 'number' && Number.isFinite(deck.uploadedAt)
          ? deck.uploadedAt
          : Date.now(),
      fileSizeBytes:
        typeof deck.fileSizeBytes === 'number' && Number.isFinite(deck.fileSizeBytes)
          ? deck.fileSizeBytes
          : undefined,
    });
  }

  // Ensure every slide's deckId has a valid deck summary
  for (const s of slides) {
    if (!decksMap.has(s.deckId)) {
      decksMap.set(s.deckId, {
        id: s.deckId,
        name: s.deckName,
        sourceType: s.sourceType,
        slideCount: slides.filter((item) => item.deckId === s.deckId).length,
        uploadedAt: s.createdAt,
      });
    }
  }

  const activeDeckId =
    meta.activeDeckId && decksMap.has(meta.activeDeckId) ? meta.activeDeckId : null;

  return {
    intervalSeconds: meta.intervalSeconds,
    transition: meta.transition,
    fitMode: meta.fitMode,
    paused: meta.paused,
    loop: meta.loop,
    activeDeckId,
    slides,
    decks: Array.from(decksMap.values()),
    updatedAt: meta.updatedAt,
  };
}

export function getVisiblePresentationSlides(
  config: Pick<PresentationConfig, 'slides' | 'activeDeckId'>
): PresentationSlide[] {
  return config.slides.filter(
    (s) => s.enabled && (!config.activeDeckId || s.deckId === config.activeDeckId)
  );
}

export function reorderPresentationSlide(
  slides: PresentationSlide[],
  fromIndex: number,
  toIndex: number
): PresentationSlide[] {
  if (
    fromIndex < 0 ||
    toIndex < 0 ||
    fromIndex >= slides.length ||
    toIndex >= slides.length ||
    fromIndex === toIndex
  ) {
    return slides;
  }
  const next = [...slides];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

export function movePresentationSlide(
  slides: PresentationSlide[],
  slideId: string,
  direction: 'up' | 'down'
): PresentationSlide[] {
  const idx = slides.findIndex((s) => s.id === slideId);
  if (idx === -1) return slides;
  const target = direction === 'up' ? idx - 1 : idx + 1;
  return reorderPresentationSlide(slides, idx, target);
}

export function replacePresentationSlide(
  slides: PresentationSlide[],
  targetSlideId: string,
  replacement: PresentationSlide
): PresentationSlide[] {
  return slides.map((s) =>
    s.id === targetSlideId
      ? {
          ...replacement,
          id: targetSlideId,
          enabled: s.enabled,
        }
      : s
  );
}

export function rebuildDecksFromSlides(
  slides: PresentationSlide[],
  existingDecks: PresentationDeckSummary[]
): PresentationDeckSummary[] {
  const existingMap = new Map(existingDecks.map((d) => [d.id, d]));
  const result = new Map<string, PresentationDeckSummary>();
  for (const s of slides) {
    const prev = existingMap.get(s.deckId);
    const existing = result.get(s.deckId);
    if (existing) {
      existing.slideCount += 1;
    } else {
      result.set(s.deckId, {
        id: s.deckId,
        name: prev?.name || s.deckName,
        sourceType: prev?.sourceType || s.sourceType,
        slideCount: 1,
        uploadedAt: prev?.uploadedAt || s.createdAt,
        fileSizeBytes: prev?.fileSizeBytes,
      });
    }
  }
  return Array.from(result.values());
}

export function removePresentationSlide(
  config: PresentationConfig,
  slideId: string
): PresentationConfig {
  const slides = config.slides.filter((s) => s.id !== slideId);
  const decks = rebuildDecksFromSlides(slides, config.decks);
  const activeDeckId =
    config.activeDeckId && decks.some((d) => d.id === config.activeDeckId)
      ? config.activeDeckId
      : null;
  return {
    ...config,
    slides,
    decks,
    activeDeckId,
    updatedAt: Date.now(),
  };
}

export function removePresentationDeck(
  config: PresentationConfig,
  deckId: string
): PresentationConfig {
  const slides = config.slides.filter((s) => s.deckId !== deckId);
  const decks = rebuildDecksFromSlides(slides, config.decks);
  const activeDeckId = config.activeDeckId === deckId ? null : config.activeDeckId;
  return {
    ...config,
    slides,
    decks,
    activeDeckId,
    updatedAt: Date.now(),
  };
}

export function getNextPresentationSlideIndex(
  currentIndex: number,
  total: number,
  direction: 1 | -1,
  loop = true
): number {
  if (total <= 0) return 0;
  const safeCurrent = ((currentIndex % total) + total) % total;
  if (loop) {
    return (safeCurrent + direction + total) % total;
  }
  return Math.max(0, Math.min(total - 1, safeCurrent + direction));
}

export const DEFAULT_APP_PROMO_SLIDE_COUNT = 5;
export const DEFAULT_APP_SLIDE_ENABLED_KEY = 'masjid-tv-default-app-slide-enabled';
export const DEFAULT_APP_SLIDE_THEME_KEY = 'masjid-tv-default-app-slide-theme';
export type DefaultAppSlideTheme = 'cream' | 'emerald';

/**
 * Returns the active slide count for Presentation Mode:
 * - When the built-in animated Jama Masjid App deck is enabled (default), it leads as Slides 1–5
 *   ahead of any uploaded slides so it plays automatically without uploading anything.
 * - When explicitly turned off, returns only the uploaded visible slide count (0 if none uploaded).
 */
export function getEffectivePresentationSlideCount(
  uploadedVisibleCount: number,
  includeDefaultAppSlides = true
): number {
  const safeUploaded = Math.max(0, Math.floor(uploadedVisibleCount));
  if (includeDefaultAppSlides) {
    return DEFAULT_APP_PROMO_SLIDE_COUNT + safeUploaded;
  }
  return safeUploaded;
}

/** Resolves whether a given presentation slide index belongs to the default animated deck, an uploaded slide, or empty/off state. */
export function resolvePresentationSlideSlot(
  slideIndex: number,
  uploadedVisibleCount: number,
  includeDefaultAppSlides = true
):
  | { kind: 'default'; defaultIndex: number; totalSlides: number; safeIndex: number }
  | { kind: 'uploaded'; uploadedIndex: number; totalSlides: number; safeIndex: number }
  | { kind: 'empty'; totalSlides: 0; safeIndex: 0 } {
  const safeUploaded = Math.max(0, Math.floor(uploadedVisibleCount));
  const useDefaultPrefix = includeDefaultAppSlides;
  const totalSlides = useDefaultPrefix
    ? DEFAULT_APP_PROMO_SLIDE_COUNT + safeUploaded
    : safeUploaded;
  if (totalSlides === 0) {
    return {
      kind: 'empty',
      totalSlides: 0,
      safeIndex: 0,
    };
  }
  const safeIndex = ((slideIndex % totalSlides) + totalSlides) % totalSlides;

  if (useDefaultPrefix && safeIndex < DEFAULT_APP_PROMO_SLIDE_COUNT) {
    return {
      kind: 'default',
      defaultIndex: safeIndex,
      totalSlides,
      safeIndex,
    };
  }
  return {
    kind: 'uploaded',
    uploadedIndex: useDefaultPrefix ? safeIndex - DEFAULT_APP_PROMO_SLIDE_COUNT : safeIndex,
    totalSlides,
    safeIndex,
  };
}

export function loadDefaultAppSlideEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    const raw = window.localStorage.getItem(DEFAULT_APP_SLIDE_ENABLED_KEY);
    if (raw === '0' || raw === 'false') return false;
    return true;
  } catch {
    return true;
  }
}

export function saveDefaultAppSlideEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEFAULT_APP_SLIDE_ENABLED_KEY, enabled ? '1' : '0');
    window.dispatchEvent(
      new CustomEvent('masjid-default-app-slide-changed', { detail: { enabled } })
    );
  } catch {
    // ignore storage errors
  }
}

export function loadDefaultAppSlideTheme(): DefaultAppSlideTheme {
  if (typeof window === 'undefined') return 'cream';
  try {
    const raw = window.localStorage.getItem(DEFAULT_APP_SLIDE_THEME_KEY);
    return raw === 'emerald' ? 'emerald' : 'cream';
  } catch {
    return 'cream';
  }
}

export function saveDefaultAppSlideTheme(theme: DefaultAppSlideTheme): void {
  if (typeof window === 'undefined') return;
  try {
    const normalized: DefaultAppSlideTheme = theme === 'emerald' ? 'emerald' : 'cream';
    window.localStorage.setItem(DEFAULT_APP_SLIDE_THEME_KEY, normalized);
    window.dispatchEvent(
      new CustomEvent('masjid-default-app-slide-theme-changed', { detail: { theme: normalized } })
    );
  } catch {
    // ignore storage errors
  }
}

export function getFajrStartEnd(
  timings: Record<string, string> | undefined,
  prayers: PrayerTime[],
  rawSunrise?: string,
  configuredSunrise?: string
): { start: string; end: string } {
  const fajrPrayer = prayers.find((p) => p.en === 'FAJR') || prayers[0];
  const rawFajr = timings?.Fajr;
  const start =
    typeof rawFajr === 'string' && rawFajr.trim()
      ? minToHHMM(toMin(rawFajr))
      : fajrPrayer?.adhan || '04:27';
  const rawRise = timings?.Sunrise || rawSunrise || configuredSunrise;
  const end =
    typeof rawRise === 'string' && rawRise.trim()
      ? minToHHMM(toMin(rawRise))
      : configuredSunrise || '05:48';
  return { start, end };
}

export function formatDigitalClockParts(date: Date): {
  digits: string;
  period: 'AM' | 'PM';
} {
  const h24 = date.getHours();
  const m = date.getMinutes();
  const period: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 || 12;
  const digits = `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return { digits, period };
}

export interface PptBinaryExtractedContent {
  textBlocks: string[];
  images: { mimeType: string; bytes: Uint8Array }[];
}

/**
 * Extracts readable UTF-16LE (TextCharsAtom 0x0FA0) / ASCII (TextBytesAtom 0x0FA8) text runs
 * and embedded PNG / JPEG streams from legacy .ppt (OLE2 binary) buffers without external binaries.
 */
export function parsePptBinaryRecords(buffer: ArrayBuffer | Uint8Array): PptBinaryExtractedContent {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const textBlocks: string[] = [];
  const seenText = new Set<string>();
  const images: { mimeType: string; bytes: Uint8Array }[] = [];

  const pushText = (raw: string) => {
    const cleaned = raw
      .replace(/[\r\x0B]+/g, '\n')
      .replace(/[^\S\n]+/g, ' ')
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length >= 2 && /[A-Za-z0-9\u0600-\u06FF\u0900-\u097F]/.test(line))
      .join('\n')
      .trim();
    if (cleaned.length >= 2 && !seenText.has(cleaned)) {
      seenText.add(cleaned);
      textBlocks.push(cleaned);
    }
  };

  // Scan MS-PPT record headers: [recVerAndInstance (2B)][recType (2B)][recLen (4B)]
  for (let i = 0; i + 8 <= bytes.length; i += 2) {
    const recType = view.getUint16(i + 2, true);
    const recLen = view.getUint32(i + 4, true);
    if (recLen === 0 || recLen > 65536 || i + 8 + recLen > bytes.length) continue;

    if (recType === 0x0fa0 && recLen % 2 === 0) {
      // TextCharsAtom (UTF-16LE)
      let out = '';
      for (let j = 0; j < recLen; j += 2) {
        const ch = view.getUint16(i + 8 + j, true);
        if (ch === 0x0d || ch === 0x0b || ch === 0x0a) out += '\n';
        else if (ch >= 0x20 && ch !== 0xfffd) out += String.fromCharCode(ch);
      }
      pushText(out);
      i += 6 + recLen - (recLen % 2);
    } else if (recType === 0x0fa8) {
      // TextBytesAtom (ISO-8859-1 / ASCII)
      let out = '';
      let printable = 0;
      for (let j = 0; j < recLen; j++) {
        const b = bytes[i + 8 + j];
        if (b === 0x0d || b === 0x0b || b === 0x0a) {
          out += '\n';
          printable++;
        } else if (b >= 0x20 && b <= 0x7e) {
          out += String.fromCharCode(b);
          printable++;
        }
      }
      if (printable >= recLen * 0.75) {
        pushText(out);
      }
    }
  }

  // Scan embedded PNG images (89 50 4E 47 0D 0A 1A 0A ... IEND AE 42 60 82)
  for (let i = 0; i + 16 < bytes.length && images.length < 16; i++) {
    if (
      bytes[i] === 0x89 &&
      bytes[i + 1] === 0x50 &&
      bytes[i + 2] === 0x4e &&
      bytes[i + 3] === 0x47 &&
      bytes[i + 4] === 0x0d &&
      bytes[i + 5] === 0x0a &&
      bytes[i + 6] === 0x1a &&
      bytes[i + 7] === 0x0a
    ) {
      const maxEnd = Math.min(bytes.length, i + 4 * 1024 * 1024);
      for (let j = i + 8; j + 8 <= maxEnd; j++) {
        if (
          bytes[j] === 0x49 &&
          bytes[j + 1] === 0x45 &&
          bytes[j + 2] === 0x4e &&
          bytes[j + 3] === 0x44 &&
          bytes[j + 4] === 0xae &&
          bytes[j + 5] === 0x42 &&
          bytes[j + 6] === 0x60 &&
          bytes[j + 7] === 0x82
        ) {
          images.push({
            mimeType: 'image/png',
            bytes: bytes.slice(i, j + 8),
          });
          i = j + 7;
          break;
        }
      }
    } else if (
      bytes[i] === 0xff &&
      bytes[i + 1] === 0xd8 &&
      bytes[i + 2] === 0xff &&
      (bytes[i + 3] === 0xe0 || bytes[i + 3] === 0xe1 || bytes[i + 3] === 0xdb)
    ) {
      const maxEnd = Math.min(bytes.length, i + 4 * 1024 * 1024);
      for (let j = i + 4; j + 1 < maxEnd; j++) {
        if (bytes[j] === 0xff && bytes[j + 1] === 0xd9) {
          if (j + 2 - i > 512) {
            images.push({
              mimeType: 'image/jpeg',
              bytes: bytes.slice(i, j + 2),
            });
          }
          i = j + 1;
          break;
        }
      }
    }
  }

  return { textBlocks, images };
}
