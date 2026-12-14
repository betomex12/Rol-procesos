import React from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { TEAMS } from '../data/roster';
import {
  formatShortSpanishDate,
  formatSpanishDate,
  getWeekdaySpanish,
  VacationBlockSummary,
} from '../utils/shiftEngine';

interface VacationsPanelProps {
  vacations: VacationBlockSummary[];
  onRegisterNew: () => void;
  onCoverWith12h: (block: VacationBlockSummary) => void;
  onCoverWithPerson: (block: VacationBlockSummary) => void;
  onRemoveVacation: (block: VacationBlockSummary) => Promise<void>;
  onJumpToDate: (dateKey: string) => void;
}

export const VacationsPanel: React.FC<VacationsPanelProps> = ({
  vacations,
  onRegisterNew,
  onCoverWith12h,
  onCoverWithPerson,
  onRemoveVacation,
  onJumpToDate,
}) => {
  const uncoveredCount = vacations.filter(
    (v) => v.coverageType === 'sin_cobertura' || v.hasUncoveredGaps
  ).length;

  return (
    <div className="space-y-4">
      {/* KPI summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Periodos de vacaciones</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {vacations.length}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Registrados en plan o en matriz
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Total días de ausencia</div>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {vacations.reduce((sum, v) => sum + v.days.length, 0)}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Días acumulados de vacaciones
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs text-slate-500">Pendientes de cubrir</div>
          <div
            className={`mt-1 text-2xl font-bold font-mono tabular-nums ${
              uncoveredCount > 0 ? 'text-rose-700' : 'text-emerald-700'
            }`}
          >
            {uncoveredCount}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {uncoveredCount > 0
              ? 'Requieren abrir 12h o asignar reemplazo'
              : 'Todas las vacaciones están cubiertas'}
          </div>
        </div>
      </div>

      {/* Main Vacations List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Vacaciones del Personal
            </h2>
            <p className="text-xs text-slate-600">
              Consulta quién estará de vacaciones, qué días se ausenta y elige abrir turnos de 12 horas o cubrirlo con otra persona
            </p>
          </div>

          <button
            type="button"
            onClick={onRegisterNew}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Registrar vacaciones
          </button>
        </div>

        {vacations.length === 0 ? (
          <div className="p-10 text-center">
            <Calendar className="w-8 h-8 text-slate-300 mx-auto" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-slate-900">
              No hay vacaciones programadas
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              Registra aquí las fechas de vacaciones de cualquier operador (o márcalas directo en la matriz) para visualizar los días y abrir turnos de 12 horas o asignar un reemplazo.
            </p>
            <button
              type="button"
              onClick={onRegisterNew}
              className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Registrar vacaciones
            </button>
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {vacations.map((block) => {
              const team = TEAMS[block.operator.team];
              const needsAttention =
                block.coverageType === 'sin_cobertura' || block.hasUncoveredGaps;

              return (
                <div
                  key={block.id}
                  className="p-4 sm:px-5 space-y-3 hover:bg-slate-50/50 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2.5 text-sm">
                        <span
                          className="w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold border shrink-0"
                          style={{
                            backgroundColor: team.surfaceBg,
                            color: team.badgeText,
                            borderColor: team.borderHex,
                          }}
                        >
                          {team.id}
                        </span>
                        <span className="font-bold text-slate-900">
                          {block.operator.name}
                        </span>
                        <span className="text-xs text-slate-500">{team.label}</span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-xs font-semibold text-slate-800">
                          {formatSpanishDate(block.startDate)} al {formatSpanishDate(block.endDate)}
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span className="font-mono tabular-nums text-xs text-slate-600">
                          {block.days.length} {block.days.length === 1 ? 'día' : 'días'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {needsAttention ? (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-rose-700">
                            <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {block.coverageDetail}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                            {block.coverageDetail}
                          </span>
                        )}
                        {block.reason && (
                          <>
                            <span aria-hidden="true" className="text-slate-300">
                              ·
                            </span>
                            <span className="text-slate-600">{block.reason}</span>
                          </>
                        )}
                      </div>
                    </div>

                    {/* Direct coverage & management actions */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onCoverWith12h(block)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                        Abrir 12 horas
                      </button>

                      <button
                        type="button"
                        onClick={() => onCoverWithPerson(block)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        <UserCheck className="w-3.5 h-3.5" aria-hidden="true" />
                        Cubrir con otra persona
                      </button>

                      <button
                        type="button"
                        onClick={() => onJumpToDate(block.startDate)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap cursor-pointer"
                      >
                        Ver en matriz
                      </button>

                      <button
                        type="button"
                        onClick={() => onRemoveVacation(block)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-rose-700 bg-rose-50 border border-rose-200 rounded-lg hover:bg-rose-100 transition-colors whitespace-nowrap cursor-pointer"
                        title="Quitar vacaciones y restaurar rol normal"
                      >
                        <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                        Quitar
                      </button>
                    </div>
                  </div>

                  {/* Exact dates breakdown */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums text-slate-600 pt-1">
                    <span className="font-sans font-medium text-slate-500">Días de vacaciones:</span>
                    {block.days.map((dk, i) => (
                      <React.Fragment key={`${block.id}-${dk}`}>
                        <span className="text-slate-800">
                          {formatShortSpanishDate(dk)} {getWeekdaySpanish(dk, true)}
                        </span>
                        {i < block.days.length - 1 && (
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                        )}
                      </React.Fragment>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
