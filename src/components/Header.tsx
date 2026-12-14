import React from 'react';

export type ActiveTab = 'matrix' | 'calendar' | 'vacations' | 'inconsistencies';

interface HeaderProps {
  activeTab: ActiveTab;
  inconsistencyCount: number;
  onSelectTab: (tab: ActiveTab) => void;
  onOpen12hPlanner: () => void;
  onJumpToLive: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  inconsistencyCount,
  onSelectTab,
  onOpen12hPlanner,
  onJumpToLive,
}) => {
  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <button
          type="button"
          onClick={onJumpToLive}
          className="text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 cursor-pointer hover:text-slate-700 transition-colors"
        >
          Rol de Procesos
        </button>

        <nav
          aria-label="Navegación principal"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          <button
            type="button"
            onClick={onJumpToLive}
            className="py-1 text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            En Turno
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('matrix')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'matrix'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Matriz de Rol
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('calendar')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'calendar'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Vista Diaria
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('vacations')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'vacations'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Vacaciones
          </button>
          <button
            type="button"
            onClick={() => onSelectTab('inconsistencies')}
            className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
              activeTab === 'inconsistencies'
                ? 'text-slate-900 border-slate-900 font-semibold'
                : inconsistencyCount > 0
                  ? 'text-amber-700 border-transparent hover:text-amber-900'
                  : 'text-slate-600 border-transparent hover:text-slate-900'
            }`}
          >
            Inconsistencias{inconsistencyCount > 0 ? ` (${inconsistencyCount})` : ''}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpen12hPlanner}
            className="px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 rounded-lg hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            Registrar vacaciones
          </button>
        </div>
      </div>

      {/* Mobile secondary nav bar */}
      <div className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600">
        <button
          type="button"
          onClick={() => onSelectTab('matrix')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeTab === 'matrix' ? 'text-slate-900 font-semibold underline underline-offset-4' : ''
          }`}
        >
          Matriz de Rol
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('calendar')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeTab === 'calendar' ? 'text-slate-900 font-semibold underline underline-offset-4' : ''
          }`}
        >
          Vista Diaria
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('vacations')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeTab === 'vacations' ? 'text-slate-900 font-semibold underline underline-offset-4' : ''
          }`}
        >
          Vacaciones
        </button>
        <button
          type="button"
          onClick={() => onSelectTab('inconsistencies')}
          className={`whitespace-nowrap shrink-0 py-1 ${
            activeTab === 'inconsistencies'
              ? 'text-slate-900 font-semibold underline underline-offset-4'
              : inconsistencyCount > 0
                ? 'text-amber-700 font-semibold'
                : ''
          }`}
        >
          Inconsistencias{inconsistencyCount > 0 ? ` (${inconsistencyCount})` : ''}
        </button>
      </div>
    </header>
  );
};
