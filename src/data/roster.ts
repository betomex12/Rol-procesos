import { Operator, ShiftOverride, TeamId, TeamMeta } from '../types/schedule';

// Anchor date matching the Excel screenshots: 14/12/2026 (Monday)
export const ANCHOR_DATE_KEY = '2026-12-14';

export const TEAMS: Record<TeamId, TeamMeta> = {
  A: {
    id: 'A',
    label: 'Equipo A',
    cycleOffset: 12,
    surfaceBg: '#E0F2FE',
    highlightBg: '#0284C7',
    badgeText: '#0369A1',
    borderHex: '#7DD3FC',
    accentHex: '#0284C7',
  },
  B: {
    id: 'B',
    label: 'Equipo B',
    cycleOffset: 6,
    surfaceBg: '#F1F5F9',
    highlightBg: '#475569',
    badgeText: '#334155',
    borderHex: '#CBD5E1',
    accentHex: '#475569',
  },
  C: {
    id: 'C',
    label: 'Equipo C',
    cycleOffset: 0,
    surfaceBg: '#FEF9C3',
    highlightBg: '#CA8A04',
    badgeText: '#A16207',
    borderHex: '#FDE047',
    accentHex: '#CA8A04',
  },
  D: {
    id: 'D',
    label: 'Equipo D',
    cycleOffset: 18,
    surfaceBg: '#DCFCE7',
    highlightBg: '#15803D',
    badgeText: '#166534',
    borderHex: '#86EFAC',
    accentHex: '#15803D',
  },
};

export const TEAM_ORDER: TeamId[] = ['A', 'B', 'C', 'D'];

export const OPERATORS: Operator[] = [
  // Equipo A
  {
    id: 'miguel_vega',
    name: 'MIGUEL VEGA',
    team: 'A',
    isProcess: false,
    roleLabel: 'Operación Equipo A',
  },
  {
    id: 'vacante_a',
    name: 'VACANTE',
    team: 'A',
    isProcess: false,
    isVacant: true,
    roleLabel: 'Plaza vacante',
  },
  {
    id: 'ramon_padilla',
    name: 'RAMON PADILLA',
    team: 'A',
    isProcess: true,
    roleLabel: 'Personal de Procesos',
  },
  {
    id: 'zaragoza',
    name: 'Zaragoza',
    team: 'A',
    isProcess: false,
    roleLabel: 'Operación Equipo A',
  },

  // Equipo B
  {
    id: 'carlos_navarro',
    name: 'CARLOS NAVARRO',
    team: 'B',
    isProcess: false,
    roleLabel: 'Operación Equipo B',
  },
  {
    id: 'oscar_alvarado',
    name: 'OSCAR ALVARADO',
    team: 'B',
    isProcess: false,
    roleLabel: 'Operación Equipo B',
  },
  {
    id: 'alejandro_flores',
    name: 'ALEJANDRO FLORES',
    team: 'B',
    isProcess: true,
    roleLabel: 'Personal de Procesos',
  },
  {
    id: 'vacante_b',
    name: 'VACANTE',
    team: 'B',
    isProcess: false,
    isVacant: true,
    roleLabel: 'Plaza vacante',
  },
  {
    id: 'adrian_uribe',
    name: 'ADRIAN URIBE',
    team: 'B',
    isProcess: false,
    roleLabel: 'Operación Equipo B',
  },

  // Equipo C
  {
    id: 'roman_palacios',
    name: 'ROMAN PALACIOS',
    team: 'C',
    isProcess: false,
    roleLabel: 'Operación Equipo C',
  },
  {
    id: 'daniel_calderon',
    name: 'DANIEL CALDERON',
    team: 'C',
    isProcess: false,
    roleLabel: 'Operación Equipo C',
  },
  {
    id: 'armando_zuniga',
    name: 'ARMANDO ZUÑIGA',
    team: 'C',
    isProcess: false,
    roleLabel: 'Operación Equipo C',
  },
  {
    id: 'hector_calvillo',
    name: 'HECTOR CALVILLO',
    team: 'C',
    isProcess: true,
    roleLabel: 'Personal de Procesos',
  },
  {
    id: 'sergio_jimenez',
    name: 'SERGIO JIMENEZ',
    team: 'C',
    isProcess: false,
    roleLabel: 'Operación Equipo C',
  },

  // Equipo D
  {
    id: 'saul_chavez',
    name: 'SAUL CHAVEZ',
    team: 'D',
    isProcess: false,
    roleLabel: 'Operación Equipo D',
  },
  {
    id: 'roberto_cervantes',
    name: 'ROBERTO CERVANTES',
    team: 'D',
    isProcess: false,
    roleLabel: 'Operación Equipo D',
  },
  {
    id: 'vacante_d',
    name: 'VACANTE',
    team: 'D',
    isProcess: false,
    isVacant: true,
    roleLabel: 'Plaza vacante',
  },
  {
    id: 'mario_fajardo',
    name: 'MARIO FAJARDO',
    team: 'D',
    isProcess: true,
    roleLabel: 'Personal de Procesos',
  },
  {
    id: 'jesus_salas',
    name: 'JESUS SALAS',
    team: 'D',
    isProcess: false,
    roleLabel: 'Operación Equipo D',
  },
];

export const PROCESS_OPERATORS: Operator[] = OPERATORS.filter((op) => op.isProcess);

// Exact exception visible in the Excel sheet (14/12/2026 and 15/12/2026: Alejandro Flores covers 21:30 while Team B rests)
export const EXCEL_BASELINE_OVERRIDES: ShiftOverride[] = [
  {
    id: 'alejandro_flores__2026-12-14',
    ownerId: 'seed',
    operatorId: 'alejandro_flores',
    date: '2026-12-14',
    shiftType: '21:30',
    customLabel: '21:30',
    startTime: '21:30',
    endTime: '06:00',
    note: 'Rol base Excel (cobertura 21:30)',
    planId: '',
    isDefaultSeed: true,
  },
  {
    id: 'alejandro_flores__2026-12-15',
    ownerId: 'seed',
    operatorId: 'alejandro_flores',
    date: '2026-12-15',
    shiftType: '21:30',
    customLabel: '21:30',
    startTime: '21:30',
    endTime: '06:00',
    note: 'Rol base Excel (cobertura 21:30)',
    planId: '',
    isDefaultSeed: true,
  },
];
