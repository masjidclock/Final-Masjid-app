import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Check,
  X,
  History,
  RotateCcw,
  Send,
  AlertTriangle,
  Sparkles,
} from 'lucide-react';
import type { MasjidConfig } from '../utils/prayerLogic';
import {
  applyVoicePrayerChanges,
  buildVoiceSuccessReply,
  formatVoiceChangesSummary,
  loadVoiceChangeHistory,
  revertVoicePrayerChanges,
  saveVoiceChangeHistory,
  type VoiceAssistantApiResponse,
  type VoiceChangeHistoryEntry,
  type VoiceLanguageStyle,
  type VoiceProposedChange,
} from '../utils/voiceAssistantLogic';

type VoiceAssistantPhase =
  | 'idle'
  | 'listening'
  | 'transcribing'
  | 'thinking'
  | 'confirming'
  | 'speaking';

interface ConversationTurn {
  role: 'user' | 'assistant';
  text: string;
}

interface SpeechRecognitionEventLike {
  results: ArrayLike<{
    isFinal: boolean;
    0?: { transcript?: string };
  }>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const EXAMPLE_COMMANDS = [
  'Fajr ki azaan ka time 5:15 kar do',
  'Asr ki azaan 10 minute aage kar do',
  'Fajr ka jamaat time kya hai?',
  'Sabhi namazon ki jamaat 5 minute aage kar do',
];

interface VoiceAssistantOverlayProps {
  config: MasjidConfig;
  isEn: boolean;
  onApplyConfig: (nextConfig: MasjidConfig) => void;
  onClose: () => void;
}

export const VoiceAssistantOverlay: React.FC<VoiceAssistantOverlayProps> = ({
  config,
  isEn,
  onApplyConfig,
  onClose,
}) => {
  const [phase, setPhase] = useState<VoiceAssistantPhase>('idle');
  const [liveTranscript, setLiveTranscript] = useState<string>('');
  const [manualInput, setManualInput] = useState<string>('');
  const [assistantReply, setAssistantReply] = useState<string>(() =>
    isEn
      ? 'Assalamu Alaikum! Speak naturally in Hindi or Hinglish to check or update any Athan or Jamaat time.'
      : 'अस्सलामु अलैकुम! अज़ान या जमात का वक़्त जानने या बदलने के लिए हिंदी या हिंग्लिश में बोलें।'
  );
  const [replyLanguage, setReplyLanguage] = useState<VoiceLanguageStyle>(isEn ? 'hinglish' : 'hi');
  const [pendingChanges, setPendingChanges] = useState<VoiceProposedChange[]>([]);
  const [pendingUtterance, setPendingUtterance] = useState<string>('');
  const [safetyWarning, setSafetyWarning] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [ttsEnabled, setTtsEnabled] = useState<boolean>(true);
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [historyEntries, setHistoryEntries] = useState<VoiceChangeHistoryEntry[]>(() =>
    loadVoiceChangeHistory()
  );
  const [conversation, setConversation] = useState<ConversationTurn[]>([]);

  const configRef = useRef<MasjidConfig>(config);
  configRef.current = config;
  const pendingChangesRef = useRef<VoiceProposedChange[]>(pendingChanges);
  pendingChangesRef.current = pendingChanges;
  const pendingUtteranceRef = useRef<string>(pendingUtterance);
  pendingUtteranceRef.current = pendingUtterance;
  const replyLanguageRef = useRef<VoiceLanguageStyle>(replyLanguage);
  replyLanguageRef.current = replyLanguage;
  const ttsEnabledRef = useRef<boolean>(ttsEnabled);
  ttsEnabledRef.current = ttsEnabled;
  const conversationRef = useRef<ConversationTurn[]>(conversation);
  conversationRef.current = conversation;
  const historyEntriesRef = useRef<VoiceChangeHistoryEntry[]>(historyEntries);
  historyEntriesRef.current = historyEntries;

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const ttsAudioRef = useRef<HTMLAudioElement | null>(null);
  const mountedRef = useRef<boolean>(true);

  const stopAudioPlayback = useCallback(() => {
    if (ttsAudioRef.current) {
      try {
        ttsAudioRef.current.pause();
        ttsAudioRef.current.currentTime = 0;
      } catch {
        // Ignore audio stop errors
      }
      ttsAudioRef.current = null;
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore speech synthesis cancel errors
      }
    }
  }, []);

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onend = null;
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.abort();
      } catch {
        // Ignore abort errors
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore stop errors
      }
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((t) => {
        try {
          t.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      mediaStreamRef.current = null;
    }
  }, []);

  const speakResponse = useCallback(
    async (text: string, langStyle: VoiceLanguageStyle, onFinished?: () => void) => {
      if (!ttsEnabledRef.current || !text.trim()) {
        onFinished?.();
        return;
      }
      stopAudioPlayback();
      setPhase('speaking');

      const fallbackBrowserTts = () => {
        if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
          try {
            const utter = new SpeechSynthesisUtterance(text);
            utter.lang = langStyle === 'en' ? 'en-IN' : 'hi-IN';
            utter.rate = 0.98;
            utter.onend = () => {
              if (!mountedRef.current) return;
              setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
              onFinished?.();
            };
            utter.onerror = () => {
              if (!mountedRef.current) return;
              setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
              onFinished?.();
            };
            window.speechSynthesis.speak(utter);
            return;
          } catch {
            // Fall through cleanly
          }
        }
        if (mountedRef.current) {
          setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          onFinished?.();
        }
      };

      try {
        const res = await fetch('/api/ai/voice-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text, language: langStyle }),
        });
        if (!mountedRef.current) return;
        if (!res.ok) {
          fallbackBrowserTts();
          return;
        }
        const data = await res.json();
        if (!mountedRef.current || !data?.ok || !data?.audioBase64) {
          fallbackBrowserTts();
          return;
        }
        const audio = new Audio(`data:${data.mimeType || 'audio/wav'};base64,${data.audioBase64}`);
        ttsAudioRef.current = audio;
        audio.onended = () => {
          if (!mountedRef.current) return;
          ttsAudioRef.current = null;
          setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          onFinished?.();
        };
        audio.onerror = () => {
          if (!mountedRef.current) return;
          ttsAudioRef.current = null;
          fallbackBrowserTts();
        };
        await audio.play().catch(() => {
          fallbackBrowserTts();
        });
      } catch {
        if (mountedRef.current) fallbackBrowserTts();
      }
    },
    [stopAudioPlayback]
  );

  const handleConfirmPending = useCallback(
    (overrideChanges?: VoiceProposedChange[]) => {
      const targetChanges = overrideChanges && overrideChanges.length > 0 ? overrideChanges : pendingChangesRef.current;
      if (targetChanges.length === 0) return;

      const updatedConfig = applyVoicePrayerChanges(configRef.current, targetChanges);
      onApplyConfig(updatedConfig);

      const lang = replyLanguageRef.current;
      const summary = formatVoiceChangesSummary(targetChanges, lang);
      const entry: VoiceChangeHistoryEntry = {
        id: `vc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        timestampIso: new Date().toISOString(),
        utterance: pendingUtteranceRef.current || summary,
        summary,
        changes: targetChanges,
        undone: false,
      };
      const nextHistory = [entry, ...historyEntriesRef.current].slice(0, 25);
      setHistoryEntries(nextHistory);
      saveVoiceChangeHistory(nextHistory);

      const successReply = buildVoiceSuccessReply(targetChanges, lang);
      setPendingChanges([]);
      setPendingUtterance('');
      setSafetyWarning(null);
      setErrorMessage(null);
      setAssistantReply(successReply);
      setConversation((prev) => [...prev.slice(-8), { role: 'assistant', text: successReply }]);
      setPhase('idle');
      void speakResponse(successReply, lang);
    },
    [onApplyConfig, speakResponse]
  );

  const handleCancelPending = useCallback(
    (customReply?: string) => {
      const lang = replyLanguageRef.current;
      const msg =
        customReply ||
        (lang === 'hi'
          ? 'ठीक है, बदलाव रद्द कर दिया गया है। कोई समय नहीं बदला गया।'
          : lang === 'en'
            ? 'Okay, cancelled. No prayer times were changed.'
            : 'Theek hai, badlav cancel kar diya gaya hai. Koi waqt nahi badla gaya.');
      setPendingChanges([]);
      setPendingUtterance('');
      setSafetyWarning(null);
      setErrorMessage(null);
      setAssistantReply(msg);
      setConversation((prev) => [...prev.slice(-8), { role: 'assistant', text: msg }]);
      setPhase('idle');
      void speakResponse(msg, lang);
    },
    [speakResponse]
  );

  const handleUndoHistoryEntry = useCallback(
    (entry: VoiceChangeHistoryEntry) => {
      if (!entry || entry.undone) return;
      const reverted = revertVoicePrayerChanges(configRef.current, entry);
      onApplyConfig(reverted);

      const nextHistory = historyEntriesRef.current.map((h) =>
        h.id === entry.id ? { ...h, undone: true } : h
      );
      setHistoryEntries(nextHistory);
      saveVoiceChangeHistory(nextHistory);

      const lang = replyLanguageRef.current;
      const undoMsg =
        lang === 'hi'
          ? `पिछला बदलाव वापस कर दिया गया है (${entry.summary})।`
          : lang === 'en'
            ? `Reverted previous change (${entry.summary}).`
            : `Pichla badlav undo kar diya gaya hai (${entry.summary}).`;
      setPendingChanges([]);
      setSafetyWarning(null);
      setErrorMessage(null);
      setAssistantReply(undoMsg);
      setPhase('idle');
      void speakResponse(undoMsg, lang);
    },
    [onApplyConfig, speakResponse]
  );

  const startListeningRef = useRef<() => void>(() => {});

  const processCommandText = useCallback(
    async (spokenText: string) => {
      const trimmed = spokenText.trim();
      if (!trimmed) {
        setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
        return;
      }

      stopListening();
      stopAudioPlayback();
      setErrorMessage(null);
      setLiveTranscript(trimmed);
      setPhase('thinking');

      const nextConv: ConversationTurn[] = [
        ...conversationRef.current.slice(-6),
        { role: 'user', text: trimmed },
      ];
      setConversation(nextConv);

      try {
        const res = await fetch('/api/ai/voice-command', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            utterance: trimmed,
            prayers: configRef.current.prayers,
            pendingChanges: pendingChangesRef.current,
            history: nextConv.slice(-6),
            appLanguage: isEn ? 'en' : 'hi',
          }),
        });
        const data = (await res.json()) as VoiceAssistantApiResponse;
        if (!mountedRef.current) return;

        if (!res.ok || !data.ok) {
          const msg = data?.error || 'Voice assistant could not process your request right now.';
          setErrorMessage(msg);
          setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          return;
        }

        const lang: VoiceLanguageStyle = data.language || (isEn ? 'hinglish' : 'hi');
        setReplyLanguage(lang);

        if (data.intent === 'confirm_pending' && (data.changes?.length || pendingChangesRef.current.length)) {
          handleConfirmPending(data.changes?.length ? data.changes : pendingChangesRef.current);
          return;
        }

        if (data.intent === 'cancel_pending') {
          handleCancelPending(data.replyText);
          return;
        }

        if (data.intent === 'undo_last') {
          const latestActive = historyEntriesRef.current.find((h) => !h.undone);
          if (latestActive) {
            handleUndoHistoryEntry(latestActive);
          } else {
            const noUndoMsg =
              lang === 'hi'
                ? 'वापस करने के लिए कोई पिछला बदलाव मौजूद नहीं है।'
                : 'Undo karne ke liye koi pichla badlav maujood nahi hai.';
            setAssistantReply(noUndoMsg);
            setPhase('idle');
            void speakResponse(noUndoMsg, lang);
          }
          return;
        }

        if (data.intent === 'propose_change' && Array.isArray(data.changes) && data.changes.length > 0) {
          setPendingChanges(data.changes);
          setPendingUtterance(trimmed);
          setSafetyWarning(data.safetyWarning || null);
          setAssistantReply(data.replyText);
          setConversation((prev) => [...prev.slice(-8), { role: 'assistant', text: data.replyText }]);
          setPhase('confirming');
          void speakResponse(data.replyText, lang);
          return;
        }

        // query_time, clarify, or unsupported
        if (data.intent !== 'clarify') {
          setPendingChanges([]);
          setSafetyWarning(null);
        }
        setAssistantReply(data.replyText);
        setConversation((prev) => [...prev.slice(-8), { role: 'assistant', text: data.replyText }]);
        setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
        void speakResponse(data.replyText, lang);
      } catch {
        if (!mountedRef.current) return;
        setErrorMessage('Network error contacting Voice Assistant. Please try again.');
        setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
      }
    },
    [
      handleCancelPending,
      handleConfirmPending,
      handleUndoHistoryEntry,
      isEn,
      speakResponse,
      stopAudioPlayback,
      stopListening,
    ]
  );

  const startMediaRecorderFallback = useCallback(async () => {
    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setErrorMessage(
        isEn
          ? 'Microphone speech recognition is unavailable in this browser. Type your Hindi/Hinglish command below or tap an example.'
          : 'इस ब्राउज़र में माइक्रोफ़ोन उपलब्ध नहीं है। नीचे हिंदी/हिंग्लिश में लिखें या उदाहरण चुनें।'
      );
      setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stream.getTracks().forEach((t) => t.stop());
        return;
      }
      mediaStreamRef.current = stream;
      audioChunksRef.current = [];
      const preferredMime = MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '';
      const recorder = preferredMime
        ? new MediaRecorder(stream, { mimeType: preferredMime })
        : new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (ev) => {
        if (ev.data && ev.data.size > 0) {
          audioChunksRef.current.push(ev.data);
        }
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        mediaStreamRef.current = null;
        if (!mountedRef.current || audioChunksRef.current.length === 0) return;

        setPhase('transcribing');
        try {
          const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
          const base64 = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const str = String(reader.result || '');
              const idx = str.indexOf(',');
              resolve(idx >= 0 ? str.slice(idx + 1) : str);
            };
            reader.onerror = () => reject(new Error('Failed to read audio'));
            reader.readAsDataURL(blob);
          });
          const res = await fetch('/api/ai/voice-transcribe', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ audioBase64: base64, mimeType: blob.type || 'audio/webm' }),
          });
          const data = await res.json();
          if (!mountedRef.current) return;
          if (res.ok && data?.ok && data?.transcript) {
            void processCommandText(data.transcript);
          } else {
            setErrorMessage(data?.error || 'Could not hear clearly. Please speak again.');
            setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          }
        } catch {
          if (mountedRef.current) {
            setErrorMessage('Could not transcribe audio. Please try again.');
            setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          }
        }
      };

      setPhase('listening');
      setLiveTranscript('');
      recorder.start();
      // Auto-stop recording after 6 seconds for effortless hands-free TV remote usage
      window.setTimeout(() => {
        if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
          try {
            mediaRecorderRef.current.stop();
          } catch {
            // Ignore
          }
        }
      }, 6000);
    } catch {
      setErrorMessage(
        isEn
          ? 'Microphone permission denied. Allow mic access or type your Hindi/Hinglish command below.'
          : 'माइक्रोफ़ोन अनुमति नहीं मिली। नीचे कमांड लिखें या उदाहरण चुनें।'
      );
      setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
    }
  }, [isEn, processCommandText]);

  const startListening = useCallback(() => {
    stopAudioPlayback();
    stopListening();
    setErrorMessage(null);

    const SpeechRecCtor =
      typeof window !== 'undefined'
        ? ((window as unknown as Record<string, unknown>).SpeechRecognition ||
            (window as unknown as Record<string, unknown>).webkitSpeechRecognition)
        : null;

    if (typeof SpeechRecCtor !== 'function') {
      void startMediaRecorderFallback();
      return;
    }

    try {
      const rec = new (SpeechRecCtor as new () => SpeechRecognitionLike)();
      rec.lang = 'hi-IN';
      rec.continuous = false;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      let finalCaptured = '';

      rec.onstart = () => {
        if (!mountedRef.current) return;
        setPhase('listening');
        setLiveTranscript('');
      };

      rec.onresult = (ev) => {
        if (!mountedRef.current) return;
        let interim = '';
        let finalText = '';
        for (let i = 0; i < ev.results.length; i++) {
          const r = ev.results[i];
          const textPart = r?.[0]?.transcript || '';
          if (r.isFinal) {
            finalText += textPart;
          } else {
            interim += textPart;
          }
        }
        const combined = (finalText || interim).trim();
        setLiveTranscript(combined);
        if (finalText.trim()) {
          finalCaptured = finalText.trim();
        }
      };

      rec.onerror = (ev) => {
        if (!mountedRef.current) return;
        const code = ev?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setErrorMessage(
            isEn
              ? 'Microphone access blocked. You can still type or tap a Hindi/Hinglish command below.'
              : 'माइक्रोफ़ोन अनुमति ब्लॉक है। आप नीचे कमांड लिखकर या चुनकर बात कर सकते हैं।'
          );
          setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          return;
        }
        if (code === 'no-speech' || code === 'aborted') {
          setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
          return;
        }
        // Try MediaRecorder + Gemini Transcribe fallback for unsupported WebView engines
        void startMediaRecorderFallback();
      };

      rec.onend = () => {
        if (!mountedRef.current) return;
        recognitionRef.current = null;
        if (finalCaptured) {
          void processCommandText(finalCaptured);
        } else {
          setPhase(pendingChangesRef.current.length > 0 ? 'confirming' : 'idle');
        }
      };

      recognitionRef.current = rec;
      rec.start();
    } catch {
      void startMediaRecorderFallback();
    }
  }, [isEn, processCommandText, startMediaRecorderFallback, stopAudioPlayback, stopListening]);

  startListeningRef.current = startListening;

  // Auto-activate listening on mount & register TV remote bridge
  useEffect(() => {
    mountedRef.current = true;
    const autoTimer = window.setTimeout(() => {
      if (mountedRef.current) {
        startListeningRef.current();
      }
    }, 180);

    (window as unknown as Record<string, unknown>).__handleVoiceAssistantRemoteKey = (
      action: string
    ): boolean => {
      if (action === 'BACK') {
        if (pendingChangesRef.current.length > 0) {
          handleCancelPending();
        } else {
          onClose();
        }
        return true;
      }
      if (action === 'OK') {
        if (pendingChangesRef.current.length > 0) {
          handleConfirmPending();
        } else {
          startListeningRef.current();
        }
        return true;
      }
      if (action === 'VOICE') {
        startListeningRef.current();
        return true;
      }
      return false;
    };

    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (pendingChangesRef.current.length > 0) {
          handleCancelPending();
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', handleEsc, true);

    return () => {
      mountedRef.current = false;
      window.clearTimeout(autoTimer);
      window.removeEventListener('keydown', handleEsc, true);
      delete (window as unknown as Record<string, unknown>).__handleVoiceAssistantRemoteKey;
      stopListening();
      stopAudioPlayback();
    };
  }, [handleCancelPending, handleConfirmPending, onClose, stopAudioPlayback, stopListening]);

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualInput.trim();
    if (!text || phase === 'thinking' || phase === 'transcribing') return;
    setManualInput('');
    void processCommandText(text);
  };

  const statusLabel =
    phase === 'listening'
      ? isEn
        ? 'Listening...'
        : 'सुन रहा है...'
      : phase === 'transcribing'
        ? isEn
          ? 'Transcribing...'
          : 'आवाज़ समझ रहा है...'
        : phase === 'thinking'
          ? isEn
            ? 'Thinking...'
            : 'समझ रहा है...'
          : phase === 'speaking'
            ? isEn
              ? 'Speaking...'
              : 'बोल रहा है...'
            : phase === 'confirming'
              ? isEn
                ? 'Awaiting Confirmation'
                : 'पुष्टि प्रतीक्षित'
              : isEn
                ? 'Ready — Tap Mic or Speak'
                : 'तैयार — माइक दबाएँ या बोलें';

  return (
    <div
      data-testid="tv-voice-assistant-overlay"
      data-voice-phase={phase}
      className="absolute inset-0 z-50 bg-[#03130d]/94 backdrop-blur-md flex flex-col justify-between p-5 text-white select-none animate-fadeIn"
    >
      {/* Top Header Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-emerald-400/20 pb-2.5">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500/30 to-amber-400/30 border border-amber-400/50 flex items-center justify-center text-amber-300 shadow-sm">
            <Sparkles className="w-4 h-4" />
          </div>
          <div>
            <h2 className="text-[15px] font-bold tracking-wide text-white leading-tight">
              {isEn ? 'Smart Masjid Voice Assistant' : 'स्मार्ट मस्जिद वॉइस असिस्टेंट'}
            </h2>
            <p className="text-[11px] text-emerald-200/80">
              {isEn
                ? 'Hindi • Hinglish • Natural Athan & Jamaat Control'
                : 'हिंदी • हिंग्लिश • अज़ान व जमात समय नियंत्रण'}
            </p>
          </div>
          <span
            data-testid="tv-voice-status"
            className={`ml-2 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
              phase === 'listening'
                ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-200'
                : phase === 'confirming'
                  ? 'bg-amber-500/25 border-amber-400/60 text-amber-200'
                  : 'bg-white/10 border-white/20 text-white/90'
            }`}
          >
            {statusLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            data-testid="tv-voice-tts-toggle"
            onClick={() => {
              const next = !ttsEnabled;
              setTtsEnabled(next);
              if (!next) stopAudioPlayback();
            }}
            aria-label={ttsEnabled ? 'Mute voice replies' : 'Unmute voice replies'}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
              ttsEnabled
                ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-100 hover:bg-emerald-500/30'
                : 'bg-slate-800/80 border-slate-600 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span>{ttsEnabled ? (isEn ? 'Voice On' : 'आवाज़ चालू') : isEn ? 'Muted' : 'म्यूट'}</span>
          </button>

          <button
            type="button"
            data-testid="tv-voice-history-btn"
            onClick={() => setShowHistory((prev) => !prev)}
            className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border flex items-center gap-1.5 transition-colors cursor-pointer ${
              showHistory
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-white/10 border-white/20 text-white hover:bg-white/15'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>
              {isEn ? 'History' : 'इतिहास'}
              {historyEntries.length > 0 ? ` (${historyEntries.length})` : ''}
            </span>
          </button>

          <button
            type="button"
            data-testid="tv-voice-close-btn"
            onClick={onClose}
            aria-label="Close voice assistant"
            className="px-2.5 py-1.5 rounded-lg text-[11px] font-semibold bg-white/10 hover:bg-rose-500/30 border border-white/20 hover:border-rose-400/50 text-white flex items-center gap-1 transition-colors cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
            <span>{isEn ? 'Close' : 'बंद करें'}</span>
          </button>
        </div>
      </div>

      {/* Main Content Body */}
      {showHistory ? (
        <div
          data-testid="tv-voice-history-panel"
          className="flex-1 overflow-y-auto my-3 pr-1 space-y-2"
        >
          <div className="flex items-center justify-between mb-1">
            <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
              {isEn ? 'Recent Voice Schedule Modifications' : 'हाल के वॉइस समय बदलाव'}
            </h3>
            <span className="text-[11px] text-emerald-200/70">
              {isEn ? 'Click Undo to restore previous time' : 'पिछला समय वापस लाने के लिए Undo दबाएँ'}
            </span>
          </div>
          {historyEntries.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-6 text-center text-xs text-emerald-100/70">
              {isEn
                ? 'No voice schedule changes recorded yet.'
                : 'अभी तक वॉइस से कोई समय बदलाव नहीं किया गया है।'}
            </div>
          ) : (
            historyEntries.map((entry) => (
              <div
                key={entry.id}
                data-testid="tv-voice-history-item"
                className="rounded-xl border border-emerald-400/20 bg-[#062117]/90 px-3.5 py-2.5 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white truncate">{entry.summary}</span>
                    {entry.undone && (
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700 text-slate-300 font-semibold">
                        {isEn ? 'Undone' : 'वापस लिया गया'}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-emerald-200/75 truncate mt-0.5">
                    “{entry.utterance}” •{' '}
                    {new Date(entry.timestampIso).toLocaleTimeString([], {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                {!entry.undone && (
                  <button
                    type="button"
                    data-testid={`tv-voice-undo-${entry.id}`}
                    onClick={() => handleUndoHistoryEntry(entry)}
                    className="shrink-0 px-3 py-1.5 rounded-lg bg-amber-400/20 hover:bg-amber-400 text-amber-200 hover:text-slate-950 border border-amber-400/40 text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>{isEn ? 'Undo' : 'वापस करें'}</span>
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="flex-1 flex items-center gap-5 my-2.5 min-h-0">
          {/* Left Animated Microphone Orb */}
          <div className="w-[215px] shrink-0 flex flex-col items-center justify-center">
            <button
              type="button"
              data-testid="tv-voice-mic-btn"
              onClick={() => {
                if (phase === 'listening') {
                  stopListening();
                  setPhase(pendingChanges.length > 0 ? 'confirming' : 'idle');
                } else {
                  startListening();
                }
              }}
              aria-label={phase === 'listening' ? 'Stop listening' : 'Start listening'}
              className="relative w-28 h-28 rounded-full flex items-center justify-center focus:outline-none cursor-pointer group"
            >
              {/* Animated Pulse Rings */}
              <span
                className={`absolute inset-0 rounded-full border-2 transition-all duration-500 ${
                  phase === 'listening'
                    ? 'border-emerald-400/70 animate-ping'
                    : phase === 'thinking' || phase === 'speaking'
                      ? 'border-amber-400/60 animate-pulse scale-110'
                      : 'border-emerald-400/25 scale-100'
                }`}
              />
              <span
                className={`absolute inset-2 rounded-full border transition-all duration-300 ${
                  phase === 'listening'
                    ? 'border-amber-300/60 bg-emerald-500/20 scale-105'
                    : 'border-white/15 bg-emerald-950/70'
                }`}
              />
              <span
                className={`relative z-10 w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-transform duration-200 group-hover:scale-105 ${
                  phase === 'listening'
                    ? 'bg-gradient-to-br from-emerald-400 to-teal-600 text-slate-950 shadow-emerald-500/40'
                    : phase === 'confirming'
                      ? 'bg-gradient-to-br from-amber-300 to-amber-500 text-slate-950 shadow-amber-500/35'
                      : 'bg-gradient-to-br from-emerald-700 to-emerald-900 text-amber-200 border border-amber-300/40'
                }`}
              >
                {phase === 'thinking' || phase === 'transcribing' ? (
                  <Sparkles className="w-8 h-8 animate-spin" />
                ) : (
                  <Mic className={phase === 'listening' ? 'w-9 h-9' : 'w-8 h-8'} />
                )}
              </span>
            </button>

            {/* Real-Time Animated Voice Bars */}
            <div className="flex items-end justify-center gap-1.5 h-6 mt-3">
              {[0, 1, 2, 3, 4].map((bar) => (
                <span
                  key={bar}
                  className={`w-1.5 rounded-full transition-all duration-200 ${
                    phase === 'listening'
                      ? 'bg-emerald-400 tv-voice-wave-bar'
                      : phase === 'speaking'
                        ? 'bg-amber-300 tv-voice-wave-bar'
                        : phase === 'thinking'
                          ? 'bg-amber-400/70 animate-pulse h-3'
                          : 'bg-emerald-500/35 h-1.5'
                  }`}
                  style={
                    phase === 'listening' || phase === 'speaking'
                      ? { animationDelay: `${bar * 110}ms` }
                      : undefined
                  }
                />
              ))}
            </div>

            <p className="text-[11px] text-emerald-200/75 text-center mt-1.5 leading-snug">
              {phase === 'listening'
                ? isEn
                  ? 'Speak now in Hindi or Hinglish'
                  : 'अब हिंदी या हिंग्लिश में बोलें'
                : isEn
                  ? 'Press Remote Mic or Tap Orb'
                  : 'रिमोट माइक या ऑर्ब दबाएँ'}
            </p>
          </div>

          {/* Right Conversational & Confirmation Panel */}
          <div className="flex-1 min-w-0 flex flex-col gap-2.5 max-h-full overflow-y-auto pr-1">
            {/* Live Recognized Speech Transcript */}
            {liveTranscript && (
              <div
                data-testid="tv-voice-transcript"
                className="rounded-xl bg-white/8 border border-white/15 px-3.5 py-2 text-xs text-emerald-100"
              >
                <span className="text-[10px] uppercase tracking-wider text-emerald-300/80 font-bold block mb-0.5">
                  {isEn ? 'You said' : 'आपने कहा'}
                </span>
                <p className="text-[13px] font-semibold text-white">“{liveTranscript}”</p>
              </div>
            )}

            {/* AI Conversational Response */}
            <div
              data-testid="tv-voice-reply"
              className="rounded-xl bg-[#07261a]/95 border border-emerald-400/30 px-4 py-3 shadow-inner"
            >
              <span className="text-[10px] uppercase tracking-wider text-amber-300 font-bold block mb-1">
                {isEn ? 'AI Assistant' : 'AI असिस्टेंट'}
              </span>
              <p className="text-[15px] font-bold text-white leading-snug">{assistantReply}</p>
            </div>

            {/* Safety Warning (if any) */}
            {safetyWarning && (
              <div
                data-testid="tv-voice-safety-warning"
                className="rounded-xl bg-amber-500/15 border border-amber-400/50 px-3.5 py-2 flex items-start gap-2 text-xs text-amber-200"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-300" />
                <span>{safetyWarning}</span>
              </div>
            )}

            {/* Pending Changes Confirmation Card */}
            {pendingChanges.length > 0 && (
              <div
                data-testid="tv-voice-confirm-card"
                className="rounded-xl bg-[#092d1f] border-2 border-amber-400/65 p-3 shadow-lg"
              >
                <div className="space-y-1.5 mb-3">
                  {pendingChanges.map((ch) => (
                    <div
                      key={`${ch.prayerIndex}-${ch.field}`}
                      data-testid={`tv-voice-diff-${ch.prayerKey}-${ch.field}`}
                      className="flex items-center justify-between text-xs bg-black/25 rounded-lg px-3 py-1.5 border border-white/10"
                    >
                      <span className="font-bold text-emerald-100">
                        {ch.prayerNameHi} • {ch.prayerNameEn}{' '}
                        <span className="text-amber-300">
                          ({ch.field === 'adhan' ? 'अज़ान / Adhan' : 'जमात / Jamaat'})
                        </span>
                      </span>
                      <span className="android-num font-bold flex items-center gap-2">
                        <span className="text-slate-300 line-through">{ch.oldTime12}</span>
                        <span className="text-amber-300">→</span>
                        <span className="text-emerald-300 text-sm">{ch.newTime12}</span>
                        {ch.deltaMinutes !== 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-400/20 text-amber-200">
                            {ch.deltaMinutes > 0 ? `+${ch.deltaMinutes}m` : `${ch.deltaMinutes}m`}
                          </span>
                        )}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    data-testid="tv-voice-confirm-btn"
                    onClick={() => handleConfirmPending()}
                    className="flex-1 py-2 px-4 rounded-lg bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold text-xs flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
                  >
                    <Check className="w-4 h-4" />
                    <span>{isEn ? 'Confirm (Say "Haan" / OK)' : 'हाँ, लागू करें (Confirm • OK)'}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="tv-voice-cancel-btn"
                    onClick={() => handleCancelPending()}
                    className="py-2 px-4 rounded-lg bg-white/10 hover:bg-rose-500/30 border border-white/20 hover:border-rose-400/50 text-white font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                    <span>{isEn ? 'Cancel ("Nahi")' : 'नहीं, रद्द करें'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* API / Mic Error Banner */}
            {errorMessage && (
              <div
                data-testid="tv-voice-error"
                className="rounded-xl bg-rose-500/15 border border-rose-400/45 px-3.5 py-2 text-xs text-rose-200"
              >
                {errorMessage}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bottom Interactive Voice / Text Command Bar + Natural Hindi/Hinglish Examples */}
      <div className="border-t border-emerald-400/20 pt-2.5 space-y-2">
        <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
          <input
            type="text"
            data-testid="tv-voice-text-input"
            value={manualInput}
            onChange={(e) => setManualInput(e.target.value)}
            placeholder={
              isEn
                ? 'Speak or type naturally... e.g. "Fajr ki jamaat 5:30 kar do" or "Haan"'
                : 'बोलें या लिखें... जैसे "Fajr ki jamaat 5:30 kar do" या "हाँ"'
            }
            className="flex-1 rounded-lg bg-black/35 border border-emerald-400/30 focus:border-amber-400 px-3 py-1.5 text-xs text-white placeholder-emerald-200/45 focus:outline-none"
          />
          <button
            type="submit"
            data-testid="tv-voice-send-btn"
            disabled={!manualInput.trim() || phase === 'thinking' || phase === 'transcribing'}
            className="px-3.5 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-45 text-slate-950 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isEn ? 'Send' : 'भेजें'}</span>
          </button>
        </form>

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300/75 mr-1">
            {isEn ? 'Try:' : 'उदाहरण:'}
          </span>
          {EXAMPLE_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => void processCommandText(cmd)}
              className="px-2 py-0.5 rounded-md bg-white/8 hover:bg-emerald-500/25 border border-white/15 hover:border-emerald-400/40 text-[10.5px] text-emerald-100 transition-colors cursor-pointer"
            >
              “{cmd}”
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
