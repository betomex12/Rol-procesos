import React from 'react';
import { AlertTriangle, Check } from 'lucide-react';
import { TEAMS } from '../data/roster';
import {
  Operator,
  ResolvedShift,
  ShiftFilterOption,
  ShiftOverride,
} from '../types/schedule';
import {
  auditDayCoverage,
  evaluateDateCoverageWarnings,
  formatShortSpanishDate,
  formatSpanishDate,
  getWeekdaySpanish,
  matchesShiftFilter,
  resolveOperatorShift,
} from '../utils/shiftEngine';

interface ScheduleMatrixProps {
  operators: Operator[];
  dateKeys: string[];
  todayKey: string;
  overridesMap: Map<string, ShiftOverride>;
  shiftFilter: ShiftFilterOption;
  onSelectCell: (operator: Operator, dateKey: string, shift: ResolvedShift) => void;
  onOpenInconsistencies: () => void;
}

function getCellPalette(shift: ResolvedShift, teamId: Operator['team'], isProcess: boolean) {
  if (shift.isVacation) {
    return {
      bg: '#FFE4E6',
      text: '#9F1239',
      border: '#FDA4AF',
    };
  }
  if (shift.is12Hour) {
    return shift.shiftType === '12h_dia'
      ? {
          bg: '#FEF3C7',
          text: '#92400E',
          border: '#FCD34D',
        }
      : {
          bg: '#E0E7FF',
          text: '#3730A3',
          border: '#A5B4FC',
        };
  }
  if (!shift.isWorking) {
    return {
      bg: isProcess ? '#F8FAFC' : '#FFFFFF',
      text: '#64748B',
      border: '#E2E8F0',
    };
  }

  const team = TEAMS[teamId];
  if (isProcess) {
    // Richer highlighted rows honoring the underlined/highlighted rows in Excel
    switch (teamId) {
      case 'A':
        return { bg: '#0284C7', text: '#FFFFFF', border: '#0369A1' };
      case 'B':
        return { bg: '#475569', text: '#FFFFFF', border: '#334155' };
      case 'C':
        return { bg: '#CA8A04', text: '#FFFFFF', border: '#A16207' };
      case 'D':
        return { bg: '#15803D', text: '#FFFFFF', border: '#166534' };
    }
  }

  return {
    bg: team.surfaceBg,
    text: '#0F172A',
    border: team.borderHex,
  };
}

export const ScheduleMatrix: React.FC<ScheduleMatrixProps> = ({
  operators,
  dateKeys,
  todayKey,
  overridesMap,
  shiftFilter,
  onSelectCell,
  onOpenInconsistencies,
}) => {
  if (operators.length === 0) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center">
        <p className="text-sm font-medium text-slate-900">
          No hay operadores que coincidan con el filtro actual.
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Limpia la búsqueda o cambia el selector de equipo para ver el rol completo.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
      <div className="px-4 py-3 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2 bg-slate-50">
        <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
          <span className="font-semibold text-slate-900">
            Matriz Rol de Turnos ({formatSpanishDate(dateKeys[0])} –{' '}
            {formatSpanishDate(dateKeys[dateKeys.length - 1])})
          </span>
          <span aria-hidden="true">·</span>
          <span>Haz clic en cualquier celda para modificar turno, vacaciones o abrir 12h</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FEF3C7] border border-[#FCD34D]" />
            12h Día (06–18)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#E0E7FF] border border-[#A5B4FC]" />
            12h Noche (18–06)
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-xs bg-[#FFE4E6] border border-[#FDA4AF]" />
            Vacaciones
          </span>
        </div>
      </div>

      <div className="overflow-x-auto schedule-scroll">
        <table className="w-full border-collapse text-xs">
          <thead>
            <tr className="bg-[#FFF8DC] border-b border-slate-200">
              <th
                scope="col"
                className="sticky left-0 z-20 bg-slate-100 border-r border-slate-200 px-3 py-2 text-center font-semibold text-slate-700 w-14 min-w-[56px]"
              >
                Eq.
              </th>
              <th
                scope="col"
                className="sticky left-[56px] z-20 bg-slate-100 border-r border-slate-300 px-3 py-2 text-left font-semibold text-slate-900 min-w-[188px]"
              >
                Personal
              </th>
              {dateKeys.map((dk) => {
                const isToday = dk === todayKey;
                return (
                  <th
                    key={dk}
                    scope="col"
                    className={`px-2 py-2 text-center border-r border-slate-200 min-w-[82px] ${
                      isToday ? 'bg-slate-900 text-white' : 'bg-[#FEF3C7]/65 text-slate-900'
                    }`}
                  >
                    <div className="font-mono tabular-nums font-semibold text-[11px]">
                      {formatShortSpanishDate(dk)}
                    </div>
                    <div
                      className={`text-[10px] tracking-wide ${
                        isToday ? 'text-slate-200 font-semibold' : 'text-slate-600'
                      }`}
                    >
                      {getWeekdaySpanish(dk, true)}
                    </div>
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-slate-200">
            {operators.map((op) => {
              const team = TEAMS[op.team];
              return (
                <tr
                  key={op.id}
                  className={
                    op.isProcess
                      ? 'bg-slate-50/70 hover:bg-slate-100/70 transition-colors'
                      : 'bg-white hover:bg-slate-50 transition-colors'
                  }
                >
                  <td
                    className="sticky left-0 z-10 border-r border-slate-200 px-2 py-2 text-center font-bold"
                    style={{
                      backgroundColor: op.isProcess ? team.highlightBg : team.surfaceBg,
                      color: op.isProcess ? '#FFFFFF' : team.badgeText,
                    }}
                  >
                    {team.id}
                  </td>
                  <td
                    className={`sticky left-[56px] z-10 border-r border-slate-300 px-3 py-2 whitespace-nowrap ${
                      op.isProcess ? 'bg-slate-100 font-bold text-slate-900' : 'bg-white text-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={op.isVacant ? 'italic text-slate-400' : ''}>
                        {op.name}
                      </span>
                      {op.isProcess && (
                        <span className="text-[10px] font-medium text-slate-500">
                          Procesos
                        </span>
                      )}
                    </div>
                  </td>

                  {dateKeys.map((dk) => {
                    const shift = resolveOperatorShift(op, dk, overridesMap);
                    const matches = matchesShiftFilter(shift, shiftFilter);
                    const palette = getCellPalette(shift, op.team, op.isProcess);
                    const isToday = dk === todayKey;

                    return (
                      <td
                        key={`${op.id}-${dk}`}
                        className={`p-0.5 border-r border-slate-200 text-center align-middle ${
                          isToday ? 'ring-1 ring-inset ring-slate-400/50' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => onSelectCell(op, dk, shift)}
                          title={
                            shift.note
                              ? `${op.name} · ${shift.label} — ${shift.note}`
                              : `${op.name} · ${shift.label} (clic para editar)`
                          }
                          className={`relative w-full h-9 rounded-sm px-1.5 flex flex-col items-center justify-center transition-opacity cursor-pointer focus-visible:outline-2 focus-visible:outline-slate-900 ${
                            matches ? 'opacity-100' : 'opacity-20'
                          }`}
                          style={{
                            backgroundColor: palette.bg,
                            color: palette.text,
                            border: `1px solid ${palette.border}`,
                          }}
                        >
                          <span
                            className={`font-mono tabular-nums leading-tight ${
                              shift.is12Hour || shift.isVacation
                                ? 'text-[10px] font-bold'
                                : shift.isWorking
                                  ? 'text-xs font-semibold'
                                  : 'text-[11px] font-normal'
                            }`}
                          >
                            {shift.shortLabel}
                          </span>
                          {shift.isOverride && (
                            <span
                              className="absolute top-0.5 right-0.5 w-1.5 h-1.5 rounded-full bg-current opacity-80"
                              aria-hidden="true"
                            />
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>

          {/* Bottom row: Process coverage check per day */}
          <tfoot>
            <tr className="bg-slate-50 border-t-2 border-slate-200">
              <td
                colSpan={2}
                className="sticky left-0 z-10 bg-slate-50 border-r border-slate-300 px-3 py-2 text-left text-xs font-semibold text-slate-700"
              >
                Cobertura 24h Procesos
              </td>
              {dateKeys.map((dk) => {
                const audit = auditDayCoverage(dk, overridesMap);
                const warnings = evaluateDateCoverageWarnings(dk, overridesMap);
                const statusLabel =
                  audit.summaryStatus === 'both'
                    ? 'Vacío+Emp.'
                    : audit.summaryStatus === 'gap'
                      ? 'Vacío'
                      : audit.summaryStatus === 'overlap'
                        ? 'Empalme'
                        : 'OK';
                return (
                  <td
                    key={`cov-${dk}`}
                    className="px-1.5 py-2 text-center border-r border-slate-200"
                    title={audit.hasIssues ? warnings.join(' | ') : '24h cubiertas sin inconsistencias'}
                  >
                    {audit.summaryStatus === 'ok' ? (
                      <span className="inline-flex items-center justify-center gap-1 text-[11px] font-medium text-emerald-700">
                        <Check className="w-3 h-3" aria-hidden="true" />
                        OK
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={onOpenInconsistencies}
                        className={`inline-flex items-center justify-center gap-1 text-[11px] font-semibold underline underline-offset-2 cursor-pointer ${
                          audit.summaryStatus === 'gap' || audit.summaryStatus === 'both'
                            ? 'text-rose-700 hover:text-rose-900'
                            : 'text-amber-700 hover:text-amber-900'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3" aria-hidden="true" />
                        {statusLabel}
                      </button>
                    )}
                  </td>
                );
              })}
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
};
