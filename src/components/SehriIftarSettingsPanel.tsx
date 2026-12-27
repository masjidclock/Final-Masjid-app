import React, { useState, useEffect, useMemo } from 'react';
import {
  MasjidConfig,
  RamadanManualTimetable,
  fmt12,
  clone,
  clampAdjustmentMinutes,
  calculateAutoSehriEnd,
  calculateAutoIftar,
  normalizeRamadanManualTimetable,
  generateRamadanScheduleRows,
  validateRamadanTimetable,
  validateRamadanDayEntry,
  updateSingleRamadanDayEntry,
  copyPreviousRamadanDayEntry,
  shiftHHMM,
  isValidStrictHHMM,
  normalizeStrictHHMM,
  getIstDateKey,
  resolveDailySehriIftar,
  computeHijriAndRamadan,
} from '../utils/prayerLogic';
import { RotateCcw, Copy, Check, AlertCircle, Calendar, Clock } from 'lucide-react';
import { shiftIsoDateByDays } from '../utils/tvRemoteNav';
import { InteractiveCalendar } from './InteractiveCalendar';
import {
  formatShortGregorianDate,
  getIstWallClockNoonDate,
  getWeekdayShortForIsoDate,
} from '../utils/calendarLogic';
import { RamadanCsvImportSection } from './RamadanCsvImportSection';

interface SehriIftarSettingsPanelProps {
  config: MasjidConfig;
  isHi: boolean;
  variant?: 'tv' | 'mobile';
  focusedId?: string;
  onFocusId?: (id: string) => void;
  onCommitSave: (nextConfig: MasjidConfig, successMessage: string) => void;
}

export const SehriIftarSettingsPanel: React.FC<SehriIftarSettingsPanelProps> = React.memo(
  ({ config, isHi, variant = 'tv', focusedId = '', onFocusId, onCommitSave }) => {
    const fajrAdhan = config.prayers[0]?.adhan || '04:50';
    const maghribAdhan = config.prayers[3]?.adhan || '17:03';

    // Local draft states — zero Firebase writes on +/-, Reset, Copy Prev, or input edits
    const [draftSehriAdj, setDraftSehriAdj] = useState<number>(() =>
      clampAdjustmentMinutes(config.ram?.sehriAdjustmentMin ?? 0)
    );
    const [draftIftarAdj, setDraftIftarAdj] = useState<number>(() =>
      clampAdjustmentMinutes(config.ram?.iftarAdjustmentMin ?? 0)
    );
    const [draftTimetable, setDraftTimetable] = useState<RamadanManualTimetable>(() =>
      normalizeRamadanManualTimetable(config.ram?.manualTimetable)
    );

    const [adjDirty, setAdjDirty] = useState<boolean>(false);
    const [tableDirty, setTableDirty] = useState<boolean>(false);
    const [dirtyDayKeys, setDirtyDayKeys] = useState<Record<string, boolean>>({});
    const [validationErrors, setValidationErrors] = useState<string[]>([]);
    const [rowErrors, setRowErrors] = useState<Record<string, string>>({});
    const [statusBanner, setStatusBanner] = useState<string | null>(null);
    const [showStartDateCalendar, setShowStartDateCalendar] = useState<boolean>(false);

    // Sync local draft when upstream config changes externally (only when not actively editing)
    useEffect(() => {
      if (!adjDirty) {
        setDraftSehriAdj(clampAdjustmentMinutes(config.ram?.sehriAdjustmentMin ?? 0));
        setDraftIftarAdj(clampAdjustmentMinutes(config.ram?.iftarAdjustmentMin ?? 0));
      }
    }, [config.ram?.sehriAdjustmentMin, config.ram?.iftarAdjustmentMin, adjDirty]);

    useEffect(() => {
      if (!tableDirty && Object.keys(dirtyDayKeys).length === 0) {
        setDraftTimetable(normalizeRamadanManualTimetable(config.ram?.manualTimetable));
      }
    }, [config.ram?.manualTimetable, tableDirty, dirtyDayKeys]);

    const autoSehriDefault = useMemo(() => calculateAutoSehriEnd(fajrAdhan, 0), [fajrAdhan]);
    const finalAutoSehri = useMemo(
      () => calculateAutoSehriEnd(fajrAdhan, draftSehriAdj),
      [fajrAdhan, draftSehriAdj]
    );
    const finalAutoIftar = useMemo(
      () => calculateAutoIftar(maghribAdhan, draftIftarAdj),
      [maghribAdhan, draftIftarAdj]
    );

    const scheduleRows = useMemo(
      () => generateRamadanScheduleRows(draftTimetable),
      [draftTimetable]
    );

    const liveValidation = useMemo(
      () =>
        validateRamadanTimetable(draftTimetable, {
          requireAllDaysComplete: draftTimetable.enabled,
        }),
      [draftTimetable]
    );

    // Live preview of what the TV will display today under current saved config
    const todayDateKey = getIstDateKey(new Date());
    const activePreview = useMemo(() => {
      const hijriInfo = computeHijriAndRamadan(getIstWallClockNoonDate(), config.hijriOffset ?? 0);
      return resolveDailySehriIftar(config, hijriInfo, todayDateKey);
    }, [config, todayDateKey]);

    const showStatus = (msg: string) => {
      setStatusBanner(msg);
      setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 3000);
    };

    const formatSignedMin = (val: number) => (val > 0 ? `+${val}m` : `${val}m`);

    // 1. Save ONLY Independent Sehri & Iftar Adjustments (explicit Save button)
    const handleSaveAdjustments = () => {
      const next = clone(config);
      next.ram.sehriAdjustmentMin = clampAdjustmentMinutes(draftSehriAdj);
      next.ram.iftarAdjustmentMin = clampAdjustmentMinutes(draftIftarAdj);
      next.ram.sehriIftarUpdatedAt = Date.now();
      setAdjDirty(false);
      const msg = isHi
        ? 'सेहरी और इफ़्तार एडजस्टमेंट सेव हो गए!'
        : 'Sehri & Iftar adjustments saved!';
      onCommitSave(next, msg);
      showStatus(msg);
    };

    // 2. Update a single row field locally (no Firebase write)
    const updateLocalRowField = (
      dateKey: string,
      field: 'sehriEnd' | 'iftar',
      value: string
    ) => {
      setDraftTimetable((prev) => {
        const current = prev.entries[dateKey] || { sehriEnd: '', iftar: '' };
        return {
          ...prev,
          entries: {
            ...prev.entries,
            [dateKey]: {
              ...current,
              [field]: value,
            },
          },
        };
      });
      setTableDirty(true);
      setDirtyDayKeys((prev) => ({ ...prev, [dateKey]: true }));
      setRowErrors((prev) => {
        if (!prev[dateKey]) return prev;
        const copy = { ...prev };
        delete copy[dateKey];
        return copy;
      });
      setValidationErrors([]);
    };

    // 3. Step a single row time by +/- 1 minute locally (no Firebase write)
    const stepLocalRowTime = (
      dateKey: string,
      field: 'sehriEnd' | 'iftar',
      delta: number
    ) => {
      const existingVal = draftTimetable.entries[dateKey]?.[field] || '';
      const seed = isValidStrictHHMM(existingVal)
        ? existingVal
        : field === 'sehriEnd'
        ? autoSehriDefault
        : maghribAdhan;
      const shifted = shiftHHMM(seed, delta);
      if (shifted) {
        updateLocalRowField(dateKey, field, shifted);
      }
    };

    // 4. Copy previous day's timings to current row locally (no Firebase write)
    const handleCopyPreviousDay = (dateKey: string) => {
      const copied = copyPreviousRamadanDayEntry(draftTimetable, dateKey);
      if (!copied) {
        setRowErrors((prev) => ({
          ...prev,
          [dateKey]: isHi
            ? 'पिछले दिन का समय अभी दर्ज नहीं है।'
            : 'Previous day has no valid timings to copy.',
        }));
        return;
      }
      setDraftTimetable((prev) => ({
        ...prev,
        entries: {
          ...prev.entries,
          [dateKey]: {
            sehriEnd: copied.sehriEnd || prev.entries[dateKey]?.sehriEnd || '',
            iftar: copied.iftar || prev.entries[dateKey]?.iftar || '',
          },
        },
      }));
      setTableDirty(true);
      setDirtyDayKeys((prev) => ({ ...prev, [dateKey]: true }));
      setRowErrors((prev) => {
        const copy = { ...prev };
        delete copy[dateKey];
        return copy;
      });
    };

    // 5. Save ONLY one individual date entry without overwriting unrelated dates
    const handleSaveSingleDay = (day: number, dateKey: string) => {
      const rowEntry = draftTimetable.entries[dateKey] || { sehriEnd: '', iftar: '' };
      const check = validateRamadanDayEntry(rowEntry, `Ramadan ${day} (${dateKey})`);
      if (!check.valid) {
        setRowErrors((prev) => ({ ...prev, [dateKey]: check.errors.join(' ') }));
        setValidationErrors(check.errors);
        return;
      }

      const persistedTable = normalizeRamadanManualTimetable(config.ram?.manualTimetable);
      const res = updateSingleRamadanDayEntry(persistedTable, dateKey, rowEntry, Date.now());
      if (!res.ok || !res.timetable) {
        setRowErrors((prev) => ({ ...prev, [dateKey]: res.errors.join(' ') }));
        setValidationErrors(res.errors);
        return;
      }

      const next = clone(config);
      next.ram.manualTimetable = res.timetable;
      next.ram.sehriIftarUpdatedAt = Date.now();

      // Normalize the saved row in local draft as well
      setDraftTimetable((prev) => ({
        ...prev,
        entries: {
          ...prev.entries,
          [dateKey]: {
            sehriEnd: normalizeStrictHHMM(rowEntry.sehriEnd),
            iftar: normalizeStrictHHMM(rowEntry.iftar),
          },
        },
        updatedAt: res.timetable!.updatedAt,
      }));
      setDirtyDayKeys((prev) => {
        const copy = { ...prev };
        delete copy[dateKey];
        return copy;
      });
      setRowErrors((prev) => {
        const copy = { ...prev };
        delete copy[dateKey];
        return copy;
      });
      setValidationErrors([]);

      const msg = isHi
        ? `रमज़ान दिन ${day} (${dateKey}) सेव हो गया!`
        : `Ramadan Day ${day} (${dateKey}) saved!`;
      onCommitSave(next, msg);
      showStatus(msg);
    };

    // 6. Save Complete Monthly Ramadan Timetable (strict validation on Save)
    const handleSaveFullTimetable = () => {
      const check = validateRamadanTimetable(draftTimetable, {
        requireAllDaysComplete: draftTimetable.enabled,
      });
      if (!check.valid) {
        setValidationErrors(check.errors);
        return;
      }

      // Normalize all valid HH:MM values while preserving historical date entries
      const persistedTable = normalizeRamadanManualTimetable(config.ram?.manualTimetable);
      const mergedEntries: RamadanManualTimetable['entries'] = { ...persistedTable.entries };
      for (const [dateKey, entry] of Object.entries(draftTimetable.entries)) {
        const normS = normalizeStrictHHMM(entry.sehriEnd);
        const normI = normalizeStrictHHMM(entry.iftar);
        if (normS || normI) {
          mergedEntries[dateKey] = { sehriEnd: normS, iftar: normI };
        }
      }

      const nowMs = Date.now();
      const finalTimetable: RamadanManualTimetable = {
        enabled: draftTimetable.enabled,
        hijriYear: draftTimetable.hijriYear,
        startDate: draftTimetable.startDate,
        totalDays: draftTimetable.totalDays,
        entries: mergedEntries,
        updatedAt: nowMs,
      };

      const next = clone(config);
      next.ram.manualTimetable = finalTimetable;
      next.ram.sehriIftarUpdatedAt = nowMs;

      setDraftTimetable(finalTimetable);
      setTableDirty(false);
      setDirtyDayKeys({});
      setRowErrors({});
      setValidationErrors([]);

      const msg = isHi
        ? 'पूरा रमज़ान टाइमटेबल सेव और सिंक हो गया!'
        : 'Complete Ramadan timetable saved & synced!';
      onCommitSave(next, msg);
      showStatus(msg);
    };

    const isTv = variant === 'tv';

    const tvBtnProps = (id: string, row: number, col: number) =>
      isTv
        ? {
            'data-tv-id': id,
            'data-tv-row': row,
            'data-tv-col': col,
          }
        : {};

    const tvFocusRing = (id: string) =>
      isTv && focusedId === id
        ? 'ring-2 ring-[#eeb33b] ring-offset-1 ring-offset-[#031F18] shadow-[0_0_12px_rgba(238,179,59,0.55)] z-10'
        : '';

    const markFocus = (id: string) => {
      if (isTv && onFocusId) {
        onFocusId(id);
      }
    };

    const stepStartDate = (deltaDays: number) => {
      setDraftTimetable((p) => ({
        ...p,
        startDate: shiftIsoDateByDays(p.startDate, deltaDays),
      }));
      setTableDirty(true);
      setValidationErrors([]);
    };

    return (
      <div
        data-testid="sehri-iftar-settings-panel"
        className={`flex flex-col ${isTv ? 'gap-2' : 'gap-4'}`}
      >
        {/* Active Mode Summary Bar */}
        <div className="bg-[#04241C] border border-[#1a5c4c] rounded-[10px] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`px-2 py-0.5 rounded text-[10px] font-extrabold uppercase tracking-wider ${
                activePreview.mode === 'ramadan_manual'
                  ? 'bg-[#F5C518] text-black'
                  : 'bg-[#124639] text-[#2FE6A1] border border-[#2FE6A1]/40'
              }`}
            >
              {activePreview.mode === 'ramadan_manual'
                ? isHi
                  ? `मोड 2: रमज़ान मैनुअल (दिन ${activePreview.rozaDay ?? '-'})`
                  : `Mode 2: Ramadan Manual (Day ${activePreview.rozaDay ?? '-'})`
                : isHi
                ? 'मोड 1: ऑटोमैटिक कैलकुलेशन'
                : 'Mode 1: Automatic Calculation'}
            </span>
            <span className="text-[11px] text-[#cfe3dc]">
              {isHi ? 'आज टीवी पर:' : 'Active on TV today:'}{' '}
              <strong className="text-white">
                {activePreview.sehriEnd
                  ? `${fmt12(activePreview.sehriEnd).time} ${fmt12(activePreview.sehriEnd).period}`
                  : '--:--'}
              </strong>{' '}
              /{' '}
              <strong className="text-[#F5C518]">
                {activePreview.iftar
                  ? `${fmt12(activePreview.iftar).time} ${fmt12(activePreview.iftar).period}`
                  : '--:--'}
              </strong>
            </span>
          </div>
          {statusBanner && (
            <span
              data-testid="sehri-iftar-status-banner"
              className="text-[11px] font-bold text-[#2FE6A1] flex items-center gap-1"
            >
              <Check className="w-3.5 h-3.5" />
              {statusBanner}
            </span>
          )}
        </div>

        {/* ================================================================ */}
        {/* SECTION A: AUTOMATIC SEHRI & IFTAR + INDEPENDENT ADJUSTMENTS     */}
        {/* ================================================================ */}
        <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2.5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#124639] pb-1.5">
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-[#F5C518]" />
              <div>
                <h3 className="font-extrabold text-[13px] text-white leading-tight">
                  {isHi
                    ? 'ऑटोमैटिक सेहरी व इफ़्तार एडजस्टमेंट'
                    : 'Automatic Sehri & Iftar Adjustments'}
                </h3>
                <p className="text-[10px] text-[#9ec4b8]">
                  {isHi
                    ? 'फ़ज्र अज़ान − 3 मिनट (सेहरी) • मग़रिब अज़ान (इफ़्तार) • सेव बटन दबाने पर ही सिंक होगा'
                    : 'Default: Sehri = Fajr Adhan − 3m • Iftar = Maghrib Adhan • Saved only on Save'}
                </p>
              </div>
            </div>

            <button
              type="button"
              data-testid="btn-save-sehri-adjustments"
              {...tvBtnProps('btn-save-sehri-adjustments', 0, 0)}
              onClick={() => {
                markFocus('btn-save-sehri-adjustments');
                handleSaveAdjustments();
              }}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-extrabold cursor-pointer transition-all flex items-center gap-1.5 ${
                adjDirty
                  ? 'bg-[#F5C518] text-black shadow-md ring-2 ring-[#F5C518]/40'
                  : 'bg-[#0b4235] text-[#e1ece8] border border-[#2FE6A1]/40 hover:bg-[#115a48]'
              } ${tvFocusRing('btn-save-sehri-adjustments')}`}
            >
              <Check className="w-3.5 h-3.5" />
              {isHi ? 'एडजस्टमेंट सेव करें' : 'Save Adjustments'}
            </button>
          </div>

          <div className={`grid ${isTv ? 'grid-cols-2 gap-2' : 'grid-cols-1 sm:grid-cols-2 gap-3'}`}>
            {/* Sehri End Adjustment Card */}
            <div
              data-testid="sehri-adjustment-card"
              className="bg-[#031F18] border border-[#144f40] rounded-lg p-2.5 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#cfe3dc] uppercase tracking-wide">
                  {isHi ? 'सेहरी आख़िरी एडजस्टमेंट' : 'Sehri End Adjustment'}
                </span>
                <button
                  type="button"
                  data-testid="btn-reset-sehri-adj"
                  {...tvBtnProps('btn-reset-sehri-adj', 1, 0)}
                  onClick={() => {
                    markFocus('btn-reset-sehri-adj');
                    setDraftSehriAdj(0);
                    setAdjDirty(true);
                  }}
                  className={`px-2 py-0.5 rounded bg-[#0c352b] hover:bg-[#134a3c] border border-[#246354] text-[10px] font-bold text-[#FFE27A] flex items-center gap-1 cursor-pointer ${tvFocusRing('btn-reset-sehri-adj')}`}
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  {isHi ? 'रीसेट' : 'Reset'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-sehri-adj-minus"
                    aria-label="Decrease Sehri Adjustment"
                    {...tvBtnProps('btn-sehri-adj-minus', 2, 0)}
                    onClick={() => {
                      markFocus('btn-sehri-adj-minus');
                      setDraftSehriAdj((v) => clampAdjustmentMinutes(v - 1));
                      setAdjDirty(true);
                    }}
                    className={`w-8 h-8 rounded-lg bg-[#0d3b30] hover:bg-[#155243] border border-[#2a6b5b] text-white font-black text-base cursor-pointer ${tvFocusRing('btn-sehri-adj-minus')}`}
                  >
                    −
                  </button>
                  <span
                    data-testid="val-sehri-adj"
                    className="min-w-[46px] text-center font-extrabold text-[15px] text-[#F5C518] android-num"
                  >
                    {formatSignedMin(draftSehriAdj)}
                  </span>
                  <button
                    type="button"
                    data-testid="btn-sehri-adj-plus"
                    aria-label="Increase Sehri Adjustment"
                    {...tvBtnProps('btn-sehri-adj-plus', 2, 1)}
                    onClick={() => {
                      markFocus('btn-sehri-adj-plus');
                      setDraftSehriAdj((v) => clampAdjustmentMinutes(v + 1));
                      setAdjDirty(true);
                    }}
                    className={`w-8 h-8 rounded-lg bg-[#0d3b30] hover:bg-[#155243] border border-[#2a6b5b] text-white font-black text-base cursor-pointer ${tvFocusRing('btn-sehri-adj-plus')}`}
                  >
                    +
                  </button>
                </div>

                <div className="text-right">
                  <div className="text-[9.5px] text-[#9ec4b8]">
                    {isHi ? 'अंतिम सेहरी आख़िरी' : 'Final Sehri End'}
                  </div>
                  <div
                    data-testid="preview-final-sehri"
                    className="text-[17px] font-extrabold text-white android-num leading-tight"
                  >
                    {fmt12(finalAutoSehri).time}{' '}
                    <span className="text-[10px] font-semibold text-[#cfe3dc]">
                      {fmt12(finalAutoSehri).period}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-[9.5px] text-[#8db4a7] border-t border-white/10 pt-1">
                {isHi
                  ? `फ़ज्र अज़ान (${fmt12(fajrAdhan).time} ${fmt12(fajrAdhan).period}) − 3m ${draftSehriAdj >= 0 ? '+' : '−'} ${Math.abs(draftSehriAdj)}m`
                  : `Fajr Adhan (${fmt12(fajrAdhan).time} ${fmt12(fajrAdhan).period}) − 3m ${draftSehriAdj >= 0 ? '+' : '−'} ${Math.abs(draftSehriAdj)}m`}
              </div>
            </div>

            {/* Iftar Adjustment Card */}
            <div
              data-testid="iftar-adjustment-card"
              className="bg-[#031F18] border border-[#144f40] rounded-lg p-2.5 flex flex-col gap-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-bold text-[#FFE27A] uppercase tracking-wide">
                  {isHi ? 'इफ़्तार एडजस्टमेंट' : 'Iftar Adjustment'}
                </span>
                <button
                  type="button"
                  data-testid="btn-reset-iftar-adj"
                  {...tvBtnProps('btn-reset-iftar-adj', 1, 1)}
                  onClick={() => {
                    markFocus('btn-reset-iftar-adj');
                    setDraftIftarAdj(0);
                    setAdjDirty(true);
                  }}
                  className={`px-2 py-0.5 rounded bg-[#0c352b] hover:bg-[#134a3c] border border-[#246354] text-[10px] font-bold text-[#FFE27A] flex items-center gap-1 cursor-pointer ${tvFocusRing('btn-reset-iftar-adj')}`}
                >
                  <RotateCcw className="w-2.5 h-2.5" />
                  {isHi ? 'रीसेट' : 'Reset'}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="btn-iftar-adj-minus"
                    aria-label="Decrease Iftar Adjustment"
                    {...tvBtnProps('btn-iftar-adj-minus', 2, 2)}
                    onClick={() => {
                      markFocus('btn-iftar-adj-minus');
                      setDraftIftarAdj((v) => clampAdjustmentMinutes(v - 1));
                      setAdjDirty(true);
                    }}
                    className={`w-8 h-8 rounded-lg bg-[#0d3b30] hover:bg-[#155243] border border-[#2a6b5b] text-white font-black text-base cursor-pointer ${tvFocusRing('btn-iftar-adj-minus')}`}
                  >
                    −
                  </button>
                  <span
                    data-testid="val-iftar-adj"
                    className="min-w-[46px] text-center font-extrabold text-[15px] text-[#F5C518] android-num"
                  >
                    {formatSignedMin(draftIftarAdj)}
                  </span>
                  <button
                    type="button"
                    data-testid="btn-iftar-adj-plus"
                    aria-label="Increase Iftar Adjustment"
                    {...tvBtnProps('btn-iftar-adj-plus', 2, 3)}
                    onClick={() => {
                      markFocus('btn-iftar-adj-plus');
                      setDraftIftarAdj((v) => clampAdjustmentMinutes(v + 1));
                      setAdjDirty(true);
                    }}
                    className={`w-8 h-8 rounded-lg bg-[#0d3b30] hover:bg-[#155243] border border-[#2a6b5b] text-white font-black text-base cursor-pointer ${tvFocusRing('btn-iftar-adj-plus')}`}
                  >
                    +
                  </button>
                </div>

                <div className="text-right">
                  <div className="text-[9.5px] text-[#9ec4b8]">
                    {isHi ? 'अंतिम इफ़्तार समय' : 'Final Iftar Time'}
                  </div>
                  <div
                    data-testid="preview-final-iftar"
                    className="text-[17px] font-extrabold text-[#F5C518] android-num leading-tight"
                  >
                    {fmt12(finalAutoIftar).time}{' '}
                    <span className="text-[10px] font-semibold text-[#FFE27A]">
                      {fmt12(finalAutoIftar).period}
                    </span>
                  </div>
                </div>
              </div>

              <div className="text-[9.5px] text-[#8db4a7] border-t border-white/10 pt-1">
                {isHi
                  ? `मग़रिब अज़ान (${fmt12(maghribAdhan).time} ${fmt12(maghribAdhan).period}) ${draftIftarAdj >= 0 ? '+' : '−'} ${Math.abs(draftIftarAdj)}m (जमात नहीं)`
                  : `Maghrib Adhan (${fmt12(maghribAdhan).time} ${fmt12(maghribAdhan).period}) ${draftIftarAdj >= 0 ? '+' : '−'} ${Math.abs(draftIftarAdj)}m (never Jama'at)`}
              </div>
            </div>
          </div>
        </div>

        {/* ================================================================ */}
        {/* SECTION B: RAMADAN MANUAL TIMETABLE — FULL MONTH ENTRY (29 / 30) */}
        {/* ================================================================ */}
        <div className="bg-[#052920] border border-[#124639] rounded-[10px] p-2.5 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#124639] pb-1.5">
            <div className="flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-[#F5C518]" />
              <div>
                <h3 className="font-extrabold text-[13px] text-white leading-tight">
                  {isHi
                    ? 'रमज़ान मैनुअल टाइमटेबल (पूरा महीना)'
                    : 'Ramadan Manual Timetable (Full Month Entry)'}
                </h3>
                <p className="text-[10px] text-[#9ec4b8]">
                  {isHi
                    ? 'रमज़ान के दौरान मैनुअल समय को प्राथमिकता मिलेगी (ऑटो एडजस्टमेंट लागू नहीं होगा)'
                    : 'Overrides Automatic Mode during Ramadan dates as final values (no auto adjustments applied)'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                data-testid="toggle-ramadan-manual-mode"
                {...tvBtnProps('toggle-ramadan-manual-mode', 3, 0)}
                onClick={() => {
                  markFocus('toggle-ramadan-manual-mode');
                  setDraftTimetable((prev) => ({ ...prev, enabled: !prev.enabled }));
                  setTableDirty(true);
                  setValidationErrors([]);
                }}
                className={`px-2.5 py-1 rounded-lg text-[10.5px] font-extrabold cursor-pointer border transition-colors ${
                  draftTimetable.enabled
                    ? 'bg-[#F5C518] text-black border-[#F5C518]'
                    : 'bg-[#031F18] text-[#cfe3dc] border-[#246354]'
                } ${tvFocusRing('toggle-ramadan-manual-mode')}`}
              >
                {draftTimetable.enabled
                  ? isHi
                    ? 'मैनुअल मोड: चालू'
                    : 'Manual Mode: ON'
                  : isHi
                  ? 'मैनुअल मोड: बंद'
                  : 'Manual Mode: OFF'}
              </button>

              <button
                type="button"
                data-testid="btn-save-ramadan-timetable"
                {...tvBtnProps('btn-save-ramadan-timetable', 3, 1)}
                onClick={() => {
                  markFocus('btn-save-ramadan-timetable');
                  handleSaveFullTimetable();
                }}
                className={`px-3 py-1 rounded-lg text-[11px] font-extrabold cursor-pointer flex items-center gap-1.5 ${
                  tableDirty
                    ? 'bg-[#2FE6A1] text-black shadow-md'
                    : 'bg-[#0b4235] text-white border border-[#2FE6A1]/40 hover:bg-[#115a48]'
                } ${tvFocusRing('btn-save-ramadan-timetable')}`}
              >
                <Check className="w-3.5 h-3.5" />
                {isHi ? 'रमज़ान टाइमटेबल सेव करें' : 'Save Ramadan Timetable'}
              </button>
            </div>
          </div>

          {/* Ramadan Configuration Controls */}
          <div className={`grid ${isTv ? 'grid-cols-3 gap-2' : 'grid-cols-1 sm:grid-cols-3 gap-2.5'}`}>
            {/* Hijri Year */}
            <div className="bg-[#031F18] border border-[#144f40] rounded-lg px-2.5 py-1.5 flex items-center justify-between">
              <span className="text-[10.5px] font-semibold text-[#cfe3dc]">
                {isHi ? 'रमज़ान वर्ष (हिजरी)' : 'Ramadan Year (Hijri)'}
              </span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  data-testid="btn-ram-year-minus"
                  aria-label="Decrease Ramadan Hijri Year"
                  {...tvBtnProps('btn-ram-year-minus', 4, 0)}
                  onClick={() => {
                    markFocus('btn-ram-year-minus');
                    setDraftTimetable((p) => ({
                      ...p,
                      hijriYear: Math.max(1400, p.hijriYear - 1),
                    }));
                    setTableDirty(true);
                  }}
                  className={`w-6 h-6 rounded bg-[#0d3b30] hover:bg-[#155243] text-white font-bold text-xs cursor-pointer ${tvFocusRing('btn-ram-year-minus')}`}
                >
                  −
                </button>
                <span
                  data-testid="val-ram-hijri-year"
                  className="min-w-[44px] text-center font-extrabold text-[12.5px] text-[#F5C518] android-num"
                >
                  {draftTimetable.hijriYear}
                </span>
                <button
                  type="button"
                  data-testid="btn-ram-year-plus"
                  aria-label="Increase Ramadan Hijri Year"
                  {...tvBtnProps('btn-ram-year-plus', 4, 1)}
                  onClick={() => {
                    markFocus('btn-ram-year-plus');
                    setDraftTimetable((p) => ({
                      ...p,
                      hijriYear: Math.min(1600, p.hijriYear + 1),
                    }));
                    setTableDirty(true);
                  }}
                  className={`w-6 h-6 rounded bg-[#0d3b30] hover:bg-[#155243] text-white font-bold text-xs cursor-pointer ${tvFocusRing('btn-ram-year-plus')}`}
                >
                  +
                </button>
              </div>
            </div>

            {/* Gregorian Start Date (TV remote day steppers + direct input for web/mobile) */}
            <div className="bg-[#031F18] border border-[#144f40] rounded-lg px-2 py-1.5 flex items-center justify-between gap-1.5">
              <label
                htmlFor="ramadan-start-date-input"
                className="text-[10.5px] font-semibold text-[#cfe3dc] whitespace-nowrap"
              >
                {isHi ? 'शुरुआती तारीख' : 'Start Date'}
              </label>
              {isTv ? (
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    data-testid="btn-ram-date-minus"
                    aria-label="Previous Start Date"
                    {...tvBtnProps('btn-ram-date-minus', 4, 2)}
                    onClick={() => {
                      markFocus('btn-ram-date-minus');
                      stepStartDate(-1);
                    }}
                    className={`w-6 h-6 rounded bg-[#0d3b30] hover:bg-[#155243] text-white font-bold text-xs cursor-pointer ${tvFocusRing('btn-ram-date-minus')}`}
                  >
                    −
                  </button>
                  <input
                    id="ramadan-start-date-input"
                    data-testid="input-ram-start-date"
                    type="date"
                    tabIndex={-1}
                    value={draftTimetable.startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        setDraftTimetable((p) => ({ ...p, startDate: val }));
                        setTableDirty(true);
                        setValidationErrors([]);
                      }
                    }}
                    className="w-[92px] bg-[#072e24] border border-[#246354] rounded px-1 py-0.5 text-[10px] font-bold text-white android-num focus:outline-none focus:border-[#F5C518]"
                  />
                  <button
                    type="button"
                    data-testid="btn-ram-date-plus"
                    aria-label="Next Start Date"
                    {...tvBtnProps('btn-ram-date-plus', 4, 3)}
                    onClick={() => {
                      markFocus('btn-ram-date-plus');
                      stepStartDate(1);
                    }}
                    className={`w-6 h-6 rounded bg-[#0d3b30] hover:bg-[#155243] text-white font-bold text-xs cursor-pointer ${tvFocusRing('btn-ram-date-plus')}`}
                  >
                    +
                  </button>
                </div>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    data-testid="ram-cal-toggle-btn"
                    aria-expanded={showStartDateCalendar}
                    aria-label="Open Start Date Calendar"
                    onClick={() => setShowStartDateCalendar((prev) => !prev)}
                    className={`px-2 py-1 rounded-lg border text-[10.5px] font-bold flex items-center gap-1 cursor-pointer ${
                      showStartDateCalendar
                        ? 'bg-[#F5C518] text-black border-[#FFE27A]'
                        : 'bg-[#072e24] hover:bg-[#0c3f32] text-white border-[#246354]'
                    }`}
                  >
                    <Calendar className="w-3.5 h-3.5 shrink-0" />
                    <span className="android-num">
                      {formatShortGregorianDate(draftTimetable.startDate)}
                    </span>
                  </button>
                  <input
                    id="ramadan-start-date-input"
                    data-testid="input-ram-start-date"
                    type="date"
                    value={draftTimetable.startDate}
                    onChange={(e) => {
                      const val = e.target.value;
                      if (val) {
                        setDraftTimetable((p) => ({ ...p, startDate: val }));
                        setTableDirty(true);
                        setValidationErrors([]);
                      }
                    }}
                    className="sr-only"
                  />
                </div>
              )}
            </div>

            {/* Total Days: 29 or 30 */}
            <div className="bg-[#031F18] border border-[#144f40] rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-1.5">
              <span className="text-[10.5px] font-semibold text-[#cfe3dc]">
                {isHi ? 'कुल दिन' : 'Total Days'}
              </span>
              <div className="flex items-center gap-1">
                {([29, 30] as const).map((days, idx) => {
                  const tvId = `btn-ram-days-${days}`;
                  return (
                    <button
                      key={days}
                      type="button"
                      data-testid={tvId}
                      {...tvBtnProps(tvId, 4, 4 + idx)}
                      onClick={() => {
                        markFocus(tvId);
                        setDraftTimetable((p) => ({ ...p, totalDays: days }));
                        setTableDirty(true);
                        setValidationErrors([]);
                      }}
                      className={`px-2.5 py-0.5 rounded text-[11px] font-extrabold cursor-pointer ${
                        draftTimetable.totalDays === days
                          ? 'bg-[#F5C518] text-black'
                          : 'bg-[#0b352b] text-[#cfe3dc] border border-[#1f594b]'
                      } ${tvFocusRing(tvId)}`}
                    >
                      {days}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Start Date Calendar Picker (Mobile Admin) */}
          {!isTv && showStartDateCalendar && (
            <div data-testid="ram-start-date-calendar-panel">
              <InteractiveCalendar
                variant="ramadan"
                todayIso={todayDateKey}
                selectedIso={draftTimetable.startDate}
                hijriOffset={config.hijriOffset ?? 0}
                testIdPrefix="ram-cal"
                onSelectDate={(isoDate) => {
                  setDraftTimetable((p) => ({ ...p, startDate: isoDate }));
                  setTableDirty(true);
                  setValidationErrors([]);
                  setShowStartDateCalendar(false);
                }}
              />
            </div>
          )}

          {/* Optional UTF-8 CSV Template Download & AI-Assisted Bulk Import (Mobile & Desktop) */}
          {!isTv && (
            <RamadanCsvImportSection
              timetable={draftTimetable}
              isHi={isHi}
              onApplyImportedTimetable={(nextTimetable, summaryMessage) => {
                setDraftTimetable(nextTimetable);
                setTableDirty(true);
                setDirtyDayKeys({});
                setRowErrors({});
                setValidationErrors([]);
                showStatus(summaryMessage);
              }}
            />
          )}

          {/* Completion & Missing Dates Status Bar */}
          <div
            data-testid="ramadan-completion-summary"
            className={`rounded-lg px-2.5 py-1.5 text-[10.5px] flex flex-wrap items-center justify-between gap-2 border ${
              liveValidation.missingDates.length === 0 && liveValidation.invalidDates.length === 0
                ? 'bg-[#073324] border-[#2FE6A1]/40 text-[#2FE6A1]'
                : 'bg-[#2b1f07] border-[#F5C518]/45 text-[#FFE27A]'
            }`}
          >
            <span className="font-bold">
              {isHi
                ? `पूर्ण प्रविष्टियाँ: ${liveValidation.completedDays} / ${liveValidation.totalDays} दिन`
                : `Completed: ${liveValidation.completedDays} / ${liveValidation.totalDays} days`}
            </span>
            {liveValidation.missingDates.length > 0 && (
              <span className="truncate max-w-full">
                {isHi ? 'बाक़ी तारीख़ें:' : 'Needs entries:'}{' '}
                {liveValidation.missingDates
                  .slice(0, 6)
                  .map((m) => `Day ${m.day} (${m.date})`)
                  .join(', ')}
                {liveValidation.missingDates.length > 6
                  ? ` +${liveValidation.missingDates.length - 6} more`
                  : ''}
              </span>
            )}
          </div>

          {/* Explicit Validation Errors Banner */}
          {validationErrors.length > 0 && (
            <div
              data-testid="ramadan-validation-errors"
              className="bg-red-950/70 border border-red-400/60 rounded-lg px-2.5 py-1.5 text-[10.5px] text-red-200 flex flex-col gap-0.5"
            >
              {validationErrors.map((err, i) => (
                <div key={i} className="flex items-start gap-1.5">
                  <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0 mt-0.5" />
                  <span>{err}</span>
                </div>
              ))}
            </div>
          )}

          {/* Full Month Scrollable Daily Timing Entry Table */}
          <div
            data-testid="ramadan-timetable-table-wrap"
            className={`border border-[#144f40] rounded-lg overflow-auto bg-[#031B15] ${
              isTv ? 'max-h-[220px]' : 'max-h-[420px]'
            }`}
          >
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 bg-[#073227] text-[#cfe3dc] text-[10px] uppercase tracking-wider z-10">
                <tr>
                  <th className="py-1.5 px-2 border-b border-[#144f40]">
                    {isHi ? 'तारीख़' : 'Date'}
                  </th>
                  <th className="py-1.5 px-2 border-b border-[#144f40]">
                    {isHi ? 'दिन' : 'Day'}
                  </th>
                  <th className="py-1.5 px-2 border-b border-[#144f40]">
                    {isHi ? 'सेहरी आख़िरी (HH:MM)' : 'Sehri End (HH:MM)'}
                  </th>
                  <th className="py-1.5 px-2 border-b border-[#144f40]">
                    {isHi ? 'इफ़्तार (HH:MM)' : 'Iftar (HH:MM)'}
                  </th>
                  <th className="py-1.5 px-2 border-b border-[#144f40] text-right">
                    {isHi ? 'एक्शन' : 'Actions'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#0f3d32] text-[11px]">
                {scheduleRows.map((row) => {
                  const isTodayRow = row.date === todayDateKey;
                  const isRowDirty = Boolean(dirtyDayKeys[row.date]);
                  const hasErr = Boolean(
                    rowErrors[row.date] || row.invalidSehri || row.invalidIftar
                  );
                  const sehri12 = isValidStrictHHMM(row.sehriEnd) ? fmt12(row.sehriEnd) : null;
                  const iftar12 = isValidStrictHHMM(row.iftar) ? fmt12(row.iftar) : null;

                  return (
                    <tr
                      key={row.date}
                      data-testid={`ramadan-row-${row.day}`}
                      className={`${
                        isTodayRow
                          ? 'bg-[#173a1b]/70'
                          : hasErr
                          ? 'bg-red-950/30'
                          : !row.isComplete
                          ? 'bg-[#1c1a0a]/40'
                          : 'hover:bg-[#062920]'
                      }`}
                    >
                      {/* Date */}
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        <div className="font-bold text-white flex items-center gap-1">
                          <span>Ramadan {row.day}</span>
                          {isTodayRow && (
                            <span className="text-[8.5px] px-1 py-0.5 rounded bg-[#F5C518] text-black font-black">
                              {isHi ? 'आज' : 'TODAY'}
                            </span>
                          )}
                        </div>
                        <div className="text-[9.5px] text-[#9ec4b8] android-num">
                          {getWeekdayShortForIsoDate(row.date)} • {row.date}
                        </div>
                      </td>

                      {/* Day */}
                      <td className="py-1.5 px-2 whitespace-nowrap text-[#cfe3dc] font-semibold">
                        <div>{row.isLastDay ? `Day ${row.day} (Last)` : `Day ${row.day}`}</div>
                        {!row.isComplete && (
                          <span className="text-[9px] font-bold text-[#F5C518]">
                            {row.invalidSehri || row.invalidIftar
                              ? isHi
                                ? 'अमान्य'
                                : 'Invalid'
                              : isHi
                              ? 'अधूरा'
                              : 'Missing'}
                          </span>
                        )}
                      </td>

                      {/* Sehri End Input + +/- 1m */}
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Decrease Day ${row.day} Sehri`}
                            {...tvBtnProps(`btn-ram-sehri-minus-${row.day}`, 10 + row.day, 0)}
                            onClick={() => {
                              markFocus(`btn-ram-sehri-minus-${row.day}`);
                              stepLocalRowTime(row.date, 'sehriEnd', -1);
                            }}
                            className={`w-5 h-6 rounded bg-[#0c352b] hover:bg-[#144d3f] text-white font-bold text-xs cursor-pointer ${tvFocusRing(`btn-ram-sehri-minus-${row.day}`)}`}
                          >
                            −
                          </button>
                          <input
                            type="text"
                            data-testid={`input-ram-sehri-${row.day}`}
                            tabIndex={isTv ? -1 : 0}
                            placeholder="04:42"
                            value={row.sehriEnd}
                            onChange={(e) =>
                              updateLocalRowField(row.date, 'sehriEnd', e.target.value)
                            }
                            className={`w-[54px] px-1.5 py-0.5 rounded text-center text-[11px] font-bold android-num focus:outline-none ${
                              row.invalidSehri
                                ? 'bg-red-950 border border-red-400 text-red-200'
                                : row.missingSehri
                                ? 'bg-[#07261e] border border-[#F5C518]/60 text-white'
                                : 'bg-[#072e24] border border-[#1f594b] text-white'
                            }`}
                          />
                          <button
                            type="button"
                            aria-label={`Increase Day ${row.day} Sehri`}
                            {...tvBtnProps(`btn-ram-sehri-plus-${row.day}`, 10 + row.day, 1)}
                            onClick={() => {
                              markFocus(`btn-ram-sehri-plus-${row.day}`);
                              stepLocalRowTime(row.date, 'sehriEnd', 1);
                            }}
                            className={`w-5 h-6 rounded bg-[#0c352b] hover:bg-[#144d3f] text-white font-bold text-xs cursor-pointer ${tvFocusRing(`btn-ram-sehri-plus-${row.day}`)}`}
                          >
                            +
                          </button>
                          {sehri12 && (
                            <span className="text-[9.5px] text-[#9ec4b8] android-num hidden sm:inline">
                              {sehri12.time} {sehri12.period}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Iftar Input + +/- 1m */}
                      <td className="py-1.5 px-2 whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label={`Decrease Day ${row.day} Iftar`}
                            {...tvBtnProps(`btn-ram-iftar-minus-${row.day}`, 10 + row.day, 2)}
                            onClick={() => {
                              markFocus(`btn-ram-iftar-minus-${row.day}`);
                              stepLocalRowTime(row.date, 'iftar', -1);
                            }}
                            className={`w-5 h-6 rounded bg-[#0c352b] hover:bg-[#144d3f] text-white font-bold text-xs cursor-pointer ${tvFocusRing(`btn-ram-iftar-minus-${row.day}`)}`}
                          >
                            −
                          </button>
                          <input
                            type="text"
                            data-testid={`input-ram-iftar-${row.day}`}
                            tabIndex={isTv ? -1 : 0}
                            placeholder="17:09"
                            value={row.iftar}
                            onChange={(e) =>
                              updateLocalRowField(row.date, 'iftar', e.target.value)
                            }
                            className={`w-[54px] px-1.5 py-0.5 rounded text-center text-[11px] font-bold android-num focus:outline-none ${
                              row.invalidIftar
                                ? 'bg-red-950 border border-red-400 text-red-200'
                                : row.missingIftar
                                ? 'bg-[#07261e] border border-[#F5C518]/60 text-[#FFE27A]'
                                : 'bg-[#072e24] border border-[#1f594b] text-[#F5C518]'
                            }`}
                          />
                          <button
                            type="button"
                            aria-label={`Increase Day ${row.day} Iftar`}
                            {...tvBtnProps(`btn-ram-iftar-plus-${row.day}`, 10 + row.day, 3)}
                            onClick={() => {
                              markFocus(`btn-ram-iftar-plus-${row.day}`);
                              stepLocalRowTime(row.date, 'iftar', 1);
                            }}
                            className={`w-5 h-6 rounded bg-[#0c352b] hover:bg-[#144d3f] text-white font-bold text-xs cursor-pointer ${tvFocusRing(`btn-ram-iftar-plus-${row.day}`)}`}
                          >
                            +
                          </button>
                          {iftar12 && (
                            <span className="text-[9.5px] text-[#FFE27A]/80 android-num hidden sm:inline">
                              {iftar12.time} {iftar12.period}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Actions: Copy Prev + Save Day */}
                      <td className="py-1.5 px-2 whitespace-nowrap text-right">
                        <div className="inline-flex items-center gap-1">
                          {row.day > 1 && (
                            <button
                              type="button"
                              data-testid={`btn-ram-copy-prev-${row.day}`}
                              {...tvBtnProps(`btn-ram-copy-prev-${row.day}`, 10 + row.day, 4)}
                              title={
                                isHi
                                  ? 'पिछले दिन का समय कॉपी करें'
                                  : "Copy previous day's timings"
                              }
                              onClick={() => {
                                markFocus(`btn-ram-copy-prev-${row.day}`);
                                handleCopyPreviousDay(row.date);
                              }}
                              className={`px-1.5 py-0.5 rounded bg-[#0c352b] hover:bg-[#144d3f] border border-[#1f594b] text-[9.5px] font-bold text-[#cfe3dc] inline-flex items-center gap-0.5 cursor-pointer ${tvFocusRing(`btn-ram-copy-prev-${row.day}`)}`}
                            >
                              <Copy className="w-2.5 h-2.5" />
                              {isHi ? 'कॉपी' : 'Prev'}
                            </button>
                          )}
                          <button
                            type="button"
                            data-testid={`btn-ram-save-day-${row.day}`}
                            {...tvBtnProps(`btn-ram-save-day-${row.day}`, 10 + row.day, 5)}
                            onClick={() => {
                              markFocus(`btn-ram-save-day-${row.day}`);
                              handleSaveSingleDay(row.day, row.date);
                            }}
                            className={`px-2 py-0.5 rounded text-[9.5px] font-extrabold cursor-pointer ${
                              isRowDirty
                                ? 'bg-[#F5C518] text-black'
                                : 'bg-[#0b4235] text-[#2FE6A1] border border-[#2FE6A1]/35 hover:bg-[#125948]'
                            } ${tvFocusRing(`btn-ram-save-day-${row.day}`)}`}
                          >
                            {isHi ? 'सेव' : 'Save'}
                          </button>
                        </div>
                        {rowErrors[row.date] && (
                          <div className="text-[9px] text-red-300 mt-0.5 max-w-[160px] truncate">
                            {rowErrors[row.date]}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }
);

SehriIftarSettingsPanel.displayName = 'SehriIftarSettingsPanel';
