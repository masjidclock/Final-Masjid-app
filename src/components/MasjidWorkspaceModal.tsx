import React, { useState, useEffect, useCallback, useRef } from 'react';
import type { User } from 'firebase/auth';
import {
  Building2,
  X,
  LogOut,
  Plus,
  Copy,
  Check,
  Tv,
  Smartphone,
  ChevronDown,
  ShieldCheck,
  Loader2,
  ExternalLink,
  Search,
  Trash2,
} from 'lucide-react';
import type { MasjidConfig, AppLanguage } from '../utils/prayerLogic';
import {
  DEFAULT_MASJID_ID,
  CITY_PRESETS,
  isValidMasjidId,
  generateMasjidCode,
  createInitialMasjidConfigForUser,
  buildMasjidShareUrls,
  loadSavedMasjidsList,
  saveSavedMasjidsList,
  upsertSavedMasjid,
  removeSavedMasjid,
  type SavedMasjidEntry,
} from '../utils/multiUserLogic';
import {
  buildPreviewFallbackAuthUrl,
  isGooglePopupBlockedEnvironment,
  openExternalBrowserUrl,
  subscribeApkGoogleSession,
  type ApkGoogleSession,
} from '../utils/delegatedAccessLogic';
import {
  signInWithGoogleAdmin,
  signOutFirebaseAdmin,
  subscribeToFirebaseAuth,
  startApkGoogleSignInHandoff,
  pollApkGoogleSignInHandoff,
  lookupMasjidByCode,
  listOwnedMasjidWorkspaces,
  createUserMasjidWorkspace,
  deleteUserMasjidWorkspace,
  syncUserProfile,
} from '../firebase';
import { useAnimatedPresence } from '../utils/mobileTransitions';

export interface MasjidWorkspaceModalProps {
  isOpen: boolean;
  onClose: () => void;
  activeMasjidId: string;
  activeConfig: MasjidConfig;
  activeOwnerId?: string | null;
  skyTheme?: 'day' | 'golden' | 'night';
  initialTab?: 'switch' | 'create' | 'access';
  onDelegatedAccessActivated?: () => void;
  onSwitchMasjid: (params: {
    masjidId: string;
    config?: MasjidConfig;
    ownerId?: string;
    isNewlyCreated?: boolean;
  }) => void;
}

export const MasjidWorkspaceModal: React.FC<MasjidWorkspaceModalProps> = ({
  isOpen,
  onClose,
  activeMasjidId,
  activeConfig,
  activeOwnerId,
  skyTheme = 'day',
  onSwitchMasjid,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [apkSession, setApkSession] = useState<ApkGoogleSession | null>(null);
  const [authBusy, setAuthBusy] = useState(false);
  const [apkAuthPendingUrl, setApkAuthPendingUrl] = useState<string | null>(null);
  const pollAbortRef = useRef(false);

  const [savedList, setSavedList] = useState<SavedMasjidEntry[]>(() => loadSavedMasjidsList());
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Create new masjid form state
  const [newName, setNewName] = useState('');
  const [selectedPresetId, setSelectedPresetId] = useState<string>('delhi-dl');
  const [customCity, setCustomCity] = useState('New Delhi');
  const [customState, setCustomState] = useState('Delhi');
  const [customCountry, setCustomCountry] = useState('India');
  const [customLat, setCustomLat] = useState('28.6139');
  const [customLng, setCustomLng] = useState('77.2090');
  const [newLanguage, setNewLanguage] = useState<AppLanguage>('hi');
  const [newPin, setNewPin] = useState('1995');
  const [newCode, setNewCode] = useState(() => generateMasjidCode('Jama Masjid', 'New Delhi'));
  const [codeManuallyEdited, setCodeManuallyEdited] = useState(false);
  const [createBusy, setCreateBusy] = useState(false);

  // Collapsible setup options (TV/Mobile share links + optional connect by code)
  const [showSetupOptions, setShowSetupOptions] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [joinBusy, setJoinBusy] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isNight = skyTheme === 'night';
  const isGolden = skyTheme === 'golden';
  const activeGoogleAccount = user
    ? {
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email || 'Google Account',
        photoURL: user.photoURL || '',
      }
    : apkSession
    ? {
        uid: apkSession.uid,
        email: apkSession.email,
        displayName: apkSession.displayName || apkSession.email,
        photoURL: apkSession.photoURL || '',
      }
    : null;

  useEffect(() => {
    const unsubAuth = subscribeToFirebaseAuth((u) => setUser(u));
    const unsubApk = subscribeApkGoogleSession((s) => setApkSession(s));
    return () => {
      unsubAuth();
      unsubApk();
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      pollAbortRef.current = true;
      setApkAuthPendingUrl(null);
      return;
    }
    setStatusMsg(null);
    setConfirmDeleteId(null);
    if (user || apkSession) {
      void listOwnedMasjidWorkspaces()
        .then((owned) => {
          if (!owned.length) return;
          const merged = [...loadSavedMasjidsList()];
          for (const ws of owned) {
            merged.push({
              id: ws.id,
              name: ws.name,
              city: ws.city,
              role: ws.id === DEFAULT_MASJID_ID ? 'default' : 'owner',
              ownerId: ws.ownerId,
              addedAt: ws.updatedAt || Date.now(),
            });
          }
          setSavedList(saveSavedMasjidsList(merged));
        })
        .catch(() => {});
    }
  }, [isOpen, user, apkSession]);

  useEffect(() => {
    if (!codeManuallyEdited && newName.trim().length >= 2) {
      setNewCode(generateMasjidCode(newName, customCity));
    }
  }, [newName, customCity, codeManuallyEdited]);

  const cancelApkPoll = useCallback(() => {
    pollAbortRef.current = true;
    setApkAuthPendingUrl(null);
    setAuthBusy(false);
  }, []);

  const modalPresence = useAnimatedPresence(isOpen, 260);

  if (!modalPresence.shouldRender) return null;

  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrls = buildMasjidShareUrls(origin, activeMasjidId);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    } catch {
      setStatusMsg({ type: 'error', text: 'Could not copy automatically.' });
    }
  };

  const handleGoogleSignIn = async () => {
    setAuthBusy(true);
    setStatusMsg(null);
    const envCheck = isGooglePopupBlockedEnvironment();
    if (envCheck.blocked) {
      try {
        pollAbortRef.current = false;
        const started = await startApkGoogleSignInHandoff(activeMasjidId);
        setApkAuthPendingUrl(started.authorizeUrl);
        openExternalBrowserUrl(started.authorizeUrl);
        const deadline = Date.now() + started.expiresInSec * 1000;
        const waitForNextTickOrResume = () =>
          new Promise<void>((resolve) => {
            let done = false;
            const finish = () => {
              if (done) return;
              done = true;
              clearTimeout(timer);
              if (typeof document !== 'undefined') {
                document.removeEventListener('visibilitychange', onVis);
              }
              if (typeof window !== 'undefined') {
                window.removeEventListener('focus', finish);
              }
              resolve();
            };
            const onVis = () => {
              if (typeof document !== 'undefined' && !document.hidden) finish();
            };
            const timer = setTimeout(finish, 1500);
            if (typeof document !== 'undefined') {
              document.addEventListener('visibilitychange', onVis);
            }
            if (typeof window !== 'undefined') {
              window.addEventListener('focus', finish);
            }
          });
        while (!pollAbortRef.current && Date.now() < deadline) {
          await waitForNextTickOrResume();
          if (pollAbortRef.current) break;
          const polled = await pollApkGoogleSignInHandoff(
            started.sessionId,
            started.pollSecret,
            started.apiBase
          );
          if (polled.status === 'completed') {
            setApkAuthPendingUrl(null);
            setStatusMsg({
              type: 'success',
              text: `Signed in as ${polled.session.email}`,
            });
            setAuthBusy(false);
            return;
          }
          if (polled.status === 'expired') {
            setApkAuthPendingUrl(null);
            setStatusMsg({
              type: 'error',
              text: 'Sign-in session expired. Tap Continue with Google to try again.',
            });
            setAuthBusy(false);
            return;
          }
        }
        setApkAuthPendingUrl(null);
      } catch (err: any) {
        setStatusMsg({
          type: 'error',
          text: err?.message || 'Could not start Google Sign-In. Please check your connection.',
        });
      } finally {
        setAuthBusy(false);
      }
      return;
    }

    try {
      const signedInUser = await signInWithGoogleAdmin();
      setUser(signedInUser);
      setStatusMsg({
        type: 'success',
        text: `Signed in as ${signedInUser.displayName || signedInUser.email}`,
      });
    } catch (err: any) {
      const code = String(err?.code || '');
      if (code === 'auth/popup-closed-by-user') {
        setStatusMsg({ type: 'error', text: 'Google sign-in popup was closed.' });
      } else {
        setStatusMsg({
          type: 'error',
          text: err?.message || 'Could not sign in with Google.',
        });
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setAuthBusy(true);
    setStatusMsg(null);
    try {
      await signOutFirebaseAdmin();
      setUser(null);
      setApkSession(null);
      setStatusMsg({ type: 'success', text: 'Signed out.' });
    } finally {
      setAuthBusy(false);
    }
  };

  const handlePresetChange = (presetId: string) => {
    setSelectedPresetId(presetId);
    const preset = CITY_PRESETS.find((p) => p.id === presetId);
    if (preset) {
      setCustomCity(preset.city);
      setCustomState(preset.state);
      setCustomCountry(preset.country);
      setCustomLat(String(preset.lat));
      setCustomLng(String(preset.lng));
    }
  };

  const handleCreateMasjid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoogleAccount) {
      setStatusMsg({ type: 'error', text: 'Please sign in with Google first.' });
      return;
    }
    const trimmedName = newName.trim();
    if (trimmedName.length < 2) {
      setStatusMsg({ type: 'error', text: 'Please enter a Masjid name (at least 2 characters).' });
      return;
    }
    const cleanCode = newCode.trim();
    if (!isValidMasjidId(cleanCode) || cleanCode === DEFAULT_MASJID_ID) {
      setStatusMsg({
        type: 'error',
        text: 'Masjid Code must use letters, numbers, hyphens, or underscores.',
      });
      return;
    }
    const latNum = parseFloat(customLat);
    const lngNum = parseFloat(customLng);
    if (!Number.isFinite(latNum) || latNum < -90 || latNum > 90 || !Number.isFinite(lngNum) || lngNum < -180 || lngNum > 180) {
      setStatusMsg({ type: 'error', text: 'Enter valid Latitude and Longitude.' });
      return;
    }

    setCreateBusy(true);
    setStatusMsg(null);
    try {
      const initialCfg = createInitialMasjidConfigForUser({
        masjidName: trimmedName,
        city: customCity,
        state: customState,
        country: customCountry,
        lat: latNum,
        lng: lngNum,
        language: newLanguage,
        mobilePin: newPin,
        presetId: selectedPresetId !== 'custom' ? selectedPresetId : undefined,
      });

      const created = await createUserMasjidWorkspace(cleanCode, initialCfg);
      const updated = upsertSavedMasjid({
        id: created.id,
        name: created.name,
        city: created.city,
        role: 'owner',
        ownerId: created.ownerId,
        addedAt: Date.now(),
      });
      setSavedList(updated);
      if (user) {
        void syncUserProfile(user, created.id, updated.map((m) => m.id)).catch(() => {});
      }

      setNewName('');
      setCodeManuallyEdited(false);
      onSwitchMasjid({
        masjidId: created.id,
        config: created.config,
        ownerId: created.ownerId,
        isNewlyCreated: true,
      });
      onClose();
    } catch (err: any) {
      setStatusMsg({
        type: 'error',
        text: err?.message || 'Could not create Masjid. Please try again.',
      });
    } finally {
      setCreateBusy(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = joinCode.trim();
    if (!isValidMasjidId(cleaned)) {
      setStatusMsg({ type: 'error', text: 'Enter a valid Masjid Code.' });
      return;
    }
    setJoinBusy(true);
    setStatusMsg(null);
    try {
      const found = await lookupMasjidByCode(cleaned);
      if (!found && cleaned !== DEFAULT_MASJID_ID) {
        setStatusMsg({ type: 'error', text: `No Masjid found with code "${cleaned}".` });
        return;
      }
      const updated = upsertSavedMasjid({
        id: cleaned,
        name: found?.name || (cleaned === DEFAULT_MASJID_ID ? 'Jama Masjid Kodwatand, Lalpania' : cleaned),
        city: found?.city || '',
        role:
          cleaned === DEFAULT_MASJID_ID
            ? 'default'
            : found?.ownerId && activeGoogleAccount?.uid && found.ownerId === activeGoogleAccount.uid
            ? 'owner'
            : 'follower',
        ownerId: found?.ownerId,
        addedAt: Date.now(),
      });
      setSavedList(updated);
      setJoinCode('');
      onSwitchMasjid({
        masjidId: cleaned,
        config: found?.config,
        ownerId: found?.ownerId,
      });
      onClose();
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Unable to connect right now.' });
    } finally {
      setJoinBusy(false);
    }
  };

  const handleDeleteSaved = async (entry: SavedMasjidEntry) => {
    if (entry.id === DEFAULT_MASJID_ID) return;
    const isOwner = Boolean(activeGoogleAccount?.uid && entry.ownerId === activeGoogleAccount.uid);
    if (confirmDeleteId !== entry.id) {
      setConfirmDeleteId(entry.id);
      return;
    }
    setDeletingId(entry.id);
    try {
      if (isOwner && user) {
        await deleteUserMasjidWorkspace(entry.id);
      }
      const nextList = removeSavedMasjid(entry.id);
      setSavedList(nextList);
      setConfirmDeleteId(null);
      if (activeMasjidId === entry.id) {
        onSwitchMasjid({ masjidId: DEFAULT_MASJID_ID });
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err?.message || 'Could not remove Masjid.' });
    } finally {
      setDeletingId(null);
    }
  };

  const inputClass = isNight
    ? 'w-full min-h-[44px] px-3.5 rounded-xl bg-[#09111E] border border-white/12 focus:border-amber-400 text-xs font-semibold text-white placeholder:text-slate-500 outline-none transition'
    : 'w-full min-h-[44px] px-3.5 rounded-xl bg-[#F4F7FB] border border-slate-200 focus:border-[#1767B4] focus:bg-white text-xs font-semibold text-slate-900 placeholder:text-slate-400 outline-none transition';

  const labelClass = isNight
    ? 'block text-[11px] font-bold text-slate-300 mb-1'
    : 'block text-[11px] font-bold text-slate-600 mb-1';

  return (
    <div
      data-testid="masjid-workspace-modal"
      className={`fixed inset-0 z-[100] bg-black/55 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 mobile-sheet-backdrop ${
        modalPresence.isEntered ? 'opacity-100' : 'opacity-0 pointer-events-none'
      }`}
      onClick={onClose}
    >
      <div
        className={`w-full sm:max-w-md max-h-[90vh] border-t sm:border rounded-t-[32px] sm:rounded-[28px] shadow-2xl flex flex-col overflow-hidden mobile-sheet-panel transition-colors ${
          modalPresence.isEntered
            ? 'translate-y-0 opacity-100 sm:scale-100'
            : 'translate-y-full sm:translate-y-4 opacity-0 sm:scale-95'
        } ${
          isNight
            ? 'bg-[#0B1526] border-white/12 text-white'
            : 'bg-white border-slate-200/80 text-[#0F172A]'
        }`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Clean Theme-Matched Header */}
        <div
          className={`px-5 py-4 border-b flex items-center justify-between gap-3 shrink-0 ${
            isNight ? 'border-white/10' : 'border-slate-200/80'
          }`}
        >
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 ${
                isNight
                  ? 'bg-amber-400/15 text-amber-300 border border-amber-400/25'
                  : isGolden
                  ? 'bg-orange-500/12 text-orange-600 border border-orange-200'
                  : 'bg-[#1767B4]/10 text-[#1767B4] border border-sky-200'
              }`}
            >
              <Building2 className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-[15px] font-extrabold tracking-tight truncate">
                Create &amp; Setup Masjid
              </h2>
              <p className={`text-[11px] truncate ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
                {activeConfig.masjidShort || activeConfig.masjid || 'Masjid Configuration'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Masjid Creation"
            className={`w-9 h-9 rounded-full flex items-center justify-center cursor-pointer shrink-0 transition ${
              isNight
                ? 'bg-white/10 hover:bg-white/15 text-white'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
            }`}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {/* Status Banner */}
          {statusMsg && (
            <div
              data-testid="workspace-status-banner"
              className={`rounded-2xl px-3.5 py-2.5 text-xs font-semibold border ${
                statusMsg.type === 'success'
                  ? isNight
                    ? 'bg-emerald-500/15 border-emerald-400/35 text-emerald-200'
                    : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                  : isNight
                  ? 'bg-rose-500/15 border-rose-400/35 text-rose-200'
                  : 'bg-rose-50 border-rose-200 text-rose-700'
              }`}
            >
              {statusMsg.text}
            </div>
          )}

          {/* Account Bar / Google Sign-In for Creation */}
          {activeGoogleAccount ? (
            <div
              className={`rounded-2xl p-3 border flex items-center justify-between gap-2.5 ${
                isNight
                  ? 'bg-white/[0.04] border-white/10'
                  : 'bg-[#F4F7FB] border-slate-200/80'
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {activeGoogleAccount.photoURL ? (
                  <img
                    src={activeGoogleAccount.photoURL}
                    alt={activeGoogleAccount.displayName}
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 rounded-full object-cover shrink-0"
                  />
                ) : (
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center font-extrabold text-xs shrink-0 ${
                      isNight
                        ? 'bg-amber-400/20 text-amber-300'
                        : 'bg-[#1767B4]/12 text-[#1767B4]'
                    }`}
                  >
                    {activeGoogleAccount.displayName.charAt(0).toUpperCase()}
                  </div>
                )}
                <div className="min-w-0">
                  <div className="text-xs font-extrabold truncate flex items-center gap-1">
                    <span className="truncate">{activeGoogleAccount.displayName}</span>
                    <ShieldCheck className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                  </div>
                  <div
                    className={`text-[11px] truncate ${
                      isNight ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    {activeGoogleAccount.email}
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleSignOut}
                data-testid="workspace-signout-btn"
                className={`min-h-[36px] px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition ${
                  isNight
                    ? 'bg-white/8 hover:bg-rose-500/20 text-slate-200'
                    : 'bg-white hover:bg-rose-50 border border-slate-200 text-slate-700'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          ) : apkAuthPendingUrl ? (
            <div
              className={`rounded-2xl p-4 border text-center space-y-3 ${
                isNight
                  ? 'bg-white/[0.04] border-sky-400/30'
                  : 'bg-[#F4F7FB] border-sky-200'
              }`}
            >
              <Loader2
                className={`w-6 h-6 animate-spin mx-auto ${
                  isNight ? 'text-amber-300' : 'text-[#1767B4]'
                }`}
              />
              <div className="text-xs font-extrabold">Complete Google Sign-In in Chrome</div>
              <div className="flex flex-col gap-2">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openExternalBrowserUrl(apkAuthPendingUrl)}
                    className={`flex-1 min-h-[42px] px-3 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer ${
                      isNight
                        ? 'bg-white text-[#111827]'
                        : 'bg-[#1767B4] text-white'
                    }`}
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Open Browser</span>
                  </button>
                  <button
                    type="button"
                    onClick={cancelApkPoll}
                    className={`min-h-[42px] px-3 rounded-xl font-bold text-xs cursor-pointer ${
                      isNight
                        ? 'bg-white/10 text-slate-200'
                        : 'bg-white border border-slate-200 text-slate-700'
                    }`}
                  >
                    Cancel
                  </button>
                </div>
                <button
                  type="button"
                  onClick={() => openExternalBrowserUrl(buildPreviewFallbackAuthUrl(apkAuthPendingUrl))}
                  className={`w-full min-h-[40px] px-3 rounded-xl font-semibold text-xs border flex items-center justify-center gap-1.5 cursor-pointer ${
                    isNight
                      ? 'bg-white/[0.04] border-white/15 text-slate-200 hover:bg-white/[0.08]'
                      : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Use Preview Sign-In</span>
                </button>
              </div>
            </div>
          ) : (
            <div
              className={`rounded-2xl p-4 border text-center space-y-3 ${
                isNight
                  ? 'bg-white/[0.04] border-white/10'
                  : 'bg-[#F4F7FB] border-slate-200/80'
              }`}
            >
              <p
                className={`text-xs font-medium leading-relaxed ${
                  isNight ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                Sign in with Google to create and manage your own Masjid timetable.
              </p>
              <button
                type="button"
                disabled={authBusy}
                onClick={handleGoogleSignIn}
                data-testid="workspace-google-signin-btn"
                className={`w-full min-h-[48px] px-4 rounded-2xl font-bold text-sm flex items-center justify-center gap-2.5 border shadow-sm cursor-pointer transition ${
                  isNight
                    ? 'bg-white text-slate-900 hover:bg-slate-100 border-white/20'
                    : 'bg-white text-slate-900 hover:bg-slate-50 border-slate-200'
                }`}
              >
                {authBusy ? (
                  <Loader2 className="w-4 h-4 animate-spin text-[#1767B4]" />
                ) : (
                  <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.14-4.06 1.14-3.12 0-5.77-2.11-6.71-4.95H1.29v3.1A12 12 0 0 0 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.29 14.28A7.2 7.2 0 0 1 4.91 12c0-.79.14-1.56.38-2.28v-3.1H1.29A12 12 0 0 0 0 12c0 1.94.46 3.77 1.29 5.38l4-3.1z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0 7.31 0 3.25 2.69 1.29 6.62l4 3.1c.94-2.84 3.59-4.95 6.71-4.95z"
                    />
                  </svg>
                )}
                <span>{authBusy ? 'Connecting…' : 'Continue with Google'}</span>
              </button>
            </div>
          )}

          {/* Create Masjid Form */}
          {activeGoogleAccount && (
            <form onSubmit={handleCreateMasjid} className="space-y-3" data-testid="create-masjid-form">
              <div>
                <label className={labelClass}>Masjid Name *</label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  data-testid="create-masjid-name-input"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="e.g. Masjid-e-Noor"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>City Preset</label>
                  <select
                    value={selectedPresetId}
                    onChange={(e) => handlePresetChange(e.target.value)}
                    className={inputClass}
                  >
                    {CITY_PRESETS.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.city}
                      </option>
                    ))}
                    <option value="custom">Custom Location</option>
                  </select>
                </div>

                <div>
                  <label className={labelClass}>Language</label>
                  <select
                    value={newLanguage}
                    onChange={(e) => setNewLanguage(e.target.value as AppLanguage)}
                    className={inputClass}
                  >
                    <option value="hi">Hindi / हिन्दी</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              {selectedPresetId === 'custom' && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className={labelClass}>City</label>
                    <input
                      type="text"
                      value={customCity}
                      onChange={(e) => setCustomCity(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>State</label>
                    <input
                      type="text"
                      value={customState}
                      onChange={(e) => setCustomState(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Latitude</label>
                    <input
                      type="text"
                      value={customLat}
                      onChange={(e) => setCustomLat(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className={labelClass}>Longitude</label>
                    <input
                      type="text"
                      value={customLng}
                      onChange={(e) => setCustomLng(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className={labelClass}>Masjid Code</label>
                  <input
                    type="text"
                    required
                    maxLength={64}
                    value={newCode}
                    onChange={(e) => {
                      setCodeManuallyEdited(true);
                      setNewCode(e.target.value);
                    }}
                    className={`${inputClass} font-mono`}
                  />
                </div>
                <div>
                  <label className={labelClass}>TV Admin PIN (4-Digit)</label>
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={4}
                    value={newPin}
                    onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    className={`${inputClass} font-mono tracking-widest`}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={createBusy}
                data-testid="create-masjid-submit-btn"
                className={`w-full min-h-[48px] px-4 rounded-2xl font-extrabold text-sm flex items-center justify-center gap-2 shadow-md cursor-pointer transition active:scale-[0.99] disabled:opacity-60 ${
                  isNight
                    ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                    : isGolden
                    ? 'bg-[#1E4E8C] hover:bg-[#173E70] text-white'
                    : 'bg-[#1767B4] hover:bg-[#13589B] text-white'
                }`}
              >
                {createBusy ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                <span>{createBusy ? 'Creating Masjid…' : 'Create Masjid'}</span>
              </button>
            </form>
          )}

          {/* Collapsible Masjid Setup Options (TV Link, Mobile Link, Connect by Code) */}
          <div
            className={`rounded-2xl border overflow-hidden ${
              isNight ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200/80 bg-[#F4F7FB]'
            }`}
          >
            <button
              type="button"
              data-testid="masjid-setup-options-toggle"
              aria-expanded={showSetupOptions}
              onClick={() => setShowSetupOptions((v) => !v)}
              className="w-full min-h-[46px] px-4 flex items-center justify-between gap-2 text-xs font-extrabold cursor-pointer"
            >
              <span>Masjid Links &amp; Setup Options</span>
              <ChevronDown
                className={`w-4 h-4 transition-transform ${showSetupOptions ? 'rotate-180' : ''}`}
              />
            </button>

            {showSetupOptions && (
              <div
                className={`px-4 pb-4 pt-2 border-t space-y-3.5 ${
                  isNight ? 'border-white/10' : 'border-slate-200/80'
                }`}
              >
                <div className="space-y-1.5">
                  <div
                    className={`text-[11px] font-bold flex items-center justify-between ${
                      isNight ? 'text-slate-300' : 'text-slate-600'
                    }`}
                  >
                    <span>Active Masjid Code</span>
                    <span className="font-mono font-extrabold">{activeMasjidId}</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleCopy('code', shareUrls.masjidCode)}
                      className={`min-h-[38px] px-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                        isNight
                          ? 'bg-[#09111E] border-white/12 text-white'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {copiedKey === 'code' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>Code</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('mobile', shareUrls.mobileUrl)}
                      className={`min-h-[38px] px-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                        isNight
                          ? 'bg-[#09111E] border-white/12 text-white'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {copiedKey === 'mobile' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Smartphone className="w-3.5 h-3.5" />}
                      <span>Mobile</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleCopy('tv', shareUrls.tvUrl)}
                      className={`min-h-[38px] px-2 rounded-xl text-[11px] font-bold border flex items-center justify-center gap-1 cursor-pointer ${
                        isNight
                          ? 'bg-[#09111E] border-white/12 text-white'
                          : 'bg-white border-slate-200 text-slate-800'
                      }`}
                    >
                      {copiedKey === 'tv' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Tv className="w-3.5 h-3.5" />}
                      <span>TV Link</span>
                    </button>
                  </div>
                </div>

                {/* Connect by Masjid Code */}
                <form onSubmit={handleJoinByCode} className="space-y-1.5">
                  <label className={labelClass}>Connect with Masjid Code</label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Search className="w-3.5 h-3.5 opacity-50 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        data-testid="join-masjid-code-input"
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value)}
                        placeholder="Enter Masjid Code"
                        className={`${inputClass} pl-8 font-mono`}
                      />
                    </div>
                    <button
                      type="submit"
                      disabled={joinBusy || !joinCode.trim()}
                      data-testid="join-masjid-submit-btn"
                      className={`min-h-[44px] px-3.5 rounded-xl font-bold text-xs shrink-0 cursor-pointer disabled:opacity-50 ${
                        isNight
                          ? 'bg-white/12 text-white'
                          : 'bg-slate-900 text-white'
                      }`}
                    >
                      {joinBusy ? '…' : 'Open'}
                    </button>
                  </div>
                </form>

                {/* Saved Custom Masjids (only if more than default) */}
                {savedList.length > 1 && (
                  <div className="space-y-1.5">
                    <div className={labelClass}>Your Masjids</div>
                    {savedList.map((entry) => {
                      const isActive = entry.id === activeMasjidId;
                      return (
                        <div
                          key={entry.id}
                          className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                            isNight
                              ? 'bg-[#09111E] border-white/10'
                              : 'bg-white border-slate-200'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (isActive) {
                                onClose();
                                return;
                              }
                              void lookupMasjidByCode(entry.id)
                                .then((found) => {
                                  onSwitchMasjid({
                                    masjidId: entry.id,
                                    config: found?.config,
                                    ownerId: found?.ownerId || entry.ownerId,
                                  });
                                  onClose();
                                })
                                .catch(() => {
                                  onSwitchMasjid({ masjidId: entry.id, ownerId: entry.ownerId });
                                  onClose();
                                });
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <div className="text-xs font-bold truncate">
                              {entry.name} {isActive ? '• Active' : ''}
                            </div>
                            <div className="text-[10.5px] font-mono opacity-60 truncate">
                              {entry.id}
                            </div>
                          </button>
                          {entry.id !== DEFAULT_MASJID_ID && (
                            <button
                              type="button"
                              disabled={deletingId === entry.id}
                              onClick={() => void handleDeleteSaved(entry)}
                              className="px-2 py-1 rounded-lg text-[10.5px] font-bold text-rose-500 hover:bg-rose-500/10 flex items-center gap-1 cursor-pointer shrink-0"
                            >
                              <Trash2 className="w-3 h-3" />
                              <span>{confirmDeleteId === entry.id ? 'Confirm' : 'Remove'}</span>
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
