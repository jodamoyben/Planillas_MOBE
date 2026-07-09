import React, { useState, useMemo, createContext, useContext } from 'react';
import {
  TrendingUp, TrendingDown, Minus, AlertTriangle, CheckCircle,
  Info, ChevronDown, ChevronRight, UserPlus, UserMinus, X, Search, Download
} from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { Employee } from '../types';

interface Props {
  allData: Employee[];
  selectedMonths: string[];
  selectedYears: string[];
  selectedDirectors: string[];
  selectedCampaigns: string[];
  selectedStatuses: string[];
  headersP?: string[];
}

type ComparisonMode = 'prev_month' | 'last_6m' | 'historical';

const InsightsContext = createContext<{
  allData: Employee[];
  headersP: string[];
  curMonth?: string;
  curYear?: string;
  refMonth?: string;
  refYear?: string;
}>({ allData: [], headersP: [] });

const MONTHS_ORDER = [
  'ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO',
  'JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'
];

const fmtC = (v: number) =>
  `S/ ${v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const fmtN = (v: number) => Math.round(v).toLocaleString('es-PE');
const fmtHc = (v: number) => v.toFixed(1);

const sumCurrency = <T,>(arr: T[], extractor: (item: T) => number): number => {
  let cents = 0;
  for (let i = 0; i < arr.length; i++) {
    const val = extractor(arr[i]) || 0;
    cents += Math.round(val * 100);
  }
  return cents / 100;
};

function periodSortKey(mes: string, año: string) {
  return `${año}-${MONTHS_ORDER.indexOf(mes).toString().padStart(2, '0')}`;
}

// ─── Metrics ───────────────────────────────────────────────────────────────

interface Metrics {
  totalCosto: number;
  hcEfectivo: number;
  headcount: number;
  costPerCap: number;
  byDirector: Record<string, { costo: number; hcEf: number; hc: number }>;
}

function computeMetrics(emps: Employee[]): Metrics {
  const totalCosto = sumCurrency(emps, e => e.costoMesActual);
  const hcEfectivo = emps.reduce((s, e) => s + (e.agentesEfectivos || 0), 0);
  const headcount = emps.length;
  const costPerCap = hcEfectivo > 0 ? totalCosto / hcEfectivo : 0;
  const byDirector: Record<string, { costo: number; hcEf: number; hc: number }> = {};
  emps.forEach(e => {
    const d = e.director || 'SIN DIRECTOR';
    if (!byDirector[d]) byDirector[d] = { costo: 0, hcEf: 0, hc: 0 };
    byDirector[d].costo += e.costoMesActual;
    byDirector[d].hcEf += (e.agentesEfectivos || 0);
    byDirector[d].hc++;
  });
  return { totalCosto, hcEfectivo, headcount, costPerCap, byDirector };
}

function avgOfMetrics(arr: Metrics[]): Metrics {
  if (arr.length === 0) return { totalCosto: 0, hcEfectivo: 0, headcount: 0, costPerCap: 0, byDirector: {} };
  const n = arr.length;
  const avg = (fn: (m: Metrics) => number) => arr.reduce((s, m) => s + fn(m), 0) / n;
  const allDirs = new Set(arr.flatMap(m => Object.keys(m.byDirector)));
  const byDirector: Record<string, { costo: number; hcEf: number; hc: number }> = {};
  allDirs.forEach(d => {
    byDirector[d] = {
      costo: arr.reduce((s, m) => s + (m.byDirector[d]?.costo ?? 0), 0) / n,
      hcEf: arr.reduce((s, m) => s + (m.byDirector[d]?.hcEf ?? 0), 0) / n,
      hc: arr.reduce((s, m) => s + (m.byDirector[d]?.hc ?? 0), 0) / n,
    };
  });
  return { totalCosto: avg(m => m.totalCosto), hcEfectivo: avg(m => m.hcEfectivo), headcount: avg(m => m.headcount), costPerCap: avg(m => m.costPerCap), byDirector };
}

// ─── UI: Delta Badge (cantidad + %) ─────────────────────────────

function DeltaBadge({ cur, ref: refV, invert = false }: { cur: number; ref: number; invert?: boolean }) {
  if (refV === 0 && cur === 0) return <span className="text-gray-400 text-xs">—</span>;
  if (refV === 0) return <span className="text-[10px] bg-blue-100 text-blue-700 px-2 py-0.5 rounded font-bold">Nuevo</span>;
  const diff = cur - refV;
  const pct = (diff / refV) * 100;
  const up = diff > 0;
  const good = invert ? !up : up;
  const neutral = Math.abs(diff) < 0.01;
  const cls = neutral ? 'bg-gray-100 text-gray-500' : good ? 'bg-sky-50 text-sky-700' : 'bg-red-50 text-red-700';
  const Icon = neutral ? Minus : up ? TrendingUp : TrendingDown;
  return (
    <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold ${cls}`}>
      <Icon size={11} />
      {diff > 0 ? '+' : ''}{diff.toFixed(0)} ({diff > 0 ? '+' : ''}{pct.toFixed(0)}%)
    </div>
  );
}

// ─── UI: Narrative pill (neutral para costo/HC, directional para per cápita) ──

function NarrativePill({
  label, cur, ref: refV, format, invert, neutral: forceNeutral, curLabel, refLabel
}: {
  label: string; cur: number; ref: number;
  format: 'currency' | 'number' | 'hc';
  invert?: boolean; neutral?: boolean; curLabel: string; refLabel: string;
}) {
  if (refV === 0) return null;
  const pct = ((cur - refV) / refV) * 100;
  if (Math.abs(pct) < 0.5) return null;
  const up = cur > refV;
  const good = forceNeutral ? null : (invert ? !up : up);
  const fmt = (v: number) => format === 'currency' ? fmtC(v) : format === 'hc' ? fmtHc(v) : fmtN(v);
  const bg = good === null ? 'bg-blue-50 border-blue-200' : good ? 'bg-sky-50 border-sky-200' : 'bg-red-50 border-red-200';
  const textCls = good === null ? 'text-blue-700' : good ? 'text-sky-700' : 'text-red-700';
  const Icon = up ? TrendingUp : TrendingDown;
  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border ${bg}`}>
      <Icon size={15} className={`${textCls} shrink-0 mt-0.5`} />
      <p className={`text-xs ${textCls}`}>
        <strong>{label}</strong> {up ? 'aumentó' : 'disminuyó'} un{' '}
        <strong>{Math.abs(pct).toFixed(1)}%</strong> vs {refLabel}:{' '}
        referencia <strong>{fmt(refV)}</strong> → actual <strong>{fmt(cur)}</strong>.
      </p>
    </div>
  );
}

// ─── UI: Relación Planilla / HC Efectivo ────────────────────────────────────

function CostHcRelationshipPill({ curCosto, refCosto, curHcEf, refHcEf, curLabel, refLabel }: {
  curCosto: number; refCosto: number; curHcEf: number; refHcEf: number; curLabel: string; refLabel: string;
}) {
  if (refCosto === 0 || refHcEf === 0) return null;
  const pctCost = ((curCosto - refCosto) / refCosto) * 100;
  const pctHcEf = ((curHcEf - refHcEf) / refHcEf) * 100;
  if (Math.abs(pctCost) < 0.5 && Math.abs(pctHcEf) < 0.5) return null;

  const sameDir = (pctCost > 0.5) === (pctHcEf > 0.5);
  const diff = pctCost - pctHcEf; // positivo = planilla creció más que HC

  let status: 'ok' | 'warning' | 'alert';
  let message: string;

  if (!sameDir && (Math.abs(pctCost) > 2 || Math.abs(pctHcEf) > 2)) {
    status = 'alert';
    if (pctCost > 0.5 && pctHcEf <= 0.5) {
      message = `La planilla subió ${pctCost.toFixed(1)}% pero el HC Efectivo ${Math.abs(pctHcEf) < 0.5 ? 'se mantuvo' : `bajó ${Math.abs(pctHcEf).toFixed(1)}%`} — no guardan relación. Revisar estructura de costos.`;
    } else {
      message = `El HC Efectivo subió ${pctHcEf.toFixed(1)}% pero la planilla ${Math.abs(pctCost) < 0.5 ? 'se mantuvo' : `bajó ${Math.abs(pctCost).toFixed(1)}%`} — relación inusual, verificar datos.`;
    }
  } else if (Math.abs(diff) <= 10) {
    status = 'ok';
    const dir = pctCost > 0 ? 'crecieron' : 'se redujeron';
    message = `La planilla y el HC Efectivo ${dir} en proporción (${pctCost >= 0 ? '+' : ''}${pctCost.toFixed(1)}% vs ${pctHcEf >= 0 ? '+' : ''}${pctHcEf.toFixed(1)}%) — variación en línea, sin alerta.`;
  } else {
    status = 'warning';
    if (diff > 10) {
      message = `La planilla creció ${pctCost.toFixed(1)}% pero el HC Efectivo solo ${pctHcEf >= 0 ? '+' : ''}${pctHcEf.toFixed(1)}% — la planilla creció más de lo esperable. Revisar ajustes salariales o bonos.`;
    } else {
      message = `El HC Efectivo creció ${pctHcEf.toFixed(1)}% pero la planilla solo ${pctCost >= 0 ? '+' : ''}${pctCost.toFixed(1)}% — posible mejora en eficiencia de costos.`;
    }
  }

  const bg = status === 'ok' ? 'bg-sky-50 border-sky-200' : status === 'warning' ? 'bg-amber-50 border-amber-200' : 'bg-red-50 border-red-200';
  const textCls = status === 'ok' ? 'text-sky-700' : status === 'warning' ? 'text-amber-700' : 'text-red-700';
  const Icon = status === 'ok' ? CheckCircle : AlertTriangle;

  return (
    <div className={`flex items-start gap-3 p-3 rounded-lg border-2 ${bg}`}>
      <Icon size={15} className={`${textCls} shrink-0 mt-0.5`} />
      <p className={`text-xs font-semibold ${textCls}`}>
        <strong>Relación Planilla / HC Efectivo:</strong> {message}
      </p>
    </div>
  );
}

// ─── UI: KPI Card ──────────────────────────────────────────────────────────

function KpiCard({ title, sub, cur, ref: refV, format, invert, curLabel, refLabel = 'DATO MES ANTERIOR' }: {
  title: string; sub?: string; cur: number; ref: number;
  format: 'currency' | 'number' | 'hc'; invert?: boolean; curLabel: string; refLabel?: string;
}) {
  const fmt = (v: number) => format === 'currency' ? fmtC(v) : format === 'hc' ? fmtHc(v) : fmtN(v);
  const pct = refV > 0 ? ((cur - refV) / refV) * 100 : 0;
  const up = cur > refV;
  const good = invert ? !up : up;
  const neutral = refV === 0 || Math.abs(pct) < 0.5;
  const border = neutral ? 'border-gray-200' : good ? 'border-sky-300' : 'border-red-300';
  const header = neutral ? 'bg-gray-50' : good ? 'bg-sky-50' : 'bg-red-50';
  return (
    <div className={`bg-white rounded-xl border-2 ${border} shadow-sm overflow-hidden`}>
      <div className={`px-4 py-2 ${header} border-b border-inherit`}>
        <p className="text-xs font-black text-gray-600 uppercase tracking-wide">{title}</p>
        {sub && <p className="text-[10px] text-gray-400">{sub}</p>}
      </div>
      <div className="px-4 py-3">
        <div className="flex items-end justify-between mb-2">
          <div>
            <p className="text-[10px] text-gray-400 uppercase mb-0.5">{curLabel}</p>
            <p className="text-2xl font-black text-gray-800">{fmt(cur)}</p>
          </div>
          <DeltaBadge cur={cur} ref={refV} invert={invert} />
        </div>
        {refV > 0 && (
          <div className="border-t border-gray-100 pt-2 flex items-center justify-between">
            <p className="text-[10px] text-gray-400 uppercase">{refLabel}</p>
            <p className="text-sm font-bold text-gray-500">{fmt(refV)}</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Cargo deltas ──────────────────────────────────────────────────────────

interface ExistingEmpChange {
  emp: Employee;
  prevCosto: number;
  curCosto: number;
  delta: number;
  tipo: 'NUEVO' | 'CONTINUA' | 'SALIDA';
}

interface CargoChange {
  director: string; grupo: string; campaña: string; cargo: string;
  deltaCosto: number; deltaHcEf: number;
  curCosto: number; prevCosto: number;
  curHcEf: number; prevHcEf: number;
  curHc: number; prevHc: number;
  isNew: boolean; isElim: boolean;
  newEmps: Employee[];      // nuevos en ESTE cargo (ingreso o traslado desde otro)
  leftEmps: Employee[];     // salieron de ESTE cargo (cese o traslado a otro)
  existingEmpChanges: ExistingEmpChange[]; // mismos empleados, costo cambió
}

// Umbral mínimo para mostrar una variación de costo puro (sin movimiento de personas)
const COSTO_THRESHOLD = 1000;
const PCT_THRESHOLD = 3;

function isSignificant(c: CargoChange): boolean {
  if (c.isNew || c.isElim) return true;
  if (c.newEmps.length > 0 || c.leftEmps.length > 0) return true;
  const absDelta = Math.abs(c.deltaCosto);
  const pct = c.prevCosto > 0 ? (absDelta / c.prevCosto) * 100 : 0;
  return absDelta >= COSTO_THRESHOLD && pct >= PCT_THRESHOLD;
}

function buildCargoDeltas(curEmps: Employee[], prevEmps: Employee[]): CargoChange[] {
  const cargoKey = (e: Employee) =>
    `${e.director || 'SIN DIRECTOR'}|||${e.grupo || 'OTROS'}|||${e.campaña || 'SIN CAMPAÑA'}|||${e.cargo || 'SIN CARGO'}`;

  const curGroups: Record<string, Employee[]> = {};
  const prevGroups: Record<string, Employee[]> = {};
  curEmps.forEach(e => { (curGroups[cargoKey(e)] ??= []).push(e); });
  prevEmps.forEach(e => { (prevGroups[cargoKey(e)] ??= []).push(e); });

  const allKeys = new Set([...Object.keys(curGroups), ...Object.keys(prevGroups)]);

  return Array.from(allKeys).map(k => {
    const [director, grupo, campaña, cargo] = k.split('|||');
    const cur = curGroups[k] ?? [];
    const prev = prevGroups[k] ?? [];

    // IDs a nivel de ESTE cargo (no global) → detecta traslados entre cargos
    const prevCargoIds = new Set(prev.map(e => e.id));
    const curCargoIds = new Set(cur.map(e => e.id));
    const prevEmpMap = new Map(prev.map(e => [e.id, e]));

    const newEmps = cur.filter(e => !prevCargoIds.has(e.id));
    const leftEmps = prev.filter(e => !curCargoIds.has(e.id));
    
    // Incluimos nuevos ingresos en existingEmpChanges para ver su costo, marcando prevCosto=0
    const newEmpChanges: ExistingEmpChange[] = newEmps.map(e => ({
      emp: e,
      prevCosto: 0,
      curCosto: e.costoMesActual,
      delta: e.costoMesActual,
      tipo: 'NUEVO'
    }));

    // Incluimos salidas marcando curCosto=0
    const leftEmpChanges: ExistingEmpChange[] = leftEmps.map(e => ({
      emp: e,
      prevCosto: e.costoMesActual,
      curCosto: 0,
      delta: -e.costoMesActual,
      tipo: 'SALIDA'
    }));

    const existingEmpChanges: ExistingEmpChange[] = [
      ...newEmpChanges,
      ...leftEmpChanges,
      ...cur
        .filter(e => prevCargoIds.has(e.id))
        .map(e => {
          const p = prevEmpMap.get(e.id)!;
          return { emp: e, prevCosto: p.costoMesActual, curCosto: e.costoMesActual, delta: e.costoMesActual - p.costoMesActual, tipo: 'CONTINUA' as const };
        })
        .filter(c => Math.abs(c.delta) > 0.01)
    ].sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta));

    const curCosto = cur.reduce((s, e) => s + e.costoMesActual, 0);
    const prevCosto = prev.reduce((s, e) => s + e.costoMesActual, 0);
    const curHcEf = cur.reduce((s, e) => s + (e.agentesEfectivos || 0), 0);
    const prevHcEf = prev.reduce((s, e) => s + (e.agentesEfectivos || 0), 0);

    return {
      director, grupo, campaña, cargo,
      deltaCosto: curCosto - prevCosto,
      deltaHcEf: curHcEf - prevHcEf,
      curCosto, prevCosto, curHcEf, prevHcEf,
      curHc: cur.length, prevHc: prev.length,
      isNew: prev.length === 0 && cur.length > 0,
      isElim: cur.length === 0 && prev.length > 0,
      newEmps, leftEmps, existingEmpChanges,
    };
  });
}

interface ChangeGroup {
  director: string;
  grupos: { grupo: string; campañas: { campaña: string; cargos: CargoChange[] }[] }[];
  totalDelta: number;
}

function groupChanges(changes: CargoChange[]): ChangeGroup[] {
  const byDir: Record<string, Record<string, Record<string, CargoChange[]>>> = {};
  changes.forEach(c => {
    (byDir[c.director] ??= {});
    (byDir[c.director][c.grupo] ??= {});
    (byDir[c.director][c.grupo][c.campaña] ??= []).push(c);
  });
  return Object.entries(byDir).map(([director, grupos]) => ({
    director,
    grupos: Object.entries(grupos)
      .map(([grupo, campañas]) => ({
        grupo,
        campañas: Object.entries(campañas)
          .map(([campaña, cargos]) => ({ campaña, cargos: cargos.sort((a, b) => Math.abs(b.deltaCosto) - Math.abs(a.deltaCosto)) }))
          .filter(c => c.cargos.length > 0)
          .sort((a, b) => b.cargos.reduce((s, c) => s + Math.abs(c.deltaCosto), 0) - a.cargos.reduce((s, c) => s + Math.abs(c.deltaCosto), 0)),
      }))
      .filter(g => g.campañas.length > 0)
      .sort((a, b) => {
        const sa = a.campañas.flatMap(c => c.cargos).reduce((s, c) => s + Math.abs(c.deltaCosto), 0);
        const sb = b.campañas.flatMap(c => c.cargos).reduce((s, c) => s + Math.abs(c.deltaCosto), 0);
        return sb - sa;
      }),
    totalDelta: changes.filter(c => c.director === director).reduce((s, c) => s + c.deltaCosto, 0),
  })).sort((a, b) => Math.abs(b.totalDelta) - Math.abs(a.totalDelta));
}

// ─── Modal de Comparación Detallada por Empleado ─────────────────

function EmployeeDetailComparisonModal({ dni, empName, onClose }: { dni: string, empName: string, onClose: () => void }) {
  const { allData, headersP, curMonth, curYear, refMonth, refYear } = useContext(InsightsContext);
  const [isSummaryView, setIsSummaryView] = useState(false);
  
  const records = useMemo(() => {
    if (!dni || !allData) return [];
    const empRecords = allData.filter(e => e.id === dni || e.dni === dni);
    const refRecord = refMonth && refYear ? empRecords.find(e => e.mes === refMonth && e.año === refYear) : null;
    const curRecord = curMonth && curYear ? empRecords.find(e => e.mes === curMonth && e.año === curYear) : null;
    
    // Devolvemos el array solo con los registros que existan, priorizando el referencial y luego el actual
    return [refRecord, curRecord].filter(Boolean) as Employee[];
  }, [allData, dni, curMonth, curYear, refMonth, refYear]);

  const getStickyStyles = (idx: number, isSummary: boolean, isHeader: boolean = false) => {
    const baseZ = isHeader ? 50 : 30;
    if (isSummary) {
      if (idx === 0) return { position: 'sticky', left: 0, zIndex: baseZ, width: '120px', minWidth: '120px', maxWidth: '120px', boxShadow: idx === 1 ? '2px 0 4px rgba(0,0,0,0.08)' : undefined } as React.CSSProperties;
      if (idx === 1) return { position: 'sticky', left: '120px', zIndex: baseZ, width: '280px', minWidth: '280px', maxWidth: '280px', boxShadow: '2px 0 6px rgba(0,0,0,0.10)' } as React.CSSProperties;
    } else {
      if (idx === 0) return { position: 'sticky', left: 0, zIndex: baseZ, width: '80px', minWidth: '80px', maxWidth: '80px' } as React.CSSProperties;
      if (idx === 1) return { position: 'sticky', left: '80px', zIndex: baseZ, width: '100px', minWidth: '100px', maxWidth: '100px' } as React.CSSProperties;
      if (idx === 2) return { position: 'sticky', left: '180px', zIndex: baseZ, width: '100px', minWidth: '100px', maxWidth: '100px' } as React.CSSProperties;
      if (idx === 3) return { position: 'sticky', left: '280px', zIndex: baseZ, width: '80px', minWidth: '80px', maxWidth: '80px' } as React.CSSProperties;
      if (idx === 4) return { position: 'sticky', left: '360px', zIndex: baseZ, width: '320px', minWidth: '320px', maxWidth: '320px', boxShadow: '2px 0 6px rgba(0,0,0,0.10)' } as React.CSSProperties;
    }
    return {};
  };

  const formatValue = (val: any) => {
    if (typeof val === 'number') {
      return new Intl.NumberFormat('es-PE', { style: 'currency', currency: 'PEN' }).format(val);
    }
    return val || '—';
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[400] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-[95vw] overflow-hidden max-h-[90vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="bg-[#0a1f3c] px-5 py-4 flex items-center justify-between text-white shrink-0">
          <div>
            <p className="text-[10px] text-blue-300 uppercase font-bold tracking-widest">Comparativa Detallada</p>
            <h3 className="font-black text-sm uppercase">{empName}</h3>
          </div>
          <div className="flex items-center gap-4">
            <button
              onClick={() => setIsSummaryView(!isSummaryView)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-colors ${
                isSummaryView 
                  ? 'bg-white text-[#0a1f3c] shadow-sm' 
                  : 'bg-white/10 text-white hover:bg-white/20 border border-white/20'
              }`}
            >
              {isSummaryView ? 'Vista Completa' : 'Vista Resumida'}
            </button>
            <button onClick={onClose} className="hover:bg-white/20 p-1.5 rounded-lg transition-colors">
              <X size={18} />
            </button>
          </div>
        </div>
        <div className="p-4 flex-1 bg-gray-50 flex flex-col min-h-0">
          <div className="border border-gray-200 rounded-lg overflow-auto flex-1 shadow-sm relative">
            <table className="w-full text-xs whitespace-nowrap bg-white" style={{ borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%' }}>
              <thead className="bg-[#0a1f3c] text-white" style={{ position: 'sticky', top: 0, zIndex: 40 }}>
                {isSummaryView ? (
                  <tr>
                    <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 bg-[#0a1f3c]" style={getStickyStyles(0, true, true)}>MES / AÑO</th>
                    <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 bg-[#0a1f3c]" style={getStickyStyles(1, true, true)}>EMPLEADO</th>
                    <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">CARGO</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">SUELDO BASICO</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">COMISIONES</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">B. CUMPLIMIENTO</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">B. INCENTIVOS</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">B. NOCTURNO</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">SODEXO</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">VACACIONES</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">TOTAL ES</th>
                    <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">COSTO TOTAL</th>
                  </tr>
                ) : (
                  <tr>
                    {headersP.map((header, idx) => {
                      const isSticky = idx <= 4;
                      return (
                        <th 
                          key={idx} 
                          className={`py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 ${isSticky ? 'bg-[#0a1f3c]' : ''}`}
                          style={isSticky ? getStickyStyles(idx, false, true) : {}}
                        >
                          {header}
                        </th>
                      );
                    })}
                  </tr>
                )}
              </thead>
              <tbody className="divide-y divide-gray-100">
                {records.map((emp, idx) => {
                  if (isSummaryView) {
                    return (
                      <tr key={idx} className="hover:bg-blue-50 transition-colors group">
                        <td className="py-3 px-4 font-bold text-[#0a1f3c] border-r border-gray-100 bg-white group-hover:bg-blue-50" style={getStickyStyles(0, true)}>{emp.mes} {emp.año}</td>
                        <td className="py-3 px-4 border-r border-gray-100 bg-white group-hover:bg-blue-50 overflow-hidden text-ellipsis" style={getStickyStyles(1, true)}>{emp.nombre}</td>
                        <td className="py-3 px-4 border-r border-gray-100 text-xs text-gray-500">{emp.cargo}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.sueldoBasico)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.comisiones)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.bonoCumplimiento)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.bonoIncentivos)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.bonoNocturno)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.sodexo)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.vacaciones)}</td>
                        <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.totalES || 0)}</td>
                        <td className="py-3 px-4 text-right font-black text-[#0a1f3c] bg-blue-50/30 group-hover:bg-blue-100/50 border-r border-gray-100">{formatValue(emp.costoMesActual)}</td>
                      </tr>
                    );
                  } else {
                    return (
                      <tr key={idx} className="hover:bg-blue-50 transition-colors group">
                        {headersP.map((_, cellIdx) => {
                          const isSticky = cellIdx <= 4;
                          return (
                            <td 
                              key={cellIdx} 
                              className={`py-3 px-4 border-r border-gray-100 text-gray-600 ${isSticky ? 'bg-white group-hover:bg-blue-50 overflow-hidden text-ellipsis' : ''}`}
                              style={isSticky ? getStickyStyles(cellIdx, false) : {}}
                            >
                              {emp.rawData?.[cellIdx] || ''}
                            </td>
                          );
                        })}
                      </tr>
                    );
                  }
                })}
                {records.length === 0 && (
                  <tr>
                    <td colSpan={isSummaryView ? 12 : (headersP.length || 1)} className="py-8 text-center text-gray-400 font-bold italic">
                      No se encontraron registros en los meses seleccionados para este empleado.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
        <div className="p-4 border-t border-gray-100 bg-white flex justify-end shrink-0">
          <button 
            onClick={onClose}
            className="px-6 py-2 bg-[#0a1f3c] text-white font-bold rounded-xl text-sm hover:bg-[#112d42] transition-colors uppercase tracking-widest"
          >
            Cerrar Detalles
          </button>
        </div>
      </div>
    </div>
  );
}

// ─── Modal de detalle de variación en empleados existentes ─────────────────

function ExistingChangesModal({ cargoName, campaña, changes, onClose }: {
  cargoName: string; campaña: string;
  changes: ExistingEmpChange[]; onClose: () => void;
}) {
  const [selectedEmp, setSelectedEmp] = useState<{dni: string, nombre: string} | null>(null);

  const exportToExcel = () => {
    const wsData = changes.map(c => ({
      'Empleado': c.emp.nombre,
      'Tipo': c.tipo,
      'HC Ef.': c.emp.agentesEfectivos || 0,
      'Costo Ant.': c.prevCosto,
      'Costo Act.': c.curCosto,
      'Δ Costo': c.delta,
      'Δ %': c.prevCosto > 0 ? (c.delta / c.prevCosto) : (c.curCosto > 0 ? 1 : 0),
    }));

    const ws = XLSX.utils.json_to_sheet(wsData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Variaciones");
    XLSX.writeFile(wb, `Variaciones_${campaña}_${cargoName}.xlsx`);
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[300] flex items-center justify-center p-4" onClick={onClose}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-5xl overflow-hidden max-h-[85vh] flex flex-col" onClick={e => e.stopPropagation()}>
        <div className="bg-[#0a1f3c] px-5 py-4 flex items-center justify-between text-white shrink-0">
          <div>
            <p className="text-[10px] text-blue-300 uppercase font-bold tracking-widest">{campaña}</p>
            <h3 className="font-black text-sm uppercase">{cargoName} — Variación de costos por empleado</h3>
          </div>
          <button onClick={onClose} className="hover:bg-white/20 p-1.5 rounded-lg transition-colors">
            <X size={18} />
          </button>
        </div>
        <div className="p-4 overflow-y-auto flex-1 min-h-0">
          <div className="flex items-center justify-between mb-3">
            <p className="text-xs text-gray-500">
              Detalle de empleados en este cargo. Incluye tanto ingresos nuevos, salidas, y empleados existentes.
            </p>
            <button 
              onClick={exportToExcel}
              className="flex items-center gap-2 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white rounded-lg text-[11px] font-black uppercase transition-colors"
            >
              <Download size={14} /> Descargar XLSX
            </button>
          </div>
          <div className="overflow-x-auto border border-gray-200 rounded-lg">
            <table className="w-full text-xs whitespace-nowrap">
              <thead>
                <tr className="border-b-2 border-gray-100">
                  <th className="text-left py-2 px-2 font-black text-gray-500 uppercase text-[10px]">Empleado</th>
                  <th className="text-center py-2 px-2 font-black text-gray-500 uppercase text-[10px]">Tipo</th>
                  <th className="text-right py-2 px-2 font-black text-gray-500 uppercase text-[10px]">HC Ef.</th>
                  <th className="text-right py-2 px-2 font-black text-gray-500 uppercase text-[10px]">Costo Ant.</th>
                  <th className="text-right py-2 px-2 font-black text-gray-500 uppercase text-[10px]">Costo Act.</th>
                  <th className="text-right py-2 px-2 font-black text-gray-500 uppercase text-[10px]">Δ Costo</th>
                  <th className="text-right py-2 px-2 font-black text-gray-500 uppercase text-[10px]">Δ %</th>
                </tr>
              </thead>
              <tbody>
                {changes.map((c, i) => {
                  const pct = c.prevCosto > 0 ? (c.delta / c.prevCosto) * 100 : 0;
                  const isUp = c.delta > 0;
                  return (
                    <tr key={i} className="border-b border-gray-50 hover:bg-gray-50">
                      <td className="py-2 px-2 font-bold text-gray-700">
                        <button 
                          className="hover:text-[#0a1f3c] hover:underline transition-colors text-left font-bold"
                          onClick={() => setSelectedEmp({ dni: c.emp.dni || c.emp.id, nombre: c.emp.nombre })}
                        >
                          {c.emp.nombre}
                        </button>
                      </td>
                      <td className="py-2 px-2 text-center">
                        <span className={`text-[9px] px-1.5 py-0.5 rounded font-black ${
                          c.tipo === 'NUEVO' ? 'bg-blue-100 text-blue-700' :
                          c.tipo === 'SALIDA' ? 'bg-orange-100 text-orange-700' :
                          'bg-gray-100 text-gray-600'
                        }`}>
                          {c.tipo}
                        </span>
                      </td>
                      <td className="py-2 px-2 text-right text-gray-500">{fmtHc(c.emp.agentesEfectivos || 0)}</td>
                      <td className="py-2 px-2 text-right text-gray-500">{fmtC(c.prevCosto)}</td>
                      <td className="py-2 px-2 text-right font-bold text-gray-800">{fmtC(c.curCosto)}</td>
                      <td className={`py-2 px-2 text-right font-black ${isUp ? 'text-red-600' : c.delta < 0 ? 'text-sky-600' : 'text-gray-500'}`}>
                        {isUp ? '+' : ''}{fmtC(c.delta)}
                      </td>
                      <td className={`py-2 px-2 text-right font-black ${isUp ? 'text-red-600' : c.delta < 0 ? 'text-sky-600' : 'text-gray-500'}`}>
                        {isUp ? '+' : ''}{pct.toFixed(1)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
              <tfoot>
                <tr className="border-t-2 border-gray-200 bg-gray-50">
                  <td colSpan={2} className="py-2 px-2 font-black text-gray-700 uppercase text-[10px]">Total</td>
                  <td className="py-2 px-2 text-right font-black text-gray-600">
                    {fmtHc(changes.reduce((s, c) => s + (c.emp.agentesEfectivos || 0), 0))}
                  </td>
                  <td className="py-2 px-2 text-right font-black text-gray-500">
                    {fmtC(changes.reduce((s, c) => s + c.prevCosto, 0))}
                  </td>
                  <td className="py-2 px-2 text-right font-black text-gray-800">
                    {fmtC(changes.reduce((s, c) => s + c.curCosto, 0))}
                  </td>
                  <td className={`py-2 px-2 text-right font-black ${changes.reduce((s, c) => s + c.delta, 0) >= 0 ? 'text-red-600' : 'text-sky-600'}`}>
                    {(() => { const t = changes.reduce((s, c) => s + c.delta, 0); return `${t >= 0 ? '+' : ''}${fmtC(t)}`; })()}
                  </td>
                  <td></td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>
        <div className="px-4 pb-4 flex justify-end">
          <button onClick={onClose} className="px-5 py-2 bg-[#0a1f3c] text-white rounded-lg font-black text-xs uppercase hover:bg-[#061428] transition-colors">
            Cerrar
          </button>
        </div>
      </div>

      {selectedEmp && (
        <EmployeeDetailComparisonModal 
          dni={selectedEmp.dni} 
          empName={selectedEmp.nombre} 
          onClose={() => setSelectedEmp(null)} 
        />
      )}
    </div>
  );
}

// ─── Cargo card ────────────────────────────────────────────────────────────

function CargoChangeCard({ change, mode }: { change: CargoChange; mode: 'incremento' | 'reduccion' }) {
  const [open, setOpen] = useState(false);
  const [detailModal, setDetailModal] = useState(false);

  const hasPersonnelChange = change.newEmps.length > 0 || change.leftEmps.length > 0;
  const hasExistingChanges = change.existingEmpChanges.length > 0;

  // Cálculo de relación Costo vs HC compactado para el header
  let compactRelMsg = null;
  let compactRelCls = '';
  if (change.prevCosto > 0 && change.prevHcEf > 0) {
    const pctCost = (change.deltaCosto / change.prevCosto) * 100;
    const pctHcEf = (change.deltaHcEf / change.prevHcEf) * 100;
    if (Math.abs(pctCost) > 0.5 || Math.abs(pctHcEf) > 0.5) {
      const sameDir = (pctCost > 0.5) === (pctHcEf > 0.5);
      const diff = pctCost - pctHcEf;
      if (!sameDir && (Math.abs(pctCost) > 2 || Math.abs(pctHcEf) > 2)) {
        compactRelCls = 'text-red-600 bg-red-50 border-red-200';
        compactRelMsg = `Alerta: Costo ${pctCost>0?'+':''}${pctCost.toFixed(1)}% vs HC ${pctHcEf>0?'+':''}${pctHcEf.toFixed(1)}%`;
      } else if (Math.abs(diff) <= 10) {
        compactRelCls = 'text-gray-500 bg-gray-50 border-gray-200';
        compactRelMsg = `En línea: Costo ${pctCost>0?'+':''}${pctCost.toFixed(1)}% / HC ${pctHcEf>0?'+':''}${pctHcEf.toFixed(1)}%`;
      } else {
        compactRelCls = 'text-amber-700 bg-amber-50 border-amber-200';
        compactRelMsg = `Revisar: Costo ${pctCost>0?'+':''}${pctCost.toFixed(1)}% vs HC ${pctHcEf>0?'+':''}${pctHcEf.toFixed(1)}%`;
      }
    }
  }

  return (
    <>
      {detailModal && (
        <ExistingChangesModal
          cargoName={change.cargo}
          campaña={change.campaña}
          changes={change.existingEmpChanges}
          onClose={() => setDetailModal(false)}
        />
      )}

      <div className="border border-gray-100 rounded-lg overflow-hidden">
        <button
          className="w-full text-left px-3 py-2 flex items-center justify-between hover:bg-gray-50 transition-colors"
          onClick={() => setOpen(!open)}
        >
          <div className="flex items-center gap-2 w-1/2 shrink-0 pr-2">
            {open ? <ChevronDown size={12} className="text-gray-400 shrink-0" /> : <ChevronRight size={12} className="text-gray-400 shrink-0" />}
            <span className="text-xs font-bold text-gray-700 truncate">{change.cargo}</span>
            {change.isNew && <span className="text-[9px] bg-blue-100 text-blue-700 px-1.5 py-0.5 rounded font-black shrink-0">CARGO NUEVO</span>}
            {change.isElim && <span className="text-[9px] bg-orange-100 text-orange-700 px-1.5 py-0.5 rounded font-black shrink-0">ELIMINADO</span>}
            {change.newEmps.length > 0 && !change.isNew && (
              <span className="text-[9px] bg-blue-50 text-blue-600 px-1.5 py-0.5 rounded font-bold shrink-0">
                +{change.newEmps.length} ingreso{change.newEmps.length > 1 ? 's' : ''}
              </span>
            )}
            {change.leftEmps.length > 0 && !change.isElim && (
              <span className="text-[9px] bg-orange-50 text-orange-600 px-1.5 py-0.5 rounded font-bold shrink-0">
                -{change.leftEmps.length} salida{change.leftEmps.length > 1 ? 's' : ''}
              </span>
            )}
          </div>
          
          <div className="flex-1 flex justify-center min-w-0 px-2">
            {compactRelMsg && (
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded border ${compactRelCls} truncate max-w-full`} title={compactRelMsg}>
                {compactRelMsg}
              </span>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 shrink-0 ml-2 w-1/3">
            <div className="text-right w-16">
              <p className="text-[9px] text-gray-400">HC Ef.</p>
              <p className={`text-xs font-black ${change.deltaHcEf > 0 ? 'text-red-600' : change.deltaHcEf < 0 ? 'text-sky-600' : 'text-gray-400'}`}>
                {change.deltaHcEf > 0 ? '+' : ''}{fmtHc(change.deltaHcEf)}
              </p>
            </div>
            <div className="text-right w-24">
              <p className="text-[9px] text-gray-400">Δ Costo</p>
              <p className={`text-xs font-black ${change.deltaCosto > 0 ? 'text-red-600' : change.deltaCosto < 0 ? 'text-sky-600' : 'text-gray-400'}`}>
                {change.deltaCosto > 0 ? '+' : ''}{fmtC(change.deltaCosto)}
              </p>
            </div>
          </div>
        </button>

        {open && (
          <div className="px-5 pb-3 pt-2 border-t border-gray-100 bg-gray-50/60 space-y-2">
            {/* Relación HC Ef. vs Costo */}
            <div className="pt-1">
              <CostHcRelationshipPill
                curCosto={change.curCosto}
                refCosto={change.prevCosto}
                curHcEf={change.curHcEf}
                refHcEf={change.prevHcEf}
                curLabel="Actual"
                refLabel="Anterior"
              />
            </div>
            {/* Resumen de cifras */}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
              <span>Costo ant.: <strong className="text-gray-700">{fmtC(change.prevCosto)}</strong></span>
              <span>→ Costo act.: <strong className="text-gray-700">{fmtC(change.curCosto)}</strong></span>
              <span>HC Ef. ant.: <strong>{fmtHc(change.prevHcEf)}</strong></span>
              <span>→ HC Ef. act.: <strong>{fmtHc(change.curHcEf)}</strong></span>
              <span>HC ant.: <strong>{change.prevHc}</strong></span>
              <span>→ HC act.: <strong>{change.curHc}</strong></span>
            </div>

            {/* Nuevos ingresos en este cargo */}
            {change.newEmps.length > 0 && (
              <div>
                <p className="text-[9px] font-black text-blue-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <UserPlus size={10} /> Nuevos en este cargo ({change.newEmps.length})
                  {change.newEmps.some(e => {
                    // verificar si viene de otro cargo (estaba en prevEmps globalmente)
                    return false; // la info de traslado requeriría pasar contexto adicional
                  }) && <span className="text-[9px] text-blue-400 normal-case font-normal">(puede incluir traslados internos)</span>}
                </p>
                <div className="flex flex-wrap gap-1">
                  {change.newEmps.map((e, i) => (
                    <span key={i} className="text-[10px] bg-blue-50 text-blue-700 border border-blue-100 px-2 py-0.5 rounded-full">
                      {e.nombre} <span className="opacity-60">({fmtHc(e.agentesEfectivos || 0)} HC Ef.)</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Salidas de este cargo */}
            {change.leftEmps.length > 0 && (
              <div>
                <p className="text-[9px] font-black text-orange-600 uppercase tracking-wider mb-1 flex items-center gap-1">
                  <UserMinus size={10} /> Salidas de este cargo ({change.leftEmps.length})
                </p>
                <div className="flex flex-wrap gap-1">
                  {change.leftEmps.map((e, i) => (
                    <span key={i} className="text-[10px] bg-orange-50 text-orange-700 border border-orange-100 px-2 py-0.5 rounded-full">
                      {e.nombre} <span className="opacity-60">({fmtHc(e.agentesEfectivos || 0)} HC Ef.)</span>
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Variación en empleados existentes → clickeable */}
            {!hasPersonnelChange && hasExistingChanges && (
              <button
                onClick={() => setDetailModal(true)}
                className="w-full text-left text-[11px] text-gray-500 italic hover:text-[#0a1f3c] hover:bg-blue-50 px-2 py-1.5 rounded border border-dashed border-gray-200 hover:border-blue-300 transition-all flex items-center gap-2"
              >
                <Search size={11} className="shrink-0 text-blue-400" />
                Variación en costos de empleados existentes — clic para ver detalle por persona
              </button>
            )}

            {/* Si hay personal nuevo Y también hay existentes con variación */}
            {hasPersonnelChange && hasExistingChanges && (
              <button
                onClick={() => setDetailModal(true)}
                className="w-full text-left text-[11px] text-gray-500 italic hover:text-[#0a1f3c] hover:bg-blue-50 px-2 py-1.5 rounded border border-dashed border-gray-200 hover:border-blue-300 transition-all flex items-center gap-2 mt-2"
              >
                <Search size={11} className="shrink-0 text-blue-400" />
                Ver detalle de costos por empleado ({change.existingEmpChanges.length} registros)
              </button>
            )}
          </div>
        )}
      </div>
    </>
  );
}

// ─── Director section ──────────────────────────────────────────────────────

function DirectorChangeSection({ group, mode }: { group: ChangeGroup; mode: 'incremento' | 'reduccion' }) {
  const [open, setOpen] = useState(false);
  const [openGrupos, setOpenGrupos] = useState<Set<string>>(new Set());
  const [openCamp, setOpenCamp] = useState<Set<string>>(new Set());

  const toggle = (s: Set<string>, v: string) => { const ns = new Set(s); ns.has(v) ? ns.delete(v) : ns.add(v); return ns; };

  const isInc = mode === 'incremento';
  const borderCls = isInc ? 'border-red-200' : 'border-sky-200';
  const headerCls = isInc ? 'bg-red-50' : 'bg-sky-50';
  const textCls = isInc ? 'text-red-700' : 'text-sky-700';
  const totalCargos = group.grupos.flatMap(g => g.campañas.flatMap(c => c.cargos)).length;

  return (
    <div className={`border-2 ${borderCls} rounded-xl overflow-hidden`}>
      <button
        className={`w-full text-left px-4 py-3 ${headerCls} flex items-center justify-between`}
        onClick={() => setOpen(!open)}
      >
        <div className="flex items-center gap-2">
          {open ? <ChevronDown size={15} className={textCls} /> : <ChevronRight size={15} className={textCls} />}
          <span className={`text-sm font-black ${textCls} uppercase`}>{group.director}</span>
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold ${isInc ? 'bg-red-100 text-red-600' : 'bg-sky-100 text-sky-600'}`}>
            {totalCargos} cargo{totalCargos !== 1 ? 's' : ''}
          </span>
        </div>
        <span className={`text-sm font-black ${textCls}`}>
          {group.totalDelta >= 0 ? '+' : ''}{fmtC(group.totalDelta)}
        </span>
      </button>

      {open && (
        <div className="p-3 space-y-2">
          {group.grupos.map(g => {
            const gTotal = g.campañas.flatMap(c => c.cargos).reduce((s, c) => s + c.deltaCosto, 0);
            return (
              <div key={g.grupo} className="border border-gray-100 rounded-lg overflow-hidden">
                <button
                  className="w-full text-left px-3 py-2 bg-gray-50 flex items-center justify-between"
                  onClick={() => setOpenGrupos(prev => toggle(prev, g.grupo))}
                >
                  <div className="flex items-center gap-2">
                    {openGrupos.has(g.grupo) ? <ChevronDown size={12} className="text-gray-500" /> : <ChevronRight size={12} className="text-gray-500" />}
                    <span className="text-xs font-black text-gray-600 uppercase">{g.grupo}</span>
                  </div>
                  <span className={`text-xs font-black ${gTotal > 0 ? 'text-red-600' : 'text-sky-600'}`}>
                    {gTotal > 0 ? '+' : ''}{fmtC(gTotal)}
                  </span>
                </button>
                {openGrupos.has(g.grupo) && (
                  <div className="p-2 space-y-1.5">
                    {g.campañas.map(camp => {
                      const cKey = `${g.grupo}|${camp.campaña}`;
                      const cTotal = camp.cargos.reduce((s, c) => s + c.deltaCosto, 0);
                      return (
                        <div key={camp.campaña}>
                          <button
                            className="w-full text-left px-3 py-1.5 flex items-center justify-between hover:bg-gray-50 rounded"
                            onClick={() => setOpenCamp(prev => toggle(prev, cKey))}
                          >
                            <div className="flex items-center gap-2">
                              {openCamp.has(cKey) ? <ChevronDown size={11} className="text-gray-400" /> : <ChevronRight size={11} className="text-gray-400" />}
                              <span className="text-xs text-gray-500 font-semibold">{camp.campaña}</span>
                            </div>
                            <span className={`text-xs font-bold ${cTotal > 0 ? 'text-red-600' : 'text-sky-600'}`}>
                              {cTotal > 0 ? '+' : ''}{fmtC(cTotal)}
                            </span>
                          </button>
                          {openCamp.has(cKey) && (
                            <div className="pl-4 space-y-1.5 mt-1">
                              {camp.cargos.map((c, i) => <CargoChangeCard key={i} change={c} mode={mode} />)}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── Main component ────────────────────────────────────────────────────────

export const InsightsPlanillaDashboard: React.FC<Props> = ({
  allData, selectedMonths, selectedYears, selectedDirectors, selectedCampaigns, selectedStatuses, headersP
}) => {
  const [compMode, setCompMode] = useState<ComparisonMode>('prev_month');

  const filteredHistorical = useMemo(() =>
    allData.filter(e => {
      const matchDir = selectedDirectors.length === 0 || selectedDirectors.includes(e.director);
      const matchCamp = selectedCampaigns.length === 0 || selectedCampaigns.includes(e.campaña);
      const matchStatus = selectedStatuses.length === 0 || selectedStatuses.includes(e.estado);
      return matchDir && matchCamp && matchStatus;
    }),
    [allData, selectedDirectors, selectedCampaigns, selectedStatuses]
  );

  const selectedMonth = selectedMonths[0] || '';
  const selectedYear = selectedYears[0] || '';

  const curData = useMemo(() =>
    filteredHistorical.filter(e => e.mes === selectedMonth && e.año === selectedYear),
    [filteredHistorical, selectedMonth, selectedYear]
  );

  const sortedPeriods = useMemo(() => {
    const set = new Set(filteredHistorical.map(e => `${e.mes}|${e.año}`));
    return Array.from(set)
      .map(k => { const [mes, año] = k.split('|'); return { mes, año, key: periodSortKey(mes, año) }; })
      .sort((a, b) => a.key.localeCompare(b.key));
  }, [filteredHistorical]);

  const prevPeriod = useMemo(() => {
    if (!selectedMonth || !selectedYear) return null;
    const idx = MONTHS_ORDER.indexOf(selectedMonth);
    if (idx === 0) return { mes: 'DICIEMBRE', año: String(Number(selectedYear) - 1) };
    return { mes: MONTHS_ORDER[idx - 1], año: selectedYear };
  }, [selectedMonth, selectedYear]);

  const { refMetrics, refLabel, hasRef } = useMemo(() => {
    const curKey = periodSortKey(selectedMonth, selectedYear);
    const prevPeriods = sortedPeriods.filter(p => p.key < curKey);

    if (compMode === 'prev_month') {
      if (!prevPeriod) return { refMetrics: null, refLabel: '—', hasRef: false };
      const prevData = filteredHistorical.filter(e => e.mes === prevPeriod.mes && e.año === prevPeriod.año);
      if (prevData.length === 0) return { refMetrics: null, refLabel: '—', hasRef: false };
      const label = `${prevPeriod.mes.charAt(0)}${prevPeriod.mes.slice(1).toLowerCase()} ${prevPeriod.año}`;
      return { refMetrics: computeMetrics(prevData), refLabel: label, hasRef: true };
    }

    const refList = compMode === 'last_6m' ? prevPeriods.slice(-6) : prevPeriods;
    if (refList.length === 0) return { refMetrics: null, refLabel: '—', hasRef: false };
    const metricsArr = refList.map(p => computeMetrics(filteredHistorical.filter(e => e.mes === p.mes && e.año === p.año)));
    const lbl = compMode === 'last_6m'
      ? `Prom. últimos ${refList.length} mes${refList.length > 1 ? 'es' : ''}`
      : `Prom. histórico (${refList.length} mes${refList.length > 1 ? 'es' : ''})`;
    return { refMetrics: avgOfMetrics(metricsArr), refLabel: lbl, hasRef: true };
  }, [compMode, filteredHistorical, sortedPeriods, selectedMonth, selectedYear, prevPeriod]);

  const curMetrics = useMemo(() => computeMetrics(curData), [curData]);

  const { incrementos, reducciones } = useMemo(() => {
    if (compMode !== 'prev_month' || !prevPeriod) return { incrementos: [], reducciones: [] };
    const prevData = filteredHistorical.filter(e => e.mes === prevPeriod.mes && e.año === prevPeriod.año);
    const all = buildCargoDeltas(curData, prevData);
    const significant = all.filter(isSignificant);
    return {
      incrementos: significant.filter(c => c.deltaCosto > 0 || c.isNew).sort((a, b) => b.deltaCosto - a.deltaCosto),
      reducciones: significant.filter(c => c.deltaCosto < 0 || c.isElim).sort((a, b) => a.deltaCosto - b.deltaCosto),
    };
  }, [compMode, curData, filteredHistorical, prevPeriod]);

  const incrementoGroups = useMemo(() => groupChanges(incrementos), [incrementos]);
  const reduccionGroups = useMemo(() => groupChanges(reducciones), [reducciones]);

  const curLabel = selectedMonth && selectedYear
    ? `${selectedMonth.charAt(0)}${selectedMonth.slice(1).toLowerCase()} ${selectedYear}`
    : '—';

  const hasCurData = curData.length > 0;
  const totalDelta = hasRef && refMetrics ? curMetrics.totalCosto - refMetrics.totalCosto : 0;
  const totalDeltaPct = hasRef && refMetrics && refMetrics.totalCosto > 0 ? (totalDelta / refMetrics.totalCosto) * 100 : 0;

  const directorDeltas = useMemo(() => {
    if (!refMetrics) return [];
    const allDirs = new Set([...Object.keys(curMetrics.byDirector), ...Object.keys(refMetrics.byDirector)]);
    return Array.from(allDirs).map(d => ({
      director: d,
      curCosto: curMetrics.byDirector[d]?.costo ?? 0,
      refCosto: refMetrics.byDirector[d]?.costo ?? 0,
      curHcEf: curMetrics.byDirector[d]?.hcEf ?? 0,
      refHcEf: refMetrics.byDirector[d]?.hcEf ?? 0,
      deltaCosto: (curMetrics.byDirector[d]?.costo ?? 0) - (refMetrics.byDirector[d]?.costo ?? 0),
    })).sort((a, b) => b.deltaCosto - a.deltaCosto);
  }, [curMetrics, refMetrics]);

  const totalIncremento = incrementos.reduce((s, c) => s + c.deltaCosto, 0);
  const totalReduccion = reducciones.reduce((s, c) => s + c.deltaCosto, 0);

  return (
    <InsightsContext.Provider value={{ allData, headersP: headersP || [], curMonth: selectedMonth, curYear: selectedYear, refMonth: prevPeriod?.mes, refYear: prevPeriod?.año }}>
      <div className="flex flex-col gap-5 max-w-6xl mx-auto py-2">

        {/* ── Header ── */}
        <div className="bg-[#0a1f3c] text-white rounded-xl px-5 py-4 shadow">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black uppercase tracking-wide">INSIGHTS DE PLANILLA</h2>
            <p className="text-xs text-blue-200 mt-1">
              Análisis narrativo de variaciones. Se actualiza con los filtros activos.
            </p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className="flex rounded-xl overflow-hidden border border-white/20 text-[10px] font-black uppercase">
              {(['prev_month', 'last_6m', 'historical'] as ComparisonMode[]).map(mode => (
                <button
                  key={mode}
                  onClick={() => setCompMode(mode)}
                  className={`px-3 py-2 transition-colors ${compMode === mode ? 'bg-white text-[#0a1f3c]' : 'text-blue-200 hover:bg-white/10'}`}
                >
                  {mode === 'prev_month' ? 'Mes Anterior' : mode === 'last_6m' ? 'Últ. 6 Meses' : 'Histórico'}
                </button>
              ))}
            </div>
            <div className="bg-white/10 rounded-lg px-3 py-1.5 text-center">
              <p className="text-[10px] text-blue-300 uppercase font-bold">
                {curLabel} vs {hasRef ? refLabel : 'sin referencia'}
              </p>
            </div>
          </div>
        </div>
      </div>

      {!hasCurData && (
        <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-700">
          <AlertTriangle size={18} className="shrink-0" />
          <p>No hay datos para el período seleccionado. Verifica los filtros de mes y año.</p>
        </div>
      )}

      {hasCurData && (
        <>
          {/* ── Resumen Narrativo ── */}
          {hasRef && refMetrics && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
              <h3 className="text-sm font-black text-gray-700 mb-3 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#0a1f3c]" />
                RESUMEN NARRATIVO — {curLabel} vs {refLabel}
              </h3>
              <div className="flex flex-col gap-2">
                {/* Planilla y HC: neutrales individualmente */}
                <NarrativePill label="Costo total de planilla" cur={curMetrics.totalCosto} ref={refMetrics.totalCosto} format="currency" neutral curLabel={curLabel} refLabel={refLabel} />
                <NarrativePill label="HC Efectivo (equivalente mes completo)" cur={curMetrics.hcEfectivo} ref={refMetrics.hcEfectivo} format="hc" neutral curLabel={curLabel} refLabel={refLabel} />
                {/* Análisis de relación entre ambos — aquí sí hay color y alerta */}
                <CostHcRelationshipPill
                  curCosto={curMetrics.totalCosto} refCosto={refMetrics.totalCosto}
                  curHcEf={curMetrics.hcEfectivo} refHcEf={refMetrics.hcEfectivo}
                  curLabel={curLabel} refLabel={refLabel}
                />
                <NarrativePill label="Headcount contratado" cur={curMetrics.headcount} ref={refMetrics.headcount} format="number" neutral curLabel={curLabel} refLabel={refLabel} />
                {/* Costo per cápita: menor es mejor, sí tiene dirección */}
                <NarrativePill label="Costo per cápita (por HC Efectivo)" cur={curMetrics.costPerCap} ref={refMetrics.costPerCap} format="currency" invert curLabel={curLabel} refLabel={refLabel} />
              </div>
            </div>
          )}

          {/* ── KPI Cards ── */}
          <div>
            <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-3">MÉTRICAS COMPARATIVAS</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <KpiCard title="Costo Total Planilla" sub="Suma costoMesActual" cur={curMetrics.totalCosto} ref={refMetrics?.totalCosto ?? 0} format="currency" curLabel={curLabel} refLabel={refLabel} />
              <KpiCard title="HC Efectivo" sub="Suma agentesEfectivos" cur={curMetrics.hcEfectivo} ref={refMetrics?.hcEfectivo ?? 0} format="hc" curLabel={curLabel} refLabel={refLabel} />
              <KpiCard title="Headcount" sub="Colaboradores en planilla" cur={curMetrics.headcount} ref={refMetrics?.headcount ?? 0} format="number" curLabel={curLabel} refLabel={refLabel} />
              <KpiCard title="Costo per Cápita" sub="Costo / HC Efectivo" cur={curMetrics.costPerCap} ref={refMetrics?.costPerCap ?? 0} format="currency" invert curLabel={curLabel} refLabel={refLabel} />
            </div>
          </div>

          {/* ── Por Director ── */}
          {directorDeltas.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4">
              <h3 className="text-xs font-black text-gray-500 uppercase tracking-widest mb-3">
                ANÁLISIS POR DIRECTOR — Contribución a la variación
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b-2 border-gray-100">
                      <th className="text-left py-2 px-2 font-black text-gray-500 text-[10px] uppercase">Director</th>
                      <th className="text-right py-2 px-2 font-black text-gray-500 text-[10px] uppercase">Costo Ref.</th>
                      <th className="text-right py-2 px-2 font-black text-gray-500 text-[10px] uppercase">Costo Actual</th>
                      <th className="text-right py-2 px-2 font-black text-gray-500 text-[10px] uppercase">Δ Costo</th>
                      <th className="text-right py-2 px-2 font-black text-gray-500 text-[10px] uppercase">HC Ef. Act.</th>
                      <th className="text-right py-2 px-2 font-black text-gray-500 text-[10px] uppercase">% Contribución</th>
                    </tr>
                  </thead>
                  <tbody>
                    {directorDeltas.map(d => {
                      const contrib = totalDelta !== 0 ? (d.deltaCosto / Math.abs(totalDelta)) * 100 : 0;
                      const isInc = d.deltaCosto > 0;
                      const isNeutral = Math.abs(d.deltaCosto) < 1;
                      return (
                        <tr key={d.director} className="border-b border-gray-50 hover:bg-gray-50 transition-colors">
                          <td className="py-2 px-2 font-bold text-gray-700">{d.director}</td>
                          <td className="py-2 px-2 text-right text-gray-500">{hasRef ? fmtC(d.refCosto) : '—'}</td>
                          <td className="py-2 px-2 text-right font-bold text-gray-800">{fmtC(d.curCosto)}</td>
                          <td className={`py-2 px-2 text-right font-black ${isNeutral ? 'text-gray-400' : isInc ? 'text-red-600' : 'text-sky-600'}`}>
                            {d.deltaCosto >= 0 ? '+' : ''}{fmtC(d.deltaCosto)}
                          </td>
                          <td className="py-2 px-2 text-right text-gray-600">{fmtHc(d.curHcEf)}</td>
                          <td className={`py-2 px-2 text-right font-black ${isNeutral ? 'text-gray-400' : isInc ? 'text-red-600' : 'text-sky-600'}`}>
                            {isNeutral ? '—' : `${contrib >= 0 ? '+' : ''}${contrib.toFixed(1)}%`}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-gray-300 bg-gray-50">
                      <td className="py-2 px-2 font-black text-gray-800 text-[11px] uppercase">TOTAL</td>
                      <td className="py-2 px-2 text-right font-black text-gray-500">{hasRef && refMetrics ? fmtC(refMetrics.totalCosto) : '—'}</td>
                      <td className="py-2 px-2 text-right font-black text-gray-800">{fmtC(curMetrics.totalCosto)}</td>
                      <td className={`py-2 px-2 text-right font-black ${totalDelta >= 0 ? 'text-red-600' : 'text-sky-600'}`}>
                        {totalDelta >= 0 ? '+' : ''}{fmtC(totalDelta)}{' '}
                        <span className="text-[10px]">({totalDeltaPct >= 0 ? '+' : ''}{totalDeltaPct.toFixed(1)}%)</span>
                      </td>
                      <td className="py-2 px-2 text-right font-black text-gray-800">{fmtHc(curMetrics.hcEfectivo)}</td>
                      <td className="py-2 px-2"></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>
          )}

          {/* ── Incrementos / Reducciones (solo modo prev_month) ── */}
          {compMode === 'prev_month' && (
            <>
              {/* INCREMENTOS */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <AlertTriangle size={16} className="text-red-500 shrink-0" />
                  <h3 className="text-sm font-black text-red-700 uppercase tracking-wide">
                    INCREMENTOS — Lo que aumentó el costo de planilla
                  </h3>
                  <div className="flex-1 h-px bg-red-100" />
                  <span className="text-sm font-black text-red-600 shrink-0">+{fmtC(totalIncremento)}</span>
                </div>
                {incrementoGroups.length === 0 ? (
                  <div className="flex items-center gap-2 p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500">
                    <CheckCircle size={16} className="text-sky-500 shrink-0" />
                    No se detectaron incrementos significativos (umbral: S/ {COSTO_THRESHOLD.toLocaleString()} o movimiento de personal).
                  </div>
                ) : (
                  <div className="space-y-3">
                    {incrementoGroups.map((g, i) => <DirectorChangeSection key={i} group={g} mode="incremento" />)}
                  </div>
                )}
              </div>

              {/* REDUCCIONES */}
              <div>
                <div className="flex items-center gap-3 mb-3">
                  <CheckCircle size={16} className="text-sky-500 shrink-0" />
                  <h3 className="text-sm font-black text-sky-700 uppercase tracking-wide">
                    REDUCCIONES — Lo que redujo el costo de planilla
                  </h3>
                  <div className="flex-1 h-px bg-sky-100" />
                  <span className="text-sm font-black text-sky-600 shrink-0">{fmtC(totalReduccion)}</span>
                </div>
                {reduccionGroups.length === 0 ? (
                  <div className="flex items-center gap-2 p-4 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-500">
                    <Info size={16} className="text-blue-400 shrink-0" />
                    No se detectaron reducciones significativas vs el mes anterior.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {reduccionGroups.map((g, i) => <DirectorChangeSection key={i} group={g} mode="reduccion" />)}
                  </div>
                )}
              </div>
            </>
          )}

          {/* ── Info footer ── */}
          <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-600">
            <Info size={14} className="shrink-0 mt-0.5" />
            <p>
              <strong>HC Efectivo</strong> = suma de <em>agentesEfectivos</em> (fracción del mes trabajado).
              Solo se muestran variaciones de costo ≥ S/ {COSTO_THRESHOLD.toLocaleString()} y ≥ {PCT_THRESHOLD}%, o con movimiento de personal.
              Los Incrementos/Reducciones están disponibles solo en modo <strong>Mes Anterior</strong>.
            </p>
          </div>
        </>
      )}
      </div>
    </InsightsContext.Provider>
  );
};