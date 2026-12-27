import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { CheckCircle2, Loader2, ShieldCheck, AlertCircle, RefreshCw, ArrowUpRight } from 'lucide-react';
import { completeApkGoogleSignInInBrowser, subscribeToFirebaseAuth } from '../firebase';
import {
  buildReturnToAndroidApkIntentUrl,
  isValidApkAuthSessionId,
} from '../utils/delegatedAccessLogic';
import { GoogleGIcon, MasjidLineArtEmblem } from './MasjidLineArtEmblem';

export interface ApkAuthHandoffScreenProps {
  sessionId: string;
  masjidId: string;
  masjidName: string;
  logoSrc: string;
  skyTheme: 'day' | 'golden' | 'night';
  onContinueToWeb?: () => void;
}

export const ApkAuthHandoffScreen: React.FC<ApkAuthHandoffScreenProps> = ({
  sessionId,
  masjidId,
  masjidName,
  logoSrc,
  skyTheme,
  onContinueToWeb,
}) => {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [completedUser, setCompletedUser] = useState<{
    email: string;
    displayName: string;
    isOwner: boolean;
    isCoAdmin: boolean;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const androidReturnIntentUrl = buildReturnToAndroidApkIntentUrl();
  const isAndroidBrowser =
    typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent || '');

  useEffect(() => {
    if (typeof window !== 'undefined' && window.location.search.includes('apkAuth=')) {
      try {
        const url = new URL(window.location.href);
        if (url.searchParams.has('apkAuth')) {
          url.searchParams.delete('apkAuth');
          window.history.replaceState({}, document.title, url.pathname + url.search + url.hash);
        }
      } catch {
        // ignore history API errors
      }
    }
    if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker
        .getRegistrations()
        .then((regs) => regs.forEach((reg) => void reg.update().catch(() => {})))
        .catch(() => {});
    }
    return subscribeToFirebaseAuth((u) => setCurrentUser(u));
  }, []);

  useEffect(() => {
    if (!completedUser || !isAndroidBrowser || typeof window === 'undefined') return;
    const timer = setTimeout(() => {
      try {
        window.location.href = androidReturnIntentUrl;
      } catch {
        // User can tap Return to Jama Masjid App directly
      }
    }, 450);
    return () => clearTimeout(timer);
  }, [completedUser, isAndroidBrowser, androidReturnIntentUrl]);

  const isNight = skyTheme === 'night';
  const isGolden = skyTheme === 'golden';
  const canvasBackground = isNight
    ? 'linear-gradient(180deg, #0D111A 0%, #090C14 100%)'
    : isGolden
    ? 'linear-gradient(180deg, #FDF8F2 0%, #F7EFE5 100%)'
    : 'linear-gradient(180deg, #F0F6FC 0%, #FAFCFF 100%)';

  const validSession = isValidApkAuthSessionId(sessionId);

  const handleComplete = async (forceAccountPicker: boolean) => {
    if (!validSession) {
      setErrorMsg('This sign-in link is invalid or expired. Please tap Continue with Google again in the app.');
      return;
    }
    setBusy(true);
    setErrorMsg(null);
    try {
      const res = await completeApkGoogleSignInInBrowser(sessionId, masjidId, forceAccountPicker);
      if (res.ok && res.user) {
        setCompletedUser(res.user);
      } else {
        setErrorMsg(res.message);
      }
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user') {
        setErrorMsg('Google sign-in popup was closed. Tap Continue with Google to try again.');
      } else {
        setErrorMsg(err?.message || 'Could not sign in with Google. Please try again.');
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      data-testid="apk-auth-handoff-screen"
      className={`min-h-[100dvh] w-full flex flex-col justify-between px-6 pt-10 pb-8 ${
        isNight ? 'text-[#F8FAFC]' : isGolden ? 'text-[#1C1917]' : 'text-[#0F172A]'
      }`}
      style={{ background: canvasBackground }}
    >
      {/* Top centered brand lockup */}
      <header className="w-full max-w-md mx-auto flex items-center justify-center gap-2.5 pt-2">
        <img
          src={logoSrc}
          alt="Jama Masjid Logo"
          referrerPolicy="no-referrer"
          className="w-7 h-7 object-contain"
        />
        <span className="font-serif text-[20px] font-semibold tracking-tight whitespace-nowrap">
          Jama Masjid
        </span>
      </header>

      {/* Center focal line-art emblem & serene editorial headline */}
      <main className="w-full max-w-md mx-auto flex-1 flex flex-col items-center justify-center py-10 text-center">
        <MasjidLineArtEmblem skyTheme={skyTheme} className="w-44 h-36 mb-7" />
        <h1 className="font-serif text-[30px] leading-[1.2] tracking-[-0.02em] font-normal text-balance">
          Sign in to Jama Masjid
        </h1>
        <p
          className={`text-[13px] font-medium mt-2.5 ${
            isNight ? 'text-slate-400' : isGolden ? 'text-stone-500' : 'text-slate-500'
          }`}
        >
          {masjidName}
        </p>
      </main>

      {/* Bottom thumb-zone action stack */}
      <footer className="w-full max-w-md mx-auto space-y-3.5 pb-[env(safe-area-inset-bottom,0px)]">
        {completedUser ? (
          <div
            data-testid="apk-auth-handoff-success"
            className={`rounded-2xl p-5 text-center space-y-3.5 border ${
              isNight
                ? 'bg-emerald-500/10 border-emerald-400/25 text-emerald-100'
                : 'bg-emerald-50 border-emerald-200 text-emerald-950'
            }`}
          >
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <div className="space-y-1">
              <div className="text-sm font-bold">Signed In Successfully</div>
              <div className={`text-xs ${isNight ? 'text-emerald-200/90' : 'text-emerald-800'}`}>
                {completedUser.email}
              </div>
              <p className={`text-xs pt-1 leading-relaxed ${isNight ? 'text-slate-300' : 'text-slate-600'}`}>
                Returning to <strong>Jama Masjid App</strong> — your admin session is ready.
              </p>
            </div>
            <a
              href={androidReturnIntentUrl}
              data-testid="apk-handoff-return-app-btn"
              className="w-full min-h-[52px] px-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-sm transition active:scale-[0.99]"
            >
              <span>Return to Jama Masjid App</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" />
            </a>
            {onContinueToWeb && (
              <button
                type="button"
                onClick={onContinueToWeb}
                className={`w-full min-h-[44px] rounded-2xl text-xs font-semibold transition cursor-pointer ${
                  isNight
                    ? 'bg-white/8 hover:bg-white/12 text-slate-200'
                    : 'bg-white hover:bg-slate-100 border border-slate-200 text-slate-700'
                }`}
              >
                Or Continue Here in Browser
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-3">
            {errorMsg && (
              <div
                role="alert"
                className={`rounded-2xl px-4 py-3 text-xs font-medium flex items-start gap-2.5 border ${
                  isNight
                    ? 'bg-rose-500/12 border-rose-400/30 text-rose-200'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}
              >
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-500" />
                <span className="leading-snug">{errorMsg}</span>
              </div>
            )}

            {currentUser ? (
              <div className="space-y-3">
                <button
                  type="button"
                  disabled={busy}
                  data-testid="apk-handoff-confirm-btn"
                  onClick={() => void handleComplete(false)}
                  className={`w-full min-h-[54px] px-5 rounded-2xl font-semibold text-[15px] flex items-center justify-center gap-3 shadow-sm transition active:scale-[0.99] cursor-pointer disabled:opacity-60 ${
                    isNight
                      ? 'bg-white text-[#111827] hover:bg-slate-100'
                      : 'bg-[#0F172A] text-white hover:bg-slate-800'
                  }`}
                >
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span className="truncate">
                    {busy ? 'Connecting to App…' : `Continue as ${currentUser.email}`}
                  </span>
                  {busy && <Loader2 className="w-4 h-4 animate-spin shrink-0" />}
                </button>
                <button
                  type="button"
                  disabled={busy}
                  data-testid="apk-handoff-switch-google-btn"
                  onClick={() => void handleComplete(true)}
                  className={`w-full min-h-[50px] px-4 rounded-2xl font-medium text-sm flex items-center justify-center gap-2 border transition active:scale-[0.99] cursor-pointer ${
                    isNight
                      ? 'bg-white/[0.04] hover:bg-white/[0.08] border-white/15 text-slate-200'
                      : 'bg-white hover:bg-slate-50 border-slate-200 text-slate-700'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>Use Another Google Account</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={busy || !validSession}
                data-testid="apk-handoff-google-btn"
                onClick={() => void handleComplete(true)}
                className={`relative w-full min-h-[54px] px-5 rounded-2xl font-semibold text-[15px] flex items-center justify-center gap-3 border shadow-sm transition active:scale-[0.99] cursor-pointer disabled:opacity-50 ${
                  isNight
                    ? 'bg-white text-[#111827] hover:bg-slate-100 border-white/10'
                    : 'bg-white text-[#0F172A] hover:bg-slate-50 border-slate-200/90 shadow-[0_4px_16px_rgba(15,23,42,0.06)]'
                }`}
              >
                <GoogleGIcon className="w-5 h-5 shrink-0" />
                <span>Continue with Google</span>
                {busy && (
                  <Loader2 className="w-4 h-4 animate-spin text-slate-500 absolute right-5" />
                )}
              </button>
            )}

            <p
              className={`text-[11px] text-center pt-1 leading-relaxed ${
                isNight ? 'text-slate-500' : isGolden ? 'text-stone-500' : 'text-slate-500'
              }`}
            >
              After signing in, you will return automatically to Jama Masjid App.
            </p>
          </div>
        )}
      </footer>
    </div>
  );
};
