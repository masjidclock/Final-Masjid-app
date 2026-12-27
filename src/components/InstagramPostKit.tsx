import React, { useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Download,
  Copy,
  Check,
  Heart,
  MessageCircle,
  Send,
  Bookmark,
  FileText,
  Layers,
  Smartphone,
  Film,
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
} from 'lucide-react';
import {
  INSTAGRAM_CAROUSEL_SLIDES,
  INSTAGRAM_STORY_ASSET,
  INSTAGRAM_CAPTION_PRESETS,
  INSTAGRAM_KIT_ZIP_FILENAME,
  INSTAGRAM_CAPTIONS_FILENAME,
  INSTAGRAM_REEL_VIDEO_META,
  INSTAGRAM_REEL_CHAPTERS,
  findActiveReelChapter,
  buildFullInstagramCaption,
  getInstagramAssetUrl,
  getInstagramAssetDownloadUrl,
  type InstagramCaptionLanguage,
  type InstagramReelChapter,
} from '../utils/instagramPostKit';
import { formatClockMMSS } from '../utils/explainerScript';

type PreviewFormat = 'reel' | 'carousel' | 'story';

export const InstagramPostKit: React.FC = () => {
  const [format, setFormat] = useState<PreviewFormat>('reel');
  const [slideIndex, setSlideIndex] = useState<number>(0);
  const [captionLang, setCaptionLang] = useState<InstagramCaptionLanguage>('hindi');
  const [copiedCaption, setCopiedCaption] = useState<boolean>(false);
  const [copiedTagsOnly, setCopiedTagsOnly] = useState<boolean>(false);

  // Reel video playback state
  const reelVideoRef = useRef<HTMLVideoElement | null>(null);
  const [reelPlaying, setReelPlaying] = useState<boolean>(false);
  const [reelMuted, setReelMuted] = useState<boolean>(false);
  const [reelTime, setReelTime] = useState<number>(0);
  const [reelDuration, setReelDuration] = useState<number>(INSTAGRAM_REEL_VIDEO_META.durationSec);

  const activeSlide = INSTAGRAM_CAROUSEL_SLIDES[slideIndex] || INSTAGRAM_CAROUSEL_SLIDES[0];
  const displayedImageAsset = format === 'carousel' ? activeSlide : INSTAGRAM_STORY_ASSET;

  const activePreset = useMemo(
    () => INSTAGRAM_CAPTION_PRESETS.find((p) => p.id === captionLang) || INSTAGRAM_CAPTION_PRESETS[0],
    [captionLang]
  );

  const activeReelChapter = useMemo(
    () => findActiveReelChapter(INSTAGRAM_REEL_CHAPTERS, reelTime),
    [reelTime]
  );

  const handlePrevSlide = () => {
    setSlideIndex((prev) => (prev === 0 ? INSTAGRAM_CAROUSEL_SLIDES.length - 1 : prev - 1));
  };

  const handleNextSlide = () => {
    setSlideIndex((prev) => (prev === INSTAGRAM_CAROUSEL_SLIDES.length - 1 ? 0 : prev + 1));
  };

  const handleToggleReelPlay = () => {
    const vid = reelVideoRef.current;
    if (!vid) return;
    if (vid.paused) {
      void vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  const handleToggleReelMute = () => {
    const vid = reelVideoRef.current;
    if (!vid) return;
    vid.muted = !vid.muted;
    setReelMuted(vid.muted);
  };

  const handleRestartReel = () => {
    const vid = reelVideoRef.current;
    if (!vid) return;
    vid.currentTime = 0;
    setReelTime(0);
    void vid.play().catch(() => {});
  };

  const handleSeekReelChapter = (chapter: InstagramReelChapter) => {
    setFormat('reel');
    const vid = reelVideoRef.current;
    if (!vid) return;
    const target = chapter.startSec === 0 ? 0 : Math.min(chapter.endSec - 0.5, chapter.startSec + 0.35);
    vid.currentTime = target;
    setReelTime(target);
    void vid.play().catch(() => {});
  };

  const handleCopyFullCaption = async () => {
    const text = buildFullInstagramCaption(activePreset);
    try {
      await navigator.clipboard.writeText(text);
      setCopiedCaption(true);
      setTimeout(() => setCopiedCaption(false), 2400);
    } catch {
      setCopiedCaption(false);
    }
  };

  const handleCopyHashtags = async () => {
    try {
      await navigator.clipboard.writeText(activePreset.hashtags.join(' '));
      setCopiedTagsOnly(true);
      setTimeout(() => setCopiedTagsOnly(false), 2200);
    } catch {
      setCopiedTagsOnly(false);
    }
  };

  const reelProgressPct = reelDuration > 0 ? Math.min(100, (reelTime / reelDuration) * 100) : 0;

  return (
    <div className="space-y-8" data-testid="instagram-post-kit">
      {/* Editorial Header & Primary Download Actions */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 border-b border-slate-800/80 pb-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="flex flex-wrap items-center gap-2 text-xs text-amber-300/90 font-medium">
            <span>Instagram Reel Video (9:16 · 1:14 · 30 fps)</span>
            <span aria-hidden="true">·</span>
            <span>6 Carousel Slides (4:5)</span>
            <span aria-hidden="true">·</span>
            <span>1 Story Poster</span>
            <span aria-hidden="true">·</span>
            <span>Hindi / Hinglish / English</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-white [text-wrap:balance]">
            MasjidTV — Instagram Reel Video, Carousel &amp; Story Kit
          </h2>
          <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
            इंस्टाग्राम रील और पोस्ट के लिए खास तैयार 9:16 हिंदी एक्सप्लेनर वीडियो (वॉइसओवर व सबटाइटल्स के साथ), 6-स्लाइड कैरोसेल और स्टोरी पोस्टर — सीधे डाउनलोड करें और अपनी मस्जिद व कम्युनिटी पेज पर शेयर करें।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <a
            href={getInstagramAssetDownloadUrl(INSTAGRAM_REEL_VIDEO_META.filename)}
            download={INSTAGRAM_REEL_VIDEO_META.filename}
            data-testid="download-instagram-reel-mp4"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#E8B949] hover:bg-amber-400 text-slate-950 font-bold text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Download className="w-4 h-4 stroke-[2.25]" />
            <span>Download Reel Video (MP4)</span>
          </a>

          <a
            href={getInstagramAssetDownloadUrl(INSTAGRAM_KIT_ZIP_FILENAME)}
            download={INSTAGRAM_KIT_ZIP_FILENAME}
            data-testid="download-instagram-zip"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 font-medium text-sm transition-colors whitespace-nowrap shrink-0"
          >
            <Layers className="w-4 h-4 text-emerald-400" />
            <span>Download Slides Kit (.zip)</span>
          </a>
        </div>
      </section>

      {/* Main Split Studio: Authentic Instagram Preview (Left) + Captions & Chapters/Slides (Right) */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Column: Authentic Instagram Reel / Carousel / Story Preview */}
        <div className="lg:col-span-6 space-y-5">
          {/* Format Toggle */}
          <div className="inline-flex flex-wrap items-center p-1 rounded-lg bg-slate-900 border border-slate-800 gap-1">
            <button
              type="button"
              data-testid="ig-format-reel"
              onClick={() => setFormat('reel')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                format === 'reel'
                  ? 'bg-emerald-900/90 text-white border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Film className="w-3.5 h-3.5 text-[#E8B949]" />
              <span>Reel Video (9:16)</span>
            </button>
            <button
              type="button"
              data-testid="ig-format-carousel"
              onClick={() => setFormat('carousel')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                format === 'carousel'
                  ? 'bg-emerald-900/90 text-white border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Layers className="w-3.5 h-3.5 text-[#E8B949]" />
              <span>Carousel (6 Slides)</span>
            </button>
            <button
              type="button"
              data-testid="ig-format-story"
              onClick={() => setFormat('story')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                format === 'story'
                  ? 'bg-emerald-900/90 text-white border border-emerald-500/40'
                  : 'text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-[#E8B949]" />
              <span>Story (9:16)</span>
            </button>
          </div>

          {/* Instagram Preview Card */}
          <div className="rounded-xl overflow-hidden bg-slate-950 border border-slate-800 shadow-2xl max-w-[460px] mx-auto lg:mx-0">
            {/* Mockup Profile Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-800/80">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
                  alt="MasjidTV emblem"
                  className="w-8 h-8 rounded-full border border-[#E8B949]/70 bg-[#03170F] object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white truncate">masjidtv.official</div>
                  <div className="text-[11px] text-slate-400 truncate">Technology for the Ummah · 100% Free</div>
                </div>
              </div>
              <span className="text-[11px] font-mono tabular-nums text-amber-300/90 shrink-0">
                {format === 'reel'
                  ? `9:16 Reel · ${formatClockMMSS(reelDuration)}`
                  : format === 'carousel'
                    ? `${slideIndex + 1} / ${INSTAGRAM_CAROUSEL_SLIDES.length}`
                    : '9:16 Story'}
              </span>
            </div>

            {format === 'reel' ? (
              <>
                {/* 9:16 Vertical Instagram Reel Video Player */}
                <div className="relative bg-[#02120C] aspect-[9/16] max-h-[650px] mx-auto">
                  <video
                    ref={reelVideoRef}
                    data-testid="ig-reel-video-player"
                    poster={getInstagramAssetUrl(INSTAGRAM_REEL_VIDEO_META.posterFilename)}
                    controls
                    playsInline
                    preload="auto"
                    className="w-full h-full object-contain bg-[#02120C]"
                    onPlay={() => setReelPlaying(true)}
                    onPause={() => setReelPlaying(false)}
                    onEnded={() => setReelPlaying(false)}
                    onLoadedMetadata={(e) => {
                      const d = e.currentTarget.duration;
                      if (Number.isFinite(d) && d > 0) setReelDuration(d);
                    }}
                    onTimeUpdate={(e) => setReelTime(e.currentTarget.currentTime)}
                  >
                    <source src={getInstagramAssetUrl(INSTAGRAM_REEL_VIDEO_META.filename)} type="video/mp4" />
                    <track
                      kind="subtitles"
                      src={getInstagramAssetUrl(INSTAGRAM_REEL_VIDEO_META.vttFilename)}
                      srcLang="hi"
                      label="Hindi (हिन्दी)"
                    />
                  </video>
                </div>

                {/* Reel Quick Control Strip */}
                <div className="px-4 py-3 bg-slate-950/90 border-t border-slate-800/80 space-y-2.5">
                  <div className="relative h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-emerald-500 to-[#E8B949] transition-[width] duration-150"
                      style={{ width: `${reelProgressPct}%` }}
                    />
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleToggleReelPlay}
                        aria-label={reelPlaying ? 'Pause Instagram Reel' : 'Play Instagram Reel'}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer"
                      >
                        {reelPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                        <span>{reelPlaying ? 'Pause' : 'Play Reel'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={handleRestartReel}
                        aria-label="Restart Instagram Reel"
                        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        <RotateCcw className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={handleToggleReelMute}
                        aria-label={reelMuted ? 'Unmute Reel' : 'Mute Reel'}
                        className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
                      >
                        {reelMuted ? <VolumeX className="w-4 h-4 text-amber-400" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-slate-400">
                      {formatClockMMSS(reelTime)} / {formatClockMMSS(reelDuration)}
                    </span>
                  </div>
                </div>

                {/* Direct Download Footer for Reel MP4 + SRT */}
                <div className="px-4 py-3 bg-slate-900/70 border-t border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">
                      {INSTAGRAM_REEL_VIDEO_META.titleHindi}
                    </div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {INSTAGRAM_REEL_VIDEO_META.aspectLabel}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <a
                      href={getInstagramAssetDownloadUrl(INSTAGRAM_REEL_VIDEO_META.srtFilename)}
                      download={INSTAGRAM_REEL_VIDEO_META.srtFilename}
                      data-testid="download-reel-srt"
                      className="inline-flex items-center gap-1 px-2.5 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
                    >
                      <FileText className="w-3.5 h-3.5 text-emerald-400" />
                      <span>SRT</span>
                    </a>
                    <a
                      href={getInstagramAssetDownloadUrl(INSTAGRAM_REEL_VIDEO_META.filename)}
                      download={INSTAGRAM_REEL_VIDEO_META.filename}
                      data-testid="download-current-ig-reel"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>MP4</span>
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <>
                {/* Graphic Canvas Preview (Carousel or Story) */}
                <div
                  className={`relative bg-[#02120C] select-none ${
                    format === 'carousel' ? 'aspect-[4/5]' : 'aspect-[9/16] max-h-[640px] mx-auto'
                  }`}
                >
                  <img
                    key={displayedImageAsset.filename}
                    src={getInstagramAssetUrl(displayedImageAsset.filename)}
                    alt={displayedImageAsset.altText}
                    data-testid="ig-active-preview-image"
                    className="w-full h-full object-contain block"
                  />

                  {format === 'carousel' && (
                    <>
                      <button
                        type="button"
                        data-testid="ig-slide-prev"
                        onClick={handlePrevSlide}
                        aria-label="Previous Instagram slide"
                        className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-slate-700/80 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>
                      <button
                        type="button"
                        data-testid="ig-slide-next"
                        onClick={handleNextSlide}
                        aria-label="Next Instagram slide"
                        className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-slate-950/75 hover:bg-slate-900 text-white border border-slate-700/80 flex items-center justify-center transition-colors cursor-pointer"
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>
                    </>
                  )}
                </div>

                {/* Instagram Action Strip & Slide Dots */}
                {format === 'carousel' && (
                  <div className="px-4 py-3 space-y-2.5 border-t border-slate-800/80">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4 text-slate-300">
                        <Heart className="w-5 h-5 text-slate-300" aria-hidden="true" />
                        <MessageCircle className="w-5 h-5 text-slate-300" aria-hidden="true" />
                        <Send className="w-5 h-5 text-slate-300" aria-hidden="true" />
                      </div>

                      <div className="flex items-center gap-1.5" role="tablist" aria-label="Carousel slide indicators">
                        {INSTAGRAM_CAROUSEL_SLIDES.map((s, idx) => (
                          <button
                            key={s.id}
                            type="button"
                            role="tab"
                            aria-selected={idx === slideIndex}
                            aria-label={`Go to slide ${s.slideNumber}`}
                            onClick={() => setSlideIndex(idx)}
                            className={`h-1.5 rounded-full transition-all cursor-pointer ${
                              idx === slideIndex ? 'w-5 bg-[#E8B949]' : 'w-1.5 bg-slate-600 hover:bg-slate-400'
                            }`}
                          />
                        ))}
                      </div>

                      <Bookmark className="w-5 h-5 text-slate-300" aria-hidden="true" />
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed line-clamp-2">
                      <span className="font-bold text-white mr-1.5">masjidtv.official</span>
                      <span>{activePreset.headline}</span>
                    </p>
                  </div>
                )}

                {/* Direct Download Footer for Currently Previewed Graphic */}
                <div className="px-4 py-3 bg-slate-900/70 border-t border-slate-800/80 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-semibold text-white truncate">{displayedImageAsset.titleHindi}</div>
                    <div className="text-[11px] text-slate-400 truncate">
                      {displayedImageAsset.aspectLabel} · {displayedImageAsset.filename}
                    </div>
                  </div>
                  <a
                    href={getInstagramAssetDownloadUrl(displayedImageAsset.filename)}
                    download={displayedImageAsset.filename}
                    data-testid="download-current-ig-png"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </a>
                </div>
              </>
            )}
          </div>

          {/* 6-Slide Quick Thumbnail Strip (Carousel mode) */}
          {format === 'carousel' && (
            <div className="max-w-[460px] mx-auto lg:mx-0 space-y-2">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>All 6 Carousel Slides (tap to inspect)</span>
                <span className="tabular-nums text-slate-500">1080 × 1350 PNG</span>
              </div>
              <div className="grid grid-cols-6 gap-2">
                {INSTAGRAM_CAROUSEL_SLIDES.map((s, idx) => {
                  const isSelected = idx === slideIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      data-testid={`ig-thumb-${s.slideNumber}`}
                      onClick={() => setSlideIndex(idx)}
                      className={`group relative aspect-[4/5] rounded-md overflow-hidden border transition-all cursor-pointer ${
                        isSelected
                          ? 'border-[#E8B949] ring-1 ring-[#E8B949]/60'
                          : 'border-slate-800 hover:border-slate-600 opacity-75 hover:opacity-100'
                      }`}
                    >
                      <img
                        src={getInstagramAssetUrl(s.filename)}
                        alt={s.titleEnglish}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-slate-950/85 text-[10px] font-mono text-amber-300 leading-none">
                        {s.slideNumber}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Caption Studio + Reel Chapters / Individual Slide Downloads */}
        <div className="lg:col-span-6 space-y-6">
          {/* Caption & Hashtags Composer */}
          <div className="rounded-xl bg-slate-900/70 border border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800/80 pb-4">
              <div>
                <h3 className="text-base font-bold text-white">Ready-to-Paste Instagram Caption</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Works for both your Reel Video and 6-Slide Carousel post.
                </p>
              </div>

              <div className="inline-flex items-center p-1 rounded-lg bg-slate-950 border border-slate-800">
                {INSTAGRAM_CAPTION_PRESETS.map((preset) => {
                  const active = preset.id === captionLang;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      data-testid={`ig-caption-lang-${preset.id}`}
                      onClick={() => setCaptionLang(preset.id)}
                      className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#E8B949] text-slate-950'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div
              data-testid="ig-caption-preview"
              className="rounded-lg bg-slate-950/90 border border-slate-800/90 p-4 text-sm text-slate-200 leading-relaxed whitespace-pre-line max-h-[300px] overflow-y-auto"
            >
              {activePreset.body}
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-amber-300/90">
                  Hashtags ({activePreset.hashtags.length})
                </span>
                <button
                  type="button"
                  onClick={handleCopyHashtags}
                  className="text-xs text-slate-400 hover:text-white transition-colors cursor-pointer"
                >
                  {copiedTagsOnly ? 'Hashtags Copied' : 'Copy Hashtags Only'}
                </button>
              </div>
              <p className="text-xs text-emerald-300/90 leading-relaxed break-words">
                {activePreset.hashtags.join(' ')}
              </p>
            </div>

            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                type="button"
                data-testid="copy-ig-caption-btn"
                onClick={handleCopyFullCaption}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
              >
                {copiedCaption ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                <span>{copiedCaption ? 'Caption & Hashtags Copied' : 'Copy Caption & Hashtags'}</span>
              </button>

              <a
                href={getInstagramAssetDownloadUrl(INSTAGRAM_CAPTIONS_FILENAME)}
                download={INSTAGRAM_CAPTIONS_FILENAME}
                data-testid="download-instagram-captions"
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Captions (.txt)</span>
              </a>
            </div>
          </div>

          {/* Contextual Panel: Reel 7-Scene Chapters when in Reel Mode, or Slide Downloads otherwise */}
          {format === 'reel' ? (
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <h3 className="text-sm font-bold text-white">Reel Video Chapters (7 Scenes)</h3>
                <span className="text-xs font-mono tabular-nums text-slate-400">
                  {formatClockMMSS(reelDuration)} · 30 fps
                </span>
              </div>

              <div className="space-y-1">
                {INSTAGRAM_REEL_CHAPTERS.map((chapter) => {
                  const isCurrent = chapter.id === activeReelChapter.id;
                  return (
                    <button
                      key={chapter.id}
                      type="button"
                      data-testid={`ig-reel-chapter-${chapter.number}`}
                      onClick={() => handleSeekReelChapter(chapter)}
                      className={`w-full text-left px-3 py-2 rounded-lg transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                        isCurrent
                          ? 'bg-emerald-950/90 border border-emerald-500/40 text-white'
                          : 'border border-transparent text-slate-300 hover:bg-slate-800/70 hover:text-white'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">
                          <span className={isCurrent ? 'text-[#E8B949] font-mono mr-2' : 'text-slate-500 font-mono mr-2'}>
                            0{chapter.number}
                          </span>
                          <span>{chapter.titleHindi}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">{chapter.titleEnglish}</div>
                      </div>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                        {formatClockMMSS(chapter.startSec)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl bg-slate-900/60 border border-slate-800 p-5 space-y-3">
              <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
                <h3 className="text-sm font-bold text-white">Slide Sequence &amp; Individual Files</h3>
                <span className="text-xs text-slate-400">7 High-Res PNGs</span>
              </div>

              <div className="divide-y divide-slate-800/70">
                {INSTAGRAM_CAROUSEL_SLIDES.map((slide, idx) => {
                  const isCurrent = format === 'carousel' && slideIndex === idx;
                  return (
                    <div
                      key={slide.id}
                      className={`py-2.5 flex items-center justify-between gap-3 ${
                        isCurrent ? 'text-white' : 'text-slate-300'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setFormat('carousel');
                          setSlideIndex(idx);
                        }}
                        className="text-left min-w-0 flex-1 cursor-pointer group"
                      >
                        <div className="text-xs font-semibold truncate group-hover:text-amber-300 transition-colors">
                          <span className="text-[#E8B949] font-mono mr-2">0{slide.slideNumber}</span>
                          <span>{slide.titleHindi}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">{slide.summaryHindi}</div>
                      </button>

                      <a
                        href={getInstagramAssetDownloadUrl(slide.filename)}
                        download={slide.filename}
                        aria-label={`Download Slide ${slide.slideNumber}`}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0"
                      >
                        <Download className="w-3 h-3 text-emerald-400" />
                        <span>PNG</span>
                      </a>
                    </div>
                  );
                })}

                <div className="pt-3 flex items-center justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => setFormat('story')}
                    className="text-left min-w-0 flex-1 cursor-pointer group"
                  >
                    <div className="text-xs font-semibold text-white truncate group-hover:text-amber-300 transition-colors">
                      <span className="text-[#E8B949] font-mono mr-2">9:16</span>
                      <span>{INSTAGRAM_STORY_ASSET.titleHindi}</span>
                    </div>
                    <div className="text-[11px] text-slate-400 truncate mt-0.5">
                      {INSTAGRAM_STORY_ASSET.summaryHindi}
                    </div>
                  </button>

                  <a
                    href={getInstagramAssetDownloadUrl(INSTAGRAM_STORY_ASSET.filename)}
                    download={INSTAGRAM_STORY_ASSET.filename}
                    aria-label="Download Instagram Story Graphic"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0"
                  >
                    <Download className="w-3 h-3 text-emerald-400" />
                    <span>PNG</span>
                  </a>
                </div>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
