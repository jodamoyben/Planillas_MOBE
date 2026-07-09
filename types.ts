export interface Employee {
  id: string; 
  nombre: string;
  planilla: string;
  cargo: string;
  factura: string;
  sede: string;
  locador: string;
  antiguedad: number;
  edad: number;
  generacion: string; 
  genero: string;
  nacionalidad: string; 
  director: string;
  gerente: string;
  gerencia: string;
  subGerente: string;
  grupo: string;
  compañia: string;
  costoMesAnterior: number;
  costoMesActual: number;
  numPersonas: number;
  estado: string;
  fechaIngreso: string;
  fechaCese?: string; 
  mes: string;
  año: string;
  campaña: string;
  bajasRotacion: string;
  inasistencias: number;
  // Nuevos campos de detalle de nómina (AL a BB)
  sueldoBasico: number;
  asigFamiliar: number;
  bonoNocturno: number;
  bonoCumplimiento: number;
  vacaciones: number;
  reintegro: number;
  comisiones: number;
  bonoIncentivos: number;
  bonoReferencia: number;
  totalDescuentos: number;
  sodexo: number; // Columna P
  bancoPago?: string; // Columna R (17)
  regimen?: string; // Columna V (21)
  agentesEfectivos?: number; // Columna AC (28)
  departamento?: string; // Columna BC
  provincia?: string; // Columna BD
  distrito?: string; // Columna BE
  departamentos?: string; // Columna BF
  totalES?: number; // Columna BG
  nuevoBonoReferencia?: number; // Columna BH
  ingresoFactura?: number; // Columna BI
  estadoFactura?: string; // Columna BJ
  centroCosto?: string;  // Columna BK
  netoPagar?: number; // Columna BO (Neto a Pagar)
  rawData?: string[]; // Para guardar todas las columnas
}

export interface Settlement {
  mes: string;
  año: string;
  rango: string;
  monto: number;
  campaña: string;
  gerencia: string;
  cargo: string;
  motivoCese: string;
  bancoPago: string;
  estado: string;
  edad?: number;
  subGerencia?: string;
}

export type UserRole = 'ADMIN' | 'DIRECTOR' | 'RRHH' | 'FINANZAS';

export interface User {
  dni: string;
  nombre: string;
  password: string;
  role: UserRole;
  /** Etiqueta legible del cargo/perfil (para UI). */
  cargo?: string;
}

export type TabType = 'DEMOGRAFÍA' | 'COSTOS' | 'AI INSIGHTS' | 'INSIGHTS PLANILLA' | 'VAR. DE PLANILLA Y DRIVER DE FAC.' | 'DETALLE DE PLANILLA' | 'ESTRUCTURA SALARIAL' | 'ABSENTISMO Y ROTACION' | 'DIRECTORES' | 'LIQUIDACIONES' | 'REQUISITOS' | 'USUARIOS' | 'COLABORADORES SALUD';