export interface TextSelectionState {
  text: string;
  cursor: number;
  selStart: number;
  selEnd: number;
}

export interface SentenceRange {
  index: number;
  start: number;
  end: number;
  trimmedStart: number;
  trimmedEnd: number;
  text: string;
}

function isHighSurrogate(code: number): boolean {
  return code >= 0xd800 && code <= 0xdbff;
}

function isLowSurrogate(code: number): boolean {
  return code >= 0xdc00 && code <= 0xdfff;
}

function isWhitespaceChar(ch: string): boolean {
  return /\s/.test(ch);
}

/**
 * Clamp cursor and selection indices to valid boundaries without splitting UTF-16 surrogate pairs.
 */
export function clampTextSelection(
  text: string,
  cursor: number,
  selStart: number = cursor,
  selEnd: number = cursor
): TextSelectionState {
  const len = text.length;
  const fixBoundary = (idx: number): number => {
    const clamped = Math.max(0, Math.min(len, Math.trunc(idx)));
    if (clamped > 0 && clamped < len) {
      const prev = text.charCodeAt(clamped - 1);
      const cur = text.charCodeAt(clamped);
      if (isHighSurrogate(prev) && isLowSurrogate(cur)) {
        return clamped - 1;
      }
    }
    return clamped;
  };

  const s = fixBoundary(Math.min(selStart, selEnd));
  const e = fixBoundary(Math.max(selStart, selEnd));
  const c = fixBoundary(cursor);
  return { text, cursor: c, selStart: s, selEnd: e };
}

export function stepCharLeft(text: string, cursor: number): number {
  const pos = Math.max(0, Math.min(text.length, cursor));
  if (pos === 0) return 0;
  let next = pos - 1;
  if (next > 0 && isLowSurrogate(text.charCodeAt(next)) && isHighSurrogate(text.charCodeAt(next - 1))) {
    next -= 1;
  }
  return next;
}

export function stepCharRight(text: string, cursor: number): number {
  const pos = Math.max(0, Math.min(text.length, cursor));
  if (pos >= text.length) return text.length;
  let next = pos + 1;
  if (next < text.length && isHighSurrogate(text.charCodeAt(pos)) && isLowSurrogate(text.charCodeAt(next))) {
    next += 1;
  }
  return next;
}

/**
 * Move cursor by one character left or right. If text is currently selected, collapses selection to start/end.
 */
export function moveCursorChar(state: TextSelectionState, delta: -1 | 1): TextSelectionState {
  const clamped = clampTextSelection(state.text, state.cursor, state.selStart, state.selEnd);
  if (clamped.selStart !== clamped.selEnd) {
    const pos = delta < 0 ? clamped.selStart : clamped.selEnd;
    return { text: clamped.text, cursor: pos, selStart: pos, selEnd: pos };
  }
  const nextPos = delta < 0
    ? stepCharLeft(clamped.text, clamped.cursor)
    : stepCharRight(clamped.text, clamped.cursor);
  return { text: clamped.text, cursor: nextPos, selStart: nextPos, selEnd: nextPos };
}

/**
 * Split text into logical sentences for Hindi, English, and Masjid ticker delimiters.
 * Preserves exact character indices so cursor jumps map cleanly back into the text.
 */
export function getSentenceRanges(text: string): SentenceRange[] {
  if (!text) {
    return [{ index: 0, start: 0, end: 0, trimmedStart: 0, trimmedEnd: 0, text: '' }];
  }

  const boundaries: Array<{ start: number; end: number }> = [];
  let segStart = 0;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const isLineBreak = ch === '\n';
    const isExplicitSentenceDelim = ch === '।' || ch === '॥' || ch === '!' || ch === '?' || ch === '|' || ch === '•';
    const isPeriodEnd =
      ch === '.' &&
      (i === text.length - 1 || /\s/.test(text[i + 1])) &&
      !(i > 0 && /\d/.test(text[i - 1]) && i + 1 < text.length && /\d/.test(text[i + 1]));

    if (isLineBreak || isExplicitSentenceDelim || isPeriodEnd) {
      let endIdx = i + 1;
      while (endIdx < text.length && text[endIdx] !== '\n' && /\s/.test(text[endIdx])) {
        endIdx++;
      }
      boundaries.push({ start: segStart, end: endIdx });
      segStart = endIdx;
      i = endIdx - 1;
    }
  }

  if (segStart < text.length) {
    boundaries.push({ start: segStart, end: text.length });
  }

  const nonEmpty: SentenceRange[] = [];
  for (const b of boundaries) {
    let ts = b.start;
    let te = b.end;
    while (ts < te && isWhitespaceChar(text[ts])) ts++;
    while (te > ts && isWhitespaceChar(text[te - 1])) te--;
    const slice = text.slice(ts, te);
    if (slice.length > 0 || boundaries.length === 1) {
      nonEmpty.push({
        index: nonEmpty.length,
        start: b.start,
        end: b.end,
        trimmedStart: ts,
        trimmedEnd: te,
        text: slice,
      });
    }
  }

  if (nonEmpty.length === 0) {
    return [{
      index: 0,
      start: 0,
      end: text.length,
      trimmedStart: 0,
      trimmedEnd: text.length,
      text: text.trim(),
    }];
  }

  return nonEmpty;
}

/**
 * Determine which sentence contains the cursor position.
 */
export function getActiveSentenceIndex(ranges: SentenceRange[], cursor: number): number {
  if (ranges.length === 0) return 0;
  for (let i = ranges.length - 1; i >= 0; i--) {
    const r = ranges[i];
    if (cursor >= r.start && (cursor < r.end || i === ranges.length - 1)) {
      return i;
    }
  }
  return 0;
}

/**
 * Jump to a specific sentence index or move relative (-1 prev, +1 next).
 * Places cursor cleanly at the editable end of the target sentence (just before trailing punctuation)
 * or at the start of the target sentence based on `position`.
 */
export function jumpToSentence(
  state: TextSelectionState,
  target: number | 'prev' | 'next',
  position: 'start' | 'beforePunct' | 'end' = 'start'
): TextSelectionState {
  const ranges = getSentenceRanges(state.text);
  const curIdx = getActiveSentenceIndex(ranges, state.cursor);
  let targetIdx: number;

  if (target === 'prev') {
    if (curIdx > 0) {
      targetIdx = curIdx - 1;
    } else {
      return { text: state.text, cursor: 0, selStart: 0, selEnd: 0 };
    }
  } else if (target === 'next') {
    if (curIdx < ranges.length - 1) {
      targetIdx = curIdx + 1;
    } else {
      const len = state.text.length;
      return { text: state.text, cursor: len, selStart: len, selEnd: len };
    }
  } else {
    targetIdx = Math.max(0, Math.min(ranges.length - 1, target));
  }

  const r = ranges[targetIdx];
  let nextPos = r.trimmedStart;
  if (position === 'end') {
    nextPos = r.trimmedEnd;
  } else if (position === 'beforePunct') {
    nextPos = r.trimmedEnd;
    if (nextPos > r.trimmedStart) {
      const lastCh = state.text[nextPos - 1];
      if (lastCh === '।' || lastCh === '॥' || lastCh === '.' || lastCh === '!' || lastCh === '?' || lastCh === '|') {
        nextPos -= 1;
        while (nextPos > r.trimmedStart && isWhitespaceChar(state.text[nextPos - 1])) {
          nextPos -= 1;
        }
      }
    }
  }
  return clampTextSelection(state.text, nextPos, nextPos, nextPos);
}

/**
 * Move cursor by one word left (-1) or right (+1).
 * Uses whitespace boundaries so Hindi Devanagari words with matras jump intact.
 */
export function moveCursorWord(state: TextSelectionState, delta: -1 | 1): TextSelectionState {
  const { text } = state;
  let pos = Math.max(0, Math.min(text.length, state.cursor));

  if (delta < 0) {
    if (pos === 0) return clampTextSelection(text, 0, 0, 0);
    while (pos > 0 && isWhitespaceChar(text[pos - 1])) {
      pos--;
    }
    while (pos > 0 && !isWhitespaceChar(text[pos - 1])) {
      pos--;
    }
    return clampTextSelection(text, pos, pos, pos);
  }

  if (pos >= text.length) return clampTextSelection(text, text.length, text.length, text.length);
  if (isWhitespaceChar(text[pos])) {
    while (pos < text.length && isWhitespaceChar(text[pos])) {
      pos++;
    }
  } else {
    while (pos < text.length && !isWhitespaceChar(text[pos])) {
      pos++;
    }
    while (pos < text.length && isWhitespaceChar(text[pos])) {
      pos++;
    }
  }
  return clampTextSelection(text, pos, pos, pos);
}

/**
 * Select the word under or immediately adjacent to the cursor.
 * Preserves attached sentence punctuation (.,!?;:|।॥) when selecting an actual word.
 */
export function selectWordAtCursor(state: TextSelectionState): TextSelectionState {
  const { text } = state;
  if (!text) return clampTextSelection('', 0, 0, 0);
  let idx = Math.max(0, Math.min(text.length, state.cursor));

  // If cursor is on whitespace or at end, look backward first; if still whitespace, look forward.
  if (idx === text.length || isWhitespaceChar(text[idx])) {
    let lookBack = idx - 1;
    while (lookBack >= 0 && isWhitespaceChar(text[lookBack])) {
      lookBack--;
    }
    if (lookBack >= 0) {
      idx = lookBack;
    } else {
      let lookFwd = idx;
      while (lookFwd < text.length && isWhitespaceChar(text[lookFwd])) {
        lookFwd++;
      }
      if (lookFwd >= text.length) {
        return clampTextSelection(text, idx, idx, idx);
      }
      idx = lookFwd;
    }
  }

  let start = idx;
  let end = idx + 1;
  while (start > 0 && !isWhitespaceChar(text[start - 1])) {
    start--;
  }
  while (end < text.length && !isWhitespaceChar(text[end])) {
    end++;
  }

  // Trim outer punctuation only if inner characters remain (so "बजे।" selects "बजे", while "|" selects "|")
  let tStart = start;
  let tEnd = end;
  const punctSet = new Set([',', '.', '!', '?', ';', ':', '|', '।', '॥', '(', ')', '[', ']', '"', "'"]);
  while (tStart < tEnd && punctSet.has(text[tStart])) tStart++;
  while (tEnd > tStart && punctSet.has(text[tEnd - 1])) tEnd--;
  if (tStart < tEnd) {
    start = tStart;
    end = tEnd;
  }

  return clampTextSelection(text, end, start, end);
}

/**
 * Select the full sentence containing the cursor.
 */
export function selectSentenceAtCursor(state: TextSelectionState): TextSelectionState {
  const { text } = state;
  if (!text) return clampTextSelection('', 0, 0, 0);
  const ranges = getSentenceRanges(text);
  const idx = getActiveSentenceIndex(ranges, state.cursor);
  const r = ranges[idx];
  return clampTextSelection(text, r.trimmedEnd, r.trimmedStart, r.trimmedEnd);
}

/**
 * Insert text at the current cursor position (or replace active selection), respecting maxLength
 * without chopping characters from later sentences.
 */
export function insertTextAtCursor(
  state: TextSelectionState,
  insertStr: string,
  maxLength: number = 400
): TextSelectionState {
  const clamped = clampTextSelection(state.text, state.cursor, state.selStart, state.selEnd);
  const hasSel = clamped.selStart !== clamped.selEnd;
  const replaceStart = hasSel ? clamped.selStart : clamped.cursor;
  const replaceEnd = hasSel ? clamped.selEnd : clamped.cursor;

  const before = clamped.text.slice(0, replaceStart);
  const after = clamped.text.slice(replaceEnd);
  const remainingRoom = Math.max(0, maxLength - (before.length + after.length));
  const clippedInsert = insertStr.length > remainingRoom ? insertStr.slice(0, remainingRoom) : insertStr;

  const nextText = before + clippedInsert + after;
  const nextCursor = before.length + clippedInsert.length;
  return clampTextSelection(nextText, nextCursor, nextCursor, nextCursor);
}

/**
 * Delete active selection, or delete 1 code point before the cursor (never jumps to end of text).
 */
export function backspaceAtCursor(state: TextSelectionState): TextSelectionState {
  const clamped = clampTextSelection(state.text, state.cursor, state.selStart, state.selEnd);
  if (clamped.selStart !== clamped.selEnd) {
    const nextText = clamped.text.slice(0, clamped.selStart) + clamped.text.slice(clamped.selEnd);
    return clampTextSelection(nextText, clamped.selStart, clamped.selStart, clamped.selStart);
  }
  if (clamped.cursor <= 0) return clamped;
  const delStart = stepCharLeft(clamped.text, clamped.cursor);
  const nextText = clamped.text.slice(0, delStart) + clamped.text.slice(clamped.cursor);
  return clampTextSelection(nextText, delStart, delStart, delStart);
}

/**
 * Delete active selection, or delete 1 code point after the cursor.
 */
export function deleteForwardAtCursor(state: TextSelectionState): TextSelectionState {
  const clamped = clampTextSelection(state.text, state.cursor, state.selStart, state.selEnd);
  if (clamped.selStart !== clamped.selEnd) {
    const nextText = clamped.text.slice(0, clamped.selStart) + clamped.text.slice(clamped.selEnd);
    return clampTextSelection(nextText, clamped.selStart, clamped.selStart, clamped.selStart);
  }
  if (clamped.cursor >= clamped.text.length) return clamped;
  const delEnd = stepCharRight(clamped.text, clamped.cursor);
  const nextText = clamped.text.slice(0, clamped.cursor) + clamped.text.slice(delEnd);
  return clampTextSelection(nextText, clamped.cursor, clamped.cursor, clamped.cursor);
}

/**
 * Delete active selection, or delete the whole word at/before the cursor cleanly (trimming extra separator space).
 */
export function deleteWordAtCursor(state: TextSelectionState): TextSelectionState {
  const clamped = clampTextSelection(state.text, state.cursor, state.selStart, state.selEnd);
  if (clamped.selStart !== clamped.selEnd) {
    let start = clamped.selStart;
    let end = clamped.selEnd;
    if (start > 0 && isWhitespaceChar(clamped.text[start - 1]) && end < clamped.text.length && isWhitespaceChar(clamped.text[end])) {
      end++;
    } else if (start === 0 && end < clamped.text.length && isWhitespaceChar(clamped.text[end])) {
      end++;
    }
    const nextText = clamped.text.slice(0, start) + clamped.text.slice(end);
    return clampTextSelection(nextText, start, start, start);
  }

  const wordSel = selectWordAtCursor(clamped);
  if (wordSel.selStart === wordSel.selEnd) return clamped;
  let start = wordSel.selStart;
  let end = wordSel.selEnd;
  if (start > 0 && isWhitespaceChar(clamped.text[start - 1]) && end < clamped.text.length && isWhitespaceChar(clamped.text[end])) {
    end++;
  } else if (start === 0 && end < clamped.text.length && isWhitespaceChar(clamped.text[end])) {
    end++;
  } else if (end === clamped.text.length && start > 0 && isWhitespaceChar(clamped.text[start - 1])) {
    start--;
  }
  const nextText = clamped.text.slice(0, start) + clamped.text.slice(end);
  return clampTextSelection(nextText, start, start, start);
}
