import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Download,
  FileText,
  Link2,
  Share2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import {
  MOBILE_APK_DIRECT_PATH,
  MOBILE_APK_DOWNLOAD_FILENAME,
  buildMobileApkWhatsAppShareUrl,
  buildPermanentMobileApkUrl,
  resolveShareableHttpsOrigin,
  shouldUseNativeDirectApkDownload,
  type MobileApkMetadata,
} from '../utils/mobileApkDownload';
import { MOBILE_APK_VERSION_CODE } from '../utils/mobileApkPatcher';

export interface MobileApkDirectDownloadCardProps {
  masjidName?: string;
  downloadingApk?: string | null;
  onIframeFallbackDownload?: (
    e: React.MouseEvent<HTMLAnchorElement>,
    url: string,
    filename: string
  ) => void;
  onOpenPoster?: () => void;
}

export const MobileApkDirectDownloadCard: React.FC<MobileApkDirectDownloadCardProps> = ({
  masjidName = 'MasjidTV',
  downloadingApk = null,
  onIframeFallbackDownload,
  onOpenPoster,
}) => {
  const [apkInfo, setApkInfo] = useState<MobileApkMetadata | null>(null);
  const [copied, setCopied] = useState(false);
  const [downloadStartedNotice, setDownloadStartedNotice] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/mobile-apk/info', { cache: 'no-store' })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (active && data && data.ok) {
          setApkInfo(data as MobileApkMetadata);
        }
      })
      .catch(() => {
        // Keep clean static fallback metadata if offline
      });
    return () => {
      active = false;
    };
  }, []);

  const permanentHttpsUrl = useMemo(() => {
    const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
    const shareOrigin = resolveShareableHttpsOrigin(currentOrigin);
    return buildPermanentMobileApkUrl(shareOrigin);
  }, []);

  const versionCode = apkInfo?.versionCode ?? MOBILE_APK_VERSION_CODE;
  const sizeLabel = apkInfo?.sizeLabel ?? '7.1 MB';
  const shaShort = apkInfo?.sha256 ? apkInfo.sha256.slice(0, 12) : null;
  const isDownloading = downloadingApk === MOBILE_APK_DOWNLOAD_FILENAME;
  const whatsappShareUrl = useMemo(
    () => buildMobileApkWhatsAppShareUrl(permanentHttpsUrl, masjidName),
    [permanentHttpsUrl, masjidName]
  );

  const handleDirectClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (shouldUseNativeDirectApkDownload()) {
      // Let Android & standard browsers trigger immediate native download + standard browser confirmation pop-up
      setDownloadStartedNotice(true);
      setTimeout(() => setDownloadStartedNotice(false), 5000);
      return;
    }
    // Inside desktop cross-origin preview iframe, use verified fetch+Blob fallback
    if (onIframeFallbackDownload) {
      onIframeFallbackDownload(e, MOBILE_APK_DIRECT_PATH, MOBILE_APK_DOWNLOAD_FILENAME);
    }
  };

  const handleCopyLink = async () => {
    let copiedOk = false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(permanentHttpsUrl);
        copiedOk = true;
      }
    } catch {
      // Fall back to execCommand below for restricted/in-app Android browsers
    }
    if (!copiedOk) {
      try {
        const input = document.createElement('input');
        input.value = permanentHttpsUrl;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.focus();
        input.select();
        copiedOk = document.execCommand('copy');
        document.body.removeChild(input);
      } catch {
        copiedOk = false;
      }
    }
    if (copiedOk) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  return (
    <section
      aria-labelledby="mobile-direct-apk-heading"
      data-testid="mobile-apk-direct-card"
      className="bg-gradient-to-br from-[#052e23] via-slate-900 to-slate-950 border border-emerald-400/45 rounded-2xl p-6 sm:p-8 shadow-2xl space-y-6"
    >
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <div className="inline-flex flex-wrap items-center gap-2 text-xs font-bold text-emerald-300">
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>Direct One-Click Android Download</span>
            <span className="text-slate-500">•</span>
            <span>V1 + V2 Signed</span>
            <span className="text-slate-500">•</span>
            <span data-testid="mobile-apk-meta-label">
              v{versionCode} ({sizeLabel})
            </span>
          </div>

          <h2
            id="mobile-direct-apk-heading"
            className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight flex items-start gap-2.5"
          >
            <Smartphone className="w-7 h-7 text-emerald-400 shrink-0 mt-1" />
            <span>MasjidTV Mobile App — Direct APK Download</span>
          </h2>

          <p className="text-sm text-slate-300 leading-relaxed">
            Tap the button below on any Android phone to start downloading{' '}
            <code className="text-emerald-300 font-semibold">{MOBILE_APK_DOWNLOAD_FILENAME}</code>{' '}
            immediately—no redirect, no extra webpage. Confirm the browser download prompt and tap{' '}
            <strong className="text-white">Open</strong> to install.
          </p>
        </div>

        <div className="flex flex-col gap-2 w-full lg:w-auto shrink-0">
          <a
            href={MOBILE_APK_DIRECT_PATH}
            download={MOBILE_APK_DOWNLOAD_FILENAME}
            data-testid="mobile-apk-direct-download-btn"
            onClick={handleDirectClick}
            className="flex items-center justify-center gap-2.5 px-6 py-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 active:scale-[0.99] text-slate-950 font-black text-base shadow-xl shadow-emerald-500/25 transition whitespace-nowrap"
          >
            <Download className="w-5 h-5 stroke-[2.5]" />
            <span>
              {isDownloading
                ? `Downloading (${sizeLabel})...`
                : `Download Mobile APK (${sizeLabel})`}
            </span>
          </a>

          {downloadStartedNotice && (
            <p
              role="status"
              data-testid="mobile-apk-download-status"
              className="text-xs text-emerald-300 font-medium text-center"
            >
              Download started — confirm your browser prompt, then tap Open to install.
            </p>
          )}
        </div>
      </div>

      {/* Permanent HTTPS Direct Link Sharing Bar */}
      <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
            <Link2 className="w-4 h-4 shrink-0" />
            <span>Permanent HTTPS Direct Download Link (Always Latest Version)</span>
          </div>
          {shaShort && (
            <span className="text-[11px] font-mono text-slate-400">
              SHA-256: {shaShort}…
            </span>
          )}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <input
            type="text"
            readOnly
            aria-label="Permanent Mobile APK download URL"
            data-testid="mobile-apk-permanent-url-input"
            value={permanentHttpsUrl}
            onFocus={(e) => e.currentTarget.select()}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg bg-slate-900 border border-slate-700 text-emerald-200 font-mono text-xs sm:text-sm focus:outline-none focus:border-emerald-400"
          />

          <button
            type="button"
            data-testid="mobile-apk-copy-link-btn"
            onClick={handleCopyLink}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-white font-bold text-xs transition cursor-pointer shrink-0"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-emerald-400" />
                <span className="text-emerald-300">Link Copied</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-slate-300" />
                <span>Copy Direct Link</span>
              </>
            )}
          </button>

          <a
            href={whatsappShareUrl}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="mobile-apk-whatsapp-share-link"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-emerald-950 hover:bg-emerald-900 border border-emerald-500/40 text-emerald-200 font-bold text-xs transition shrink-0"
          >
            <Share2 className="w-4 h-4 text-emerald-400" />
            <span>Share on WhatsApp</span>
          </a>

          {onOpenPoster && (
            <button
              type="button"
              data-testid="mobile-apk-open-poster-btn"
              onClick={onOpenPoster}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/45 text-amber-200 font-bold text-xs transition cursor-pointer shrink-0 whitespace-nowrap"
            >
              <FileText className="w-4 h-4 text-amber-300" />
              <span>12×18 हिंदी पोस्टर</span>
            </button>
          )}
        </div>

        <p className="text-xs text-slate-400 leading-relaxed">
          Share this single link anywhere—whenever a new Mobile APK release is published, the updated
          file is automatically served at this exact same permanent URL without changing the link.
          {typeof window !== 'undefined' && /^ais-(dev|pre)-/i.test(window.location.hostname) && (
            <>
              {' '}
              <span className="text-amber-300 font-medium">
                For public one-click phone downloads without AI Studio login/cookie redirects, deploy this app to Cloud Run (top-right Deploy button) and share its public <code>/MasjidMobile-Alerts.apk</code> URL.
              </span>
            </>
          )}
        </p>
      </div>

      {/* Simple 3-step Android phone install strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
        <div className="flex items-start gap-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-white">1. Tap the Direct Link</div>
            <p className="text-slate-400 mt-0.5">
              Works in Chrome, Samsung Internet, Firefox, Edge, Brave, and WhatsApp links.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-white">2. Confirm Browser Prompt</div>
            <p className="text-slate-400 mt-0.5">
              If Android shows a standard APK confirmation pop-up, tap Download anyway.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-2.5 bg-slate-950/60 border border-slate-800/80 rounded-xl p-3">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-white">3. Tap Open to Install</div>
            <p className="text-slate-400 mt-0.5">
              Compatible with Android 5.0–15 with live prayer alerts and masjid sync built in.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};
