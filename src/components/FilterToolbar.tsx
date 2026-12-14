import React from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Cloud,
  ImageDown,
  LogOut,
  Search,
  Users,
} from 'lucide-react';
import { PROCESS_OPERATORS, TEAMS } from '../data/roster';
import { ShiftFilterOption } from '../types/schedule';

interface FilterToolbarProps {
  shiftFilter: ShiftFilterOption;
  onChangeShiftFilter: (filter: ShiftFilterOption) => void;
  selectedOperatorId: string;
  onChangeOperatorId: (id: string) => void;
  showAllRoster: boolean;
  onToggleShowAllRoster: () => void;
  searchQuery: string;
  onChangeSearchQuery: (q: string) => void;
  windowStartDate: string;
  windowDays: number;
  onChangeWindowDays: (days: number) => void;
  onShiftWindow: (deltaDays: number) => void;
  onJumpToAnchor: () => void;
  onJumpToToday: () => void;
  onExportImage: () => void;
  isExporting: boolean;
  userEmail: string | null;
  authReady: boolean;
  isSyncing: boolean;
  onSignInGoogle: () => void;
  onSignOut: () => void;
}

const SHIFT_FILTERS: { id: ShiftFilterOption; label: string }[] = [
  { id: 'all', label: 'Todos' },
  { id: '6:00', label: '6:00 · Mañana' },
  { id: '14:00', label: '14:00 · Tarde' },
  { id: '21:30', label: '21:30 · Noche' },
  { id: '12h', label: '12 Horas' },
  { id: 'vacaciones', label: 'Vacaciones' },
  { id: 'descanso', label: 'Descanso' },
];

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  shiftFilter,
  onChangeShiftFilter,
  selectedOperatorId,
  onChangeOperatorId,
  showAllRoster,
  onToggleShowAllRoster,
  searchQuery,
  onChangeSearchQuery,
  windowDays,
  onChangeWindowDays,
  onShiftWindow,
  onJumpToAnchor,
  onJumpToToday,
  onExportImage,
  isExporting,
  userEmail,
  authReady,
  isSyncing,
  onSignInGoogle,
  onSignOut,
}) => {
  return (
    <section
      aria-label="Filtros y controles de horario"
      className="bg-white border border-slate-200 rounded-xl p-4 space-y-3"
    >
      {/* Row 1: Segmented Shift Filters + Sync/Export */}
      <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {SHIFT_FILTERS.map((item) => {
            const active = shiftFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onChangeShiftFilter(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportImage}
            disabled={isExporting}
            title="Descargar imagen PNG de la cuadrícula de 21 días a partir de hoy"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 rounded-lg hover:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
          >
            <ImageDown className="w-3.5 h-3.5" aria-hidden="true" />
            {isExporting ? 'Generando imagen...' : 'Exportar imagen (21d)'}
          </button>

          {authReady && userEmail ? (
            <div className="inline-flex items-center gap-2 px-3 py-1.5 text-xs bg-emerald-50 border border-emerald-200 rounded-lg text-emerald-900">
              <Cloud className="w-3.5 h-3.5 text-emerald-700 shrink-0" aria-hidden="true" />
              <span className="truncate max-w-[160px]" title={userEmail}>
                {isSyncing ? 'Sincronizando...' : userEmail}
              </span>
              <button
                type="button"
                onClick={onSignOut}
                className="text-emerald-700 hover:text-emerald-950 cursor-pointer"
                title="Cerrar sesión"
                aria-label="Cerrar sesión de Google"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={onSignInGoogle}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Cloud className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
              Guardar en la nube
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Person filter, Scope toggle, Search & Date navigation */}
      <div className="pt-3 border-t border-slate-100 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onChangeSearchQuery(e.target.value)}
              placeholder="Buscar operador..."
              aria-label="Buscar operador"
              className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 w-44"
            />
          </div>

          <select
            value={selectedOperatorId}
            onChange={(e) => onChangeOperatorId(e.target.value)}
            aria-label="Filtrar por operador de procesos"
            className="px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-slate-400 cursor-pointer"
          >
            <option value="all">Todos los operadores</option>
            {PROCESS_OPERATORS.map((op) => (
              <option key={op.id} value={op.id}>
                {op.name} ({TEAMS[op.team].label})
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onToggleShowAllRoster}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showAllRoster
                ? 'bg-slate-900 text-white border-slate-900'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
          >
            <Users className="w-3.5 h-3.5" aria-hidden="true" />
            {showAllRoster ? 'Equipos A–D completos (19)' : 'Solo Procesos subrayados (4)'}
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => onShiftWindow(-7)}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
              aria-label="Semana anterior"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={onJumpToToday}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              Hoy
            </button>
            <button
              type="button"
              onClick={onJumpToAnchor}
              className="px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-white rounded-md transition-colors whitespace-nowrap cursor-pointer"
            >
              14 Dic 2026
            </button>
            <button
              type="button"
              onClick={() => onShiftWindow(7)}
              className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-white rounded-md transition-colors cursor-pointer"
              aria-label="Siguiente semana"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <div className="inline-flex items-center bg-slate-100 rounded-lg p-0.5">
            {[7, 14, 21].map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => onChangeWindowDays(days)}
                className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                  windowDays === days
                    ? 'bg-white text-slate-900 font-semibold shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {days}d
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
