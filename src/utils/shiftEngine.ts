import {
  ANCHOR_DATE_KEY,
  EXCEL_BASELINE_OVERRIDES,
  OPERATORS,
  PROCESS_OPERATORS,
  TEAMS,
} from '../data/roster';
import {
  ActiveMomentSnapshot,
  ActiveShiftEntry,
  CoverageSegmentOperator,
  CoverageTimelineSegment,
  DayAuditResult,
  NextHandoffInfo,
  Operator,
  ResolvedShift,
  ShiftFilterOption,
  ShiftOverride,
  ShiftType,
  TeamId,
  VacationPlan,
} from '../types/schedule';

// 24-day rotating cycle: 6x 6:00, 2x descanso, 6x 21:30, 2x descanso, 6x 14:00, 2x descanso
const CYCLE_PATTERN: ShiftType[] = [
  '6:00', '6:00', '6:00', '6:00', '6:00', '6:00',
  'descanso', 'descanso',
  '21:30', '21:30', '21:30', '21:30', '21:30', '21:30',
  'descanso', 'descanso',
  '14:00', '14:00', '14:00', '14:00', '14:00', '14:00',
  'descanso', 'descanso',
];

const SPANISH_WEEKDAYS = [
  'DOMINGO',
  'LUNES',
  'MARTES',
  'MIÉRCOLES',
  'JUEVES',
  'VIERNES',
  'SÁBADO',
];

const SPANISH_WEEKDAYS_SHORT = ['DOM', 'LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB'];

const SPANISH_MONTHS = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDateKey(dateKey: string): Date {
  const [y, m, d] = dateKey.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function addDays(dateKey: string, delta: number): string {
  const date = parseDateKey(dateKey);
  date.setDate(date.getDate() + delta);
  return formatDateKey(date);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcB - utcA) / 86400000);
}

export function formatSpanishDate(dateKey: string): string {
  const [y, m, d] = dateKey.split('-');
  return `${d}/${m}/${y}`;
}

export function formatShortSpanishDate(dateKey: string): string {
  const [, m, d] = dateKey.split('-');
  return `${d}/${m}`;
}

export function getWeekdaySpanish(dateKey: string, short = false): string {
  const date = parseDateKey(dateKey);
  return short
    ? SPANISH_WEEKDAYS_SHORT[date.getDay()]
    : SPANISH_WEEKDAYS[date.getDay()];
}

export function getMonthLabelSpanish(year: number, monthIndex0: number): string {
  return `${SPANISH_MONTHS[monthIndex0]} ${year}`;
}

export function getDateRangeKeys(startDateKey: string, count: number): string[] {
  const keys: string[] = [];
  for (let i = 0; i < count; i++) {
    keys.push(addDays(startDateKey, i));
  }
  return keys;
}

export function getDaysInMonthKeys(year: number, monthIndex0: number): string[] {
  const totalDays = new Date(year, monthIndex0 + 1, 0).getDate();
  const keys: string[] = [];
  for (let d = 1; d <= totalDays; d++) {
    keys.push(`${year}-${String(monthIndex0 + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }
  return keys;
}

export function getBaseTeamShift(team: TeamId, dateKey: string): ShiftType {
  const offset = TEAMS[team].cycleOffset;
  const daysDelta = diffDays(ANCHOR_DATE_KEY, dateKey);
  const index = (((daysDelta + offset) % 24) + 24) % 24;
  return CYCLE_PATTERN[index];
}

export function parseHHMMToMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 0;
  return h * 60 + m;
}

export function formatMinutesDuration(totalMinutes: number): string {
  const clamped = Math.max(0, Math.round(totalMinutes));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

export function buildShiftDescriptor(
  operatorId: string,
  dateKey: string,
  shiftType: ShiftType,
  opts?: {
    customLabel?: string;
    startTime?: string;
    endTime?: string;
    note?: string;
    planId?: string;
    isOverride?: boolean;
    isDefaultSeed?: boolean;
  }
): ResolvedShift {
  const isOverride = Boolean(opts?.isOverride);
  const isDefaultSeed = Boolean(opts?.isDefaultSeed);
  const note = opts?.note || '';
  const planId = opts?.planId || '';

  switch (shiftType) {
    case '6:00':
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: '6:00',
        shortLabel: '6:00',
        startTime: '06:00',
        endTime: '14:00',
        durationHours: 8,
        crossesMidnight: false,
        isWorking: true,
        is12Hour: false,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    case '14:00':
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: '14:00',
        shortLabel: '14:00',
        startTime: '14:00',
        endTime: '21:30',
        durationHours: 7.5,
        crossesMidnight: false,
        isWorking: true,
        is12Hour: false,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    case '21:30':
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: '21:30',
        shortLabel: '21:30',
        startTime: '21:30',
        endTime: '06:00',
        durationHours: 8.5,
        crossesMidnight: true,
        isWorking: true,
        is12Hour: false,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    case '12h_dia':
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: '12h Día (06:00–18:00)',
        shortLabel: '12h Día',
        startTime: opts?.startTime || '06:00',
        endTime: opts?.endTime || '18:00',
        durationHours: 12,
        crossesMidnight: false,
        isWorking: true,
        is12Hour: true,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    case '12h_noche':
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: '12h Noche (18:00–06:00)',
        shortLabel: '12h Noche',
        startTime: opts?.startTime || '18:00',
        endTime: opts?.endTime || '06:00',
        durationHours: 12,
        crossesMidnight: true,
        isWorking: true,
        is12Hour: true,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    case 'vacaciones':
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: 'Vacaciones',
        shortLabel: 'VAC',
        startTime: '',
        endTime: '',
        durationHours: 0,
        crossesMidnight: false,
        isWorking: false,
        is12Hour: false,
        isVacation: true,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    case 'custom': {
      const startTime = opts?.startTime || '06:00';
      const endTime = opts?.endTime || '18:00';
      const sMin = parseHHMMToMinutes(startTime);
      const eMin = parseHHMMToMinutes(endTime);
      const crosses = eMin <= sMin;
      const durMin = crosses ? 1440 - sMin + eMin : eMin - sMin;
      const durHours = Math.round((durMin / 60) * 10) / 10;
      const customLabel = opts?.customLabel || `${startTime}–${endTime}`;
      return {
        operatorId,
        date: dateKey,
        shiftType,
        label: customLabel,
        shortLabel: customLabel,
        startTime,
        endTime,
        durationHours: durHours,
        crossesMidnight: crosses,
        isWorking: true,
        is12Hour: durHours >= 11.5,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
    }
    case 'descanso':
    default:
      return {
        operatorId,
        date: dateKey,
        shiftType: 'descanso',
        label: 'descanso',
        shortLabel: 'descanso',
        startTime: '',
        endTime: '',
        durationHours: 0,
        crossesMidnight: false,
        isWorking: false,
        is12Hour: false,
        isVacation: false,
        isOverride,
        isDefaultSeed,
        note,
        planId,
      };
  }
}

export function buildOverridesMap(
  userOverrides: ShiftOverride[],
  includeBaselineSeed = true
): Map<string, ShiftOverride> {
  const map = new Map<string, ShiftOverride>();
  if (includeBaselineSeed) {
    for (const seed of EXCEL_BASELINE_OVERRIDES) {
      map.set(`${seed.operatorId}__${seed.date}`, seed);
    }
  }
  for (const ov of userOverrides) {
    map.set(`${ov.operatorId}__${ov.date}`, ov);
  }
  return map;
}

export function resolveOperatorShift(
  operator: Operator,
  dateKey: string,
  overridesMap: Map<string, ShiftOverride>
): ResolvedShift {
  const override = overridesMap.get(`${operator.id}__${dateKey}`);
  if (override) {
    return buildShiftDescriptor(operator.id, dateKey, override.shiftType, {
      customLabel: override.customLabel,
      startTime: override.startTime,
      endTime: override.endTime,
      note: override.note,
      planId: override.planId,
      isOverride: !override.isDefaultSeed,
      isDefaultSeed: Boolean(override.isDefaultSeed),
    });
  }
  const baseShift = getBaseTeamShift(operator.team, dateKey);
  return buildShiftDescriptor(operator.id, dateKey, baseShift);
}

export function getShiftWindowDates(dateKey: string, shift: ResolvedShift): { start: Date; end: Date } | null {
  if (!shift.isWorking || !shift.startTime || !shift.endTime) return null;
  const baseDate = parseDateKey(dateKey);
  const [sh, sm] = shift.startTime.split(':').map(Number);
  const [eh, em] = shift.endTime.split(':').map(Number);
  const start = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    sh,
    sm,
    0,
    0
  );
  const end = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate() + (shift.crossesMidnight ? 1 : 0),
    eh,
    em,
    0,
    0
  );
  return { start, end };
}

export function matchesShiftFilter(shift: ResolvedShift, filter: ShiftFilterOption): boolean {
  if (filter === 'all') return true;
  if (filter === '12h') return shift.is12Hour;
  return shift.shiftType === filter;
}

export function formatMinutesToHHMM(mins: number): string {
  const clamped = Math.max(0, Math.min(1440, Math.round(mins)));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function getAuditedOperatorsForDate(
  dateKey: string,
  overridesMap: Map<string, ShiftOverride>
): Operator[] {
  const yesterdayKey = addDays(dateKey, -1);
  const extraOps = OPERATORS.filter((op) => {
    if (op.isProcess || op.isVacant) return false;
    const todayOv = overridesMap.get(`${op.id}__${dateKey}`);
    const yestOv = overridesMap.get(`${op.id}__${yesterdayKey}`);
    return Boolean(
      (todayOv && !todayOv.isDefaultSeed) || (yestOv && !yestOv.isDefaultSeed)
    );
  });
  return [...PROCESS_OPERATORS, ...extraOps];
}

export function auditDayCoverage(
  dateKey: string,
  overridesMap: Map<string, ShiftOverride>
): DayAuditResult {
  const yesterdayKey = addDays(dateKey, -1);

  interface RawSegment {
    startMin: number;
    endMin: number;
    item: CoverageSegmentOperator;
  }

  const rawSegments: RawSegment[] = [];
  const auditedOps = getAuditedOperatorsForDate(dateKey, overridesMap);

  for (const op of auditedOps) {
    // 1. Carry-over from yesterday's overnight shift (00:00 -> endTime)
    const yShift = resolveOperatorShift(op, yesterdayKey, overridesMap);
    if (yShift.isWorking && yShift.crossesMidnight && yShift.endTime) {
      const endMin = parseHHMMToMinutes(yShift.endTime);
      if (endMin > 0) {
        rawSegments.push({
          startMin: 0,
          endMin,
          item: {
            operator: op,
            shift: yShift,
            shiftDate: yesterdayKey,
            startedYesterday: true,
          },
        });
      }
    }

    // 2. Today's shift
    const tShift = resolveOperatorShift(op, dateKey, overridesMap);
    if (tShift.isWorking && tShift.startTime && tShift.endTime) {
      const startMin = parseHHMMToMinutes(tShift.startTime);
      const endMin = tShift.crossesMidnight ? 1440 : parseHHMMToMinutes(tShift.endTime);
      if (endMin > startMin) {
        rawSegments.push({
          startMin,
          endMin,
          item: {
            operator: op,
            shift: tShift,
            shiftDate: dateKey,
            startedYesterday: false,
          },
        });
      }
    }
  }

  const boundarySet = new Set<number>([0, 1440]);
  for (const seg of rawSegments) {
    boundarySet.add(seg.startMin);
    boundarySet.add(seg.endMin);
  }
  const boundaries = Array.from(boundarySet).sort((a, b) => a - b);

  const merged: CoverageTimelineSegment[] = [];
  for (let i = 0; i < boundaries.length - 1; i++) {
    const t0 = boundaries[i];
    const t1 = boundaries[i + 1];
    if (t1 <= t0) continue;

    const covering = rawSegments
      .filter((seg) => seg.startMin <= t0 && seg.endMin >= t1)
      .map((seg) => seg.item);

    const status: CoverageTimelineSegment['status'] =
      covering.length === 0 ? 'gap' : covering.length > 1 ? 'overlap' : 'ok';

    const signature = covering
      .map((c) => `${c.operator.id}@${c.shiftDate}`)
      .sort()
      .join('|');

    const prev = merged[merged.length - 1];
    const prevSignature = prev
      ? prev.operators
          .map((c) => `${c.operator.id}@${c.shiftDate}`)
          .sort()
          .join('|')
      : '';

    if (prev && prev.status === status && prevSignature === signature) {
      prev.endMin = t1;
      prev.endLabel = formatMinutesToHHMM(t1);
      prev.durationMinutes = prev.endMin - prev.startMin;
    } else {
      merged.push({
        startMin: t0,
        endMin: t1,
        startLabel: formatMinutesToHHMM(t0),
        endLabel: formatMinutesToHHMM(t1),
        durationMinutes: t1 - t0,
        status,
        operators: covering,
      });
    }
  }

  const gaps = merged.filter((s) => s.status === 'gap');
  const overlaps = merged.filter((s) => s.status === 'overlap');
  const totalGapMinutes = gaps.reduce((sum, g) => sum + g.durationMinutes, 0);
  const totalOverlapMinutes = overlaps.reduce((sum, o) => sum + o.durationMinutes, 0);
  const hasIssues = gaps.length > 0 || overlaps.length > 0;
  const summaryStatus: DayAuditResult['summaryStatus'] =
    gaps.length > 0 && overlaps.length > 0
      ? 'both'
      : gaps.length > 0
        ? 'gap'
        : overlaps.length > 0
          ? 'overlap'
          : 'ok';

  return {
    dateKey,
    segments: merged,
    gaps,
    overlaps,
    totalGapMinutes,
    totalOverlapMinutes,
    hasIssues,
    summaryStatus,
  };
}

export function auditDateRangeCoverage(
  startDateKey: string,
  daysCount: number,
  overridesMap: Map<string, ShiftOverride>
): DayAuditResult[] {
  const keys = getDateRangeKeys(startDateKey, daysCount);
  return keys.map((dk) => auditDayCoverage(dk, overridesMap));
}

export function evaluateDateCoverageWarnings(
  dateKey: string,
  overridesMap: Map<string, ShiftOverride>
): string[] {
  const audit = auditDayCoverage(dateKey, overridesMap);
  const warnings: string[] = [];

  for (const gap of audit.gaps) {
    warnings.push(
      `Hora vacía ${gap.startLabel}–${gap.endLabel} (${formatMinutesDuration(gap.durationMinutes)}) sin operador en turno.`
    );
  }
  for (const ov of audit.overlaps) {
    const names = ov.operators.map((o) => o.operator.name).join(' + ');
    warnings.push(
      `Empalme ${ov.startLabel}–${ov.endLabel} (${formatMinutesDuration(ov.durationMinutes)}): ${names}.`
    );
  }

  return warnings;
}

export function getActiveMomentSnapshot(
  now: Date,
  overridesMap: Map<string, ShiftOverride>
): ActiveMomentSnapshot {
  const todayKey = formatDateKey(now);
  const yesterdayKey = addDays(todayKey, -1);
  const tomorrowKey = addDays(todayKey, 1);

  const activeEntries: ActiveShiftEntry[] = [];
  const upcomingCandidates: NextHandoffInfo[] = [];
  const todayShiftsByOperator: Record<string, ResolvedShift> = {};
  const restingOperators: Operator[] = [];
  const vacationOperators: Operator[] = [];
  const auditedOps = getAuditedOperatorsForDate(todayKey, overridesMap);

  for (const op of auditedOps) {
    const yesterdayShift = resolveOperatorShift(op, yesterdayKey, overridesMap);
    const todayShift = resolveOperatorShift(op, todayKey, overridesMap);
    const tomorrowShift = resolveOperatorShift(op, tomorrowKey, overridesMap);
    if (op.isProcess) {
      todayShiftsByOperator[op.id] = todayShift;
    }

    // Check yesterday's shift (in case it crosses midnight into today morning)
    const yWindow = getShiftWindowDates(yesterdayKey, yesterdayShift);
    if (yWindow && now >= yWindow.start && now < yWindow.end) {
      const totalMinutes = (yWindow.end.getTime() - yWindow.start.getTime()) / 60000;
      const elapsedMinutes = (now.getTime() - yWindow.start.getTime()) / 60000;
      const remainingMinutes = Math.max(0, (yWindow.end.getTime() - now.getTime()) / 60000);
      activeEntries.push({
        operator: op,
        shift: yesterdayShift,
        shiftDate: yesterdayKey,
        startDateTime: yWindow.start,
        endDateTime: yWindow.end,
        elapsedMinutes,
        totalMinutes,
        remainingMinutes,
        progressPercent: Math.min(100, Math.max(0, (elapsedMinutes / totalMinutes) * 100)),
        startedYesterday: true,
      });
    }

    // Check today's shift
    const tWindow = getShiftWindowDates(todayKey, todayShift);
    if (tWindow) {
      if (now >= tWindow.start && now < tWindow.end) {
        const totalMinutes = (tWindow.end.getTime() - tWindow.start.getTime()) / 60000;
        const elapsedMinutes = (now.getTime() - tWindow.start.getTime()) / 60000;
        const remainingMinutes = Math.max(0, (tWindow.end.getTime() - now.getTime()) / 60000);
        activeEntries.push({
          operator: op,
          shift: todayShift,
          shiftDate: todayKey,
          startDateTime: tWindow.start,
          endDateTime: tWindow.end,
          elapsedMinutes,
          totalMinutes,
          remainingMinutes,
          progressPercent: Math.min(100, Math.max(0, (elapsedMinutes / totalMinutes) * 100)),
          startedYesterday: false,
        });
      } else if (tWindow.start > now) {
        upcomingCandidates.push({
          operator: op,
          shift: todayShift,
          startDateTime: tWindow.start,
          minutesUntilStart: (tWindow.start.getTime() - now.getTime()) / 60000,
        });
      }
    }

    // Check tomorrow's shift for upcoming handoffs (e.g. if current time is 22:30)
    const tmWindow = getShiftWindowDates(tomorrowKey, tomorrowShift);
    if (tmWindow && tmWindow.start > now) {
      upcomingCandidates.push({
        operator: op,
        shift: tomorrowShift,
        startDateTime: tmWindow.start,
        minutesUntilStart: (tmWindow.start.getTime() - now.getTime()) / 60000,
      });
    }

    // Rest / Vacation today (excluding those currently finishing yesterday's night shift)
    if (op.isProcess) {
      const currentlyWorkingFromYesterday = activeEntries.some(
        (entry) => entry.operator.id === op.id && entry.startedYesterday
      );
      if (todayShift.isVacation) {
        vacationOperators.push(op);
      } else if (!todayShift.isWorking && !currentlyWorkingFromYesterday) {
        restingOperators.push(op);
      }
    }
  }

  upcomingCandidates.sort((a, b) => a.startDateTime.getTime() - b.startDateTime.getTime());
  const earliestTime = upcomingCandidates[0]?.startDateTime.getTime();
  const nextHandoffs = earliestTime
    ? upcomingCandidates.filter((c) => c.startDateTime.getTime() === earliestTime)
    : [];

  const is12HourModeToday = Object.values(todayShiftsByOperator).some((s) => s.is12Hour);
  const coverageWarnings = evaluateDateCoverageWarnings(todayKey, overridesMap);

  return {
    timestamp: now,
    todayKey,
    yesterdayKey,
    activeEntries,
    nextHandoffs,
    todayShiftsByOperator,
    restingOperators,
    vacationOperators,
    is12HourModeToday,
    coverageWarnings,
  };
}

export interface PlannedDayPreview {
  date: string;
  assignments: Record<string, ShiftType>;
}

export type VacationStrategy = '12h_rotativo' | '12h_fijo' | 'reemplazo' | 'solo_vacaciones';

/**
 * Generates vacation + coverage overrides for a date range.
 * strategy:
 * - '12h_rotativo': rotates the 3 remaining process operators fairly across [12h_dia, 12h_noche, descanso]
 * - '12h_fijo': assigns fixed dayCoverOperatorId -> 12h_dia, nightCoverOperatorId -> 12h_noche, third -> descanso
 * - 'reemplazo': assigns replacementOperatorId to take the exact base rotating shift of vacationOperatorId
 * - 'solo_vacaciones': only marks the vacation operator as 'vacaciones'
 */
export function buildVacationPlanPreview(params: {
  vacationOperatorId: string;
  startDate: string;
  endDate: string;
  strategy: VacationStrategy;
  dayCoverOperatorId: string;
  nightCoverOperatorId: string;
  replacementOperatorId?: string;
}): PlannedDayPreview[] {
  const {
    vacationOperatorId,
    startDate,
    endDate,
    strategy,
    dayCoverOperatorId,
    nightCoverOperatorId,
    replacementOperatorId,
  } = params;
  const totalDays = diffDays(startDate, endDate) + 1;
  if (totalDays <= 0 || totalDays > 60) return [];

  const vacationOp = OPERATORS.find((op) => op.id === vacationOperatorId);
  const remainingOps = PROCESS_OPERATORS.filter((op) => op.id !== vacationOperatorId);
  const result: PlannedDayPreview[] = [];

  for (let i = 0; i < totalDays; i++) {
    const dateKey = addDays(startDate, i);
    const assignments: Record<string, ShiftType> = {
      [vacationOperatorId]: 'vacaciones',
    };

    if (strategy === '12h_fijo') {
      for (const op of remainingOps) {
        if (op.id === dayCoverOperatorId) {
          assignments[op.id] = '12h_dia';
        } else if (op.id === nightCoverOperatorId) {
          assignments[op.id] = '12h_noche';
        } else {
          assignments[op.id] = 'descanso';
        }
      }
    } else if (strategy === '12h_rotativo' && remainingOps.length === 3) {
      // 2-day blocks rotating through [12h_dia, 12h_noche, descanso]
      const block = Math.floor(i / 2);
      const dayOp = remainingOps[block % 3];
      const nightOp = remainingOps[(block + 1) % 3];
      const restOp = remainingOps[(block + 2) % 3];
      assignments[dayOp.id] = '12h_dia';
      assignments[nightOp.id] = '12h_noche';
      assignments[restOp.id] = 'descanso';
    } else if (strategy === 'reemplazo' && replacementOperatorId && vacationOp) {
      assignments[replacementOperatorId] = getBaseTeamShift(vacationOp.team, dateKey);
    }

    result.push({ date: dateKey, assignments });
  }

  return result;
}

export interface VacationBlockSummary {
  id: string;
  planId: string | null;
  operator: Operator;
  startDate: string;
  endDate: string;
  days: string[];
  reason: string;
  coverageType: '12h' | 'reemplazo' | 'sin_cobertura' | 'parcial';
  coverageDetail: string;
  replacementOperatorId?: string;
  hasUncoveredGaps: boolean;
}

export function collectVacationSummaries(
  plans: VacationPlan[],
  userOverrides: ShiftOverride[],
  overridesMap: Map<string, ShiftOverride>
): VacationBlockSummary[] {
  const activePlans = plans.filter((p) => p.status === 'active');
  const coveredDateKeysByPlan = new Set<string>();
  const summaries: VacationBlockSummary[] = [];

  const analyzeBlock = (
    id: string,
    planId: string | null,
    operator: Operator,
    days: string[],
    reason: string,
    explicitReplacementId?: string,
    explicitCoverageMode?: VacationPlan['coverageMode']
  ): VacationBlockSummary => {
    let any12h = false;
    let anyGap = false;
    let replacementOp: Operator | undefined = explicitReplacementId
      ? OPERATORS.find((o) => o.id === explicitReplacementId)
      : undefined;

    for (const dk of days) {
      const audit = auditDayCoverage(dk, overridesMap);
      if (audit.gaps.length > 0) anyGap = true;

      for (const op of PROCESS_OPERATORS) {
        const s = resolveOperatorShift(op, dk, overridesMap);
        if (s.is12Hour) any12h = true;
      }

      if (!replacementOp) {
        // Check if any non-process operator has an override covering that day
        const extra = OPERATORS.find((op) => {
          if (op.isProcess || op.isVacant) return false;
          const ov = overridesMap.get(`${op.id}__${dk}`);
          return Boolean(ov && !ov.isDefaultSeed && ov.shiftType !== 'descanso' && ov.shiftType !== 'vacaciones');
        });
        if (extra) replacementOp = extra;
      }
    }

    let coverageType: VacationBlockSummary['coverageType'] = 'sin_cobertura';
    let coverageDetail = 'Pendiente de asignar cobertura';

    if (any12h || explicitCoverageMode === '12h_2_turnos') {
      coverageType = anyGap ? 'parcial' : '12h';
      coverageDetail = anyGap
        ? 'Apertura 12h con huecos por revisar'
        : 'Cubierto con apertura a turnos de 12 horas';
    } else if (replacementOp) {
      coverageType = anyGap ? 'parcial' : 'reemplazo';
      coverageDetail = `Cubierto por ${replacementOp.name} (Equipo ${replacementOp.team})`;
    } else if (!anyGap) {
      coverageType = 'reemplazo';
      coverageDetail = 'Cobertura 24h completa';
    }

    return {
      id,
      planId,
      operator,
      startDate: days[0],
      endDate: days[days.length - 1],
      days,
      reason,
      coverageType,
      coverageDetail,
      replacementOperatorId: replacementOp?.id,
      hasUncoveredGaps: anyGap,
    };
  };

  // 1. Active formal plans
  for (const plan of activePlans) {
    const op = OPERATORS.find((o) => o.id === plan.operatorId);
    if (!op) continue;
    const span = diffDays(plan.startDate, plan.endDate) + 1;
    if (span <= 0 || span > 60) continue;
    const days = getDateRangeKeys(plan.startDate, span);
    for (const d of days) {
      coveredDateKeysByPlan.add(`${op.id}__${d}`);
    }
    const replacementId =
      plan.coverageMode === 'manual' && plan.dayCoverOperatorId && !plan.nightCoverOperatorId
        ? plan.dayCoverOperatorId
        : undefined;
    summaries.push(
      analyzeBlock(plan.id, plan.id, op, days, plan.reason, replacementId, plan.coverageMode)
    );
  }

  // 2. Standalone cell-level 'vacaciones' overrides not part of an active plan
  const standaloneByOp = new Map<string, ShiftOverride[]>();
  for (const ov of userOverrides) {
    if (ov.shiftType !== 'vacaciones') continue;
    if (coveredDateKeysByPlan.has(`${ov.operatorId}__${ov.date}`)) continue;
    const list = standaloneByOp.get(ov.operatorId) || [];
    list.push(ov);
    standaloneByOp.set(ov.operatorId, list);
  }

  for (const [opId, list] of standaloneByOp.entries()) {
    const op = OPERATORS.find((o) => o.id === opId);
    if (!op) continue;
    const sorted = [...list].sort((a, b) => a.date.localeCompare(b.date));
    let currentGroup: ShiftOverride[] = [];

    const flushGroup = () => {
      if (currentGroup.length === 0) return;
      const days = currentGroup.map((g) => g.date);
      const reason = currentGroup.find((g) => g.note)?.note || 'Vacaciones registradas en matriz';
      summaries.push(
        analyzeBlock(`manual_${opId}_${days[0]}`, null, op, days, reason)
      );
      currentGroup = [];
    };

    for (const item of sorted) {
      if (currentGroup.length === 0) {
        currentGroup.push(item);
      } else {
        const prev = currentGroup[currentGroup.length - 1];
        if (diffDays(prev.date, item.date) === 1) {
          currentGroup.push(item);
        } else {
          flushGroup();
          currentGroup.push(item);
        }
      }
    }
    flushGroup();
  }

  summaries.sort((a, b) => a.startDate.localeCompare(b.startDate));
  return summaries;
}
