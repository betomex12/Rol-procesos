import React, { useMemo, useState } from 'react';
import { AlertOctagon, AlertTriangle, CheckCircle2, Clock } from 'lucide-react';
import { PROCESS_OPERATORS, TEAMS } from '../data/roster';
import {
  DayAuditResult,
  Operator,
  ResolvedShift,
  ShiftOverride,
} from '../types/schedule';
import {
  addDays,
  auditDateRangeCoverage,
  formatMinutesDuration,
  formatSpanishDate,
  getWeekdaySpanish,
  resolveOperatorShift,
} from '../utils/shiftEngine';

interface InconsistenciesPanelProps {
  startDateKey: string;
  overridesMap: Map<string, ShiftOverride>;
  onSelectShiftToEdit: (operator: Operator, dateKey: string, shift: ResolvedShift) => void;
  onJumpToMatrixDate: (dateKey: string) => void;
  onOpen12hPlanner: () => void;
}

type AuditFilterMode = 'issues' | 'gaps' | 'overlaps' | 'all';

export const InconsistenciesPanel: React.FC<InconsistenciesPanelProps> = ({
  startDateKey,
  overridesMap,
  onSelectShiftToEdit,
  onJumpToMatrixDate,
  onOpen12hPlanner,
}) => {
  const [auditDays, setAuditDays] = useState<number>(30);
  const [filterMode, setFilterMode] = useState<AuditFilterMode>('issues');

  const auditResults: DayAuditResult[] = useMemo(
    () => auditDateRangeCoverage(startDateKey, auditDays, overridesMap),
    [startDateKey, auditDays, overridesMap]
  );

  const stats = useMemo(() => {
    let okDays = 0;
    let gapDays = 0;
    let overlapDays = 0;
    let issueDays = 0;
    for (const day of auditResults) {
      if (!day.hasIssues) okDays++;
      else issueDays++;
      if (day.gaps.length > 0) gapDays++;
      if (day.overlaps.length > 0) overlapDays++;
    }
    return { okDays, gapDays, overlapDays, issueDays };
  }, [auditResults]);

  const filteredDays = useMemo(() => {
    return auditResults.filter((day) => {
      if (filterMode === 'issues') return day.hasIssues;
      if (filterMode === 'gaps') return day.gaps.length > 0;
      if (filterMode === 'overlaps') return day.overlaps.length > 0;
      return true;
    });
  }, [auditResults, filterMode]);

  return (
    <div className="space-y-4">
      {/* Summary KPI strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Ventana auditada</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {auditDays} días
          </div>
          <div className="mt-0.5 text-[11px] font-mono tabular-nums text-slate-500">
            {formatSpanishDate(startDateKey)} – {formatSpanishDate(addDays(startDateKey, auditDays - 1))}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Días 24h cubiertas</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {stats.okDays}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Sin empalmes ni horas vacías
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Días con horas vacías</div>
          <div
            className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
              stats.gapDays > 0 ? 'text-rose-700' : 'text-slate-900'
            }`}
          >
            {stats.gapDays}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Espacios sin operador en turno
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Días con empalmes</div>
          <div
            className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
              stats.overlapDays > 0 ? 'text-amber-700' : 'text-slate-900'
            }`}
          >
            {stats.overlapDays}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Dos o más personas al mismo tiempo
          </div>
        </div>
      </div>

      {/* Main Audit Container */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-slate-50 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Auditoría de Inconsistencias y Cobertura 24h
            </h2>
            <p className="text-xs text-slate-600">
              Detecta horas vacías sin personal o traslapes entre operadores de procesos (00:00 a 24:00, incluyendo cierres nocturnos del día previo)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center bg-slate-200/70 rounded-lg p-0.5">
              {(
                [
                  { id: 'issues', label: `Inconsistencias (${stats.issueDays})` },
                  { id: 'gaps', label: `Vacíos (${stats.gapDays})` },
                  { id: 'overlaps', label: `Empalmes (${stats.overlapDays})` },
                  { id: 'all', label: 'Todos' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setFilterMode(opt.id)}
                  className={`px-2.5 py-1 text-xs rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    filterMode === opt.id
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center bg-slate-200/70 rounded-lg p-0.5">
              {[14, 30, 60].map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setAuditDays(d)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                    auditDays === d
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
        </div>

        {filteredDays.length === 0 ? (
          <div className="p-10 text-center">
            <CheckCircle2 className="w-9 h-9 text-emerald-600 mx-auto" aria-hidden="true" />
            <p className="mt-3 text-sm font-bold text-slate-900">
              Cobertura continua al 100% sin inconsistencias
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              En los {auditDays} días revisados hay exactamente un operador de procesos asignado en cada hora del día, sin horas vacías ni empalmes.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {filteredDays.map((day) => {
              return (
                <div key={day.dateKey} className="p-4 sm:px-5 space-y-3">
                  {/* Day Header */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2 text-sm">
                      <span className="font-mono tabular-nums font-bold text-slate-900">
                        {formatSpanishDate(day.dateKey)}
                      </span>
                      <span className="text-xs font-medium text-slate-500">
                        {getWeekdaySpanish(day.dateKey)}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      {day.summaryStatus === 'ok' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          24h cubiertas
                        </span>
                      ) : (
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          {day.gaps.length > 0 && (
                            <span className="inline-flex items-center gap-1 font-semibold text-rose-700">
                              <AlertOctagon className="w-3.5 h-3.5" aria-hidden="true" />
                              {formatMinutesDuration(day.totalGapMinutes)} sin personal
                            </span>
                          )}
                          {day.overlaps.length > 0 && (
                            <span className="inline-flex items-center gap-1 font-semibold text-amber-700">
                              <AlertTriangle className="w-3.5 h-3.5" aria-hidden="true" />
                              {formatMinutesDuration(day.totalOverlapMinutes)} empalmado
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onJumpToMatrixDate(day.dateKey)}
                        className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-md hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Ver en matriz
                      </button>
                      {day.gaps.length > 0 && (
                        <button
                          type="button"
                          onClick={onOpen12hPlanner}
                          className="px-2.5 py-1 text-xs font-semibold text-white bg-slate-900 rounded-md hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                        >
                          Abrir 12h
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 24-hour timeline bar */}
                  <div>
                    <div
                      className="h-7 w-full rounded-md overflow-hidden border border-slate-200 flex bg-slate-100"
                      role="img"
                      aria-label={`Línea de tiempo 24 horas del ${formatSpanishDate(day.dateKey)}`}
                    >
                      {day.segments.map((seg, idx) => {
                        const widthPct = (seg.durationMinutes / 1440) * 100;
                        let bgClass = 'bg-emerald-100 text-emerald-950 border-r border-emerald-200';
                        let label = seg.operators[0]?.operator.name.split(' ')[0] || '';

                        if (seg.status === 'gap') {
                          bgClass = 'bg-rose-600 text-white border-r border-rose-700';
                          label = 'VACÍO';
                        } else if (seg.status === 'overlap') {
                          bgClass = 'bg-amber-400 text-amber-950 border-r border-amber-500';
                          label = `×${seg.operators.length}`;
                        }

                        return (
                          <div
                            key={`${day.dateKey}-seg-${idx}`}
                            style={{ width: `${widthPct}%` }}
                            title={
                              seg.status === 'gap'
                                ? `Sin personal: ${seg.startLabel}–${seg.endLabel} (${formatMinutesDuration(seg.durationMinutes)})`
                                : `${seg.startLabel}–${seg.endLabel}: ${seg.operators
                                    .map((o) => `${o.operator.name} (${o.shift.shortLabel})`)
                                    .join(', ')}`
                            }
                            className={`h-full flex items-center justify-center px-1 text-[10px] font-mono tabular-nums font-semibold overflow-hidden whitespace-nowrap ${bgClass}`}
                          >
                            {widthPct >= 7 ? label : ''}
                          </div>
                        );
                      })}
                    </div>

                    {/* Ruler ticks */}
                    <div className="mt-1 flex justify-between text-[10px] font-mono tabular-nums text-slate-400">
                      <span>00:00</span>
                      <span>06:00</span>
                      <span>12:00</span>
                      <span>18:00</span>
                      <span>24:00</span>
                    </div>
                  </div>

                  {/* Detailed issue explanations & quick fix triggers */}
                  {day.hasIssues && (
                    <div className="space-y-2 pt-1">
                      {day.gaps.map((gap, idx) => (
                        <div
                          key={`${day.dateKey}-gap-${idx}`}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 text-rose-900">
                            <Clock className="w-3.5 h-3.5 text-rose-700 shrink-0" aria-hidden="true" />
                            <span>
                              <strong className="font-mono tabular-nums">
                                {gap.startLabel}–{gap.endLabel}
                              </strong>{' '}
                              ({formatMinutesDuration(gap.durationMinutes)}) ·{' '}
                              <span className="font-semibold">Hora vacía sin nadie en turno</span>
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-rose-700 mr-1">Asignar a:</span>
                            {PROCESS_OPERATORS.map((op) => {
                              const targetDate = gap.startMin < 360 ? addDays(day.dateKey, -1) : day.dateKey;
                              const currentShift = resolveOperatorShift(op, targetDate, overridesMap);
                              return (
                                <button
                                  key={`${day.dateKey}-fixgap-${idx}-${op.id}`}
                                  type="button"
                                  onClick={() => onSelectShiftToEdit(op, targetDate, currentShift)}
                                  className="px-2 py-1 text-[11px] font-medium bg-white border border-rose-200 text-rose-900 rounded-md hover:bg-rose-100 transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  {op.name.split(' ')[0]} ({op.team})
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}

                      {day.overlaps.map((ov, idx) => (
                        <div
                          key={`${day.dateKey}-ov-${idx}`}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 text-amber-950">
                            <AlertTriangle
                              className="w-3.5 h-3.5 text-amber-700 shrink-0"
                              aria-hidden="true"
                            />
                            <span>
                              <strong className="font-mono tabular-nums">
                                {ov.startLabel}–{ov.endLabel}
                              </strong>{' '}
                              ({formatMinutesDuration(ov.durationMinutes)}) ·{' '}
                              <span className="font-semibold">Personal empalmado:</span>{' '}
                              {ov.operators
                                .map(
                                  (o) =>
                                    `${o.operator.name} (${o.shift.shortLabel}${
                                      o.startedYesterday ? ', inició ayer' : ''
                                    })`
                                )
                                .join(' + ')}
                            </span>
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[11px] text-amber-800 mr-1">Ajustar:</span>
                            {ov.operators.map((item) => {
                              const team = TEAMS[item.operator.team];
                              return (
                                <button
                                  key={`${day.dateKey}-fixov-${idx}-${item.operator.id}-${item.shiftDate}`}
                                  type="button"
                                  onClick={() =>
                                    onSelectShiftToEdit(item.operator, item.shiftDate, item.shift)
                                  }
                                  className="px-2 py-1 text-[11px] font-medium bg-white border border-amber-300 text-amber-950 rounded-md hover:bg-amber-100 transition-colors whitespace-nowrap cursor-pointer"
                                >
                                  {item.operator.name.split(' ')[0]} ({team.id})
                                  {item.startedYesterday ? ' · ayer' : ''}
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
