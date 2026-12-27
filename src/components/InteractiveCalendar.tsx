import React, { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Sparkles } from 'lucide-react';
import {
  buildMonthCalendarGrid,
  CALENDAR_WEEKDAYS_SHORT,
  formatReadableGregorianDate,
  parseIsoDate,
  shiftCalendarMonth,
  type CalendarDayCell,
} from '../utils/calendarLogic';

export interface InteractiveCalendarProps {
  /** Current IST today date in YYYY-MM-DD format */
  todayIso: string;
  /** Currently selected date in YYYY-MM-DD format (defaults to todayIso) */
  selectedIso?: string;
  /** Hijri moon sighting offset in days (-3..+3) */
  hijriOffset?: number;
  /** Callback when a user taps a calendar date */
  onSelectDate?: (isoDate: string, cell: CalendarDayCell) => void;
  /** Visual variant to blend with Home dark sheet or Ramadan emerald admin panel */
  variant?: 'sheet' | 'ramadan';
  /** Optional prefix for deterministic data-testid hooks */
  testIdPrefix?: string;
}

export const InteractiveCalendar: React.FC<InteractiveCalendarProps> = ({
  todayIso,
  selectedIso,
  hijriOffset = 0,
  onSelectDate,
  variant = 'sheet',
  testIdPrefix = 'cal',
}) => {
  const initialIso = selectedIso && parseIsoDate(selectedIso) ? selectedIso : todayIso;
  const initialParsed = parseIsoDate(initialIso) || parseIsoDate(todayIso) || {
    year: new Date().getFullYear(),
    monthIndex0: new Date().getMonth(),
    day: new Date().getDate(),
  };

  const [viewYear, setViewYear] = useState<number>(initialParsed.year);
  const [viewMonth0, setViewMonth0] = useState<number>(initialParsed.monthIndex0);
  const [internalSelectedIso, setInternalSelectedIso] = useState<string>(initialIso);

  const activeSelectedIso =
    selectedIso && parseIsoDate(selectedIso) ? selectedIso : internalSelectedIso;

  // Sync viewed month when external selectedIso changes meaningfully
  useEffect(() => {
    if (selectedIso) {
      const p = parseIsoDate(selectedIso);
      if (p) {
        setInternalSelectedIso(selectedIso);
        setViewYear(p.year);
        setViewMonth0(p.monthIndex0);
      }
    }
  }, [selectedIso]);

  const grid = useMemo(
    () => buildMonthCalendarGrid(viewYear, viewMonth0, todayIso, hijriOffset),
    [viewYear, viewMonth0, todayIso, hijriOffset]
  );

  const selectedCell = useMemo(() => {
    const foundInGrid = grid.cells.find((c) => c.isoDate === activeSelectedIso);
    if (foundInGrid) return foundInGrid;
    const p = parseIsoDate(activeSelectedIso);
    if (!p) return grid.cells.find((c) => c.isToday) || grid.cells[0];
    const targetGrid = buildMonthCalendarGrid(p.year, p.monthIndex0, todayIso, hijriOffset);
    return targetGrid.cells.find((c) => c.isoDate === activeSelectedIso) || grid.cells[0];
  }, [grid.cells, activeSelectedIso, todayIso, hijriOffset]);

  const navigateMonths = (delta: number) => {
    const next = shiftCalendarMonth(viewYear, viewMonth0, delta);
    setViewYear(next.year);
    setViewMonth0(next.monthIndex0);
  };

  const jumpToToday = () => {
    const parsedToday = parseIsoDate(todayIso);
    if (!parsedToday) return;
    setViewYear(parsedToday.year);
    setViewMonth0(parsedToday.monthIndex0);
    setInternalSelectedIso(todayIso);
    const todayGrid = buildMonthCalendarGrid(
      parsedToday.year,
      parsedToday.monthIndex0,
      todayIso,
      hijriOffset
    );
    const todayCell = todayGrid.cells.find((c) => c.isoDate === todayIso);
    if (todayCell && onSelectDate) {
      onSelectDate(todayIso, todayCell);
    }
  };

  const handleDayClick = (cell: CalendarDayCell) => {
    setInternalSelectedIso(cell.isoDate);
    if (!cell.inCurrentMonth) {
      setViewYear(cell.year);
      setViewMonth0(cell.monthIndex0);
    }
    if (onSelectDate) {
      onSelectDate(cell.isoDate, cell);
    }
  };

  const isRamadanVariant = variant === 'ramadan';
  const containerClass = isRamadanVariant
    ? 'rounded-xl bg-[#031F18] border border-[#1a5f4d] p-2.5 space-y-2.5 text-white'
    : 'rounded-2xl bg-white/[0.04] border border-white/10 p-3 space-y-2.5 text-white';
  const navBtnClass = isRamadanVariant
    ? 'w-7 h-7 rounded-lg bg-[#0b382d] hover:bg-[#134e40] border border-[#1f6251] text-white flex items-center justify-center cursor-pointer transition active:scale-95'
    : 'w-8 h-8 rounded-xl bg-white/10 hover:bg-white/20 border border-white/10 text-white flex items-center justify-center cursor-pointer transition active:scale-95';
  const todayBtnClass = isRamadanVariant
    ? 'px-2 py-1 rounded-lg bg-[#F5C518]/15 hover:bg-[#F5C518]/25 border border-[#F5C518]/40 text-[#FFE27A] text-[10px] font-extrabold cursor-pointer transition'
    : 'px-2.5 py-1 rounded-lg bg-amber-400/15 hover:bg-amber-400/25 border border-amber-400/35 text-amber-300 text-[10.5px] font-extrabold cursor-pointer transition';

  return (
    <div data-testid={`${testIdPrefix}-container`} className={containerClass}>
      {/* Month & Year Navigation Bar */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid={`${testIdPrefix}-prev-year`}
            aria-label="Previous Year"
            onClick={() => navigateMonths(-12)}
            className={navBtnClass}
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-prev-month`}
            aria-label="Previous Month"
            onClick={() => navigateMonths(-1)}
            className={navBtnClass}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
        </div>

        <div className="text-center min-w-0 flex-1 px-1">
          <div
            data-testid={`${testIdPrefix}-month-title`}
            className="text-sm font-black text-white tracking-tight leading-tight truncate"
          >
            {grid.monthTitle}
          </div>
          <div
            data-testid={`${testIdPrefix}-hijri-span`}
            className={`text-[10px] font-semibold truncate mt-0.5 ${
              isRamadanVariant ? 'text-[#FFE27A]' : 'text-amber-300/90'
            }`}
          >
            {grid.hijriSpanLabel}
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            data-testid={`${testIdPrefix}-next-month`}
            aria-label="Next Month"
            onClick={() => navigateMonths(1)}
            className={navBtnClass}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
          <button
            type="button"
            data-testid={`${testIdPrefix}-next-year`}
            aria-label="Next Year"
            onClick={() => navigateMonths(12)}
            className={navBtnClass}
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Quick Jump to Today Row */}
      <div className="flex items-center justify-between gap-2 px-0.5">
        <span className="text-[10px] font-semibold text-white/60">
          Gregorian + Hijri Calendar
        </span>
        <button
          type="button"
          data-testid={`${testIdPrefix}-today-btn`}
          onClick={jumpToToday}
          className={todayBtnClass}
        >
          Today
        </button>
      </div>

      {/* Weekday Headers (Sun .. Sat) */}
      <div className="grid grid-cols-7 gap-1 text-center">
        {CALENDAR_WEEKDAYS_SHORT.map((wd, idx) => (
          <div
            key={wd}
            className={`text-[10px] font-extrabold uppercase tracking-wider py-1 ${
              idx === 5
                ? isRamadanVariant
                  ? 'text-[#2FE6A1]'
                  : 'text-emerald-300'
                : 'text-white/55'
            }`}
          >
            {wd}
          </div>
        ))}
      </div>

      {/* Calendar Days Grid */}
      <div
        data-testid={`${testIdPrefix}-grid`}
        className="grid grid-cols-7 gap-1"
        role="grid"
        aria-label={grid.monthTitle}
      >
        {grid.cells.map((cell) => {
          const isSelected = cell.isoDate === activeSelectedIso;
          const cellBg = isSelected
            ? isRamadanVariant
              ? 'bg-[#F5C518] text-[#171100] border-[#FFE27A] shadow-md'
              : 'bg-sky-400 text-[#061326] border-sky-200 shadow-md'
            : cell.isToday
            ? isRamadanVariant
              ? 'bg-[#0e4a3b] text-white border-[#F5C518] ring-1 ring-[#F5C518]/60'
              : 'bg-amber-400/20 text-amber-200 border-amber-400/70 ring-1 ring-amber-400/40'
            : cell.inCurrentMonth
            ? isRamadanVariant
              ? 'bg-[#062b22] hover:bg-[#0d3f33] text-white border-[#134c3e]'
              : 'bg-white/[0.05] hover:bg-white/[0.12] text-white border-white/10'
            : 'bg-transparent hover:bg-white/[0.05] text-white/30 border-transparent';

          return (
            <button
              key={cell.isoDate}
              type="button"
              data-testid={`${testIdPrefix}-day-${cell.isoDate}`}
              data-in-month={cell.inCurrentMonth ? '1' : '0'}
              data-today={cell.isToday ? '1' : '0'}
              aria-label={`${formatReadableGregorianDate(cell.isoDate)}, ${cell.hijriText}`}
              aria-pressed={isSelected}
              onClick={() => handleDayClick(cell)}
              className={`relative min-h-[40px] rounded-xl border flex flex-col items-center justify-center py-1 px-0.5 cursor-pointer touch-manipulation transition ${cellBg}`}
            >
              <span className="text-[12px] font-black leading-none tabular-nums">
                {cell.day}
              </span>
              <span
                className={`text-[8.5px] font-bold leading-none mt-1 tabular-nums ${
                  isSelected
                    ? 'opacity-80'
                    : cell.isToday
                    ? 'text-amber-300'
                    : cell.inCurrentMonth
                    ? 'text-white/55'
                    : 'text-white/25'
                }`}
              >
                {cell.hijriDay}
              </span>
              {cell.festival && (
                <span
                  aria-hidden="true"
                  className={`w-1.5 h-1.5 rounded-full absolute top-1 right-1 ${
                    isSelected ? 'bg-[#061326]' : 'bg-amber-400'
                  }`}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Selected Date Detail Summary */}
      {selectedCell && (
        <div
          data-testid={`${testIdPrefix}-selected-summary`}
          className={`rounded-xl px-3 py-2 border flex flex-wrap items-center justify-between gap-2 ${
            isRamadanVariant
              ? 'bg-[#062b22] border-[#1c6250]'
              : 'bg-white/[0.06] border-white/10'
          }`}
        >
          <div className="min-w-0">
            <div className="text-[11.5px] font-extrabold text-white">
              {formatReadableGregorianDate(selectedCell.isoDate)}
            </div>
            <div
              className={`text-[10.5px] font-bold ${
                isRamadanVariant ? 'text-[#FFE27A]' : 'text-amber-300'
              }`}
            >
              {selectedCell.hijriText}
            </div>
          </div>
          {selectedCell.festival && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/40 text-amber-200 text-[10px] font-extrabold">
              <Sparkles className="w-3 h-3 shrink-0" />
              <span>{selectedCell.festival.nameEn}</span>
            </span>
          )}
        </div>
      )}
    </div>
  );
};
