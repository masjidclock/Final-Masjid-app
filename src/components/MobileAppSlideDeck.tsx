import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  FileText,
  Maximize2,
  Minimize2,
  Pause,
  Play,
} from 'lucide-react';
import {
  APP_FEATURES,
  DEFAULT_POSTER_TEXT,
  INSTALL_STEPS,
  POSTER_LOGO_IMAGE_SRC,
  POSTER_PHONE_PREVIEW_SRC,
  POSTER_QR_IMAGE_SRC,
  canvasToBlob,
  drawCornerFiligree,
  drawRoundedRectPath,
  drawWhatsAppIcon,
  loadImage,
  triggerBlobDownload,
  wrapCanvasText,
  type PosterTextConfig,
  type PosterThemeMode,
} from './MobileAppPosterA4';
import {
  APP_PROMO_SLIDE_META,
  APP_SLIDE_H,
  APP_SLIDE_W,
  AppPromoSlideStage,
  getAppSlidePalette,
  type AppSlidePalette,
} from './AppPromoSlideStage';

const SLIDE_W = APP_SLIDE_W;
const SLIDE_H = APP_SLIDE_H;
const SLIDE_META = APP_PROMO_SLIDE_META;
const DURATION_OPTIONS = [5, 8, 12] as const;

type SlidePalette = AppSlidePalette;
const getSlidePalette = getAppSlidePalette;

function drawSlideChrome(ctx: CanvasRenderingContext2D, W: number, H: number, pal: SlidePalette) {
  const bgGrad = ctx.createRadialGradient(W * 0.5, H * 0.42, 80, W * 0.5, H * 0.5, W * 0.65);
  bgGrad.addColorStop(0, pal.bg);
  bgGrad.addColorStop(1, pal.bgInner);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = pal.borderOuter;
  ctx.lineWidth = 3.5;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  ctx.strokeStyle = pal.borderInner;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(48, 48, W - 96, H - 96);

  drawCornerFiligree(ctx, 48, 48, 1.0, 1.0, pal.gold);
  drawCornerFiligree(ctx, W - 48, 48, -1.0, 1.0, pal.gold);
  drawCornerFiligree(ctx, 48, H - 48, 1.0, -1.0, pal.gold);
  drawCornerFiligree(ctx, W - 48, H - 48, -1.0, -1.0, pal.gold);

  ctx.fillStyle = pal.gold;
  ctx.fillRect(W / 2 - 140, 48, 280, 6);
}

function drawSlideFooterBand(
  ctx: CanvasRenderingContext2D,
  W: number,
  H: number,
  pal: SlidePalette,
  text: PosterTextConfig,
  fontHi: string
) {
  const footH = 98;
  const footY = H - 48 - footH;
  ctx.fillStyle = pal.footerBg;
  ctx.fillRect(48, footY, W - 96, footH);
  ctx.fillStyle = pal.gold;
  ctx.fillRect(48, footY, W - 96, 4);

  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = pal.footerText;
  ctx.font = `800 28px ${fontHi}`;
  ctx.fillText(text.footerLeft, 96, footY + footH / 2 + 1);

  ctx.font = `700 26px ${fontHi}`;
  const iconSize = 30;
  const iconGap = 12;
  const trimmedName = text.attribution.trim();
  const sep = trimmedName ? '   ·   ' : '';
  const waW = ctx.measureText(text.footerRight).width;
  const sepW = trimmedName ? ctx.measureText(sep).width : 0;
  const nameW = trimmedName ? ctx.measureText(trimmedName).width : 0;
  const rightTotal = iconSize + iconGap + waW + sepW + nameW;
  const startX = W - 96 - rightTotal;
  const cy = footY + footH / 2 + 1;

  drawWhatsAppIcon(ctx, startX, cy - iconSize / 2, iconSize);
  ctx.fillStyle = pal.gold;
  ctx.fillText(text.footerRight, startX + iconSize + iconGap, cy);
  if (trimmedName) {
    ctx.fillStyle = 'rgba(227, 185, 84, 0.65)';
    ctx.fillText(sep, startX + iconSize + iconGap + waW, cy);
    ctx.fillStyle = pal.footerText;
    ctx.fillText(trimmedName, startX + iconSize + iconGap + waW + sepW, cy);
  }
}

function drawPhoneMockup(
  ctx: CanvasRenderingContext2D,
  phoneImg: HTMLImageElement | null,
  x: number,
  y: number,
  screenW: number,
  isDark: boolean,
  pal: SlidePalette
) {
  const screenH = Math.round(screenW * (844 / 390));
  const bezel = Math.round(screenW * 0.036);
  const phoneW = screenW + bezel * 2;
  const phoneH = screenH + bezel * 2;
  const outerR = Math.round(screenW * 0.14);
  const innerR = Math.round(screenW * 0.11);

  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.52)' : 'rgba(18,22,44,0.22)';
  ctx.shadowBlur = 36;
  ctx.shadowOffsetY = 16;
  drawRoundedRectPath(ctx, x, y, phoneW, phoneH, outerR);
  ctx.fillStyle = pal.phoneFrame;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, x, y, phoneW, phoneH, outerR);
  ctx.strokeStyle = pal.phoneRim;
  ctx.lineWidth = 3;
  ctx.stroke();

  ctx.save();
  drawRoundedRectPath(ctx, x + bezel, y + bezel, screenW, screenH, innerR);
  ctx.fillStyle = '#071426';
  ctx.fill();
  ctx.clip();
  if (phoneImg) {
    ctx.drawImage(phoneImg, x + bezel, y + bezel, screenW, screenH);
  }
  ctx.restore();

  ctx.fillStyle = '#0A0E17';
  ctx.beginPath();
  ctx.arc(x + phoneW / 2, y + bezel + Math.round(screenW * 0.044), Math.round(screenW * 0.02), 0, Math.PI * 2);
  ctx.fill();

  return { phoneW, phoneH };
}

function drawQrCard(
  ctx: CanvasRenderingContext2D,
  qrImg: HTMLImageElement,
  x: number,
  y: number,
  size: number,
  isDark: boolean,
  pal: SlidePalette
) {
  ctx.save();
  ctx.shadowColor = isDark ? 'rgba(0,0,0,0.48)' : 'rgba(24,18,54,0.14)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 14;
  drawRoundedRectPath(ctx, x, y, size, size, 28);
  ctx.fillStyle = pal.qrBg;
  ctx.fill();
  ctx.restore();

  drawRoundedRectPath(ctx, x, y, size, size, 28);
  ctx.strokeStyle = pal.qrBorder;
  ctx.lineWidth = 3;
  ctx.stroke();

  const bOff = 14;
  const bLen = 40;
  const bRad = 16;
  ctx.strokeStyle = pal.gold;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  const corners: Array<[number, number, number, number]> = [
    [x - bOff, y - bOff, 1, 1],
    [x + size + bOff, y - bOff, -1, 1],
    [x - bOff, y + size + bOff, 1, -1],
    [x + size + bOff, y + size + bOff, -1, -1],
  ];
  for (const [cx, cy, dx, dy] of corners) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + dy * bLen);
    ctx.lineTo(cx, cy + dy * bRad);
    ctx.quadraticCurveTo(cx, cy, cx + dx * bRad, cy);
    ctx.lineTo(cx + dx * bLen, cy);
    ctx.stroke();
  }

  const pad = Math.round(size * 0.032);
  ctx.drawImage(qrImg, x + pad, y + pad, size - pad * 2, size - pad * 2);
}

/**
 * Exports any slide of the 16:9 presentation deck as a razor-sharp Full-HD 1920 × 1080 PNG
 * ready for PowerPoint, Google Slides, or Masjid TV Presentation Mode.
 */
async function renderSlideToCanvas(
  slideIndex: number,
  text: PosterTextConfig,
  theme: PosterThemeMode
): Promise<HTMLCanvasElement> {
  if (typeof document !== 'undefined' && document.fonts?.ready) {
    await document.fonts.ready;
  }

  const W = 1920;
  const H = 1080;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable');

  const isDark = theme === 'emerald';
  const pal = getSlidePalette(theme);
  const fontHi = "'Noto Sans Devanagari', sans-serif";
  const fontAr = "'Amiri', serif";

  drawSlideChrome(ctx, W, H, pal);

  const [logoImg, qrImg, phoneImg] = await Promise.all([
    loadImage(POSTER_LOGO_IMAGE_SRC).catch(() => null),
    loadImage(POSTER_QR_IMAGE_SRC),
    loadImage(POSTER_PHONE_PREVIEW_SRC).catch(() => null),
  ]);

  // Helper for compact header lockup
  const drawCompactLockup = (cx: number, cy: number, logoSize: number, align: 'left' | 'center' = 'left') => {
    const locLine = [text.masjidLocation, text.masjidRegion].filter(Boolean).join(' · ');
    if (align === 'left') {
      if (logoImg) {
        ctx.save();
        ctx.beginPath();
        ctx.arc(cx + logoSize / 2, cy, logoSize / 2 + 4, 0, Math.PI * 2);
        ctx.fillStyle = '#FFFFFF';
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = pal.gold;
        ctx.stroke();
        ctx.restore();

        ctx.save();
        ctx.beginPath();
        ctx.arc(cx + logoSize / 2, cy, logoSize / 2 - 2, 0, Math.PI * 2);
        ctx.clip();
        const r = Math.min((logoSize - 12) / logoImg.width, (logoSize - 12) / logoImg.height);
        ctx.drawImage(
          logoImg,
          cx + (logoSize - logoImg.width * r) / 2,
          cy - (logoImg.height * r) / 2,
          logoImg.width * r,
          logoImg.height * r
        );
        ctx.restore();
      }
      const tx = cx + (logoImg ? logoSize + 24 : 0);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pal.accent;
      ctx.font = `800 42px ${fontHi}`;
      ctx.fillText(text.masjidName, tx, cy - 16);
      ctx.fillStyle = pal.muted;
      ctx.font = `600 22px ${fontHi}`;
      ctx.fillText(locLine, tx, cy + 26);
    }
  };

  if (slideIndex === 0) {
    // SLIDE 1: Complete 16:9 Showcase
    drawCompactLockup(98, 134, 86, 'left');

    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 46px ${fontAr}`;
    ctx.fillText('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', W - 98, 132);

    ctx.strokeStyle = pal.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(98, 206);
    ctx.lineTo(W - 98, 206);
    ctx.stroke();

    // Left column: headline + 3 mini steps
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 24px ${fontHi}`;
    ctx.fillText(text.kicker, 98, 294);

    ctx.fillStyle = pal.heading;
    ctx.font = `900 47px ${fontHi}`;
    ctx.fillText(text.headlineLine1, 98, 380);
    ctx.fillStyle = pal.accent;
    ctx.fillText(text.headlineLine2, 98, 450);

    ctx.fillStyle = pal.body;
    ctx.font = `500 25px ${fontHi}`;
    const subLines = wrapCanvasText(ctx, text.subheadline, 635);
    let sy = 532;
    for (const line of subLines.slice(0, 3)) {
      ctx.fillText(line, 98, sy);
      sy += 39;
    }

    ctx.strokeStyle = pal.divider;
    ctx.beginPath();
    ctx.moveTo(98, 678);
    ctx.lineTo(728, 678);
    ctx.stroke();

    INSTALL_STEPS.forEach((step, idx) => {
      const sx = 98 + idx * 214;
      ctx.fillStyle = pal.gold;
      ctx.font = `800 24px ${fontHi}`;
      ctx.fillText(`${step.num}.`, sx, 732);
      ctx.fillStyle = pal.heading;
      ctx.font = `800 26px ${fontHi}`;
      ctx.fillText(step.title, sx, 776);
    });

    // Center column: Real smartphone preview
    const phone = drawPhoneMockup(ctx, phoneImg, 842, 246, 282, isDark, pal);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accent;
    ctx.font = `700 22px ${fontHi}`;
    ctx.fillText('ऐप का वास्तविक होम स्क्रीन', 842 + phone.phoneW / 2, 246 + phone.phoneH + 34);

    // Right column: QR mat + scan callout
    drawQrCard(ctx, qrImg, 1300, 272, 460, isDark, pal);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.heading;
    ctx.font = `900 36px ${fontHi}`;
    ctx.fillText('QR कोड स्कैन करें', 1530, 786);
    ctx.fillStyle = pal.accent;
    ctx.font = `800 30px ${fontHi}`;
    ctx.fillText('और ऐप डाउनलोड करें', 1530, 834);
    ctx.fillStyle = pal.muted;
    ctx.font = `600 21px ${fontHi}`;
    ctx.fillText('सीधा सुरक्षित Android (.APK) · कोई साइन-इन ज़रूरी नहीं', 1530, 880);

    drawSlideFooterBand(ctx, W, H, pal, text, fontHi);
  } else if (slideIndex === 1) {
    // SLIDE 2: App Interface & Features
    drawCompactLockup(98, 126, 76, 'left');
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 24px ${fontHi}`;
    ctx.fillText('मुख्य सुविधाएं · 02 / 05', W - 98, 126);

    const phone = drawPhoneMockup(ctx, phoneImg, 160, 210, 310, isDark, pal);
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.accent;
    ctx.font = `700 22px ${fontHi}`;
    ctx.fillText('ऐप का वास्तविक होम स्क्रीन', 160 + phone.phoneW / 2, 210 + phone.phoneH + 30);

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.heading;
    ctx.font = `900 52px ${fontHi}`;
    ctx.fillText('हर ज़रूरी जानकारी, एक ही ऐप में', 680, 270);

    APP_FEATURES.forEach((feat, idx) => {
      const fy = 368 + idx * 134;
      if (idx > 0) {
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(680, fy - 34);
        ctx.lineTo(W - 110, fy - 34);
        ctx.stroke();
      }
      ctx.fillStyle = pal.gold;
      ctx.beginPath();
      ctx.moveTo(698, fy - 12);
      ctx.lineTo(710, fy);
      ctx.lineTo(698, fy + 12);
      ctx.lineTo(686, fy);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = pal.heading;
      ctx.font = `800 34px ${fontHi}`;
      ctx.fillText(feat.title, 738, fy);
      ctx.fillStyle = pal.muted;
      ctx.font = `500 25px ${fontHi}`;
      ctx.fillText(feat.desc, 738, fy + 48);
    });

    drawSlideFooterBand(ctx, W, H, pal, text, fontHi);
  } else if (slideIndex === 2) {
    // SLIDE 3: 3-Step Installation Guide
    drawCompactLockup(98, 126, 76, 'left');
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 24px ${fontHi}`;
    ctx.fillText('इंस्टॉल गाइड · 03 / 05', W - 98, 126);

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.heading;
    ctx.font = `900 54px ${fontHi}`;
    ctx.fillText('सिर्फ़ 3 आसान स्टेप्स में ऐप इंस्टॉल करें', W / 2, 268);

    const cardW = 490;
    const gap = 75;
    const startX = (W - (cardW * 3 + gap * 2)) / 2;
    INSTALL_STEPS.forEach((step, idx) => {
      const cx = startX + idx * (cardW + gap) + cardW / 2;
      if (idx > 0) {
        ctx.strokeStyle = pal.divider;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(startX + idx * (cardW + gap) - gap / 2, 380);
        ctx.lineTo(startX + idx * (cardW + gap) - gap / 2, 740);
        ctx.stroke();
      }
      ctx.fillStyle = pal.gold;
      ctx.font = `900 96px ${fontHi}`;
      ctx.fillText(step.num, cx, 466);

      ctx.fillStyle = pal.accent;
      ctx.font = `800 38px ${fontHi}`;
      ctx.fillText(step.title, cx, 578);

      ctx.fillStyle = pal.body;
      ctx.font = `500 27px ${fontHi}`;
      const lines = wrapCanvasText(ctx, step.desc, cardW - 60);
      let dy = 648;
      for (const line of lines.slice(0, 3)) {
        ctx.fillText(line, cx, dy);
        dy += 44;
      }
    });

    ctx.fillStyle = pal.muted;
    ctx.font = `600 24px ${fontHi}`;
    ctx.fillText('कोई Google साइन-इन ज़रूरी नहीं · सीधा सुरक्षित Android (.APK)', W / 2, 838);

    drawSlideFooterBand(ctx, W, H, pal, text, fontHi);
  } else if (slideIndex === 3) {
    // SLIDE 4: Giant QR Scan Slide (readable from back of Masjid)
    drawCompactLockup(98, 126, 76, 'left');
    ctx.textAlign = 'right';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 24px ${fontHi}`;
    ctx.fillText('डाउनलोड QR · 04 / 05', W - 98, 126);

    drawQrCard(ctx, qrImg, 180, 224, 620, isDark, pal);

    ctx.textAlign = 'left';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 28px ${fontHi}`;
    ctx.fillText('निःशुल्क डाउनलोड · कोई साइन-इन नहीं', 930, 356);

    ctx.fillStyle = pal.heading;
    ctx.font = `900 72px ${fontHi}`;
    ctx.fillText('अभी QR कोड', 930, 456);
    ctx.fillStyle = pal.accent;
    ctx.fillText('स्कैन करें', 930, 548);

    ctx.fillStyle = pal.body;
    ctx.font = `600 32px ${fontHi}`;
    ctx.fillText('फ़ोन का कैमरा या Google Lens खोलें', 930, 650);
    ctx.fillText('और कोड को सामने रखें।', 930, 700);

    ctx.fillStyle = pal.muted;
    ctx.font = `600 24px ${fontHi}`;
    ctx.fillText('Android मोबाइल के लिए सुरक्षित .APK डाउनलोड', 930, 780);

    drawSlideFooterBand(ctx, W, H, pal, text, fontHi);
  } else {
    // SLIDE 5: Dedicated Masjid TV Setup & Contact Slide
    ctx.textAlign = 'center';
    ctx.fillStyle = pal.gold;
    ctx.font = `700 54px ${fontAr}`;
    ctx.fillText('بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ', W / 2, 166);

    if (logoImg) {
      const s = 152;
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 318, s / 2 + 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.lineWidth = 4;
      ctx.strokeStyle = pal.gold;
      ctx.stroke();
      ctx.restore();
      ctx.save();
      ctx.beginPath();
      ctx.arc(W / 2, 318, s / 2 - 2, 0, Math.PI * 2);
      ctx.clip();
      const r = Math.min((s - 20) / logoImg.width, (s - 20) / logoImg.height);
      ctx.drawImage(logoImg, W / 2 - (logoImg.width * r) / 2, 318 - (logoImg.height * r) / 2, logoImg.width * r, logoImg.height * r);
      ctx.restore();
    }

    ctx.fillStyle = pal.accent;
    ctx.font = `900 56px ${fontHi}`;
    ctx.fillText(text.masjidName, W / 2, 462);
    ctx.fillStyle = pal.muted;
    ctx.font = `600 26px ${fontHi}`;
    ctx.fillText([text.masjidLocation, text.masjidRegion].filter(Boolean).join(' · '), W / 2, 520);

    ctx.strokeStyle = pal.divider;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 380, 580);
    ctx.lineTo(W / 2 + 380, 580);
    ctx.stroke();

    ctx.fillStyle = pal.heading;
    ctx.font = `800 44px ${fontHi}`;
    ctx.fillText(text.footerLeft, W / 2, 666);

    // Big WhatsApp + Number
    ctx.font = `800 52px ${fontHi}`;
    const ic = 56;
    const gap = 20;
    const tw = ctx.measureText(text.footerRight).width;
    const sx = W / 2 - (ic + gap + tw) / 2;
    drawWhatsAppIcon(ctx, sx, 764 - ic / 2, ic);
    ctx.textAlign = 'left';
    ctx.fillStyle = pal.gold;
    ctx.fillText(text.footerRight, sx + ic + gap, 766);

    const trimmedName = text.attribution.trim();
    if (trimmedName) {
      ctx.textAlign = 'center';
      ctx.fillStyle = pal.body;
      ctx.font = `700 38px ${fontHi}`;
      ctx.fillText(trimmedName, W / 2, 858);
    }

    ctx.textAlign = 'center';
    ctx.fillStyle = pal.muted;
    ctx.font = `600 24px ${fontHi}`;
    ctx.fillText('जज़ाकल्लाह खैर', W / 2, trimmedName ? 954 : 880);
  }

  return canvas;
}

export interface MobileAppSlideDeckProps {
  onBack?: () => void;
  onOpenPoster?: () => void;
  initialTheme?: PosterThemeMode;
  initialText?: PosterTextConfig;
  defaultMasjidRegion?: string;
  embedded?: boolean;
}

export const MobileAppSlideDeck: React.FC<MobileAppSlideDeckProps> = ({
  onBack,
  onOpenPoster,
  initialTheme = 'cream',
  initialText,
  defaultMasjidRegion,
  embedded = false,
}) => {
  const [theme, setTheme] = useState<PosterThemeMode>(initialTheme);
  const [slideIndex, setSlideIndex] = useState(0);
  const [direction, setDirection] = useState<'next' | 'prev'>('next');
  const [isPlaying, setIsPlaying] = useState(true);
  const [durationSec, setDurationSec] = useState<(typeof DURATION_OPTIONS)[number]>(8);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [stageScale, setStageScale] = useState(1);

  const stageHostRef = useRef<HTMLDivElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  const text = useMemo<PosterTextConfig>(
    () => ({
      ...(initialText || DEFAULT_POSTER_TEXT),
      masjidRegion:
        initialText?.masjidRegion || defaultMasjidRegion || DEFAULT_POSTER_TEXT.masjidRegion,
    }),
    [initialText, defaultMasjidRegion]
  );

  const totalSlides = SLIDE_META.length;

  const goToSlide = useCallback(
    (nextIdx: number, dir?: 'next' | 'prev') => {
      const normalized = ((nextIdx % totalSlides) + totalSlides) % totalSlides;
      setDirection(dir ?? (normalized >= slideIndex ? 'next' : 'prev'));
      setSlideIndex(normalized);
    },
    [slideIndex, totalSlides]
  );

  const handleNext = useCallback(() => goToSlide(slideIndex + 1, 'next'), [goToSlide, slideIndex]);
  const handlePrev = useCallback(() => goToSlide(slideIndex - 1, 'prev'), [goToSlide, slideIndex]);

  // Fit exact 1280×720 16:9 stage cleanly inside any viewport
  useEffect(() => {
    const updateScale = () => {
      const host = stageHostRef.current;
      if (!host) return;
      const w = host.clientWidth;
      const h = host.clientHeight;
      if (w <= 0 || h <= 0) return;
      setStageScale(Math.min(w / SLIDE_W, h / SLIDE_H));
    };
    updateScale();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateScale) : null;
    if (ro && stageHostRef.current) ro.observe(stageHostRef.current);
    window.addEventListener('resize', updateScale);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [isFullscreen]);

  // Auto-advance playback timer
  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setTimeout(() => {
      handleNext();
    }, durationSec * 1000);
    return () => window.clearTimeout(timer);
  }, [isPlaying, durationSec, slideIndex, handleNext]);

  // Fullscreen change listener
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const toggleFullscreen = useCallback(async () => {
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (rootRef.current?.requestFullscreen) {
        await rootRef.current.requestFullscreen();
      } else {
        setFeedback('इस ब्राउज़र में फुलस्क्रीन समर्थित नहीं है — कृपया F11 दबाएं।');
        setTimeout(() => setFeedback(null), 3500);
      }
    } catch {
      setFeedback('यहाँ फुलस्क्रीन बंद है — स्लाइड PNG डाउनलोड कर TV पर चला सकते हैं।');
      setTimeout(() => setFeedback(null), 3500);
    }
  }, []);

  // Keyboard shortcuts: Left/Right arrows, Space, F, Escape
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        e.preventDefault();
        handleNext();
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        e.preventDefault();
        handlePrev();
      } else if (e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        setIsPlaying((p) => !p);
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        void toggleFullscreen();
      } else if (e.key === 'Escape' && !document.fullscreenElement && onBack) {
        onBack();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleNext, handlePrev, toggleFullscreen, onBack]);

  const handleDownloadSlidePng = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setFeedback(null);
    try {
      const canvas = await renderSlideToCanvas(slideIndex, text, theme);
      const blob = await canvasToBlob(canvas, 'image/png');
      const slug = SLIDE_META[slideIndex].id;
      triggerBlobDownload(blob, `Jama-Masjid-App-Slide-${slideIndex + 1}-${slug}-${theme}.png`);
      setFeedback(`स्लाइड ${slideIndex + 1} डाउनलोड हो गई (1920×1080 Full HD PNG)`);
      setTimeout(() => setFeedback(null), 4000);
    } catch (err) {
      console.error('Failed to export slide PNG:', err);
      setFeedback('स्लाइड डाउनलोड करने में समस्या आई।');
      setTimeout(() => setFeedback(null), 4000);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      ref={rootRef}
      data-testid="presentation-slide-deck"
      className={`${
        embedded
          ? 'h-[calc(100vh-140px)] min-h-[560px] rounded-2xl border border-stone-800 shadow-2xl'
          : 'min-h-screen h-screen'
      } bg-stone-950 text-stone-100 flex flex-col overflow-hidden select-none`}
      style={{ fontFamily: "'Noto Sans Devanagari', sans-serif" }}
    >
      {/* Top compact toolbar (auto-hidden when fullscreen is active) */}
      {!isFullscreen && (
        <header className="shrink-0 bg-stone-900/95 border-b border-stone-800 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2.5 z-30">
          <div className="flex items-center gap-2.5 min-w-0">
            {onBack && (
              <button
                type="button"
                onClick={onBack}
                data-testid="slides-back-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>वापस</span>
              </button>
            )}
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-stone-100 truncate">
                16:9 प्रेज़ेंटेशन स्लाइड मोड
              </h2>
              <p className="text-[11px] text-stone-400 truncate">
                TV / प्रोजेक्टर के लिए एनिमेटेड स्लाइड शो · 1920×1080 Full HD
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Theme Switcher */}
            <div
              className="flex items-center p-1 rounded-lg bg-stone-950 border border-stone-800"
              role="group"
              aria-label="Slide Theme"
            >
              <button
                type="button"
                onClick={() => setTheme('emerald')}
                data-testid="slides-theme-emerald-btn"
                aria-pressed={theme === 'emerald'}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  theme === 'emerald'
                    ? 'bg-[#0B4A34] text-[#F6E7BD]'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                रॉयल एमराल्ड
              </button>
              <button
                type="button"
                onClick={() => setTheme('cream')}
                data-testid="slides-theme-cream-btn"
                aria-pressed={theme === 'cream'}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  theme === 'cream'
                    ? 'bg-[#FBF8F1] text-[#0B4A34]'
                    : 'text-stone-400 hover:text-stone-200'
                }`}
              >
                क्लासिक क्रीम
              </button>
            </div>

            {/* Duration selector */}
            <div
              className="flex items-center p-1 rounded-lg bg-stone-950 border border-stone-800"
              role="group"
              aria-label="Auto-advance interval"
            >
              {DURATION_OPTIONS.map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setDurationSec(sec)}
                  aria-pressed={durationSec === sec}
                  className={`px-2 py-1 rounded-md text-xs font-semibold tabular-nums transition cursor-pointer whitespace-nowrap shrink-0 ${
                    durationSec === sec
                      ? 'bg-stone-800 text-amber-300'
                      : 'text-stone-400 hover:text-stone-200'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>

            {onOpenPoster && (
              <button
                type="button"
                onClick={onOpenPoster}
                data-testid="slides-open-poster-btn"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
              >
                <FileText className="w-3.5 h-3.5 text-amber-300" />
                <span>12×18 पोस्टर</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleDownloadSlidePng}
              disabled={isExporting}
              data-testid="slides-download-png-btn"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 disabled:opacity-60 text-white text-xs font-bold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>{isExporting ? 'तैयार हो रहा है...' : 'PNG डाउनलोड'}</span>
            </button>

            <button
              type="button"
              onClick={toggleFullscreen}
              data-testid="slides-fullscreen-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#E3B954] hover:bg-amber-400 text-stone-950 text-xs font-extrabold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              <span>फुलस्क्रीन</span>
            </button>
          </div>
        </header>
      )}

      {feedback && (
        <div className="shrink-0 bg-stone-950/95 border-b border-stone-800 px-4 py-1.5 text-center text-xs text-emerald-300 flex items-center justify-center gap-1.5 z-30">
          <Check className="w-3.5 h-3.5 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main 16:9 Scaled Cinema Stage */}
      <div
        ref={stageHostRef}
        className="flex-1 min-h-0 w-full flex items-center justify-center p-2 sm:p-4 relative overflow-hidden"
      >
        <div className="shadow-2xl">
          <AppPromoSlideStage
            slideIndex={slideIndex}
            direction={direction}
            theme={theme}
            text={text}
            scale={stageScale}
            paused={!isPlaying}
            dataTestId="active-presentation-slide"
          />
        </div>
      </div>

      {/* Bottom Playback & Slide Navigator */}
      <footer className="shrink-0 bg-stone-900/95 border-t border-stone-800 relative z-30">
        {/* Smooth compositor-only progress bar across full width */}
        <div className="h-[3px] w-full bg-stone-800 overflow-hidden">
          {isPlaying && (
            <div
              key={`${slideIndex}-${durationSec}-${isPlaying}`}
              className="h-full w-full bg-[#E3B954] masjid-slide-progress-bar"
              style={{ animationDuration: `${durationSec}s` }}
            />
          )}
        </div>

        <div className="max-w-6xl mx-auto px-4 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Prev / Play-Pause / Next */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="पिछली स्लाइड"
              data-testid="slides-prev-btn"
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setIsPlaying((p) => !p)}
              aria-label={isPlaying ? 'स्लाइड शो रोकें' : 'स्लाइड शो चलाएं'}
              data-testid="slides-play-pause-btn"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#E3B954] hover:bg-amber-400 text-stone-950 text-xs font-extrabold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{isPlaying ? 'रोकें' : 'चलाएं'}</span>
            </button>

            <button
              type="button"
              onClick={handleNext}
              aria-label="अगली स्लाइड"
              data-testid="slides-next-btn"
              className="p-2 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 transition cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <span className="ml-1 text-xs font-bold tabular-nums text-stone-300">
              {slideIndex + 1} / {totalSlides}
            </span>
          </div>

          {/* Clickable Slide Selector */}
          <div className="flex items-center gap-1.5 overflow-x-auto" role="tablist" aria-label="Slides">
            {SLIDE_META.map((s, idx) => (
              <button
                key={s.id}
                type="button"
                role="tab"
                aria-selected={slideIndex === idx}
                data-testid={`slides-dot-${idx}`}
                onClick={() => goToSlide(idx)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                  slideIndex === idx
                    ? 'bg-[#0B4A34] text-[#F6E7BD] border border-[#E3B954]/60'
                    : 'bg-stone-950 text-stone-400 border border-stone-800 hover:text-stone-200'
                }`}
              >
                {idx + 1}. {s.label}
              </button>
            ))}
          </div>

          {/* Fullscreen Exit when inside fullscreen */}
          {isFullscreen && (
            <button
              type="button"
              onClick={toggleFullscreen}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-800 hover:bg-stone-700 text-stone-200 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Minimize2 className="w-3.5 h-3.5" />
              <span>बाहर निकलें</span>
            </button>
          )}
        </div>
      </footer>
    </div>
  );
};
