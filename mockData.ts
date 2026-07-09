import { User, UserRole, TabType } from './types';
import {
  DIRECTORS, SUB_GERENTES, CAMPAIGNS,
  HEALTH_DIRECTOR, HEALTH_EXTRA_DNIS, COMPANY_NAME,
} from './data/mobeDataset';

// Re-exportamos los catálogos ficticios para el resto de la app.
export { DIRECTORS, SUB_GERENTES, CAMPAIGNS, HEALTH_DIRECTOR, HEALTH_EXTRA_DNIS, COMPANY_NAME };

/* ────────────────────────────────────────────────────────────────────────
 *  Usuarios demo (100% ficticios). Contraseñas visibles porque es un demo
 *  comercial — el bloque de acceso rápido las autocompleta.
 * ──────────────────────────────────────────────────────────────────────── */

export const INITIAL_USERS: User[] = [
  // Acceso ejecutivo / corporativo (visión global)
  { dni: 'admin',    nombre: 'ADMINISTRADOR MOBE',       password: 'Mobe.Admin2026', role: 'ADMIN',    cargo: 'Administrador de Plataforma' },
  { dni: 'rrhh',     nombre: 'DIRECCIÓN DE GESTIÓN HUMANA', password: 'Mobe.Rrhh2026', role: 'RRHH',   cargo: 'Dirección de Gestión Humana' },
  { dni: 'finanzas', nombre: 'DIRECCIÓN DE FINANZAS',    password: 'Mobe.Fin2026',   role: 'FINANZAS', cargo: 'Dirección de Finanzas' },
  // Directores de área (visión acotada a su dirección)
  { dni: 'vrios',    nombre: 'VALENTINA RÍOS',    password: 'Mobe.Ops2026',  role: 'DIRECTOR', cargo: 'Directora de Operaciones' },
  { dni: 'mfuentes', nombre: 'MATEO FUENTES',     password: 'Mobe.Com2026',  role: 'DIRECTOR', cargo: 'Director Comercial' },
  { dni: 'cduarte',  nombre: 'CAMILA DUARTE',     password: 'Mobe.Tec2026',  role: 'DIRECTOR', cargo: 'Directora de Tecnología' },
  { dni: 'smolina',  nombre: 'SEBASTIÁN MOLINA',  password: 'Mobe.Cx2026',   role: 'DIRECTOR', cargo: 'Director de Experiencia Cliente' },
  { dni: 'lbernal',  nombre: 'LUCÍA BERNAL',      password: 'Mobe.Serv2026', role: 'DIRECTOR', cargo: 'Directora de Servicios Corporativos' },
  { dni: 'aperalta', nombre: 'ANDRÉS PERALTA',    password: 'Mobe.Cob2026',  role: 'DIRECTOR', cargo: 'Director de Cobranzas' },
];

/* ────────────────────────────────────────────────────────────────────────
 *  Perfiles del bloque de acceso rápido del login
 * ──────────────────────────────────────────────────────────────────────── */

export interface QuickProfile {
  dni: string;
  password: string;
  nombre: string;
  cargo: string;
  role: UserRole;
  grupo: 'EJECUTIVO' | 'DIRECTOR';
}

export const QUICK_ACCESS_PROFILES: QuickProfile[] = INITIAL_USERS.map(u => ({
  dni: u.dni,
  password: u.password,
  nombre: u.nombre,
  cargo: u.cargo || '',
  role: u.role,
  grupo: (u.role === 'DIRECTOR' ? 'DIRECTOR' : 'EJECUTIVO'),
}));

/* ────────────────────────────────────────────────────────────────────────
 *  Control de acceso por roles (RBAC)
 * ──────────────────────────────────────────────────────────────────────── */

/** Roles con visión global de toda la organización (sin acotar a una dirección). */
export function hasFullAccess(user: User | null): boolean {
  if (!user) return false;
  return user.role === 'ADMIN' || user.role === 'RRHH' || user.role === 'FINANZAS';
}

const TABS_RRHH: TabType[] = [
  'DEMOGRAFÍA', 'AI INSIGHTS', 'INSIGHTS PLANILLA', 'ABSENTISMO Y ROTACION',
  'DIRECTORES', 'LIQUIDACIONES', 'COLABORADORES SALUD', 'DETALLE DE PLANILLA',
];

const TABS_FINANZAS: TabType[] = [
  'COSTOS', 'AI INSIGHTS', 'ESTRUCTURA SALARIAL', 'VAR. DE PLANILLA Y DRIVER DE FAC.',
  'DETALLE DE PLANILLA', 'INSIGHTS PLANILLA', 'LIQUIDACIONES', 'DIRECTORES',
];

const TABS_DIRECTOR: TabType[] = [
  'DEMOGRAFÍA', 'COSTOS', 'AI INSIGHTS', 'INSIGHTS PLANILLA',
  'VAR. DE PLANILLA Y DRIVER DE FAC.', 'DETALLE DE PLANILLA', 'ESTRUCTURA SALARIAL',
  'ABSENTISMO Y ROTACION', 'DIRECTORES', 'LIQUIDACIONES',
];

const TABS_ADMIN: TabType[] = [
  'DEMOGRAFÍA', 'COSTOS', 'AI INSIGHTS', 'INSIGHTS PLANILLA',
  'VAR. DE PLANILLA Y DRIVER DE FAC.', 'DETALLE DE PLANILLA', 'ESTRUCTURA SALARIAL',
  'ABSENTISMO Y ROTACION', 'DIRECTORES', 'LIQUIDACIONES', 'COLABORADORES SALUD',
];

/** Devuelve las pestañas visibles para un usuario según su rol. */
export function getAllowedTabs(user: User | null): TabType[] {
  if (!user) return [];
  switch (user.role) {
    case 'ADMIN':    return TABS_ADMIN;
    case 'RRHH':     return TABS_RRHH;
    case 'FINANZAS': return TABS_FINANZAS;
    case 'DIRECTOR': {
      const tabs = [...TABS_DIRECTOR];
      // El director dueño del programa de bienestar también ve Colaboradores Salud.
      if (user.nombre.toUpperCase() === HEALTH_DIRECTOR) tabs.push('COLABORADORES SALUD');
      return tabs;
    }
    default: return [];
  }
}
