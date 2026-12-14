export type TeamId = 'A' | 'B' | 'C' | 'D';

export type ShiftType =
  | '6:00'
  | '14:00'
  | '21:30'
  | 'descanso'
  | 'vacaciones'
  | '12h_dia'
  | '12h_noche'
  | 'custom';

export type ShiftFilterOption =
  | 'all'
  | '6:00'
  | '14:00'
  | '21:30'
  | '12h'
  | 'vacaciones'
  | 'descanso';

export interface TeamMeta {
  id: TeamId;
  label: string;
  cycleOffset: number; // Offset at anchor date 2026-12-14 in the 24-day cycle
  surfaceBg: string;
  highlightBg: string;
  badgeText: string;
  borderHex: string;
  accentHex: string;
}

export interface Operator {
  id: string;
  name: string;
  team: TeamId;
  isProcess: boolean;
  isVacant?: boolean;
  roleLabel: string;
}

export interface ShiftOverride {
  id: string;
  ownerId: string;
  operatorId: string;
  date: string; // YYYY-MM-DD
  shiftType: ShiftType;
  customLabel: string;
  startTime: string; // HH:mm or ""
  endTime: string; // HH:mm or ""
  note: string;
  planId: string;
  isDefaultSeed?: boolean;
}

export type CoverageMode = '12h_2_turnos' | 'manual' | 'sin_cobertura';

export interface VacationPlan {
  id: string;
  ownerId: string;
  operatorId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  coverageMode: CoverageMode;
  dayCoverOperatorId: string;
  nightCoverOperatorId: string;
  reason: string;
  status: 'active' | 'cancelled';
}

export interface ResolvedShift {
  operatorId: string;
  date: string;
  shiftType: ShiftType;
  label: string;
  shortLabel: string;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  durationHours: number;
  crossesMidnight: boolean;
  isWorking: boolean;
  is12Hour: boolean;
  isVacation: boolean;
  isOverride: boolean;
  isDefaultSeed: boolean;
  note: string;
  planId: string;
}

export interface ActiveShiftEntry {
  operator: Operator;
  shift: ResolvedShift;
  shiftDate: string; // Calendar date the shift started
  startDateTime: Date;
  endDateTime: Date;
  elapsedMinutes: number;
  totalMinutes: number;
  remainingMinutes: number;
  progressPercent: number;
  startedYesterday: boolean;
}

export interface NextHandoffInfo {
  operator: Operator;
  shift: ResolvedShift;
  startDateTime: Date;
  minutesUntilStart: number;
}

export interface ActiveMomentSnapshot {
  timestamp: Date;
  todayKey: string;
  yesterdayKey: string;
  activeEntries: ActiveShiftEntry[];
  nextHandoffs: NextHandoffInfo[];
  todayShiftsByOperator: Record<string, ResolvedShift>;
  restingOperators: Operator[];
  vacationOperators: Operator[];
  is12HourModeToday: boolean;
  coverageWarnings: string[];
}

export interface CoverageSegmentOperator {
  operator: Operator;
  shift: ResolvedShift;
  shiftDate: string;
  startedYesterday: boolean;
}

export interface CoverageTimelineSegment {
  startMin: number;
  endMin: number;
  startLabel: string;
  endLabel: string;
  durationMinutes: number;
  status: 'ok' | 'gap' | 'overlap';
  operators: CoverageSegmentOperator[];
}

export interface DayAuditResult {
  dateKey: string;
  segments: CoverageTimelineSegment[];
  gaps: CoverageTimelineSegment[];
  overlaps: CoverageTimelineSegment[];
  totalGapMinutes: number;
  totalOverlapMinutes: number;
  hasIssues: boolean;
  summaryStatus: 'ok' | 'gap' | 'overlap' | 'both';
}

