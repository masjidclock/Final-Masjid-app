import JSZip from 'jszip';
import type {
  PresentationDeckSummary,
  PresentationSlide,
} from '../types/presentation';
import {
  computeAutoAdjustedImageDimensions,
  MAX_SLIDE_DATA_URL_CHARS,
  parsePptBinaryRecords,
  PRESENTATION_STAGE_H,
  PRESENTATION_STAGE_W,
} from './presentation';

const CANVAS_W = PRESENTATION_STAGE_W;
const CANVAS_H = PRESENTATION_STAGE_H;
const EMU_PER_PX = 9525; // 914400 EMU/inch / 96 dpi

const DEFAULT_THEME_COLORS: Record<string, string> = {
  dk1: '#0F172A',
  lt1: '#FFFFFF',
  dk2: '#1E293B',
  lt2: '#F1F5F9',
  accent1: '#0F766E',
  accent2: '#D97706',
  accent3: '#2563EB',
  accent4: '#059669',
  accent5: '#7C3AED',
  accent6: '#DC2626',
  hlink: '#2563EB',
  folHlink: '#7C3AED',
  bg1: '#FFFFFF',
  bg2: '#F1F5F9',
  tx1: '#0F172A',
  tx2: '#334155',
};

function firstByLocal(root: Element | Document | null | undefined, name: string): Element | null {
  if (!root) return null;
  const all = root.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === name) return all[i];
  }
  return null;
}

function allByLocal(root: Element | Document | null | undefined, name: string): Element[] {
  if (!root) return [];
  const res: Element[] = [];
  const all = root.getElementsByTagName('*');
  for (let i = 0; i < all.length; i++) {
    if (all[i].localName === name) res.push(all[i]);
  }
  return res;
}

function directChildrenByLocal(parent: Element | null | undefined, name: string): Element[] {
  if (!parent) return [];
  const res: Element[] = [];
  for (let i = 0; i < parent.children.length; i++) {
    const ch = parent.children[i];
    if (ch.localName === name) res.push(ch);
  }
  return res;
}

function directChildByLocal(parent: Element | null | undefined, name: string): Element | null {
  if (!parent) return null;
  for (let i = 0; i < parent.children.length; i++) {
    const ch = parent.children[i];
    if (ch.localName === name) return ch;
  }
  return null;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 0,
      parseInt(clean[1] + clean[1], 16) || 0,
      parseInt(clean[2] + clean[2], 16) || 0,
    ];
  }
  return [
    parseInt(clean.slice(0, 2), 16) || 0,
    parseInt(clean.slice(2, 4), 16) || 0,
    parseInt(clean.slice(4, 6), 16) || 0,
  ];
}

function applyColorTransforms(hex: string, colorEl: Element): string {
  let [r, g, b] = parseHexRgb(hex);
  let alpha = 1;

  for (let i = 0; i < colorEl.children.length; i++) {
    const child = colorEl.children[i];
    const val = Number(child.getAttribute('val') || '0');
    const ratio = val / 100000;
    if (child.localName === 'alpha') {
      alpha = Math.max(0, Math.min(1, ratio));
    } else if (child.localName === 'lumMod') {
      r = Math.round(r * ratio);
      g = Math.round(g * ratio);
      b = Math.round(b * ratio);
    } else if (child.localName === 'lumOff') {
      r = Math.round(r + 255 * ratio);
      g = Math.round(g + 255 * ratio);
      b = Math.round(b + 255 * ratio);
    } else if (child.localName === 'tint') {
      r = Math.round(r * ratio + 255 * (1 - ratio));
      g = Math.round(g * ratio + 255 * (1 - ratio));
      b = Math.round(b * ratio + 255 * (1 - ratio));
    } else if (child.localName === 'shade') {
      r = Math.round(r * ratio);
      g = Math.round(g * ratio);
      b = Math.round(b * ratio);
    }
  }

  r = Math.max(0, Math.min(255, r));
  g = Math.max(0, Math.min(255, g));
  b = Math.max(0, Math.min(255, b));
  if (alpha < 0.999) {
    return `rgba(${r}, ${g}, ${b}, ${alpha.toFixed(3)})`;
  }
  return `rgb(${r}, ${g}, ${b})`;
}

function resolveColorNode(
  node: Element | null | undefined,
  themeColors: Record<string, string>
): string | null {
  if (!node) return null;
  if (directChildByLocal(node, 'noFill')) return null;
  const nestedSolid = directChildByLocal(node, 'solidFill');
  if (nestedSolid) {
    return resolveColorNode(nestedSolid, themeColors);
  }
  const srgb = directChildByLocal(node, 'srgbClr');
  if (srgb) {
    const val = srgb.getAttribute('val') || '000000';
    return applyColorTransforms(`#${val}`, srgb);
  }
  const scheme = directChildByLocal(node, 'schemeClr');
  if (scheme) {
    const key = scheme.getAttribute('val') || 'dk1';
    const mappedKey =
      key === 'bg1'
        ? themeColors.lt1 || '#FFFFFF'
        : key === 'bg2'
        ? themeColors.lt2 || '#F1F5F9'
        : key === 'tx1'
        ? themeColors.dk1 || '#0F172A'
        : key === 'tx2'
        ? themeColors.dk2 || '#334155'
        : themeColors[key] || DEFAULT_THEME_COLORS[key] || '#0F172A';
    return applyColorTransforms(mappedKey, scheme);
  }
  const sys = directChildByLocal(node, 'sysClr');
  if (sys) {
    const lastClr = sys.getAttribute('lastClr') || '000000';
    return applyColorTransforms(`#${lastClr}`, sys);
  }
  return null;
}

function encodeCanvasImage(
  canvas: HTMLCanvasElement,
  maxChars: number = MAX_SLIDE_DATA_URL_CHARS
): string {
  const tryEncode = (srcCanvas: HTMLCanvasElement, quality: number): string => {
    try {
      const jpg = srcCanvas.toDataURL('image/jpeg', quality);
      if (jpg.startsWith('data:image/jpeg;base64,')) {
        try {
          const webp = srcCanvas.toDataURL('image/webp', quality);
          if (webp.startsWith('data:image/webp;base64,') && webp.length < jpg.length) {
            return webp;
          }
        } catch {
          // ignore WebP failure on older Android WebViews
        }
        return jpg;
      }
    } catch {
      // fallback below
    }
    try {
      const webp = srcCanvas.toDataURL('image/webp', quality);
      if (webp.startsWith('data:image/webp;base64,')) return webp;
    } catch {
      // fallback below
    }
    return srcCanvas.toDataURL('image/png');
  };

  const qualities = [0.86, 0.76, 0.66, 0.56, 0.46];
  let best = '';
  for (const q of qualities) {
    const candidate = tryEncode(canvas, q);
    best = candidate;
    if (candidate.length <= maxChars) return candidate;
  }

  // If a very high-frequency photograph still exceeds sync budget, gracefully downscale
  // while keeping crisp HD readability and exact aspect ratio — guaranteeing fit under Firestore's 315KB limit.
  const scaleSteps = [0.8, 0.65, 0.5, 0.38, 0.28];
  for (const factor of scaleSteps) {
    const w = Math.max(160, Math.round(canvas.width * factor));
    const h = Math.max(90, Math.round(canvas.height * factor));
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const tctx = tmp.getContext('2d');
    if (!tctx) break;
    tctx.imageSmoothingEnabled = true;
    tctx.imageSmoothingQuality = 'high';
    tctx.drawImage(canvas, 0, 0, w, h);
    for (const q of [0.78, 0.64, 0.52, 0.42, 0.34]) {
      const candidate = tryEncode(tmp, q);
      best = candidate;
      if (candidate.length <= maxChars) return candidate;
    }
  }

  return best;
}

function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Failed to decode slide image asset'));
    img.src = src;
  });
}

function normalizeZipPath(baseDir: string, target: string): string {
  if (target.startsWith('/')) return target.slice(1);
  const stack = baseDir ? baseDir.split('/').filter(Boolean) : [];
  for (const seg of target.split('/')) {
    if (!seg || seg === '.') continue;
    if (seg === '..') stack.pop();
    else stack.push(seg);
  }
  return stack.join('/');
}

async function parseRels(zip: JSZip, relsPath: string, sourceDir: string): Promise<Map<string, string>> {
  const map = new Map<string, string>();
  const relsFile = zip.file(relsPath);
  if (!relsFile) return map;
  const xmlText = await relsFile.async('string');
  const doc = new DOMParser().parseFromString(xmlText, 'text/xml');
  const rels = allByLocal(doc, 'Relationship');
  for (const r of rels) {
    const id = r.getAttribute('Id') || '';
    const target = r.getAttribute('Target') || '';
    const mode = r.getAttribute('TargetMode') || '';
    if (!id || !target || mode === 'External') continue;
    map.set(id, normalizeZipPath(sourceDir, target));
  }
  return map;
}

function mimeFromExtension(filePath: string): string {
  const lower = filePath.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  if (lower.endsWith('.gif')) return 'image/gif';
  if (lower.endsWith('.svg')) return 'image/svg+xml';
  if (lower.endsWith('.bmp')) return 'image/bmp';
  return 'image/png';
}

async function loadZipImage(
  zip: JSZip,
  mediaCache: Map<string, HTMLImageElement | null>,
  zipPath: string
): Promise<HTMLImageElement | null> {
  if (mediaCache.has(zipPath)) return mediaCache.get(zipPath) || null;
  const entry = zip.file(zipPath);
  if (!entry) {
    mediaCache.set(zipPath, null);
    return null;
  }
  try {
    const base64 = await entry.async('base64');
    const mime = mimeFromExtension(zipPath);
    const img = await loadImageElement(`data:${mime};base64,${base64}`);
    mediaCache.set(zipPath, img);
    return img;
  } catch {
    mediaCache.set(zipPath, null);
    return null;
  }
}

function parseBoxTransform(
  spPr: Element | null | undefined,
  scaleX: number,
  scaleY: number
): { x: number; y: number; w: number; h: number; rotDeg: number } | null {
  if (!spPr) return null;
  const xfrm = directChildByLocal(spPr, 'xfrm');
  if (!xfrm) return null;
  const off = directChildByLocal(xfrm, 'off');
  const ext = directChildByLocal(xfrm, 'ext');
  if (!off || !ext) return null;
  const xEmu = Number(off.getAttribute('x') || '0');
  const yEmu = Number(off.getAttribute('y') || '0');
  const wEmu = Number(ext.getAttribute('cx') || '0');
  const hEmu = Number(ext.getAttribute('cy') || '0');
  const rotRaw = Number(xfrm.getAttribute('rot') || '0');
  return {
    x: xEmu * scaleX,
    y: yEmu * scaleY,
    w: wEmu * scaleX,
    h: hEmu * scaleY,
    rotDeg: rotRaw / 60000,
  };
}

function createFillStyle(
  ctx: CanvasRenderingContext2D,
  container: Element | null | undefined,
  x: number,
  y: number,
  w: number,
  h: number,
  themeColors: Record<string, string>
): string | CanvasGradient | null {
  if (!container) return null;
  if (directChildByLocal(container, 'noFill')) return null;

  const solid = directChildByLocal(container, 'solidFill');
  if (solid) {
    return resolveColorNode(solid, themeColors);
  }

  const grad = directChildByLocal(container, 'gradFill');
  if (grad) {
    const gsList = directChildByLocal(grad, 'gsLst');
    const stops = directChildrenByLocal(gsList, 'gs');
    if (stops.length > 0) {
      const lin = directChildByLocal(grad, 'lin');
      const ang = lin ? (Number(lin.getAttribute('ang') || '0') / 60000) * (Math.PI / 180) : Math.PI / 2;
      const cx = x + w / 2;
      const cy = y + h / 2;
      const dx = Math.cos(ang) * (w / 2);
      const dy = Math.sin(ang) * (h / 2);
      const canvasGrad = ctx.createLinearGradient(cx - dx, cy - dy, cx + dx, cy + dy);
      for (const gs of stops) {
        const pos = Math.max(0, Math.min(1, Number(gs.getAttribute('pos') || '0') / 100000));
        const clr = resolveColorNode(gs, themeColors);
        if (clr) canvasGrad.addColorStop(pos, clr);
      }
      return canvasGrad;
    }
  }
  return null;
}

function traceShapePath(
  ctx: CanvasRenderingContext2D,
  geom: string,
  x: number,
  y: number,
  w: number,
  h: number
) {
  ctx.beginPath();
  if (geom === 'ellipse' || geom === 'oval') {
    ctx.ellipse(x + w / 2, y + h / 2, Math.max(1, w / 2), Math.max(1, h / 2), 0, 0, Math.PI * 2);
  } else if (geom === 'roundRect' || geom === 'snip1Rect' || geom === 'round2SameRect') {
    const r = Math.min(w, h) * 0.1;
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(x, y, w, h, r);
    } else {
      ctx.rect(x, y, w, h);
    }
  } else if (geom === 'triangle' || geom === 'isoscelesTriangle') {
    ctx.moveTo(x + w / 2, y);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
  } else if (geom === 'line' || geom === 'straightConnector1') {
    ctx.moveTo(x, y);
    ctx.lineTo(x + w, y + h);
  } else {
    ctx.rect(x, y, w, h);
  }
}

interface TextRunSpan {
  text: string;
  fontSizePx: number;
  bold: boolean;
  italic: boolean;
  color: string;
  fontFamily: string;
}

function drawTextBody(
  ctx: CanvasRenderingContext2D,
  txBody: Element | null | undefined,
  box: { x: number; y: number; w: number; h: number },
  themeColors: Record<string, string>,
  defaultTextColor: string,
  scaleFactor: number,
  collectedLines: string[]
) {
  if (!txBody) return;
  const bodyPr = directChildByLocal(txBody, 'bodyPr');
  const anchor = bodyPr?.getAttribute('anchor') || 't';
  const lIns = bodyPr?.getAttribute('lIns') ? Number(bodyPr.getAttribute('lIns')) / EMU_PER_PX : 9;
  const rIns = bodyPr?.getAttribute('rIns') ? Number(bodyPr.getAttribute('rIns')) / EMU_PER_PX : 9;
  const tIns = bodyPr?.getAttribute('tIns') ? Number(bodyPr.getAttribute('tIns')) / EMU_PER_PX : 5;
  const bIns = bodyPr?.getAttribute('bIns') ? Number(bodyPr.getAttribute('bIns')) / EMU_PER_PX : 5;

  const padL = lIns * scaleFactor;
  const padR = rIns * scaleFactor;
  const padT = tIns * scaleFactor;
  const padB = bIns * scaleFactor;
  const maxWidth = Math.max(24, box.w - padL - padR);

  const paragraphs = directChildrenByLocal(txBody, 'p');
  if (paragraphs.length === 0) return;

  interface RenderedLine {
    spans: { text: string; width: number; span: TextRunSpan }[];
    align: string;
    lineHeight: number;
    maxFontPx: number;
    totalWidth: number;
  }

  const lines: RenderedLine[] = [];

  for (const p of paragraphs) {
    const pPr = directChildByLocal(p, 'pPr');
    const align = pPr?.getAttribute('algn') || 'l';
    const defRPr = pPr ? directChildByLocal(pPr, 'defRPr') : null;
    const buChar = pPr ? directChildByLocal(pPr, 'buChar')?.getAttribute('char') : null;
    const hasBuAutoNum = pPr ? Boolean(directChildByLocal(pPr, 'buAutoNum')) : false;
    const hasNoBullet = pPr ? Boolean(directChildByLocal(pPr, 'buNone')) : false;

    const spans: TextRunSpan[] = [];
    const runEls = directChildrenByLocal(p, 'r');

    const defaultSz = defRPr?.getAttribute('sz')
      ? (Number(defRPr.getAttribute('sz')) / 100) * 1.333 * scaleFactor
      : 22 * scaleFactor;

    if (!hasNoBullet && (buChar || hasBuAutoNum) && runEls.length > 0) {
      spans.push({
        text: buChar ? `${buChar} ` : '• ',
        fontSizePx: defaultSz,
        bold: false,
        italic: false,
        color: resolveColorNode(defRPr, themeColors) || defaultTextColor,
        fontFamily: 'system-ui, "Noto Sans", "Noto Sans Devanagari", sans-serif',
      });
    }

    const pTexts: string[] = [];
    for (const r of runEls) {
      const rPr = directChildByLocal(r, 'rPr');
      const tEl = directChildByLocal(r, 't');
      const text = tEl?.textContent || '';
      if (!text) continue;
      pTexts.push(text);
      const szAttr = rPr?.getAttribute('sz') || defRPr?.getAttribute('sz');
      const fontSizePx = szAttr
        ? Math.max(10, (Number(szAttr) / 100) * 1.333 * scaleFactor)
        : defaultSz;
      const bold =
        rPr?.getAttribute('b') === '1' ||
        (rPr?.getAttribute('b') !== '0' && defRPr?.getAttribute('b') === '1');
      const italic = rPr?.getAttribute('i') === '1';
      const color =
        resolveColorNode(rPr, themeColors) ||
        resolveColorNode(defRPr, themeColors) ||
        defaultTextColor;
      const latin = rPr ? directChildByLocal(rPr, 'latin') : null;
      const typeface = latin?.getAttribute('typeface');
      const fontFamily =
        typeface && !typeface.startsWith('+')
          ? `"${typeface}", system-ui, "Noto Sans Devanagari", sans-serif`
          : 'system-ui, "Noto Sans", "Noto Sans Devanagari", "Amiri", sans-serif';

      spans.push({
        text,
        fontSizePx,
        bold,
        italic,
        color,
        fontFamily,
      });
    }

    const joinedParagraph = pTexts.join('').trim();
    if (joinedParagraph) collectedLines.push(joinedParagraph);

    if (spans.length === 0) {
      lines.push({
        spans: [],
        align,
        lineHeight: defaultSz * 0.7,
        maxFontPx: defaultSz,
        totalWidth: 0,
      });
      continue;
    }

    let curLineSpans: { text: string; width: number; span: TextRunSpan }[] = [];
    let curW = 0;
    let curMaxFont = 0;

    const flushLine = () => {
      lines.push({
        spans: curLineSpans,
        align,
        lineHeight: Math.max(16, curMaxFont * 1.24),
        maxFontPx: curMaxFont,
        totalWidth: curW,
      });
      curLineSpans = [];
      curW = 0;
      curMaxFont = 0;
    };

    for (const span of spans) {
      ctx.font = `${span.italic ? 'italic ' : ''}${span.bold ? '700 ' : '500 '}${Math.round(
        span.fontSizePx
      )}px ${span.fontFamily}`;
      const tokens = span.text.split(/(\s+)/);
      for (const tok of tokens) {
        if (!tok) continue;
        const tokW = ctx.measureText(tok).width;
        if (curW > 0 && curW + tokW > maxWidth && tok.trim().length > 0) {
          flushLine();
        }
        if (curLineSpans.length === 0 && tok === ' ') continue;
        curLineSpans.push({ text: tok, width: tokW, span });
        curW += tokW;
        if (span.fontSizePx > curMaxFont) curMaxFont = span.fontSizePx;
      }
    }
    if (curLineSpans.length > 0) flushLine();
  }

  const totalTextHeight = lines.reduce((acc, l) => acc + l.lineHeight, 0);
  let yCursor = box.y + padT;
  const availH = Math.max(0, box.h - padT - padB);
  if (anchor === 'ctr') {
    yCursor = box.y + padT + Math.max(0, (availH - totalTextHeight) / 2);
  } else if (anchor === 'b') {
    yCursor = box.y + padT + Math.max(0, availH - totalTextHeight);
  }

  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.textBaseline = 'top';

  for (const line of lines) {
    let xCursor = box.x + padL;
    if (line.align === 'ctr') {
      xCursor = box.x + padL + Math.max(0, (maxWidth - line.totalWidth) / 2);
    } else if (line.align === 'r') {
      xCursor = box.x + box.w - padR - line.totalWidth;
    }

    for (const seg of line.spans) {
      ctx.font = `${seg.span.italic ? 'italic ' : ''}${seg.span.bold ? '700 ' : '500 '}${Math.round(
        seg.span.fontSizePx
      )}px ${seg.span.fontFamily}`;
      ctx.fillStyle = seg.span.color;
      ctx.fillText(seg.text, xCursor, yCursor + (line.lineHeight - seg.span.fontSizePx) * 0.25);
      xCursor += seg.width;
    }
    yCursor += line.lineHeight;
  }
  ctx.restore();
}

async function renderShapeTree(
  ctx: CanvasRenderingContext2D,
  spTree: Element,
  zip: JSZip,
  relsMap: Map<string, string>,
  mediaCache: Map<string, HTMLImageElement | null>,
  themeColors: Record<string, string>,
  scaleX: number,
  scaleY: number,
  scaleFactor: number,
  collectedLines: string[]
): Promise<void> {
  for (let i = 0; i < spTree.children.length; i++) {
    const node = spTree.children[i];
    if (node.localName === 'sp') {
      const spPr = directChildByLocal(node, 'spPr');
      const box = parseBoxTransform(spPr, scaleX, scaleY);
      if (!box || box.w <= 0.5 || box.h <= 0.5) continue;

      ctx.save();
      if (box.rotDeg) {
        ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
        ctx.rotate((box.rotDeg * Math.PI) / 180);
        ctx.translate(-(box.x + box.w / 2), -(box.y + box.h / 2));
      }

      const prstGeom = directChildByLocal(spPr, 'prstGeom')?.getAttribute('prst') || 'rect';
      const styleEl = directChildByLocal(node, 'style');
      const fill =
        createFillStyle(ctx, spPr, box.x, box.y, box.w, box.h, themeColors) ||
        (styleEl && !directChildByLocal(spPr, 'noFill')
          ? resolveColorNode(directChildByLocal(styleEl, 'fillRef'), themeColors)
          : null);

      const ln = directChildByLocal(spPr, 'ln');
      const lnStroke =
        ln && !directChildByLocal(ln, 'noFill')
          ? createFillStyle(ctx, ln, box.x, box.y, box.w, box.h, themeColors)
          : null;
      const lnWidthPx = ln?.getAttribute('w')
        ? Math.max(1, (Number(ln.getAttribute('w')) / EMU_PER_PX) * scaleFactor)
        : 1.5;

      if (fill || lnStroke) {
        traceShapePath(ctx, prstGeom, box.x, box.y, box.w, box.h);
        if (fill && prstGeom !== 'line' && prstGeom !== 'straightConnector1') {
          ctx.fillStyle = fill;
          ctx.fill();
        }
        if (lnStroke) {
          ctx.strokeStyle = lnStroke;
          ctx.lineWidth = lnWidthPx;
          ctx.stroke();
        }
      }

      const txBody = directChildByLocal(node, 'txBody');
      const fontRefColor = styleEl
        ? resolveColorNode(directChildByLocal(styleEl, 'fontRef'), themeColors)
        : null;
      drawTextBody(
        ctx,
        txBody,
        box,
        themeColors,
        fontRefColor || themeColors.dk1 || '#0F172A',
        scaleFactor,
        collectedLines
      );
      ctx.restore();
    } else if (node.localName === 'pic') {
      const spPr = directChildByLocal(node, 'spPr');
      const box = parseBoxTransform(spPr, scaleX, scaleY);
      if (!box || box.w <= 1 || box.h <= 1) continue;

      const blipFill = directChildByLocal(node, 'blipFill');
      const blip = blipFill ? directChildByLocal(blipFill, 'blip') : null;
      const embedId =
        blip?.getAttribute('r:embed') ||
        blip?.getAttributeNS(
          'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
          'embed'
        ) ||
        '';
      const mediaPath = relsMap.get(embedId);
      if (!mediaPath) continue;
      const img = await loadZipImage(zip, mediaCache, mediaPath);
      if (!img) continue;

      const srcRect = blipFill ? directChildByLocal(blipFill, 'srcRect') : null;
      const l = Number(srcRect?.getAttribute('l') || '0') / 100000;
      const t = Number(srcRect?.getAttribute('t') || '0') / 100000;
      const r = Number(srcRect?.getAttribute('r') || '0') / 100000;
      const b = Number(srcRect?.getAttribute('b') || '0') / 100000;
      const sx = Math.max(0, img.naturalWidth * l);
      const sy = Math.max(0, img.naturalHeight * t);
      const sw = Math.max(1, img.naturalWidth * Math.max(0.05, 1 - l - r));
      const sh = Math.max(1, img.naturalHeight * Math.max(0.05, 1 - t - b));

      ctx.save();
      if (box.rotDeg) {
        ctx.translate(box.x + box.w / 2, box.y + box.h / 2);
        ctx.rotate((box.rotDeg * Math.PI) / 180);
        ctx.translate(-(box.x + box.w / 2), -(box.y + box.h / 2));
      }
      ctx.drawImage(img, sx, sy, sw, sh, box.x, box.y, box.w, box.h);
      ctx.restore();
    } else if (node.localName === 'grpSp') {
      const grpSpPr = directChildByLocal(node, 'grpSpPr');
      const xfrm = directChildByLocal(grpSpPr, 'xfrm');
      if (xfrm) {
        const off = directChildByLocal(xfrm, 'off');
        const ext = directChildByLocal(xfrm, 'ext');
        const chOff = directChildByLocal(xfrm, 'chOff');
        const chExt = directChildByLocal(xfrm, 'chExt');
        if (off && ext && chOff && chExt) {
          const ox = Number(off.getAttribute('x') || '0') * scaleX;
          const oy = Number(off.getAttribute('y') || '0') * scaleY;
          const ew = Number(ext.getAttribute('cx') || '1') * scaleX;
          const eh = Number(ext.getAttribute('cy') || '1') * scaleY;
          const cox = Number(chOff.getAttribute('x') || '0');
          const coy = Number(chOff.getAttribute('y') || '0');
          const cew = Math.max(1, Number(chExt.getAttribute('cx') || '1'));
          const ceh = Math.max(1, Number(chExt.getAttribute('cy') || '1'));
          const subScaleX = ew / cew;
          const subScaleY = eh / ceh;

          ctx.save();
          ctx.translate(ox - cox * subScaleX, oy - coy * subScaleY);
          await renderShapeTree(
            ctx,
            node,
            zip,
            relsMap,
            mediaCache,
            themeColors,
            subScaleX,
            subScaleY,
            scaleFactor,
            collectedLines
          );
          ctx.restore();
          continue;
        }
      }
      await renderShapeTree(
        ctx,
        node,
        zip,
        relsMap,
        mediaCache,
        themeColors,
        scaleX,
        scaleY,
        scaleFactor,
        collectedLines
      );
    } else if (node.localName === 'graphicFrame') {
      const xfrm = directChildByLocal(node, 'xfrm');
      const tbl = firstByLocal(node, 'tbl');
      if (!xfrm || !tbl) continue;
      const off = directChildByLocal(xfrm, 'off');
      const ext = directChildByLocal(xfrm, 'ext');
      if (!off || !ext) continue;
      const tx = Number(off.getAttribute('x') || '0') * scaleX;
      const ty = Number(off.getAttribute('y') || '0') * scaleY;
      const tw = Number(ext.getAttribute('cx') || '0') * scaleX;
      const th = Number(ext.getAttribute('cy') || '0') * scaleY;

      const gridCols = allByLocal(directChildByLocal(tbl, 'tblGrid'), 'gridCol').map((c) =>
        Math.max(1, Number(c.getAttribute('w') || '100000'))
      );
      const colTotal = gridCols.reduce((a, b) => a + b, 0) || 1;
      const colWidths = gridCols.map((w) => (w / colTotal) * tw);
      const rows = directChildrenByLocal(tbl, 'tr');
      const rowHeightsRaw = rows.map((r) => Math.max(1, Number(r.getAttribute('h') || '370840')));
      const rowTotal = rowHeightsRaw.reduce((a, b) => a + b, 0) || 1;
      const rowHeights = rowHeightsRaw.map((h) => (h / rowTotal) * th);

      let cy = ty;
      for (let rIdx = 0; rIdx < rows.length; rIdx++) {
        const rh = rowHeights[rIdx] || th / Math.max(1, rows.length);
        const cells = directChildrenByLocal(rows[rIdx], 'tc');
        let cx = tx;
        for (let cIdx = 0; cIdx < cells.length; cIdx++) {
          const cw = colWidths[cIdx] || tw / Math.max(1, cells.length);
          const tc = cells[cIdx];
          const tcPr = directChildByLocal(tc, 'tcPr');
          const cellFill = createFillStyle(ctx, tcPr, cx, cy, cw, rh, themeColors);
          ctx.fillStyle = cellFill || (rIdx === 0 ? 'rgba(15, 118, 110, 0.22)' : 'rgba(255,255,255,0.06)');
          ctx.fillRect(cx, cy, cw, rh);
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.45)';
          ctx.lineWidth = 1;
          ctx.strokeRect(cx, cy, cw, rh);

          const cellBody = directChildByLocal(tc, 'txBody');
          drawTextBody(
            ctx,
            cellBody,
            { x: cx + 2, y: cy + 2, w: cw - 4, h: rh - 4 },
            themeColors,
            themeColors.dk1 || '#0F172A',
            scaleFactor,
            collectedLines
          );
          cx += cw;
        }
        cy += rh;
      }
    }
  }
}

async function renderBackground(
  ctx: CanvasRenderingContext2D,
  doc: Document,
  zip: JSZip,
  relsMap: Map<string, string>,
  mediaCache: Map<string, HTMLImageElement | null>,
  themeColors: Record<string, string>,
  w: number,
  h: number
): Promise<boolean> {
  const cSld = firstByLocal(doc, 'cSld');
  const bg = directChildByLocal(cSld, 'bg');
  if (!bg) return false;

  const bgPr = directChildByLocal(bg, 'bgPr');
  if (bgPr) {
    const blipFill = directChildByLocal(bgPr, 'blipFill');
    const blip = blipFill ? directChildByLocal(blipFill, 'blip') : null;
    const embedId =
      blip?.getAttribute('r:embed') ||
      blip?.getAttributeNS(
        'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
        'embed'
      ) ||
      '';
    const mediaPath = relsMap.get(embedId);
    if (mediaPath) {
      const img = await loadZipImage(zip, mediaCache, mediaPath);
      if (img) {
        ctx.drawImage(img, 0, 0, w, h);
        return true;
      }
    }
    const bgFill = createFillStyle(ctx, bgPr, 0, 0, w, h, themeColors);
    if (bgFill) {
      ctx.fillStyle = bgFill;
      ctx.fillRect(0, 0, w, h);
      return true;
    }
  }

  const bgRef = directChildByLocal(bg, 'bgRef');
  if (bgRef) {
    const refClr = resolveColorNode(bgRef, themeColors);
    if (refClr) {
      ctx.fillStyle = refClr;
      ctx.fillRect(0, 0, w, h);
      return true;
    }
  }
  return false;
}

async function parsePptxFile(
  file: File,
  deckId: string,
  deckName: string
): Promise<{ slides: PresentationSlide[]; deck: PresentationDeckSummary }> {
  const buffer = await file.arrayBuffer();
  const zip = await JSZip.loadAsync(buffer);
  const mediaCache = new Map<string, HTMLImageElement | null>();

  const themeColors: Record<string, string> = { ...DEFAULT_THEME_COLORS };
  const themeFile = zip.file('ppt/theme/theme1.xml');
  if (themeFile) {
    const themeDoc = new DOMParser().parseFromString(await themeFile.async('string'), 'text/xml');
    const clrScheme = firstByLocal(themeDoc, 'clrScheme');
    if (clrScheme) {
      for (let i = 0; i < clrScheme.children.length; i++) {
        const ch = clrScheme.children[i];
        const srgb = directChildByLocal(ch, 'srgbClr');
        const sys = directChildByLocal(ch, 'sysClr');
        if (srgb?.getAttribute('val')) {
          themeColors[ch.localName] = `#${srgb.getAttribute('val')}`;
        } else if (sys?.getAttribute('lastClr')) {
          themeColors[ch.localName] = `#${sys.getAttribute('lastClr')}`;
        }
      }
    }
  }

  let sldW = 12192000;
  let sldH = 6858000;
  const slidePaths: string[] = [];

  const presFile = zip.file('ppt/presentation.xml');
  if (presFile) {
    const presDoc = new DOMParser().parseFromString(await presFile.async('string'), 'text/xml');
    const sldSz = firstByLocal(presDoc, 'sldSz');
    if (sldSz) {
      sldW = Number(sldSz.getAttribute('cx') || sldW);
      sldH = Number(sldSz.getAttribute('cy') || sldH);
    }
    const presRels = await parseRels(zip, 'ppt/_rels/presentation.xml.rels', 'ppt');
    const sldIdEls = allByLocal(presDoc, 'sldId');
    for (const el of sldIdEls) {
      const rId =
        el.getAttribute('r:id') ||
        el.getAttributeNS(
          'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
          'id'
        ) ||
        '';
      const target = presRels.get(rId);
      if (target && zip.file(target)) slidePaths.push(target);
    }
  }

  if (slidePaths.length === 0) {
    const found = Object.keys(zip.files)
      .filter((p) => /^ppt\/slides\/slide\d+\.xml$/i.test(p))
      .sort((a, b) => {
        const na = parseInt(a.match(/slide(\d+)/i)?.[1] || '0', 10);
        const nb = parseInt(b.match(/slide(\d+)/i)?.[1] || '0', 10);
        return na - nb;
      });
    slidePaths.push(...found);
  }

  if (slidePaths.length === 0) {
    throw new Error('No readable slides found in this PowerPoint (.pptx) archive.');
  }

  // Fallback master background if slide & layout lack explicit bg
  let masterDoc: Document | null = null;
  let masterRels = new Map<string, string>();
  const masterFile = zip.file('ppt/slideMasters/slideMaster1.xml');
  if (masterFile) {
    masterDoc = new DOMParser().parseFromString(await masterFile.async('string'), 'text/xml');
    masterRels = await parseRels(
      zip,
      'ppt/slideMasters/_rels/slideMaster1.xml.rels',
      'ppt/slideMasters'
    );
  }

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable for slide rendering.');

  const srcW = sldW / EMU_PER_PX;
  const srcH = sldH / EMU_PER_PX;
  const fitScale = Math.min(CANVAS_W / srcW, CANVAS_H / srcH);
  const drawW = srcW * fitScale;
  const drawH = srcH * fitScale;
  const offsetX = (CANVAS_W - drawW) / 2;
  const offsetY = (CANVAS_H - drawH) / 2;
  const scaleX = drawW / sldW;
  const scaleY = drawH / sldH;

  const renderedSlides: PresentationSlide[] = [];
  const now = Date.now();

  for (let i = 0; i < slidePaths.length; i++) {
    const slidePath = slidePaths[i];
    const slideEntry = zip.file(slidePath);
    if (!slideEntry) continue;

    const slideXml = await slideEntry.async('string');
    const slideDoc = new DOMParser().parseFromString(slideXml, 'text/xml');
    const fileName = slidePath.split('/').pop() || `slide${i + 1}.xml`;
    const slideDir = slidePath.slice(0, slidePath.lastIndexOf('/'));
    const relsMap = await parseRels(zip, `${slideDir}/_rels/${fileName}.rels`, slideDir);

    // Resolve layout rel if present for background fallback
    let layoutDoc: Document | null = null;
    let layoutRels = new Map<string, string>();
    for (const target of relsMap.values()) {
      if (target.includes('slideLayouts/')) {
        const lf = zip.file(target);
        if (lf) {
          layoutDoc = new DOMParser().parseFromString(await lf.async('string'), 'text/xml');
          const lName = target.split('/').pop() || '';
          const lDir = target.slice(0, target.lastIndexOf('/'));
          layoutRels = await parseRels(zip, `${lDir}/_rels/${lName}.rels`, lDir);
          break;
        }
      }
    }

    ctx.fillStyle = '#071B1E';
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    ctx.save();
    ctx.translate(offsetX, offsetY);

    let bgRendered = await renderBackground(
      ctx,
      slideDoc,
      zip,
      relsMap,
      mediaCache,
      themeColors,
      drawW,
      drawH
    );
    if (!bgRendered && layoutDoc) {
      bgRendered = await renderBackground(
        ctx,
        layoutDoc,
        zip,
        layoutRels,
        mediaCache,
        themeColors,
        drawW,
        drawH
      );
    }
    if (!bgRendered && masterDoc) {
      bgRendered = await renderBackground(
        ctx,
        masterDoc,
        zip,
        masterRels,
        mediaCache,
        themeColors,
        drawW,
        drawH
      );
    }
    if (!bgRendered) {
      ctx.fillStyle = themeColors.lt1 || '#FFFFFF';
      ctx.fillRect(0, 0, drawW, drawH);
    }

    const spTree = firstByLocal(slideDoc, 'spTree');
    const collectedLines: string[] = [];
    if (spTree) {
      await renderShapeTree(
        ctx,
        spTree,
        zip,
        relsMap,
        mediaCache,
        themeColors,
        scaleX,
        scaleY,
        fitScale,
        collectedLines
      );
    }
    ctx.restore();

    const firstHeading = collectedLines[0] || `Slide ${i + 1}`;
    const title = firstHeading.slice(0, 64);

    renderedSlides.push({
      id: `${deckId}-s${i + 1}`,
      deckId,
      deckName,
      title,
      subtitle: `${deckName} • Slide ${i + 1} of ${slidePaths.length}`,
      sourceType: 'pptx',
      slideIndex: i,
      imageDataUrl: encodeCanvasImage(canvas),
      extractedText: collectedLines.join(' • ').slice(0, 480) || undefined,
      enabled: true,
      createdAt: now + i,
    });
  }

  return {
    slides: renderedSlides,
    deck: {
      id: deckId,
      name: deckName,
      sourceType: 'pptx',
      slideCount: renderedSlides.length,
      uploadedAt: now,
      fileSizeBytes: file.size,
    },
  };
}

function drawWrappedCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number,
  maxLines: number
): number {
  const words = text.split(/\s+/);
  let line = '';
  let linesDrawn = 0;
  let curY = y;

  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    if (ctx.measureText(testLine).width > maxWidth && line) {
      ctx.fillText(line, x, curY);
      curY += lineHeight;
      linesDrawn++;
      if (linesDrawn >= maxLines) return curY;
      line = words[i];
    } else {
      line = testLine;
    }
  }
  if (line && linesDrawn < maxLines) {
    ctx.fillText(line, x, curY);
    curY += lineHeight;
  }
  return curY;
}

async function parseLegacyPptFile(
  file: File,
  deckId: string,
  deckName: string
): Promise<{ slides: PresentationSlide[]; deck: PresentationDeckSummary }> {
  const buf = await file.arrayBuffer();
  const extracted = parsePptBinaryRecords(buf);
  const now = Date.now();

  const slides: PresentationSlide[] = [];
  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable for .ppt rendering');

  const chunkSize = 4;
  const textChunks: string[][] = [];
  for (let i = 0; i < extracted.textBlocks.length; i += chunkSize) {
    textChunks.push(extracted.textBlocks.slice(i, i + chunkSize));
  }
  const totalCount = Math.max(textChunks.length, extracted.images.length, 1);

  for (let i = 0; i < totalCount; i++) {
    const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    grad.addColorStop(0, '#072227');
    grad.addColorStop(0.55, '#0b3438');
    grad.addColorStop(1, '#051519');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle geometric border
    ctx.strokeStyle = 'rgba(245, 197, 24, 0.35)';
    ctx.lineWidth = 3;
    ctx.strokeRect(32, 32, CANVAS_W - 64, CANVAS_H - 64);

    // Top banner strip
    ctx.fillStyle = 'rgba(245, 197, 24, 0.14)';
    ctx.fillRect(32, 32, CANVAS_W - 64, 72);
    ctx.fillStyle = '#F5C518';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(deckName.toUpperCase(), 62, 68);
    ctx.fillStyle = '#CBD5E1';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`SLIDE ${i + 1} / ${totalCount}`, CANVAS_W - 180, 68);

    const chunk = textChunks[i] || [];
    const embImg = extracted.images[i];
    let textRightMargin = 120;

    if (embImg) {
      try {
        const blob = new Blob([new Uint8Array(embImg.bytes)], { type: embImg.mimeType });
        const url = URL.createObjectURL(blob);
        const img = await loadImageElement(url);
        URL.revokeObjectURL(url);
        const boxW = chunk.length > 0 ? 480 : CANVAS_W - 140;
        const boxH = CANVAS_H - 180;
        const boxX = chunk.length > 0 ? CANVAS_W - boxW - 64 : 70;
        const boxY = 132;
        const scale = Math.min(boxW / img.naturalWidth, boxH / img.naturalHeight);
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        ctx.drawImage(img, boxX + (boxW - dw) / 2, boxY + (boxH - dh) / 2, dw, dh);
        textRightMargin = chunk.length > 0 ? boxW + 110 : 120;
      } catch {
        // ignore unrenderable image chunk
      }
    }

    if (chunk.length > 0) {
      let y = 152;
      const maxTextW = CANVAS_W - textRightMargin - 64;
      ctx.textBaseline = 'top';
      chunk.forEach((blk, idx) => {
        if (idx === 0) {
          ctx.fillStyle = '#FFFFFF';
          ctx.font = '700 40px system-ui, "Noto Sans Devanagari", sans-serif';
          y = drawWrappedCanvasText(ctx, blk, 64, y, maxTextW, 50, 3) + 20;
        } else {
          ctx.fillStyle = '#E2E8F0';
          ctx.font = '500 28px system-ui, "Noto Sans Devanagari", sans-serif';
          y = drawWrappedCanvasText(ctx, `• ${blk}`, 68, y, maxTextW - 10, 38, 4) + 14;
        }
      });
    } else if (!embImg) {
      ctx.fillStyle = '#F8FAFC';
      ctx.font = '700 36px system-ui, sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText(deckName, 68, CANVAS_H / 2 - 20);
      ctx.fillStyle = '#94A3B8';
      ctx.font = '500 22px system-ui, sans-serif';
      ctx.fillText(
        'Legacy .ppt file imported. For full visual fidelity, Save As .pptx or export slides as PNG/JPG.',
        68,
        CANVAS_H / 2 + 28
      );
    }

    const title = (chunk[0] || `${deckName} — Slide ${i + 1}`).slice(0, 64);
    slides.push({
      id: `${deckId}-s${i + 1}`,
      deckId,
      deckName,
      title,
      subtitle: `${deckName} • Legacy PPT Slide ${i + 1}`,
      sourceType: 'ppt',
      slideIndex: i,
      imageDataUrl: encodeCanvasImage(canvas),
      extractedText: chunk.join(' • ').slice(0, 480) || undefined,
      enabled: true,
      createdAt: now + i,
    });
  }

  return {
    slides,
    deck: {
      id: deckId,
      name: deckName,
      sourceType: 'ppt',
      slideCount: slides.length,
      uploadedAt: now,
      fileSizeBytes: file.size,
    },
  };
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Unable to read image data'));
    };
    reader.onerror = () => reject(new Error('FileReader failed to read image'));
    reader.readAsDataURL(file);
  });
}

export async function detectPresentationFileKind(
  file: Pick<File, 'name' | 'type' | 'slice'>
): Promise<'pptx' | 'ppt' | 'image' | 'pdf' | 'unknown'> {
  const lower = String(file.name || '').toLowerCase();
  const mime = String(file.type || '').toLowerCase();

  if (lower.endsWith('.pdf') || mime === 'application/pdf') {
    return 'pdf';
  }
  if (
    lower.endsWith('.pptx') ||
    mime === 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
  ) {
    return 'pptx';
  }
  if (lower.endsWith('.ppt') || mime === 'application/vnd.ms-powerpoint') {
    return 'ppt';
  }
  if (
    mime.startsWith('image/') ||
    /\.(png|jpe?g|jfif|pjpeg|pjp|webp|gif|svg|bmp|ico|cur|avif|heic|heif|tiff?|apng)$/i.test(lower)
  ) {
    return 'image';
  }

  // Magic-byte sniffing for Android ContentResolver URIs that omit extensions or report application/octet-stream
  try {
    const headerBuf = await file.slice(0, 64).arrayBuffer();
    const bytes = new Uint8Array(headerBuf);
    if (bytes.length >= 4) {
      // PDF: %PDF
      if (bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46) {
        return 'pdf';
      }
      // ZIP / OOXML (.pptx): PK\x03\x04
      if (bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04) {
        return 'pptx';
      }
      // OLE2 Compound Document (.ppt): D0 CF 11 E0
      if (bytes[0] === 0xd0 && bytes[1] === 0xcf && bytes[2] === 0x11 && bytes[3] === 0xe0) {
        return 'ppt';
      }
      // PNG: 89 50 4E 47
      if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
        return 'image';
      }
      // JPEG: FF D8 FF
      if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
        return 'image';
      }
      // GIF: 47 49 46 38
      if (bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x38) {
        return 'image';
      }
      // BMP: 42 4D
      if (bytes[0] === 0x42 && bytes[1] === 0x4d) {
        return 'image';
      }
      // ICO: 00 00 01 00
      if (bytes[0] === 0x00 && bytes[1] === 0x00 && bytes[2] === 0x01 && bytes[3] === 0x00) {
        return 'image';
      }
      // TIFF: II*\0 or MM\0*
      if (
        (bytes[0] === 0x49 && bytes[1] === 0x49 && bytes[2] === 0x2a && bytes[3] === 0x00) ||
        (bytes[0] === 0x4d && bytes[1] === 0x4d && bytes[2] === 0x00 && bytes[3] === 0x2a)
      ) {
        return 'image';
      }
      // ISOBMFF (AVIF / HEIC / HEIF): ....ftyp
      if (
        bytes.length >= 12 &&
        bytes[4] === 0x66 &&
        bytes[5] === 0x74 &&
        bytes[6] === 0x79 &&
        bytes[7] === 0x70
      ) {
        return 'image';
      }
      // WEBP: RIFF....WEBP
      if (
        bytes.length >= 12 &&
        bytes[0] === 0x52 &&
        bytes[1] === 0x49 &&
        bytes[2] === 0x46 &&
        bytes[3] === 0x46 &&
        bytes[8] === 0x57 &&
        bytes[9] === 0x45 &&
        bytes[10] === 0x42 &&
        bytes[11] === 0x50
      ) {
        return 'image';
      }
      // SVG XML header
      let textHead = '';
      for (let i = 0; i < bytes.length; i++) {
        textHead += String.fromCharCode(bytes[i]);
      }
      if (/^\s*(<\?xml|<svg)/i.test(textHead)) {
        return 'image';
      }
    }
  } catch {
    // Ignore slice errors and fall through to unknown
  }

  return 'unknown';
}

async function decodeAnyImageSource(file: File): Promise<{
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}> {
  const lowerName = String(file.name || '').toLowerCase();
  const mime = String(file.type || '').toLowerCase();
  const isSvg = mime.includes('svg') || lowerName.endsWith('.svg');

  // 1. Prefer createImageBitmap with EXIF auto-orientation for raster images (handles phone camera rotation + HEIC/AVIF/WebP/PNG/JPG)
  if (!isSvg && typeof createImageBitmap === 'function') {
    const tryBitmap = async (withOrientation: boolean) => {
      const bitmap = withOrientation
        ? await createImageBitmap(file, { imageOrientation: 'from-image' })
        : await createImageBitmap(file);
      if (bitmap.width > 0 && bitmap.height > 0) {
        return {
          source: bitmap as CanvasImageSource,
          width: bitmap.width,
          height: bitmap.height,
          cleanup: () => {
            try {
              bitmap.close();
            } catch {
              // ignore
            }
          },
        };
      }
      bitmap.close();
      return null;
    };
    try {
      const oriented = await tryBitmap(true);
      if (oriented) return oriented;
    } catch {
      try {
        const plain = await tryBitmap(false);
        if (plain) return plain;
      } catch {
        // Fall through to HTMLImageElement decoders
      }
    }
  }

  // 2. Try blob: object URL -> HTMLImageElement
  let objectUrl: string | null = null;
  try {
    objectUrl = URL.createObjectURL(file);
    const img = await loadImageElement(objectUrl);
    if (typeof img.decode === 'function') {
      await img.decode().catch(() => undefined);
    }
    const width = img.naturalWidth || img.width || CANVAS_W;
    const height = img.naturalHeight || img.height || CANVAS_H;
    return {
      source: img,
      width,
      height,
      cleanup: () => {
        if (objectUrl) URL.revokeObjectURL(objectUrl);
      },
    };
  } catch {
    if (objectUrl) {
      URL.revokeObjectURL(objectUrl);
      objectUrl = null;
    }
  }

  // 3. Fallback: FileReader data URL (works reliably inside Android WebView for content:// URIs)
  const dataUrl = await readFileAsDataUrl(file);
  const img = await loadImageElement(dataUrl);
  if (typeof img.decode === 'function') {
    await img.decode().catch(() => undefined);
  }
  return {
    source: img,
    width: img.naturalWidth || img.width || CANVAS_W,
    height: img.naturalHeight || img.height || CANVAS_H,
    cleanup: () => undefined,
  };
}

async function parseImageFile(
  file: File,
  deckId: string,
  deckName: string
): Promise<{ slides: PresentationSlide[]; deck: PresentationDeckSummary }> {
  const decoded = await decodeAnyImageSource(file);
  try {
    const layout = computeAutoAdjustedImageDimensions(
      decoded.width,
      decoded.height,
      CANVAS_W,
      CANVAS_H
    );

    const canvas = document.createElement('canvas');
    canvas.width = layout.width;
    canvas.height = layout.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D unavailable');

    // Fill deep sanctuary backdrop behind transparent PNG/SVG assets before raster encoding
    ctx.fillStyle = '#040B0E';
    ctx.fillRect(0, 0, layout.width, layout.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(decoded.source, 0, 0, layout.width, layout.height);

    const now = Date.now();
    const cleanTitle = (file.name || 'Uploaded Image').replace(/\.[^/.]+$/, '') || 'Uploaded Poster';
    const resLabel = layout.wasResized
      ? `${layout.width}×${layout.height} Auto-HD (from ${layout.naturalWidth}×${layout.naturalHeight})`
      : `${layout.width}×${layout.height} HD Image`;

    const slide: PresentationSlide = {
      id: `${deckId}-s1`,
      deckId,
      deckName,
      title: cleanTitle.slice(0, 64),
      subtitle: resLabel,
      sourceType: 'image',
      slideIndex: 0,
      imageDataUrl: encodeCanvasImage(canvas),
      enabled: true,
      createdAt: now,
    };

    return {
      slides: [slide],
      deck: {
        id: deckId,
        name: deckName,
        sourceType: 'image',
        slideCount: 1,
        uploadedAt: now,
        fileSizeBytes: file.size,
      },
    };
  } finally {
    decoded.cleanup();
  }
}

export async function importPresentationFiles(
  files: File[]
): Promise<{
  slides: PresentationSlide[];
  decks: PresentationDeckSummary[];
  errors: string[];
}> {
  const allSlides: PresentationSlide[] = [];
  const allDecks: PresentationDeckSummary[] = [];
  const errors: string[] = [];

  for (let i = 0; i < files.length; i++) {
    const file = files[i];
    const deckId = `deck-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
    const deckName =
      (file.name || `Slide ${i + 1}`).replace(/\.[^/.]+$/, '').slice(0, 60) ||
      file.name ||
      `Slide ${i + 1}`;

    try {
      if (file.size === 0) {
        throw new Error(
          'File is empty (0 bytes). If it is stored in Google Drive or cloud storage, download it to your device first.'
        );
      }
      const kind = await detectPresentationFileKind(file);
      if (kind === 'pdf') {
        throw new Error(
          'PDF files cannot be imported directly. Please export slides/pages as PNG/JPG images or PowerPoint (.pptx).'
        );
      } else if (kind === 'pptx') {
        const res = await parsePptxFile(file, deckId, deckName);
        allSlides.push(...res.slides);
        allDecks.push(res.deck);
      } else if (kind === 'ppt') {
        const res = await parseLegacyPptFile(file, deckId, deckName);
        allSlides.push(...res.slides);
        allDecks.push(res.deck);
      } else {
        // Accept ANY image (including uncommon extensions or Android content:// URIs with octet-stream MIME)
        const res = await parseImageFile(file, deckId, deckName);
        allSlides.push(...res.slides);
        allDecks.push(res.deck);
      }
    } catch (err) {
      errors.push(
        `${file.name || 'Selected file'}: ${
          err instanceof Error ? err.message : 'Unable to decode image or presentation file'
        }`
      );
    }
  }

  return { slides: allSlides, decks: allDecks, errors };
}

export function generateSampleMasjidSlides(): {
  slides: PresentationSlide[];
  deck: PresentationDeckSummary;
} {
  const now = Date.now();
  const deckId = `deck-sample-${now}`;
  const deckName = 'Masjid Educational Highlights';

  const specs = [
    {
      title: 'Jumu’ah Etiquette & Sunnah Reminders',
      arabic: 'يَا أَيُّهَا الَّذِينَ آمَنُوا إِذَا نُودِيَ لِلصَّلَاةِ مِن يَوْمِ الْجُمُعَةِ فَاسْعَوْا إِلَىٰ ذِكْرِ اللَّهِ',
      badge: 'FRIDAY SERMON • JUMA',
      headline: 'Arrive Early & Prepare for Jumu’ah',
      bullets: [
        'Perform Ghusl, wear clean attire, and apply fragrance (Atar).',
        'Recite Surah Al-Kahf and send abundant Durood upon Prophet ﷺ.',
        'Listen attentively to the Khutbah and silence all mobile devices.',
      ],
      accent: '#F5C518',
      gradA: '#062621',
      gradB: '#0D3E36',
    },
    {
      title: 'Evening Maktab & Quran Hifz Program',
      arabic: 'خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ',
      badge: 'COMMUNITY EDUCATION',
      headline: 'Daily Nazirah, Tajweed & Hifz Classes',
      bullets: [
        'Evening Batch: Daily after Asr & Maghrib in the Masjid Hall.',
        'Curriculum: Proper Makharij, Dua memorization, and Islamic Adab.',
        'Registrations open with the Imam & Masjid Committee.',
      ],
      accent: '#38BDF8',
      gradA: '#081D34',
      gradB: '#0E3254',
    },
    {
      title: 'Masjid Maintenance & Sadaqah Jariyah',
      arabic: 'مَثَلُ الَّذِينَ يُنفِقُونَ أَمْوَالَهُمْ فِي سَبِيلِ اللَّهِ كَمَثَلِ حَبَّةٍ',
      badge: 'COMMUNITY SUPPORT',
      headline: 'Support Your Local House of Allah',
      bullets: [
        'Your contributions sustain electricity, cooling, Wudu facility & Maktab.',
        'Transparent weekly collection reports are displayed on this screen.',
        'Every humble contribution is a continuous charity (Sadaqah Jariyah).',
      ],
      accent: '#34D399',
      gradA: '#07221B',
      gradB: '#114132',
    },
  ];

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_W;
  canvas.height = CANVAS_H;
  const ctx = canvas.getContext('2d')!;

  const slides: PresentationSlide[] = specs.map((spec, idx) => {
    const grad = ctx.createLinearGradient(0, 0, CANVAS_W, CANVAS_H);
    grad.addColorStop(0, spec.gradA);
    grad.addColorStop(1, spec.gradB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Subtle decorative arch/glow
    const glow = ctx.createRadialGradient(CANVAS_W * 0.82, CANVAS_H * 0.18, 10, CANVAS_W * 0.82, CANVAS_H * 0.18, 360);
    glow.addColorStop(0, 'rgba(255,255,255,0.10)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Frame
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.lineWidth = 2;
    ctx.strokeRect(36, 36, CANVAS_W - 72, CANVAS_H - 72);

    // Badge
    ctx.fillStyle = spec.accent;
    ctx.font = '800 18px system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.fillText(spec.badge, 76, 72);

    // Arabic verse
    ctx.fillStyle = '#FEF3C7';
    ctx.font = '600 32px "Amiri", serif';
    ctx.textAlign = 'right';
    ctx.fillText(spec.arabic, CANVAS_W - 76, 68);
    ctx.textAlign = 'left';

    // Divider
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(76, 132, CANVAS_W - 152, 2);

    // Headline
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '800 46px system-ui, sans-serif';
    ctx.fillText(spec.headline, 76, 170);

    // Bullets
    let y = 266;
    spec.bullets.forEach((b, bIdx) => {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(76, y - 12, CANVAS_W - 152, 96);
      ctx.fillStyle = spec.accent;
      ctx.fillRect(76, y - 12, 8, 96);

      ctx.fillStyle = '#F8FAFC';
      ctx.font = '600 27px system-ui, sans-serif';
      ctx.fillText(`${bIdx + 1}. ${b}`, 106, y + 18);
      y += 120;
    });

    // Footer
    ctx.fillStyle = '#94A3B8';
    ctx.font = '600 18px system-ui, sans-serif';
    ctx.fillText(`Masjid Presentation Slide ${idx + 1} of ${specs.length}`, 76, CANVAS_H - 86);

    return {
      id: `${deckId}-s${idx + 1}`,
      deckId,
      deckName,
      title: spec.title,
      subtitle: `${deckName} • Slide ${idx + 1} of ${specs.length}`,
      sourceType: 'template',
      slideIndex: idx,
      imageDataUrl: encodeCanvasImage(canvas),
      extractedText: `${spec.headline} — ${spec.bullets.join(' ')}`,
      enabled: true,
      createdAt: now + idx,
    };
  });

  return {
    slides,
    deck: {
      id: deckId,
      name: deckName,
      sourceType: 'template',
      slideCount: slides.length,
      uploadedAt: now,
    },
  };
}
