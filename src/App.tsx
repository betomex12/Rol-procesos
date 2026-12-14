import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, User } from 'firebase/auth';
import { DailyCalendarView } from './components/DailyCalendarView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { FilterToolbar } from './components/FilterToolbar';
import { ActiveTab, Header } from './components/Header';
import { InconsistenciesPanel } from './components/InconsistenciesPanel';
import { LiveShiftHero } from './components/LiveShiftHero';
import { ScheduleMatrix } from './components/ScheduleMatrix';
import { ShiftCellModal } from './components/ShiftCellModal';
import { Vacation12hModal, VacationModalInitialConfig } from './components/Vacation12hModal';
import { VacationsPanel } from './components/VacationsPanel';
import { ANCHOR_DATE_KEY, OPERATORS, PROCESS_OPERATORS } from './data/roster';
import { auth, googleProvider } from './firebase';
import {
  cancelVacationPlanCloud,
  deleteShiftOverrideCloud,
  makeOverrideId,
  saveBatchShiftOverridesCloud,
  saveShiftOverrideCloud,
  subscribeToShiftOverrides,
  subscribeToVacationPlans,
} from './services/firestoreService';
import {
  Operator,
  ResolvedShift,
  ShiftFilterOption,
  ShiftOverride,
  ShiftType,
  VacationPlan,
} from './types/schedule';
import { exportScheduleGridAsPng } from './utils/exportScheduleImage';
import {
  addDays,
  auditDateRangeCoverage,
  buildOverridesMap,
  buildVacationPlanPreview,
  collectVacationSummaries,
  diffDays,
  formatDateKey,
  getActiveMomentSnapshot,
  getDateRangeKeys,
  resolveOperatorShift,
  VacationBlockSummary,
  VacationStrategy,
} from './utils/shiftEngine';

const LOCAL_OVERRIDES_KEY = 'rol_procesos_overrides_v1';
const LOCAL_PLANS_KEY = 'rol_procesos_plans_v1';

function loadLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  // Auth state
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [bannerError, setBannerError] = useState<string | null>(null);

  // Local & Cloud overrides / plans
  const [localOverrides, setLocalOverrides] = useState<ShiftOverride[]>(() =>
    loadLocalJson<ShiftOverride[]>(LOCAL_OVERRIDES_KEY, [])
  );
  const [localPlans, setLocalPlans] = useState<VacationPlan[]>(() =>
    loadLocalJson<VacationPlan[]>(LOCAL_PLANS_KEY, [])
  );
  const [cloudOverrides, setCloudOverrides] = useState<ShiftOverride[]>([]);
  const [cloudPlans, setCloudPlans] = useState<VacationPlan[]>([]);

  // Live clock & simulated time inspector
  const [realNow, setRealNow] = useState<Date>(() => new Date());
  const [isSimulatedTime, setIsSimulatedTime] = useState(false);
  const [simulatedDate, setSimulatedDate] = useState<string>(() => formatDateKey(new Date()));
  const [simulatedTime, setSimulatedTime] = useState<string>(() => {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  });

  // View & Filters
  const [activeTab, setActiveTab] = useState<ActiveTab>('matrix');
  const [shiftFilter, setShiftFilter] = useState<ShiftFilterOption>('all');
  const [selectedOperatorId, setSelectedOperatorId] = useState<string>('all');
  const [showAllRoster, setShowAllRoster] = useState<boolean>(false);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [windowStartDate, setWindowStartDate] = useState<string>(() => formatDateKey(new Date()));
  const [windowDays, setWindowDays] = useState<number>(21);
  const [calendarMonth, setCalendarMonth] = useState<{ year: number; monthIndex0: number }>(() => {
    const now = new Date();
    return { year: now.getFullYear(), monthIndex0: now.getMonth() };
  });

  // Modals & Export
  const [editingCell, setEditingCell] = useState<{
    operator: Operator;
    dateKey: string;
    shift: ResolvedShift;
  } | null>(null);
  const [show12hModal, setShow12hModal] = useState<boolean>(false);
  const [vacationModalConfig, setVacationModalConfig] = useState<
    VacationModalInitialConfig | undefined
  >(undefined);
  const [editingPlanId, setEditingPlanId] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState<boolean>(false);

  // Live 1-second ticker
  useEffect(() => {
    const timer = window.setInterval(() => {
      setRealNow(new Date());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  // Persist local fallback state
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_OVERRIDES_KEY, JSON.stringify(localOverrides));
    } catch {
      // ignore storage quota errors
    }
  }, [localOverrides]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_PLANS_KEY, JSON.stringify(localPlans));
    } catch {
      // ignore storage quota errors
    }
  }, [localPlans]);

  // Firebase Auth listener
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Firestore real-time subscriptions gated on auth
  useEffect(() => {
    if (!authReady || !user) {
      setCloudOverrides([]);
      setCloudPlans([]);
      return;
    }

    setIsSyncing(true);
    const unsubOverrides = subscribeToShiftOverrides(
      user.uid,
      (items) => {
        setCloudOverrides(items);
        setIsSyncing(false);
      },
      (err) => {
        setBannerError(err.message);
        setIsSyncing(false);
      }
    );

    const unsubPlans = subscribeToVacationPlans(
      user.uid,
      (items) => {
        setCloudPlans(items);
      },
      (err) => {
        setBannerError(err.message);
      }
    );

    return () => {
      unsubOverrides();
      unsubPlans();
    };
  }, [authReady, user]);

  const activeOverrides = user ? cloudOverrides : localOverrides;
  const activePlans = user ? cloudPlans : localPlans;

  const overridesMap = useMemo(
    () => buildOverridesMap(activeOverrides, true),
    [activeOverrides]
  );

  const existingCloudOverrideIds = useMemo(
    () => new Set(cloudOverrides.map((item) => item.id)),
    [cloudOverrides]
  );

  // Inspected timestamp (live or simulated)
  const inspectedTimestamp = useMemo(() => {
    if (!isSimulatedTime) return realNow;
    const [y, m, d] = simulatedDate.split('-').map(Number);
    const [hh, mm] = simulatedTime.split(':').map(Number);
    return new Date(y || 2026, (m || 12) - 1, d || 14, hh || 0, mm || 0, 0, 0);
  }, [isSimulatedTime, realNow, simulatedDate, simulatedTime]);

  const liveSnapshot = useMemo(
    () => getActiveMomentSnapshot(inspectedTimestamp, overridesMap),
    [inspectedTimestamp, overridesMap]
  );

  const inconsistencyCount = useMemo(
    () =>
      auditDateRangeCoverage(windowStartDate, 30, overridesMap).filter((d) => d.hasIssues)
        .length,
    [windowStartDate, overridesMap]
  );

  const vacationSummaries = useMemo(
    () => collectVacationSummaries(activePlans, activeOverrides, overridesMap),
    [activePlans, activeOverrides, overridesMap]
  );

  const realTodayKey = formatDateKey(realNow);

  const visibleDateKeys = useMemo(
    () => getDateRangeKeys(windowStartDate, windowDays),
    [windowStartDate, windowDays]
  );

  const visibleOperators = useMemo(() => {
    const baseList = showAllRoster ? OPERATORS : PROCESS_OPERATORS;
    const q = searchQuery.trim().toLowerCase();
    return baseList.filter((op) => {
      if (selectedOperatorId !== 'all') {
        if (showAllRoster) {
          const targetOp = PROCESS_OPERATORS.find((p) => p.id === selectedOperatorId);
          if (targetOp && op.team !== targetOp.team) return false;
        } else if (op.id !== selectedOperatorId) {
          return false;
        }
      }
      if (q && !op.name.toLowerCase().includes(q) && !`equipo ${op.team}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [showAllRoster, selectedOperatorId, searchQuery]);

  // Handlers
  const handleSignInGoogle = async () => {
    setBannerError(null);
    try {
      const cred = await signInWithPopup(auth, googleProvider);
      if (cred.user && (localOverrides.length > 0 || localPlans.length > 0)) {
        // Migrate local unsaved changes seamlessly to user's Firestore workspace
        await saveBatchShiftOverridesCloud(
          cred.user.uid,
          localOverrides.map((ov) => ({
            operatorId: ov.operatorId,
            date: ov.date,
            shiftType: ov.shiftType,
            customLabel: ov.customLabel,
            startTime: ov.startTime,
            endTime: ov.endTime,
            note: ov.note,
            planId: ov.planId,
          })),
          new Set(),
          undefined
        );
        setLocalOverrides([]);
        setLocalPlans([]);
      }
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'No se pudo iniciar sesión con Google.'
      );
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const handleSaveRange = async (params: {
    operatorId: string;
    startDate: string;
    endDate: string;
    shiftType: ShiftType;
    customLabel: string;
    startTime: string;
    endTime: string;
    note: string;
  }) => {
    const span = diffDays(params.startDate, params.endDate) + 1;
    const dates = getDateRangeKeys(params.startDate, span);

    if (user) {
      if (dates.length === 1) {
        await saveShiftOverrideCloud(
          user.uid,
          {
            operatorId: params.operatorId,
            date: dates[0],
            shiftType: params.shiftType,
            customLabel: params.customLabel,
            startTime: params.startTime,
            endTime: params.endTime,
            note: params.note,
            planId: '',
          },
          existingCloudOverrideIds
        );
      } else {
        await saveBatchShiftOverridesCloud(
          user.uid,
          dates.map((date) => ({
            operatorId: params.operatorId,
            date,
            shiftType: params.shiftType,
            customLabel: params.customLabel,
            startTime: params.startTime,
            endTime: params.endTime,
            note: params.note,
            planId: '',
          })),
          existingCloudOverrideIds
        );
      }
    } else {
      setLocalOverrides((prev) => {
        const next = new Map(prev.map((item) => [item.id, item]));
        for (const date of dates) {
          const id = makeOverrideId(params.operatorId, date);
          next.set(id, {
            id,
            ownerId: 'local',
            operatorId: params.operatorId,
            date,
            shiftType: params.shiftType,
            customLabel: params.customLabel,
            startTime: params.startTime,
            endTime: params.endTime,
            note: params.note,
            planId: '',
          });
        }
        return Array.from(next.values());
      });
    }
  };

  const handleResetToAuto = async (operatorId: string, startDate: string, endDate: string) => {
    const span = diffDays(startDate, endDate) + 1;
    const dates = getDateRangeKeys(startDate, span);

    if (user) {
      for (const date of dates) {
        const id = makeOverrideId(operatorId, date);
        if (existingCloudOverrideIds.has(id)) {
          await deleteShiftOverrideCloud(operatorId, date);
        }
      }
    } else {
      const idsToRemove = new Set(dates.map((d) => makeOverrideId(operatorId, d)));
      setLocalOverrides((prev) => prev.filter((item) => !idsToRemove.has(item.id)));
    }
  };

  const handleApply12hVacationPlan = async (params: {
    vacationOperatorId: string;
    startDate: string;
    endDate: string;
    strategy: VacationStrategy;
    dayCoverOperatorId: string;
    nightCoverOperatorId: string;
    replacementOperatorId: string;
    reason: string;
  }) => {
    // If re-covering an existing plan (e.g. solo_vacaciones -> 12h or replacement), cancel old plan first
    if (editingPlanId) {
      await handleCancelVacationPlan(editingPlanId);
    }

    const planId = `plan_${Date.now()}`;
    const preview = buildVacationPlanPreview(params);
    const overridesToWrite: Array<Omit<ShiftOverride, 'id' | 'ownerId'>> = [];

    for (const dayRow of preview) {
      for (const [opId, shiftType] of Object.entries(dayRow.assignments)) {
        const startTime =
          shiftType === '12h_dia'
            ? '06:00'
            : shiftType === '12h_noche'
              ? '18:00'
              : shiftType === '6:00'
                ? '06:00'
                : shiftType === '14:00'
                  ? '14:00'
                  : shiftType === '21:30'
                    ? '21:30'
                    : '';
        const endTime =
          shiftType === '12h_dia'
            ? '18:00'
            : shiftType === '12h_noche'
              ? '06:00'
              : shiftType === '6:00'
                ? '14:00'
                : shiftType === '14:00'
                  ? '21:30'
                  : shiftType === '21:30'
                    ? '06:00'
                    : '';
        const customLabel =
          shiftType === '12h_dia'
            ? '12h Día'
            : shiftType === '12h_noche'
              ? '12h Noche'
              : shiftType === 'vacaciones'
                ? 'VAC'
                : shiftType;
        overridesToWrite.push({
          operatorId: opId,
          date: dayRow.date,
          shiftType,
          customLabel,
          startTime,
          endTime,
          note: params.reason,
          planId,
        });
      }
    }

    const newPlan: Omit<VacationPlan, 'ownerId'> = {
      id: planId,
      operatorId: params.vacationOperatorId,
      startDate: params.startDate,
      endDate: params.endDate,
      coverageMode:
        params.strategy === 'solo_vacaciones'
          ? 'sin_cobertura'
          : params.strategy === '12h_rotativo'
            ? '12h_2_turnos'
            : 'manual',
      dayCoverOperatorId:
        params.strategy === '12h_fijo'
          ? params.dayCoverOperatorId
          : params.strategy === 'reemplazo'
            ? params.replacementOperatorId
            : '',
      nightCoverOperatorId: params.strategy === '12h_fijo' ? params.nightCoverOperatorId : '',
      reason: params.reason,
      status: 'active',
    };

    if (user) {
      await saveBatchShiftOverridesCloud(
        user.uid,
        overridesToWrite,
        existingCloudOverrideIds,
        newPlan
      );
    } else {
      setLocalPlans((prev) => [{ ...newPlan, ownerId: 'local' }, ...prev]);
      setLocalOverrides((prev) => {
        const next = new Map(prev.map((item) => [item.id, item]));
        for (const item of overridesToWrite) {
          const id = makeOverrideId(item.operatorId, item.date);
          next.set(id, { ...item, id, ownerId: 'local' });
        }
        return Array.from(next.values());
      });
    }

    setEditingPlanId(null);
    setWindowStartDate(params.startDate);
    setActiveTab('vacations');
  };

  const handleCancelVacationPlan = async (planId: string) => {
    if (user) {
      await cancelVacationPlanCloud(user.uid, planId);
    } else {
      setLocalOverrides((prev) => prev.filter((item) => item.planId !== planId));
      setLocalPlans((prev) =>
        prev.map((p) => (p.id === planId ? { ...p, status: 'cancelled' } : p))
      );
    }
  };

  const handleRemoveVacationBlock = async (block: VacationBlockSummary) => {
    if (block.planId) {
      await handleCancelVacationPlan(block.planId);
    } else {
      await handleResetToAuto(block.operator.id, block.startDate, block.endDate);
    }
  };

  const openVacationModal = (
    config?: VacationModalInitialConfig,
    existingPlanId: string | null = null
  ) => {
    setVacationModalConfig(config);
    setEditingPlanId(existingPlanId);
    setShow12hModal(true);
  };

  const handleExportImage = async () => {
    setIsExporting(true);
    try {
      const exportDateKeys = getDateRangeKeys(realTodayKey, 21);
      let exportOps =
        visibleOperators.length > 0
          ? visibleOperators
          : showAllRoster
            ? OPERATORS
            : PROCESS_OPERATORS;

      if (!showAllRoster && selectedOperatorId === 'all' && !searchQuery.trim()) {
        const replacementExtras = OPERATORS.filter((op) => {
          if (op.isProcess || op.isVacant) return false;
          return exportDateKeys.some((dk) => {
            const ov = overridesMap.get(`${op.id}__${dk}`);
            return Boolean(ov && !ov.isDefaultSeed);
          });
        });
        if (replacementExtras.length > 0) {
          exportOps = [...exportOps, ...replacementExtras];
        }
      }

      await exportScheduleGridAsPng({
        operators: exportOps,
        startDateKey: realTodayKey,
        daysCount: 21,
        overridesMap,
      });
    } catch (err) {
      setBannerError(
        err instanceof Error ? err.message : 'No se pudo generar la imagen de la cuadrícula.'
      );
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
        <Header
          activeTab={activeTab}
          inconsistencyCount={inconsistencyCount}
          onSelectTab={setActiveTab}
          onOpen12hPlanner={() =>
            openVacationModal({ strategy: 'solo_vacaciones', startDate: liveSnapshot.todayKey })
          }
          onJumpToLive={() => {
            document.getElementById('en-turno-section')?.scrollIntoView({ behavior: 'smooth' });
          }}
        />

        <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-5">
          {bannerError && (
            <div className="bg-rose-50 border border-rose-200 rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs text-rose-800">
              <span>{bannerError}</span>
              <button
                type="button"
                onClick={() => setBannerError(null)}
                className="font-semibold underline cursor-pointer shrink-0"
              >
                Cerrar
              </button>
            </div>
          )}

          <LiveShiftHero
            snapshot={liveSnapshot}
            isSimulatedTime={isSimulatedTime}
            simulatedDate={simulatedDate}
            simulatedTime={simulatedTime}
            onChangeSimulatedDateTime={(date, time) => {
              setSimulatedDate(date);
              setSimulatedTime(time);
              setIsSimulatedTime(true);
            }}
            onResetToRealTime={() => {
              const now = new Date();
              setRealNow(now);
              setSimulatedDate(formatDateKey(now));
              setSimulatedTime(
                `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
              );
              setIsSimulatedTime(false);
            }}
            onEditOperatorToday={(operator, dateKey) => {
              const shift = resolveOperatorShift(operator, dateKey, overridesMap);
              setEditingCell({ operator, dateKey, shift });
            }}
            onOpenInconsistencies={() => setActiveTab('inconsistencies')}
          />

          <FilterToolbar
            shiftFilter={shiftFilter}
            onChangeShiftFilter={setShiftFilter}
            selectedOperatorId={selectedOperatorId}
            onChangeOperatorId={setSelectedOperatorId}
            showAllRoster={showAllRoster}
            onToggleShowAllRoster={() => setShowAllRoster((v) => !v)}
            searchQuery={searchQuery}
            onChangeSearchQuery={setSearchQuery}
            windowStartDate={windowStartDate}
            windowDays={windowDays}
            onChangeWindowDays={setWindowDays}
            onShiftWindow={(delta) => setWindowStartDate((prev) => addDays(prev, delta))}
            onJumpToAnchor={() => {
              setWindowStartDate(ANCHOR_DATE_KEY);
              setCalendarMonth({ year: 2026, monthIndex0: 11 });
            }}
            onJumpToToday={() => {
              setWindowStartDate(realTodayKey);
              setCalendarMonth({
                year: realNow.getFullYear(),
                monthIndex0: realNow.getMonth(),
              });
            }}
            onExportImage={handleExportImage}
            isExporting={isExporting}
            userEmail={user?.email || null}
            authReady={authReady}
            isSyncing={isSyncing}
            onSignInGoogle={handleSignInGoogle}
            onSignOut={handleSignOut}
          />

          {activeTab === 'matrix' && (
            <ScheduleMatrix
              operators={visibleOperators}
              dateKeys={visibleDateKeys}
              todayKey={liveSnapshot.todayKey}
              overridesMap={overridesMap}
              shiftFilter={shiftFilter}
              onSelectCell={(operator, dateKey, shift) =>
                setEditingCell({ operator, dateKey, shift })
              }
              onOpenInconsistencies={() => setActiveTab('inconsistencies')}
            />
          )}

          {activeTab === 'calendar' && (
            <DailyCalendarView
              year={calendarMonth.year}
              monthIndex0={calendarMonth.monthIndex0}
              onChangeMonth={(year, monthIndex0) => setCalendarMonth({ year, monthIndex0 })}
              todayKey={liveSnapshot.todayKey}
              overridesMap={overridesMap}
              shiftFilter={shiftFilter}
              selectedOperatorId={selectedOperatorId}
              onSelectCell={(operator, dateKey, shift) =>
                setEditingCell({ operator, dateKey, shift })
              }
            />
          )}

          {activeTab === 'vacations' && (
            <VacationsPanel
              vacations={vacationSummaries}
              onRegisterNew={() =>
                openVacationModal({
                  strategy: 'solo_vacaciones',
                  startDate: liveSnapshot.todayKey,
                })
              }
              onCoverWith12h={(block) =>
                openVacationModal(
                  {
                    operatorId: block.operator.id,
                    startDate: block.startDate,
                    endDate: block.endDate,
                    strategy: '12h_rotativo',
                  },
                  block.planId
                )
              }
              onCoverWithPerson={(block) =>
                openVacationModal(
                  {
                    operatorId: block.operator.id,
                    startDate: block.startDate,
                    endDate: block.endDate,
                    strategy: 'reemplazo',
                    replacementOperatorId: block.replacementOperatorId,
                  },
                  block.planId
                )
              }
              onRemoveVacation={handleRemoveVacationBlock}
              onJumpToDate={(dateKey) => {
                setWindowStartDate(dateKey);
                setActiveTab('matrix');
              }}
            />
          )}

          {activeTab === 'inconsistencies' && (
            <InconsistenciesPanel
              startDateKey={windowStartDate}
              overridesMap={overridesMap}
              onSelectShiftToEdit={(operator, dateKey, shift) =>
                setEditingCell({ operator, dateKey, shift })
              }
              onJumpToMatrixDate={(dateKey) => {
                setWindowStartDate(dateKey);
                setActiveTab('matrix');
              }}
              onOpen12hPlanner={() =>
                openVacationModal({
                  strategy: '12h_rotativo',
                  startDate: windowStartDate,
                })
              }
            />
          )}
        </main>

        <footer className="border-t border-slate-200 bg-white mt-8">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 text-xs text-slate-500">
            <span>Rol de Turnos 2026–2027 · Personal de Procesos (Equipos A, B, C, D)</span>
            <span>Ciclo rotativo 6×2 (6:00, 21:30, 14:00) y apertura a 12h por vacaciones</span>
          </div>
        </footer>

        {editingCell && (
          <ShiftCellModal
            operator={editingCell.operator}
            dateKey={editingCell.dateKey}
            currentShift={editingCell.shift}
            onClose={() => setEditingCell(null)}
            onSaveRange={handleSaveRange}
            onResetToAuto={handleResetToAuto}
          />
        )}

        {show12hModal && (
          <Vacation12hModal
            defaultStartDate={liveSnapshot.todayKey}
            initialConfig={vacationModalConfig}
            onClose={() => {
              setShow12hModal(false);
              setVacationModalConfig(undefined);
              setEditingPlanId(null);
            }}
            onApplyPlan={handleApply12hVacationPlan}
          />
        )}
      </div>
    </ErrorBoundary>
  );
}
