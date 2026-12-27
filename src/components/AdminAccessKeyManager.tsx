import React, { useCallback, useEffect, useState } from 'react';
import { Check, Copy, KeyRound, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  clearActiveDelegatedAccessSession,
  getActiveDelegatedAccessSession,
  type MasjidAccessKeyRecord,
} from '../utils/delegatedAccessLogic';
import {
  createMasjidAccessKey,
  listMasjidAccessKeys,
  revokeMasjidAccessKey,
} from '../firebase';

export interface AdminAccessKeyManagerProps {
  masjidId: string;
  skyTheme: 'day' | 'golden' | 'night';
  canManageKeys: boolean;
  onStatusToast?: (msg: string) => void;
}

export const AdminAccessKeyManager: React.FC<AdminAccessKeyManagerProps> = ({
  masjidId,
  skyTheme,
  canManageKeys,
  onStatusToast,
}) => {
  const [keys, setKeys] = useState<MasjidAccessKeyRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [labelInput, setLabelInput] = useState('');
  const [creating, setCreating] = useState(false);
  const [revokingHash, setRevokingHash] = useState<string | null>(null);
  const [generatedKey, setGeneratedKey] = useState<{ rawKey: string; label: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isNight = skyTheme === 'night';

  const loadKeys = useCallback(async () => {
    if (!canManageKeys) {
      setKeys([]);
      return;
    }
    setLoading(true);
    try {
      const list = await listMasjidAccessKeys(masjidId);
      setKeys(list);
    } catch {
      // keep existing list
    } finally {
      setLoading(false);
    }
  }, [canManageKeys, masjidId]);

  useEffect(() => {
    void loadKeys();
  }, [loadKeys]);

  if (!canManageKeys) return null;

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    setErrorMsg(null);
    try {
      const created = await createMasjidAccessKey(masjidId, labelInput);
      setKeys((prev) => [created.record, ...prev]);
      setGeneratedKey({ rawKey: created.rawKey, label: created.record.label });
      setLabelInput('');
      setCopiedKey(false);
      onStatusToast?.(`Access key created for "${created.record.label}"`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not generate access key.');
    } finally {
      setCreating(false);
    }
  };

  const handleCopyGenerated = async () => {
    if (!generatedKey) return;
    try {
      await navigator.clipboard.writeText(generatedKey.rawKey);
      setCopiedKey(true);
      onStatusToast?.('Admin Access Key copied!');
      setTimeout(() => setCopiedKey(false), 2200);
    } catch {
      setErrorMsg('Please select and copy the key manually.');
    }
  };

  const handleRevoke = async (item: MasjidAccessKeyRecord) => {
    setRevokingHash(item.keyHash);
    setErrorMsg(null);
    try {
      await revokeMasjidAccessKey(masjidId, item.keyHash);
      setKeys((prev) => prev.filter((k) => k.keyHash !== item.keyHash));
      const activeSess = getActiveDelegatedAccessSession();
      if (activeSess?.keyHash === item.keyHash) {
        clearActiveDelegatedAccessSession();
      }
      onStatusToast?.(`Revoked "${item.label}"`);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Could not revoke key.');
    } finally {
      setRevokingHash(null);
    }
  };

  return (
    <div
      data-testid="admin-access-key-generator"
      className={`rounded-2xl p-3.5 border space-y-3 transition-colors ${
        isNight
          ? 'bg-white/[0.04] border-white/10 text-white'
          : 'bg-[#F4F7FB] border-slate-200/90 text-[#0F172A]'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isNight
                ? 'bg-amber-400/15 text-amber-300'
                : 'bg-sky-500/12 text-[#1767B4]'
            }`}
          >
            <KeyRound className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-extrabold truncate">Admin Access Keys</h4>
            <p className={`text-[11px] truncate ${isNight ? 'text-slate-400' : 'text-slate-500'}`}>
              Share access without giving your Google password
            </p>
          </div>
        </div>
        {loading && <Loader2 className="w-3.5 h-3.5 animate-spin opacity-60 shrink-0" />}
      </div>

      <form onSubmit={handleGenerate} className="flex gap-2">
        <input
          type="text"
          maxLength={60}
          data-testid="access-key-label-input"
          value={labelInput}
          onChange={(e) => setLabelInput(e.target.value)}
          placeholder="Label (e.g. Imam Phone)"
          className={`flex-1 min-w-0 min-h-[42px] px-3 rounded-xl text-xs font-medium border outline-none transition ${
            isNight
              ? 'bg-[#09111E] border-white/12 text-white placeholder:text-slate-500 focus:border-amber-400'
              : 'bg-white border-slate-200 text-slate-900 placeholder:text-slate-400 focus:border-[#1767B4]'
          }`}
        />
        <button
          type="submit"
          disabled={creating}
          data-testid="generate-access-key-btn"
          className={`min-h-[42px] px-3.5 rounded-xl font-extrabold text-xs flex items-center gap-1.5 shrink-0 transition cursor-pointer disabled:opacity-60 ${
            isNight
              ? 'bg-amber-400 hover:bg-amber-300 text-slate-950'
              : 'bg-[#1767B4] hover:bg-[#13589B] text-white'
          }`}
        >
          {creating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{creating ? 'Creating…' : 'Generate'}</span>
        </button>
      </form>

      {errorMsg && (
        <div
          className={`rounded-xl px-3 py-2 text-[11px] font-semibold border ${
            isNight
              ? 'bg-rose-500/15 border-rose-400/30 text-rose-200'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          {errorMsg}
        </div>
      )}

      {generatedKey && (
        <div
          data-testid="generated-access-key-banner"
          className={`rounded-xl p-3 border space-y-2 ${
            isNight
              ? 'bg-emerald-500/12 border-emerald-400/35'
              : 'bg-emerald-50 border-emerald-200'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span
              className={`text-[11px] font-extrabold ${
                isNight ? 'text-emerald-300' : 'text-emerald-800'
              }`}
            >
              New Key ({generatedKey.label}) — Copy now
            </span>
            <button
              type="button"
              data-testid="copy-generated-access-key-btn"
              onClick={() => void handleCopyGenerated()}
              className={`px-2.5 py-1 rounded-lg text-[11px] font-bold flex items-center gap-1 cursor-pointer transition ${
                isNight
                  ? 'bg-emerald-400 text-slate-950 hover:bg-emerald-300'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
            >
              {copiedKey ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
              <span>{copiedKey ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
          <div
            className={`font-mono text-xs font-bold tracking-wider px-2.5 py-2 rounded-lg select-all break-all ${
              isNight ? 'bg-[#09111E] text-amber-300' : 'bg-white text-slate-900 border border-emerald-200/80'
            }`}
          >
            {generatedKey.rawKey}
          </div>
        </div>
      )}

      {keys.length > 0 && (
        <div className="space-y-1.5 pt-0.5">
          {keys.map((item) => (
            <div
              key={item.keyHash}
              className={`rounded-xl px-3 py-2 border flex items-center justify-between gap-2 ${
                isNight
                  ? 'bg-[#09111E]/75 border-white/10'
                  : 'bg-white border-slate-200/80'
              }`}
            >
              <div className="min-w-0">
                <div className="text-xs font-bold truncate">{item.label}</div>
                <div
                  className={`font-mono text-[10.5px] truncate ${
                    isNight ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {item.keyPreview}
                </div>
              </div>
              <button
                type="button"
                disabled={revokingHash === item.keyHash}
                onClick={() => void handleRevoke(item)}
                className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-bold flex items-center gap-1 shrink-0 transition cursor-pointer ${
                  isNight
                    ? 'bg-rose-500/15 hover:bg-rose-500/25 text-rose-300'
                    : 'bg-rose-50 hover:bg-rose-100 text-rose-700'
                }`}
              >
                <Trash2 className="w-3 h-3" />
                <span>{revokingHash === item.keyHash ? '…' : 'Revoke'}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
