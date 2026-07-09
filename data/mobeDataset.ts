/**
 * MOBE Services Group — Dataset demostrativo 100% ficticio.
 *
 * Este módulo genera de forma determinista toda la información que la plataforma
 * MOBE Intelligence necesita para funcionar sin depender de ninguna fuente externa.
 * NINGÚN dato aquí corresponde a personas, empresas o clientes reales.
 */

import { Employee, Settlement, User } from '../types';

/* ────────────────────────────────────────────────────────────────────────
 *  Identidad corporativa ficticia
 * ──────────────────────────────────────────────────────────────────────── */

export const COMPANY_NAME = 'MOBE Services Group';
export const COMPANY_SHORT = 'MOBE';

/** Direcciones y su director responsable (todos ficticios). */
export const DIRECTIONS = [
  { direccion: 'DIRECCIÓN DE OPERACIONES',        director: 'VALENTINA RÍOS' },
  { direccion: 'DIRECCIÓN COMERCIAL',             director: 'MATEO FUENTES' },
  { direccion: 'DIRECCIÓN DE TECNOLOGÍA',         director: 'CAMILA DUARTE' },
  { direccion: 'DIRECCIÓN DE EXPERIENCIA CLIENTE', director: 'SEBASTIÁN MOLINA' },
  { direccion: 'DIRECCIÓN DE SERVICIOS CORPORATIVOS', director: 'LUCÍA BERNAL' },
  { direccion: 'DIRECCIÓN DE COBRANZAS',          director: 'ANDRÉS PERALTA' },
];

export const DIRECTORS: string[] = DIRECTIONS.map(d => d.director);

/** Director dueño del programa de Bienestar y Salud (dashboard Colaboradores Salud). */
export const HEALTH_DIRECTOR = 'LUCÍA BERNAL';

/** Subgerencias/líderes ficticios por dirección. */
export const SUB_GERENTES = [
  'BRUNO CAMPOS', 'IVÁN MEDINA', 'GABRIELA ROJAS', 'NATALIA PRADO',
  'CLAUDIA SOTO', 'MARCOS LEÓN', 'RENZO FALLA', 'PAULA ESCOBAR',
];

/** Clientes/campañas ficticias (marcas inventadas). */
const CAMPAIGN_POOL = [
  'AURORA TELECOM', 'NOVABANK COBRANZAS', 'HELIX RETAIL', 'ZENTRA SEGUROS',
  'PULSE ENERGÍA', 'KAIROS SALUD', 'VÉRTICE LOGÍSTICA', 'DELTA FINTECH',
  'ORION MOVILIDAD', 'LUMEN EDUCACIÓN',
];

export const CAMPAIGNS: string[] = [];

const SEDES = ['SEDE LIMA CENTRO', 'SEDE NORTE', 'SEDE SUR', 'HUB REMOTO', 'SEDE AREQUIPA'];
const CARGOS = ['ASESOR DE SERVICIO', 'ASESOR SENIOR', 'BACKOFFICE', 'COORDINADOR', 'SUPERVISOR', 'ANALISTA', 'TEAM LEADER'];
const PLANILLAS = ['PLANILLA MOBE BPO', 'PLANILLA MOBE TECH', 'PLANILLA MOBE PEOPLE'];
const EMPRESAS = ['MOBE BPO S.A.C.', 'MOBE TECH SOLUTIONS S.A.C.', 'MOBE PEOPLE S.A.C.', 'MOBE SERVICES GROUP S.A.'];
const REGIMENES = ['RÉGIMEN GENERAL', 'RÉGIMEN MYPE', 'RECIBO POR HONORARIOS'];
const BANCOS = ['BANCO ANDINO', 'NOVABANK', 'CAJA CENTRAL', 'BANCO PACÍFICO SUR'];
const NACIONALIDADES = ['PERUANA', 'PERUANA', 'PERUANA', 'VENEZOLANA', 'COLOMBIANA'];
const DEPARTAMENTOS = ['LIMA', 'AREQUIPA', 'LA LIBERTAD', 'PIURA', 'CUSCO'];
const DISTRITOS = ['SAN ISIDRO', 'MIRAFLORES', 'SURCO', 'CERCADO', 'CAYMA', 'TRUJILLO', 'CASTILLA'];
const MOTIVOS_CESE = ['RENUNCIA VOLUNTARIA', 'FIN DE CAMPAÑA', 'NO SUPERÓ PERIODO PRUEBA', 'ABANDONO', 'MUTUO ACUERDO', 'REESTRUCTURACIÓN'];
const ASEGURADORAS = ['ESSALUD', 'EPS SALUD VIVA', 'EPS PACÍFICO', 'ESSALUD'];
const TIPO_SEGURO = ['ESSALUD', 'EPS', 'ESSALUD', 'EPS'];

const NOMBRES_M = ['CARLOS', 'JORGE', 'LUIS', 'MIGUEL', 'JOSÉ', 'FERNANDO', 'DIEGO', 'RODRIGO', 'ÁLVARO', 'MARTÍN', 'GONZALO', 'RAÚL', 'HUGO', 'PABLO', 'JAVIER'];
const NOMBRES_F = ['MARÍA', 'ANA', 'LUCÍA', 'SOFÍA', 'VALERIA', 'CAROLINA', 'PATRICIA', 'ROSA', 'ELENA', 'DANIELA', 'ANDREA', 'PAOLA', 'MÓNICA', 'GIANELLA', 'FIORELLA'];
const APELLIDOS = ['TORRES', 'RAMÍREZ', 'FLORES', 'CASTILLO', 'ROJAS', 'VÁSQUEZ', 'MENDOZA', 'GUERRERO', 'CÁCERES', 'SALINAS', 'PAREDES', 'QUISPE', 'HUAMÁN', 'CHÁVEZ', 'ROMERO', 'ESPINOZA', 'CORNEJO', 'VILLANUEVA', 'ZAMORA', 'ACOSTA'];

const MONTH_ORDER = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

/* ────────────────────────────────────────────────────────────────────────
 *  RNG determinista (mulberry32) — el demo se ve idéntico en cada carga
 * ──────────────────────────────────────────────────────────────────────── */

function mulberry32(seed: number) {
  return function () {
    seed |= 0; seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rnd = mulberry32(20260708);
const pick = <T,>(arr: T[]): T => arr[Math.floor(rnd() * arr.length)];
const rint = (min: number, max: number) => Math.floor(rnd() * (max - min + 1)) + min;
const rmoney = (min: number, max: number) => Math.round((rnd() * (max - min) + min) * 100) / 100;

/* ────────────────────────────────────────────────────────────────────────
 *  Encabezados de la "hoja" (para las vistas de Detalle de Planilla)
 * ──────────────────────────────────────────────────────────────────────── */

export const HEADERS_P: string[] = (() => {
  const h = new Array(67).fill('');
  const map: Record<number, string> = {
    0: 'ITEM', 1: 'MES', 2: 'DNI', 3: 'SEXO', 4: 'NOMBRE COMPLETO', 5: 'TIPO DOC',
    6: 'ÁREA', 7: 'PLANILLA', 8: 'CARGO', 9: 'GRUPO', 10: 'CAMPAÑA', 11: 'FECHA INGRESO',
    12: 'FECHA CESE', 13: 'ESTADO CIVIL', 14: 'CORREO', 15: 'VALE ALIMENTOS', 16: 'TIPO PAGO',
    17: 'BANCO', 18: 'CTA BANCARIA', 19: 'MONEDA', 20: 'AFP', 21: 'RÉGIMEN',
    22: 'COSTO TOTAL EMPLEADOR', 23: 'EMPRESA', 24: 'SEDE', 25: 'MODALIDAD', 26: 'TURNO',
    27: 'BAJAS', 28: 'AGENTES EFECTIVOS', 29: 'ROTACIÓN', 30: 'DIRECTOR', 31: 'AÑO',
    32: 'ANTIGÜEDAD (MESES)', 33: 'NACIONALIDAD', 34: 'EDAD', 35: 'GERENCIA', 36: 'SUBGERENTE',
    37: 'SUPERVISOR', 38: 'COORDINADOR', 39: 'NIVEL', 40: 'HORAS', 41: 'INASISTENCIAS',
    42: 'TARDANZAS', 43: 'SUELDO BÁSICO', 44: 'VACACIONES', 45: 'ASIG. FAMILIAR',
    46: 'BONO INCENTIVOS', 47: 'BONO NOCTURNO', 48: 'BONO CUMPLIMIENTO', 49: 'COMISIONES',
    50: 'REINTEGRO', 51: 'GRATIFICACIÓN', 52: 'TOTAL DESCUENTOS', 53: 'BONO REFERENCIA',
    54: 'DEPARTAMENTO', 55: 'PROVINCIA', 56: 'DISTRITO', 57: 'ZONA', 58: 'TOTAL ES',
    59: 'NUEVO BONO REFERENCIA', 60: 'INGRESO FACTURA', 61: 'ESTADO FACTURA', 62: 'CENTRO COSTO',
    63: 'TIPO SEGURO', 64: 'ASEGURADORA', 65: 'FECHA AFILIACIÓN', 66: 'NETO A PAGAR',
  };
  Object.entries(map).forEach(([i, v]) => { h[Number(i)] = v; });
  return h;
})();

/* ────────────────────────────────────────────────────────────────────────
 *  Roster maestro de colaboradores ficticios
 * ──────────────────────────────────────────────────────────────────────── */

interface RosterMember {
  dni: string;
  nombre: string;
  genero: 'M' | 'F';
  direccion: string;
  director: string;
  gerencia: string;
  subGerente: string;
  campaña: string;
  cargo: string;
  planilla: string;
  empresa: string;
  regimen: string;
  sede: string;
  banco: string;
  nacionalidad: string;
  departamento: string;
  provincia: string;
  distrito: string;
  centroCosto: string;
  grupo: string;
  edad: number;
  sueldoBasico: number;
  hireIdx: number;   // índice de periodo de ingreso
  ceseIdx: number | null; // índice de periodo de cese (o null si activo)
  tipoSeguro: string;
  aseguradora: string;
}

// Periodos: 2025 completo (12) + 2026 ene-jun (6) = 18 periodos ordenados.
export const PERIODS: { mes: string; año: string; idx: number }[] = (() => {
  const list: { mes: string; año: string; idx: number }[] = [];
  let idx = 0;
  for (const mes of MONTH_ORDER) list.push({ mes, año: '2025', idx: idx++ });
  for (const mes of MONTH_ORDER.slice(0, 6)) list.push({ mes, año: '2026', idx: idx++ });
  return list;
})();

const ROSTER_SIZE = 150;

function makeName(genero: 'M' | 'F'): string {
  const first = genero === 'M' ? pick(NOMBRES_M) : pick(NOMBRES_F);
  return `${pick(APELLIDOS)} ${pick(APELLIDOS)} ${first}`;
}

const roster: RosterMember[] = (() => {
  CAMPAIGNS.length = 0;
  CAMPAIGNS.push(...CAMPAIGN_POOL);

  const members: RosterMember[] = [];
  const usedDni = new Set<string>();

  for (let i = 0; i < ROSTER_SIZE; i++) {
    const dir = pick(DIRECTIONS);
    const genero: 'M' | 'F' = rnd() > 0.48 ? 'F' : 'M';
    let dni: string;
    do { dni = String(rint(10000000, 79999999)); } while (usedDni.has(dni));
    usedDni.add(dni);

    const hireIdx = rint(-24, PERIODS.length - 1); // algunos ingresaron antes del rango
    // ~22% rotan dentro del rango
    let ceseIdx: number | null = null;
    if (rnd() < 0.22) {
      const start = Math.max(hireIdx + 1, 0);
      if (start < PERIODS.length) ceseIdx = rint(start, PERIODS.length - 1);
    }

    members.push({
      dni,
      nombre: makeName(genero),
      genero,
      direccion: dir.direccion,
      director: dir.director,
      gerencia: dir.direccion.replace('DIRECCIÓN DE ', 'GERENCIA ').replace('DIRECCIÓN ', 'GERENCIA '),
      subGerente: pick(SUB_GERENTES),
      campaña: pick(CAMPAIGN_POOL),
      cargo: pick(CARGOS),
      planilla: pick(PLANILLAS),
      empresa: pick(EMPRESAS),
      regimen: rnd() < 0.85 ? REGIMENES[0] : pick(REGIMENES),
      sede: pick(SEDES),
      banco: pick(BANCOS),
      nacionalidad: pick(NACIONALIDADES),
      departamento: (() => { const d = pick(DEPARTAMENTOS); return d; })(),
      provincia: pick(DEPARTAMENTOS),
      distrito: pick(DISTRITOS),
      centroCosto: `CC-${rint(1000, 9999)}`,
      grupo: pick(['GRUPO ALFA', 'GRUPO BETA', 'GRUPO GAMMA', 'GRUPO DELTA']),
      edad: rint(19, 58),
      sueldoBasico: rmoney(1130, 5200),
      hireIdx,
      ceseIdx,
      tipoSeguro: (() => { const i2 = rint(0, TIPO_SEGURO.length - 1); return TIPO_SEGURO[i2]; })(),
      aseguradora: pick(ASEGURADORAS),
    });
  }
  return members;
})();

/** DNIs adicionales que el programa de Salud monitorea (colaboradores fuera de su dirección). */
export const HEALTH_EXTRA_DNIS: string[] = roster
  .filter(m => m.director !== HEALTH_DIRECTOR)
  .slice(0, 6)
  .map(m => m.dni);

/* ────────────────────────────────────────────────────────────────────────
 *  Utilidades de cálculo salarial y fechas
 * ──────────────────────────────────────────────────────────────────────── */

function periodDate(idx: number): string {
  // Devuelve una fecha DD/MM/YYYY dentro del periodo
  const clamped = Math.max(0, idx);
  const p = PERIODS[Math.min(clamped, PERIODS.length - 1)];
  const monthNum = MONTH_ORDER.indexOf(p.mes) + 1;
  const day = String(rint(1, 27)).padStart(2, '0');
  return `${day}/${String(monthNum).padStart(2, '0')}/${p.año}`;
}

function hireDate(idx: number): string {
  if (idx >= 0) return periodDate(idx);
  // ingresos previos al rango: repartir en 2023-2024
  const year = idx < -12 ? 2023 : 2024;
  const month = rint(1, 12);
  const day = rint(1, 27);
  return `${String(day).padStart(2, '0')}/${String(month).padStart(2, '0')}/${year}`;
}

function buildEmployee(m: RosterMember, p: { mes: string; año: string; idx: number }, isBaja: boolean): Employee {
  const basico = Math.round(m.sueldoBasico * 100) / 100;
  const asigFamiliar = rnd() < 0.4 ? 113 : 0;
  const bonoNocturno = m.cargo.includes('ASESOR') && rnd() < 0.5 ? rmoney(120, 380) : 0;
  const bonoCumplimiento = rmoney(0, 450);
  const comisiones = m.direccion === 'DIRECCIÓN COMERCIAL' ? rmoney(150, 1200) : rmoney(0, 400);
  const bonoIncentivos = rmoney(0, 350);
  const vacaciones = rnd() < 0.12 ? rmoney(200, 900) : 0;
  const reintegro = rnd() < 0.08 ? rmoney(50, 400) : 0;
  const bonoReferencia = rnd() < 0.15 ? rmoney(50, 250) : 0;
  const nuevoBonoReferencia = rnd() < 0.1 ? rmoney(50, 200) : 0;
  const sodexo = rnd() < 0.6 ? pick([150, 200, 250, 300]) : 0;

  const bruto = basico + asigFamiliar + bonoNocturno + bonoCumplimiento + comisiones + bonoIncentivos + vacaciones + reintegro + bonoReferencia + nuevoBonoReferencia;
  const totalDescuentos = Math.round(bruto * (rnd() * 0.05 + 0.11) * 100) / 100; // AFP/ONP + otros
  const netoPagar = Math.round((bruto - totalDescuentos + sodexo) * 100) / 100;
  // Costo total empleador: bruto + cargas sociales (~ EsSalud 9%, provisiones)
  const costo = Math.round((bruto * 1.32 + sodexo) * 100) / 100;

  const antiguedadMeses = Math.max(1, (p.idx - m.hireIdx));
  const edad = m.edad + (p.año === '2026' ? 1 : 0);

  let gen = 'Sin Definir';
  if (edad >= 60) gen = 'Baby Boomers';
  else if (edad >= 44) gen = 'Generación X';
  else if (edad >= 28) gen = 'Millennials';
  else if (edad >= 17) gen = 'Generación Z';

  const ingreso = hireDate(m.hireIdx);
  const totalES = Math.round(bruto * 0.09 * 100) / 100;
  const conFactura = rnd() < 0.9;
  const ingresoFactura = conFactura ? Math.round(costo * (rnd() * 0.6 + 1.15) * 100) / 100 : 0;
  const estadoFactura = conFactura ? (rnd() < 0.85 ? 'FACTURADO' : 'PENDIENTE') : 'SIN FACTURA';
  const fechaAfiliacion = hireDate(m.hireIdx);

  const emp: Employee = {
    id: m.dni,
    nombre: m.nombre,
    planilla: m.planilla,
    cargo: m.cargo,
    factura: m.empresa,
    sede: m.sede,
    locador: '',
    antiguedad: antiguedadMeses,
    edad,
    generacion: gen,
    genero: m.genero,
    nacionalidad: m.nacionalidad,
    director: m.director,
    gerente: m.gerencia,
    gerencia: m.gerencia,
    subGerente: m.subGerente,
    grupo: m.grupo,
    compañia: m.empresa,
    costoMesAnterior: Math.round(costo * (rnd() * 0.06 + 0.96) * 100) / 100,
    costoMesActual: costo,
    numPersonas: 1,
    estado: isBaja ? 'Cesado' : 'Activo',
    fechaIngreso: ingreso,
    fechaCese: isBaja ? periodDate(p.idx) : undefined,
    mes: p.mes,
    año: p.año,
    campaña: m.campaña,
    bajasRotacion: isBaja ? 'BAJA' : '',
    inasistencias: rnd() < 0.25 ? rint(1, 4) : 0,
    sueldoBasico: basico,
    asigFamiliar,
    bonoNocturno,
    bonoCumplimiento,
    vacaciones,
    reintegro,
    comisiones,
    bonoIncentivos,
    bonoReferencia,
    totalDescuentos,
    sodexo,
    bancoPago: m.banco,
    regimen: m.regimen,
    agentesEfectivos: m.cargo.includes('ASESOR') ? 1 : 0,
    departamento: m.departamento,
    provincia: m.provincia,
    distrito: m.distrito,
    departamentos: m.departamento,
    totalES,
    nuevoBonoReferencia,
    ingresoFactura,
    estadoFactura,
    centroCosto: m.centroCosto,
    netoPagar,
  };

  // rawData alineado con HEADERS_P
  const raw = new Array(67).fill('');
  const setR = (i: number, v: string | number) => { raw[i] = String(v); };
  setR(0, emp.id); setR(1, emp.mes); setR(2, emp.id); setR(3, emp.genero);
  setR(4, emp.nombre); setR(5, 'DNI'); setR(6, m.direccion); setR(7, emp.planilla);
  setR(8, emp.cargo); setR(9, emp.grupo); setR(10, emp.campaña); setR(11, emp.fechaIngreso);
  setR(12, emp.fechaCese || ''); setR(13, pick(['SOLTERO', 'CASADO', 'CONVIVIENTE'])); setR(14, `${emp.nombre.split(' ')[0].toLowerCase()}@mobe-demo.com`);
  setR(15, emp.sodexo); setR(16, 'ABONO'); setR(17, emp.bancoPago); setR(18, `**** ${rint(1000, 9999)}`);
  setR(19, 'PEN'); setR(20, pick(['INTEGRA', 'PRIMA', 'PROFUTURO', 'ONP'])); setR(21, emp.regimen);
  setR(22, emp.costoMesActual); setR(23, emp.compañia); setR(24, emp.sede); setR(25, pick(['PRESENCIAL', 'HÍBRIDO', 'REMOTO'])); setR(26, pick(['MAÑANA', 'TARDE', 'NOCHE']));
  setR(27, isBaja ? '1' : '0'); setR(28, emp.agentesEfectivos!); setR(29, emp.bajasRotacion); setR(30, emp.director);
  setR(31, emp.año); setR(32, emp.antiguedad); setR(33, emp.nacionalidad); setR(34, emp.edad);
  setR(35, emp.gerencia); setR(36, emp.subGerente); setR(37, `SUP. ${pick(APELLIDOS)}`); setR(38, `COORD. ${pick(APELLIDOS)}`);
  setR(39, pick(['JR', 'SSR', 'SR'])); setR(40, 8 * rint(20, 24)); setR(41, emp.inasistencias); setR(42, rnd() < 0.3 ? rint(1, 3) : 0);
  setR(43, emp.sueldoBasico); setR(44, emp.vacaciones); setR(45, emp.asigFamiliar); setR(46, emp.bonoIncentivos);
  setR(47, emp.bonoNocturno); setR(48, emp.bonoCumplimiento); setR(49, emp.comisiones); setR(50, emp.reintegro);
  setR(51, rnd() < 0.1 ? rmoney(400, 1200) : 0); setR(52, emp.totalDescuentos); setR(53, emp.bonoReferencia);
  setR(54, emp.departamento); setR(55, emp.provincia); setR(56, emp.distrito); setR(57, pick(['NORTE', 'SUR', 'CENTRO', 'ESTE']));
  setR(58, emp.totalES); setR(59, emp.nuevoBonoReferencia); setR(60, emp.ingresoFactura); setR(61, emp.estadoFactura);
  setR(62, emp.centroCosto); setR(63, m.tipoSeguro); setR(64, m.aseguradora); setR(65, fechaAfiliacion); setR(66, emp.netoPagar);
  emp.rawData = raw;

  return emp;
}

/* ────────────────────────────────────────────────────────────────────────
 *  Generación del dataset completo
 * ──────────────────────────────────────────────────────────────────────── */

export interface MobeDataset {
  employees: Employee[];
  quincena: Employee[];
  settlements: Settlement[];
  ingresos: any[];
  configDates: { cerradoCurrent: string; cerradoPrev: string; quincenaCurrent: string };
  headersP: string[];
}

let cached: MobeDataset | null = null;

export function generateDataset(): MobeDataset {
  if (cached) return cached;

  const employees: Employee[] = [];
  const settlements: Settlement[] = [];

  for (const p of PERIODS) {
    for (const m of roster) {
      const active = m.hireIdx <= p.idx && (m.ceseIdx === null || m.ceseIdx >= p.idx);
      if (!active) continue;
      const isBaja = m.ceseIdx === p.idx;
      const emp = buildEmployee(m, p, isBaja);
      employees.push(emp);

      if (isBaja) {
        const cesado = emp; // usar sus valores para la liquidación
        const monto = Math.round((cesado.sueldoBasico * (rnd() * 3 + 0.5)) * 100) / 100;
        settlements.push({
          mes: p.mes,
          año: p.año,
          rango: cesado.edad < 30 ? '- 30' : cesado.edad < 45 ? '30 - 44' : '45 +',
          monto,
          campaña: cesado.campaña,
          gerencia: cesado.gerencia,
          cargo: cesado.cargo,
          motivoCese: pick(MOTIVOS_CESE),
          bancoPago: cesado.bancoPago || pick(BANCOS),
          estado: rnd() < 0.8 ? 'PAGADO' : 'PENDIENTE',
          edad: cesado.edad,
          subGerencia: cesado.subGerente,
        });
      }
    }
  }

  // Quincena: snapshot proyectado del periodo actual (JULIO 2026) a partir del último cierre
  const lastClosed = PERIODS[PERIODS.length - 1]; // JUNIO 2026
  const quincenaPeriod = { mes: 'JULIO', año: '2026', idx: PERIODS.length };
  const quincena: Employee[] = [];
  for (const m of roster) {
    const active = m.hireIdx <= quincenaPeriod.idx && (m.ceseIdx === null || m.ceseIdx >= lastClosed.idx);
    if (!active) continue;
    const emp = buildEmployee(m, quincenaPeriod as any, false);
    // La quincena representa ~50% del costo mensual
    emp.costoMesActual = Math.round(emp.costoMesActual * 0.5 * 100) / 100;
    emp.netoPagar = Math.round((emp.netoPagar || 0) * 0.5 * 100) / 100;
    quincena.push(emp);
  }

  // Ingresos / facturación por centro de costo y campaña
  const ingresos: any[] = [];
  for (const p of PERIODS) {
    const byCampaign: Record<string, { cc: string; ingreso: number }> = {};
    for (const emp of employees.filter(e => e.mes === p.mes && e.año === p.año)) {
      const key = emp.campaña;
      if (!byCampaign[key]) byCampaign[key] = { cc: emp.centroCosto || 'CC-0000', ingreso: 0 };
      byCampaign[key].ingreso += emp.ingresoFactura || 0;
    }
    Object.entries(byCampaign).forEach(([campaña, v]) => {
      ingresos.push({
        año: p.año,
        mes: p.mes,
        centroCosto: v.cc,
        campaña,
        ingreso: Math.round(v.ingreso * 100) / 100,
        estadoFactura: 'FACTURADO',
        conCostoPlanilla: 'SÍ',
        rawData: [p.año, p.mes, v.cc, campaña, '', '', String(Math.round(v.ingreso)), 'FACTURADO', 'SÍ'],
      });
    });
  }

  const configDates = {
    cerradoCurrent: 'JUNIO 2026',
    cerradoPrev: 'MAYO 2026',
    quincenaCurrent: 'JULIO 2026',
  };

  cached = { employees, quincena, settlements, ingresos, configDates, headersP: HEADERS_P };
  return cached;
}
