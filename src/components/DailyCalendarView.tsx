import React from 'react';
import { AlertTriangle, ChevronLeft, ChevronRight } from 'lucide-react';
import { PROCESS_OPERATORS, TEAMS } from '../data/roster';
import {
  Operator,
  ResolvedShift,
  ShiftFilterOption,
  ShiftOverride,
} from '../types/schedule';
import {
  evaluateDateCoverageWarnings,
  formatShortSpanishDate,
  getDaysInMonthKeys,
  getMonthLabelSpanish,
  getWeekdaySpanish,
  matchesShiftFilter,
  resolveOperatorShift,
} from '../utils/shiftEngine';

interface DailyCalendarViewProps {
  year: number;
  monthIndex0: number;
  onChangeMonth: (year: number, monthIndex0: number) => void;
  todayKey: string;
  overridesMap: Map<string, ShiftOverride>;
  shiftFilter: ShiftFilterOption;
  selectedOperatorId: string;
  onSelectCell: (operator: Operator, dateKey: string, shift: ResolvedShift) => void;
}

export const DailyCalendarView: React.FC<DailyCalendarViewProps> = ({
  year,
  monthIndex0,
  onChangeMonth,
  todayKey,
  overridesMap,
  shiftFilter,
  selectedOperatorId,
  onSelectCell,
}) => {
  const days = getDaysInMonthKeys(year, monthIndex0);

  const handlePrevMonth = () => {
    if (monthIndex0 === 0) onChangeMonth(year - 1, 11);
    else onChangeMonth(year, monthIndex0 - 1);
  };

  const handleNextMonth = () => {
    if (monthIndex0 === 11) onChangeMonth(year + 1, 0);
    else onChangeMonth(year, monthIndex0 + 1);
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Calendario Diario — {getMonthLabelSpanish(year, monthIndex0)}
          </h2>
          <p className="text-xs text-slate-600">
            Visualiza qué operador de procesos trabaja cada día y en qué turno
          </p>
        </div>

        <div className="inline-flex items-center gap-1 border border-slate-200 bg-white rounded-lg p-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            aria-label="Mes anterior"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <span className="px-3 text-xs font-semibold text-slate-800 whitespace-nowrap">
            {getMonthLabelSpanish(year, monthIndex0)}
          </span>
          <button
            type="button"
            onClick={handleNextMonth}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
            aria-label="Mes siguiente"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="p-4 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
        {days.map((dk) => {
          const isToday = dk === todayKey;
          const warnings = evaluateDateCoverageWarnings(dk, overridesMap);
          const entries = PROCESS_OPERATORS.filter(
            (op) => selectedOperatorId === 'all' || op.id === selectedOperatorId
          ).map((op) => ({
            op,
            shift: resolveOperatorShift(op, dk, overridesMap),
          }));

          // Sort working shifts chronologically (6:00 / 12h_dia -> 14:00 -> 12h_noche / 21:30 -> descanso -> vacaciones)
          const sortOrder: Record<string, number> = {
            '6:00': 1,
            '12h_dia': 1,
            '14:00': 2,
            '12h_noche': 3,
            '21:30': 3,
            custom: 4,
            descanso: 5,
            vacaciones: 6,
          };
          entries.sort(
            (a, b) => (sortOrder[a.shift.shiftType] || 9) - (sortOrder[b.shift.shiftType] || 9)
          );

          const anyMatch = entries.some((e) => matchesShiftFilter(e.shift, shiftFilter));

          return (
            <div
              key={dk}
              className={`border rounded-lg p-3.5 transition-opacity ${
                isToday
                  ? 'border-slate-900 bg-slate-50/70'
                  : 'border-slate-200 bg-white'
              } ${anyMatch ? 'opacity-100' : 'opacity-35'}`}
            >
              <div className="flex items-center justify-between gap-2 pb-2 mb-2 border-b border-slate-100">
                <div className="flex items-baseline gap-2">
                  <span className="font-mono tabular-nums text-sm font-bold text-slate-900">
                    {formatShortSpanishDate(dk)}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    {getWeekdaySpanish(dk, true)}
                  </span>
                  {isToday && (
                    <span className="text-[11px] font-semibold text-slate-900">· Hoy</span>
                  )}
                </div>
                {warnings.length > 0 && (
                  <span
                    title={warnings.join(' ')}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-700"
                  >
                    <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                    Revisar
                  </span>
                )}
              </div>

              <div className="space-y-1.5">
                {entries.map(({ op, shift }) => {
                  const team = TEAMS[op.team];
                  const matched = matchesShiftFilter(shift, shiftFilter);

                  return (
                    <button
                      key={`${dk}-${op.id}`}
                      type="button"
                      onClick={() => onSelectCell(op, dk, shift)}
                      className={`w-full px-2 py-1.5 rounded-md flex items-center justify-between gap-2 text-left hover:bg-slate-100 transition-colors cursor-pointer ${
                        matched ? 'opacity-100' : 'opacity-30'
                      }`}
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="w-5 h-5 rounded-xs text-[10px] font-bold flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: team.surfaceBg,
                            color: team.badgeText,
                          }}
                        >
                          {team.id}
                        </span>
                        <span className="text-xs font-semibold text-slate-800 truncate">
                          {op.name}
                        </span>
                      </div>

                      <span
                        className={`text-xs font-mono tabular-nums shrink-0 ${
                          shift.isVacation
                            ? 'text-rose-700 font-bold'
                            : shift.is12Hour
                              ? 'text-amber-700 font-bold'
                              : shift.isWorking
                                ? 'text-slate-900 font-semibold'
                                : 'text-slate-400'
                        }`}
                      >
                        {shift.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
