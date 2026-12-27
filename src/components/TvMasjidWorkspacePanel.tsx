import React, { useState, useEffect } from 'react';
import {
  Building2,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Search,
  MapPin,
  Loader2,
  AlertCircle,
} from 'lucide-react';
import type { MasjidConfig } from '../utils/prayerLogic';
import {
  DEFAULT_MASJID_ID,
  isValidMasjidId,
  normalizeMasjidId,
  loadSavedMasjidsList,
  upsertSavedMasjid,
  type SavedMasjidEntry,
} from '../utils/multiUserLogic';
import { lookupMasjidByCode } from '../firebase';

interface TvMasjidWorkspacePanelProps {
  activeMasjidId: string;
  activeConfig: MasjidConfig;
  canSyncToCloud: boolean;
  isHi: boolean;
  tvFocusClass: (id: string) => string;
  setFocusedId: (id: string) => void;
  onSwitchMasjid?: (params: {
    masjidId: string;
    config?: MasjidConfig;
    ownerId?: string;
  }) => void;
  onToast: (msg: string) => void;
}

export const TvMasjidWorkspacePanel: React.FC<TvMasjidWorkspacePanelProps> = ({
  activeMasjidId,
  activeConfig,
  canSyncToCloud,
  isHi,
  tvFocusClass,
  setFocusedId,
  onSwitchMasjid,
  onToast,
}) => {
  const [codeInput, setCodeInput] = useState<string>('');
  const [connecting, setConnecting] = useState<boolean>(false);
  const [statusFeedback, setStatusFeedback] = useState<{
    type: 'error' | 'success';
    text: string;
  } | null>(null);
  const [savedList, setSavedList] = useState<SavedMasjidEntry[]>(() =>
    loadSavedMasjidsList()
  );

  useEffect(() => {
    setSavedList(loadSavedMasjidsList());
  }, [activeMasjidId]);

  const handleConnectByCode = async (rawCode?: string) => {
    const clean = String(rawCode ?? codeInput).trim();
    if (!clean || !isValidMasjidId(clean)) {
      setStatusFeedback({
        type: 'error',
        text: isHi
          ? 'कृपया सही मस्जिद कोड दर्ज करें (सिर्फ़ अक्षर, नंबर, - या _)।'
          : 'Please enter a valid Masjid Code (letters, numbers, hyphens, or underscores only).',
      });
      return;
    }

    setConnecting(true);
    setStatusFeedback(null);
    try {
      const found = await lookupMasjidByCode(clean);
      if (!found) {
        setStatusFeedback({
          type: 'error',
          text: isHi
            ? `कोड "${clean}" से कोई मस्जिद नहीं मिली। कोड जाँचें या मोबाइल ऐप में नई मस्जिद बनाएँ।`
            : `No Masjid found with code "${clean}". Check the code or create one in the Mobile App.`,
        });
        return;
      }

      const nextList = upsertSavedMasjid({
        id: found.id,
        name: found.name,
        city: found.city,
        role: found.id === DEFAULT_MASJID_ID ? 'default' : 'follower',
        ownerId: found.ownerId,
        addedAt: Date.now(),
      });
      setSavedList(nextList);
      setCodeInput('');
      onSwitchMasjid?.({
        masjidId: found.id,
        config: found.config,
        ownerId: found.ownerId,
      });
      const okMsg = isHi
        ? `टीवी अब "${found.name}" (${found.id}) से जुड़ गया है!`
        : `TV connected to "${found.name}" (${found.id})!`;
      setStatusFeedback({ type: 'success', text: okMsg });
      onToast(okMsg);
    } catch {
      setStatusFeedback({
        type: 'error',
        text: isHi
          ? 'मस्जिद लोड करने में समस्या आई। इंटरनेट कनेक्शन जाँचें।'
          : 'Could not look up Masjid code right now. Please check your internet connection.',
      });
    } finally {
      setConnecting(false);
    }
  };

  const handleQuickSwitch = async (entry: SavedMasjidEntry) => {
    const targetId = normalizeMasjidId(entry.id);
    if (targetId === activeMasjidId) return;
    setConnecting(true);
    setStatusFeedback(null);
    try {
      const remote = await lookupMasjidByCode(targetId).catch(() => null);
      onSwitchMasjid?.({
        masjidId: targetId,
        config: remote?.config,
        ownerId: remote?.ownerId ?? entry.ownerId,
      });
      const msg = isHi
        ? `"${remote?.name || entry.name}" पर स्विच हो गया।`
        : `Switched TV to "${remote?.name || entry.name}" (${targetId}).`;
      setStatusFeedback({ type: 'success', text: msg });
      onToast(msg);
    } finally {
      setConnecting(false);
    }
  };

  return (
    <div
      data-testid="tv-workspace-settings-panel"
      className="flex flex-col gap-2.5 flex-1 min-h-0"
    >
      {/* Active Masjid & Cloud Security Status Card */}
      <div className="bg-[#062d24] border border-[#14584b] rounded-[10px] p-3 flex items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <Building2 className="w-4 h-4 text-[#eeb33b] shrink-0" />
            <span className="text-[10px] font-bold uppercase tracking-wider text-[#eeb33b]">
              {isHi ? 'सक्रिय मस्जिद वर्कस्पेस' : 'Active Masjid Workspace'}
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#021712] border border-[#14584b] text-[10px] font-mono font-bold text-[#eeb33b]">
              {activeMasjidId}
            </span>
          </div>
          <div className="text-[14px] font-extrabold text-white truncate mt-1">
            {activeConfig.masjid || 'Jama Masjid'}
          </div>
          <div className="text-[10.5px] text-[#9ab5ad] flex items-center gap-1 mt-0.5 truncate">
            <MapPin className="w-3 h-3 text-emerald-400 shrink-0" />
            <span className="truncate">
              {activeConfig.loc?.city || activeConfig.masjidSub || 'Lalpania'}
              {activeConfig.loc?.state ? `, ${activeConfig.loc.state}` : ''}
            </span>
          </div>
        </div>

        <div
          data-testid="tv-cloud-security-status"
          className={`shrink-0 rounded-[8px] px-2.5 py-2 border text-right max-w-[260px] ${
            canSyncToCloud
              ? 'bg-emerald-950/75 border-emerald-400/45 text-emerald-200'
              : 'bg-amber-950/60 border-amber-400/45 text-amber-200'
          }`}
        >
          <div className="flex items-center justify-end gap-1.5 text-[11px] font-extrabold">
            {canSyncToCloud ? (
              <>
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
                <span>{isHi ? 'ओनर वेरीफ़ाइड • क्लाउड सिंक चालू' : 'Owner Verified • Cloud Sync Active'}</span>
              </>
            ) : (
              <>
                <Lock className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                <span>{isHi ? 'क्लाउड सुरक्षित • रीड-ओनली टीवी' : 'Cloud Protected • Read-Only Sync'}</span>
              </>
            )}
          </div>
          <p className="text-[9.5px] opacity-90 mt-0.5 leading-snug">
            {canSyncToCloud
              ? isHi
                ? 'आपके बदलाव सीधे आपकी मस्जिद क्लाउड पर सेव होंगे।'
                : 'Your edits publish directly to your Masjid cloud.'
              : isHi
              ? 'इस टीवी पर किए बदलाव किसी दूसरी डिवाइस को नहीं बदलेंगे। अपनी मस्जिद का कोड नीचे जोड़ें।'
              : 'Edits on this TV stay local only and never overwrite other devices. Enter your Masjid Code below.'}
          </p>
        </div>
      </div>

      {/* Connect to Masjid by Code */}
      <div className="bg-[#062d24] border border-[#14584b] rounded-[10px] p-3 flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-[12.5px] font-extrabold text-white">
              {isHi
                ? 'अपनी मस्जिद का कोड जोड़ें (Connect Your Masjid Code)'
                : 'Connect TV to Your Masjid Code'}
            </h2>
            <p className="text-[10px] text-[#9ab5ad] mt-0.5">
              {isHi
                ? 'मोबाइल ऐप में अपनी मस्जिद बनाएँ, उसका कोड यहाँ डालें और लाइव नमाज़ का वक़्त सिंक करें।'
                : 'Create your Masjid in the Mobile App, then enter your unique Masjid Code here to sync your own timings 24/7.'}
            </p>
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleConnectByCode();
          }}
          className="flex items-center gap-2"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-3.5 h-3.5 text-[#7ea89c] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              data-tv-id="tv-workspace-code-input"
              data-testid="tv-workspace-code-input"
              aria-label={isHi ? 'मस्जिद कोड दर्ज करें' : 'Enter Masjid Code'}
              value={codeInput}
              onFocus={() => setFocusedId('tv-workspace-code-input')}
              onChange={(e) => {
                setCodeInput(e.target.value);
                setStatusFeedback(null);
              }}
              placeholder="e.g. masjid-noor-delhi-4821"
              className={`w-full h-8 pl-8 pr-2.5 rounded-[7px] bg-[#021712] border border-[#185a49] text-white text-[12px] font-mono placeholder:text-[#5c867a] focus:outline-none focus:border-[#eeb33b] ${tvFocusClass(
                'tv-workspace-code-input'
              )}`}
            />
          </div>
          <button
            type="submit"
            data-tv-id="tv-workspace-connect-btn"
            data-testid="tv-workspace-connect-btn"
            disabled={connecting}
            onClick={() => setFocusedId('tv-workspace-connect-btn')}
            className={`h-8 px-3.5 rounded-[7px] bg-[#eeb33b] hover:bg-[#f5be49] disabled:opacity-60 text-[#1c1400] font-extrabold text-[11.5px] flex items-center gap-1.5 shrink-0 cursor-pointer transition ${tvFocusClass(
              'tv-workspace-connect-btn'
            )}`}
          >
            {connecting ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="w-3.5 h-3.5" />
            )}
            <span>{isHi ? 'जोड़ें और सिंक करें' : 'Connect & Sync'}</span>
          </button>
        </form>

        {statusFeedback && (
          <div
            data-testid="tv-workspace-feedback"
            className={`rounded-[7px] px-2.5 py-1.5 text-[10.5px] font-bold flex items-center gap-1.5 border ${
              statusFeedback.type === 'success'
                ? 'bg-emerald-950/75 border-emerald-500/45 text-emerald-200'
                : 'bg-red-950/75 border-red-500/45 text-red-200'
            }`}
          >
            {statusFeedback.type === 'success' ? (
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            ) : (
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>{statusFeedback.text}</span>
          </div>
        )}
      </div>

      {/* Saved Masjids Quick Switcher */}
      <div className="bg-[#062d24] border border-[#14584b] rounded-[10px] p-3 flex flex-col gap-2 flex-1 min-h-0">
        <div className="text-[11px] font-extrabold text-white">
          {isHi
            ? `सेव की गई मस्जिदें (${savedList.length})`
            : `Saved Masjids on This TV (${savedList.length})`}
        </div>
        <div className="grid grid-cols-2 gap-1.5 overflow-y-auto pr-0.5">
          {savedList.map((entry) => {
            const isCurrent = normalizeMasjidId(entry.id) === activeMasjidId;
            const tvId = `tv-saved-masjid-${entry.id}`;
            return (
              <button
                key={entry.id}
                type="button"
                data-tv-id={tvId}
                data-testid={tvId}
                disabled={connecting}
                onClick={() => {
                  setFocusedId(tvId);
                  void handleQuickSwitch(entry);
                }}
                className={`p-2 rounded-[8px] border text-left transition cursor-pointer flex items-center justify-between gap-2 ${
                  isCurrent
                    ? 'bg-[#0a4234] border-[#eeb33b] text-white'
                    : 'bg-[#031d17] border-[#14584b] text-[#d5eae3] hover:bg-[#08352a]'
                } ${tvFocusClass(tvId)}`}
              >
                <div className="min-w-0">
                  <div className="text-[11px] font-bold truncate">{entry.name}</div>
                  <div className="text-[9.5px] text-[#8fb2a7] font-mono truncate">
                    {entry.city ? `${entry.city} • ` : ''}
                    {entry.id}
                  </div>
                </div>
                {isCurrent ? (
                  <span className="px-1.5 py-0.5 rounded bg-[#eeb33b] text-[#1c1400] text-[9px] font-extrabold shrink-0">
                    {isHi ? 'सक्रिय' : 'ACTIVE'}
                  </span>
                ) : (
                  <span className="px-1.5 py-0.5 rounded bg-[#0c4236] text-[#cfe5de] text-[9px] font-bold shrink-0">
                    {entry.id === DEFAULT_MASJID_ID
                      ? isHi
                        ? 'डिफ़ॉल्ट'
                        : 'Default'
                      : isHi
                      ? 'स्विच'
                      : 'Switch'}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
