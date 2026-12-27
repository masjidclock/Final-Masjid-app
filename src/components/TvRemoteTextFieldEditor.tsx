import React, { useMemo, useRef, useEffect } from 'react';
import {
  TextSelectionState,
  getSentenceRanges,
  getActiveSentenceIndex,
} from '../utils/textEditorLogic';

export interface TvRemoteTextFieldEditorProps {
  targetId: string;
  value: string;
  selection: TextSelectionState;
  maxLength: number;
  multiline?: boolean;
  isHi: boolean;
  kbMode: 'en' | 'hi' | 'words' | 'num';
  kbCaps: boolean;
  kbRow: number;
  kbCol: number;
  rows: string[][];
  onSelectKey: (rowIdx: number, colIdx: number, keyVal: string) => void;
  onJumpSentence: (sentenceIdx: number) => void;
  onPlaceCursor: (offset: number) => void;
}

interface PreviewToken {
  text: string;
  start: number;
  end: number;
  isSpace: boolean;
}

function tokenizeWithOffsets(text: string): PreviewToken[] {
  if (!text) return [];
  const tokens: PreviewToken[] = [];
  const re = /\s+|\S+/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    tokens.push({
      text: match[0],
      start: match.index,
      end: match.index + match[0].length,
      isSpace: /^\s+$/.test(match[0]),
    });
  }
  return tokens;
}

function renderSegmentedSegment(
  segText: string,
  segStart: number,
  selStart: number,
  selEnd: number,
  cursor: number,
  hasSelection: boolean,
  cursorPlacedRef: { current: boolean }
): React.ReactNode {
  const segEnd = segStart + segText.length;

  // Determine cuts inside [segStart, segEnd]
  const cuts = new Set<number>([segStart, segEnd]);
  if (hasSelection) {
    if (selStart > segStart && selStart < segEnd) cuts.add(selStart);
    if (selEnd > segStart && selEnd < segEnd) cuts.add(selEnd);
  } else {
    if (cursor > segStart && cursor < segEnd) cuts.add(cursor);
  }

  const sortedCuts = Array.from(cuts).sort((a, b) => a - b);
  const parts: React.ReactNode[] = [];

  for (let i = 0; i < sortedCuts.length - 1; i++) {
    const a = sortedCuts[i];
    const b = sortedCuts[i + 1];
    const slice = segText.slice(a - segStart, b - segStart);
    const isSelected = hasSelection && a >= selStart && b <= selEnd;

    if (!hasSelection && a === cursor && !cursorPlacedRef.current) {
      cursorPlacedRef.current = true;
      parts.push(
        <span
          key={`cur-${a}`}
          data-testid="tv-editor-cursor"
          className="inline-block w-[2.5px] h-[1.15em] bg-[#2FE6A1] shadow-[0_0_8px_#2FE6A1] align-text-bottom mx-[0.5px] animate-pulse"
        />
      );
    }

    parts.push(
      <span
        key={`sub-${a}-${b}`}
        className={
          isSelected
            ? 'bg-[#eeb33b] text-[#1c1400] font-bold rounded-[2px] px-[1px]'
            : undefined
        }
      >
        {slice}
      </span>
    );

    if (!hasSelection && b === cursor && b === segEnd && !cursorPlacedRef.current) {
      cursorPlacedRef.current = true;
      parts.push(
        <span
          key={`cur-end-${b}`}
          data-testid="tv-editor-cursor"
          className="inline-block w-[2.5px] h-[1.15em] bg-[#2FE6A1] shadow-[0_0_8px_#2FE6A1] align-text-bottom mx-[0.5px] animate-pulse"
        />
      );
    }
  }

  if (hasSelection && cursor >= segStart && cursor <= segEnd && !cursorPlacedRef.current && segEnd === selEnd) {
    cursorPlacedRef.current = true;
    parts.push(
      <span
        key={`cur-sel-${cursor}`}
        data-testid="tv-editor-cursor"
        className="inline-block w-[2.5px] h-[1.15em] bg-[#2FE6A1] shadow-[0_0_8px_#2FE6A1] align-text-bottom mx-[0.5px] animate-pulse"
      />
    );
  }

  return parts;
}

export const TvRemoteTextFieldEditor: React.FC<TvRemoteTextFieldEditorProps> = ({
  targetId,
  value,
  selection,
  maxLength,
  multiline = false,
  isHi,
  kbMode,
  kbCaps,
  kbRow,
  kbCol,
  rows,
  onSelectKey,
  onJumpSentence,
  onPlaceCursor,
}) => {
  const sentences = useMemo(() => getSentenceRanges(value), [value]);
  const activeSentenceIdx = useMemo(
    () => getActiveSentenceIndex(sentences, selection.cursor),
    [sentences, selection.cursor]
  );
  const tokens = useMemo(() => tokenizeWithOffsets(value), [value]);

  const hasSelection = selection.selStart !== selection.selEnd;
  const selectedLen = hasSelection ? selection.selEnd - selection.selStart : 0;
  const cursorPlacedRef = { current: false };
  const previewBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const previewEl = previewBoxRef.current;
    if (!previewEl) return;
    const cursorEl = previewEl.querySelector<HTMLElement>('[data-testid="tv-editor-cursor"]');
    if (cursorEl) {
      const pRect = previewEl.getBoundingClientRect();
      const cRect = cursorEl.getBoundingClientRect();
      if (cRect.top < pRect.top + 4) {
        previewEl.scrollTop -= pRect.top - cRect.top + 8;
      } else if (cRect.bottom > pRect.bottom - 4) {
        previewEl.scrollTop += cRect.bottom - pRect.bottom + 8;
      }
    }
  }, [selection.cursor, selection.selStart, selection.selEnd, value]);

  const getKeyMeta = (keyVal: string) => {
    let label = keyVal;
    let ariaLabel = keyVal;
    let isActionKey = false;
    let isPrimaryDone = false;
    let isNavEditKey = false;

    switch (keyVal) {
      case 'MODE_EN':
        label = 'ABC';
        ariaLabel = 'Switch keyboard to English letters';
        isActionKey = true;
        break;
      case 'MODE_HI':
        label = 'हिंदी';
        ariaLabel = 'Switch keyboard to Hindi';
        isActionKey = true;
        break;
      case 'MODE_WORDS':
        label = 'शब्द/Words';
        ariaLabel = 'Switch keyboard to quick words';
        isActionKey = true;
        break;
      case 'MODE_NUM':
        label = '123/#';
        ariaLabel = 'Switch keyboard to numbers and symbols';
        isActionKey = true;
        break;
      case 'CAPS':
        label = kbCaps ? 'CAPS ON' : 'Shift';
        ariaLabel = 'Toggle uppercase letters';
        isActionKey = true;
        break;
      case 'SPACE':
        label = 'Space';
        ariaLabel = 'Insert space at cursor';
        isActionKey = true;
        break;
      case 'BACKSPACE':
        label = '← Back';
        ariaLabel = 'Backspace at cursor';
        isActionKey = true;
        break;
      case 'DEL_FWD':
        label = 'Del →';
        ariaLabel = 'Delete character ahead of cursor';
        isActionKey = true;
        break;
      case 'CLEAR':
        label = 'Clear';
        ariaLabel = 'Clear entire text';
        isActionKey = true;
        break;
      case 'DONE':
        label = '✓ Done';
        ariaLabel = 'Finish editing text';
        isActionKey = true;
        isPrimaryDone = true;
        break;
      case 'CURSOR_LEFT':
        label = '←';
        ariaLabel = 'Move cursor left one character';
        isNavEditKey = true;
        break;
      case 'CURSOR_RIGHT':
        label = '→';
        ariaLabel = 'Move cursor right one character';
        isNavEditKey = true;
        break;
      case 'WORD_LEFT':
        label = '← Word';
        ariaLabel = 'Move cursor to previous word';
        isNavEditKey = true;
        break;
      case 'WORD_RIGHT':
        label = 'Word →';
        ariaLabel = 'Move cursor to next word';
        isNavEditKey = true;
        break;
      case 'SENT_PREV':
        label = isHi ? '← वाक्य' : '← Sent';
        ariaLabel = 'Jump to previous sentence';
        isNavEditKey = true;
        break;
      case 'SENT_NEXT':
        label = isHi ? 'वाक्य →' : 'Sent →';
        ariaLabel = 'Jump to next sentence';
        isNavEditKey = true;
        break;
      case 'SELECT_WORD':
        label = isHi ? 'शब्द चुनें' : 'Sel Word';
        ariaLabel = 'Select word at cursor';
        isNavEditKey = true;
        break;
      case 'SELECT_SENT':
        label = isHi ? 'वाक्य चुनें' : 'Sel Sent';
        ariaLabel = 'Select current sentence';
        isNavEditKey = true;
        break;
      case 'DEL_WORD':
        label = isHi ? 'Del शब्द' : 'Del Word';
        ariaLabel = 'Delete selected text or word at cursor';
        isNavEditKey = true;
        break;
      default:
        break;
    }

    const isActiveModeBtn =
      (keyVal === 'MODE_EN' && kbMode === 'en') ||
      (keyVal === 'MODE_HI' && kbMode === 'hi') ||
      (keyVal === 'MODE_WORDS' && kbMode === 'words') ||
      (keyVal === 'MODE_NUM' && kbMode === 'num');

    return { label, ariaLabel, isActionKey, isPrimaryDone, isNavEditKey, isActiveModeBtn };
  };

  return (
    <div
      data-tv-keyboard={targetId === 'ann-text-input' ? 'ann-remote-keyboard' : targetId}
      onClick={(e) => e.stopPropagation()}
      className="bg-[#031d17] border border-[#1a5c4b] rounded-[7px] p-2 flex flex-col gap-1.5 mt-0.5"
    >
      {/* Live Cursor, Selection & Sentence Status Header */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[9.5px] bg-[#062920] border border-[#124639] rounded-[5px] px-2 py-1">
        <div className="flex items-center gap-2 text-[#9ab5ad] font-semibold">
          <span className="text-[#2FE6A1] font-bold">
            {isHi ? `कर्सर: ${selection.cursor}/${value.length}` : `Cursor: ${selection.cursor}/${value.length}`}
          </span>
          {multiline && sentences.length > 0 && sentences[0].text.length > 0 && (
            <span className="text-[#eeb33b] font-bold">
              {isHi
                ? `वाक्य ${activeSentenceIdx + 1} / ${sentences.length}`
                : `Sentence ${activeSentenceIdx + 1} of ${sentences.length}`}
            </span>
          )}
          {hasSelection && (
            <span
              data-testid="tv-editor-selection-badge"
              className="bg-[#eeb33b]/20 text-[#eeb33b] border border-[#eeb33b]/50 px-1.5 py-0.2 rounded font-bold"
            >
              {isHi
                ? `${selectedLen} चयनित (टाइप करें या Back/Del दबाएँ)`
                : `${selectedLen} selected (Type to replace or Back/Del)`}
            </span>
          )}
        </div>
        <span className="text-[#8fb0a5] font-semibold">
          {value.length} / {maxLength}
        </span>
      </div>

      {/* Live Visual Text Mirror (Cursor & Word Selection always crisp even when native textarea is blurred on TV) */}
      <div
        ref={previewBoxRef}
        data-testid="tv-editor-live-preview"
        onClick={() => onPlaceCursor(value.length)}
        className={`w-full bg-[#02140f] border border-[#1a5c4b] rounded-[6px] px-2.5 py-1.5 text-white text-[11.5px] leading-relaxed whitespace-pre-wrap break-words ${
          multiline ? 'min-h-[54px] max-h-[80px] overflow-y-auto' : 'min-h-[30px]'
        }`}
      >
        {value.length === 0 ? (
          <span className="inline-flex items-center text-[#78968c]">
            <span
              data-testid="tv-editor-cursor"
              className="inline-block w-[2.5px] h-[1.15em] bg-[#2FE6A1] shadow-[0_0_8px_#2FE6A1] align-text-bottom mr-1 animate-pulse"
            />
            {isHi
              ? 'रिमोट कीबोर्ड से संदेश लिखें...'
              : 'Type your announcement with the TV remote keyboard...'}
          </span>
        ) : (
          <>
            {!hasSelection && selection.cursor === 0 && (() => {
              cursorPlacedRef.current = true;
              return (
                <span
                  data-testid="tv-editor-cursor"
                  className="inline-block w-[2.5px] h-[1.15em] bg-[#2FE6A1] shadow-[0_0_8px_#2FE6A1] align-text-bottom mr-[0.5px] animate-pulse"
                />
              );
            })()}
            {tokens.map((tok) => (
              <span
                key={`tok-${tok.start}`}
                onClick={(e) => {
                  e.stopPropagation();
                  onPlaceCursor(tok.end);
                }}
                className={tok.isSpace ? undefined : 'hover:underline hover:decoration-[#2FE6A1]/60 cursor-pointer'}
              >
                {renderSegmentedSegment(
                  tok.text,
                  tok.start,
                  selection.selStart,
                  selection.selEnd,
                  selection.cursor,
                  hasSelection,
                  cursorPlacedRef
                )}
              </span>
            ))}
            {!hasSelection && !cursorPlacedRef.current && (
              <span
                data-testid="tv-editor-cursor"
                className="inline-block w-[2.5px] h-[1.15em] bg-[#2FE6A1] shadow-[0_0_8px_#2FE6A1] align-text-bottom ml-[0.5px] animate-pulse"
              />
            )}
          </>
        )}
      </div>

      {/* Sentence Quick-Jump Pills (Multiline / Announcement Box) */}
      {multiline && sentences.length > 0 && sentences[0].text.length > 0 && (
        <div
          data-testid="tv-editor-sentence-pills"
          className="flex flex-wrap items-center gap-1"
        >
          {sentences.map((s) => {
            const isActive = s.index === activeSentenceIdx;
            const snippet = s.text.length > 26 ? `${s.text.slice(0, 26)}…` : s.text;
            return (
              <button
                key={`sent-pill-${s.index}-${s.start}`}
                type="button"
                aria-label={`Jump to sentence ${s.index + 1}: ${s.text}`}
                onClick={() => onJumpSentence(s.index)}
                className={`px-1.5 py-0.5 rounded-[4px] text-[9.5px] font-bold transition cursor-pointer ${
                  isActive
                    ? 'bg-[#eeb33b]/25 text-[#eeb33b] border border-[#eeb33b]'
                    : 'bg-[#08352a] text-[#b4ccc4] border border-[#124639] hover:bg-[#0e483a]'
                }`}
              >
                {`${s.index + 1}: ${snippet}`}
              </button>
            );
          })}
        </div>
      )}

      {/* On-Screen Remote Keyboard Grid (1-to-1 Visual Row Navigation) */}
      <div className="flex flex-col gap-1">
        {rows.map((row, rIdx) => (
          <div key={`kb-row-${rIdx}`} className="flex flex-nowrap items-center gap-1">
            {row.map((keyVal, cIdx) => {
              const isKeyFocused = kbRow === rIdx && kbCol === cIdx;
              const {
                label,
                ariaLabel,
                isActionKey,
                isPrimaryDone,
                isNavEditKey,
                isActiveModeBtn,
              } = getKeyMeta(keyVal);

              return (
                <button
                  key={`${rIdx}-${cIdx}-${keyVal}`}
                  type="button"
                  aria-label={ariaLabel}
                  data-tv-kb-key={keyVal}
                  data-tv-kb-focused={isKeyFocused ? 'true' : undefined}
                  onClick={() => onSelectKey(rIdx, cIdx, keyVal)}
                  className={`px-1.5 py-1 rounded-[5px] text-[10px] font-bold transition cursor-pointer select-none whitespace-nowrap ${
                    isKeyFocused
                      ? 'bg-[#eeb33b] text-[#1c1400] ring-2 ring-white shadow-md scale-[1.03]'
                      : isPrimaryDone
                      ? 'bg-[#2FE6A1]/20 text-[#2FE6A1] border border-[#2FE6A1]/50 hover:bg-[#2FE6A1]/30'
                      : isActiveModeBtn
                      ? 'bg-[#1b614f] text-[#eeb33b] border border-[#eeb33b]/60'
                      : isNavEditKey
                      ? 'bg-[#0d4436] text-[#d8f3eb] border border-[#196350] hover:bg-[#145947]'
                      : isActionKey
                      ? 'bg-[#0c3b2f] text-[#e1ece8] hover:bg-[#155243]'
                      : 'bg-[#08352a] text-white hover:bg-[#12493b] flex-1 min-w-[22px] text-center'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
};
