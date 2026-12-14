import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import { OPERATORS, PROCESS_OPERATORS, TEAMS } from '../data/roster';
import {
  addDays,
  buildVacationPlanPreview,
  formatShortSpanishDate,
  getWeekdaySpanish,
  VacationStrategy,
} from '../utils/shiftEngine';

export interface VacationModalInitialConfig {
  operatorId?: string;
  startDate?: string;
  endDate?: string;
  strategy?: VacationStrategy;
  replacementOperatorId?: string;
}

interface Vacation12hModalProps {
  defaultStartDate: string;
  initialConfig?: VacationModalInitialConfig;
  onClose: () => void;
  onApplyPlan: (params: {
    vacationOperatorId: string;
    startDate: string;
    endDate: string;
    strategy: VacationStrategy;
    dayCoverOperatorId: string;
    nightCoverOperatorId: string;
    replacementOperatorId: string;
    reason: string;
  }) => Promise<void>;
}

export const Vacation12hModal: React.FC<Vacation12hModalProps> = ({
  defaultStartDate,
  initialConfig,
  onClose,
  onApplyPlan,
}) => {
  const [vacationOperatorId, setVacationOperatorId] = useState<string>(
    initialConfig?.operatorId || PROCESS_OPERATORS[0].id
  );
  const [startDate, setStartDate] = useState<string>(
    initialConfig?.startDate || defaultStartDate
  );
  const [endDate, setEndDate] = useState<string>(
    initialConfig?.endDate || addDays(initialConfig?.startDate || defaultStartDate, 5)
  );
  const [strategy, setStrategy] = useState<VacationStrategy>(
    initialConfig?.strategy || '12h_rotativo'
  );

  const remainingOperators = useMemo(
    () => PROCESS_OPERATORS.filter((op) => op.id !== vacationOperatorId),
    [vacationOperatorId]
  );

  const replacementCandidates = useMemo(
    () =>
      OPERATORS.filter((op) => !op.isVacant && op.id !== vacationOperatorId),
    [vacationOperatorId]
  );

  const [dayCoverOperatorId, setDayCoverOperatorId] = useState<string>(
    remainingOperators[0]?.id || ''
  );
  const [nightCoverOperatorId, setNightCoverOperatorId] = useState<string>(
    remainingOperators[1]?.id || ''
  );
  const [replacementOperatorId, setReplacementOperatorId] = useState<string>(
    initialConfig?.replacementOperatorId ||
      replacementCandidates.find((op) => !op.isProcess)?.id ||
      replacementCandidates[0]?.id ||
      ''
  );
  const [reason, setReason] = useState<string>('Vacaciones programadas');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const effectiveDayCover = remainingOperators.some((op) => op.id === dayCoverOperatorId)
    ? dayCoverOperatorId
    : remainingOperators[0]?.id || '';
  const effectiveNightCover = remainingOperators.some(
    (op) => op.id === nightCoverOperatorId && op.id !== effectiveDayCover
  )
    ? nightCoverOperatorId
    : remainingOperators.find((op) => op.id !== effectiveDayCover)?.id || '';
  const effectiveReplacement = replacementCandidates.some((op) => op.id === replacementOperatorId)
    ? replacementOperatorId
    : replacementCandidates[0]?.id || '';

  const replacementOp = useMemo(
    () => OPERATORS.find((op) => op.id === effectiveReplacement),
    [effectiveReplacement]
  );

  const previewRows = useMemo(
    () =>
      buildVacationPlanPreview({
        vacationOperatorId,
        startDate,
        endDate,
        strategy,
        dayCoverOperatorId: effectiveDayCover,
        nightCoverOperatorId: effectiveNightCover,
        replacementOperatorId: effectiveReplacement,
      }),
    [
      vacationOperatorId,
      startDate,
      endDate,
      strategy,
      effectiveDayCover,
      effectiveNightCover,
      effectiveReplacement,
    ]
  );

  const previewColumns = useMemo(() => {
    if (strategy === 'reemplazo' && replacementOp && !replacementOp.isProcess) {
      return [...PROCESS_OPERATORS, replacementOp];
    }
    return PROCESS_OPERATORS;
  }, [strategy, replacementOp]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (previewRows.length === 0) {
      setErrorMsg('Verifica que la fecha de fin sea igual o posterior al inicio (máx. 60 días).');
      return;
    }
    setSaving(true);
    try {
      await onApplyPlan({
        vacationOperatorId,
        startDate,
        endDate,
        strategy,
        dayCoverOperatorId: effectiveDayCover,
        nightCoverOperatorId: effectiveNightCover,
        replacementOperatorId: effectiveReplacement,
        reason: reason.trim().slice(0, 160),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo aplicar el registro.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vacation-12h-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50">
          <div>
            <h2 id="vacation-12h-title" className="text-lg font-bold text-slate-900">
              Vacaciones y Cobertura de Turnos
            </h2>
            <p className="text-xs text-slate-600">
              Registra las fechas de vacaciones y elige cómo cubrirlas: abriendo a 12 horas o asignando a otra persona
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Cerrar ventana"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <label className="text-xs text-slate-700">
              <span className="block font-semibold mb-1">Operador en vacaciones</span>
              <select
                value={vacationOperatorId}
                onChange={(e) => setVacationOperatorId(e.target.value)}
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 font-medium"
              >
                {PROCESS_OPERATORS.map((op) => (
                  <option key={op.id} value={op.id}>
                    {op.name} ({TEAMS[op.team].label})
                  </option>
                ))}
              </select>
            </label>

            <label className="text-xs text-slate-700">
              <span className="block font-semibold mb-1">Fecha inicio</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                required
                className="w-full px-2.5 py-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="block font-semibold mb-1">Fecha fin</span>
              <input
                type="date"
                value={endDate}
                min={startDate}
                onChange={(e) => setEndDate(e.target.value)}
                required
                className="w-full px-2.5 py-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>
          </div>

          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              ¿Cómo cubrir estas vacaciones?
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => setStrategy('12h_rotativo')}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  strategy === '12h_rotativo'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold">Abrir 12h (rotativo)</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    strategy === '12h_rotativo' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Los 3 restantes rotan Día, Noche y Descanso
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStrategy('12h_fijo')}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  strategy === '12h_fijo'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold">Abrir 12h (fijo)</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    strategy === '12h_fijo' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Elige quién cubre 06–18 y quién 18–06
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStrategy('reemplazo')}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  strategy === 'reemplazo'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold">Cubrir con otra persona</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    strategy === 'reemplazo' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Reemplazo toma sus turnos de 8h
                </div>
              </button>

              <button
                type="button"
                onClick={() => setStrategy('solo_vacaciones')}
                className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                  strategy === 'solo_vacaciones'
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-semibold">Solo marcar fechas</div>
                <div
                  className={`mt-0.5 text-[11px] ${
                    strategy === 'solo_vacaciones' ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  Registra vacaciones y define cobertura luego
                </div>
              </button>
            </div>
          </div>

          {strategy === '12h_fijo' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-slate-50 p-3.5 rounded-lg border border-slate-200">
              <label className="text-xs text-slate-700">
                <span className="block font-semibold mb-1">Cubre 12h Día (06:00–18:00)</span>
                <select
                  value={effectiveDayCover}
                  onChange={(e) => setDayCoverOperatorId(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  {remainingOperators.map((op) => (
                    <option key={op.id} value={op.id}>
                      {op.name} ({TEAMS[op.team].label})
                    </option>
                  ))}
                </select>
              </label>

              <label className="text-xs text-slate-700">
                <span className="block font-semibold mb-1">Cubre 12h Noche (18:00–06:00)</span>
                <select
                  value={effectiveNightCover}
                  onChange={(e) => setNightCoverOperatorId(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-md text-slate-900"
                >
                  {remainingOperators
                    .filter((op) => op.id !== effectiveDayCover)
                    .map((op) => (
                      <option key={op.id} value={op.id}>
                        {op.name} ({TEAMS[op.team].label})
                      </option>
                    ))}
                </select>
              </label>
            </div>
          )}

          {strategy === 'reemplazo' && (
            <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 space-y-2">
              <label className="block text-xs text-slate-700">
                <span className="block font-semibold mb-1">
                  Persona que cubrirá los turnos de {OPERATORS.find((o) => o.id === vacationOperatorId)?.name}
                </span>
                <select
                  value={effectiveReplacement}
                  onChange={(e) => setReplacementOperatorId(e.target.value)}
                  className="w-full px-2.5 py-2 bg-white border border-slate-300 rounded-md text-slate-900 font-medium"
                >
                  <optgroup label="Personal de apoyo (Equipos A–D)">
                    {replacementCandidates
                      .filter((op) => !op.isProcess)
                      .map((op) => (
                        <option key={op.id} value={op.id}>
                          {op.name} ({TEAMS[op.team].label})
                        </option>
                      ))}
                  </optgroup>
                  <optgroup label="Otro operador de Procesos">
                    {replacementCandidates
                      .filter((op) => op.isProcess)
                      .map((op) => (
                        <option key={op.id} value={op.id}>
                          {op.name} ({TEAMS[op.team].label})
                        </option>
                      ))}
                  </optgroup>
                </select>
              </label>
              <p className="text-[11px] text-slate-500">
                El reemplazo tomará automáticamente el horario rotativo correspondiente (6:00, 14:00, 21:30 o descanso) durante todo el periodo.
              </p>
            </div>
          )}

          <label className="block text-xs text-slate-700">
            <span className="block font-semibold mb-1">Nota / Motivo</span>
            <input
              type="text"
              maxLength={160}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
            />
          </label>

          {/* Preview table */}
          <div>
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-semibold text-slate-800">
                Vista previa ({previewRows.length} días)
              </span>
              <span className="text-slate-500">Luego puedes ajustar cualquier día individual</span>
            </div>
            <div className="border border-slate-200 rounded-lg overflow-x-auto max-h-56">
              <table className="w-full text-xs border-collapse">
                <thead className="bg-slate-50 border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left font-semibold text-slate-700">Fecha</th>
                    {previewColumns.map((op) => (
                      <th key={op.id} className="px-3 py-2 text-center font-semibold text-slate-700">
                        {op.name.split(' ')[0]} ({op.team})
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {previewRows.slice(0, 14).map((row) => (
                    <tr key={row.date}>
                      <td className="px-3 py-1.5 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                        {formatShortSpanishDate(row.date)} · {getWeekdaySpanish(row.date, true)}
                      </td>
                      {previewColumns.map((op) => {
                        const val = row.assignments[op.id];
                        let label = 'Rol normal';
                        let cls = 'text-slate-400';
                        if (val === 'vacaciones') {
                          label = 'VACACIONES';
                          cls = 'text-rose-700 font-bold';
                        } else if (val === '12h_dia') {
                          label = '12h Día';
                          cls = 'text-amber-700 font-bold';
                        } else if (val === '12h_noche') {
                          label = '12h Noche';
                          cls = 'text-indigo-700 font-bold';
                        } else if (val === 'descanso') {
                          label = 'Descanso';
                          cls = 'text-slate-500';
                        } else if (val) {
                          label = val;
                          cls = 'text-emerald-700 font-bold';
                        }
                        return (
                          <td
                            key={`${row.date}-${op.id}`}
                            className={`px-3 py-1.5 text-center font-mono tabular-nums ${cls}`}
                          >
                            {label}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Guardando...' : 'Aplicar registro'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
