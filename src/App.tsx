import React, { useState, useEffect, useCallback } from 'react';
import {
  loadConfigFromStorage,
  saveConfigToStorage,
  loadLocalTvThemePreference,
  MasjidConfig,
  isValidApkBinaryBuffer,
} from './utils/prayerLogic';
import { reconcileRemoteTvTheme } from './utils/tvThemes';
import {
  DEFAULT_MASJID_ID,
  getActiveMasjidIdFromEnv,
  setActiveMasjidIdInStorage,
  normalizeMasjidId,
} from './utils/multiUserLogic';
import { subscribeToFirestoreMasjidConfig } from './firebase';
import { TvSimulator } from './components/TvSimulator';
import { CodeWalkthrough } from './components/CodeWalkthrough';
import { ConfigEditor } from './components/ConfigEditor';
import { TvBestPractices } from './components/TvBestPractices';
import { MobileSettingsWeb } from './components/MobileSettingsWeb';
import { MasjidWorkspaceModal } from './components/MasjidWorkspaceModal';
import { PresentationStudio } from './components/PresentationStudio';
import { ExplainerVideoHub } from './components/ExplainerVideoHub';
import { BackgroundEffectsDemo } from './components/BackgroundEffectsDemo';
import { ApkAuthHandoffScreen } from './components/ApkAuthHandoffScreen';
import { MobileApkDirectDownloadCard } from './components/MobileApkDirectDownloadCard';
import {
  MobileAppPosterA4,
  type PosterTextConfig,
  type PosterThemeMode,
} from './components/MobileAppPosterA4';
import { MobileAppSlideDeck } from './components/MobileAppSlideDeck';
import {
  MOBILE_APK_DIRECT_PATH,
  MOBILE_APK_DOWNLOAD_FILENAME,
  shouldUseNativeDirectApkDownload,
} from './utils/mobileApkDownload';
import { isValidApkAuthSessionId } from './utils/delegatedAccessLogic';
import {
  Tv,
  FileCode2,
  Sliders,
  BookOpen,
  Download,
  Smartphone,
  CheckCircle2,
  Usb,
  Wifi,
  Terminal,
  Maximize2,
  FolderArchive,
  ShieldCheck,
  Users,
  Presentation,
  Film,
  Sparkles,
  FileText,
} from 'lucide-react';

class TvErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; recoveryCount: number }
> {
  private recoveryTimer: ReturnType<typeof setTimeout> | null = null;
  private stableResetTimer: ReturnType<typeof setTimeout> | null = null;
  private consecutiveErrors: number = 0;

  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, recoveryCount: 0 };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch(error: unknown) {
    this.consecutiveErrors += 1;
    const backoffMs = Math.min(15_000, 500 * Math.pow(2, Math.min(this.consecutiveErrors - 1, 5)));
    console.error(`TV Display auto-recovering from runtime error (attempt ${this.consecutiveErrors}, backoff ${backoffMs}ms):`, error);
    if (this.recoveryTimer) clearTimeout(this.recoveryTimer);
    if (this.stableResetTimer) {
      clearTimeout(this.stableResetTimer);
      this.stableResetTimer = null;
    }
    this.recoveryTimer = setTimeout(() => {
      this.recoveryTimer = null;
      this.setState((prev) => ({ hasError: false, recoveryCount: prev.recoveryCount + 1 }));
      this.stableResetTimer = setTimeout(() => {
        this.consecutiveErrors = 0;
        this.stableResetTimer = null;
      }, 60_000);
    }, backoffMs);
  }

  componentWillUnmount() {
    if (this.recoveryTimer) clearTimeout(this.recoveryTimer);
    if (this.stableResetTimer) clearTimeout(this.stableResetTimer);
  }

  render() {
    if (this.state.hasError) {
      return <div className="min-h-screen bg-[#012313]" />;
    }
    return <React.Fragment key={this.state.recoveryCount}>{this.props.children}</React.Fragment>;
  }
}

export default function App() {
  const [activeMasjidId, setActiveMasjidId] = useState<string>(() => getActiveMasjidIdFromEnv());
  const [activeOwnerId, setActiveOwnerId] = useState<string | null>(() =>
    getActiveMasjidIdFromEnv() === DEFAULT_MASJID_ID ? 'masjid_pin_admin' : null
  );
  const [showWorkspaceModal, setShowWorkspaceModal] = useState<boolean>(false);
  const [gmpQuotaExceeded, setGmpQuotaExceeded] = useState<boolean>(false);
  const [config, setConfig] = useState<MasjidConfig>(() =>
    loadConfigFromStorage(getActiveMasjidIdFromEnv())
  );

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const handleGmpQuotaExceeded = () => {
      setGmpQuotaExceeded(true);
    };
    window.addEventListener('gmp-quota-exceeded', handleGmpQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleGmpQuotaExceeded);
    };
  }, []);

  const gmpQuotaBanner = gmpQuotaExceeded ? (
    <div
      data-testid="gmp-quota-exceeded-banner"
      className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm"
    >
      <span>
        Google Maps Platform quota reached. If you are the app owner, visit{' '}
        <a
          href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
          target="_blank"
          rel="noopener noreferrer"
          className="underline font-semibold text-amber-950 hover:text-amber-800"
        >
          maps developer site
        </a>{' '}
        for instructions to update your account.
      </span>
    </div>
  ) : null;
  const [isStandaloneTv, setIsStandaloneTv] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if ((window as any).__MASJID_FORCE_MOBILE__) return false;
    return (
      Boolean((window as any).__MASJID_TV_APK__) ||
      window.location.search.includes('tv=1')
    );
  });

  const [apkAuthSessionId, setApkAuthSessionId] = useState<string | null>(() => {
    if (typeof window === 'undefined') return null;
    if ((window as any).__MASJID_FORCE_MOBILE__ || (window as any).__MASJID_TV_APK__) return null;
    const raw = new URLSearchParams(window.location.search).get('apkAuth') || '';
    if (isValidApkAuthSessionId(raw)) return raw.trim();
    if (window.location.pathname === '/apk-auth') return '';
    return null;
  });

  const [isStandaloneMobile, setIsStandaloneMobile] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if ((window as any).__MASJID_FORCE_MOBILE__) return true;
    if ((window as any).__MASJID_TV_APK__) return false;
    return (
      window.location.search.includes('mobile=1') ||
      window.location.pathname === '/mobile' ||
      window.location.hash === '#mobile'
    );
  });

  const [isStandalonePoster, setIsStandalonePoster] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if ((window as any).__MASJID_FORCE_MOBILE__ || (window as any).__MASJID_TV_APK__) return false;
    return (
      window.location.search.includes('poster=1') ||
      window.location.pathname === '/poster' ||
      window.location.hash === '#poster'
    );
  });

  const [isStandaloneSlides, setIsStandaloneSlides] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    if ((window as any).__MASJID_FORCE_MOBILE__ || (window as any).__MASJID_TV_APK__) return false;
    return (
      window.location.search.includes('slides=1') ||
      window.location.pathname === '/slides' ||
      window.location.hash === '#slides'
    );
  });

  const [slideHandoff, setSlideHandoff] = useState<{
    theme?: PosterThemeMode;
    text?: PosterTextConfig;
  }>({});

  const [activeTab, setActiveTab] = useState<'simulator' | 'effects-demo' | 'presentation' | 'explainer' | 'mobile' | 'apk' | 'poster' | 'slides' | 'walkthrough' | 'config' | 'guide'>(() => {
    if (typeof window !== 'undefined') {
      const tabParam = new URLSearchParams(window.location.search).get('tab');
      if (tabParam === 'effects-demo' || tabParam === 'demo') return 'effects-demo';
      if (tabParam === 'explainer' || tabParam === 'instagram') return 'explainer';
      if (tabParam === 'apk' || tabParam === 'download') return 'apk';
      if (tabParam === 'poster') return 'poster';
      if (tabParam === 'slides') return 'slides';
    }
    return 'simulator';
  });

  const handleSwitchMasjid = useCallback(
    (params: { masjidId: string; config?: MasjidConfig; ownerId?: string; isNewlyCreated?: boolean }) => {
      const nextId = normalizeMasjidId(params.masjidId);
      setActiveMasjidIdInStorage(nextId);
      setActiveMasjidId(nextId);
      if (params.ownerId) {
        setActiveOwnerId(params.ownerId);
      } else if (nextId === DEFAULT_MASJID_ID) {
        setActiveOwnerId('masjid_pin_admin');
      } else {
        setActiveOwnerId(null);
      }
      if (params.config) {
        saveConfigToStorage(params.config, false, { skipNativeScheduleSync: true, masjidId: nextId });
        setConfig(params.config);
      } else {
        setConfig(loadConfigFromStorage(nextId));
      }
    },
    []
  );

  useEffect(() => {
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      // Prevent transient network/WebAudio promise rejections from crashing Android WebView
      event.preventDefault();
    };
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    return () => window.removeEventListener('unhandledrejection', handleUnhandledRejection);
  }, []);

  useEffect(() => {
    // TvSimulator, MobileSettingsWeb, and PresentationStudio manage their own sync and propagate updates via onConfigChange/onSave
    if (
      isStandaloneTv ||
      isStandaloneMobile ||
      activeTab === 'simulator' ||
      activeTab === 'mobile' ||
      activeTab === 'presentation'
    ) {
      return;
    }
    const unsubscribe = subscribeToFirestoreMasjidConfig((firestoreCfg, rawPayload, meta) => {
      const localPref = loadLocalTvThemePreference(activeMasjidId);
      const ts = Number(rawPayload?.updatedAt) || Date.now();
      const reconciled = reconcileRemoteTvTheme({
        remoteTheme: firestoreCfg.tvTheme,
        remoteOptions: firestoreCfg.tvThemeOptions,
        remoteUpdatedAt: ts,
        previousRemoteTheme: localPref?.baseRemoteTheme ?? null,
        localOverride: localPref,
        canSyncTvToCloud: false,
        remoteHasExplicitTheme: meta?.hasExplicitTvTheme,
      });
      const finalCfg: MasjidConfig = reconciled.keepLocalOverride
        ? {
            ...firestoreCfg,
            tvTheme: reconciled.tvTheme,
            tvThemeOptions: reconciled.tvThemeOptions,
          }
        : firestoreCfg;
      setConfig(finalCfg);
      if (meta?.ownerId) {
        setActiveOwnerId(meta.ownerId);
      }
      saveConfigToStorage(finalCfg, false, { masjidId: activeMasjidId });
    }, activeMasjidId);
    return () => unsubscribe();
  }, [isStandaloneTv, isStandaloneMobile, activeTab, activeMasjidId]);
  const [downloadingApk, setDownloadingApk] = useState<string | null>(null);

  const handleDownloadApk = async (e: React.MouseEvent<HTMLAnchorElement>, url: string, filename: string) => {
    e.preventDefault();
    if (downloadingApk) return;
    setDownloadingApk(filename);
    const encodedName = encodeURIComponent(filename);
    const apiFallbackUrl = `/api/download-apk/${encodedName}?v=55`;
    const directFallbackUrl = `/${encodedName}?v=55`;
    const candidateUrls = Array.from(new Set([url, apiFallbackUrl, directFallbackUrl]));
    try {
      let validBuffer: ArrayBuffer | null = null;
      for (const candidateUrl of candidateUrls) {
        try {
          const response = await fetch(candidateUrl, {
            cache: 'no-store',
            credentials: 'include',
          });
          if (!response.ok) continue;
          const buffer = await response.arrayBuffer();
          // Strictly verify PK\x03\x04 header and >1MB size so a ~5.43 KB HTML fallback page is NEVER saved as .apk
          if (isValidApkBinaryBuffer(buffer)) {
            validBuffer = buffer;
            break;
          }
        } catch {
          // Try next candidate URL
        }
      }

      if (validBuffer) {
        const blob = new Blob([validBuffer], { type: 'application/vnd.android.package-archive' });
        const blobUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = blobUrl;
        a.download = filename;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(blobUrl), 30000);
        return;
      }

      // Direct navigation to dedicated binary API endpoint if fetch was intercepted
      const a = document.createElement('a');
      a.href = apiFallbackUrl;
      a.download = filename;
      a.rel = 'noopener';
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    } finally {
      setDownloadingApk(null);
    }
  };

  // If running inside the Android TV APK or ?tv=1 full-screen mode, render pure TV display wrapped in self-healing error boundary
  if (isStandaloneTv) {
    return (
      <TvErrorBoundary>
        {gmpQuotaBanner}
        <TvSimulator
          config={config}
          masjidId={activeMasjidId}
          ownerId={activeOwnerId}
          onSwitchMasjid={handleSwitchMasjid}
          onConfigChange={(updated) => setConfig(updated)}
          isStandaloneTv={true}
        />
      </TvErrorBoundary>
    );
  }

  // If opened from MasjidMobile-Alerts.apk Chrome handoff (/apk-auth or ?apkAuth=), render focused Google Sign-In immediately with zero splash screen
  if (apkAuthSessionId !== null) {
    const hourNow = new Date().getHours();
    const handoffSkyTheme: 'day' | 'golden' | 'night' =
      hourNow >= 19 || hourNow < 5 ? 'night' : hourNow >= 16 || hourNow < 7 ? 'golden' : 'day';
    return (
      <TvErrorBoundary>
        {gmpQuotaBanner}
        <ApkAuthHandoffScreen
          sessionId={apkAuthSessionId}
          masjidId={activeMasjidId}
          masjidName={config.masjidShort || config.masjid || 'Jama Masjid Kodwatand'}
          logoSrc="data:image/svg+xml;utf8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%20128%20128%22%3E%3Cdefs%3E%3ClinearGradient%20id%3D%22g%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%221%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%230b4a34%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%2304261a%22%2F%3E%3C%2FlinearGradient%3E%3ClinearGradient%20id%3D%22gold%22%20x1%3D%220%22%20y1%3D%220%22%20x2%3D%220%22%20y2%3D%221%22%3E%3Cstop%20offset%3D%220%25%22%20stop-color%3D%22%23f7d358%22%2F%3E%3Cstop%20offset%3D%22100%25%22%20stop-color%3D%22%23d49b1a%22%2F%3E%3C%2FlinearGradient%3E%3C%2Fdefs%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2264%22%20r%3D%2260%22%20fill%3D%22url(%23g)%22%20stroke%3D%22url(%23gold)%22%20stroke-width%3D%224%22%2F%3E%3Cpath%20d%3D%22M64%2026c-3%208-14%2014-14%2026h28c0-12-11-18-14-26z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2262.5%22%20y%3D%2218%22%20width%3D%223%22%20height%3D%229%22%20rx%3D%221.5%22%20fill%3D%22url(%23gold)%22%2F%3E%3Ccircle%20cx%3D%2264%22%20cy%3D%2217%22%20r%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2234%22%20y%3D%2254%22%20width%3D%2260%22%20height%3D%2236%22%20rx%3D%224%22%20fill%3D%22%23f7f2e3%22%2F%3E%3Cpath%20d%3D%22M54%2090V72a10%2010%200%200%201%2020%200v18z%22%20fill%3D%22%230b4a34%22%2F%3E%3Crect%20x%3D%2226%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M31%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2292%22%20y%3D%2242%22%20width%3D%2210%22%20height%3D%2248%22%20rx%3D%222%22%20fill%3D%22url(%23gold)%22%2F%3E%3Cpath%20d%3D%22M97%2032l-5%2010h10z%22%20fill%3D%22url(%23gold)%22%2F%3E%3Crect%20x%3D%2222%22%20y%3D%2290%22%20width%3D%2284%22%20height%3D%226%22%20rx%3D%223%22%20fill%3D%22url(%23gold)%22%2F%3E%3C%2Fsvg%3E"
          skyTheme={handoffSkyTheme}
          onContinueToWeb={() => {
            setApkAuthSessionId(null);
            setIsStandaloneMobile(true);
            try {
              window.history.replaceState({}, document.title, '/?mobile=1');
            } catch {
              // ignore history API errors
            }
          }}
        />
      </TvErrorBoundary>
    );
  }

  // If opened on phone with ?mobile=1 or /mobile, render ONLY the Mobile Settings Website
  if (isStandaloneMobile) {
    return (
      <TvErrorBoundary>
        {gmpQuotaBanner}
        <MobileSettingsWeb
          config={config}
          masjidId={activeMasjidId}
          ownerId={activeOwnerId}
          onSwitchMasjid={handleSwitchMasjid}
          onSave={(updated) => setConfig(updated)}
          isStandaloneMobile={true}
          onExitStandalone={() => setIsStandaloneMobile(false)}
        />
      </TvErrorBoundary>
    );
  }

  // If opened on /slides or ?slides=1, render full-viewport 16:9 animated slide presentation
  if (isStandaloneSlides) {
    return (
      <TvErrorBoundary>
        {gmpQuotaBanner}
        <MobileAppSlideDeck
          initialTheme={slideHandoff.theme ?? 'cream'}
          initialText={slideHandoff.text}
          onBack={() => {
            setIsStandaloneSlides(false);
            try {
              window.history.replaceState({}, document.title, '/');
            } catch {
              // ignore history API errors
            }
          }}
          onOpenPoster={() => {
            setIsStandaloneSlides(false);
            setIsStandalonePoster(true);
            try {
              window.history.replaceState({}, document.title, '/?poster=1');
            } catch {
              // ignore history API errors
            }
          }}
        />
      </TvErrorBoundary>
    );
  }

  // If opened on /poster or ?poster=1, render pure print-ready 12x18 Hindi poster view
  if (isStandalonePoster) {
    return (
      <TvErrorBoundary>
        {gmpQuotaBanner}
        <MobileAppPosterA4
          onBack={() => {
            setIsStandalonePoster(false);
            try {
              window.history.replaceState({}, document.title, '/');
            } catch {
              // ignore history API errors
            }
          }}
          onOpenSlides={(theme, text) => {
            setSlideHandoff({ theme, text });
            setIsStandalonePoster(false);
            setIsStandaloneSlides(true);
            try {
              window.history.replaceState({}, document.title, '/?slides=1');
            } catch {
              // ignore history API errors
            }
          }}
        />
      </TvErrorBoundary>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-emerald-500/30 selection:text-emerald-200">
      {gmpQuotaBanner}
      {/* Top Navigation Bar */}
      <header className="bg-slate-900/90 border-b border-slate-800 sticky top-0 z-50 backdrop-blur-md">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-2.5">
          {/* Brand Info */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-amber-500/20 to-emerald-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shadow-md shadow-amber-500/10 shrink-0">
              <Tv className="w-4 h-4" />
            </div>
            <div className="whitespace-nowrap">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-white text-sm sm:text-base tracking-tight whitespace-nowrap">
                  MasjidTV <span className="text-[#F5C518]">Android TV</span>
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 hidden 2xl:block whitespace-nowrap">
                {config.masjidShort} — 24/7 Digital Prayer Timetable &amp; Kiosk
              </p>
            </div>
          </div>

          {/* Navigation Tabs & Direct APK Download */}
          <div className="flex items-center gap-1.5 min-w-0 overflow-x-auto">
            <nav className="flex items-center gap-0.5 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 text-[11.5px]">
              <button
                onClick={() => setActiveTab('simulator')}
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'simulator'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Tv className="w-3.5 h-3.5" />
                <span>Live TV</span>
              </button>

              <button
                onClick={() => setActiveTab('effects-demo')}
                data-testid="nav-effects-demo-tab"
                title="Effects Demo"
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'effects-demo'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : 'text-amber-300 hover:bg-amber-500/15'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Effects</span>
              </button>

              <button
                onClick={() => setActiveTab('presentation')}
                data-testid="nav-presentation-tab"
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'presentation'
                    ? 'bg-amber-400 text-slate-950 shadow-sm'
                    : config.bgMode === 'presentation'
                    ? 'text-amber-300 bg-amber-500/15 hover:bg-amber-500/25'
                    : 'text-amber-300 hover:bg-amber-500/10'
                }`}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Presentation</span>
              </button>

              <button
                onClick={() => setActiveTab('explainer')}
                data-testid="nav-explainer-tab"
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'explainer'
                    ? 'bg-[#E8B949] text-slate-950 shadow-sm'
                    : 'text-amber-200 hover:bg-amber-500/15'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Explainer</span>
              </button>

              <button
                onClick={() => setActiveTab('mobile')}
                title="Mobile Web"
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'mobile'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-emerald-400 hover:bg-emerald-500/10'
                }`}
              >
                <Smartphone className="w-3.5 h-3.5" />
                <span>Mobile</span>
              </button>

              <button
                onClick={() => setActiveTab('apk')}
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'apk'
                    ? 'bg-[#F5C518] text-slate-950 shadow-sm'
                    : 'text-[#F5C518] hover:bg-amber-500/10'
                }`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Get APK</span>
              </button>

              <button
                onClick={() => setActiveTab('poster')}
                data-testid="nav-poster-tab"
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'poster'
                    ? 'bg-[#E3B954] text-slate-950 shadow-sm'
                    : 'text-amber-300 hover:bg-amber-500/10'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>12×18 Poster</span>
              </button>

              <button
                onClick={() => setActiveTab('slides')}
                data-testid="nav-slides-tab"
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-bold transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'slides'
                    ? 'bg-[#0B4A34] text-[#F6E7BD] border border-[#E3B954]/60 shadow-sm'
                    : 'text-[#E3B954] hover:bg-emerald-950/60'
                }`}
              >
                <Presentation className="w-3.5 h-3.5" />
                <span>Slides</span>
              </button>

              <button
                onClick={() => setActiveTab('config')}
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'config'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <Sliders className="w-3.5 h-3.5" />
                <span className="hidden md:inline">Config</span>
              </button>

              <button
                onClick={() => setActiveTab('walkthrough')}
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'walkthrough'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <FileCode2 className="w-3.5 h-3.5" />
                <span className="hidden lg:inline">Audit</span>
              </button>

              <button
                onClick={() => setActiveTab('guide')}
                className={`flex items-center gap-1 px-1.5 py-1.5 rounded-lg font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === 'guide'
                    ? 'bg-emerald-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
                }`}
              >
                <BookOpen className="w-3.5 h-3.5" />
                <span className="hidden xl:inline">Guide</span>
              </button>
            </nav>

            <button
              type="button"
              data-testid="desktop-masjid-switcher-btn"
              onClick={() => setShowWorkspaceModal(true)}
              title="Switch Masjid, Create Your Own Masjid Workspace, or Share TV/Mobile Links"
              className="flex items-center gap-1 px-2 py-1.5 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 text-emerald-200 border border-emerald-500/40 font-bold text-[11.5px] transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              <Users className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="max-w-[96px] truncate">
                {activeMasjidId === DEFAULT_MASJID_ID ? 'Switch Masjid' : activeMasjidId}
              </span>
            </button>

            <a
              href="/api/download-apk/MasjidTV-AndroidTV.apk?v=55"
              download="MasjidTV-AndroidTV.apk"
              onClick={(e) => handleDownloadApk(e, '/api/download-apk/MasjidTV-AndroidTV.apk?v=55', 'MasjidTV-AndroidTV.apk')}
              className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-gradient-to-r from-[#F5C518] to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-extrabold text-[11.5px] shadow-lg shadow-amber-500/20 transition-all whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5 stroke-[2.5]" />
              <span>{downloadingApk === 'MasjidTV-AndroidTV.apk' ? 'Downloading...' : 'TV APK'}</span>
            </a>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'simulator' && (
          <div className="space-y-4">
            {/* Quick APK Download Banner */}
            <div className="w-full max-w-[960px] mx-auto bg-gradient-to-r from-emerald-950/90 via-slate-900 to-amber-950/40 border border-emerald-500/30 rounded-xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 shadow-md">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-[#F5C518]/15 border border-[#F5C518]/40 text-[#F5C518]">
                  <Smartphone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-sm font-bold text-white flex items-center gap-2">
                    <span>Updated Universal Android TV & Phone APK (16.5 MB)</span>
                    <span className="text-[10px] font-mono bg-emerald-500/20 text-emerald-300 px-2 py-0.5 rounded border border-emerald-500/30">
                      V1 + V2 Signed • 24/7 Keep-Awake • API 21–35 Ready
                    </span>
                  </div>
                  <p className="text-xs text-slate-300">
                    Includes permanent 10s native <code className="text-amber-300">WakeLock</code> + video/audio screen-awake guard, bottom notice speed control, and lossless chime (<code className="text-amber-300">com.masjid.tv.display</code>).
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setActiveTab('mobile')}
                  className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition cursor-pointer flex items-center gap-1.5"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  <span>Mobile Settings Web</span>
                </button>
                <button
                  onClick={() => setActiveTab('apk')}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition cursor-pointer"
                >
                  Install Options & Help
                </button>
                <a
                  href={MOBILE_APK_DIRECT_PATH}
                  download={MOBILE_APK_DOWNLOAD_FILENAME}
                  data-testid="banner-mobile-apk-direct-btn"
                  onClick={(e) => {
                    if (!shouldUseNativeDirectApkDownload()) {
                      handleDownloadApk(e, MOBILE_APK_DIRECT_PATH, MOBILE_APK_DOWNLOAD_FILENAME);
                    }
                  }}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-xs shadow-md transition"
                >
                  <Smartphone className="w-4 h-4 stroke-[2.25]" />
                  <span>
                    {downloadingApk === MOBILE_APK_DOWNLOAD_FILENAME
                      ? 'Downloading Mobile APK...'
                      : 'Mobile APK'}
                  </span>
                </a>
                <a
                  href="/api/download-apk/MasjidTV-AndroidTV.apk?v=55"
                  download="MasjidTV-AndroidTV.apk"
                  onClick={(e) => handleDownloadApk(e, '/api/download-apk/MasjidTV-AndroidTV.apk?v=55', 'MasjidTV-AndroidTV.apk')}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F5C518] hover:bg-amber-400 text-slate-950 font-extrabold text-xs shadow-md transition"
                >
                  <Download className="w-4 h-4 stroke-[2.5]" />
                  <span>{downloadingApk === 'MasjidTV-AndroidTV.apk' ? 'Saving 16.5 MB...' : 'Download TV APK (16.5 MB)'}</span>
                </a>
              </div>
            </div>

            <TvSimulator
              config={config}
              masjidId={activeMasjidId}
              ownerId={activeOwnerId}
              onSwitchMasjid={handleSwitchMasjid}
              onConfigChange={(updated) => setConfig(updated)}
              onOpenConfig={() => setActiveTab('config')}
              onOpenPresentationStudio={() => setActiveTab('presentation')}
            />
          </div>
        )}

        {activeTab === 'effects-demo' && (
          <BackgroundEffectsDemo
            masjidName={config.masjid || config.masjidShort || 'Jama Masjid Kodwatand, Lalpania'}
            onBackToLiveTv={() => setActiveTab('simulator')}
          />
        )}

        {activeTab === 'presentation' && (
          <PresentationStudio
            config={config}
            masjidId={activeMasjidId}
            onConfigChange={(updated) => setConfig(updated)}
            onOpenTvSimulator={() => setActiveTab('simulator')}
            onOpenAppSlideDeck={() => setActiveTab('slides')}
          />
        )}

        {activeTab === 'explainer' && <ExplainerVideoHub />}

        {activeTab === 'mobile' && (
          <MobileSettingsWeb
            config={config}
            masjidId={activeMasjidId}
            ownerId={activeOwnerId}
            onSwitchMasjid={handleSwitchMasjid}
            onSave={(updated) => setConfig(updated)}
          />
        )}

        {activeTab === 'apk' && (
          <div className="max-w-4xl mx-auto space-y-6">
            {/* Dedicated Direct Mobile APK Download Card */}
            <MobileApkDirectDownloadCard
              masjidName={config.masjidShort || config.masjid || 'MasjidTV'}
              downloadingApk={downloadingApk}
              onIframeFallbackDownload={handleDownloadApk}
              onOpenPoster={() => setActiveTab('poster')}
            />

            {/* Primary TV & Universal APK Download Card */}
            <div className="bg-gradient-to-br from-[#06241c] via-slate-900 to-slate-950 border border-emerald-500/40 rounded-2xl p-6 sm:p-8 shadow-2xl">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-bold">
                    <ShieldCheck className="w-4 h-4" />
                    <span>V1 + V2 Signed • Full Binary • Offline Assets Included</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                    Masjid Display & Settings APK
                  </h2>
                  <p className="text-sm text-slate-300 max-w-xl leading-relaxed">
                    Compatible with Android 5.0 through Android 14/15 (Android TV, Mi Box, Fire TV Stick, Smart TVs, and phones). Uses a fresh package ID (<code className="text-amber-300">com.masjid.tv.display</code>) so it never conflicts with any previously installed Masjid TV app.
                  </p>
                </div>

                <div className="flex flex-col gap-2.5 shrink-0 w-full md:w-auto">
                  <a
                    href="/api/download-apk/MasjidTV-AndroidTV.apk?v=55"
                    download="MasjidTV-AndroidTV.apk"
                    onClick={(e) => handleDownloadApk(e, '/api/download-apk/MasjidTV-AndroidTV.apk?v=55', 'MasjidTV-AndroidTV.apk')}
                    className="flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-gradient-to-r from-[#F5C518] to-amber-500 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-black text-sm sm:text-base shadow-xl shadow-amber-500/20 transition"
                  >
                    <Download className="w-5 h-5 stroke-[2.5]" />
                    <span>
                      {downloadingApk === 'MasjidTV-AndroidTV.apk'
                        ? 'Downloading TV APK (16.5 MB)...'
                        : 'Download TV APK (MasjidTV-AndroidTV.apk • 16.5 MB)'}
                    </span>
                  </a>

                  <a
                    href={MOBILE_APK_DIRECT_PATH}
                    download={MOBILE_APK_DOWNLOAD_FILENAME}
                    onClick={(e) => {
                      if (!shouldUseNativeDirectApkDownload()) {
                        handleDownloadApk(e, MOBILE_APK_DIRECT_PATH, MOBILE_APK_DOWNLOAD_FILENAME);
                      }
                    }}
                    className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400/50 text-xs font-extrabold shadow-md transition"
                  >
                    <Smartphone className="w-4 h-4 text-white" />
                    <span>
                      {downloadingApk === MOBILE_APK_DOWNLOAD_FILENAME
                        ? 'Downloading Mobile APK...'
                        : 'Direct Download Mobile APK (/MasjidMobile-Alerts.apk)'}
                    </span>
                  </a>

                  <a
                    href="/MasjidTV-AndroidStudio-Source.zip?v=55"
                    download="MasjidTV-AndroidStudio-Source.zip"
                    className="flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 text-xs font-semibold transition"
                  >
                    <FolderArchive className="w-4 h-4 text-amber-400" />
                    <span>Download Android Studio Project (.zip)</span>
                  </a>
                </div>
              </div>

              {/* Troubleshooting Box for Installation Errors */}
              <div className="mt-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 space-y-2">
                <h3 className="text-xs sm:text-sm font-bold text-amber-300">
                  Why did a previous download show 5.43 KB or an installation error & how is it fixed now?
                </h3>
                <ul className="text-xs text-slate-200 space-y-1.5 list-disc list-inside leading-relaxed">
                  <li>
                    <strong>Fixed 5.43 KB HTML Redirect Issue:</strong> The real <code className="text-amber-300">MasjidTV-AndroidTV.apk</code> is <strong>~16.5 MB (with offline slide images bundled)</strong>. Previously, if a browser or TV Downloader app hit an unauthenticated redirect or HTML fallback page (~5.43 KB), that 5.43 KB webpage was saved with a <code className="text-amber-300">.apk</code> extension. The download button now strictly verifies the <code className="text-amber-300">PK</code> binary signature before saving.
                  </li>
                  <li>
                    <strong>Important for Android TV ("Send Files to TV" / USB):</strong> Do not type this preview URL directly into a TV Downloader app (which lacks your browser sign-in session and downloads a 5.43 KB webpage). Instead, click <strong>Download TV APK (16.5 MB)</strong> on your phone or PC browser first, verify the downloaded file size is <strong>~16.5 MB</strong> (older builds were smaller and lacked the slide images), and send it to the TV via <strong>Send Files to TV</strong> or a <strong>USB Pendrive</strong>.
                  </li>
                  <li>
                    <strong>Fixed Package Conflict ("App not installed"):</strong> The primary APK uses a clean ID (<code className="text-amber-300">com.masjid.tv.display</code>) and 4-byte aligned <code className="text-amber-300">classes.dex</code> (<code className="text-amber-300">targetSdkVersion 28</code>) so it installs cleanly on Android 5.0–15.
                  </li>
                </ul>
              </div>

              {/* Included Features Checklist */}
              <div className="mt-6 pt-6 border-t border-slate-800/80 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs text-slate-200">
                <div className="flex items-center gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Athan & Jamaat Zero Bell Chimes</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>1st रोज़ा – 30th रोज़ा & बाक़ी दिन</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Built-in Remote Settings Screen</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Hindi जमात / अज़ान Center Card</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Auto-Boot on TV Power On</span>
                </div>
                <div className="flex items-center gap-2 bg-slate-950/60 p-3 rounded-xl border border-slate-800/80">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>Offline + Live Weather/Sun Sync</span>
                </div>
              </div>
            </div>

            {/* 3 Ways to Install on Android TV */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-amber-400 font-bold text-sm">
                  <Usb className="w-5 h-5" />
                  <span>Method 1: USB Pendrive (Easiest)</span>
                </div>
                <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                  <li>Download <code className="text-amber-300">MasjidTV-AndroidTV.apk</code> above and copy it to a USB flash drive.</li>
                  <li>Plug the USB drive into the back of your Android TV or TV Box.</li>
                  <li>Open any File Manager app on the TV (e.g. <em>FX File Explorer</em> or <em>File Commander</em>) and click the APK to install.</li>
                </ol>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-emerald-400 font-bold text-sm">
                  <Wifi className="w-5 h-5" />
                  <span>Method 2: "Send Files to TV" App</span>
                </div>
                <ol className="text-xs text-slate-300 space-y-2 list-decimal list-inside leading-relaxed">
                  <li>Download <code className="text-emerald-300">MasjidTV-AndroidTV.apk</code> on your Android phone.</li>
                  <li>Install the free <strong>Send Files to TV</strong> app from Play Store on both your phone and the TV.</li>
                  <li>Send the APK over Wi-Fi to the TV and open it to install.</li>
                </ol>
              </div>

              <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 space-y-3">
                <div className="flex items-center gap-2 text-sky-400 font-bold text-sm">
                  <Terminal className="w-5 h-5" />
                  <span>Method 3: ADB Over Network</span>
                </div>
                <div className="text-xs text-slate-300 space-y-2 leading-relaxed">
                  <p>Enable Wireless Debugging on the TV, then run:</p>
                  <pre className="bg-slate-950 p-2.5 rounded-lg border border-slate-800 font-mono text-[11px] text-sky-300 overflow-x-auto">
{`adb connect <TV-IP>:5555
adb install -r MasjidTV-AndroidTV.apk`}
                  </pre>
                </div>
              </div>
            </div>

            {/* TV Remote Controls Info */}
            <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-bold text-white">How to Open Settings on the TV with Your Remote</h3>
                <p className="text-xs text-slate-400">
                  Once installed on the TV, press the <strong>OK / Select (Center)</strong> button or <strong>Menu</strong> button on your TV remote (or tap the screen) to open the full Masjid Settings screen anytime. Press <strong>Back</strong> to return to the Live TV Clock.
                </p>
              </div>
              <button
                onClick={() => setIsStandaloneTv(true)}
                className="shrink-0 flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs transition cursor-pointer"
              >
                <Maximize2 className="w-4 h-4" />
                <span>Preview Full-Screen TV Mode</span>
              </button>
            </div>
          </div>
        )}

        {activeTab === 'poster' && (
          <MobileAppPosterA4
            onBack={() => setActiveTab('apk')}
            onOpenSlides={(theme, text) => {
              setSlideHandoff({ theme, text });
              setActiveTab('slides');
            }}
          />
        )}

        {activeTab === 'slides' && (
          <MobileAppSlideDeck
            embedded={true}
            initialTheme={slideHandoff.theme ?? 'cream'}
            initialText={slideHandoff.text}
            onBack={() => setActiveTab('presentation')}
            onOpenPoster={() => setActiveTab('poster')}
          />
        )}

        {activeTab === 'walkthrough' && <CodeWalkthrough />}

        {activeTab === 'config' && (
          <ConfigEditor
            config={config}
            masjidId={activeMasjidId}
            onChange={(updated) => setConfig(updated)}
          />
        )}

        {activeTab === 'guide' && <TvBestPractices />}
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-900/40 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-slate-400">
            <span>MasjidTV Android TV Display</span>
            <span>•</span>
            <span className="text-[#F5C518]">{config.masjid || 'Jama Masjid Kodwatand, Lalpania'}</span>
          </div>
          <div className="text-slate-500">
            Multi-Masjid Ready ({activeMasjidId}) • Auto-boot on TV start • 960×540 Density Scaled
          </div>
        </div>
      </footer>

      <MasjidWorkspaceModal
        isOpen={showWorkspaceModal}
        onClose={() => setShowWorkspaceModal(false)}
        activeMasjidId={activeMasjidId}
        activeConfig={config}
        activeOwnerId={activeOwnerId}
        onSwitchMasjid={handleSwitchMasjid}
      />
    </div>
  );
}

