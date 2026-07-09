import React, { useState, useMemo } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  Cell, ReferenceLine, LabelList, CartesianGrid, ComposedChart, Line, Legend, Treemap, LineChart
} from 'recharts';
import { Employee } from '../types';
import { 
  PlusSquare, MinusSquare, X, TrendingUp, Users, DollarSign, Calculator, Info, AlertCircle, List, Download, EyeOff
} from 'lucide-react';

interface CostosDashboardProps {
  data: Employee[];
  allData: Employee[];
  selectedMonths: string[];
  selectedYears: string[];
  selectedDirectors: string[];
  selectedCampaigns: string[];
  selectedStatuses: string[];
  isSubGerenteView?: boolean;
}

interface HierarchyNode {
  id: string;
  name: string;
  originalName?: string;
  level: number;
  prev: number;
  actual: number;
  qPrev: number;
  qActual: number;
  variation: number;
  variationPct: number;
  qVariation: number;
  acPrev: number;
  acActual: number;
  children?: HierarchyNode[];
  // Propiedad para auditoría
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

export const CostosDashboard: React.FC<CostosDashboardProps> = ({ 
  allData, 
  selectedMonths, 
  selectedYears,
  selectedDirectors,
  selectedCampaigns,
  selectedStatuses,
  isSubGerenteView = false
}) => {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [selectedDirectorHistory, setSelectedDirectorHistory] = useState<string | null>(null);
  const [sortConfig, setSortConfig] = useState<{ key: string; dir: 'asc' | 'desc' } | null>(null);
  const [variationModalOpen, setVariationModalOpen] = useState(false);
  const [variationModalView, setVariationModalView] = useState<'grupos' | 'campañas'>('grupos');
  const [evolutivoEntity, setEvolutivoEntity] = useState<{ name: string, type: 'grupos' | 'campañas' } | null>(null);
  const [evolutivoView, setEvolutivoView] = useState<'EVOLUTIVO' | 'COMPARATIVA' | 'DISTRIBUCION'>('COMPARATIVA');
  const [evolutivoCostoModal, setEvolutivoCostoModal] = useState(false);
  const [costoEvolutivoModal, setCostoEvolutivoModal] = useState(false);

  // Nuevo estado para el modal de detalle de empleados
  const [employeeListModal, setEmployeeListModal] = useState<{ title: string, employees: Employee[], filterContext?: { [key: string]: any } } | null>(null);
  const [viewExcludedInModal, setViewExcludedInModal] = useState(false);
  
  // Nuevo estado para el modal de "Nuevos"
  const [newEmployeesModal, setNewEmployeesModal] = useState<{ title: string, employees: (Employee & { isTraslado?: boolean, campañaAnterior?: string })[], type: 'HEADCOUNT' | 'AGENTES_EFECTIVOS' } | null>(null);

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

  // Evolutivo mes a mes de Costo Planilla
  const costoEvolutivoData = useMemo(() => {
    const MONTH_ORDER_C = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
    const byKey: Record<string, { label: string; costo: number; hcEfectivo: number }> = {};
    filteredHistoricalData.forEach(e => {
      const key = `${e.año}-${MONTH_ORDER_C.indexOf(e.mes).toString().padStart(2,'0')}`;
      const label = `${e.mes.substring(0,3)} ${e.año}`;
      if (!byKey[key]) byKey[key] = { label, costo: 0, hcEfectivo: 0 };
      byKey[key].costo += e.costoMesActual;
      byKey[key].hcEfectivo += (e.agentesEfectivos || 0);
    });
    return Object.entries(byKey)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => ({ ...v, hcEfectivo: Math.round(v.hcEfectivo) }));
  }, [filteredHistoricalData]);

  const summaryStats = useMemo(() => {
    const currentData = filteredHistoricalData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
    const prevData = previousPeriod ? filteredHistoricalData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año) : [];
    const totalCost = sumCurrency(currentData, e => e.costoMesActual);
    const prevCost = sumCurrency(prevData, e => e.costoMesActual);
    const costVariation = totalCost - prevCost;
    const costVariationPct = prevCost > 0 ? (costVariation / prevCost) * 100 : 0;
    const headcount = currentData.length;
    // HeadCount Efectivo = suma de la columna agentesEfectivos (igual que la tabla)
    const hcEfectivoActual = Math.round(currentData.reduce((sum, e) => sum + (e.agentesEfectivos || 0), 0));
    const hcEfectivoPrev = Math.round(prevData.reduce((sum, e) => sum + (e.agentesEfectivos || 0), 0));
    const hcVariation = hcEfectivoActual - hcEfectivoPrev;
    const hcVariationPct = hcEfectivoPrev > 0 ? (hcVariation / hcEfectivoPrev) * 100 : 0;
    return { 
      totalCost, 
      prevCost,
      costVariation,
      costVariationPct,
      headcount, 
      perCapita: headcount > 0 ? totalCost / headcount : 0, 
      active: hcEfectivoActual,
      prevActive: hcEfectivoPrev,
      hcVariation,
      hcVariationPct,
      ceased: currentData.filter(e => e.estado === 'Cesado').length 
    };
  }, [filteredHistoricalData, selectedMonth, selectedYear, previousPeriod]);

  const evolutivoCostoData = useMemo(() => {
    const MONTHS_EV = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
    const byMes: Record<string, { label: string; costoInt: number; hc: number }> = {};
    filteredHistoricalData.forEach(e => {
      const key = `${e.año}-${MONTHS_EV.indexOf(e.mes).toString().padStart(2,'0')}`;
      if (!byMes[key]) byMes[key] = { label: `${e.mes.substring(0,3)} ${e.año}`, costoInt: 0, hc: 0 };
      byMes[key].costoInt += Math.round((e.costoMesActual || 0) * 100);
      byMes[key].hc += (e.agentesEfectivos || 0);
    });
    return Object.entries(byMes).sort(([a],[b]) => a.localeCompare(b)).map(([,v]) => ({ 
      label: v.label, 
      costo: v.costoInt / 100, 
      hc: Math.round(v.hc) 
    }));
  }, [filteredHistoricalData]);

  const treeData = useMemo(() => {
    const currentMonthFiltered = filteredHistoricalData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
    const previousMonthFiltered = previousPeriod ? filteredHistoricalData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año) : [];
    
    const keyExtractors = isSubGerenteView 
      ? [
          (e: Employee) => String(e.director || 'SIN DIRECTOR'), // This is SubGerente
          (e: Employee) => e.grupo || 'OTROS',
          (e: Employee) => e.campaña || 'SIN CAMPAÑA',
          (e: Employee) => e.cargo || 'SIN CARGO',
          (e: Employee) => `${e.nombre} - ${e.planilla ? e.planilla.trim() : 'PLANILLA'}`
        ]
      : [
          (e: Employee) => String(e.director || 'SIN DIRECTOR'),
          (e: Employee) => e.grupo || 'OTROS',
          (e: Employee) => e.campaña || 'SIN CAMPAÑA',
          (e: Employee) => e.gerencia || 'SIN GERENCIA',
          (e: Employee) => e.cargo || 'SIN CARGO',
          (e: Employee) => `${e.nombre} - ${e.planilla ? e.planilla.trim() : 'PLANILLA'}`
        ];

    const filterContextKeys = isSubGerenteView 
      ? ['director', 'grupo', 'campaña', 'cargo', 'nombre']
      : ['director', 'grupo', 'campaña', 'gerencia', 'cargo', 'nombre'];

    const buildHierarchy = (currentEmps: Employee[], prevEmps: Employee[], levelIndex: number, currentIdPrefix: string, currentContext: any): HierarchyNode[] => {
      if (levelIndex >= keyExtractors.length) return [];
      
      const isLastLevel = levelIndex === keyExtractors.length - 1;
      const getVal = keyExtractors[levelIndex];
      const allKeys = new Set([
        ...currentEmps.map(getVal),
        ...prevEmps.map(getVal)
      ]);
      
      const childrenNodes = Array.from(allKeys).map(key => {
        const cEmps = currentEmps.filter(e => getVal(e) === key);
        const pEmps = prevEmps.filter(e => getVal(e) === key);
        const actual = sumCurrency(cEmps, e => e.costoMesActual);
        const prev = sumCurrency(pEmps, e => e.costoMesActual);
        const acActual = cEmps.reduce((acc, curr) => acc + (curr.agentesEfectivos || 0), 0);
        const acPrev = pEmps.reduce((acc, curr) => acc + (curr.agentesEfectivos || 0), 0);
        const originalName = isLastLevel ? (cEmps[0]?.nombre || pEmps[0]?.nombre || 'SIN NOMBRE') : undefined;
        
        const nextIdPrefix = `${currentIdPrefix}-${key}`;
        const nextContext = { ...currentContext, [filterContextKeys[levelIndex]]: key };

        let children: HierarchyNode[] | undefined;
        if (!isLastLevel) {
          children = buildHierarchy(cEmps, pEmps, levelIndex + 1, nextIdPrefix, nextContext);
          children.sort((a, b) => b.actual - a.actual);
        }

        return {
          id: `L${levelIndex}-${nextIdPrefix}`,
          name: key,
          originalName,
          level: isLastLevel ? 5 : levelIndex, // Keep last level as 5 to ensure formatting doesn't break if dependent on level 5 for employees
          actual,
          prev,
          qActual: cEmps.length,
          qPrev: pEmps.length,
          acActual,
          acPrev,
          variation: actual - prev,
          variationPct: prev > 0 ? ((actual - prev) / prev) * 100 : 0,
          qVariation: cEmps.length - pEmps.length,
          children,
          employees: cEmps,
          filterContext: nextContext
        };
      });
      return childrenNodes;
    };

    const result = buildHierarchy(currentMonthFiltered, previousMonthFiltered, 0, 'root', {});

    return result.filter(n => Math.abs(n.actual) > 0.01 || Math.abs(n.prev) > 0.01).sort((a,b) => b.actual - a.actual);
  }, [filteredHistoricalData, selectedMonth, selectedYear, previousPeriod, isSubGerenteView]);

  const toggleRow = (id: string) => {
    const newExpanded = new Set(expandedRows);
    if (newExpanded.has(id)) newExpanded.delete(id); else newExpanded.add(id);
    setExpandedRows(newExpanded);
  };

  const flattenedRows = useMemo(() => {
    const getVal = (row: HierarchyNode, key: string): number => {
      switch (key) {
        case 'prev': return row.prev;
        case 'actual': return row.actual;
        case 'variation': return row.variation;
        case 'variationPct': return row.variationPct;
        case 'qPrev': return row.qPrev;
        case 'qActual': return row.qActual;
        case 'qVariation': return row.qVariation;
        case 'acPrev': return row.acPrev;
        case 'acActual': return row.acActual;
        default: return 0;
      }
    };

    const sortNodes = (nodes: HierarchyNode[]): HierarchyNode[] => {
      if (!sortConfig) return nodes;
      return [...nodes].sort((a, b) => {
        if (sortConfig.key === 'name') {
          return sortConfig.dir === 'asc' ? a.name.localeCompare(b.name) : b.name.localeCompare(a.name);
        }
        const va = getVal(a, sortConfig.key);
        const vb = getVal(b, sortConfig.key);
        return sortConfig.dir === 'asc' ? va - vb : vb - va;
      });
    };

    const rows: HierarchyNode[] = [];
    const traverse = (nodes: HierarchyNode[]) => {
      const sorted = sortNodes(nodes);
      sorted.forEach(node => {
        rows.push(node);
        if (expandedRows.has(node.id) && node.children) traverse(node.children);
      });
    };
    traverse(treeData);
    return rows;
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
    return treeData.map(node => ({ name: node.name, variation: node.variation })).sort((a, b) => b.variation - a.variation);
  }, [treeData]);

  // Lógica para la evolución histórica del director seleccionado (GID 0 solamente)
  const directorHistory = useMemo(() => {
    if (!selectedDirectorHistory) return [];
    
    const records = allData.filter(e => e.director === selectedDirectorHistory);
    const monthsMap = new Map<string, { month: string, year: string, cost: number, count: number, ac: number }>();
    
    records.forEach(r => {
      const key = `${r.año}-${r.mes}`;
      if (!monthsMap.has(key)) {
        monthsMap.set(key, { month: r.mes, year: r.año, cost: 0, count: 0, ac: 0 });
      }
      const m = monthsMap.get(key)!;
      m.cost += r.costoMesActual;
      m.count += 1;
      m.ac += (r.agentesEfectivos || 0);
    });

    return Array.from(monthsMap.values())
      .map(m => ({
        name: `${m.month.substring(0, 3)} ${m.year}`,
        costo: m.cost,
        headcount: m.count,
        ac: m.ac,
        perCapita: m.count > 0 ? m.cost / m.count : 0,
        sortKey: `${m.year}-${MONTHS_ORDER.indexOf(m.month).toString().padStart(2, '0')}`
      }))
      .sort((a, b) => a.sortKey.localeCompare(b.sortKey));
  }, [allData, selectedDirectorHistory]);

  const directorHistoryStats = useMemo(() => {
    if (directorHistory.length === 0) return { total: 0, avgHeadcount: 0, avgPerCapita: 0, avgAC: 0 };
    const total = directorHistory.reduce((acc, curr) => acc + curr.costo, 0);
    const avgHeadcount = directorHistory.reduce((acc, curr) => acc + curr.headcount, 0) / directorHistory.length;
    const avgAC = directorHistory.reduce((acc, curr) => acc + curr.ac, 0) / directorHistory.length;
    const avgPerCapita = directorHistory.reduce((acc, curr) => acc + curr.perCapita, 0) / directorHistory.length;
    return { total, avgHeadcount, avgPerCapita, avgAC };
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

  const handleShowNewEmployees = (row: HierarchyNode, type: 'HEADCOUNT' | 'AGENTES_EFECTIVOS') => {
    if (!previousPeriod || !row.filterContext) return;
    
    const ctx = row.filterContext;
    
    // Empleados del mes actual
    let currentCandidates = allData.filter(e => e.mes === selectedMonth && e.año === selectedYear);
    // Empleados del mes anterior
    let prevCandidates = allData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año);
    
    // Aplicar filtros de contexto
    Object.entries(ctx).forEach(([key, val]) => {
      currentCandidates = currentCandidates.filter(e => e[key as keyof Employee] === val);
      prevCandidates = prevCandidates.filter(e => e[key as keyof Employee] === val);
    });
    
    // Filtrar por tipo
    if (type === 'AGENTES_EFECTIVOS') {
      currentCandidates = currentCandidates.filter(e => (e.agentesEfectivos || 0) > 0);
      prevCandidates = prevCandidates.filter(e => (e.agentesEfectivos || 0) > 0);
    }
    
    // Obtener los IDs del mes anterior en la misma campaña/contexto
    const prevIds = new Set(prevCandidates.map(e => e.id));
    
    // Obtener todos los empleados del mes anterior (sin filtros de contexto)
    const allPrevMonthEmployees = allData.filter(e => e.mes === previousPeriod.mes && e.año === previousPeriod.año);
    const allPrevMonthIdsMap = new Map(allPrevMonthEmployees.map(e => [e.id, e]));
    
    // Los nuevos son los que están en el mes actual pero no en el anterior (en este contexto)
    const newEmployees = currentCandidates.filter(e => !prevIds.has(e.id)).map(e => {
      const prevRecord = allPrevMonthIdsMap.get(e.id);
      if (prevRecord) {
        return { ...e, isTraslado: true, campañaAnterior: prevRecord.campaña || 'SIN CAMPAÑA' };
      }
      return { ...e, isTraslado: false, campañaAnterior: '-' };
    });
    
    setNewEmployeesModal({
      title: `Nuevos en ${type === 'HEADCOUNT' ? 'Headcount' : 'Agentes Efectivos'}: ${row.name}`,
      employees: newEmployees,
      type
    });
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-[#0a1f3c] rounded-t-xl p-4 flex flex-col md:flex-row justify-between items-center text-white shadow-lg gap-4">
        <div>
          <h2 className="text-3xl font-semibold tracking-tighter uppercase">Resumen Corporativo de Costos</h2>
          <div className="flex items-center gap-2 mt-1">
             <Info size={14} className="text-blue-300" />
             <p className="text-[10px] font-bold text-blue-100 uppercase tracking-wider">
               Fuente: GID 0 (Planilla General - Activos y Cesados)
             </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-4">
        {/* Card 1: Costo Planilla Mes Actual */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md hover:border-blue-300 transition-all relative cursor-pointer" onClick={() => setEvolutivoCostoModal(true)}>
          <div className="flex items-center gap-2 mb-1">
            <p className="text-[10px] font-bold text-blue-900 uppercase">Costo Planilla {selectedMonth}</p>
            <div className="relative group/tooltip">
              <Info size={12} className="text-gray-400 cursor-help" />
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-48 bg-[#0a1f3c] text-white text-[9px] p-2 rounded-lg opacity-0 group-hover/tooltip:opacity-100 pointer-events-none transition-opacity z-50 text-center font-bold">
                Suma total de la columna W del GID 0 para el mes seleccionado.
              </div>
            </div>
          </div>
          <p className="text-xl font-semibold text-[#0a1f3c]">S/ {formatValue(summaryStats.totalCost)}</p>
          <span className="text-[8px] text-blue-400 font-bold uppercase tracking-widest mt-1">Ver evolutivo →</span>
        </div>

        {/* Card 2: Costo Planilla Mes Anterior */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1">Costo Planilla {previousPeriod?.mes || 'Mes Anterior'}</p>
          <p className="text-xl font-semibold text-[#0a1f3c]">S/ {formatValue(summaryStats.prevCost)}</p>
        </div>

        {/* Card 3: Variación Costo Planilla + % */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1">Variación Costo Planilla</p>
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
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1">HeadCount Efectivo {selectedMonth}</p>
          <p className="text-xl font-semibold text-[#0a1f3c]">{summaryStats.active}</p>
        </div>

        {/* Card 5: HeadCount Efectivo Mes Anterior */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1">HeadCount Efectivo {previousPeriod?.mes || 'Mes Anterior'}</p>
          <p className="text-xl font-semibold text-[#0a1f3c]">{summaryStats.prevActive}</p>
        </div>

        {/* Card 6: Variación HeadCount Efectivo + % */}
        <div className="bg-white py-3 px-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center justify-center hover:shadow-md transition-all relative">
          <p className="text-[10px] font-bold text-blue-900 uppercase mb-1">Variación HeadCount Efectivo</p>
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
          <span>Jerarquía: {isSubGerenteView ? 'LÍDER / GRUPO / CAMPAÑA / CARGO / EMPLEADO' : 'DIRECTOR / GRUPO / CAMPAÑA / GERENCIA / CARGO / EMPLEADO'}</span>
          {previousPeriod && <span className="opacity-70">Comparando: {selectedMonth} {selectedYear} Vs {previousPeriod.mes} {previousPeriod.año}</span>}
        </div>
        <table className="w-full text-[10px] border-collapse">
          <thead className="bg-[#0a1f3c] text-white text-center font-semibold uppercase">
            <tr>
              <th className="py-3 px-4 text-left border-r border-white/10 cursor-pointer hover:bg-white/10" style={{ minWidth: '350px', width: '35%' }} onClick={() => handleSort('name')}>{isSubGerenteView ? 'LÍDER / GRUPO / CAMPAÑA / CARGO / EMPLEADO' : 'DIRECTOR / GRUPO / CAMPAÑA / GERENCIA / CARGO / EMPLEADO'}<SortIcon col="name" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('prev')}>COSTO PLANILLA<br/>{previousPeriod?.mes.toUpperCase() || 'MES ANTERIOR'}<SortIcon col="prev" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('actual')}>COSTO PLANILLA<br/>{selectedMonth.toUpperCase()}<SortIcon col="actual" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('variation')}>VARIACIÓN COSTO<br/><span className="text-[8px] opacity-70 font-bold normal-case">Cantidad / %</span><SortIcon col="variation" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('qPrev')}>HEADCOUNT<br/>{previousPeriod?.mes.toUpperCase() || 'MES ANTERIOR'}<SortIcon col="qPrev" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('qActual')}>HEADCOUNT<br/>{selectedMonth.toUpperCase()}<SortIcon col="qActual" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('qVariation')}>VARIACIÓN<br/>HEADCOUNT<br/><span className="text-[8px] opacity-70 font-bold normal-case">Cantidad / %</span><SortIcon col="qVariation" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('acPrev')}>HC EFECTIVO<br/>{previousPeriod?.mes.toUpperCase() || 'MES ANTERIOR'}<SortIcon col="acPrev" /></th>
              <th className="py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-white/10" onClick={() => handleSort('acActual')}>HC EFECTIVO<br/>{selectedMonth.toUpperCase()}<SortIcon col="acActual" /></th>
              <th className="py-3 px-2 cursor-pointer hover:bg-white/10" onClick={() => handleSort('acActual')}>VARIACIÓN<br/>HC EFECTIVO<br/><span className="text-[8px] opacity-70 font-bold normal-case">Cantidad / %</span><SortIcon col="acActual" /></th>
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
                <td className="py-2 px-2 text-center">{row.qPrev}</td>
                <td className="py-2 px-2 text-center font-semibold text-blue-600">
                  <div className="flex items-center justify-center gap-2">
                    <span 
                      className="cursor-pointer hover:bg-blue-100 hover:underline transition-colors px-2 py-1 rounded"
                      title="Clic para ver detalle de colaboradores"
                      onClick={() => {
                        if (row.employees && row.employees.length > 0) {
                          setEmployeeListModal({ 
                            title: `Detalle: ${row.name}`, 
                            employees: row.employees,
                            filterContext: row.filterContext
                          });
                          setViewExcludedInModal(false);
                        }
                      }}
                    >
                      {row.qActual}
                    </span>
                    {row.level === 0 && (
                      <button 
                        onClick={(e) => { e.stopPropagation(); handleShowNewEmployees(row, 'HEADCOUNT'); }}
                        className="text-[9px] bg-red-100 text-red-600 hover:bg-red-200 px-1.5 py-0.5 rounded border border-red-200 font-bold"
                        title="Ver Nuevos"
                      >
                        Nuevos
                      </button>
                    )}
                  </div>
                </td>
                <td className={`py-2 px-2 text-center font-semibold ${row.qVariation > 0 ? 'text-green-700' : row.qVariation < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  <div>{row.qVariation > 0 ? '+' : ''}{row.qVariation}</div>
                  <div className="text-[9px] font-bold opacity-80">{row.qPrev > 0 ? `${((row.qVariation / row.qPrev) * 100) > 0 ? '+' : ''}${((row.qVariation / row.qPrev) * 100).toFixed(2)} %` : '-'}</div>
                </td>
                <td className="py-2 px-2 text-center">{Math.round(row.acPrev)}</td>
                <td className="py-2 px-2 text-center font-semibold text-blue-600">{Math.round(row.acActual)}</td>
                <td className={`py-2 px-2 text-center font-semibold ${row.acActual - row.acPrev > 0 ? 'text-green-700' : row.acActual - row.acPrev < 0 ? 'text-red-600' : 'text-gray-400'}`}>
                  <div>{row.acActual - row.acPrev > 0 ? '+' : ''}{Math.round(row.acActual - row.acPrev)}</div>
                  <div className="text-[9px] font-bold opacity-80">{row.acPrev > 0 ? `${((row.acActual - row.acPrev) / row.acPrev * 100) > 0 ? '+' : ''}${((row.acActual - row.acPrev) / row.acPrev * 100).toFixed(2)} %` : '-'}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white p-8 rounded-2xl border border-gray-200 shadow-xl">
        <h3 className="bg-[#0a1f3c] text-white py-3 px-6 rounded-t-xl font-semibold uppercase text-sm mb-6 -mx-8 -mt-8">
          Variación Económica por Director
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
              <Bar dataKey="variation" barSize={35}>
                {variationChartData.map((entry, i) => (
                  <Cell key={i} fill={entry.variation > 0 ? '#dc2626' : '#1f8fcc'} />
                ))}
                <LabelList 
                  dataKey="variation" 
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
      {newEmployeesModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[600] flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-[2rem] w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 transition-all border-4 border-red-500">
              <div className="bg-red-600 p-6 text-white flex justify-between items-center transition-colors">
                 <div className="flex items-center gap-4">
                    <AlertCircle size={28} />
                    <div>
                      <h2 className="text-xl font-semibold uppercase leading-none">
                        {newEmployeesModal.title}
                      </h2>
                      <p className="text-[10px] font-bold mt-2 tracking-widest uppercase text-red-100">
                        Colaboradores que no estaban en el mes anterior (Total: {newEmployeesModal.employees.length})
                        <br/>
                        <span className="text-[8px] opacity-80">* Nota: La variación neta del headcount puede ser menor debido a los colaboradores que cesaron o cambiaron de área.</span>
                      </p>
                    </div>
                 </div>
                 <div className="flex items-center gap-2">
                    <button 
                       onClick={() => {
                         if (!newEmployeesModal) return;
                         const tableHTML = `
                           <html xmlns:x="urn:schemas-microsoft-com:office:excel">
                           <head><meta http-equiv="content-type" content="text/plain; charset=UTF-8"/></head>
                           <body>
                             <table border="1">
                               <thead>
                                 <tr>
                                   <th style="background-color: #dc2626; color: white;">DNI</th>
                                   <th style="background-color: #dc2626; color: white;">NOMBRE COMPLETO</th>
                                   <th style="background-color: #dc2626; color: white;">TIPO</th>
                                   <th style="background-color: #dc2626; color: white;">CAMPAÑA ACTUAL</th>
                                   <th style="background-color: #dc2626; color: white;">CAMPAÑA ANTERIOR</th>
                                   <th style="background-color: #dc2626; color: white;">ESTADO</th>
                                   <th style="background-color: #dc2626; color: white;">COSTO TOTAL</th>
                                 </tr>
                               </thead>
                               <tbody>
                                 ${newEmployeesModal.employees.map(e => `
                                   <tr>
                                     <td>${e.id}</td>
                                     <td>${e.nombre}</td>
                                     <td>${e.isTraslado ? 'TRASLADO' : 'NUEVO'}</td>
                                     <td>${e.campaña}</td>
                                     <td>${e.campañaAnterior || '-'}</td>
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
                         link.download = `Nuevos_${newEmployeesModal.title.replace(/[^a-z0-9]/gi, '_')}.xls`;
                         document.body.appendChild(link);
                         link.click();
                         document.body.removeChild(link);
                       }}
                       className="p-2 bg-green-600 hover:bg-green-700 text-white rounded-full transition-colors shadow-lg mr-2"
                       title="Descargar Excel (.xls)"
                    >
                       <Download size={20} />
                    </button>
                    <button onClick={() => setNewEmployeesModal(null)} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={28} /></button>
                 </div>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-gray-50">
                 <table className="w-full text-left border-collapse text-[11px] bg-white rounded-xl shadow-sm border border-gray-100">
                    <thead className="sticky top-0 text-white z-10 bg-red-600">
                       <tr>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">DNI</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Nombre Completo</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest text-center">Tipo</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Campaña Actual</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Campaña Anterior</th>
                          <th className="py-3 px-4 font-semibold uppercase tracking-widest">Estado</th>
                          <th className="py-3 px-4 text-right font-semibold uppercase tracking-widest">Costo Total</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                       {newEmployeesModal.employees.sort((a,b) => b.costoMesActual - a.costoMesActual).map((emp, i) => (
                         <tr key={i} className="transition-colors hover:bg-red-50">
                            <td className="py-3 px-4 font-bold text-gray-600">{emp.id}</td>
                            <td className="py-3 px-4 font-semibold text-red-800">{emp.nombre}</td>
                            <td className="py-3 px-4 text-center">
                              <span className={`px-2 py-1 rounded-full text-[9px] font-semibold uppercase ${emp.isTraslado ? 'bg-amber-100 text-amber-700' : 'bg-blue-100 text-blue-700'}`}>
                                {emp.isTraslado ? 'TRASLADO' : 'NUEVO'}
                              </span>
                            </td>
                            <td className="py-3 px-4 text-gray-600 uppercase">{emp.campaña}</td>
                            <td className="py-3 px-4 text-gray-500 uppercase italic">{emp.campañaAnterior || '-'}</td>
                            <td className="py-3 px-4">
                               <span className={`px-2 py-1 rounded-full text-[9px] font-semibold uppercase ${emp.estado === 'Activo' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                                 {emp.estado}
                               </span>
                            </td>
                            <td className="py-3 px-4 text-right font-bold text-blue-600">S/ {formatValue(emp.costoMesActual)}</td>
                         </tr>
                       ))}
                       {newEmployeesModal.employees.length === 0 && (
                         <tr>
                           <td colSpan={7} className="py-8 text-center text-gray-400 font-bold">No hay registros nuevos para mostrar.</td>
                         </tr>
                       )}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      )}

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
                  <p className="text-[9px] font-bold text-blue-300 mt-1 tracking-[0.1em] uppercase">Consolidado de Costos y Dotación (GID 0)</p>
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
              <div className="grid grid-cols-4 gap-4 shrink-0">
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-blue-50 p-3 rounded-xl text-[#0a1f3c] group-hover:bg-[#0a1f3c] group-hover:text-white transition-all">
                    <DollarSign size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Costo Acumulado</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">S/ {formatValue(directorHistoryStats.total)}</p>
                  </div>
                </div>
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-green-50 p-3 rounded-xl text-green-600 group-hover:bg-green-600 group-hover:text-white transition-all">
                    <Users size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Promedio Headcount</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">{Math.round(directorHistoryStats.avgHeadcount)} Colaboradores</p>
                  </div>
                </div>
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-amber-50 p-3 rounded-xl text-amber-600 group-hover:bg-amber-600 group-hover:text-white transition-all">
                    <Users size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Promedio Agentes Efectivos</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">{Math.round(directorHistoryStats.avgAC)} Agentes</p>
                  </div>
                </div>
                <div className="bg-white px-5 py-4 rounded-2xl border border-gray-100 shadow-sm flex items-center gap-4 group transition-all">
                  <div className="bg-red-50 p-3 rounded-xl text-red-600 group-hover:bg-red-600 group-hover:text-white transition-all">
                    <Calculator size={20} />
                  </div>
                  <div>
                    <p className="text-[8px] font-semibold text-gray-400 uppercase tracking-widest mb-0.5">Promedio Percápita</p>
                    <p className="text-lg font-semibold text-[#0a1f3c]">S/ {formatValue(directorHistoryStats.avgPerCapita)}</p>
                  </div>
                </div>
              </div>

              {/* Contenedor del Gráfico que ocupa el resto del espacio */}
              <div className="flex-1 bg-white p-6 rounded-[2rem] border border-gray-100 shadow-xl flex flex-col min-h-0">
                <div className="flex justify-between items-center mb-4 shrink-0">
                  <h3 className="text-xs font-semibold text-[#0a1f3c] uppercase tracking-wider flex items-center gap-2">
                    <TrendingUp size={16} className="text-blue-500" /> Tendencia: Costos Vs. Headcount Vs. Agentes Efectivos
                  </h3>
                  <div className="flex gap-4">
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-[#0a1f3c] rounded-full"></div>
                      <span className="text-[9px] font-semibold uppercase text-gray-400">Costo (Eje Izq)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-red-500 rounded-full"></div>
                      <span className="text-[9px] font-semibold uppercase text-gray-400">Headcount (Eje Der)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2.5 h-2.5 bg-amber-500 rounded-full"></div>
                      <span className="text-[9px] font-semibold uppercase text-gray-400">Agentes Efectivos (Eje Der)</span>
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
                      {/* Eje Izquierdo para Costos */}
                      <YAxis yAxisId="left" hide domain={[0, 'auto']} />
                      {/* Eje Derecho para Headcount y AC (más alto para separar etiquetas) */}
                      <YAxis yAxisId="right" orientation="right" hide domain={[0, (dataMax: number) => dataMax * 1.5]} />
                      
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
                                    <span className="text-[9px] font-bold text-white/60">HEADCOUNT:</span>
                                    <span className="text-xs font-semibold text-red-400">{payload[1].value}</span>
                                  </div>
                                  <div className="flex justify-between gap-4">
                                    <span className="text-[9px] font-bold text-white/60">HC EFECTIVO:</span>
                                    <span className="text-xs font-semibold text-amber-400">{Math.round(payload[2].value as number)}</span>
                                  </div>
                                </div>
                              </div>
                            );
                          }
                          return null;
                        }}
                      />
                      <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{ paddingTop: '20px', fontSize: '9px', fontWeight: 'black' }} />
                      
                      <Bar yAxisId="left" dataKey="costo" name="Costo Total" fill="#0a1f3c" radius={[4, 4, 0, 0]} barSize={35}>
                        <LabelList 
                          dataKey="costo" 
                          content={<CustomLabelWithBG fill="#0a1f3c" isCurrency={true} />} 
                        />
                      </Bar>
                      
                      <Line 
                        yAxisId="right" 
                        type="monotone" 
                        dataKey="headcount" 
                        name="Dotación" 
                        stroke="#ef4444" 
                        strokeWidth={3} 
                        dot={{ r: 4, fill: '#ef4444', strokeWidth: 0 }} 
                        activeDot={{ r: 6, fill: '#ef4444' }}
                      >
                         <LabelList 
                          dataKey="headcount" 
                          content={<CustomLabelWithBG fill="#ef4444" />} 
                        />
                      </Line>

                      <Line 
                        yAxisId="right" 
                        type="monotone" 
                        dataKey="ac" 
                        name="Agentes Efectivos" 
                        stroke="#f59e0b" 
                        strokeWidth={3} 
                        dot={{ r: 4, fill: '#f59e0b', strokeWidth: 0 }} 
                        activeDot={{ r: 6, fill: '#f59e0b' }}
                      >
                         <LabelList 
                          dataKey="ac" 
                          content={<CustomLabelWithBG fill="#f59e0b" />} 
                          formatter={(v: number) => Math.round(v)}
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
                  Análisis consolidado de costos directos y dotación. Las etiquetas de datos utilizan escalas independientes para mayor legibilidad.
                </p>
              </div>
            </div>
          </div>
        )}

      {/* MODAL DE VARIACIÓN TOP 5 / TOP 10 */}
      {variationModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className={`bg-white rounded-[2rem] w-full ${evolutivoView === 'DISTRIBUCION' ? 'max-w-[95vw]' : 'max-w-7xl'} shadow-2xl overflow-hidden flex flex-col max-h-[95vh] animate-in zoom-in-95 transition-all duration-300`}>
            {/* Header */}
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

            {/* Toggle + Download */}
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

            {/* Info message */}
            {!evolutivoEntity && (
              <div className="mx-6 mt-4 bg-blue-50 border border-blue-200 rounded-xl px-4 py-3 flex items-start gap-3">
                <Info size={16} className="text-blue-500 mt-0.5 shrink-0" />
                <p className="text-[11px] text-blue-700 font-semibold">
                  Puede descargar la planilla completa desde la vista <span className="font-semibold text-[#0a1f3c]">"Detalle de Planilla"</span> en la barra lateral izquierda.
                </p>
              </div>
            )}

            {/* Content */}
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
                      <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} tickFormatter={(v) => v.toLocaleString()} domain={[0, (dataMax: number) => Math.ceil(dataMax * 2.4)]} />
                      <Tooltip formatter={(v: any, n: string) => [n === 'Costo' ? fmt(v) : v.toLocaleString(), n]} />
                      <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                      <Bar yAxisId="left" dataKey="costo" name="Costo" fill="#0a1f3c" opacity={0.85} radius={[4,4,0,0]} barSize={28}>
                        <LabelList dataKey="costo" position="top" style={{ fontSize: 9, fontWeight: 700, fill: '#0a1f3c' }} formatter={(v: any) => `S/${(v/1000).toFixed(0)}k`} />
                      </Bar>
                      <Line yAxisId="right" type="monotone" dataKey="hc" name="HC Efectivo" stroke="#1f8fcc" strokeWidth={2.5} dot={{ r: 4, fill: '#1f8fcc' }}>
                        <LabelList dataKey="hc" position="top" content={(props: any) => {
                          const { x, y, value } = props;
                          if (value == null) return null;
                          const label = value.toLocaleString();
                          const w = label.length * 5.5 + 8;
                          return (
                            <g>
                              <rect x={x - w/2} y={y - 18} width={w} height={14} rx={2} fill="white" stroke="#1f8fcc" strokeWidth={0.5} />
                              <text x={x} y={y - 7} textAnchor="middle" fontSize={9} fontWeight={700} fill="#1f8fcc">{label}</text>
                            </g>
                          );
                        }} />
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