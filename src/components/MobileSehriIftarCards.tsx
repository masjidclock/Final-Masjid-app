import React, { useMemo, useRef } from 'react';
import { Bell, BellOff, Check, Sun, X, ShieldCheck, Minus, Plus } from 'lucide-react';
import {
  fmt12,
  shiftHHMM,
  formatCountdownHMS,
  SEHRI_IFTAR_ADVANCE_PRESETS,
  clampAlertAdvanceMinutes,
  type MobileSehriIftarState,
  type SehriIftarNotificationPrefs,
} from '../utils/prayerLogic';
import { useAnimatedPresence, useSwipeToDismissSheet } from '../utils/mobileTransitions';

interface MobileSehriIftarCardsProps {
  state: MobileSehriIftarState;
  alertsMasterEnabled: boolean;
  prefs: SehriIftarNotificationPrefs;
  isSettingsOpen: boolean;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
  onUpdatePrefs: (patch: Partial<SehriIftarNotificationPrefs>) => void;
  onEnableMasterAlerts: () => void;
  onRequestBrowserPermission: () => void;
  onTestAlert: (kind: 'SEHRI' | 'IFTAR') => void;
  browserNotificationPermission: NotificationPermission | 'unsupported';
  isNativeAndroidApk: boolean;
  sheetOnly?: boolean;
}

function toHindiPeriod(period: string): string {
  return period === 'AM' ? 'सुबह' : 'शाम';
}

function formatHindi12hLabel(hhmm: string): { time: string; periodHi: string; fullHi: string } {
  const f = fmt12(hhmm);
  const periodHi = toHindiPeriod(f.period);
  return { time: f.time, periodHi, fullHi: `${f.time} ${periodHi}` };
}

function summarizeAlertSettingHi(
  masterEnabled: boolean,
  eventEnabled: boolean,
  advanceMin: number,
  atExactTime: boolean
): string {
  if (!masterEnabled || !eventEnabled) return 'अलर्ट बंद';
  if (advanceMin > 0 && atExactTime) return `${advanceMin} मि. पहले · वक़्त पर`;
  if (advanceMin > 0) return `${advanceMin} मि. पहले`;
  if (atExactTime) return 'ठीक वक़्त पर';
  return 'अलर्ट बंद';
}

/** Custom Islamic Ramadan Lantern (Fanoos / फ़ानूस) symbol for the Sehri card */
const SehriLanternIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    className={className}
  >
    <path d="M12 2.2v1.6" />
    <path d="M9 6.6c0-1.5 1.35-2.7 3-2.7s3 1.2 3 2.7" />
    <path d="M7.2 6.8h9.6" />
    <path d="M8.2 6.8 6.8 14.1c-.2 1.1.5 2.2 1.6 2.5l1.1.4h5l1.1-.4c1.1-.3 1.8-1.4 1.6-2.5L15.8 6.8" />
    <path
      d="M12 9.9c.95 1.15 1.35 1.95 1.35 2.7a1.35 1.35 0 1 1-2.7 0c0-.75.4-1.55 1.35-2.7Z"
      fill="currentColor"
      stroke="none"
    />
    <path d="M8.6 17h6.8l1.1 2.2h-9l1.1-2.2Z" />
    <path d="M9.5 21.2h5" />
  </svg>
);

/** Subtle Islamic 8-point star geometric ornament (inline SVG, zero external assets) */
const IslamicStarOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <g stroke="currentColor" strokeWidth="1.1">
      <rect x="24" y="24" width="72" height="72" rx="4" />
      <rect x="24" y="24" width="72" height="72" rx="4" transform="rotate(45 60 60)" />
      <circle cx="60" cy="60" r="24" />
      <circle cx="60" cy="60" r="10" />
    </g>
  </svg>
);

/** Subtle Islamic twilight arch ornament for the Iftar card */
const IslamicArchOrnament: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    aria-hidden="true"
    className={`pointer-events-none select-none ${className}`}
  >
    <path
      d="M20 108V58C20 34 40 18 60 8C80 18 100 34 100 58V108"
      stroke="currentColor"
      strokeWidth="1.2"
    />
    <path
      d="M32 108V62C32 43 46 30 60 22C74 30 88 43 88 62V108"
      stroke="currentColor"
      strokeWidth="0.9"
    />
    <circle cx="60" cy="52" r="13" stroke="currentColor" strokeWidth="1" />
  </svg>
);

export const MobileSehriIftarCards: React.FC<MobileSehriIftarCardsProps> = ({
  state,
  alertsMasterEnabled,
  prefs,
  isSettingsOpen,
  onOpenSettings,
  onCloseSettings,
  onUpdatePrefs,
  onEnableMasterAlerts,
  onRequestBrowserPermission,
  onTestAlert,
  browserNotificationPermission,
  isNativeAndroidApk,
  sheetOnly = false,
}) => {
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const sheetPresence = useAnimatedPresence(isSettingsOpen, 280);
  const sheetSwipe = useSwipeToDismissSheet({
    isOpen: isSettingsOpen,
    onClose: onCloseSettings,
    scrollContainerRef: sheetRef,
  });

  const sehriTime = useMemo(
    () => formatHindi12hLabel(state.sehri.targetHHMM),
    [state.sehri.targetHHMM]
  );
  const iftarTime = useMemo(
    () => formatHindi12hLabel(state.iftar.targetHHMM),
    [state.iftar.targetHHMM]
  );

  const sehriAdvancePreview = useMemo(() => {
    if (!prefs.sehriEnabled || prefs.sehriAdvanceMin <= 0) return null;
    const shifted = shiftHHMM(state.sehri.targetHHMM, -prefs.sehriAdvanceMin);
    return shifted ? formatHindi12hLabel(shifted).fullHi : null;
  }, [prefs.sehriEnabled, prefs.sehriAdvanceMin, state.sehri.targetHHMM]);

  const iftarAdvancePreview = useMemo(() => {
    if (!prefs.iftarEnabled || prefs.iftarAdvanceMin <= 0) return null;
    const shifted = shiftHHMM(state.iftar.targetHHMM, -prefs.iftarAdvanceMin);
    return shifted ? formatHindi12hLabel(shifted).fullHi : null;
  }, [prefs.iftarEnabled, prefs.iftarAdvanceMin, state.iftar.targetHHMM]);

  const sehriAlertLabel = summarizeAlertSettingHi(
    alertsMasterEnabled,
    prefs.sehriEnabled,
    prefs.sehriAdvanceMin,
    prefs.sehriAtEndTime
  );
  const iftarAlertLabel = summarizeAlertSettingHi(
    alertsMasterEnabled,
    prefs.iftarEnabled,
    prefs.iftarAdvanceMin,
    prefs.iftarAtStartTime
  );

  const sehriHighlighted = state.sehri.isHighlighted;
  const iftarHighlighted = state.iftar.isHighlighted;

  const sehriStatusHi =
    state.phase === 'BEFORE_SEHRI'
      ? 'जारी'
      : state.phase === 'FASTING_TO_IFTAR'
      ? 'समाप्त · कल'
      : 'कल · फ़ज्र';

  const iftarStatusHi =
    state.phase === 'BEFORE_SEHRI'
      ? 'आज · मग़रिब'
      : state.phase === 'FASTING_TO_IFTAR'
      ? 'मग़रिब पर'
      : 'शुरू · कल';

  const alertsBtnSummary = useMemo(() => {
    if (!alertsMasterEnabled || (!prefs.sehriEnabled && !prefs.iftarEnabled)) {
      return 'अलर्ट बंद';
    }
    const sTag = prefs.sehriEnabled
      ? prefs.sehriAdvanceMin > 0
        ? `${prefs.sehriAdvanceMin}मि`
        : 'वक़्त'
      : 'बंद';
    const iTag = prefs.iftarEnabled
      ? prefs.iftarAdvanceMin > 0
        ? `${prefs.iftarAdvanceMin}मि`
        : 'वक़्त'
      : 'बंद';
    return `अलर्ट · ${sTag}/${iTag}`;
  }, [alertsMasterEnabled, prefs.sehriEnabled, prefs.sehriAdvanceMin, prefs.iftarEnabled, prefs.iftarAdvanceMin]);

  return (
    <section aria-label="सेहरी व इफ़्तार लाइव काउंटडाउन" className={sheetOnly ? '' : 'space-y-2.5'}>
      {!sheetOnly && (
      <>
      {/* Compact Section Header */}
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <h3 className="text-sm font-extrabold text-amber-300 tracking-wide truncate">
            सेहरी व इफ़्तार
          </h3>
          <span aria-hidden="true" className="text-[#4a7c70] text-xs">
            ·
          </span>
          <span className="text-[11.5px] font-semibold text-[#a8c4bb] truncate">
            {state.isRamadan && state.rozaDay
              ? `रमज़ान रोज़ा ${state.rozaDay}`
              : 'रोज़ा औक़ात'}
          </span>
        </div>

        <button
          type="button"
          data-testid="sehri-iftar-alerts-btn"
          onClick={onOpenSettings}
          aria-label={`सेहरी व इफ़्तार अलर्ट सेटिंग्स (${sehriAlertLabel}, ${iftarAlertLabel})`}
          className="min-h-[34px] px-2.5 py-1 rounded-xl bg-[#07302a] hover:bg-[#0b433a] active:scale-[0.98] border border-[#1a6859] text-amber-300 text-[11px] font-bold flex items-center gap-1.5 transition-transform duration-150 cursor-pointer shrink-0 whitespace-nowrap touch-manipulation"
        >
          {alertsMasterEnabled && (prefs.sehriEnabled || prefs.iftarEnabled) ? (
            <Bell className="w-3.5 h-3.5 shrink-0" />
          ) : (
            <BellOff className="w-3.5 h-3.5 shrink-0 text-[#8fb3a8]" />
          )}
          <span data-testid="sehri-iftar-alerts-summary">{alertsBtnSummary}</span>
        </button>
      </div>

      {/* Compact Dual Countdown Cards — Matched to Regular Prayer Card Size */}
      <div className="grid grid-cols-2 gap-3 items-stretch">
        {/* 1. SEHRI COUNTDOWN CARD (Same compact size as regular prayer cards) */}
        <article
          data-testid="mobile-sehri-card"
          data-highlighted={sehriHighlighted ? 'true' : 'false'}
          data-phase={state.phase}
          className={`relative rounded-2xl p-3.5 flex flex-col justify-between transition-colors duration-300 ${
            sehriHighlighted
              ? 'bg-gradient-to-br from-[#0b2240] via-[#07293c] to-[#06312d] border-2 border-amber-400 ring-2 ring-amber-400/20 shadow-lg'
              : 'bg-gradient-to-br from-[#07192d] via-[#062230] to-[#052420] border border-[#14584b]'
          }`}
        >
          {/* Clipped Decorative Ornament Layer */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
            <IslamicStarOrnament
              className={`absolute -right-5 -top-5 w-20 h-20 transition-opacity duration-300 ${
                sehriHighlighted ? 'text-sky-300 opacity-[0.12]' : 'text-sky-200 opacity-[0.06]'
              }`}
            />
          </div>

          {/* Floating Active Badge (matches regular prayer card's अगली/मौजूदा badge) */}
          {sehriHighlighted && (
            <span className="absolute -top-2.5 right-3 z-20 px-2.5 py-0.5 rounded-md bg-[#07120D] border border-[#F5C518] text-white text-[10px] font-bold shadow">
              अगला
            </span>
          )}

          {/* Header Row: Custom Fanoos Lantern Icon + सेहरी + Status */}
          <div className="relative z-10 flex items-center justify-between gap-1 border-b border-white/15 pb-1.5 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div
                data-testid="mobile-sehri-symbol"
                className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                  sehriHighlighted
                    ? 'bg-sky-400/15 border-sky-300/45 text-[#F5C518]'
                    : 'bg-[#041724] border-[#164b46] text-sky-300/90'
                }`}
              >
                <SehriLanternIcon className="w-3.5 h-3.5" />
              </div>
              <span
                className={`text-lg font-extrabold leading-snug pt-0.5 ${
                  sehriHighlighted ? 'text-[#F5C518]' : 'text-white'
                }`}
              >
                सेहरी
              </span>
            </div>
            <span
              data-testid="mobile-sehri-status"
              className={`text-[10px] font-bold whitespace-nowrap truncate ${
                sehriHighlighted ? 'text-amber-200' : 'text-[#a8c4bb]'
              }`}
            >
              {sehriStatusHi}
            </span>
          </div>

          {/* Row 1: Exact Sehri Time (matches regular prayer अज़ान row) */}
          <div className="relative z-10 flex items-center justify-between text-xs py-0.5">
            <span className="text-[#c6dfd7] font-semibold whitespace-nowrap">
              {state.sehri.isNextDayTarget ? 'कल' : 'फ़ज्र'}
            </span>
            <span
              data-testid="mobile-sehri-time"
              className="text-white font-extrabold text-sm tabular-nums whitespace-nowrap"
            >
              {sehriTime.time}{' '}
              <span className="text-[10px] font-normal text-sky-200">{sehriTime.periodHi}</span>
            </span>
          </div>

          {/* Row 2: Live 1-Second Countdown (matches regular prayer जमात row) */}
          <div className="relative z-10 flex items-center justify-between text-xs py-0.5">
            <span className="text-[#c6dfd7] font-semibold whitespace-nowrap">बाक़ी</span>
            <span
              data-testid="mobile-sehri-countdown"
              className={`font-sans tabular-nums font-black text-lg sm:text-xl leading-none tracking-tight whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${
                sehriHighlighted ? 'text-[#F5C518]' : 'text-sky-200'
              }`}
            >
              {formatCountdownHMS(state.sehri.remainingSecs)}
            </span>
          </div>

          {/* Ultra-Slim Progress Hairline */}
          <div className="relative z-10 mt-1.5 h-[3px] w-full rounded-full bg-black/35 overflow-hidden">
            <div
              className={`h-full w-full origin-left rounded-full transition-transform duration-700 ease-out ${
                sehriHighlighted
                  ? 'bg-gradient-to-r from-sky-400 via-amber-300 to-amber-400'
                  : 'bg-sky-400/50'
              }`}
              style={{ transform: `scaleX(${Math.max(0.03, state.sehri.progressRatio)})` }}
            />
          </div>
        </article>

        {/* 2. IFTAR COUNTDOWN CARD (Same compact size as regular prayer cards) */}
        <article
          data-testid="mobile-iftar-card"
          data-highlighted={iftarHighlighted ? 'true' : 'false'}
          data-phase={state.phase}
          className={`relative rounded-2xl p-3.5 flex flex-col justify-between transition-colors duration-300 ${
            iftarHighlighted
              ? 'bg-gradient-to-br from-[#2b1a07] via-[#1f260d] to-[#073127] border-2 border-amber-400 ring-2 ring-amber-400/20 shadow-lg'
              : 'bg-gradient-to-br from-[#1b1408] via-[#141f11] to-[#05241f] border border-[#14584b]'
          }`}
        >
          {/* Clipped Decorative Ornament Layer */}
          <div aria-hidden="true" className="absolute inset-0 overflow-hidden rounded-2xl pointer-events-none">
            <IslamicArchOrnament
              className={`absolute -right-4 -top-4 w-20 h-20 transition-opacity duration-300 ${
                iftarHighlighted ? 'text-amber-300 opacity-[0.13]' : 'text-amber-200 opacity-[0.06]'
              }`}
            />
          </div>

          {/* Floating Active Badge (matches regular prayer card's अगली/मौजूदा badge) */}
          {iftarHighlighted && (
            <span className="absolute -top-2.5 right-3 z-20 px-2.5 py-0.5 rounded-md bg-[#07120D] border border-[#F5C518] text-white text-[10px] font-bold shadow">
              अगला
            </span>
          )}

          {/* Header Row: Sun Icon + इफ़्तार + Status */}
          <div className="relative z-10 flex items-center justify-between gap-1 border-b border-white/15 pb-1.5 mb-1.5">
            <div className="flex items-center gap-1.5 min-w-0">
              <div
                className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 border ${
                  iftarHighlighted
                    ? 'bg-amber-400/20 border-amber-300/50 text-[#F5C518]'
                    : 'bg-[#1a1508] border-[#3d341c] text-amber-300/80'
                }`}
              >
                <Sun className="w-3.5 h-3.5" />
              </div>
              <span
                className={`text-lg font-extrabold leading-snug pt-0.5 ${
                  iftarHighlighted ? 'text-[#F5C518]' : 'text-white'
                }`}
              >
                इफ़्तार
              </span>
            </div>
            <span
              data-testid="mobile-iftar-status"
              className={`text-[10px] font-bold whitespace-nowrap truncate ${
                iftarHighlighted ? 'text-amber-200' : 'text-[#a8c4bb]'
              }`}
            >
              {iftarStatusHi}
            </span>
          </div>

          {/* Row 1: Exact Iftar Time (matches regular prayer अज़ान row) */}
          <div className="relative z-10 flex items-center justify-between text-xs py-0.5">
            <span className="text-[#c6dfd7] font-semibold whitespace-nowrap">
              {state.iftar.isNextDayTarget ? 'कल' : 'मग़रिब'}
            </span>
            <span
              data-testid="mobile-iftar-time"
              className="text-white font-extrabold text-sm tabular-nums whitespace-nowrap"
            >
              {iftarTime.time}{' '}
              <span className="text-[10px] font-normal text-amber-200">{iftarTime.periodHi}</span>
            </span>
          </div>

          {/* Row 2: Live 1-Second Countdown (matches regular prayer जमात row) */}
          <div className="relative z-10 flex items-center justify-between text-xs py-0.5">
            <span className="text-[#c6dfd7] font-semibold whitespace-nowrap">बाक़ी</span>
            <span
              data-testid="mobile-iftar-countdown"
              className={`font-sans tabular-nums font-black text-lg sm:text-xl leading-none tracking-tight whitespace-nowrap drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)] ${
                iftarHighlighted ? 'text-[#F5C518]' : 'text-emerald-300'
              }`}
            >
              {formatCountdownHMS(state.iftar.remainingSecs)}
            </span>
          </div>

          {/* Ultra-Slim Progress Hairline */}
          <div className="relative z-10 mt-1.5 h-[3px] w-full rounded-full bg-black/35 overflow-hidden">
            <div
              className={`h-full w-full origin-left rounded-full transition-transform duration-700 ease-out ${
                iftarHighlighted
                  ? 'bg-gradient-to-r from-amber-500 via-amber-300 to-emerald-400'
                  : 'bg-amber-400/45'
              }`}
              style={{ transform: `scaleX(${Math.max(0.03, state.iftar.progressRatio)})` }}
            />
          </div>
        </article>
      </div>

      {/* Separate Sehri & Iftar Notification Settings Sheet (Hindi) */}
      </>
      )}

      {sheetPresence.shouldRender && (
        <div
          className={`fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 mobile-sheet-backdrop ${
            sheetPresence.isEntered ? '' : 'pointer-events-none'
          }`}
          style={{
            opacity: sheetPresence.isEntered ? sheetSwipe.backdropOpacityFactor : 0,
          }}
          role="dialog"
          aria-modal="true"
          aria-label="सेहरी व इफ़्तार अलर्ट सेटिंग्स"
          data-testid="sehri-iftar-settings-sheet"
          onClick={onCloseSettings}
        >
          <div
            ref={sheetRef}
            {...sheetSwipe.sheetTouchHandlers}
            className={`w-full sm:max-w-lg max-h-[90dvh] overflow-y-auto mobile-no-scrollbar bg-[#041d17] border-t sm:border border-[#1a6859] rounded-t-3xl sm:rounded-3xl p-3.5 pb-[calc(18px+env(safe-area-inset-bottom,0px))] sm:p-5 space-y-3 shadow-2xl mobile-sheet-panel ${
              sheetSwipe.isDragging ? 'mobile-sheet-panel-dragging' : ''
            }`}
            style={{
              transform: sheetSwipe.isDragging
                ? `translate3d(0, ${sheetSwipe.dragOffsetY}px, 0)`
                : sheetPresence.isEntered
                ? 'translate3d(0, 0, 0) scale(1)'
                : 'translate3d(0, 100%, 0)',
              opacity: sheetPresence.isEntered ? 1 : 0.88,
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Mobile Sheet Grab Handle & Header */}
            <div
              data-sheet-drag-handle="true"
              className="-mx-2 px-2 pt-0.5 cursor-grab active:cursor-grabbing sm:cursor-default touch-none sm:touch-auto"
            >
              <div
                aria-hidden="true"
                className="w-11 h-1.5 bg-[#2a7f6d] rounded-full mx-auto mb-2.5 sm:hidden"
              />

              {/* Sheet Header */}
              <div className="flex items-start justify-between gap-3 border-b border-[#14584b] pb-2.5">
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-white leading-tight">
                    सेहरी व इफ़्तार अलर्ट
                  </h2>
                  <p className="text-xs text-[#a8c4bb] mt-0.5">
                    सेहरी (फ़ज्र) और इफ़्तार (मग़रिब) के लिए अलग-अलग अग्रिम अलर्ट सेट करें
                  </p>
                </div>
                <button
                  type="button"
                  data-testid="close-sehri-iftar-settings"
                  onClick={onCloseSettings}
                  aria-label="अलर्ट सेटिंग्स बंद करें"
                  className="min-w-[42px] min-h-[42px] rounded-xl bg-[#07302a] hover:bg-[#0c453c] border border-[#14584b] flex items-center justify-center text-[#d0e6df] cursor-pointer shrink-0 touch-manipulation mobile-tap-press"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Master Alerts Disabled Notice */}
            {!alertsMasterEnabled && (
              <div className="rounded-2xl bg-amber-500/10 border border-amber-400/50 p-3 flex items-center justify-between gap-3">
                <div className="text-xs text-amber-200 font-semibold leading-snug">
                  मुख्य नोटिफ़िकेशन अभी बंद हैं। सेहरी व इफ़्तार अलर्ट पाने के लिए इन्हें चालू करें।
                </div>
                <button
                  type="button"
                  onClick={onEnableMasterAlerts}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-amber-400 text-[#2a1c00] text-xs font-extrabold shrink-0 cursor-pointer whitespace-nowrap touch-manipulation"
                >
                  अलर्ट चालू करें
                </button>
              </div>
            )}

            {/* SEHRI NOTIFICATION SETTINGS */}
            <div
              data-testid="sehri-alert-settings"
              className="rounded-2xl bg-[#072638]/80 border border-sky-400/30 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-sky-400/15 border border-sky-300/35 flex items-center justify-center text-sky-200 shrink-0">
                    <SehriLanternIcon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white">सेहरी अलर्ट</div>
                    <div className="text-[11px] text-sky-200/80 tabular-nums">
                      सेहरी समाप्त: {sehriTime.fullHi}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.sehriEnabled}
                  data-testid="toggle-sehri-alerts"
                  onClick={() => onUpdatePrefs({ sehriEnabled: !prefs.sehriEnabled })}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 whitespace-nowrap touch-manipulation ${
                    prefs.sehriEnabled
                      ? 'bg-sky-400 text-[#041b2c]'
                      : 'bg-[#041c17] text-[#9abcb3] border border-[#14584b]'
                  }`}
                >
                  {prefs.sehriEnabled ? 'चालू' : 'बंद'}
                </button>
              </div>

              {prefs.sehriEnabled && (
                <div className="space-y-2.5 pt-0.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#d0e6df]">सेहरी ख़त्म होने से पहले अलर्ट</span>
                      <span
                        data-testid="sehri-advance-value"
                        className="font-mono tabular-nums font-extrabold text-sky-300"
                      >
                        {prefs.sehriAdvanceMin > 0 ? `${prefs.sehriAdvanceMin} मि.` : 'बंद'}
                      </span>
                    </div>

                    {/* Quick Preset Buttons */}
                    <div className="grid grid-cols-7 gap-1">
                      {SEHRI_IFTAR_ADVANCE_PRESETS.map((mins) => {
                        const active = prefs.sehriAdvanceMin === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            aria-pressed={active}
                            data-active={active ? 'true' : 'false'}
                            data-testid={`sehri-preset-${mins}`}
                            onClick={() => onUpdatePrefs({ sehriAdvanceMin: mins })}
                            className={`min-h-[36px] rounded-lg text-[11px] font-extrabold tabular-nums cursor-pointer touch-manipulation ${
                              active
                                ? 'bg-amber-400 text-[#2a1c00] border border-amber-300'
                                : 'bg-[#041826] text-[#c6dfd7] hover:bg-[#0a2c40] border border-[#184b63]/60'
                            }`}
                          >
                            {mins === 0 ? 'बंद' : `${mins}मि`}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Minute Fine-Tune Stepper */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#a8c4bb]">कस्टम समय (0–120 मिनट)</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="सेहरी अग्रिम मिनट घटाएँ"
                          onClick={() =>
                            onUpdatePrefs({
                              sehriAdvanceMin: clampAlertAdvanceMinutes(prefs.sehriAdvanceMin - 5, 15),
                            })
                          }
                          className="w-9 h-9 rounded-lg bg-[#041826] hover:bg-[#0c354d] border border-[#1b5670] flex items-center justify-center text-white cursor-pointer touch-manipulation"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-12 text-center font-mono tabular-nums text-xs font-black text-white">
                          {prefs.sehriAdvanceMin} मि.
                        </span>
                        <button
                          type="button"
                          aria-label="सेहरी अग्रिम मिनट बढ़ाएँ"
                          onClick={() =>
                            onUpdatePrefs({
                              sehriAdvanceMin: clampAlertAdvanceMinutes(prefs.sehriAdvanceMin + 5, 15),
                            })
                          }
                          className="w-9 h-9 rounded-lg bg-[#041826] hover:bg-[#0c354d] border border-[#1b5670] flex items-center justify-center text-white cursor-pointer touch-manipulation"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Exact Time Toggle */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={prefs.sehriAtEndTime}
                    data-testid="toggle-sehri-exact"
                    onClick={() => onUpdatePrefs({ sehriAtEndTime: !prefs.sehriAtEndTime })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#041826] border border-[#184b63]/70 flex items-center justify-between gap-2 text-left cursor-pointer touch-manipulation"
                  >
                    <span className="text-xs font-bold text-[#e2ece9]">
                      ठीक सेहरी ख़त्म होने पर अलर्ट ({sehriTime.fullHi})
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                        prefs.sehriAtEndTime
                          ? 'bg-emerald-400 border-emerald-300 text-[#042019]'
                          : 'bg-transparent border-[#4b7d75] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  {/* Live Preview */}
                  <div className="text-[11px] text-sky-200/90 tabular-nums">
                    तय समय:{' '}
                    {sehriAdvancePreview ? `${sehriAdvancePreview} (${prefs.sehriAdvanceMin} मि. पहले)` : ''}
                    {sehriAdvancePreview && prefs.sehriAtEndTime ? ' · ' : ''}
                    {prefs.sehriAtEndTime ? `${sehriTime.fullHi} (सेहरी समाप्त)` : ''}
                    {!sehriAdvancePreview && !prefs.sehriAtEndTime ? 'कोई सेहरी अलर्ट चुना नहीं गया' : ''}
                  </div>
                </div>
              )}
            </div>

            {/* IFTAR NOTIFICATION SETTINGS */}
            <div
              data-testid="iftar-alert-settings"
              className="rounded-2xl bg-[#241a08]/80 border border-amber-400/35 p-3 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-8 h-8 rounded-xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-amber-300 shrink-0">
                    <Sun className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-white">इफ़्तार अलर्ट</div>
                    <div className="text-[11px] text-amber-200/80 tabular-nums">
                      इफ़्तार शुरू: {iftarTime.fullHi}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={prefs.iftarEnabled}
                  data-testid="toggle-iftar-alerts"
                  onClick={() => onUpdatePrefs({ iftarEnabled: !prefs.iftarEnabled })}
                  className={`min-h-[38px] px-3.5 rounded-xl text-xs font-extrabold cursor-pointer shrink-0 whitespace-nowrap touch-manipulation ${
                    prefs.iftarEnabled
                      ? 'bg-amber-400 text-[#2a1c00]'
                      : 'bg-[#041c17] text-[#9abcb3] border border-[#14584b]'
                  }`}
                >
                  {prefs.iftarEnabled ? 'चालू' : 'बंद'}
                </button>
              </div>

              {prefs.iftarEnabled && (
                <div className="space-y-2.5 pt-0.5">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-[#e7dec6]">इफ़्तार से पहले अग्रिम अलर्ट</span>
                      <span
                        data-testid="iftar-advance-value"
                        className="font-mono tabular-nums font-extrabold text-amber-300"
                      >
                        {prefs.iftarAdvanceMin > 0 ? `${prefs.iftarAdvanceMin} मि.` : 'बंद'}
                      </span>
                    </div>

                    {/* Quick Preset Buttons */}
                    <div className="grid grid-cols-7 gap-1">
                      {SEHRI_IFTAR_ADVANCE_PRESETS.map((mins) => {
                        const active = prefs.iftarAdvanceMin === mins;
                        return (
                          <button
                            key={mins}
                            type="button"
                            aria-pressed={active}
                            data-active={active ? 'true' : 'false'}
                            data-testid={`iftar-preset-${mins}`}
                            onClick={() => onUpdatePrefs({ iftarAdvanceMin: mins })}
                            className={`min-h-[36px] rounded-lg text-[11px] font-extrabold tabular-nums cursor-pointer touch-manipulation ${
                              active
                                ? 'bg-amber-400 text-[#2a1c00] border border-amber-300'
                                : 'bg-[#1a1306] text-[#e7dec6] hover:bg-[#2c200b] border border-amber-400/25'
                            }`}
                          >
                            {mins === 0 ? 'बंद' : `${mins}मि`}
                          </button>
                        );
                      })}
                    </div>

                    {/* Custom Minute Fine-Tune Stepper */}
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <span className="text-[11px] text-[#c6baa0]">कस्टम समय (0–120 मिनट)</span>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          aria-label="इफ़्तार अग्रिम मिनट घटाएँ"
                          onClick={() =>
                            onUpdatePrefs({
                              iftarAdvanceMin: clampAlertAdvanceMinutes(prefs.iftarAdvanceMin - 5, 10),
                            })
                          }
                          className="w-9 h-9 rounded-lg bg-[#1a1306] hover:bg-[#2e220c] border border-amber-400/35 flex items-center justify-center text-white cursor-pointer touch-manipulation"
                        >
                          <Minus className="w-4 h-4" />
                        </button>
                        <span className="w-12 text-center font-mono tabular-nums text-xs font-black text-white">
                          {prefs.iftarAdvanceMin} मि.
                        </span>
                        <button
                          type="button"
                          aria-label="इफ़्तार अग्रिम मिनट बढ़ाएँ"
                          onClick={() =>
                            onUpdatePrefs({
                              iftarAdvanceMin: clampAlertAdvanceMinutes(prefs.iftarAdvanceMin + 5, 10),
                            })
                          }
                          className="w-9 h-9 rounded-lg bg-[#1a1306] hover:bg-[#2e220c] border border-amber-400/35 flex items-center justify-center text-white cursor-pointer touch-manipulation"
                        >
                          <Plus className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Exact Time Toggle */}
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={prefs.iftarAtStartTime}
                    data-testid="toggle-iftar-exact"
                    onClick={() => onUpdatePrefs({ iftarAtStartTime: !prefs.iftarAtStartTime })}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-[#1a1306] border border-amber-400/25 flex items-center justify-between gap-2 text-left cursor-pointer touch-manipulation"
                  >
                    <span className="text-xs font-bold text-[#f3ead4]">
                      ठीक इफ़्तार के वक़्त पर अलर्ट ({iftarTime.fullHi})
                    </span>
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center border shrink-0 ${
                        prefs.iftarAtStartTime
                          ? 'bg-emerald-400 border-emerald-300 text-[#042019]'
                          : 'bg-transparent border-[#7c6a43] text-transparent'
                      }`}
                    >
                      <Check className="w-3.5 h-3.5" />
                    </span>
                  </button>

                  {/* Live Preview */}
                  <div className="text-[11px] text-amber-200/90 tabular-nums">
                    तय समय:{' '}
                    {iftarAdvancePreview ? `${iftarAdvancePreview} (${prefs.iftarAdvanceMin} मि. पहले)` : ''}
                    {iftarAdvancePreview && prefs.iftarAtStartTime ? ' · ' : ''}
                    {prefs.iftarAtStartTime ? `${iftarTime.fullHi} (इफ़्तार)` : ''}
                    {!iftarAdvancePreview && !prefs.iftarAtStartTime ? 'कोई इफ़्तार अलर्ट चुना नहीं गया' : ''}
                  </div>
                </div>
              )}
            </div>

            {/* Background Delivery Status & Test Actions */}
            <div className="rounded-2xl bg-[#062922] border border-[#14584b] p-3 space-y-2">
              <div className="flex items-start gap-2.5">
                <ShieldCheck className="w-4 h-4 text-emerald-300 shrink-0 mt-0.5" />
                <div className="text-[11.5px] text-[#c6dfd7] leading-snug">
                  {isNativeAndroidApk
                    ? 'एंड्रॉइड अलार्म सिस्टम से जुड़ा है — ऐप बंद या स्क्रीन ऑफ होने पर भी समय पर अलर्ट आएगा।'
                    : browserNotificationPermission === 'granted'
                    ? 'बैकग्राउंड वेब अलर्ट चालू हैं। ऐप बंद होने पर पक्के अलर्ट के लिए मोबाइल APK इंस्टॉल करें।'
                    : 'समय पर सेहरी व इफ़्तार अलर्ट पाने के लिए ब्राउज़र नोटिफ़िकेशन की अनुमति दें।'}
                </div>
              </div>

              {!isNativeAndroidApk && browserNotificationPermission === 'default' && (
                <button
                  type="button"
                  onClick={onRequestBrowserPermission}
                  className="w-full min-h-[40px] px-3 py-2 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/50 text-xs font-extrabold text-emerald-200 cursor-pointer touch-manipulation"
                >
                  नोटिफ़िकेशन की अनुमति दें
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  data-testid="test-sehri-alert-btn"
                  onClick={() => onTestAlert('SEHRI')}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-[#07302a] hover:bg-[#0c453c] border border-[#1a6859] text-xs font-bold text-sky-200 cursor-pointer whitespace-nowrap touch-manipulation"
                >
                  सेहरी अलर्ट टेस्ट
                </button>
                <button
                  type="button"
                  data-testid="test-iftar-alert-btn"
                  onClick={() => onTestAlert('IFTAR')}
                  className="min-h-[40px] px-3 py-2 rounded-xl bg-[#07302a] hover:bg-[#0c453c] border border-[#1a6859] text-xs font-bold text-amber-200 cursor-pointer whitespace-nowrap touch-manipulation"
                >
                  इफ़्तार अलर्ट टेस्ट
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
