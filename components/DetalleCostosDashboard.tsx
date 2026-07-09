import React, { useMemo, useState, useRef, useEffect } from 'react';
import { Employee } from '../types';
import { Search, PlusSquare, MinusSquare, ArrowUpDown, DollarSign, X, EyeOff, AlertCircle, CheckCircle2, SearchCode, TrendingUp } from 'lucide-react';

interface DetalleCostosDashboardProps {
  data: Employee[];
  allData: Employee[];
  selectedMonths: string[];
  selectedYears: string[];
  selectedDirectors?: string[];
  selectedCampaigns?: string[];
  selectedStatuses?: string[];
}

interface HierarchyNode {
  id: string;
  name: string;
  originalName?: string;
  planilla?: string;
  level: number;
  type: 'DIRECTOR' | 'GRUPO' | 'CAMPAÑA' | 'GERENCIA' | 'CARGO' | 'EMPLEADO';
  sueldoBasico: number;
  vacaciones: number;
  bonoIncentivos: number;
  bonoNocturno: number;
  bonoCumplimiento: number;
  comisiones: number;
  sodexo: number;
  bonoReferencia: number;
  netoPagar: number;
  totalES: number;
  costoMesActual: number;
  children?: HierarchyNode[];
}

type SortKey = 'nombre' | 'sueldoBasico' | 'vacaciones' | 'bonoIncentivos' | 'bonoNocturno' | 'bonoCumplimiento' | 'comisiones' | 'sodexo' | 'bonoReferencia' | 'netoPagar' | 'totalES' | 'costoMesActual';

const formatValue = (v: number) => v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const MONTHS_ORDER = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

export const DetalleCostosDashboard: React.FC<DetalleCostosDashboardProps> = ({ 
  data, 
  allData, 
  selectedMonths, 
  selectedYears,
  selectedDirectors = [],
  selectedCampaigns = [],
  selectedStatuses = []
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [showExcludedModal, setShowExcludedModal] = useState(false);
  
  // Nuevo estado para búsqueda global de auditoría en el modal
  const [globalSearchTerm, setGlobalSearchTerm] = useState('');
  const [modalCampaignEvo, setModalCampaignEvo] = useState<string | null>(null);
  const [selectedEmployeeEvo, setSelectedEmployeeEvo] = useState<{ name: string; originalName?: string; planilla?: string } | null>(null);

  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({
    key: 'costoMesActual',
    direction: 'desc'
  });

  const topScrollRef = useRef<HTMLDivElement>(null);
  const tableContainerRef = useRef<HTMLDivElement>(null);
  const scrollContentRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);

  // Calcular registros excluidos del PERIODO seleccionado (que no están en 'data' por filtros de Director/Campaña/Estado)
  const excludedRecords = useMemo(() => {
    if (selectedMonths.length === 0 || selectedYears.length === 0) return [];
    const visibleIds = new Set(data.map(d => d.id));
    return allData.filter(emp => 
      selectedMonths.includes(emp.mes) && 
      selectedYears.includes(emp.año) && 
      !visibleIds.has(emp.id)
    );
  }, [data, allData, selectedMonths, selectedYears]);

  // Función utilitaria para búsqueda flexible (sin comas, sin tildes y sin saltos)
  const normalizeForSearch = (str: string) =>
    (str || '')
      .toUpperCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '') // quita tildes
      .replace(/,/g, ' ')
      .trim()
      .replace(/\s+/g, ' ');

  // Coincidencia por tokens: TODAS las palabras buscadas deben estar en el texto,
  // sin importar el orden ni si hay coma después de los apellidos.
  // Ej: "PORTILLA MANYORI" hace match con "PORTILLA MURGA, MANYORI ELIDA".
  const matchesSearch = (text: string, rawTerm: string) => {
    const normText = normalizeForSearch(text);
    const tokens = normalizeForSearch(rawTerm).split(' ').filter(Boolean);
    if (tokens.length === 0) return false;
    return tokens.every(tok => normText.includes(tok));
  };

  // Auditoría Global: Buscar en toda la data cargada sin importar filtros
  const auditResults = useMemo(() => {
    if (!globalSearchTerm || globalSearchTerm.length < 3) return [];
    const term = normalizeForSearch(globalSearchTerm);
    return allData.filter(emp =>
      matchesSearch(emp.nombre, globalSearchTerm) ||
      emp.id.includes(term)
    );
  }, [allData, globalSearchTerm]);

  // Diagnóstico de visibilidad para Auditoría
  const analyzeVisibility = (emp: Employee) => {
    // 1. Chequeo de Tiempo
    if (!selectedYears.includes(emp.año)) return { status: 'OCULTO', reason: `Año: ${emp.año} (Filtro: ${selectedYears.join(',')})`, color: 'text-red-600' };
    if (!selectedMonths.includes(emp.mes)) return { status: 'OCULTO', reason: `Mes: ${emp.mes} (Filtro: ${selectedMonths.join(',')})`, color: 'text-red-600' };
    
    // 2. Chequeo de Director
    if (selectedDirectors.length > 0 && !selectedDirectors.includes(emp.director)) 
        return { status: 'EXCLUIDO', reason: `Director: ${emp.director}`, color: 'text-orange-600' };

    // 3. Chequeo de Campaña
    if (selectedCampaigns.length > 0 && !selectedCampaigns.includes(emp.campaña)) 
        return { status: 'EXCLUIDO', reason: `Campaña: ${emp.campaña}`, color: 'text-orange-600' };

    // 4. Chequeo de Estado
    if (selectedStatuses.length > 0 && !selectedStatuses.includes(emp.estado)) 
        return { status: 'EXCLUIDO', reason: `Estado: ${emp.estado}`, color: 'text-orange-600' };

    return { status: 'VISIBLE', reason: 'Se muestra en tabla', color: 'text-green-600' };
  };

  const getRejectionReason = (emp: Employee) => {
    if (selectedDirectors.length > 0 && !selectedDirectors.includes(emp.director)) return `Director: ${emp.director || 'VACÍO'}`;
    if (selectedCampaigns.length > 0 && !selectedCampaigns.includes(emp.campaña)) return `Campaña: ${emp.campaña}`;
    if (selectedStatuses.length > 0 && !selectedStatuses.includes(emp.estado)) return `Estado: ${emp.estado}`;
    return 'Otro Filtro';
  };

  const treeData = useMemo(() => {
    const buildNode = (id: string, name: string, level: number, type: HierarchyNode['type'], employees: Employee[], children?: HierarchyNode[], originalName?: string, planilla?: string): HierarchyNode => {
      const sueldoBasico = employees.reduce((sum, e) => sum + (e.sueldoBasico || 0), 0);
      const vacaciones = employees.reduce((sum, e) => sum + (e.vacaciones || 0), 0);
      const bonoIncentivos = employees.reduce((sum, e) => sum + (e.bonoIncentivos || 0), 0);
      const bonoNocturno = employees.reduce((sum, e) => sum + (e.bonoNocturno || 0), 0);
      const bonoCumplimiento = employees.reduce((sum, e) => sum + (e.bonoCumplimiento || 0), 0);
      const comisiones = employees.reduce((sum, e) => sum + (e.comisiones || 0), 0);
      const sodexo = employees.reduce((sum, e) => sum + (e.sodexo || 0), 0);
      const bonoReferencia = employees.reduce((sum, e) => sum + (e.bonoReferencia || 0), 0);
      const netoPagar = employees.reduce((sum, e) => sum + (e.netoPagar || 0), 0);
      const totalES = employees.reduce((sum, e) => sum + (e.totalES || 0), 0);
      const costoMesActual = employees.reduce((sum, e) => sum + (e.costoMesActual || 0), 0);

      return {
        id, name, originalName, planilla, level, type, sueldoBasico, vacaciones, bonoIncentivos, bonoNocturno, bonoCumplimiento, comisiones, sodexo, bonoReferencia, netoPagar, totalES, costoMesActual, children
      };
    };

    const directors = Array.from(new Set(data.map(e => e.director || 'SIN DIRECCIÓN')));
    
    const result: HierarchyNode[] = [];

    directors.forEach(dirName => {
      const dirEmps = data.filter(e => (e.director || 'SIN DIRECCIÓN') === dirName);
      const dirChildren: HierarchyNode[] = [];

      const grupos = Array.from(new Set(dirEmps.map(e => e.grupo || 'OTROS')));
      grupos.forEach(grupoName => {
        const grupoEmps = dirEmps.filter(e => (e.grupo || 'OTROS') === grupoName);
        const grupoChildren: HierarchyNode[] = [];

        const campaigns = Array.from(new Set(grupoEmps.map(e => e.campaña || 'SIN CAMPAÑA')));
        campaigns.forEach(campName => {
          const campEmps = grupoEmps.filter(e => (e.campaña || 'SIN CAMPAÑA') === campName);
          const campChildren: HierarchyNode[] = [];

          const gerencias = Array.from(new Set(campEmps.map(e => e.gerencia || 'SIN GERENCIA')));
          gerencias.forEach(gerName => {
            const gerEmps = campEmps.filter(e => (e.gerencia || 'SIN GERENCIA') === gerName);
            const gerChildren: HierarchyNode[] = [];

            const cargos = Array.from(new Set(gerEmps.map(e => e.cargo || 'SIN CARGO')));
            cargos.forEach(cargoName => {
              const cargoEmps = gerEmps.filter(e => (e.cargo || 'SIN CARGO') === cargoName);
              const cargoChildren: HierarchyNode[] = [];

              const empKeys = Array.from(new Set(cargoEmps.map(e => `${e.nombre || 'SIN NOMBRE'} - ${e.planilla ? e.planilla.trim() : 'PLANILLA'}`)));

              empKeys.forEach((empKey, idx) => {
                const emps = cargoEmps.filter(e => `${e.nombre || 'SIN NOMBRE'} - ${e.planilla ? e.planilla.trim() : 'PLANILLA'}` === empKey);
                // Extraemos el nombre original y la planilla para la busqueda del modal (separado por planilla)
                const originalName = emps[0]?.nombre || 'SIN NOMBRE';
                const planillaEmp = emps[0]?.planilla ? emps[0].planilla.trim() : 'PLANILLA';
                cargoChildren.push(buildNode(`L5-${dirName}-${grupoName}-${campName}-${gerName}-${cargoName}-${idx}`, empKey, 5, 'EMPLEADO', emps, undefined, originalName, planillaEmp));
              });

              gerChildren.push(buildNode(`L4-${dirName}-${grupoName}-${campName}-${gerName}-${cargoName}`, cargoName, 4, 'CARGO', cargoEmps, cargoChildren));
            });

            campChildren.push(buildNode(`L3-${dirName}-${grupoName}-${campName}-${gerName}`, gerName, 3, 'GERENCIA', gerEmps, gerChildren));
          });

          grupoChildren.push(buildNode(`L2-${dirName}-${grupoName}-${campName}`, campName, 2, 'CAMPAÑA', campEmps, campChildren));
        });

        dirChildren.push(buildNode(`L1-${dirName}-${grupoName}`, grupoName, 1, 'GRUPO', grupoEmps, grupoChildren));
      });

      result.push(buildNode(`L0-${dirName}`, dirName, 0, 'DIRECTOR', dirEmps, dirChildren));
    });

    const sortNodes = (nodes: HierarchyNode[]) => {
      return nodes.sort((a, b) => {
        let valA = a[sortConfig.key as keyof HierarchyNode];
        let valB = b[sortConfig.key as keyof HierarchyNode];
        if (typeof valA === 'string') {
          return sortConfig.direction === 'asc' ? valA.localeCompare(valB as string) : (valB as string).localeCompare(valA);
        }
        return sortConfig.direction === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
      });
    };

    const sortTree = (nodes: HierarchyNode[]): HierarchyNode[] => {
      const sorted = sortNodes([...nodes]);
      sorted.forEach(node => {
        if (node.children) {
          node.children = sortTree(node.children);
        }
      });
      return sorted;
    };

    return sortTree(result);
  }, [data, sortConfig]);

  const filteredTreeData = useMemo(() => {
    if (!searchTerm || searchTerm.length < 2) return treeData;

    const filterNodes = (nodes: HierarchyNode[]): HierarchyNode[] => {
      return nodes.reduce((acc, node) => {
        const isSelfMatch = matchesSearch(node.name, searchTerm);

        if (isSelfMatch) {
          acc.push(node);
          return acc;
        }

        let filteredChildren: HierarchyNode[] = [];
        if (node.children) {
          filteredChildren = filterNodes(node.children);
        }

        if (filteredChildren.length > 0) {
          acc.push({
            ...node,
            children: filteredChildren
          });
        }

        return acc;
      }, [] as HierarchyNode[]);
    };

    return filterNodes(treeData);
  }, [treeData, searchTerm]);

  useEffect(() => {
    if (searchTerm.length > 2) {
      const newExpanded = new Set<string>();
      const traverse = (nodes: HierarchyNode[]) => {
        nodes.forEach(node => {
          if (node.children && node.children.length > 0) {
            newExpanded.add(node.id);
            traverse(node.children);
          }
        });
      };
      traverse(filteredTreeData);
      setExpandedRows(newExpanded);
    } else if (searchTerm.length === 0) {
      setExpandedRows(new Set());
    }
  }, [searchTerm, filteredTreeData]);

  const flattenedRows = useMemo(() => {
    const rows: HierarchyNode[] = [];
    const traverse = (nodes: HierarchyNode[]) => { 
      nodes.forEach(node => { 
        rows.push(node); 
        if (expandedRows.has(node.id) && node.children) traverse(node.children); 
      }); 
    };
    traverse(filteredTreeData);
    return rows;
  }, [filteredTreeData, expandedRows]);

  useEffect(() => {
    const updateScrollWidth = () => {
      if (tableRef.current && scrollContentRef.current) {
        const tableWidth = tableRef.current.scrollWidth;
        scrollContentRef.current.style.width = `${tableWidth}px`;
      }
    };
    updateScrollWidth();
    window.addEventListener('resize', updateScrollWidth);
    const timer = setTimeout(updateScrollWidth, 200);
    return () => {
      window.removeEventListener('resize', updateScrollWidth);
      clearTimeout(timer);
    };
  }, [filteredTreeData, expandedRows]);

  const syncScroll = (source: 'top' | 'bottom') => {
    if (source === 'top' && topScrollRef.current && tableContainerRef.current) {
      tableContainerRef.current.scrollLeft = topScrollRef.current.scrollLeft;
    } else if (source === 'bottom' && topScrollRef.current && tableContainerRef.current) {
      topScrollRef.current.scrollLeft = tableContainerRef.current.scrollLeft;
    }
  };

  const employeeEvolution = useMemo(() => {
    if (!selectedEmployeeEvo) return [];
    // Buscamos por el nombre original (sin la planilla concatenada)
    const searchName = normalizeForSearch(selectedEmployeeEvo.originalName || selectedEmployeeEvo.name);
    // Planilla seleccionada: el detalle debe mostrar SOLO los registros de esa planilla,
    // para que una misma persona con varias planillas se vea por separado.
    const searchPlanilla = (selectedEmployeeEvo.planilla || '').toUpperCase().trim();

    const employeeRecords = allData.filter(e => {
      if (normalizeForSearch(e.nombre) !== searchName) return false;
      if (!searchPlanilla) return true;
      return (e.planilla ? e.planilla.trim().toUpperCase() : 'PLANILLA') === searchPlanilla;
    });

    const historyMap = new Map<string, Employee>();
    employeeRecords.forEach(e => {
      const key = `${e.año}-${e.mes}`;
      if (!historyMap.has(key)) historyMap.set(key, { ...e });
      else {
        const ex = historyMap.get(key)!;
        ex.sueldoBasico += e.sueldoBasico || 0;
        ex.vacaciones += e.vacaciones || 0;
        ex.bonoIncentivos += e.bonoIncentivos || 0;
        ex.bonoNocturno += e.bonoNocturno || 0;
        ex.bonoCumplimiento += e.bonoCumplimiento || 0;
        ex.comisiones += e.comisiones || 0;
        ex.sodexo += e.sodexo || 0;
        ex.bonoReferencia += e.bonoReferencia || 0;
        ex.netoPagar = (ex.netoPagar || 0) + (e.netoPagar || 0);
        ex.totalES += e.totalES || 0;
        ex.costoMesActual += e.costoMesActual || 0;
      }
    });

    // Orden descendente: el mes más reciente arriba
    return Array.from(historyMap.values()).sort((a, b) => {
      const yearComp = Number(b.año) - Number(a.año);
      if (yearComp !== 0) return yearComp;
      return MONTHS_ORDER.indexOf(b.mes.toUpperCase().trim()) - MONTHS_ORDER.indexOf(a.mes.toUpperCase().trim());
    });
  }, [allData, selectedEmployeeEvo]);

  const toggleRow = (id: string) => {
    setExpandedRows(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const campaignEvolution = useMemo(() => {
    if (!modalCampaignEvo) return [];
    const normalizedSearchName = modalCampaignEvo.toUpperCase().trim();
    const campaignRecords = allData.filter(e => (e.campaña || 'SIN CAMPAÑA').toUpperCase().trim() === normalizedSearchName);
    
    const historyMap = new Map<string, Employee & { _empCount: number }>();
    campaignRecords.forEach(e => {
      const key = `${e.año}-${e.mes}`;
      if (!historyMap.has(key)) historyMap.set(key, { ...e, nombre: modalCampaignEvo, _empCount: 1 });
      else {
        const ex = historyMap.get(key)!;
        ex._empCount += 1;
        ex.sueldoBasico += e.sueldoBasico || 0;
        ex.vacaciones += e.vacaciones || 0;
        ex.bonoIncentivos += e.bonoIncentivos || 0;
        ex.bonoNocturno += e.bonoNocturno || 0;
        ex.bonoCumplimiento += e.bonoCumplimiento || 0;
        ex.comisiones += e.comisiones || 0;
        ex.sodexo += e.sodexo || 0;
        ex.bonoReferencia += e.bonoReferencia || 0;
        ex.totalES += e.totalES || 0;
        ex.costoMesActual += e.costoMesActual || 0;
      }
    });

    return Array.from(historyMap.values()).sort((a, b) => {
      const yearComp = Number(a.año) - Number(b.año);
      if (yearComp !== 0) return yearComp;
      return MONTHS_ORDER.indexOf(a.mes.toUpperCase().trim()) - MONTHS_ORDER.indexOf(b.mes.toUpperCase().trim());
    });
  }, [allData, modalCampaignEvo]);

  const handleSort = (key: SortKey) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const HeaderCell = ({ label, sKey, className = "" }: { label: string, sKey: SortKey, className?: string }) => (
    <th 
      onClick={() => handleSort(sKey)} 
      className={`py-3 px-2 border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group ${sortConfig.key === sKey ? 'bg-blue-900' : ''} ${className}`}
    >
      <div className="flex items-center justify-center gap-1">
        <span className="whitespace-nowrap leading-tight">{label}</span>
        <ArrowUpDown size={10} className={`shrink-0 ${sortConfig.key === sKey ? 'text-blue-400' : 'text-white/30 group-hover:text-white'}`} />
      </div>
    </th>
  );

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-[#0a1f3c] rounded-t-xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-center gap-6">
        <div>
          <h2 className="text-3xl font-black italic tracking-tighter uppercase">Estructura Salarial</h2>
          <p className="text-blue-200 text-xs mt-1 font-bold italic tracking-widest uppercase">Desglose por Conceptos y Cargos (AR - BB)</p>
        </div>
        <div className="flex items-center gap-4 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por nombre, cargo o campaña..."
              className="w-full bg-white/10 border border-white/20 rounded-2xl px-12 py-3 text-sm text-white placeholder-blue-300 outline-none focus:bg-white/20 transition-all font-bold"
            />
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300" />
          </div>
          
          <button 
            onClick={() => { setShowExcludedModal(true); setGlobalSearchTerm(''); }}
            className={`p-3 rounded-xl shadow-lg transition-all flex items-center justify-center relative group ${
               excludedRecords.length > 0 
                 ? 'bg-red-600 hover:bg-red-700 text-white' 
                 : 'bg-gray-200 text-gray-400 hover:bg-gray-300'
            }`}
            title={excludedRecords.length > 0 ? `Ver ${excludedRecords.length} registros excluidos por filtros` : 'No hay registros excluidos para este periodo'}
          >
            {excludedRecords.length > 0 ? <EyeOff size={20} /> : <CheckCircle2 size={20} />}
            <span className={`absolute -top-2 -right-2 text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-sm ${
               excludedRecords.length > 0 ? 'bg-white text-red-600' : 'bg-gray-500 text-white'
            }`}>
               {excludedRecords.length}
            </span>
          </button>
        </div>
      </div>

      <div className="bg-white border-t border-l border-r border-gray-200 rounded-t-2xl shadow-sm overflow-hidden">
        <div 
          ref={topScrollRef}
          onScroll={() => syncScroll('top')}
          className="overflow-x-auto w-full bg-gray-50 custom-scrollbar border-b border-gray-100"
          style={{ height: '24px' }}
        >
          <div ref={scrollContentRef} style={{ height: '1px' }}></div>
        </div>
      </div>

      <div 
        ref={tableContainerRef}
        onScroll={() => syncScroll('bottom')}
        className="bg-white rounded-b-2xl border border-gray-200 shadow-xl overflow-x-auto custom-scrollbar"
      >
        <table ref={tableRef} className="w-full text-[10px] border-collapse" style={{ minWidth: 'fit-content' }}>
          <thead className="bg-[#0a1f3c] text-white uppercase italic font-black text-center sticky top-0 z-20">
            <tr>
              <th className="py-4 px-6 text-left border-r border-white/10 w-64 bg-[#0a1f3c]">DIRECTORES / CAMPAÑA / CARGO / EMPLEADO</th>
              <HeaderCell label="SUELDO BASICO" sKey="sueldoBasico" />
              <HeaderCell label="VACACIONES" sKey="vacaciones" />
              <HeaderCell label="BONO INCENTIVOS" sKey="bonoIncentivos" />
              <HeaderCell label="BONO NOCTURNO" sKey="bonoNocturno" />
              <HeaderCell label="COMISIONES" sKey="comisiones" />
              <HeaderCell label="SODEXO" sKey="sodexo" />
              <HeaderCell label="BONO CUMPLIMIENTO" sKey="bonoCumplimiento" />
              <HeaderCell label="BONO REFERENCIA" sKey="bonoReferencia" />
              <HeaderCell label="NETO A PAGAR" sKey="netoPagar" />
              <HeaderCell label="TOTAL ES" sKey="totalES" />
              <HeaderCell label="COSTO TOTAL EMPLEADOR" sKey="costoMesActual" className="bg-blue-900" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {flattenedRows.map((row) => {
              let bgClass = 'bg-white text-gray-600';
              let textClass = 'text-[#0a1f3c]';
              let isItalic = false;
              let isBold = false;
              let isBlack = false;
              let textSize = 'text-[10px]';

              if (row.type === 'DIRECTOR') {
                bgClass = 'bg-gray-200';
                isBlack = true;
                isItalic = true;
              } else if (row.type === 'GRUPO') {
                bgClass = 'bg-gray-100/50';
                isBlack = true;
                textClass = 'text-[#0a1f3c]';
              } else if (row.type === 'CAMPAÑA') {
                bgClass = 'bg-gray-100';
                isBold = true;
                isItalic = true;
                textClass = 'text-gray-800';
              } else if (row.type === 'GERENCIA') {
                bgClass = 'bg-gray-50/80';
                isBold = true;
                textClass = 'text-gray-700';
                textSize = 'text-[9px]';
              } else if (row.type === 'CARGO') {
                bgClass = 'bg-gray-50';
                isBold = true; // font-semibold
                textClass = 'text-gray-600';
                textSize = 'text-[9px]';
              } else if (row.type === 'EMPLEADO') {
                bgClass = 'bg-white';
                textClass = 'text-gray-500';
                isItalic = true;
                textSize = 'text-[9px]';
              }

              return (
                <tr 
                  key={row.id} 
                  className={`transition-colors hover:bg-blue-50 ${bgClass} ${isBlack ? 'font-black' : isBold ? 'font-bold' : 'font-medium'} ${isItalic ? 'italic' : ''}`}
                >
                  <td className="py-2.5 px-6 border-r border-gray-200 flex items-center gap-3" style={{ paddingLeft: `${(row.level * 24) + 24}px` }}>
                    {row.children && row.children.length > 0 && (
                      <button onClick={() => toggleRow(row.id)} className="text-[#0a1f3c] hover:scale-110 transition-transform">
                        {expandedRows.has(row.id) ? <MinusSquare size={16} /> : <PlusSquare size={16} />}
                      </button>
                    )}
                    <span 
                      className={`truncate uppercase ${textClass} ${textSize} ${row.type === 'CAMPAÑA' || row.type === 'EMPLEADO' ? 'cursor-pointer hover:underline text-blue-600' : ''}`}
                      onClick={() => {
                        if (row.type === 'CAMPAÑA') setModalCampaignEvo(row.name);
                        else if (row.type === 'EMPLEADO') setSelectedEmployeeEvo({ name: row.name, originalName: row.originalName, planilla: row.planilla });
                      }}
                    >
                      {row.name}
                    </span>
                  </td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.sueldoBasico)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.vacaciones)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.bonoIncentivos)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.bonoNocturno)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.comisiones)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.sodexo)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.bonoCumplimiento)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.bonoReferencia)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.netoPagar)}</td>
                  <td className="py-2 px-2 text-right border-r border-gray-200">{formatValue(row.totalES)}</td>
                  <td className={`py-2 px-2 text-right font-black ${row.type === 'EMPLEADO' ? 'text-[#0a1f3c] bg-blue-50/40' : 'bg-[#0a1f3c] text-white'}`}>
                    {formatValue(row.costoMesActual)}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {showExcludedModal && (
         <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[500] flex items-center justify-center p-4 animate-in fade-in duration-300">
           <div className="bg-white rounded-[2rem] w-full max-w-6xl h-[85vh] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">
              <div className={`${excludedRecords.length > 0 || globalSearchTerm ? 'bg-[#0a1f3c]' : 'bg-green-600'} p-6 text-white flex justify-between items-center shadow-lg shrink-0 transition-colors`}>
                 <div className="flex items-center gap-4">
                    <SearchCode size={32} className="text-white" />
                    <div className="flex-1">
                       <h2 className="text-xl font-black uppercase italic tracking-tighter">Auditoría de Registros</h2>
                       <p className="text-[10px] font-bold tracking-widest uppercase italic text-blue-200">
                          Busca en toda la base histórica para saber por qué no ves un registro.
                       </p>
                    </div>
                 </div>
                 <button onClick={() => setShowExcludedModal(false)} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={32} /></button>
              </div>
              
              {/* BARRA DE BÚSQUEDA GLOBAL */}
              <div className="bg-blue-50 p-4 border-b border-blue-100">
                <div className="relative">
                  <input 
                    type="text" 
                    value={globalSearchTerm}
                    onChange={(e) => setGlobalSearchTerm(e.target.value)}
                    placeholder="Auditoría: Buscar en toda la base histórica (ignora filtros)..."
                    className="w-full bg-white border border-blue-200 rounded-xl px-12 py-3 text-sm text-[#0a1f3c] placeholder-gray-400 outline-none focus:ring-2 focus:ring-[#0a1f3c] font-bold shadow-inner"
                    autoFocus
                  />
                  <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-blue-300" />
                </div>
              </div>

              <div className="flex-1 overflow-auto p-8 bg-gray-50 custom-scrollbar">
                 {/* MODO BÚSQUEDA GLOBAL */}
                 {globalSearchTerm ? (
                   auditResults.length > 0 ? (
                     <table className="w-full text-[10px] border-collapse bg-white rounded-xl shadow-sm border border-gray-100">
                        <thead className="bg-[#0a1f3c] text-white uppercase italic font-black text-center sticky top-0 z-10">
                           <tr>
                              <th className="py-4 px-4 text-left">NOMBRE / DNI</th>
                              <th className="py-4 px-4 text-center bg-blue-900">MES / AÑO</th>
                              <th className="py-4 px-4 text-left">DIAGNÓSTICO</th>
                              <th className="py-4 px-4 text-left">DIRECTOR</th>
                              <th className="py-4 px-4 text-center">ESTADO</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                           {auditResults.map((emp, i) => {
                             const diagnosis = analyzeVisibility(emp);
                             return (
                               <tr key={i} className="hover:bg-blue-50 transition-colors">
                                  <td className="py-3 px-4 font-bold text-gray-700">
                                    {emp.nombre}<br/>
                                    <span className="text-[9px] text-gray-400">{emp.id}</span>
                                  </td>
                                  <td className="py-3 px-4 text-center font-black text-[#0a1f3c]">{emp.mes} {emp.año}</td>
                                  <td className={`py-3 px-4 font-black uppercase ${diagnosis.color}`}>{diagnosis.reason}</td>
                                  <td className="py-3 px-4 text-gray-500 italic">{emp.director}</td>
                                  <td className="py-3 px-4 text-center font-bold">{emp.estado}</td>
                               </tr>
                             );
                           })}
                        </tbody>
                     </table>
                   ) : (
                     <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
                        <SearchCode size={64} className="text-gray-300 mb-4" />
                        <h3 className="text-xl font-black text-gray-400 uppercase italic">Sin resultados históricos</h3>
                        <p className="text-xs text-gray-400 max-w-md mt-2">
                          El colaborador "{globalSearchTerm}" no existe en ninguna fecha cargada en el sistema.
                        </p>
                     </div>
                   )
                 ) : (
                   /* MODO LISTA DE EXCLUIDOS (DEFAULT) */
                   excludedRecords.length > 0 ? (
                     <table className="w-full text-[10px] border-collapse bg-white rounded-xl shadow-sm border border-gray-100">
                        <thead className="bg-[#0a1f3c] text-white uppercase italic font-black text-center sticky top-0 z-10">
                           <tr>
                              <th className="py-4 px-4 text-left">NOMBRE</th>
                              <th className="py-4 px-4 text-left bg-blue-900">MOTIVO EXCLUSIÓN</th>
                              <th className="py-4 px-4 text-left">GERENCIA (AJ)</th>
                              <th className="py-4 px-4 text-left">DIRECTOR (AE)</th>
                              <th className="py-4 px-4 text-center">ESTADO</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                           {excludedRecords.sort((a,b) => b.costoMesActual - a.costoMesActual).map((emp, i) => (
                              <tr key={i} className="hover:bg-red-50 transition-colors">
                                 <td className="py-3 px-4 font-bold text-gray-700">{emp.nombre}</td>
                                 <td className="py-3 px-4 font-black text-red-600 uppercase bg-red-50">{getRejectionReason(emp)}</td>
                                 <td className="py-3 px-4 text-gray-500 font-bold">{emp.gerencia}</td>
                                 <td className="py-3 px-4 text-gray-500 italic">{emp.director}</td>
                                 <td className="py-3 px-4 text-center font-bold">{emp.estado}</td>
                              </tr>
                           ))}
                        </tbody>
                     </table>
                   ) : (
                      <div className="h-full flex flex-col items-center justify-center text-center opacity-60">
                         <CheckCircle2 size={64} className="text-green-500 mb-4" />
                         <h3 className="text-xl font-black text-gray-400 uppercase italic">Todo Visualizado</h3>
                         <p className="text-xs text-gray-400 max-w-md mt-2">
                           No hay registros ocultos por filtros para el periodo seleccionado. Usa la barra superior para buscar en otras fechas.
                         </p>
                      </div>
                   )
                 )}
              </div>
           </div>
         </div>
      )}
      {modalCampaignEvo && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[500] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-2xl w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#0a1f3c] p-4 text-white flex justify-between items-center">
              <div>
                <h3 className="text-lg font-black uppercase italic">Evolutivo de Costos</h3>
                <p className="text-blue-200 text-xs font-bold uppercase">{modalCampaignEvo}</p>
              </div>
              <button onClick={() => setModalCampaignEvo(null)} className="p-2 hover:bg-white/10 rounded-full transition-colors">
                <X size={20} />
              </button>
            </div>
            <div className="p-6 overflow-x-auto">
              <table className="w-full text-left text-[10px]">
                <thead className="bg-gray-100 text-[#0a1f3c] uppercase font-black">
                  <tr>
                    <th className="p-2">Periodo</th>
                    <th className="p-2 text-right bg-green-50 text-green-800">Empleados</th>
                    <th className="p-2 text-right">Sueldo Básico</th>
                    <th className="p-2 text-right">Vacaciones</th>
                    <th className="p-2 text-right">Incentivos</th>
                    <th className="p-2 text-right">Nocturno</th>
                    <th className="p-2 text-right">Comisiones</th>
                    <th className="p-2 text-right">Sodexo</th>
                    <th className="p-2 text-right">Cumplimiento</th>
                    <th className="p-2 text-right">Referencia</th>
                    <th className="p-2 text-right">Total ES</th>
                    <th className="p-2 text-right bg-blue-50">Costo Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[...campaignEvolution].reverse().map((record, idx) => (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors">
                      <td className="p-2 font-bold text-gray-700">{record.mes} {record.año}</td>
                      <td className="p-2 text-right font-black text-green-700 bg-green-50/30">{(record as any)._empCount ?? 0}</td>
                      <td className="p-2 text-right">{formatValue(record.sueldoBasico)}</td>
                      <td className="p-2 text-right">{formatValue(record.vacaciones)}</td>
                      <td className="p-2 text-right">{formatValue(record.bonoIncentivos)}</td>
                      <td className="p-2 text-right">{formatValue(record.bonoNocturno)}</td>
                      <td className="p-2 text-right">{formatValue(record.comisiones)}</td>
                      <td className="p-2 text-right">{formatValue(record.sodexo)}</td>
                      <td className="p-2 text-right">{formatValue(record.bonoCumplimiento)}</td>
                      <td className="p-2 text-right">{formatValue(record.bonoReferencia)}</td>
                      <td className="p-2 text-right">{formatValue(record.totalES || 0)}</td>
                      <td className="p-2 text-right font-black text-[#0a1f3c] bg-blue-50/30">{formatValue(record.costoMesActual)}</td>
                    </tr>
                  ))}
                  {campaignEvolution.length === 0 && (
                    <tr>
                      <td colSpan={11} className="p-8 text-center text-gray-400 font-bold">No hay datos históricos para esta campaña.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EVOLUTIVO DE EMPLEADO */}
      {selectedEmployeeEvo && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-md z-[500] flex items-center justify-center p-4 animate-in fade-in duration-300">
          <div className="bg-white rounded-[2rem] w-full max-w-[90vw] h-[80vh] shadow-2xl overflow-hidden flex flex-col relative animate-in zoom-in-95 duration-300">
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center shadow-lg shrink-0">
              <div className="flex items-center gap-4">
                <TrendingUp size={32} className="text-blue-400" />
                <div>
                  <h2 className="text-2xl font-black uppercase italic tracking-tighter">Evolución Histórica: {selectedEmployeeEvo.name}</h2>
                  <p className="text-[10px] font-bold text-blue-300 tracking-widest uppercase italic">Consolidado Mensual Acumulado (Todas las Fechas)</p>
                </div>
              </div>
              <button onClick={() => setSelectedEmployeeEvo(null)} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={32} /></button>
            </div>
            <div className="flex-1 overflow-auto p-8 bg-gray-50 custom-scrollbar">
              <table className="w-full text-[10px] border-collapse min-w-full bg-white rounded-xl shadow-sm border border-gray-100">
                <thead className="bg-[#0a1f3c] text-white uppercase italic font-black text-center sticky top-0 z-10">
                  <tr>
                    <th className="py-4 px-4 text-left border-r border-white/10">MES / AÑO</th>
                    <th className="py-4 px-2 border-r border-white/10">SUELDO BASICO</th>
                    <th className="py-4 px-2 border-r border-white/10">VACACIONES</th>
                    <th className="py-4 px-2 border-r border-white/10">B. INCENTIVOS</th>
                    <th className="py-4 px-2 border-r border-white/10">B. NOCTURNO</th>
                    <th className="py-4 px-2 border-r border-white/10">COMISIONES</th>
                    <th className="py-4 px-2 border-r border-white/10">SODEXO</th>
                    <th className="py-4 px-2 border-r border-white/10">B. CUMPLIMIENTO</th>
                    <th className="py-4 px-2 border-r border-white/10">BONO REFERENCIA</th>
                    <th className="py-4 px-2 border-r border-white/10">ESTADO DE BONO</th>
                    <th className="py-4 px-2 border-r border-white/10">NETO A PAGAR</th>
                    <th className="py-4 px-2 border-r border-white/10">TOTAL ES</th>
                    <th className="py-4 px-2">COSTO TOTAL</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {[...employeeEvolution].reverse().map((evo) => {
                    const isExcedido = evo.bonoReferencia < evo.bonoCumplimiento;
                    return (
                      <tr key={`${evo.mes}-${evo.año}`} className="hover:bg-blue-50 transition-colors">
                        <td className="py-3 px-4 font-black text-[#0a1f3c] border-r border-gray-100 uppercase italic">
                          {evo.mes} {evo.año}
                        </td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.sueldoBasico)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.vacaciones)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.bonoIncentivos)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.bonoNocturno)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.comisiones)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.sodexo)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.bonoCumplimiento)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.bonoReferencia)}</td>
                        <td className={`py-3 px-2 text-center border-r border-gray-100 font-black ${isExcedido ? 'text-red-600 animate-pulse' : 'text-green-600'}`}>{isExcedido ? 'EXCEDIDO' : 'OK'}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.netoPagar || 0)}</td>
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.totalES || 0)}</td>
                        <td className="py-3 px-2 text-right font-black text-[#0a1f3c] bg-blue-50/30">{formatValue(evo.costoMesActual)}</td>
                      </tr>
                    );
                  })}
                  {employeeEvolution.length === 0 && (
                     <tr>
                        <td colSpan={13} className="py-10 text-center text-gray-400 font-bold uppercase italic">
                           No se encontraron registros históricos para este colaborador.
                        </td>
                     </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};