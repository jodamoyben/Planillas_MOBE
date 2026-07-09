import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  Cell, ReferenceLine, LabelList, CartesianGrid, ComposedChart, Line, Legend, Treemap, LineChart
} from 'recharts';
import { Employee } from '../types';
import { 
  PlusSquare, MinusSquare, X, TrendingUp, Users, DollarSign, Calculator, Info, AlertCircle, List, Download, EyeOff
} from 'lucide-react';

interface IngresoCostosDashboardProps {
  data: Employee[];
  allData: Employee[];
  ingresosData: any[];
  selectedMonths: string[];
  selectedYears: string[];
  selectedDirectors: string[];
  selectedCampaigns: string[];
  selectedStatuses: string[];
}

interface HierarchyNode {
  id: string;
  name: string;
  level: number;
  prev: number;
  actual: number;
  variation: number;
  variationPct: number;
  ingresoPrev: number;
  ingresoActual: number;
  ingresoVariation: number;
  ingresoVariationPct: number;
  estadoFacturaPrev: string;
  estadoFacturaActual: string;
  children?: HierarchyNode[];
  employees?: Employee[];
  filterContext?: { [key: string]: any };
}

const MONTHS_ORDER = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

const formatValue = (v: number) => v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const sumCurrency = <T,>(arr: T[], extractor: (item: T) => number): number => {
  let cents = 0;
  for (let i = 0; i < arr.length; i++) {
    const val = extractor(arr[i]) || 0;
    cents += Math.round(val * 100);
  }
  return cents / 100;
};

const CustomLabelWithBG = (props: any) => {
  const { x, y, width, value, fill, isCurrency = false } = props;
  if (!value) return null;
  const text = isCurrency ? `S/ ${Math.round(value/1000)}k` : Math.round(Number(value)).toString();
  const textWidth = text.length * 6 + 10;
  return (
    <g>
      <rect x={x + (width ? width / 2 : 0) - textWidth / 2} y={y - 22} width={textWidth} height={16} fill={fill} rx={4} />
      <text x={x + (width ? width / 2 : 0)} y={y - 10} fill="white" textAnchor="middle" fontSize={9} fontWeight="bold">{text}</text>
    </g>
  );
};

// Helper: calcula el ingreso y estado de factura desde ingresosData
const getIngresoData = (
  employees: Employee[],
  ingresosData: any[],
  mes: string,
  año: string
) => {
  if (!employees.length) return { ingreso: 0, estadoFactura: '-' };
  
  const ccs = new Set<string>();
  employees.forEach(e => {
    if (e.centroCosto) ccs.add(e.centroCosto);
  });

  const ccIngresos = new Map<string, { sum: number, count: number }>();
  const estados = new Set<string>();
  
  ingresosData.forEach(row => {
    if (row.mes === mes && row.año === año && ccs.has(row.centroCosto) && row.conCostoPlanilla !== 'SIN COSTO PLANILLA') {
      const current = ccIngresos.get(row.centroCosto) || { sum: 0, count: 0 };
      ccIngresos.set(row.centroCosto, { sum: current.sum + (row.ingreso || 0), count: current.count + 1 });
      if (row.estadoFactura) estados.add(row.estadoFactura);
    }
  });

  let totalIngreso = 0;
  ccIngresos.forEach(val => {
    totalIngreso += val.sum / val.count;
  });

  return {
    ingreso: totalIngreso,
    estadoFactura: Array.from(estados).join(', ') || '-'
  };
};

export const IngresoCostosDashboard: React.FC<IngresoCostosDashboardProps> = ({ 
  allData,
  ingresosData,
  selectedMonths, 
  selectedYears,
  selectedDirectors,
  selectedCampaigns,
  selectedStatuses
}) => {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedDirectorHistory, setSelectedDirectorHistory] = useState<string | null>(null);
  const [sinPlanillaModalOpen, setSinPlanillaModalOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [variationModalOpen, setVariationModalOpen] = useState(false);
  const [variationModalView, setVariationModalView] = useState<'grupos' | 'campañas' | 'altas'>('grupos');
  const [evolutivoEntity, setEvolutivoEntity] = useState<{ name: string, type: 'grupos' | 'campañas' } | null>(null);
  const [evolutivoView, setEvolutivoView] = useState<'EVOLUTIVO' | 'COMPARATIVA' | 'DISTRIBUCION'>('COMPARATIVA');
  const [evolutivoCostoModal, setEvolutivoCostoModal] = useState(false);
  
  // Nuevo estado para el modal de detalle de empleados
  const [employeeListModal, setEmployeeListModal] = useState<{ title: string, employees: Employee[], filterContext?: { [key: string]: any } } | null>(null);
  const [viewExcludedInModal, setViewExcludedInModal] = useState(false);

  const selectedMonth = selectedMonths[0] || '---';
  const selectedYear = selectedYears[0] || '---';

  const filteredHistoricalData = useMemo(() => {
    return allData.filter(emp => {
      const matchDir = selectedDirectors.length === 0 || selectedDirectors.includes(emp.director);
      const matchCamp = selectedCampaigns.length === 0 || selectedCampaigns.includes(emp.campaña);
      const matchStatus = selectedStatuses.length === 0 || selectedStatuses.includes(emp.estado);
      return matchDir && matchCamp && matchStatus;
    });
  }, [allData, selectedDirectors, selectedCampaigns, selectedStatuses]);

  const previousPeriod = useMemo(() => {
    if (selectedMonth === '---' || selectedYear === '---') return null;
    const currentMonthIdx = MONTHS_ORDER.indexOf(selectedMonth);
    const currentYear = Number(selectedYear);
    if (currentMonthIdx === 0) return { mes: 'DICIEMBRE', año: String(currentYear - 1) };
    return { mes: MONTHS_ORDER[currentMonthIdx - 1], año: selectedYear };
  }, [selectedMonth, selectedYear]);

  const evolutivoData = useMemo(() => {
    if (!evolutivoEntity) return null;

    const { name, type } = evolutivoEntity;
    const filterKey = type === 'grupos' ? 'grupo' : 'campaña';

    const metrics = [
      { key: 'sueldoBasico', label: 'Sueldo Básico' },
      { key: 'asigFamiliar', label: 'Asig. Familiar' },
      { key: 'bonoNocturno', label: 'Bono Nocturno' },
      { key: 'bonoCumplimiento', label: 'Bono Cumplimiento' },
      { key: 'vacaciones', label: 'Vacaciones' },
      { key: 'reintegro', label: 'Reintegro' },
      { key: 'comisiones', label: 'Comisiones' },
      { key: 'bonoIncentivos', label: 'Bono Incentivos' },
      { key: 'bonoReferencia', label: 'Bono Referencia' },
      { key: 'totalDescuentos', label: 'Total Descuentos' },
      { key: 'sodexo', label: 'Sodexo' },
      { key: 'costoMesActual', label: 'Total Costo' }
    ];

    const currentMonthStr = `${selectedMonth} ${selectedYear}`;
    const prevMonthStr = previousPeriod ? `${previousPeriod.mes} ${previousPeriod.año}` : null;

    // Filter data for the specific entity
    const entityData = filteredHistoricalData.filter(e => {
      const val = (e[filterKey as keyof Employee] || 'OTROS').toString().toUpperCase();
      return val === name;
    });

    // Get all unique months for this entity
    const allMonthsSet = new Set(entityData.map(e => `${e.mes} ${e.año}`));
    if (prevMonthStr) allMonthsSet.add(prevMonthStr);
    allMonthsSet.add(currentMonthStr);

    const allMonths = Array.from(allMonthsSet);
    
    allMonths.sort((a, b) => {
      const [mA, yA] = a.split(' ');
      const [mB, yB] = b.split(' ');
      if (yA !== yB) return parseInt(yA) - parseInt(yB);
      return MONTHS_ORDER.indexOf(mA) - MONTHS_ORDER.indexOf(mB);
    });

    const dataByMonth: Record<string, Record<string, number>> = {};
    
    allMonths.forEach(m => {
      const [mes, año] = m.split(' ');
      const monthData = entityData.filter(e => e.mes === mes && e.año === año);
      
      dataByMonth[m] = {};
      metrics.forEach(metric => {
        dataByMonth[m][metric.key] = sumCurrency(monthData, e => Number((e as any)[metric.key]) || 0);
      });
    });

    return {
      months: allMonths,
      metrics,
      dataByMonth,
      currentMonthStr,
      prevMonthStr
    };
  }, [evolutivoEntity, filteredHistoricalData, selectedMonth, selectedYear, previousPeriod]);

  const totalIngresoSinPlanilla = useMemo(() => {
    return ingresosData
      .filter(row => row.conCostoPlanilla === 'SIN COSTO PLANILLA' && row.mes === selectedMonth && row.año === selectedYear)
      .reduce((sum, row) => sum + (row.ingreso || 0), 0);
  }, [ingresosData, selectedMonth, selectedYear]);

  const totalIngresoSinPlanillaPrev = useMemo(() => {
    if (!previousPeriod) return 0;
    return ingresosData
      .filter(row => row.conCostoPlanilla === 'SIN COSTO PLANILLA' && row.mes === previousPeriod.mes && row.año === previousPeriod.año)
      .reduce((sum, row) => sum + (row.ingreso || 0), 0);
  }, [ingresosData, previousPeriod]);

  const summaryStats = useMemo(() => {
    const currentData = filteredHistoricalData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
    const prevData = previousPeriod ? filteredHistoricalData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año) : [];
    
    const totalCost = sumCurrency(currentData, e => e.costoMesActual);
    const prevCost = sumCurrency(prevData, e => e.costoMesActual);
    const costVariation = totalCost - prevCost;
    const costVariationPct = prevCost > 0 ? (costVariation / prevCost) * 100 : 0;

    // HeadCount Efectivo = suma de la columna agentesEfectivos (consistente con la tabla)
    const active = Math.round(currentData.reduce((sum, e) => sum + (e.agentesEfectivos || 0), 0));
    const prevActive = Math.round(prevData.reduce((sum, e) => sum + (e.agentesEfectivos || 0), 0));
    const hcVariation = active - prevActive;
    const hcVariationPct = prevActive > 0 ? (hcVariation / prevActive) * 100 : 0;
    
    const { ingreso: totalIngreso } = getIngresoData(currentData, ingresosData, selectedMonth, selectedYear);
    const { ingreso: prevIngreso } = getIngresoData(prevData, ingresosData, previousPeriod?.mes || '', previousPeriod?.año || '');
    
    return { 
      totalCost, 
      prevCost,
      costVariation,
      costVariationPct,
      active,
      prevActive,
      hcVariation,
      hcVariationPct,
      totalIngreso,
      prevIngreso,
      margin: totalIngreso - totalCost,
      marginPct: totalIngreso > 0 ? ((totalIngreso - totalCost) / totalIngreso) * 100 : 0
    };
  }, [filteredHistoricalData, selectedMonth, selectedYear, previousPeriod, ingresosData]);

  const evolutivoCostoData = useMemo(() => {
    const MONTHS_EV = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
    const byMes: Record<string, { label: string; costo: number; hc: number }> = {};
    filteredHistoricalData.forEach(e => {
      const key = `${e.año}-${MONTHS_EV.indexOf(e.mes).toString().padStart(2,'0')}`;
      if (!byMes[key]) byMes[key] = { label: `${e.mes.substring(0,3)} ${e.año}`, costo: 0, hc: 0 };
      byMes[key].costo += e.costoMesActual;
      byMes[key].hc += (e.agentesEfectivos || 0);
    });
    return Object.entries(byMes).sort(([a],[b]) => a.localeCompare(b)).map(([,v]) => ({ ...v, hc: Math.round(v.hc) }));
  }, [filteredHistoricalData]);

  const treeData = useMemo(() => {
    const currentMonthFiltered = filteredHistoricalData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
    const previousMonthFiltered = previousPeriod ? filteredHistoricalData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año) : [];
    
    const level0Names = new Set([
      ...currentMonthFiltered.map(e => String(e.director || 'SIN DIRECTOR')), 
      ...previousMonthFiltered.map(e => String(e.director || 'SIN DIRECTOR'))
    ]);

    const result = Array.from(level0Names).map(l0Name => {
      const l0Current = currentMonthFiltered.filter(e => (e.director || 'SIN DIRECTOR') === l0Name);
      const l0Prev = previousMonthFiltered.filter(e => (e.director || 'SIN DIRECTOR') === l0Name);
      
      const l1Names = new Set([...l0Current.map(e => e.grupo || 'OTROS'), ...l0Prev.map(e => e.grupo || 'OTROS')]);
      
      const childrenL1 = Array.from(l1Names).map(l1Name => {
        const l1Current = l0Current.filter(e => (e.grupo || 'OTROS') === l1Name);
        const l1Prev = l0Prev.filter(e => (e.grupo || 'OTROS') === l1Name);

        const l2Names = new Set([...l1Current.map(e => e.campaña || 'SIN CAMPAÑA'), ...l1Prev.map(e => e.campaña || 'SIN CAMPAÑA')]);
        const childrenL2 = Array.from(l2Names).map(l2Name => {
          const l2Current = l1Current.filter(e => (e.campaña || 'SIN CAMPAÑA') === l2Name);
          const l2Prev = l1Prev.filter(e => (e.campaña || 'SIN CAMPAÑA') === l2Name);

          const l2Actual = sumCurrency(l2Current, curr => curr.costoMesActual);
          const l2PrevCost = sumCurrency(l2Prev, curr => curr.costoMesActual);
          
          const { ingreso: l2IngresoActual, estadoFactura: l2EstadoActual } = getIngresoData(l2Current, ingresosData, selectedMonth, selectedYear);
          const { ingreso: l2IngresoPrev, estadoFactura: l2EstadoPrev } = getIngresoData(l2Prev, ingresosData, previousPeriod?.mes || '', previousPeriod?.año || '');
          
          const firstEmployeeWithCC = [...l2Current, ...l2Prev].find(e => e.centroCosto);
          const ccDisplay = firstEmployeeWithCC ? ` (${firstEmployeeWithCC.centroCosto})` : '';

          return {
            id: `L2-${l0Name}-${l1Name}-${l2Name}`,
            name: `${l2Name}${ccDisplay}`,
            level: 2,
            actual: l2Actual,
            prev: l2PrevCost,
            variation: l2Actual - l2PrevCost,
            variationPct: l2PrevCost > 0 ? ((l2Actual - l2PrevCost) / l2PrevCost) * 100 : 0,
            ingresoActual: l2IngresoActual,
            ingresoPrev: l2IngresoPrev,
            ingresoVariation: l2IngresoActual - l2IngresoPrev,
            ingresoVariationPct: l2IngresoPrev > 0 ? ((l2IngresoActual - l2IngresoPrev) / l2IngresoPrev) * 100 : 0,
            estadoFacturaActual: l2EstadoActual,
            estadoFacturaPrev: l2EstadoPrev,
            employees: l2Current,
            filterContext: { director: l0Name, grupo: l1Name, campaña: l2Name }
          };
        });
        
        const l1Actual = sumCurrency(l1Current, curr => curr.costoMesActual);
        const l1PrevCost = sumCurrency(l1Prev, curr => curr.costoMesActual);
        const { ingreso: l1IngresoActual, estadoFactura: l1EstadoActual } = getIngresoData(l1Current, ingresosData, selectedMonth, selectedYear);
        const { ingreso: l1IngresoPrev, estadoFactura: l1EstadoPrev } = getIngresoData(l1Prev, ingresosData, previousPeriod?.mes || '', previousPeriod?.año || '');
        
        return { 
          id: `L1-${l0Name}-${l1Name}`, 
          name: l1Name, 
          level: 1, 
          actual: l1Actual, 
          prev: l1PrevCost, 
          variation: l1Actual - l1PrevCost, 
          variationPct: l1PrevCost > 0 ? ((l1Actual - l1PrevCost) / l1PrevCost) * 100 : 0, 
          ingresoActual: l1IngresoActual,
          ingresoPrev: l1IngresoPrev,
          ingresoVariation: l1IngresoActual - l1IngresoPrev,
          ingresoVariationPct: l1IngresoPrev > 0 ? ((l1IngresoActual - l1IngresoPrev) / l1IngresoPrev) * 100 : 0,
          estadoFacturaActual: l1EstadoActual,
          estadoFacturaPrev: l1EstadoPrev,
          children: childrenL2.sort((a, b) => b.actual - a.actual),
          employees: l1Current,
          filterContext: { director: l0Name, grupo: l1Name }
        };
      });

      const actualTotal = sumCurrency(l0Current, curr => curr.costoMesActual);
      const prevTotal = sumCurrency(l0Prev, curr => curr.costoMesActual);
      const { ingreso: ingresoActualTotal, estadoFactura: estadoActualTotal } = getIngresoData(l0Current, ingresosData, selectedMonth, selectedYear);
      const { ingreso: ingresoPrevTotal, estadoFactura: estadoPrevTotal } = getIngresoData(l0Prev, ingresosData, previousPeriod?.mes || '', previousPeriod?.año || '');

      return { 
        id: `L0-${l0Name}`, 
        name: l0Name, 
        level: 0, 
        actual: actualTotal, 
        prev: prevTotal, 
        variation: actualTotal - prevTotal, 
        variationPct: prevTotal > 0 ? ((actualTotal - prevTotal) / prevTotal) * 100 : 0, 
        ingresoActual: ingresoActualTotal,
        ingresoPrev: ingresoPrevTotal,
        ingresoVariation: ingresoActualTotal - ingresoPrevTotal,
        ingresoVariationPct: ingresoPrevTotal > 0 ? ((ingresoActualTotal - ingresoPrevTotal) / ingresoPrevTotal) * 100 : 0,
        estadoFacturaActual: estadoActualTotal,
        estadoFacturaPrev: estadoPrevTotal,
        children: childrenL1.sort((a,b) => b.actual - a.actual),
        employees: l0Current,
        filterContext: { director: l0Name }
      };
    });

    return result.filter(n => Math.abs(n.actual) > 0.01 || Math.abs(n.prev) > 0.01 || Math.abs(n.ingresoActual) > 0.01 || Math.abs(n.ingresoPrev) > 0.01).sort((a,b) => b.actual - a.actual);
  }, [filteredHistoricalData, selectedMonth, selectedYear, previousPeriod, ingresosData]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) newExpanded.delete(id); else newExpanded.add(id);
    setExpandedRows(newExpanded);
  };

  const flattenedRows = useMemo(() => {
    const rows: HierarchyNode[] = [];
    const traverse = (nodes: HierarchyNode[]) => { 
      nodes.forEach(node => { 
        rows.push(node); 
        if (expandedRows.has(node.id) && node.children) traverse(node.children); 
      }); 
    };
    traverse(treeData);
    if (!sortConfig) return rows;
    return [...rows].sort((a, b) => {
      if (sortConfig.key === 'name') return sortConfig.dir === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
      const map: Record<string, (r: HierarchyNode) => number> = {
        prev: r => r.prev, actual: r => r.actual, variation: r => r.variation,
        variationPct: r => r.variationPct, ingresoPrev: r => r.ingresoPrev,
        ingresoActual: r => r.ingresoActual, ingresoVariation: r => r.ingresoVariation,
      };
      const fn = map[sortConfig.key];
      if (!fn) return 0;
      return sortConfig.dir === 'asc' ? fn(a) - fn(b) : fn(b) - fn(a);
    });
  }, [treeData, expandedRows, sortConfig]);

  const handleSort = (key: string) => {
    setSortConfig(prev => prev?.key === key ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' } : { key, dir: 'desc' });
  };
  const SortIcon = ({ col }: { col: string }) => {
    if (sortConfig?.key !== col) return <span className="opacity-30 ml-1">↕</span>;
    return <span className="ml-1">{sortConfig.dir === 'asc' ? '↑' : '↓'}</span>;
  };

  // Datos para modal de variación (Top 5 grupos / Top 10 campañas)
  const variationModalData = useMemo(() => {
    const currentData = filteredHistoricalData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
    const prevData = previousPeriod ? filteredHistoricalData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año) : [];
    const groupBy = (data: typeof currentData, key: 'grupo' | 'campaña') =>
      data.reduce((acc: Record<string, number>, e) => {
        const k = (e[key] as string) || 'SIN';
        acc[k] = (acc[k] || 0) + e.costoMesActual;
        return acc;
      }, {});
    const groupByHC = (data: typeof currentData, key: 'grupo' | 'campaña') =>
      data.reduce((acc: Record<string, number>, e) => {
        const k = (e[key] as string) || 'SIN';
        acc[k] = (acc[k] || 0) + (e.agentesEfectivos || 0);
        return acc;
      }, {});
    const buildTop = (key: 'grupo' | 'campaña', topN: number) => {
      const curr = groupBy(currentData, key);
      const prev = groupBy(prevData, key);
      const hcCurr = groupByHC(currentData, key);
      const hcPrev = groupByHC(prevData, key);
      const allKeys = new Set([...Object.keys(curr), ...Object.keys(prev)]);
      const rows = Array.from(allKeys).map(k => {
        const c = curr[k] || 0;
        const p = prev[k] || 0;
        const v = c - p;
        const pct = p > 0 ? (v / p) * 100 : 0;
        const hcA = Math.round(hcCurr[k] || 0);
        const hcP = Math.round(hcPrev[k] || 0);
        const hcV = hcA - hcP;
        const hcPct = hcP > 0 ? (hcV / hcP) * 100 : 0;
        return { name: k, actual: c, prev: p, variation: v, variationPct: pct, hcActual: hcA, hcPrev: hcP, hcVariation: hcV, hcVariationPct: hcPct };
      });
      const sorted = rows.sort((a, b) => b.variation - a.variation);
      return { top: sorted.slice(0, topN), bottom: sorted.slice(-topN).reverse(), allSorted: sorted };
    };
    const campañasData = buildTop('campaña', 10);
    return {
      grupos: buildTop('grupo', 5),
      campañas: campañasData,
      altasIncremento: campañasData.allSorted.filter(c => c.variation >= 8000),
      altasReduccion: campañasData.allSorted.filter(c => c.variation <= -8000).reverse()
    };
  }, [filteredHistoricalData, selectedMonth, selectedYear, previousPeriod]);

  const handleDownloadVariationExcel = () => {
    const data = variationModalView === 'grupos' ? variationModalData.grupos : variationModalData.campañas;
    const isGrupos = variationModalView === 'grupos';
    const topN = isGrupos ? 5 : 10;
    const fmt = (n: number) => n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    
    let rows: string[][] = [];
    if (variationModalView === 'altas') {
      rows = [
        ['CAMPAÑAS CON INCREMENTO ≥ S/ 8,000', '', '', '', ''],
        ['Nombre', `Costo ${previousPeriod?.mes || 'Mes Anterior'}`, `Costo ${selectedMonth}`, 'Variación', '% Variación'],
        ...variationModalData.altasIncremento.map(r => [r.name, fmt(r.prev), fmt(r.actual), fmt(r.variation), `${r.variationPct.toFixed(2)}%`]),
        ['', '', '', '', ''],
        ['CAMPAÑAS CON REDUCCIÓN ≥ S/ 8,000', '', '', '', ''],
        ['Nombre', `Costo ${previousPeriod?.mes || 'Mes Anterior'}`, `Costo ${selectedMonth}`, 'Variación', '% Variación'],
        ...variationModalData.altasReduccion.map(r => [r.name, fmt(r.prev), fmt(r.actual), fmt(r.variation), `${r.variationPct.toFixed(2)}%`])
      ];
    } else {
      rows = [
        [`TOP ${topN} QUE INCREMENTARON (${isGrupos ? 'GRUPOS' : 'CAMPAÑAS'})`, '', '', '', ''],
        ['Nombre', `Costo ${previousPeriod?.mes || 'Mes Anterior'}`, `Costo ${selectedMonth}`, 'Variación', '% Variación'],
        ...data.top.map(r => [r.name, fmt(r.prev), fmt(r.actual), fmt(r.variation), `${r.variationPct.toFixed(2)}%`]),
        ['', '', '', '', ''],
        [`TOP ${topN} QUE REDUJERON (${isGrupos ? 'GRUPOS' : 'CAMPAÑAS'})`, '', '', '', ''],
        ['Nombre', `Costo ${previousPeriod?.mes || 'Mes Anterior'}`, `Costo ${selectedMonth}`, 'Variación', '% Variación'],
        ...data.bottom.map(r => [r.name, fmt(r.prev), fmt(r.actual), fmt(r.variation), `${r.variationPct.toFixed(2)}%`]),
      ];
    }
    
    const tsv = rows.map(r => r.join('\t')).join('\n');
    const blob = new Blob([tsv], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Resumen_Variacion_Costo_${variationModalView}_${selectedMonth}_${selectedYear}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const variationChartData = useMemo(() => {
    return treeData.map(node => ({ name: node.name, variation: node.variation, ingresoVariation: node.ingresoVariation })).sort((a, b) => b.ingresoVariation - a.ingresoVariation);
  }, [treeData]);

  // Lógica para la evolución histórica del director seleccionado (GID 0 solamente)
  const directorHistory = useMemo(() => {
    if (!selectedDirectorHistory) return [];
    
    const records = allData.filter(e => e.director === selectedDirectorHistory);
    const monthsMap = new Map<string, { month: string, year: string, cost: number, employees: Employee[] }>();
    
    records.forEach(r => {
      const key = `${r.año}-${r.mes}`;
      if (!monthsMap.has(key)) {
        monthsMap.set(key, { month: r.mes, year: r.año, cost: 0, employees: [] });
      }
      const m = monthsMap.get(key)!;
      m.cost += r.costoMesActual;
      m.employees.push(r);
    });

    return Array.from(monthsMap.values())
      .map(m => {
        const { ingreso } = getIngresoData(m.employees, ingresosData, m.month, m.year);
        return {
          name: `${m.month.substring(0, 3)} ${m.year}`,
          costo: m.cost,
          ingreso: ingreso,
          margin: ingreso - m.cost,
          sortKey: `${m.year}-${MONTHS_ORDER.indexOf(m.month).toString().padStart(2, '0')}`
        };
      })
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [allData, selectedDirectorHistory, ingresosData]);

  const directorHistoryStats = useMemo(() => {
    if (directorHistory.length === 0) return { totalCost: 0, totalIngreso: 0, avgMargin: 0 };
    const totalCost = directorHistory.reduce((acc, curr) => acc + curr.costo, 0);
    const totalIngreso = directorHistory.reduce((acc, curr) => acc + curr.ingreso, 0);
    const avgMargin = directorHistory.reduce((acc, curr) => acc + curr.margin, 0) / directorHistory.length;
    return { totalCost, totalIngreso, avgMargin };
  }, [directorHistory]);

  // Lógica de Excluidos en Modal
  const excludedEmployeesInModal = useMemo(() => {
     if (!employeeListModal?.filterContext) return [];
     const ctx = employeeListModal.filterContext;
     
     // Base: Mismo mes y año
     let candidates = allData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
     
     // Aplicar filtro de contexto (Director, Campaña, etc.)
     Object.entries(ctx).forEach(([key, val]) => {
         candidates = candidates.filter(e => e[key as keyof Employee] === val);
     });

     // Excluir los que ya están visibles
     const visibleIds = new Set(employeeListModal.employees.map(e => e.id));
     return candidates.filter(e => !visibleIds.has(e.id));
  }, [allData, employeeListModal, selectedMonth, selectedYear]);

  const currentModalList = viewExcludedInModal ? excludedEmployeesInModal : (employeeListModal?.employees || []);

  const handleDownloadExcel = () => {
    if (!employeeListModal) return;
    
    const tableHTML = `
      <html xmlns:x="urn:schemas-microsoft-com:office:excel">
      <head>
        <meta http-equiv="content-type" content="text/plain; charset=UTF-8"/>
      </head>
      <body>
        <table border="1">
          <thead>
            <tr>
              <th style="background-color: #0a1f3c; color: white;">DNI</th>
              <th style="background-color: #0a1f3c; color: white;">NOMBRE COMPLETO</th>
              <th style="background-color: #0a1f3c; color: white;">CAMPAÑA</th>
              <th style="background-color: #0a1f3c; color: white;">ESTADO</th>
              <th style="background-color: #0a1f3c; color: white;">COSTO TOTAL</th>
            </tr>
          </thead>
          <tbody>
            ${currentModalList.map(e => `
              <tr>
                <td>${e.id}</td>
                <td>${e.nombre}</td>
                <td>${e.campaña}</td>
                <td>${e.estado}</td>
                <td>${e.costoMesActual}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </body>
      </html>
    `;

    const blob = new Blob([tableHTML], { type: 'application/vnd.ms-excel' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Detalle_${viewExcludedInModal ? 'Excluidos' : 'Empleados'}_${employeeListModal.title.replace(/[^a-z0-9]/gi, '_')}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-[#0a1f3c] rounded-t-xl p-4 flex flex-col md:flex-row justify-between items-center text-white shadow-lg gap-4">
        <div>
          <h2 className="text-3xl font-black tracking-tighter uppercase">Variaciones de Planilla y Driver de Facturación</h2>
          <div className="flex items-center gap-2 mt-1">
             <Info size={14} className="text-blue-300" />
             <p className="text-[10px] font-bold text-blue-100 uppercase tracking-wider">
               Fuente: GID 0 (Planilla General - Activos y Cesados)
             </p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setSinPlanillaModalOpen(true)}
            className="bg-blue-600 hover:bg-blue-500 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-md transition-colors flex items-center gap-2"
          >
            <List size={14} />
            INGRESOS SIN PLANILLA
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Card 1: Costo Planilla Mes Actual */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md hover:border-blue-300 transition-all relative cursor-pointer" onClick={() => setEvolutivoCostoModal(true)}>
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1 text-center">Costo Planilla {selectedMonth}</p>
          <p className="text-xl font-semibold text-red-600">S/ {formatValue(summaryStats.totalCost)}</p>
          <span className="text-[8px] text-blue-400 font-bold uppercase tracking-widest mt-1">Ver evolutivo →</span>
        </div>

        {/* Card 2: Costo Planilla Mes Anterior */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1 text-center">Costo Planilla {previousPeriod?.mes || 'Mes Anterior'}</p>
          <p className="text-xl font-semibold text-[#0a1f3c]">S/ {formatValue(summaryStats.prevCost)}</p>
        </div>

        {/* Card 3: Variación Costo Planilla + % */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1 text-center">Variación Costo Planilla</p>
          <div className="flex items-baseline gap-3">
            <p
              className={`text-xl font-semibold cursor-pointer hover:underline ${summaryStats.costVariation > 0 ? 'text-red-600' : summaryStats.costVariation < 0 ? 'text-green-700' : 'text-gray-400'}`}
              title="Clic para ver Top 5/10 por grupo o campaña"
              onClick={() => { setVariationModalOpen(true); setEvolutivoEntity(null); }}
            >
              {summaryStats.costVariation > 0 ? '+' : ''}{formatValue(summaryStats.costVariation)}
            </p>
          </div>
          <p className={`absolute right-4 bottom-3 text-xs font-bold ${summaryStats.costVariation > 0 ? 'text-red-500' : summaryStats.costVariation < 0 ? 'text-green-600' : 'text-gray-400'}`}>
            {summaryStats.costVariationPct > 0 ? '+' : ''}{summaryStats.costVariationPct.toFixed(2)} %
          </p>
        </div>

        {/* Card 4: HeadCount Efectivo Mes Actual */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1 text-center">HeadCount Efectivo {selectedMonth}</p>
          <p className="text-xl font-semibold text-[#0a1f3c]">{summaryStats.active}</p>
        </div>

        {/* Card 5: HeadCount Efectivo Mes Anterior */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1 text-center">HeadCount Efectivo {previousPeriod?.mes || 'Mes Anterior'}</p>
          <p className="text-xl font-semibold text-[#0a1f3c]">{summaryStats.prevActive}</p>
        </div>

        {/* Card 6: Variación HeadCount Efectivo + % */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1 text-center">Variación HeadCount Efectivo</p>
          <div className="flex items-baseline gap-3">
            <p className={`text-xl font-semibold ${summaryStats.hcVariation > 0 ? 'text-green-700' : summaryStats.hcVariation < 0 ? 'text-red-600' : 'text-gray-400'}`}>
              {summaryStats.hcVariation > 0 ? '+' : ''}{summaryStats.hcVariation}
            </p>
          </div>
          <p className={`absolute right-4 bottom-3 text-xs font-bold ${summaryStats.hcVariation > 0 ? 'text-green-600' : summaryStats.hcVariation < 0 ? 'text-red-500' : 'text-gray-400'}`}>
            {summaryStats.hcVariationPct > 0 ? '+' : ''}{summaryStats.hcVariationPct.toFixed(2)} %
          </p>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden">
        <div className="bg-[#0a1f3c] text-white py-3 px-6 text-[10px] font-semibold uppercase flex justify-between">
          <span>Jerarquía: DIRECTOR / GRUPO / CAMPAÑA</span>
          {previousPeriod && <span className="opacity-70">Comparando: {selectedMonth} {selectedYear} Vs {previousPeriod.mes} {previousPeriod.año}</span>}
        </div>
        <table className="w-full text-[10px] border-collapse">
          <thead className="bg-[#0a1f3c] text-white text-center font-semibold uppercase">
            <tr>
              <th className="py-3 px-4 text-left border-r border-white/10 cursor-pointer hover:bg-white/10" style={{ width: '220px' }} onClick={() => handleSort('name')}>DIRECTOR / GRUPO / CAMPAÑA<SortIcon col="name" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('prev')}>COSTO PLANILLA<br/>{previousPeriod?.mes.toUpperCase() || 'MES ANTERIOR'}<SortIcon col="prev" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('actual')}>COSTO PLANILLA<br/>{selectedMonth.toUpperCase()}<SortIcon col="actual" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('variation')}>VARIACIÓN COSTO PLANILLA<br/><span className="text-[8px] opacity-70 font-bold normal-case">Cantidad / %</span><SortIcon col="variation" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('ingresoPrev')}>INGRESO {previousPeriod?.mes.toUpperCase() || 'MES ANTERIOR'}<SortIcon col="ingresoPrev" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('ingresoActual')}>INGRESO {selectedMonth.toUpperCase()}<SortIcon col="ingresoActual" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('ingresoVariation')}>VARIACIÓN INGRESO<br/><span className="text-[8px] opacity-70 font-bold normal-case">Cantidad / %</span><SortIcon col="ingresoVariation" /></th>
              <th className="py-3 px-2 border-r border-white/10">ESTADO FACTURA<br/>{previousPeriod?.mes.toUpperCase() || 'MES ANTERIOR'}</th>
              <th className="py-3 px-2">ESTADO FACTURA<br/>{selectedMonth.toUpperCase()}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {flattenedRows.map((row) => (
              <tr key={row.id} className={`transition-colors hover:bg-blue-50 ${row.level === 0 ? 'bg-gray-50 font-semibold' : row.level === 1 ? 'bg-white font-bold' : 'bg-gray-50/30 text-gray-600'}`}>
                <td className="py-2 px-4 flex items-center gap-2" style={{ paddingLeft: `${(row.level * 24) + 16}px` }}>
                  {row.children && row.children.length > 0 && (
                    <button onClick={() => toggleRow(row.id)}>
                      {expandedRows.has(row.id) ? <MinusSquare size={14} className="text-[#0a1f3c]" /> : <PlusSquare size={14} className="text-[#0a1f3c]" />}
                    </button>
                  )}
                  <span 
                    className={`uppercase ${row.level === 0 ? 'cursor-pointer hover:text-blue-600 hover:underline' : ''}`}
                    onClick={() => {
                      if (row.level === 0) {
                        setSelectedDirectorHistory(row.name);
                      }
                    }}
                  >
                    {row.name}
                  </span>
                </td>
                <td className="py-2 px-2 text-right">S/ {formatValue(row.prev)}</td>
                <td className="py-2 px-2 text-right">S/ {formatValue(row.actual)}</td>
                <td className={`py-2 px-2 text-right font-semibold ${row.variation > 0 ? 'text-red-600' : row.variation < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                  <div>{formatValue(row.variation)}</div>
                  <div className="text-[9px] font-bold opacity-80">{row.variationPct > 0 ? '+' : ''}{row.variationPct.toFixed(2)} %</div>
                </td>
                <td className="py-2 px-2 text-right">S/ {formatValue(row.ingresoPrev)}</td>
                <td className="py-2 px-2 text-right">S/ {formatValue(row.ingresoActual)}</td>
                <td className={`py-2 px-2 text-right font-semibold ${row.ingresoVariation > 0 ? 'text-green-700' : row.ingresoVariation < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  <div>{formatValue(row.ingresoVariation)}</div>
                  <div className="text-[9px] font-bold opacity-80">{row.ingresoVariationPct > 0 ? '+' : ''}{row.ingresoVariationPct.toFixed(2)} %</div>
                </td>
                <td className="py-2 px-2 text-center text-[8px] uppercase">{row.estadoFacturaPrev}</td>
                <td className="py-2 px-2 text-center text-[8px] uppercase text-[#0a1f3c] font-semibold">{row.estadoFacturaActual}</td>
              </tr>
            ))}
            <tr className="bg-blue-100 font-semibold text-blue-900 border-t-2 border-blue-200">
              <td className="py-3 px-4 text-left uppercase">INGRESOS SIN PLANILLA</td>
              <td className="py-3 px-2 text-right">-</td>
              <td className="py-3 px-2 text-right">-</td>
              <td className="py-3 px-2 text-right">-</td>
              <td className="py-3 px-2 text-right">S/ {formatValue(totalIngresoSinPlanillaPrev)}</td>
              <td className="py-3 px-2 text-right">S/ {formatValue(totalIngresoSinPlanilla)}</td>
              <td className={`py-3 px-2 text-right font-semibold ${totalIngresoSinPlanilla - totalIngresoSinPlanillaPrev > 0 ? 'text-green-700' : totalIngresoSinPlanilla - totalIngresoSinPlanillaPrev < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                {formatValue(totalIngresoSinPlanilla - totalIngresoSinPlanillaPrev)}
              </td>
              <td className="py-3 px-2 text-center">-</td>
              <td className="py-3 px-2 text-center">-</td>
            </tr>
            <tr className="bg-[#0a1f3c] font-semibold text-white">
              <td className="py-3 px-4 text-left uppercase">TOTAL GENERAL (CON + SIN PLANILLA)</td>
              <td className="py-3 px-2 text-right">S/ {formatValue(summaryStats.prevCost)}</td>
              <td className="py-3 px-2 text-right">S/ {formatValue(summaryStats.totalCost)}</td>
              <td className={`py-3 px-2 text-right font-semibold ${summaryStats.totalCost - summaryStats.prevCost > 0 ? 'text-red-400' : summaryStats.totalCost - summaryStats.prevCost < 0 ? 'text-green-400' : 'text-gray-400'}`}>
                {formatValue(summaryStats.totalCost - summaryStats.prevCost)}
              </td>
              <td className="py-3 px-2 text-right">S/ {formatValue(summaryStats.prevIngreso + totalIngresoSinPlanillaPrev)}</td>
              <td className="py-3 px-2 text-right">S/ {formatValue(summaryStats.totalIngreso + totalIngresoSinPlanilla)}</td>
              <td className={`py-3 px-2 text-right font-semibold ${(summaryStats.totalIngreso + totalIngresoSinPlanilla) - (summaryStats.prevIngreso + totalIngresoSinPlanillaPrev) > 0 ? 'text-green-400' : (summaryStats.totalIngreso + totalIngresoSinPlanilla) - (summaryStats.prevIngreso + totalIngresoSinPlanillaPrev) < 0 ? 'text-red-400' : 'text-gray-400'}`}>
                {formatValue((summaryStats.totalIngreso + totalIngresoSinPlanilla) - (summaryStats.prevIngreso + totalIngresoSinPlanillaPrev))}
              </td>
              <td className="py-3 px-2 text-center">-</td>
              <td className="py-3 px-2 text-center">-</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-xl">
        <h3 className="bg-[#0a1f3c] text-white py-3 px-6 rounded-t-xl font-semibold uppercase text-sm mb-6 -mx-8 -mt-8">
          Variación de Ingresos por Director
        </h3>
        <div className="h-[600px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart 
              data={variationChartData} 
              margin={{ top: 20, right: 30, left: 20, bottom: 20 }} 
              layout="vertical"
            >
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
              <XAxis type="number" hide />
              <YAxis 
                dataKey="name" 
                type="category" 
                width={250} 
                fontSize={11} 
                fontWeight="bold" 
                axisLine={false} 
                tickLine={false} 
                dx={0}
              />
              <Tooltip 
                formatter={(v: number) => `S/ ${v.toLocaleString('es-PE')}`} 
                cursor={{fill: 'rgba(26,58,82,0.05)'}} 
              />
              <ReferenceLine x={0} stroke="#0a1f3c" strokeWidth={2} />
              <Bar dataKey="ingresoVariation" barSize={35}>
                {variationChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.ingresoVariation > 0 ? '#1f8fcc' : '#dc2626'} />
                ))}
                <LabelList 
                  dataKey="ingresoVariation" 
                  position="right" 
                  fontSize={11} 
                  fontWeight="black" 
                  fill="#0a1f3c" 
                  offset={10} 
                  formatter={(v: number) => formatValue(v)}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* MODAL DETALLE DE EMPLEADOS (PARA AUDITORÍA DE Q) */}
      {employeeListModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[600] flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className={`bg-white rounded-[2rem] w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 transition-all ${viewExcludedInModal ? 'border-4 border-red-500' : ''}`}>
              <div className={`${viewExcludedInModal ? 'bg-red-600' : 'bg-[#0a1f3c]'} p-6 text-white flex justify-between items-center transition-colors`}>
                 <div className="flex items-center gap-4">
                    {viewExcludedInModal ? <AlertCircle size={28} /> : <List size={28} className="text-yellow-400" />}
                    <div>
                      <h2 className="text-xl font-semibold uppercase leading-none">
                        {viewExcludedInModal ? 'Registros Excluidos' : employeeListModal.title}
                      </h2>
                      <p className={`text-[10px] font-bold mt-2 tracking-widest uppercase ${viewExcludedInModal ? 'text-red-100' : 'text-blue-300'}`}>
                        {viewExcludedInModal 
                          ? `Colaboradores del área que no cumplen filtros actuales (Total: ${currentModalList.length})`
                          : `Listado Visible para Validación (Total: ${currentModalList.length})`
                        }
                      </p>
                    </div>
                 </div>
                 <div className="flex items-center gap-2">
                    {excludedEmployeesInModal.length > 0 && (
                      <button 
                        onClick={() => setViewExcludedInModal(!viewExcludedInModal)}
                        className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase flex items-center gap-2 transition-all ${viewExcludedInModal ? 'bg-white text-red-600' : 'bg-red-600 text-white hover:bg-red-700'}`}
                      >
                         {viewExcludedInModal ? <List size={16} /> : <EyeOff size={16} />}
                         {viewExcludedInModal ? 'Ver Incluidos' : `Ver ${excludedEmployeesInModal.length} Excluidos`}
                      </button>
                    )}
                    <button 
                       onClick={handleDownloadExcel}
                       className="p-2 bg-green-600 hover:bg-green-700 text-white rounded-full transition-colors shadow-lg"
                       title="Descargar Excel (.xls)"
                    >
                       <Download size={20} />
                    </button>
                    <button onClick={() => setEmployeeListModal(null)} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={28} /></button>
                 </div>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-gray-50">
                 <table className="w-full text-left border-collapse text-[11px] bg-white rounded-xl shadow-sm border border-gray-100">
                    <thead className={`sticky top-0 text-white z-10 ${viewExcludedInModal ? 'bg-red-600' : 'bg-[#0a1f3c]'}`}>
                       <tr>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">DNI</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Nombre Completo</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Campaña</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Estado</th>
                          <th className="py-3 px-4 text-right font-semibold uppercase tracking-widest">Costo Total</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                       {currentModalList.sort((a,b) => b.costoMesActual - a.costoMesActual).map((emp, i) => (
                         <tr key={i} className={`transition-colors ${viewExcludedInModal ? 'hover:bg-red-50' : 'hover:bg-blue-50'}`}>
                            <td className="py-3 px-4 font-bold text-gray-600">{emp.id}</td>
                            <td className={`py-3 px-4 font-semibold ${viewExcludedInModal ? 'text-red-800' : 'text-[#0a1f3c]'}`}>{emp.nombre}</td>
                            <td className="py-3 px-4 text-gray-600 uppercase">{emp.campaña}</td>
                            <td className="py-3 px-4">
                               <span className={`px-2 py-1 rounded-full text-[9px] font-semibold uppercase ${emp.estado === 'Activo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                 {emp.estado}
                               </span>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-blue-600">S/ {formatValue(emp.costoMesActual)}</td>
                         </tr>
                       ))}
                       {currentModalList.length === 0 && (
                         <tr>
                           <td colSpan={5} className="py-8 text-center text-gray-400 font-bold">No hay registros para mostrar.</td>
                         </tr>
                       )}
                    </tbody>
                 </table>
              </div>
               <div className="p-4 bg-gray-100 border-t border-gray-200 text-right">
                 <p className="text-[10px] font-bold text-gray-500 uppercase">
                   Puede comparar esta lista con su Excel para identificar registros faltantes.
                 </p>
              </div>
           </div>
        </div>
      )}

      {/* MODAL DE NUEVOS EMPLEADOS */}
      {/* MODAL DE EVOLUCIÓN HISTÓRICA PARA DIRECTORES - REDISEÑADO PARA VISTA ÚNICA */}
      {selectedDirectorHistory && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[500] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2.5rem] w-full max-w-[95vw] h-[95vh] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">
            <div className="bg-[#0a1f3c] p-5 text-white flex justify-between items-center shadow-lg shrink-0">
              <div className="flex items-center gap-4">
                <div className="bg-white/10 p-2 rounded-xl border border-white/20">
                  <TrendingUp size={24} className="text-blue-400" />
                </div>
                <div>
                  <h2 className="text-2xl font-semibold uppercase tracking-tighter leading-none">Evolución Histórica: {selectedDirectorHistory}</h2>
                  <p className="text-[9px] font-bold text-blue-300 mt-1 tracking-[0.1em] uppercase">Consolidado de Costos e Ingresos (GID 0)</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedDirectorHistory(null)} 
                className="p-2 hover:bg-white/10 rounded-full transition-all text-white/60 hover:text-white"
              >
                <X size={28} />
              </button>
            </div>
            
            <div className="flex-1 flex flex-col p-6 bg-gray-50 space-y-4 overflow-hidden">
              {/* Tarjetas de Resumen en una línea compacta */}
              <div className="grid grid-cols-3 gap-4 shrink-0">
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-red-50 p-3 rounded-xl text-red-600 group-hover:bg-red-600 group-hover:text-white transition-all">
                    <DollarSign size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Costo Acumulado</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">S/ {formatValue(directorHistoryStats.totalCost)}</p>
                  </div>
                </div>
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-green-50 p-3 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-all">
                    <DollarSign size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Ingreso Acumulado</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">S/ {formatValue(directorHistoryStats.totalIngreso)}</p>
                  </div>
                </div>
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-blue-50 p-3 rounded-xl text-blue-600 group-hover:bg-blue-600 group-hover:text-white transition-all">
                    <Calculator size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Margen Promedio</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">S/ {formatValue(directorHistoryStats.avgMargin)}</p>
                  </div>
                </div>
              </div>

              {/* Contenedor del Gráfico que ocupa el resto del espacio */}
              <div className="flex-1 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl flex flex-col min-h-0">
                <div className="flex justify-between items-center mb-4 shrink-0">
                  <h3 className="text-xs font-semibold text-[#0a1f3c] uppercase tracking-wider flex items-center gap-2">
                    <TrendingUp size={16} className="text-blue-500" /> Tendencia: Costos Vs. Ingresos
                  </h3>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-[#0a1f3c] rounded-full"></div>
                      <span className="text-[9px] font-semibold uppercase text-gray-400">Costo (Eje Izq)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-[#1f8fcc] rounded-full"></div>
                      <span className="text-[9px] font-semibold uppercase text-gray-400">Ingreso (Eje Izq)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-[#3b82f6] rounded-full"></div>
                      <span className="text-[9px] font-semibold uppercase text-gray-400">Margen (Eje Der)</span>
                    </div>
                  </div>
                </div>
                <div className="flex-1 min-h-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={directorHistory} margin={{ top: 30, right: 30, left: 20, bottom: 20 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f5f5f5" />
                      <XAxis 
                        dataKey="name" 
                        fontSize={9} 
                        fontWeight="black" 
                        axisLine={false} 
                        tickLine={false} 
                        dy={10}
                        className="uppercase"
                      />
                      {/* Eje Izquierdo para Costos e Ingresos */}
                      <YAxis yAxisId="left" hide domain={[0, 'auto']} />
                      {/* Eje Derecho para Margen */}
                      <YAxis yAxisId="right" orientation="right" hide domain={['auto', 'auto']} />
                      
                      <Tooltip 
                        cursor={{fill: 'rgba(26,58,82,0.02)'}}
                        content={({ active, payload, label }) => {
                          if (active && payload && payload.length) {
                            return (
                              <div className="bg-[#0a1f3c] p-4 rounded-xl shadow-2xl border border-white/10 text-white min-w-[180px]">
                                <p className="text-[9px] font-semibold text-blue-300 uppercase tracking-widest mb-2 border-b border-white/10 pb-1">{label}</p>
                                <div className="space-y-1.5">
                                  <div className="flex justify-between gap-4">
                                    <span className="text-[9px] font-bold text-white/60">COSTO:</span>
                                    <span className="text-xs font-semibold">S/ {formatValue(payload[0].value as number)}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-[9px] font-bold text-white/60">INGRESO:</span>
                                    <span className="text-xs font-semibold text-[#1f8fcc]">S/ {formatValue(payload[1].value as number)}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-[9px] font-bold text-white/60">MARGEN:</span>
                                    <span className="text-xs font-semibold text-[#3b82f6]">S/ {formatValue(payload[2].value as number)}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '9px', fontWeight: '600' }} />
                      
                      <Bar yAxisId="left" dataKey="costo" name="Costo Total" fill="#0a1f3c" radius={[4, 4, 0, 0]} barSize={35}>
                        <LabelList 
                          dataKey="costo" 
                          content={<CustomLabelWithBG fill="#0a1f3c" isCurrency={true} />} 
                        />
                      </Bar>
                      
                      <Bar yAxisId="left" dataKey="ingreso" name="Ingreso Total" fill="#1f8fcc" radius={[4, 4, 0, 0]} barSize={35}>
                        <LabelList 
                          dataKey="ingreso" 
                          content={<CustomLabelWithBG fill="#1f8fcc" isCurrency={true} />} 
                        />
                      </Bar>

                      <Line 
                        yAxisId="right" 
                        type="monotone" 
                        dataKey="margin" 
                        name="Margen" 
                        stroke="#3b82f6" 
                        strokeWidth={3} 
                        dot={{ r: 4, fill: '#3b82f6', strokeWidth: 0 }} 
                        activeDot={{ r: 6, fill: '#3b82f6' }}
                      >
                         <LabelList 
                          dataKey="margin" 
                          content={<CustomLabelWithBG fill="#3b82f6" isCurrency={true} />} 
                        />
                      </Line>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
            
            <div className="bg-blue-50 p-4 rounded-xl flex items-center gap-3 text-blue-800 border border-blue-100 shrink-0">
                <TrendingUp size={16} className="text-blue-400" />
                <p className="text-[9px] font-bold uppercase tracking-wide">
                  Análisis consolidado de costos directos e ingresos. Las etiquetas de datos utilizan escalas independientes para mayor legibilidad.
                </p>
              </div>
            </div>
          </div>
        )}
      {sinPlanillaModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl max-h-[90vh] flex flex-col overflow-hidden border border-gray-100">
            <div className="bg-[#0a1f3c] text-white p-6 flex justify-between items-center shrink-0">
              <div>
                <h3 className="text-xl font-semibold tracking-tight uppercase flex items-center gap-2">
                  <List size={20} className="text-blue-400" />
                  Ingresos sin Planilla
                </h3>
                <p className="text-xs text-blue-200 mt-1 font-bold uppercase tracking-wider">
                  Detalle de ingresos tipificados como "SIN COSTO PLANILLA"
                </p>
              </div>
              <button 
                onClick={() => setSinPlanillaModalOpen(false)}
                className="text-white/70 hover:text-white hover:bg-white/10 p-2 rounded-xl transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            
            <div className="p-6 overflow-auto flex-1 bg-gray-50/50">
              <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
                <table className="w-full text-xs text-left">
                  <thead className="bg-gray-50 border-b border-gray-200 text-gray-500 font-semibold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Año</th>
                      <th className="py-3 px-4">Mes</th>
                      <th className="py-3 px-4">Campaña</th>
                      <th className="py-3 px-4">Centro de Costo</th>
                      <th className="py-3 px-4 text-right">Ingreso</th>
                      <th className="py-3 px-4">Estado Factura</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {ingresosData.filter(row => row.conCostoPlanilla === 'SIN COSTO PLANILLA' && row.mes === selectedMonth && row.año === selectedYear).map((row, idx) => (
                      <tr key={idx} className="hover:bg-blue-50/50 transition-colors">
                        <td className="py-2 px-4 font-bold text-gray-700">{row.año}</td>
                        <td className="py-2 px-4 font-bold text-gray-700">{row.mes}</td>
                        <td className="py-2 px-4 font-bold text-gray-900">{row.campaña}</td>
                        <td className="py-2 px-4 text-gray-600">{row.centroCosto}</td>
                        <td className="py-2 px-4 text-right font-semibold text-green-600">S/ {formatValue(row.ingreso)}</td>
                        <td className="py-2 px-4">
                          <span className="bg-gray-100 text-gray-600 px-2 py-1 rounded-md text-[10px] font-bold uppercase">
                            {row.estadoFactura || '-'}
                          </span>
                        </td>
                      </tr>
                    ))}
                    {ingresosData.filter(row => row.conCostoPlanilla === 'SIN COSTO PLANILLA' && row.mes === selectedMonth && row.año === selectedYear).length === 0 && (
                      <tr>
                        <td colSpan={6} className="py-8 text-center text-gray-400 font-bold">
                          No se encontraron ingresos sin planilla para este periodo.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DE VARIACIÓN TOP 5 / TOP 10 */}
      {variationModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className={`bg-white rounded-[2rem] w-full ${evolutivoView === 'DISTRIBUCION' ? 'max-w-[95vw]' : 'max-w-7xl'} shadow-2xl overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 transition-all duration-300`}>
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-start">
              <div>
                <h2 className="text-xl font-semibold uppercase">Análisis de Variación — Costo de Planilla</h2>
                <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">
                  {selectedMonth} {selectedYear} vs {previousPeriod ? `${previousPeriod.mes} ${previousPeriod.año}` : 'Mes anterior'}
                </p>
              </div>
              <button onClick={() => { setVariationModalOpen(false); setEvolutivoEntity(null); }} className="text-white hover:text-red-300 transition-colors ml-4 mt-1">
                <X size={24} />
              </button>
            </div>

            {!evolutivoEntity ? (
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50 gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setVariationModalView('grupos')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all ${variationModalView === 'grupos' ? 'bg-[#0a1f3c] text-white shadow' : 'bg-white text-[#0a1f3c] border border-gray-200 hover:bg-gray-100'}`}
                  >
                    Ver por Grupos (Top 5)
                  </button>
                  <button
                    onClick={() => setVariationModalView('campañas')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all ${variationModalView === 'campañas' ? 'bg-[#0a1f3c] text-white shadow' : 'bg-white text-[#0a1f3c] border border-gray-200 hover:bg-gray-100'}`}
                  >
                    Ver por Campañas (Top 10)
                  </button>
                  <button
                    onClick={() => setVariationModalView('altas')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all ${variationModalView === 'altas' ? 'bg-[#0a1f3c] text-white shadow' : 'bg-white text-[#0a1f3c] border border-gray-200 hover:bg-gray-100'}`}
                  >
                    Variación ≥ S/ 8,000
                  </button>
                </div>
                <button
                  onClick={handleDownloadVariationExcel}
                  className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-xl text-xs font-semibold uppercase shadow transition-colors"
                >
                  <Download size={14} />
                  Descargar Resumen
                </button>
              </div>
            ) : (
              <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 bg-gray-50 gap-4 flex-wrap">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setEvolutivoEntity(null)}
                    className="px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all bg-gray-200 text-gray-700 hover:bg-gray-300 mr-2"
                  >
                    Volver
                  </button>
                  <button
                    onClick={() => setEvolutivoView('EVOLUTIVO')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all ${evolutivoView === 'EVOLUTIVO' ? 'bg-[#0a1f3c] text-white shadow' : 'bg-white text-[#0a1f3c] border border-gray-200 hover:bg-gray-100'}`}
                  >
                    EVOLUTIVO
                  </button>
                  <button
                    onClick={() => setEvolutivoView('COMPARATIVA')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all ${evolutivoView === 'COMPARATIVA' ? 'bg-[#0a1f3c] text-white shadow' : 'bg-white text-[#0a1f3c] border border-gray-200 hover:bg-gray-100'}`}
                  >
                    COMPARATIVA
                  </button>
                  <button
                    onClick={() => setEvolutivoView('DISTRIBUCION')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-all ${evolutivoView === 'DISTRIBUCION' ? 'bg-[#0a1f3c] text-white shadow' : 'bg-white text-[#0a1f3c] border border-gray-200 hover:bg-gray-100'}`}
                  >
                    % DISTRIBUCIÓN
                  </button>
                </div>
                <h3 className="text-sm font-semibold text-[#0a1f3c] uppercase">{evolutivoEntity.name}</h3>
              </div>
            )}

            {!evolutivoEntity && (
              <div className="mx-6 mt-4 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-start gap-3">
                <Info size={16} className="text-blue-500 mt-0.5 shrink-0" />
                <p className="text-[11px] text-blue-700 font-semibold">
                  Puede descargar la planilla completa desde la vista <span className="font-semibold text-[#0a1f3c]">"Detalle de Planilla"</span> en la barra lateral izquierda.
                </p>
              </div>
            )}

            <div className="overflow-y-auto flex-1 px-6 py-4 space-y-6">
              {!evolutivoEntity ? (() => {
                const isGrupos = variationModalView === 'grupos';
                const data = isGrupos ? variationModalData.grupos : variationModalData.campañas;
                const topN = isGrupos ? 5 : 10;
                const fmt = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                const TableSection = ({ title, rows, isTop }: { title: string; rows: typeof data.top; isTop: boolean }) => (
                  <div>
                    <h3 className={`text-xs font-semibold uppercase tracking-wider mb-2 flex items-center gap-2 ${isTop ? 'text-red-600' : 'text-green-700'}`}>
                      <span className={`w-3 h-3 rounded-full ${isTop ? 'bg-red-500' : 'bg-green-500'}`} />
                      {title}
                    </h3>
                    <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden">
                      <thead>
                        <tr className={`text-white font-semibold uppercase text-center ${isTop ? 'bg-red-600' : 'bg-green-700'}`}>
                          <th className="py-2 px-3 text-left">#</th>
                          <th className="py-2 px-3 text-left">{isGrupos ? 'Grupo' : 'Campaña'}</th>
                          <th className="py-2 px-3">Costo {previousPeriod?.mes || 'Mes Anterior'}</th>
                          <th className="py-2 px-3">Costo {selectedMonth}</th>
                          <th className="py-2 px-3">Variación</th>
                          <th className="py-2 px-3">% Variación</th>
                          <th className="py-2 px-3 border-l border-white/30">HC Efectivo {previousPeriod?.mes || 'Ant.'}</th>
                          <th className="py-2 px-3">HC Efectivo {selectedMonth}</th>
                          <th className="py-2 px-3">Var. HC</th>
                          <th className="py-2 px-3">% Var. HC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {rows.map((r, i) => (
                          <tr key={r.name} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                            <td className={`py-2 px-3 font-semibold text-center ${isTop ? 'text-red-500' : 'text-green-600'}`}>{i + 1}</td>
                            <td 
                              className="py-2 px-3 font-bold uppercase cursor-pointer hover:underline text-blue-600"
                              onClick={() => setEvolutivoEntity({ name: r.name, type: variationModalView })}
                            >
                              {r.name}
                            </td>
                            <td className="py-2 px-3 text-right text-gray-600">{fmt(r.prev)}</td>
                            <td className="py-2 px-3 text-right text-gray-800 font-bold">{fmt(r.actual)}</td>
                            <td className={`py-2 px-3 text-right font-semibold ${isTop ? 'text-red-600' : 'text-green-700'}`}>
                              {r.variation > 0 ? '+' : ''}{fmt(r.variation)}
                            </td>
                            <td className={`py-2 px-3 text-center font-semibold ${isTop ? 'text-red-600' : 'text-green-700'}`}>
                              {r.variationPct > 0 ? '+' : ''}{r.variationPct.toFixed(2)}%
                            </td>
                            <td className="py-2 px-3 text-center text-gray-600 border-l border-gray-200">{r.hcPrev.toLocaleString()}</td>
                            <td className="py-2 px-3 text-center text-gray-800 font-bold">{r.hcActual.toLocaleString()}</td>
                            <td className={`py-2 px-3 text-center font-semibold ${r.hcVariation > 0 ? 'text-red-600' : r.hcVariation < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                              {r.hcVariation > 0 ? '+' : ''}{r.hcVariation}
                            </td>
                            <td className={`py-2 px-3 text-center font-semibold ${r.hcVariation > 0 ? 'text-red-600' : r.hcVariation < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                              {r.hcVariation > 0 ? '+' : ''}{r.hcVariationPct.toFixed(2)}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                );
                
                if (variationModalView === 'altas') {
                  return (
                    <div className="space-y-8">
                      <TableSection 
                        title="Campañas que incrementaron ≥ S/ 8,000" 
                        rows={variationModalData.altasIncremento} 
                        isTop={true} 
                      />
                      <TableSection 
                        title="Campañas que redujeron ≥ S/ 8,000" 
                        rows={variationModalData.altasReduccion} 
                        isTop={false} 
                      />
                    </div>
                  );
                }
                
                return (
                  <div className="space-y-8">
                    <TableSection title={`Top ${topN} que más incrementaron`} rows={data.top} isTop={true} />
                    <TableSection title={`Top ${topN} que más redujeron`} rows={data.bottom} isTop={false} />
                  </div>
                );
              })() : (() => {
                if (!evolutivoData) return null;
                const fmt = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
                
                if (evolutivoView === 'COMPARATIVA' || evolutivoView === 'DISTRIBUCION') {
                  const { prevMonthStr, currentMonthStr, metrics, dataByMonth } = evolutivoData;
                  const prevData = prevMonthStr ? dataByMonth[prevMonthStr] : null;
                  const currData = dataByMonth[currentMonthStr];

                  const allConcepts = metrics.filter(m => m.key !== 'costoMesActual' && m.key !== 'totalDescuentos');
                  const totalPrev = allConcepts.reduce((sum, m) => sum + Math.max(0, prevData ? prevData[m.key] || 0 : 0), 0);
                  const totalCurr = allConcepts.reduce((sum, m) => sum + Math.max(0, currData ? currData[m.key] || 0 : 0), 0);

                  return (
                    <div className="space-y-6">
                      {evolutivoView === 'DISTRIBUCION' && (
                        <div className="bg-white p-4 rounded-xl border border-gray-100 shadow-sm overflow-x-auto">
                          <table className="w-full text-[11px] border-collapse">
                            <thead>
                              <tr className="bg-[#0a1f3c] text-white font-bold uppercase text-center">
                                <th className="py-2 px-3 text-left sticky top-0 z-10">Concepto</th>
                                <th className="py-2 px-3 sticky top-0 z-10">{prevMonthStr ? prevMonthStr.toUpperCase() : 'MES ANTERIOR'}</th>
                                <th className="py-2 px-3 sticky top-0 z-10">% Dist.</th>
                                <th className="py-2 px-3 sticky top-0 z-10">{currentMonthStr.toUpperCase()}</th>
                                <th className="py-2 px-3 sticky top-0 z-10">% Dist.</th>
                                <th className="py-2 px-3 sticky top-0 z-10">Variación</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-gray-100">
                              {allConcepts.map(m => {
                                const valPrev = Math.max(0, prevData ? prevData[m.key] || 0 : 0);
                                const valCurr = Math.max(0, currData ? currData[m.key] || 0 : 0);
                                const pctPrev = totalPrev > 0 ? (valPrev / totalPrev) * 100 : 0;
                                const pctCurr = totalCurr > 0 ? (valCurr / totalCurr) * 100 : 0;
                                const diff = valCurr - valPrev;
                                const diffPct = valPrev > 0 ? (diff / valPrev) * 100 : 0;
                                
                                if (valPrev === 0 && valCurr === 0) return null;
                                
                                return (
                                  <tr key={m.key} className="hover:bg-gray-50">
                                    <td className="py-2 px-3 font-semibold text-gray-800">{m.label}</td>
                                    <td className={`py-2 px-3 text-right ${valPrev === 0 ? 'bg-gray-100 text-gray-400' : 'text-gray-600'}`}>S/ {formatValue(valPrev)}</td>
                                    <td className={`py-2 px-3 text-right ${valPrev === 0 ? 'bg-gray-100 text-gray-400' : 'text-gray-600'}`}>{pctPrev.toFixed(2)}%</td>
                                    <td className={`py-2 px-3 text-right ${valCurr === 0 ? 'bg-gray-100 text-gray-400' : 'text-gray-800 font-semibold'}`}>S/ {formatValue(valCurr)}</td>
                                    <td className={`py-2 px-3 text-right ${valCurr === 0 ? 'bg-gray-100 text-gray-400' : 'text-[#0a1f3c] font-semibold'}`}>{pctCurr.toFixed(2)}%</td>
                                    <td className={`py-2 px-3 text-right font-semibold ${diff > 0 ? 'text-red-600' : diff < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                                      {diff > 0 ? '+' : ''}{diffPct.toFixed(2)}%
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                            <tfoot>
                              <tr className="bg-gray-50 font-bold text-[#0a1f3c]">
                                <td className="py-2 px-3">TOTAL</td>
                                <td className="py-2 px-3 text-right">S/ {formatValue(totalPrev)}</td>
                                <td className="py-2 px-3 text-right">100.00%</td>
                                <td className="py-2 px-3 text-right">S/ {formatValue(totalCurr)}</td>
                                <td className="py-2 px-3 text-right">100.00%</td>
                                <td className="py-2 px-3 text-right">
                                  {totalCurr - totalPrev > 0 ? '+' : ''}{totalPrev > 0 ? (((totalCurr - totalPrev) / totalPrev) * 100).toFixed(2) : '0.00'}%
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      )}

                      {evolutivoView === 'COMPARATIVA' && (
                        <div className="overflow-x-auto max-h-[60vh]">
                          <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden">
                          <thead>
                            <tr className="bg-[#0a1f3c] text-white font-bold uppercase text-center">
                              <th className="py-2 px-3 text-left sticky top-0 z-10 bg-[#0a1f3c]">Métrica</th>
                              {metrics.map(m => (
                                <th key={m.key} className="py-2 px-3 sticky top-0 z-10 bg-[#0a1f3c]">{m.label}</th>
                              ))}
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-100">
                            <tr className="bg-white hover:bg-gray-50">
                              <td className="py-2 px-3 font-semibold uppercase">{prevMonthStr ? prevMonthStr.toUpperCase() : 'MES ANTERIOR'}</td>
                              {metrics.map(m => (
                                <td key={m.key} className="py-2 px-3 text-right text-gray-600">
                                  {prevData ? fmt(prevData[m.key] || 0) : 'S/ 0.00'}
                                </td>
                              ))}
                            </tr>
                            <tr className="bg-gray-50 hover:bg-gray-100">
                              <td className="py-2 px-3 font-semibold uppercase">{currentMonthStr.toUpperCase()}</td>
                              {metrics.map(m => (
                                <td key={m.key} className="py-2 px-3 text-right text-gray-800 font-semibold">
                                  {currData ? fmt(currData[m.key] || 0) : 'S/ 0.00'}
                                </td>
                              ))}
                            </tr>
                            <tr className="bg-white hover:bg-gray-50">
                              <td className="py-2 px-3 font-semibold uppercase">Variación</td>
                              {metrics.map(m => {
                                const prev = prevData ? (prevData[m.key] || 0) : 0;
                                const curr = currData ? (currData[m.key] || 0) : 0;
                                const diff = curr - prev;
                                return (
                                  <td key={m.key} className={`py-2 px-3 text-right font-semibold ${diff > 0 ? 'text-red-600' : diff < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                                    {diff > 0 ? '+' : ''}{fmt(diff)}
                                  </td>
                                );
                              })}
                            </tr>
                            <tr className="bg-gray-50 hover:bg-gray-100">
                              <td className="py-2 px-3 font-semibold uppercase">% Variación</td>
                              {metrics.map(m => {
                                const prev = prevData ? (prevData[m.key] || 0) : 0;
                                const curr = currData ? (currData[m.key] || 0) : 0;
                                const diff = curr - prev;
                                const pct = prev > 0 ? (diff / prev) * 100 : 0;
                                return (
                                  <td key={m.key} className={`py-2 px-3 text-right font-semibold ${diff > 0 ? 'text-red-600' : diff < 0 ? 'text-green-700' : 'text-gray-400'}`}>
                                    {diff > 0 ? '+' : ''}{pct.toFixed(2)}%
                                  </td>
                                );
                              })}
                            </tr>
                          </tbody>
                        </table>
                      </div>
                      )}
                    </div>
                  );
                } else {
                  // EVOLUTIVO
                  const { months, metrics, dataByMonth } = evolutivoData;
                  return (
                    <div className="overflow-x-auto max-h-[60vh]">
                      <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden">
                        <thead>
                          <tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                            <th className="py-2 px-3 text-left sticky top-0 z-10 bg-[#0a1f3c]">Mes</th>
                            {metrics.map(m => (
                              <th key={m.key} className="py-2 px-3 sticky top-0 z-10 bg-[#0a1f3c]">{m.label}</th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {[...months].reverse().map((month, i) => {
                            const monthData = dataByMonth[month];
                            return (
                              <tr key={month} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                                <td className="py-2 px-3 font-semibold uppercase">{month}</td>
                                {metrics.map(m => {
                                  const val = monthData[m.key] || 0;
                                  return (
                                    <td key={m.key} className={`py-2 px-3 text-right ${val === 0 ? 'bg-gray-100 text-gray-400' : 'text-gray-800'}`}>
                                      {val === 0 ? '-' : fmt(val)}
                                    </td>
                                  );
                                })}
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                }
              })()}
            </div>
          </div>
        </div>
      )}

      {/* MODAL EVOLUTIVO COSTO PLANILLA */}
      {evolutivoCostoModal && (() => {
        const fmt = (n: number) => `S/ ${n.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        return (
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-2 animate-in fade-in duration-200">
            <div className="bg-white rounded-[2rem] w-full max-w-[92vw] shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
              <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center">
                <div className="flex items-center gap-3">
                  <TrendingUp size={22} />
                  <div>
                    <h2 className="text-xl font-semibold uppercase">Evolutivo — Costo de Planilla</h2>
                    <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">Costo Total · Headcount Efectivo — Mes a Mes</p>
                  </div>
                </div>
                <button onClick={() => setEvolutivoCostoModal(false)} className="text-white hover:text-red-300 transition-colors"><X size={24} /></button>
              </div>
              <div className="overflow-y-auto flex-1 p-6 space-y-6">
                <div className="h-[380px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={evolutivoCostoData} margin={{ top: 30, right: 40, left: 10, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 10, fontWeight: 600 }} />
                      <YAxis yAxisId="left" tick={{ fontSize: 10 }} tickFormatter={(v) => `S/${(v/1000).toFixed(0)}k`} />
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} tickFormatter={(v) => v.toLocaleString()} />
                      <Tooltip formatter={(v: any, n: string) => [n === 'Costo' ? fmt(v) : v.toLocaleString(), n]} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                      <Bar yAxisId="left" dataKey="costo" name="Costo" fill="#0a1f3c" opacity={0.85} radius={[4,4,0,0]} barSize={28}>
                        <LabelList dataKey="costo" position="top" style={{ fontSize: 9, fontWeight: 700, fill: '#0a1f3c' }} formatter={(v: any) => `S/${(v/1000).toFixed(0)}k`} />
                      </Bar>
                      <Line yAxisId="right" type="monotone" dataKey="hc" name="HC Efectivo" stroke="#1f8fcc" strokeWidth={2.5} dot={{ r: 4, fill: '#1f8fcc' }}>
                        <LabelList dataKey="hc" position="top" style={{ fontSize: 9, fontWeight: 700, fill: '#1f8fcc' }} formatter={(v: any) => v.toLocaleString()} />
                      </Line>
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden">
                    <thead>
                      <tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                        <th className="py-2 px-4 text-left">Período</th>
                        <th className="py-2 px-4">Costo Total</th>
                        <th className="py-2 px-4">HC Efectivo</th>
                        <th className="py-2 px-4">Costo Per Cápita</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {[...evolutivoCostoData].reverse().map((row, i) => (
                        <tr key={row.label} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="py-2 px-4 font-semibold uppercase">{row.label}</td>
                          <td className="py-2 px-4 text-right font-bold text-[#0a1f3c]">{fmt(row.costo)}</td>
                          <td className="py-2 px-4 text-center text-green-700 font-semibold">{row.hc.toLocaleString()}</td>
                          <td className="py-2 px-4 text-right text-gray-600">{row.hc > 0 ? fmt(row.costo / row.hc) : '-'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      </div>
    );
  };