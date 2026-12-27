/**
 * Pure TV Remote D-Pad Navigation & Focus Recovery Engine
 * Decoupled from React/DOM so row-based navigation (Sehri & Iftar, dense tables)
 * and focus recovery are 100% deterministic and unit-tested.
 */

export type TvNavDirection = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface TvNavNode {
  id: string;
  row: number | null;
  col: number | null;
  cx: number;
  cy: number;
  left: number;
  right: number;
  top: number;
  bottom: number;
  isContent: boolean;
}

/**
 * Shifts a YYYY-MM-DD date string by deltaDays safely in UTC without DST drift.
 */
export function shiftIsoDateByDays(isoDate: string, deltaDays: number): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec((isoDate || '').trim());
  if (!m) return isoDate;
  const year = parseInt(m[1], 10);
  const month = parseInt(m[2], 10) - 1;
  const day = parseInt(m[3], 10);
  const dt = new Date(Date.UTC(year, month, day));
  if (Number.isNaN(dt.getTime())) return isoDate;
  dt.setUTCDate(dt.getUTCDate() + Math.trunc(deltaDays));
  const y = dt.getUTCFullYear();
  const mo = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${mo}-${d}`;
}

/**
 * Deterministic row-aware navigation for structured TV settings panels
 * (such as Sehri & Iftar adjustments + Ramadan monthly timetable).
 *
 * Returns:
 *  - target `data-tv-id` string when handled
 *  - `null` if the current node does not participate in row-aware navigation
 */
export function resolveRowAwareFocusTarget(
  nodes: readonly TvNavNode[],
  currentId: string,
  action: TvNavDirection,
  activeSidebarReturnId: string
): string | null {
  const current = nodes.find((n) => n.id === currentId);
  if (!current || current.row === null) return null;

  const rowNodes = nodes
    .filter((n) => n.isContent && n.row !== null && n.id !== 'btn-save-all');

  if (action === 'RIGHT' || action === 'LEFT') {
    const sameRow = rowNodes
      .filter((n) => n.row === current.row)
      .sort((a, b) => {
        if (a.col !== null && b.col !== null && a.col !== b.col) {
          return a.col - b.col;
        }
        return a.cx - b.cx;
      });
    const idx = sameRow.findIndex((n) => n.id === current.id);
    if (action === 'RIGHT') {
      if (idx >= 0 && idx < sameRow.length - 1) {
        return sameRow[idx + 1].id;
      }
      return current.id;
    }
    // LEFT
    if (idx > 0) {
      return sameRow[idx - 1].id;
    }
    return activeSidebarReturnId;
  }

  if (action === 'DOWN') {
    const rowsBelow = rowNodes.filter((n) => (n.row as number) > (current.row as number));
    if (rowsBelow.length === 0) return current.id;
    const nextRow = Math.min(...rowsBelow.map((n) => n.row as number));
    const candidates = rowsBelow.filter((n) => n.row === nextRow);
    let best = candidates[0];
    let bestDx = Infinity;
    for (const c of candidates) {
      const dx = Math.abs(c.cx - current.cx);
      if (dx < bestDx) {
        bestDx = dx;
        best = c;
      }
    }
    return best.id;
  }

  // UP
  const rowsAbove = rowNodes.filter((n) => (n.row as number) < (current.row as number));
  if (rowsAbove.length === 0) {
    const hasSaveAll = nodes.some((n) => n.id === 'btn-save-all');
    return hasSaveAll ? 'btn-save-all' : current.id;
  }
  const prevRow = Math.max(...rowsAbove.map((n) => n.row as number));
  const candidates = rowsAbove.filter((n) => n.row === prevRow);
  let best = candidates[0];
  let bestDx = Infinity;
  for (const c of candidates) {
    const dx = Math.abs(c.cx - current.cx);
    if (dx < bestDx) {
      bestDx = dx;
      best = c;
    }
  }
  return best.id;
}

/**
 * Ensures TV remote focus never gets orphaned or snaps unexpectedly to nav-prayers
 * when a control unmounts, becomes disabled, or a tab changes.
 */
export function resolveRecoveredTvFocusId(
  availableIds: readonly string[],
  contentIds: readonly string[],
  currentFocusedId: string,
  activeSidebarReturnId: string
): string | null {
  if (availableIds.length === 0) return null;
  if (currentFocusedId && availableIds.includes(currentFocusedId)) {
    return currentFocusedId;
  }
  if (currentFocusedId.startsWith('nav-')) {
    if (availableIds.includes(activeSidebarReturnId)) {
      return activeSidebarReturnId;
    }
    const firstNav = availableIds.find((id) => id.startsWith('nav-'));
    return firstNav || availableIds[0];
  }
  const primaryContent = contentIds.find((id) => id !== 'btn-save-all' && availableIds.includes(id));
  if (primaryContent) return primaryContent;
  if (availableIds.includes(activeSidebarReturnId)) {
    return activeSidebarReturnId;
  }
  return availableIds[0];
}
