import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  BellRing,
  CalendarDays,
  Check,
  Clock,
  Download,
  Megaphone,
  Presentation,
  Printer,
  RotateCcw,
  SlidersHorizontal,
} from 'lucide-react';
import {
  MASJID_LOGO_SVG_URI,
  POSTER_PHONE_PLACEHOLDER_SVG_URI,
  POSTER_QR_PLACEHOLDER_SVG_URI,
} from '../utils/inlineSvgAssets';

export const POSTER_QR_IMAGE_SRC = POSTER_QR_PLACEHOLDER_SVG_URI;
export const POSTER_LOGO_IMAGE_SRC = MASJID_LOGO_SVG_URI;
export const POSTER_PHONE_PREVIEW_SRC = POSTER_PHONE_PLACEHOLDER_SVG_URI;

export type PosterThemeMode = 'cream' | 'emerald';

export interface PosterTextConfig {
  masjidName: string;
  masjidLocation: string;
  masjidRegion: string;
  kicker: string;
  headlineLine1: string;
  headlineLine2: string;
  subheadline: string;
  qrCtaTitle: string;
  qrCtaSubtitle: string;
  footerLeft: string;
  footerRight: string;
  attribution: string;
}

export const DEFAULT_POSTER_TEXT: PosterTextConfig = {
  masjidName: 'जामा मस्जिद ऐप',
  masjidLocation: 'कोड़वाटाँड़, ललपनिया',
  masjidRegion: 'बोकारो, झारखंड',
  kicker: 'निःशुल्क एंड्रॉइड मोबाइल ऐप · जामा मस्जिद अलर्ट्स',
  headlineLine1: 'हर नमाज़ और जमात का वक़्त',
  headlineLine2: 'अब सीधे आपके मोबाइल पर',
  subheadline: 'अज़ान, जमात, सहरी-इफ़्तार और मस्जिद की ज़रूरी सूचनाएं — तुरंत अलर्ट के साथ।',
  qrCtaTitle: 'QR कोड स्कैन करें और ऐप डाउनलोड करें',
  qrCtaSubtitle: 'सीधा सुरक्षित Android डाउनलोड (.APK) · कोई साइन-इन ज़रूरी नहीं',
  footerLeft: 'मस्जिद टीवी सेटअप और मोबाइल ऐप के लिए संपर्क करें',
  footerRight: 'WhatsApp: +91 8667071300',
  attribution: '',
};

export const WHATSAPP_BUBBLE_PATH =
  'M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91C21.95 6.45 17.5 2 12.04 2z';
export const WHATSAPP_HANDSET_PATH =
  'M17.47 14.38c-.3-.15-1.76-.87-2.03-.97-.27-.1-.47-.15-.67.15-.2.3-.77.97-.94 1.16-.17.2-.35.22-.64.07-.3-.15-1.26-.46-2.39-1.47-.88-.79-1.48-1.76-1.65-2.06-.17-.3-.02-.46.13-.6.13-.14.3-.35.45-.52.15-.17.2-.3.3-.5.1-.2.05-.37-.03-.52-.07-.15-.67-1.61-.92-2.21-.24-.58-.49-.5-.67-.51h-.57c-.2 0-.52.07-.79.37-.27.3-1.04 1.02-1.04 2.48s1.07 2.88 1.21 3.07c.15.2 2.1 3.2 5.08 4.49.71.3 1.26.49 1.69.62.71.23 1.36.2 1.87.12.57-.09 1.76-.72 2.01-1.41.25-.7.25-1.29.17-1.41-.07-.13-.27-.2-.57-.35z';

export function drawWhatsAppIcon(ctx: CanvasRenderingContext2D, x: number, y: number, size: number) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  const bubble = new Path2D(WHATSAPP_BUBBLE_PATH);
  ctx.fillStyle = '#25D366';
  ctx.fill(bubble);
  const handset = new Path2D(WHATSAPP_HANDSET_PATH);
  ctx.fillStyle = '#FFFFFF';
  ctx.fill(handset);
  ctx.restore();
}

export const INSTALL_STEPS = [
  {
    num: '01',
    title: 'QR स्कैन करें',
    desc: 'फ़ोन के कैमरा या Google Lens से ऊपर दिया कोड स्कैन करें।',
  },
  {
    num: '02',
    title: 'डाउनलोड करें',
    desc: 'लिंक खुलते ही फ़ाइल डाउनलोड करने की अनुमति दें।',
  },
  {
    num: '03',
    title: 'इंस्टॉल करें',
    desc: 'डाउनलोड पूरी होने पर फ़ाइल खोलें और ऐप इंस्टॉल करें।',
  },
] as const;

export const APP_FEATURES = [
  {
    title: 'लाइव नमाज़ व जमात समय',
    desc: 'फ़ज्र, ज़ोहर, अस्र, मग़रिब, इशा और जुम्मा का सटीक वक़्त।',
    Icon: Clock,
  },
  {
    title: 'अज़ान व जमात अलर्ट',
    desc: 'नमाज़ से पहले समय पर नोटिफ़िकेशन और साउंड अलर्ट।',
    Icon: BellRing,
  },
  {
    title: 'मस्जिद की ज़रूरी सूचनाएं',
    desc: 'प्रोग्राम, ऐलान और ख़ास मौक़ों की जानकारी तुरंत पाएं।',
    Icon: Megaphone,
  },
  {
    title: 'रमज़ान व इस्लामी तारीख़',
    desc: 'हिजरी कैलेंडर, रोज़ा गिनती और सहरी-इफ़्तार का समय।',
    Icon: CalendarDays,
  },
] as const;

const POSTER_INCHES_WIDTH = 12;
const POSTER_INCHES_HEIGHT = 18;
const POSTER_CSS_WIDTH = 792; // 12 in @ 66 px/in (exact 2:3 ratio)
const POSTER_CSS_HEIGHT = 1188; // 18 in @ 66 px/in (exact 2:3 ratio)

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
    img.src = src;
  });
}

export function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

export function drawCornerFiligree(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  sx: number,
  sy: number,
  color: string
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(sx, sy);
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, 56);
  ctx.lineTo(0, 0);
  ctx.lineTo(56, 0);
  ctx.stroke();
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(10, 42);
  ctx.lineTo(10, 10);
  ctx.lineTo(42, 10);
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(10, 0);
  ctx.lineTo(16, 10);
  ctx.lineTo(10, 20);
  ctx.lineTo(4, 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

export function wrapCanvasText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.trim().split(/\s+/);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let current = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const candidate = `${current} ${words[i]}`;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      lines.push(current);
      current = words[i];
    }
  }
  lines.push(current);
  return lines;
}

/**
 * Generates a print-ready 300-DPI 12×18 inch PNG (3600 × 5400 px) directly via HTML5 Canvas
 * so users get a razor-sharp poster ready for print shops and WhatsApp sharing.
 */
async function renderPosterToCanvas(
  text: PosterTextConfig,
  theme: PosterThemeMode
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const OUT_W = POSTER_INCHES_WIDTH * 300; // 3600 px (exact 12 in @ 300 DPI)
  const OUT_H = POSTER_INCHES_HEIGHT * 300; // 5400 px (exact 18 in @ 300 DPI)
  const W = 2480; // Logical 2:3 drawing width
  const H = 3720; // Logical 2:3 drawing height (3720 / 2480 = 1.5)
  const scale = W / POSTER_CSS_WIDTH;
  const canvas = document.createElement('canvas');
  canvas.width = OUT_W;
  canvas.height = OUT_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');
  ctx.scale(OUT_W / W, OUT_H / H);

  const isDark = theme === 'emerald';
  const pal = isDark
    ? {
        bg: '#062B1F',
        bgInner: '#083626',
        borderOuter: '#D9AE4E',
        borderInner: 'rgba(217, 174, 78, 0.45)',
        gold: '#E3B954',
        accent: '#E3B954',
        heading: '#FAF6EC',
        body: '#E3ECE7',
        muted: '#AFC5B9',
        divider: 'rgba(217, 174, 78, 0.32)',
        qrMatBg: '#FFFFFF',
        qrMatBorder: '#D9AE4E',
        footerBg: '#041E15',
        footerText: '#F6E7BD',
        footerSub: '#B7CABF',
        badgeBg: '#E3B954',
        badgeText: '#062B1F',
      }
    : {
        bg: '#FBF8F1',
        bgInner: '#F6F1E5',
        borderOuter: '#0B4A34',
        borderInner: '#C3942A',
        gold: '#B68416',
        accent: '#0B4A34',
        heading: '#181236',
        body: '#2E2A42',
        muted: '#5A586B',
        divider: 'rgba(11, 74, 52, 0.18)',
        qrMatBg: '#FFFFFF',
        qrMatBorder: '#0B4A34',
        footerBg: '#0B4A34',
        footerText: '#FAF6EC',
        footerSub: '#D6E6DD',
        badgeBg: '#0B4A34',
        badgeText: '#FAF6EC',
      };

  // Base archival canvas fill with subtle radial luminosity
  const bgGrad = ctx.createRadialGradient(W / 2, H * 0.42, 120, W / 2, H * 0.48, H * 0.68);
  bgGrad.addColorStop(0, pal.bg);
  bgGrad.addColorStop(1, pal.bgInner);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  // Outer & inner hairline frames
  ctx.strokeStyle = pal.borderOuter;
  ctx.lineWidth = 4;
  ctx.strokeRect(56, 56, W - 112, H - 112);

  ctx.strokeStyle = pal.borderInner;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(82, 82, W - 164, H - 164);

  // Corner ornaments
  drawCornerFiligree(ctx, 82, 82, 1.35, 1.35, pal.gold);
  drawCornerFiligree(ctx, W - 82, 82, -1.35, 1.35, pal.gold);
  drawCornerFiligree(ctx, 82, H - 82, 1.35, -1.35, pal.gold);
  drawCornerFiligree(ctx, W - 82, H - 82, -1.35, -1.35, pal.gold);

  // Top accent bar inside frame
  ctx.fillStyle = pal.gold;
  ctx.fillRect(W / 2 - 220, 82, 440, 8);

  const fontHi = "'Noto Sans Devanagari', sans-serif";
  const fontAr = "'Amiri', serif";

  // 1. Arabic Bismillah
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.gold;
  ctx.font = `700 ${Math.round(28 * scale)}px ${fontAr}`;
  ctx.fillText('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', W / 2, 195);

  // Ornamental hairline divider under Bismillah
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(420, 286);
  ctx.lineTo(W / 2 - 36, 286);
  ctx.moveTo(W / 2 + 36, 286);
  ctx.lineTo(W - 420, 286);
  ctx.stroke();

  ctx.fillStyle = pal.gold;
  ctx.beginPath();
  ctx.moveTo(W / 2, 272);
  ctx.lineTo(W / 2 + 14, 286);
  ctx.lineTo(W / 2, 300);
  ctx.lineTo(W / 2 - 14, 286);
  ctx.closePath();
  ctx.fill();

  // Load QR, Logo & real Mobile Home Screen preview images
  const [logoImg, qrImg, phoneImg] = await Promise.all([
    loadImage(POSTER_LOGO_IMAGE_SRC).catch(() => null),
    loadImage(POSTER_QR_IMAGE_SRC),
    loadImage(POSTER_PHONE_PREVIEW_SRC).catch(() => null),
  ]);

  // 2. Masjid Logo + Name Lockup
  const logoSize = 216;
  const logoY = 330;
  const lockupCenterY = logoY + logoSize / 2;

  ctx.save();
  ctx.textAlign = 'left';
  ctx.font = `800 ${Math.round(30 * scale)}px ${fontHi}`;
  const nameW = ctx.measureText(text.masjidName).width;
  ctx.font = `700 ${Math.round(15 * scale)}px ${fontHi}`;
  const locLine = [text.masjidLocation, text.masjidRegion].filter(Boolean).join(' · ');
  const locW = ctx.measureText(locLine).width;
  const textColW = Math.max(nameW, locW);
  const gap = 42;
  const totalLockupW = (logoImg ? logoSize + gap : 0) + textColW;
  const startX = (W - totalLockupW) / 2;

  if (logoImg) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(startX + logoSize / 2, lockupCenterY, logoSize / 2 + 8, 0, Math.PI * 2);
    ctx.fillStyle = '#FFFFFF';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = pal.gold;
    ctx.stroke();
    ctx.restore();

    ctx.save();
    ctx.beginPath();
    ctx.arc(startX + logoSize / 2, lockupCenterY, logoSize / 2 - 2, 0, Math.PI * 2);
    ctx.clip();
    const pad = 20;
    const drawRatio = Math.min(
      (logoSize - pad * 2) / logoImg.width,
      (logoSize - pad * 2) / logoImg.height
    );
    const drawW = logoImg.width * drawRatio;
    const drawH = logoImg.height * drawRatio;
    ctx.drawImage(
      logoImg,
      startX + (logoSize - drawW) / 2,
      logoY + (logoSize - drawH) / 2,
      drawW,
      drawH
    );
    ctx.restore();
  }

  const textStartX = startX + (logoImg ? logoSize + gap : 0);
  ctx.fillStyle = pal.accent;
  ctx.font = `800 ${Math.round(30 * scale)}px ${fontHi}`;
  ctx.fillText(text.masjidName, textStartX, lockupCenterY - 24);

  ctx.fillStyle = pal.muted;
  ctx.font = `700 ${Math.round(14.5 * scale)}px ${fontHi}`;
  ctx.fillText(locLine, textStartX, lockupCenterY + 46);
  ctx.restore();

  // 3. Kicker & Dominant Hindi Headline
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.gold;
  ctx.font = `700 ${Math.round(13.2 * scale)}px ${fontHi}`;
  ctx.fillText(text.kicker, W / 2, 628);

  ctx.fillStyle = pal.heading;
  ctx.font = `900 ${Math.round(34 * scale)}px ${fontHi}`;
  ctx.fillText(text.headlineLine1, W / 2, 740);
  ctx.fillStyle = pal.accent;
  ctx.fillText(text.headlineLine2, W / 2, 862);

  ctx.fillStyle = pal.body;
  ctx.font = `600 ${Math.round(15 * scale)}px ${fontHi}`;
  const subLines = wrapCanvasText(ctx, text.subheadline, W - 400);
  let subY = 968;
  for (const line of subLines) {
    ctx.fillText(line, W / 2, subY);
    subY += 62;
  }

  // 4. Split Centerpiece Row: Real Mobile Home Screen Preview (Left) | Attached QR Code (Right)
  const centerTopY = 1100;
  const dividerX = 1142;

  // Left: Sleek Smartphone Frame with Real Home Screen Screenshot
  const screenW = 636;
  const screenH = Math.round(screenW * (844 / 390)); // ~1376 exact 390:844 aspect ratio
  const bezel = 22;
  const phoneW = screenW + bezel * 2;
  const phoneH = screenH + bezel * 2;
  const phoneX = 284;
  const phoneY = centerTopY;

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.5)' : 'rgba(18,22,44,0.22)';
  ctx.shadowBlur = 46;
  ctx.shadowOffsetY = 20;
  drawRoundedRectPath(ctx, phoneX, phoneY, phoneW, phoneH, 88);
  ctx.fillStyle = isDark ? '#1A2421' : '#141726';
  ctx.fill();
  ctx.restore();

  // Subtle metallic rim on phone chassis
  drawRoundedRectPath(ctx, phoneX, phoneY, phoneW, phoneH, 88);
  ctx.strokeStyle = isDark ? 'rgba(227,185,84,0.55)' : 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Inner screen clip + image
  ctx.save();
  drawRoundedRectPath(ctx, phoneX + bezel, phoneY + bezel, screenW, screenH, 70);
  ctx.fillStyle = '#071426';
  ctx.fill();
  ctx.clip();
  if (phoneImg) {
    ctx.drawImage(phoneImg, phoneX + bezel, phoneY + bezel, screenW, screenH);
  }
  ctx.restore();

  // Tiny punch-hole camera centered at top of phone screen
  ctx.fillStyle = '#0A0E17';
  ctx.beginPath();
  ctx.arc(phoneX + phoneW / 2, phoneY + bezel + 26, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(125,211,252,0.35)';
  ctx.beginPath();
  ctx.arc(phoneX + phoneW / 2 - 3, phoneY + bezel + 23, 3.5, 0, Math.PI * 2);
  ctx.fill();

  // Quiet caption beneath phone preview
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.accent;
  ctx.font = `700 ${Math.round(13.5 * scale)}px ${fontHi}`;
  ctx.fillText('ऐप का वास्तविक होम स्क्रीन', phoneX + phoneW / 2, phoneY + phoneH + 62);

  // Subtle vertical hairline divider between phone and QR
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(dividerX, centerTopY + 120);
  ctx.lineTo(dividerX, centerTopY + phoneH - 70);
  ctx.stroke();

  // Right: Attached QR Code Mat + Scan Callout
  const rightCenterX = 1718;
  const qrMatSize = 920;
  const qrMatX = Math.round(rightCenterX - qrMatSize / 2);
  const qrMatY = centerTopY + 98;
  const qrPad = 24;

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.45)' : 'rgba(24,18,54,0.14)';
  ctx.shadowBlur = 42;
  ctx.shadowOffsetY = 16;
  drawRoundedRectPath(ctx, qrMatX, qrMatY, qrMatSize, qrMatSize, 52);
  ctx.fillStyle = pal.qrMatBg;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, qrMatX, qrMatY, qrMatSize, qrMatSize, 52);
  ctx.strokeStyle = pal.qrMatBorder;
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Rounded registration brackets around QR mat
  const bOff = 24;
  const bLen = 68;
  const bRad = 26;
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  const corners: Array<[number, number, number, number]> = [
    [qrMatX - bOff, qrMatY - bOff, 1, 1],
    [qrMatX + qrMatSize + bOff, qrMatY - bOff, -1, 1],
    [qrMatX - bOff, qrMatY + qrMatSize + bOff, 1, -1],
    [qrMatX + qrMatSize + bOff, qrMatY + qrMatSize + bOff, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * bLen);
    ctx.lineTo(cx, cy + dy * bRad);
    ctx.quadraticCurveTo(cx, cy, cx + dx * bRad, cy);
    ctx.lineTo(cx + dx * bLen, cy);
    ctx.stroke();
  }

  ctx.drawImage(
    qrImg,
    qrMatX + qrPad,
    qrMatY + qrPad,
    qrMatSize - qrPad * 2,
    qrMatSize - qrPad * 2
  );

  // Scan Callout directly beneath QR code
  const ctaY = qrMatY + qrMatSize + 104;
  ctx.textAlign = 'center';
  ctx.fillStyle = pal.heading;
  ctx.font = `900 ${Math.round(23.5 * scale)}px ${fontHi}`;
  ctx.fillText('QR कोड स्कैन करें', rightCenterX, ctaY);

  ctx.fillStyle = pal.accent;
  ctx.font = `800 ${Math.round(20.5 * scale)}px ${fontHi}`;
  ctx.fillText('और ऐप डाउनलोड करें', rightCenterX, ctaY + 80);

  ctx.fillStyle = pal.muted;
  ctx.font = `600 ${Math.round(13 * scale)}px ${fontHi}`;
  ctx.fillText('सीधा सुरक्षित Android (.APK)', rightCenterX, ctaY + 150);
  ctx.fillText('कोई साइन-इन ज़रूरी नहीं', rightCenterX, ctaY + 198);

  // Divider before 3-step guide
  const stepTopY = 2698;
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(190, stepTopY);
  ctx.lineTo(W - 190, stepTopY);
  ctx.stroke();

  // 5. 3-Step Installation Guide
  const colW = (W - 380) / 3;
  INSTALL_STEPS.forEach((step, idx) => {
    const cx = 190 + colW * idx + colW / 2;
    if (idx > 0) {
      ctx.strokeStyle = pal.divider;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(190 + colW * idx, stepTopY + 34);
      ctx.lineTo(190 + colW * idx, stepTopY + 244);
      ctx.stroke();
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.gold;
    ctx.font = `800 ${Math.round(14 * scale)}px ${fontHi}`;
    ctx.fillText(`${step.num}.`, cx, stepTopY + 66);

    ctx.fillStyle = pal.accent;
    ctx.font = `800 ${Math.round(16 * scale)}px ${fontHi}`;
    ctx.fillText(step.title, cx, stepTopY + 120);

    ctx.fillStyle = pal.body;
    ctx.font = `500 ${Math.round(11.4 * scale)}px ${fontHi}`;
    const descLines = wrapCanvasText(ctx, step.desc, colW - 64);
    let dy = stepTopY + 176;
    for (const line of descLines.slice(0, 2)) {
      ctx.fillText(line, cx, dy);
      dy += 44;
    }
  });

  // Divider before 2x2 features grid
  const featTopY = 3004;
  ctx.strokeStyle = pal.divider;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(190, featTopY);
  ctx.lineTo(W - 190, featTopY);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(W / 2, featTopY + 32);
  ctx.lineTo(W / 2, featTopY + 332);
  ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(220, featTopY + 182);
  ctx.lineTo(W - 220, featTopY + 182);
  ctx.stroke();

  // 6. 2x2 Features Grid
  const gridLeftX = 220;
  const gridHalfW = W / 2 - gridLeftX - 48;
  APP_FEATURES.forEach((feat, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const fx = col === 0 ? gridLeftX + 18 : W / 2 + 54;
    const fy = featTopY + 66 + row * 150;

    ctx.fillStyle = pal.gold;
    ctx.beginPath();
    ctx.moveTo(fx, fy - 11);
    ctx.lineTo(fx + 11, fy);
    ctx.lineTo(fx, fy + 11);
    ctx.lineTo(fx - 11, fy);
    ctx.closePath();
    ctx.fill();

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.heading;
    ctx.font = `800 ${Math.round(14.8 * scale)}px ${fontHi}`;
    ctx.fillText(feat.title, fx + 32, fy + 2);

    ctx.fillStyle = pal.muted;
    ctx.font = `500 ${Math.round(11.2 * scale)}px ${fontHi}`;
    const fLines = wrapCanvasText(ctx, feat.desc, gridHalfW - 44);
    let dy = fy + 52;
    for (const line of fLines.slice(0, 2)) {
      ctx.fillText(line, fx + 32, dy);
      dy += 40;
    }
  });

  // 7. Bottom Footer Band
  const footH = 232;
  const footY = H - 82 - footH;
  ctx.fillStyle = pal.footerBg;
  ctx.fillRect(82, footY, W - 164, footH);

  ctx.fillStyle = pal.gold;
  ctx.fillRect(82, footY, W - 164, 5);

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.footerText;
  ctx.font = `800 ${Math.round(15.2 * scale)}px ${fontHi}`;
  ctx.fillText(text.footerLeft, W / 2, footY + 76);

  // Subtle centered horizontal hairline under contact headline
  ctx.strokeStyle = 'rgba(227, 185, 84, 0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 460, footY + 122);
  ctx.lineTo(W / 2 + 460, footY + 122);
  ctx.stroke();

  // Neatly arranged second row: [WhatsApp icon] WhatsApp: +91 ... (optional · Name)
  const detailsTextFont = `700 ${Math.round(14.5 * scale)}px ${fontHi}`;
  ctx.font = detailsTextFont;
  const waIconSize = Math.round(18 * scale);
  const waIconGap = Math.round(7 * scale);
  const trimmedName = text.attribution.trim();
  const sep = trimmedName ? '   ·   ' : '';
  const waW = ctx.measureText(text.footerRight).width;
  const sepW = trimmedName ? ctx.measureText(sep).width : 0;
  const nameW2 = trimmedName ? ctx.measureText(trimmedName).width : 0;
  const rowTotalW = waIconSize + waIconGap + waW + sepW + nameW2;
  const rowStartX = (W - rowTotalW) / 2;
  const rowY = footY + 174;

  drawWhatsAppIcon(ctx, rowStartX, rowY - waIconSize / 2 - 2, waIconSize);

  ctx.textAlign = 'left';
  ctx.fillStyle = pal.gold;
  ctx.fillText(text.footerRight, rowStartX + waIconSize + waIconGap, rowY);

  if (trimmedName) {
    ctx.fillStyle = 'rgba(227, 185, 84, 0.65)';
    ctx.fillText(sep, rowStartX + waIconSize + waIconGap + waW, rowY);

    ctx.fillStyle = pal.footerText;
    ctx.fillText(trimmedName, rowStartX + waIconSize + waIconGap + waW + sepW, rowY);
  }

  return canvas;
}

export function canvasToBlob(canvas: HTMLCanvasElement, type: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error(`Failed to encode canvas as ${type}`));
      },
      type,
      quality
    );
  });
}

/**
 * Wraps a high-resolution JPEG frame from the 12×18 poster canvas into a valid
 * single-page PDF 1.4 document sized to exact 12 × 18 inches (864 × 1296 pt).
 * Works directly inside sandboxed iframes and Android/iOS browsers without window.print().
 */
async function buildSinglePagePosterPdfBlob(canvas: HTMLCanvasElement): Promise<Blob> {
  const jpegBlob = await canvasToBlob(canvas, 'image/jpeg', 0.92);
  const jpegBytes = new Uint8Array(await jpegBlob.arrayBuffer());
  const widthPx = canvas.width;
  const heightPx = canvas.height;

  const pageW = POSTER_INCHES_WIDTH * 72; // 12 in = 864.00 pt
  const pageH = POSTER_INCHES_HEIGHT * 72; // 18 in = 1296.00 pt

  const encoder = new TextEncoder();
  const chunks: Uint8Array[] = [];
  let offset = 0;

  const pushBytes = (bytes: Uint8Array) => {
    chunks.push(bytes);
    offset += bytes.length;
  };
  const pushStr = (str: string) => pushBytes(encoder.encode(str));

  // Header with binary marker bytes
  pushBytes(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xe2, 0xe3, 0xcf, 0xd3, 0x0a]));

  const offsets: number[] = [0]; // index 0 unused (free object)

  // Object 1: Catalog
  offsets.push(offset);
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  // Object 2: Pages
  offsets.push(offset);
  pushStr('2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n');

  // Object 3: A4 Page
  offsets.push(offset);
  pushStr(
    `3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW.toFixed(2)} ${pageH.toFixed(2)}] ` +
      `/Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>\nendobj\n`
  );

  // Object 4: Embedded 300-DPI JPEG Image XObject
  offsets.push(offset);
  pushStr(
    `4 0 obj\n<< /Type /XObject /Subtype /Image /Width ${widthPx} /Height ${heightPx} ` +
      `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpegBytes.length} >>\nstream\n`
  );
  pushBytes(jpegBytes);
  pushStr('\nendstream\nendobj\n');

  // Object 5: Page Content Stream drawing image edge-to-edge on A4
  const contentStream = `q\n${pageW.toFixed(2)} 0 0 ${pageH.toFixed(2)} 0 0 cm\n/Im0 Do\nQ\n`;
  const contentBytes = encoder.encode(contentStream);
  offsets.push(offset);
  pushStr(`5 0 obj\n<< /Length ${contentBytes.length} >>\nstream\n`);
  pushBytes(contentBytes);
  pushStr('endstream\nendobj\n');

  // Exact byte-offset xref table
  const xrefOffset = offset;
  pushStr(`xref\n0 ${offsets.length}\n`);
  pushStr('0000000000 65535 f \n');
  for (let i = 1; i < offsets.length; i += 1) {
    pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
  }

  pushStr(
    `trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  );

  const merged = new Uint8Array(offset);
  let cursor = 0;
  for (const chunk of chunks) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }
  return new Blob([merged], { type: 'application/pdf' });
}

export function triggerBlobDownload(blob: Blob, filename: string) {
  const blobUrl = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = blobUrl;
  a.download = filename;
  a.rel = 'noopener';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
}

export interface MobileAppPosterA4Props {
  onBack?: () => void;
  onOpenSlides?: (initialTheme: PosterThemeMode, text: PosterTextConfig) => void;
  defaultMasjidRegion?: string;
}

export const MobileAppPosterA4: React.FC<MobileAppPosterA4Props> = ({
  onBack,
  onOpenSlides,
  defaultMasjidRegion,
}) => {
  const [theme, setTheme] = useState<PosterThemeMode>('cream');
  const [showCustomize, setShowCustomize] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isExportingPdf, setIsExportingPdf] = useState(false);
  const [exportFeedback, setExportFeedback] = useState<string | null>(null);
  const [previewScale, setPreviewScale] = useState(1);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const [posterText, setPosterText] = useState<PosterTextConfig>(() => ({
    ...DEFAULT_POSTER_TEXT,
    masjidRegion: defaultMasjidRegion || DEFAULT_POSTER_TEXT.masjidRegion,
  }));

  useEffect(() => {
    const updateScale = () => {
      const containerW = previewContainerRef.current?.clientWidth ?? window.innerWidth - 32;
      const availableW = Math.max(280, Math.min(containerW, POSTER_CSS_WIDTH));
      setPreviewScale(Math.min(1, availableW / POSTER_CSS_WIDTH));
    };
    updateScale();
    window.addEventListener('resize', updateScale);
    return () => window.removeEventListener('resize', updateScale);
  }, []);

  useEffect(() => {
    document.body.classList.add('a4-poster-active');
    return () => {
      document.body.classList.remove('a4-poster-active');
    };
  }, []);

  const isDark = theme === 'emerald';

  const scaledHeight = useMemo(
    () => Math.round(POSTER_CSS_HEIGHT * previewScale),
    [previewScale]
  );

  const handlePrint = () => {
    try {
      window.print();
    } catch {
      setExportFeedback('सीधा प्रिंट यहाँ बंद है — कृपया "12×18 PDF डाउनलोड" बटन दबाएं।');
      setTimeout(() => setExportFeedback(null), 4000);
    }
  };

  const handleDownloadPdf = async () => {
    if (isExportingPdf) return;
    setIsExportingPdf(true);
    setExportFeedback(null);
    try {
      const canvas = await renderPosterToCanvas(posterText, theme);
      const pdfBlob = await buildSinglePagePosterPdfBlob(canvas);
      triggerBlobDownload(pdfBlob, `Jama-Masjid-App-Poster-12x18-Hindi-${theme}.pdf`);
      setExportFeedback('12×18" PDF डाउनलोड हो गया (12×18 इंच · प्रिंट रेडी)');
      setTimeout(() => setExportFeedback(null), 4500);
    } catch (err) {
      console.error('Failed to export poster PDF:', err);
      setExportFeedback('PDF तैयार करने में समस्या आई — कृपया PNG डाउनलोड का उपयोग करें।');
      setTimeout(() => setExportFeedback(null), 4500);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadPng = async () => {
    if (isExportingPng) return;
    setIsExportingPng(true);
    setExportFeedback(null);
    try {
      const canvas = await renderPosterToCanvas(posterText, theme);
      const pngBlob = await canvasToBlob(canvas, 'image/png');
      triggerBlobDownload(pngBlob, `Jama-Masjid-App-Poster-12x18-Hindi-${theme}.png`);
      setExportFeedback('12×18" PNG डाउनलोड हो गया (3600×5400 px · 300 DPI प्रिंट रेडी)');
      setTimeout(() => setExportFeedback(null), 4000);
    } catch (err) {
      console.error('Failed to export poster PNG:', err);
      setExportFeedback('PNG तैयार करने में समस्या आई — कृपया 12×18 PDF डाउनलोड का उपयोग करें।');
      setTimeout(() => setExportFeedback(null), 4500);
    } finally {
      setIsExportingPng(false);
    }
  };

  const handleResetText = () => {
    setPosterText(DEFAULT_POSTER_TEXT);
  };

  return (
    <div
      className="min-h-screen bg-stone-950 text-stone-100 flex flex-col a4-poster-page-shell"
      data-testid="a4-poster-view"
    >
      {/* Screen-only toolbar (completely hidden when printing A4) */}
      <div className="print:hidden sticky top-0 z-40 bg-stone-900/95 border-b border-stone-800 backdrop-blur-md">
        <div className="max-w-5xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                data-testid="a4-poster-back-btn"
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>वापस</span>
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-stone-100 truncate">
                12×18" हिंदी डाउनलोड पोस्टर
              </h2>
              <p className="text-[11px] text-stone-400 truncate">
                12 × 18 इंच (300 DPI) · प्रिंट और WhatsApp शेयर के लिए तैयार
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Switcher */}
            <div
              className="flex items-center p-1 rounded-lg bg-stone-950 border border-stone-800"
              role="group"
              aria-label="Poster Theme"
            >
              <button
                type="button"
                onClick={() => setTheme('cream')}
                data-testid="poster-theme-cream-btn"
                aria-pressed={theme === 'cream'}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  theme === 'cream'
                    ? 'bg-[#FBF8F1] text-[#0B4A34] shadow-sm'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                क्लासिक क्रीम
              </button>
              <button
                type="button"
                onClick={() => setTheme('emerald')}
                data-testid="poster-theme-emerald-btn"
                aria-pressed={theme === 'emerald'}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  theme === 'emerald'
                    ? 'bg-[#0B4A34] text-[#F6E7BD] shadow-sm'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                रॉयल एमराल्ड
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowCustomize((v) => !v)}
              data-testid="poster-customize-btn"
              aria-expanded={showCustomize}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>टेक्स्ट बदलें</span>
            </button>

            {onOpenSlides && (
              <button
                type="button"
                onClick={() => onOpenSlides(theme, posterText)}
                data-testid="poster-open-slides-btn"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/50 text-amber-200 text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <Presentation className="w-3.5 h-3.5 text-amber-300" />
                <span>स्लाइड मोड (16:9)</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadPng}
              disabled={isExportingPng || isExportingPdf}
              data-testid="poster-download-png-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-400"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExportingPng ? 'तैयार हो रहा है...' : 'PNG डाउनलोड'}</span>
            </button>

            <button
              type="button"
              onClick={handleDownloadPdf}
              disabled={isExportingPdf || isExportingPng}
              data-testid="poster-download-pdf-btn"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#E3B954] hover:bg-amber-400 disabled:opacity-60 text-stone-950 text-xs font-extrabold transition cursor-pointer whitespace-nowrap shrink-0 shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              <Download className="w-3.5 h-3.5 stroke-[2.25]" />
              <span>{isExportingPdf ? 'PDF बन रहा है...' : '12×18 PDF डाउनलोड'}</span>
            </button>

            <button
              type="button"
              onClick={handlePrint}
              data-testid="poster-print-btn"
              title="सीधा प्रिंट करें"
              aria-label="सीधा प्रिंट करें"
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>प्रिंट</span>
            </button>
          </div>
        </div>

        {exportFeedback && (
          <div className="border-t border-stone-800 bg-stone-950/90 px-4 py-2 text-center text-xs text-emerald-300 flex items-center justify-center gap-1.5">
            <Check className="w-3.5 h-3.5 shrink-0" />
            <span>{exportFeedback}</span>
          </div>
        )}

        {/* Optional collapsible text customization drawer */}
        {showCustomize && (
          <div className="border-t border-stone-800 bg-stone-950 px-4 py-4">
            <div className="max-w-5xl mx-auto space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-stone-300">
                  पोस्टर पर दिखने वाला हिंदी टेक्स्ट यहाँ से बदल सकते हैं
                </p>
                <button
                  type="button"
                  onClick={handleResetText}
                  className="inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200 cursor-pointer"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>डिफ़ॉल्ट पर वापस लाएं</span>
                </button>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
                <label className="space-y-1">
                  <span className="text-stone-400">मस्जिद का नाम</span>
                  <input
                    type="text"
                    value={posterText.masjidName}
                    onChange={(e) => setPosterText((p) => ({ ...p, masjidName: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">इलाका / पता</span>
                  <input
                    type="text"
                    value={posterText.masjidLocation}
                    onChange={(e) =>
                      setPosterText((p) => ({ ...p, masjidLocation: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">ज़िला / राज्य</span>
                  <input
                    type="text"
                    value={posterText.masjidRegion}
                    onChange={(e) => setPosterText((p) => ({ ...p, masjidRegion: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">मुख्य शीर्षक (पंक्ति 1)</span>
                  <input
                    type="text"
                    value={posterText.headlineLine1}
                    onChange={(e) =>
                      setPosterText((p) => ({ ...p, headlineLine1: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">मुख्य शीर्षक (पंक्ति 2)</span>
                  <input
                    type="text"
                    value={posterText.headlineLine2}
                    onChange={(e) =>
                      setPosterText((p) => ({ ...p, headlineLine2: e.target.value }))
                    }
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">संपर्क शीर्षक (नीचे की पट्टी)</span>
                  <input
                    type="text"
                    value={posterText.footerLeft}
                    onChange={(e) => setPosterText((p) => ({ ...p, footerLeft: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">WhatsApp नंबर</span>
                  <input
                    type="text"
                    value={posterText.footerRight}
                    onChange={(e) => setPosterText((p) => ({ ...p, footerRight: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-stone-400">नाम</span>
                  <input
                    type="text"
                    value={posterText.attribution}
                    onChange={(e) => setPosterText((p) => ({ ...p, attribution: e.target.value }))}
                    className="w-full px-3 py-2 rounded-lg bg-stone-900 border border-stone-700 text-stone-100 focus:outline-none focus:border-amber-400"
                  />
                </label>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Preview stage */}
      <div className="flex-1 py-6 px-4 sm:py-8 print:p-0 flex flex-col items-center">
        <div
          ref={previewContainerRef}
          className="w-full max-w-[792px] flex justify-center print:max-w-none print:w-[12in]"
        >
          <div
            className="relative print:w-[12in] print:h-[18in]"
            style={{
              width: Math.round(POSTER_CSS_WIDTH * previewScale),
              height: scaledHeight,
            }}
          >
            {/* Exact 12 x 18 inches Sheet (2:3 ratio / 792px x 1188px) */}
            <article
              data-testid="a4-poster-sheet"
              aria-label="जामा मस्जिद ऐप डाउनलोड 12×18 इंच पोस्टर"
              className={`a4-poster-sheet origin-top-left relative overflow-hidden select-none shadow-2xl print:shadow-none ${
                isDark ? 'text-[#FAF6EC]' : 'text-[#181236]'
              }`}
              style={{
                width: POSTER_CSS_WIDTH,
                height: POSTER_CSS_HEIGHT,
                transform: `scale(${previewScale})`,
                background: isDark
                  ? 'radial-gradient(circle at 50% 42%, #083828 0%, #062B1F 58%, #042017 100%)'
                  : 'radial-gradient(circle at 50% 42%, #FFFDF8 0%, #FBF8F1 60%, #F4EFE3 100%)',
                fontFamily: "'Noto Sans Devanagari', sans-serif",
              }}
            >
              {/* Outer & Inner Archival Frame */}
              <div
                className="pointer-events-none absolute"
                style={{
                  inset: 18,
                  border: `1.5px solid ${isDark ? '#D9AE4E' : '#0B4A34'}`,
                }}
              />
              <div
                className="pointer-events-none absolute"
                style={{
                  inset: 26,
                  border: `1px solid ${isDark ? 'rgba(217,174,78,0.45)' : '#C3942A'}`,
                }}
              />

              {/* Top centered gold accent rule */}
              <div
                className="pointer-events-none absolute left-1/2 -translate-x-1/2"
                style={{
                  top: 26,
                  width: 142,
                  height: 3,
                  backgroundColor: isDark ? '#E3B954' : '#B68416',
                }}
              />

              {/* Geometric Corner Ornaments */}
              {(
                [
                  { top: 26, left: 26, rot: 0 },
                  { top: 26, right: 26, rot: 90 },
                  { bottom: 26, right: 26, rot: 180 },
                  { bottom: 26, left: 26, rot: 270 },
                ] as const
              ).map((pos, idx) => (
                <svg
                  key={idx}
                  viewBox="0 0 36 36"
                  width="36"
                  height="36"
                  aria-hidden="true"
                  className="pointer-events-none absolute"
                  style={{
                    ...pos,
                    transform: `rotate(${pos.rot}deg)`,
                    color: isDark ? '#E3B954' : '#B68416',
                  }}
                >
                  <path
                    d="M1 26V1h25M5 20V5h15"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <polygon points="5,1 8.5,5 5,9 1.5,5" fill="currentColor" />
                </svg>
              ))}

              {/* Main Vertical Poster Composition */}
              <div
                className="relative z-10 h-full flex flex-col justify-between"
                style={{ padding: '46px 54px 27px' }}
              >
                {/* 1. Sacred Header + Masjid Identity */}
                <header className="flex flex-col items-center text-center">
                  <p
                    className="text-[26px] font-bold leading-none"
                    style={{
                      fontFamily: "'Amiri', serif",
                      color: isDark ? '#E3B954' : '#B68416',
                    }}
                  >
                    بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ
                  </p>

                  {/* Hairline Divider with Diamond */}
                  <div className="flex items-center justify-center gap-3 w-full max-w-[440px] mt-2.5 mb-3.5">
                    <div
                      className="h-px flex-1"
                      style={{
                        backgroundColor: isDark ? 'rgba(217,174,78,0.34)' : 'rgba(11,74,52,0.2)',
                      }}
                    />
                    <span
                      className="w-2 h-2 rotate-45 block shrink-0"
                      style={{ backgroundColor: isDark ? '#E3B954' : '#B68416' }}
                    />
                    <div
                      className="h-px flex-1"
                      style={{
                        backgroundColor: isDark ? 'rgba(217,174,78,0.34)' : 'rgba(11,74,52,0.2)',
                      }}
                    />
                  </div>

                  {/* Masjid Emblem + Hindi Name Lockup */}
                  <div className="flex items-center justify-center gap-4">
                    <div
                      className="w-[72px] h-[72px] rounded-full bg-white flex items-center justify-center overflow-hidden shrink-0"
                      style={{
                        border: `2px solid ${isDark ? '#E3B954' : '#B68416'}`,
                        boxShadow: isDark
                          ? '0 8px 24px rgba(0,0,0,0.32)'
                          : '0 6px 18px rgba(11,74,52,0.1)',
                      }}
                    >
                      <img
                        src={POSTER_LOGO_IMAGE_SRC}
                        alt="जामा मस्जिद प्रतीक"
                        referrerPolicy="no-referrer"
                        className="w-[62px] h-[62px] object-contain"
                      />
                    </div>
                    <div className="text-left">
                      <div
                        className="text-[29px] font-extrabold leading-[1.15] tracking-tight"
                        style={{ color: isDark ? '#FAF6EC' : '#0B4A34' }}
                      >
                        {posterText.masjidName}
                      </div>
                      <div
                        className="text-[14px] font-semibold mt-0.5 leading-snug"
                        style={{ color: isDark ? '#B7CABF' : '#525068' }}
                      >
                        {[posterText.masjidLocation, posterText.masjidRegion]
                          .filter(Boolean)
                          .join(' · ')}
                      </div>
                    </div>
                  </div>
                </header>

                {/* 2. Hero Hindi Headline */}
                <section className="text-center mt-2">
                  <p
                    className="text-[13px] font-bold tracking-wide"
                    style={{ color: isDark ? '#E3B954' : '#B68416' }}
                  >
                    {posterText.kicker}
                  </p>
                  <h1
                    className="mt-1.5 text-[33px] font-black leading-[1.22] tracking-tight"
                    style={{
                      color: isDark ? '#FAF6EC' : '#181236',
                      textWrap: 'balance',
                    }}
                  >
                    <span className="block">{posterText.headlineLine1}</span>
                    <span
                      className="block mt-0.5"
                      style={{ color: isDark ? '#E3B954' : '#0B4A34' }}
                    >
                      {posterText.headlineLine2}
                    </span>
                  </h1>
                  <p
                    className="mt-2 text-[15px] font-semibold leading-snug max-w-[600px] mx-auto"
                    style={{ color: isDark ? '#DDE8E1' : '#322D4A' }}
                  >
                    {posterText.subheadline}
                  </p>
                </section>

                {/* 3. Side-by-Side Hero: Real Mobile Home Screen Preview (Left) | QR Code (Right) */}
                <section className="flex items-center justify-center gap-7 my-1">
                  {/* Left: Smartphone Frame with Live Captured Home Screen */}
                  <div className="flex flex-col items-center shrink-0">
                    <div
                      className="relative rounded-[28px] p-[6.5px]"
                      style={{
                        backgroundColor: isDark ? '#1A2421' : '#141726',
                        border: `1.5px solid ${
                          isDark ? 'rgba(227,185,84,0.5)' : 'rgba(255,255,255,0.22)'
                        }`,
                        boxShadow: isDark
                          ? '0 18px 40px rgba(0,0,0,0.48)'
                          : '0 14px 32px rgba(18,22,44,0.22)',
                      }}
                    >
                      <div
                        className="relative w-[206px] overflow-hidden rounded-[23px] bg-[#071426]"
                        style={{ height: 446 }}
                      >
                        <img
                          src={POSTER_PHONE_PREVIEW_SRC}
                          alt="जामा मस्जिद मोबाइल ऐप का होम स्क्रीन"
                          referrerPolicy="no-referrer"
                          data-testid="a4-poster-phone-preview"
                          className="w-full h-full object-cover object-top block"
                        />
                        {/* Subtle punch-hole camera dot */}
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute top-[6px] left-1/2 -translate-x-1/2 w-[9px] h-[9px] rounded-full bg-[#0A0E17]"
                          style={{
                            boxShadow: 'inset 0 0 0 1px rgba(255,255,255,0.12)',
                          }}
                        />
                      </div>
                    </div>
                    <p
                      className="mt-2 text-[12.5px] font-bold text-center leading-tight"
                      style={{ color: isDark ? '#E3B954' : '#0B4A34' }}
                    >
                      ऐप का वास्तविक होम स्क्रीन
                    </p>
                  </div>

                  {/* Subtle Vertical Hairline Divider */}
                  <div
                    aria-hidden="true"
                    className="w-px h-[370px] shrink-0"
                    style={{
                      backgroundColor: isDark ? 'rgba(217,174,78,0.32)' : 'rgba(11,74,52,0.18)',
                    }}
                  />

                  {/* Right: Attached QR Code & Prominent Scan Callout */}
                  <div className="flex flex-col items-center shrink-0">
                    <div className="relative p-2.5">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 left-0 w-7 h-7 rounded-tl-[12px]"
                        style={{
                          borderTop: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                          borderLeft: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute top-0 right-0 w-7 h-7 rounded-tr-[12px]"
                        style={{
                          borderTop: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                          borderRight: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 left-0 w-7 h-7 rounded-bl-[12px]"
                        style={{
                          borderBottom: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                          borderLeft: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                        }}
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute bottom-0 right-0 w-7 h-7 rounded-br-[12px]"
                        style={{
                          borderBottom: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                          borderRight: `3px solid ${isDark ? '#E3B954' : '#B68416'}`,
                        }}
                      />

                      <div
                        className="w-[288px] h-[288px] rounded-[20px] bg-white p-1.5 flex items-center justify-center"
                        style={{
                          border: `1.5px solid ${isDark ? '#D9AE4E' : '#0B4A34'}`,
                          boxShadow: isDark
                            ? '0 16px 38px rgba(0,0,0,0.42)'
                            : '0 12px 30px rgba(24,18,54,0.12)',
                        }}
                      >
                        <img
                          src={POSTER_QR_IMAGE_SRC}
                          alt="जामा मस्जिद मोबाइल ऐप डाउनलोड QR कोड"
                          referrerPolicy="no-referrer"
                          data-testid="a4-poster-qr-image"
                          className="w-full h-full object-contain block"
                        />
                      </div>
                    </div>

                    <div className="mt-3 text-center">
                      <div
                        className="text-[22px] font-black leading-tight"
                        style={{ color: isDark ? '#FAF6EC' : '#181236' }}
                      >
                        QR कोड स्कैन करें
                      </div>
                      <div
                        className="text-[19px] font-extrabold leading-tight mt-0.5"
                        style={{ color: isDark ? '#E3B954' : '#0B4A34' }}
                      >
                        और ऐप डाउनलोड करें
                      </div>
                      <p
                        className="mt-2 text-[12px] font-semibold leading-snug"
                        style={{ color: isDark ? '#AFC5B9' : '#57546A' }}
                      >
                        सीधा सुरक्षित Android (.APK)
                        <br />
                        कोई साइन-इन ज़रूरी नहीं
                      </p>
                    </div>
                  </div>
                </section>

                {/* 4. Three-Step Simple Install Strip (Unboxed Editorial Columns) */}
                <section
                  className="grid grid-cols-3 pt-3 pb-2.5"
                  style={{
                    borderTop: `1px solid ${isDark ? 'rgba(217,174,78,0.3)' : 'rgba(11,74,52,0.18)'}`,
                  }}
                >
                  {INSTALL_STEPS.map((step, i) => (
                    <div
                      key={step.num}
                      className="px-3 text-center flex flex-col items-center"
                      style={{
                        borderLeft:
                          i > 0
                            ? `1px solid ${
                                isDark ? 'rgba(217,174,78,0.28)' : 'rgba(11,74,52,0.16)'
                              }`
                            : undefined,
                      }}
                    >
                      <span
                        className="text-[13.5px] font-extrabold tabular-nums leading-none"
                        style={{ color: isDark ? '#E3B954' : '#B68416' }}
                      >
                        {step.num}.
                      </span>
                      <h3
                        className="text-[15.5px] font-extrabold mt-1 leading-snug"
                        style={{ color: isDark ? '#FAF6EC' : '#0B4A34' }}
                      >
                        {step.title}
                      </h3>
                      <p
                        className="text-[11.5px] font-medium mt-0.5 leading-[1.4]"
                        style={{ color: isDark ? '#CFE0D6' : '#3E3A55' }}
                      >
                        {step.desc}
                      </p>
                    </div>
                  ))}
                </section>

                {/* 5. Real App Features (Clean 2x2 Hairline Grid) */}
                <section
                  className="grid grid-cols-2"
                  style={{
                    borderTop: `1px solid ${isDark ? 'rgba(217,174,78,0.3)' : 'rgba(11,74,52,0.18)'}`,
                  }}
                >
                  {APP_FEATURES.map(({ title, desc, Icon }, i) => {
                    const isRight = i % 2 === 1;
                    const isBottom = i >= 2;
                    return (
                      <div
                        key={title}
                        className="flex items-start gap-2.5 py-2.5 px-3.5"
                        style={{
                          borderLeft: isRight
                            ? `1px solid ${isDark ? 'rgba(217,174,78,0.26)' : 'rgba(11,74,52,0.15)'}`
                            : undefined,
                          borderTop: isBottom
                            ? `1px solid ${isDark ? 'rgba(217,174,78,0.26)' : 'rgba(11,74,52,0.15)'}`
                            : undefined,
                        }}
                      >
                        <div
                          className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0 mt-0.5"
                          style={{
                            backgroundColor: isDark
                              ? 'rgba(227,185,84,0.14)'
                              : 'rgba(11,74,52,0.08)',
                            color: isDark ? '#E3B954' : '#0B4A34',
                          }}
                        >
                          <Icon className="w-[16px] h-[16px]" strokeWidth={2.1} />
                        </div>
                        <div className="min-w-0">
                          <h4
                            className="text-[14px] font-extrabold leading-snug"
                            style={{ color: isDark ? '#FAF6EC' : '#181236' }}
                          >
                            {title}
                          </h4>
                          <p
                            className="text-[11px] font-medium mt-0.5 leading-[1.38]"
                            style={{ color: isDark ? '#C2D5CB' : '#4E4B63' }}
                          >
                            {desc}
                          </p>
                        </div>
                      </div>
                    );
                  })}
                </section>

                {/* 6. Footer Band (Anchored Flush Inside Inner Border) */}
                <footer
                  className="-mx-[27px] mt-1 px-8 py-3.5 text-center flex flex-col items-center justify-center"
                  style={{
                    backgroundColor: isDark ? '#041E15' : '#0B4A34',
                    borderTop: `2.5px solid ${isDark ? '#E3B954' : '#B68416'}`,
                  }}
                >
                  <p
                    className="text-[15.2px] font-extrabold leading-[1.35]"
                    style={{ color: '#FAF6EC' }}
                  >
                    {posterText.footerLeft}
                  </p>
                  <div
                    aria-hidden="true"
                    className="w-[294px] h-px my-1.5"
                    style={{ backgroundColor: 'rgba(227, 185, 84, 0.35)' }}
                  />
                  <div className="flex items-center justify-center gap-3 text-[14px] font-bold leading-[1.35] tabular-nums">
                    <span className="inline-flex items-center gap-1.5" style={{ color: '#E3B954' }}>
                      <svg
                        viewBox="0 0 24 24"
                        width="17"
                        height="17"
                        aria-hidden="true"
                        className="shrink-0 block"
                      >
                        <path d={WHATSAPP_BUBBLE_PATH} fill="#25D366" />
                        <path d={WHATSAPP_HANDSET_PATH} fill="#FFFFFF" />
                      </svg>
                      <span>{posterText.footerRight}</span>
                    </span>
                    {posterText.attribution.trim() && (
                      <>
                        <span
                          aria-hidden="true"
                          style={{ color: 'rgba(227, 185, 84, 0.65)' }}
                        >
                          ·
                        </span>
                        <span style={{ color: '#FAF6EC' }}>{posterText.attribution.trim()}</span>
                      </>
                    )}
                  </div>
                </footer>
              </div>
            </article>
          </div>
        </div>
      </div>
    </div>
  );
};
