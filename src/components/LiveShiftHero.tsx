import React from 'react';
import { AlertTriangle, Clock, RotateCcw } from 'lucide-react';
import { PROCESS_OPERATORS, TEAMS } from '../data/roster';
import { ActiveMomentSnapshot, Operator } from '../types/schedule';
import {
  formatMinutesDuration,
  formatSpanishDate,
  getWeekdaySpanish,
} from '../utils/shiftEngine';

interface LiveShiftHeroProps {
  snapshot: ActiveMomentSnapshot;
  isSimulatedTime: boolean;
  simulatedDate: string;
  simulatedTime: string;
  onChangeSimulatedDateTime: (date: string, time: string) => void;
  onResetToRealTime: () => void;
  onEditOperatorToday: (operator: Operator, dateKey: string) => void;
  onOpenInconsistencies: () => void;
}

export const LiveShiftHero: React.FC<LiveShiftHeroProps> = ({
  snapshot,
  isSimulatedTime,
  simulatedDate,
  simulatedTime,
  onChangeSimulatedDateTime,
  onResetToRealTime,
  onEditOperatorToday,
  onOpenInconsistencies,
}) => {
  const {
    timestamp,
    todayKey,
    activeEntries,
    nextHandoffs,
    todayShiftsByOperator,
    is12HourModeToday,
    coverageWarnings,
  } = snapshot;

  const hh = String(timestamp.getHours()).padStart(2, '0');
  const mm = String(timestamp.getMinutes()).padStart(2, '0');
  const ss = String(timestamp.getSeconds()).padStart(2, '0');
  const clockStr = `${hh}:${mm}:${ss}`;

  const primaryActive = activeEntries[0];

  return (
    <section
      id="en-turno-section"
      aria-label="Personal en turno al momento"
      className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6"
    >
      {/* Clean unboxed metadata header + time inspector */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 pb-5 border-b border-slate-100">
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs sm:text-sm text-slate-600">
          <span className="font-semibold text-slate-900">Personal en Turno al Momento</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums text-slate-800">
            {getWeekdaySpanish(todayKey)} {formatSpanishDate(todayKey)}
          </span>
          <span aria-hidden="true">·</span>
          <span className="font-mono tabular-nums font-semibold text-slate-900">{clockStr}</span>
          {is12HourModeToday && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-semibold text-amber-700">Modo 12 horas activo</span>
            </>
          )}
          {isSimulatedTime && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-sky-700">Consulta simulada</span>
            </>
          )}
        </div>

        {/* Interactive Date/Time Inspection Control */}
        <div className="flex flex-wrap items-center gap-2">
          <label className="flex items-center gap-1.5 text-xs text-slate-600">
            <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span className="whitespace-nowrap">Consultar hora:</span>
            <input
              type="date"
              value={simulatedDate}
              onChange={(e) => onChangeSimulatedDateTime(e.target.value, simulatedTime)}
              className="px-2 py-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-slate-400"
              aria-label="Fecha a consultar"
            />
          </label>
          <input
            type="time"
            value={simulatedTime}
            onChange={(e) => onChangeSimulatedDateTime(simulatedDate, e.target.value)}
            className="px-2 py-1 text-xs font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-md text-slate-800 focus:outline-none focus:border-slate-400"
            aria-label="Hora a consultar"
          />
          {isSimulatedTime && (
            <button
              type="button"
              onClick={onResetToRealTime}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              Hora real
            </button>
          )}
        </div>
      </div>

      {/* Main 2-column grid */}
      <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Dominant Active Shift Display */}
        <div className="lg:col-span-7 flex flex-col justify-between bg-[#F8FAFC] border border-slate-200 rounded-lg p-5">
          {activeEntries.length > 0 && primaryActive ? (
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600">
                <span>
                  {activeEntries.length > 1
                    ? `En planta en este momento (${activeEntries.length} empalmados)`
                    : 'En planta en este momento'}
                </span>
                <span className="font-mono tabular-nums">
                  {primaryActive.startedYesterday
                    ? `Inició ayer ${formatSpanishDate(primaryActive.shiftDate)} · ${primaryActive.shift.startTime}–${primaryActive.shift.endTime}`
                    : `Horario ${primaryActive.shift.startTime} a ${primaryActive.shift.endTime}`}
                </span>
              </div>

              <div className="mt-3 space-y-4">
                {activeEntries.map((entry) => {
                  const team = TEAMS[entry.operator.team];
                  return (
                    <div key={`${entry.operator.id}-${entry.shiftDate}`}>
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div className="flex items-baseline gap-3">
                          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                            {entry.operator.name}
                          </h1>
                          <span className="text-sm font-semibold text-slate-600">
                            {team.label}
                          </span>
                        </div>
                        <span className="font-mono tabular-nums text-sm sm:text-base font-semibold text-emerald-700">
                          {entry.shift.label}
                        </span>
                      </div>

                      {/* Progress bar */}
                      <div className="mt-3">
                        <div className="h-2 w-full bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-slate-900 transition-transform duration-300"
                            style={{ width: `${Math.round(entry.progressPercent)}%` }}
                          />
                        </div>
                        <div className="mt-1.5 flex items-center justify-between text-xs text-slate-600 font-mono tabular-nums">
                          <span>Transcurrido: {formatMinutesDuration(entry.elapsedMinutes)}</span>
                          <span>Restan: {formatMinutesDuration(entry.remainingMinutes)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="py-4">
              <p className="text-xs font-medium text-amber-700">Alerta de cobertura</p>
              <h1 className="mt-1 text-2xl font-bold text-slate-900">
                Sin operador de procesos asignado a esta hora
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Revisa los turnos de hoy o asigna cobertura de 12 horas en la matriz.
              </p>
            </div>
          )}

          {/* Handoff & Warnings footer */}
          <div className="mt-5 pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-600">
            {nextHandoffs.length > 0 ? (
              <div>
                <span className="text-slate-500">Próximo relevo: </span>
                <span className="font-semibold text-slate-900">
                  {nextHandoffs.map((h) => `${h.operator.name} (${TEAMS[h.operator.team].label})`).join(', ')}
                </span>
                <span className="font-mono tabular-nums text-slate-700">
                  {' '}
                  a las {nextHandoffs[0].shift.startTime} (en{' '}
                  {formatMinutesDuration(nextHandoffs[0].minutesUntilStart)})
                </span>
              </div>
            ) : (
              <span>Sin relevos próximos programados.</span>
            )}

            {coverageWarnings.length > 0 && (
              <button
                type="button"
                onClick={onOpenInconsistencies}
                className="inline-flex items-center gap-1.5 text-amber-700 hover:text-amber-900 font-medium underline underline-offset-2 cursor-pointer text-left"
              >
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{coverageWarnings[0]}</span>
              </button>
            )}
          </div>
        </div>

        {/* Right: Today's 4 Process Operators Summary */}
        <div className="lg:col-span-5 flex flex-col justify-between border border-slate-200 rounded-lg divide-y divide-slate-100">
          <div className="px-4 py-3 bg-slate-50 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-700">
              Personal de Procesos · Hoy {formatSpanishDate(todayKey)}
            </span>
            <span className="text-xs text-slate-500">Clic para editar</span>
          </div>

          {PROCESS_OPERATORS.map((op) => {
            const team = TEAMS[op.team];
            const shift = todayShiftsByOperator[op.id];
            const isCurrentlyOn = activeEntries.some((e) => e.operator.id === op.id);

            let statusColor = 'text-slate-600';
            if (isCurrentlyOn) statusColor = 'text-emerald-700 font-semibold';
            else if (shift?.isVacation) statusColor = 'text-rose-700 font-semibold';
            else if (shift?.is12Hour) statusColor = 'text-amber-700 font-semibold';
            else if (shift?.isWorking) statusColor = 'text-slate-900 font-medium';

            return (
              <button
                key={op.id}
                type="button"
                onClick={() => onEditOperatorToday(op, todayKey)}
                className="w-full px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className="w-7 h-7 rounded-md flex items-center justify-center text-xs font-bold shrink-0 border"
                    style={{
                      backgroundColor: team.surfaceBg,
                      color: team.badgeText,
                      borderColor: team.borderHex,
                    }}
                  >
                    {team.id}
                  </span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-900 truncate">
                      {op.name}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {isCurrentlyOn
                        ? 'En turno ahora'
                        : shift?.note
                          ? shift.note
                          : team.label}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className={`text-xs sm:text-sm font-mono tabular-nums ${statusColor}`}>
                    {shift?.shortLabel || 'descanso'}
                  </div>
                  {shift?.isWorking && (
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {shift.startTime}–{shift.endTime}
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
