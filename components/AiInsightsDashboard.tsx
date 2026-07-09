import React, { useMemo, useState, useEffect } from 'react';
import { Employee, Settlement, UserRole } from '../types';
import {
  Sparkles, TrendingUp, TrendingDown, AlertTriangle, CheckCircle2,
  Users, DollarSign, Activity, Lightbulb, Target, ArrowRight, Cpu,
} from 'lucide-react';

interface AiInsightsDashboardProps {
  data: Employee[];          // periodo seleccionado (mes/año)
  allData: Employee[];       // universo accesible al usuario
  settlements: Settlement[];
  selectedMonths: string[];
  selectedYears: string[];
  role: UserRole;
}

type Severity = 'positive' | 'warning' | 'critical' | 'info';

interface Insight {
  id: string;
  severity: Severity;
  icon: React.ReactNode;
  title: string;
  finding: string;
  recommendation: string;
  metric: string;
  confidence: number;
  tag: string;
}

const MONTH_ORDER = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const fmtMoney = (n: number) => `S/ ${Math.round(n).toLocaleString('es-PE')}`;
const fmtPct = (n: number) => `${n.toFixed(1)}%`;

const sevStyle: Record<Severity, { ring: string; chip: string; label: string; bar: string }> = {
  positive: { ring: 'border-sky-200', chip: 'bg-sky-50 text-sky-700', label: 'Oportunidad', bar: 'bg-sky-500' },
  warning:  { ring: 'border-amber-200',   chip: 'bg-amber-50 text-amber-700',    label: 'Atención',     bar: 'bg-amber-500' },
  critical: { ring: 'border-red-200',     chip: 'bg-red-50 text-red-700',        label: 'Riesgo alto',  bar: 'bg-red-500' },
  info:     { ring: 'border-cyan-200',    chip: 'bg-cyan-50 text-cyan-700',      label: 'Contexto',     bar: 'bg-cyan-500' },
};

export const AiInsightsDashboard: React.FC<AiInsightsDashboardProps> = ({ data, allData, settlements, selectedMonths, selectedYears, role }) => {
  const [thinking, setThinking] = useState(true);
  useEffect(() => {
    setThinking(true);
    const t = setTimeout(() => setThinking(false), 900);
    return () => clearTimeout(t);
  }, [selectedMonths, selectedYears, data.length]);

  const curMonth = selectedMonths[0] || '';
  const curYear = selectedYears[0] || '';

  const analysis = useMemo(() => {
    const activos = data.filter(e => e.estado === 'Activo');
    const headcount = activos.length;
    const totalCost = data.reduce((s, e) => s + (e.costoMesActual || 0), 0);
    const avgCost = headcount ? totalCost / headcount : 0;

    // Periodo anterior
    const mIdx = MONTH_ORDER.indexOf(curMonth);
    let prevMonth = '', prevYear = curYear;
    if (mIdx > 0) prevMonth = MONTH_ORDER[mIdx - 1];
    else if (mIdx === 0) { prevMonth = 'DICIEMBRE'; prevYear = String(Number(curYear) - 1); }

    const prevData = allData.filter(e => e.mes === prevMonth && e.año === prevYear);
    const prevHeadcount = prevData.filter(e => e.estado === 'Activo').length;
    const prevCost = prevData.reduce((s, e) => s + (e.costoMesActual || 0), 0);

    const costDelta = prevCost ? ((totalCost - prevCost) / prevCost) * 100 : 0;
    const hcDelta = prevHeadcount ? ((headcount - prevHeadcount) / prevHeadcount) * 100 : 0;

    // Rotación
    const bajas = data.filter(e => e.bajasRotacion === 'BAJA').length;
    const rotation = data.length ? (bajas / data.length) * 100 : 0;

    // Absentismo
    const totalInas = data.reduce((s, e) => s + (e.inasistencias || 0), 0);
    const absRate = headcount ? totalInas / headcount : 0;

    // Concentración por campaña
    const byCamp: Record<string, number> = {};
    data.forEach(e => { byCamp[e.campaña] = (byCamp[e.campaña] || 0) + (e.costoMesActual || 0); });
    const campsSorted = Object.entries(byCamp).sort((a, b) => b[1] - a[1]);
    const topCamp = campsSorted[0];
    const topCampShare = topCamp && totalCost ? (topCamp[1] / totalCost) * 100 : 0;

    // Género
    const fem = activos.filter(e => e.genero === 'F').length;
    const femShare = headcount ? (fem / headcount) * 100 : 0;

    // Horas extra / bono nocturno
    const nocturnoCost = data.reduce((s, e) => s + (e.bonoNocturno || 0), 0);
    const nocturnoShare = totalCost ? (nocturnoCost / totalCost) * 100 : 0;

    // Liquidaciones
    const liqTotal = settlements.reduce((s, l) => s + (l.monto || 0), 0);
    const liqCount = settlements.length;

    // Rotación por campaña (mayor)
    const rotByCamp: Record<string, { t: number; b: number }> = {};
    data.forEach(e => {
      if (!rotByCamp[e.campaña]) rotByCamp[e.campaña] = { t: 0, b: 0 };
      rotByCamp[e.campaña].t++;
      if (e.bajasRotacion === 'BAJA') rotByCamp[e.campaña].b++;
    });
    const worstRotCamp = Object.entries(rotByCamp)
      .map(([c, v]) => ({ c, rate: v.t ? (v.b / v.t) * 100 : 0, t: v.t }))
      .filter(x => x.t >= 3)
      .sort((a, b) => b.rate - a.rate)[0];

    return {
      headcount, totalCost, avgCost, costDelta, hcDelta, rotation, bajas, absRate,
      topCamp, topCampShare, femShare, nocturnoShare, liqTotal, liqCount, worstRotCamp,
      prevMonth, prevYear,
    };
  }, [data, allData, settlements, curMonth, curYear]);

  const insights = useMemo<Insight[]>(() => {
    const a = analysis;
    const list: Insight[] = [];

    // Costo total
    if (Math.abs(a.costDelta) >= 0.1) {
      const up = a.costDelta > 0;
      list.push({
        id: 'cost',
        severity: up ? (a.costDelta > 6 ? 'critical' : 'warning') : 'positive',
        icon: up ? <TrendingUp size={18} /> : <TrendingDown size={18} />,
        title: up ? 'Escalada de costo laboral' : 'Reducción de costo laboral',
        finding: `El costo total empleador ${up ? 'subió' : 'bajó'} ${fmtPct(Math.abs(a.costDelta))} frente a ${a.prevMonth} (${fmtMoney(a.totalCost)}).`,
        recommendation: up
          ? 'Revisar campañas con mayor variación y validar horas extra / bonos variables antes del cierre.'
          : 'Documentar las palancas que generaron el ahorro y replicarlas en las direcciones con mayor costo unitario.',
        metric: fmtPct(Math.abs(a.costDelta)),
        confidence: 92,
        tag: 'Costos',
      });
    }

    // Rotación
    if (a.rotation > 0) {
      list.push({
        id: 'rot',
        severity: a.rotation >= 8 ? 'critical' : a.rotation >= 4 ? 'warning' : 'positive',
        icon: <Activity size={18} />,
        title: a.rotation >= 8 ? 'Rotación por encima del umbral' : 'Rotación bajo control',
        finding: `La rotación del periodo es ${fmtPct(a.rotation)} (${a.bajas} bajas sobre ${data.length} registros).`,
        recommendation: a.rotation >= 8
          ? 'Activar plan de retención en las campañas críticas y entrevistas de salida estructuradas.'
          : 'Mantener el monitoreo; la rotación está dentro del rango saludable para operaciones BPO.',
        metric: fmtPct(a.rotation),
        confidence: 88,
        tag: 'Talento',
      });
    }

    // Peor campaña por rotación
    if (a.worstRotCamp && a.worstRotCamp.rate >= 12) {
      list.push({
        id: 'rotcamp',
        severity: 'critical',
        icon: <Target size={18} />,
        title: `Fuga concentrada en ${a.worstRotCamp.c}`,
        finding: `La campaña ${a.worstRotCamp.c} presenta ${fmtPct(a.worstRotCamp.rate)} de rotación, muy por encima del promedio.`,
        recommendation: 'Auditar carga operativa y esquema de incentivos de esta campaña; priorizar acompañamiento de líderes.',
        metric: fmtPct(a.worstRotCamp.rate),
        confidence: 84,
        tag: 'Talento',
      });
    }

    // Absentismo
    if (a.absRate > 0) {
      list.push({
        id: 'abs',
        severity: a.absRate >= 1.5 ? 'warning' : 'info',
        icon: <Users size={18} />,
        title: a.absRate >= 1.5 ? 'Absentismo elevado' : 'Absentismo moderado',
        finding: `Promedio de ${a.absRate.toFixed(2)} inasistencias por colaborador activo en el periodo.`,
        recommendation: a.absRate >= 1.5
          ? 'Cruzar inasistencias con clima laboral y turnos nocturnos para identificar focos.'
          : 'Nivel manejable; sostener seguimiento semanal por campaña.',
        metric: a.absRate.toFixed(2),
        confidence: 80,
        tag: 'Operación',
      });
    }

    // Concentración por campaña
    if (a.topCamp && a.topCampShare >= 25) {
      list.push({
        id: 'conc',
        severity: a.topCampShare >= 40 ? 'warning' : 'info',
        icon: <DollarSign size={18} />,
        title: 'Concentración de costo por cliente',
        finding: `${a.topCamp[0]} concentra ${fmtPct(a.topCampShare)} del costo laboral total (${fmtMoney(a.topCamp[1])}).`,
        recommendation: 'Diversificar la cartera y blindar el margen de este cliente ante renegociaciones de tarifa.',
        metric: fmtPct(a.topCampShare),
        confidence: 90,
        tag: 'Comercial',
      });
    }

    // Bono nocturno
    if (a.nocturnoShare >= 3) {
      list.push({
        id: 'noct',
        severity: 'info',
        icon: <Activity size={18} />,
        title: 'Peso del bono nocturno',
        finding: `El bono nocturno representa ${fmtPct(a.nocturnoShare)} del costo total del periodo.`,
        recommendation: 'Optimizar la malla de turnos para equilibrar cobertura nocturna y costo variable.',
        metric: fmtPct(a.nocturnoShare),
        confidence: 76,
        tag: 'Costos',
      });
    }

    // Liquidaciones
    if (a.liqCount > 0) {
      list.push({
        id: 'liq',
        severity: a.liqTotal > a.totalCost * 0.05 ? 'warning' : 'info',
        icon: <DollarSign size={18} />,
        title: 'Provisión de liquidaciones',
        finding: `${a.liqCount} liquidaciones acumulan ${fmtMoney(a.liqTotal)} en el periodo analizado.`,
        recommendation: 'Anticipar el flujo de caja de cese y validar consistencia con las bajas registradas en planilla.',
        metric: fmtMoney(a.liqTotal),
        confidence: 82,
        tag: 'Finanzas',
      });
    }

    // Diversidad de género
    if (a.headcount > 0) {
      const balanced = a.femShare >= 40 && a.femShare <= 60;
      list.push({
        id: 'div',
        severity: balanced ? 'positive' : 'info',
        icon: balanced ? <CheckCircle2 size={18} /> : <Users size={18} />,
        title: balanced ? 'Balance de género saludable' : 'Distribución de género',
        finding: `La participación femenina es ${fmtPct(a.femShare)} de la dotación activa.`,
        recommendation: balanced
          ? 'Mantener las prácticas de equidad y comunicarlas como diferencial de marca empleadora.'
          : 'Revisar el embudo de reclutamiento para fortalecer la equidad de género.',
        metric: fmtPct(a.femShare),
        confidence: 78,
        tag: 'DEI',
      });
    }

    // Ordenar por severidad
    const order: Record<Severity, number> = { critical: 0, warning: 1, positive: 2, info: 3 };
    return list.sort((x, y) => order[x.severity] - order[y.severity]);
  }, [analysis, data.length]);

  const priorities = insights.filter(i => i.severity === 'critical' || i.severity === 'warning').length;
  const avgConfidence = insights.length ? Math.round(insights.reduce((s, i) => s + i.confidence, 0) / insights.length) : 0;

  const summary = useMemo(() => {
    const a = analysis;
    const parts: string[] = [];
    parts.push(`En ${curMonth} ${curYear} la operación registra ${a.headcount} colaboradores activos con un costo laboral de ${fmtMoney(a.totalCost)}.`);
    if (Math.abs(a.costDelta) >= 0.1) parts.push(`El costo ${a.costDelta > 0 ? 'creció' : 'se redujo'} ${fmtPct(Math.abs(a.costDelta))} respecto al mes anterior.`);
    parts.push(`La rotación se ubica en ${fmtPct(a.rotation)} y el costo promedio por colaborador es ${fmtMoney(a.avgCost)}.`);
    if (priorities > 0) parts.push(`El motor identificó ${priorities} foco(s) prioritario(s) que requieren decisión de ${role === 'FINANZAS' ? 'Finanzas' : role === 'RRHH' ? 'Gestión Humana' : 'la Dirección'}.`);
    return parts.join(' ');
  }, [analysis, curMonth, curYear, priorities, role]);

  if (data.length === 0) {
    return (
      <div className="p-16 text-center text-gray-400 font-bold uppercase italic tracking-widest">
        Sin datos en el periodo seleccionado para generar insights.
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-16">
      {/* Header */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0a1f3c] via-[#0a1f3c] to-[#061428] p-8 text-white shadow-xl">
        <div className="absolute -right-10 -top-10 w-56 h-56 bg-[#1f8fcc]/20 rounded-full blur-3xl"></div>
        <div className="relative flex items-start justify-between flex-wrap gap-4">
          <div>
            <div className="flex items-center gap-2 mb-2">
              <div className="w-9 h-9 rounded-xl bg-[#1f8fcc]/20 border border-[#1f8fcc]/40 flex items-center justify-center">
                <Sparkles size={18} className="text-[#5fc9ef]" />
              </div>
              <div>
                <h2 className="text-xl font-black italic uppercase tracking-tight">MOBE AI · Insights Automáticos</h2>
                <p className="text-[#5fc9ef] text-[10px] font-bold uppercase tracking-[0.25em]">Motor de recomendaciones · {curMonth} {curYear}</p>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <Stat label="Insights" value={String(insights.length)} />
            <Stat label="Prioritarios" value={String(priorities)} accent />
            <div className="text-right">
              <p className="text-[9px] uppercase tracking-widest text-white/50 font-bold">Confianza</p>
              <div className="flex items-center gap-2">
                <div className="w-24 h-2 rounded-full bg-white/10 overflow-hidden">
                  <div className="h-full bg-[#1f8fcc] transition-all duration-700" style={{ width: `${avgConfidence}%` }}></div>
                </div>
                <span className="font-black text-sm">{avgConfidence}%</span>
              </div>
            </div>
          </div>
        </div>

        <div className="relative mt-6 bg-white/5 border border-white/10 rounded-2xl p-4 flex gap-3">
          <Cpu size={18} className="text-[#5fc9ef] shrink-0 mt-0.5" />
          {thinking ? (
            <div className="flex-1 space-y-2">
              <div className="h-3 w-3/4 bg-white/10 rounded animate-pulse"></div>
              <div className="h-3 w-2/3 bg-white/10 rounded animate-pulse"></div>
              <div className="h-3 w-1/2 bg-white/10 rounded animate-pulse"></div>
            </div>
          ) : (
            <p className="text-sm text-white/85 leading-relaxed animate-fade-in">{summary}</p>
          )}
        </div>
      </div>

      {/* Insight cards */}
      {thinking ? (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">
              <div className="h-4 w-1/3 bg-gray-100 rounded animate-pulse mb-4"></div>
              <div className="h-3 w-full bg-gray-100 rounded animate-pulse mb-2"></div>
              <div className="h-3 w-5/6 bg-gray-100 rounded animate-pulse mb-6"></div>
              <div className="h-8 w-full bg-gray-50 rounded animate-pulse"></div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {insights.map((ins, idx) => {
            const s = sevStyle[ins.severity];
            return (
              <div
                key={ins.id}
                className={`bg-white rounded-2xl border ${s.ring} p-5 shadow-sm hover:shadow-lg transition-all duration-300 flex flex-col animate-fade-in-up`}
                style={{ animationDelay: `${idx * 60}ms` }}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className={`flex items-center gap-2 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${s.chip}`}>
                    {ins.icon}{s.label}
                  </div>
                  <span className="text-[9px] font-black uppercase tracking-widest text-gray-300">{ins.tag}</span>
                </div>
                <h3 className="font-black text-[#0a1f3c] text-[15px] leading-tight mb-1">{ins.title}</h3>
                <p className="text-2xl font-black text-[#0a1f3c] mb-2">{ins.metric}</p>
                <p className="text-xs text-gray-600 leading-relaxed mb-3">{ins.finding}</p>
                <div className="mt-auto bg-gradient-to-br from-sky-50 to-cyan-50 rounded-xl p-3 border border-sky-100">
                  <div className="flex items-center gap-1.5 text-sky-700 mb-1">
                    <Lightbulb size={13} />
                    <span className="text-[9px] font-black uppercase tracking-widest">Recomendación</span>
                  </div>
                  <p className="text-[11px] text-gray-700 leading-snug">{ins.recommendation}</p>
                </div>
                <div className="flex items-center justify-between mt-3">
                  <span className="text-[9px] uppercase tracking-widest text-gray-400 font-bold">Confianza {ins.confidence}%</span>
                  <div className="w-20 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                    <div className={`h-full ${s.bar}`} style={{ width: `${ins.confidence}%` }}></div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <p className="text-center text-[10px] text-gray-400 uppercase tracking-widest flex items-center justify-center gap-2">
        <Sparkles size={12} /> Recomendaciones generadas automáticamente sobre datos demostrativos · MOBE Intelligence
      </p>
    </div>
  );
};

const Stat: React.FC<{ label: string; value: string; accent?: boolean }> = ({ label, value, accent }) => (
  <div className="text-right">
    <p className="text-[9px] uppercase tracking-widest text-white/50 font-bold">{label}</p>
    <p className={`font-black text-2xl ${accent ? 'text-[#5fc9ef]' : 'text-white'}`}>{value}</p>
  </div>
);
