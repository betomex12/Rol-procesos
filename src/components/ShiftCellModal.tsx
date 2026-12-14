import React, { useState } from 'react';
import { RotateCcw, X } from 'lucide-react';
import { TEAMS } from '../data/roster';
import { Operator, ResolvedShift, ShiftType } from '../types/schedule';
import {
  addDays,
  diffDays,
  formatSpanishDate,
  getBaseTeamShift,
  getWeekdaySpanish,
} from '../utils/shiftEngine';

interface ShiftCellModalProps {
  operator: Operator;
  dateKey: string;
  currentShift: ResolvedShift;
  onClose: () => void;
  onSaveRange: (params: {
    operatorId: string;
    startDate: string;
    endDate: string;
    shiftType: ShiftType;
    customLabel: string;
    startTime: string;
    endTime: string;
    note: string;
  }) => Promise<void>;
  onResetToAuto: (operatorId: string, startDate: string, endDate: string) => Promise<void>;
}

const PRESET_OPTIONS: Array<{
  type: ShiftType;
  title: string;
  subtitle: string;
  startTime: string;
  endTime: string;
  customLabel: string;
}> = [
  {
    type: '6:00',
    title: '6:00 · Mañana',
    subtitle: '06:00 a 14:00 (8h)',
    startTime: '06:00',
    endTime: '14:00',
    customLabel: '6:00',
  },
  {
    type: '14:00',
    title: '14:00 · Tarde',
    subtitle: '14:00 a 21:30 (7.5h)',
    startTime: '14:00',
    endTime: '21:30',
    customLabel: '14:00',
  },
  {
    type: '21:30',
    title: '21:30 · Noche',
    subtitle: '21:30 a 06:00 (8.5h)',
    startTime: '21:30',
    endTime: '06:00',
    customLabel: '21:30',
  },
  {
    type: '12h_dia',
    title: '12h Día',
    subtitle: '06:00 a 18:00 (12h)',
    startTime: '06:00',
    endTime: '18:00',
    customLabel: '12h Día',
  },
  {
    type: '12h_noche',
    title: '12h Noche',
    subtitle: '18:00 a 06:00 (12h)',
    startTime: '18:00',
    endTime: '06:00',
    customLabel: '12h Noche',
  },
  {
    type: 'vacaciones',
    title: 'Vacaciones',
    subtitle: 'Ausencia programada',
    startTime: '',
    endTime: '',
    customLabel: 'VAC',
  },
  {
    type: 'descanso',
    title: 'Descanso',
    subtitle: 'Día libre',
    startTime: '',
    endTime: '',
    customLabel: 'descanso',
  },
  {
    type: 'custom',
    title: 'Personalizado',
    subtitle: 'Horario manual',
    startTime: '06:00',
    endTime: '18:00',
    customLabel: '06:00–18:00',
  },
];

export const ShiftCellModal: React.FC<ShiftCellModalProps> = ({
  operator,
  dateKey,
  currentShift,
  onClose,
  onSaveRange,
  onResetToAuto,
}) => {
  const [shiftType, setShiftType] = useState<ShiftType>(currentShift.shiftType);
  const [startTime, setStartTime] = useState<string>(currentShift.startTime || '06:00');
  const [endTime, setEndTime] = useState<string>(currentShift.endTime || '18:00');
  const [endDate, setEndDate] = useState<string>(dateKey);
  const [note, setNote] = useState<string>(currentShift.note || '');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const team = TEAMS[operator.team];
  const baseShift = getBaseTeamShift(operator.team, dateKey);

  const handleSelectPreset = (preset: (typeof PRESET_OPTIONS)[number]) => {
    setShiftType(preset.type);
    if (preset.type !== 'custom') {
      setStartTime(preset.startTime);
      setEndTime(preset.endTime);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const span = diffDays(dateKey, endDate) + 1;
    if (span < 1 || span > 31) {
      setErrorMsg('El rango de fechas debe ser entre 1 y 31 días.');
      return;
    }

    const preset = PRESET_OPTIONS.find((p) => p.type === shiftType);
    const customLabel =
      shiftType === 'custom'
        ? `${startTime}–${endTime}`
        : preset?.customLabel || shiftType;

    setSaving(true);
    try {
      await onSaveRange({
        operatorId: operator.id,
        startDate: dateKey,
        endDate,
        shiftType,
        customLabel,
        startTime: shiftType === 'descanso' || shiftType === 'vacaciones' ? '' : startTime,
        endTime: shiftType === 'descanso' || shiftType === 'vacaciones' ? '' : endTime,
        note: note.trim().slice(0, 160),
      });
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo guardar el cambio.');
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaving(true);
    try {
      await onResetToAuto(operator.id, dateKey, endDate);
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'No se pudo restaurar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/45 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-shift-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-lg w-full overflow-hidden shadow-xl">
        <div className="px-5 py-4 border-b border-slate-200 flex items-start justify-between gap-4 bg-slate-50">
          <div>
            <div className="text-xs text-slate-500 flex items-center gap-2">
              <span>{team.label}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {getWeekdaySpanish(dateKey)} {formatSpanishDate(dateKey)}
              </span>
            </div>
            <h2 id="edit-shift-title" className="mt-0.5 text-lg font-bold text-slate-900">
              {operator.name}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
            aria-label="Cerrar editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-2">
              Seleccionar turno
            </span>
            <div className="grid grid-cols-2 gap-2">
              {PRESET_OPTIONS.map((preset) => {
                const selected = shiftType === preset.type;
                return (
                  <button
                    key={preset.type}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className={`px-3 py-2.5 rounded-lg border text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-slate-900 bg-slate-900 text-white'
                        : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                    }`}
                  >
                    <div className="text-xs font-semibold">{preset.title}</div>
                    <div
                      className={`text-[11px] font-mono tabular-nums ${
                        selected ? 'text-slate-300' : 'text-slate-500'
                      }`}
                    >
                      {preset.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {shiftType === 'custom' && (
            <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-lg border border-slate-200">
              <label className="text-xs text-slate-700">
                <span className="block font-medium mb-1">Hora inicio</span>
                <input
                  type="time"
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  required
                  className="w-full px-2.5 py-1.5 font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </label>
              <label className="text-xs text-slate-700">
                <span className="block font-medium mb-1">Hora término</span>
                <input
                  type="time"
                  value={endTime}
                  onChange={(e) => setEndTime(e.target.value)}
                  required
                  className="w-full px-2.5 py-1.5 font-mono tabular-nums bg-white border border-slate-300 rounded-md text-slate-900"
                />
              </label>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="text-xs text-slate-700">
              <span className="block font-semibold mb-1">Aplicar hasta el día</span>
              <input
                type="date"
                min={dateKey}
                max={addDays(dateKey, 30)}
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full px-2.5 py-2 font-mono tabular-nums bg-slate-50 border border-slate-200 rounded-lg text-slate-900"
              />
            </label>

            <label className="text-xs text-slate-700">
              <span className="block font-semibold mb-1">Nota (opcional)</span>
              <input
                type="text"
                maxLength={160}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Ej. Cobertura por vacaciones"
                className="w-full px-2.5 py-2 bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400"
              />
            </label>
          </div>

          {errorMsg && (
            <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={handleReset}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Restaurar rol ({baseShift})
            </button>

            <div className="flex items-center gap-2">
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
                {saving ? 'Guardando...' : 'Guardar turno'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
