
import React, { useMemo, useState } from 'react';
import { Employee } from '../types';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, LabelList, 
  PieChart, Pie, Cell, Legend, CartesianGrid 
} from 'recharts';
import { 
  ChevronDown, PlusSquare, MinusSquare, X, BarChart3, 
  PieChart as PieIcon, Table as TableIcon, FolderOpen, Layers, Users, Search, ArrowUpDown, TrendingUp
} from 'lucide-react';

interface DirectorsDashboardProps {
  data: Employee[];
  allData: Employee[]; 
  selectedMonths: string[];
  isSubGerenteView?: boolean;
}

const COLORS_PALETTE = ['#215EBB', '#AFCEE3', '#0E2859', '#CE6C37', '#C3B692'];
const MONTHS_ORDER = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];

const formatValue = (v: number) => v.toLocaleString('es-PE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

interface HierarchyNode {
  name: string;
  total: number;
  type: 'DIRECTOR' | 'GROUP' | 'CAMPAIGN' | 'GERENCIA' | 'CARGO';
  children: Map<string, HierarchyNode>;
  employees?: {name: string, cost: number, id: string}[];
}

export const DirectorsDashboard: React.FC<DirectorsDashboardProps> = ({ 
  data, 
  allData,
  selectedMonths,
  isSubGerenteView = false
}) => {
  const [expandedKeys, setExpandedKeys] = useState<Set<string>>(new Set());
  const [modalCampaign, setModalCampaign] = useState<string | null>(null);
  const [chartView, setChartView] = useState<'PLANILLA' | 'LOCADORES'>('PLANILLA');
  const [auditModal, setAuditModal] = useState<{ title: string; rows: any[] } | null>(null);
  
  // Estado para el evolutivo de empleado
  const [selectedEmployeeEvo, setSelectedEmployeeEvo] = useState<{name: string, id: string} | null>(null);
  
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: 'name' | 'total', direction: 'asc' | 'desc' }>({ key: 'total', direction: 'desc' });

  const selectedMonth = selectedMonths[0] || '---';

  const stats = useMemo(() => {
    const totalCosto = data.reduce((acc, curr) => acc + curr.costoMesActual, 0);
    const totalEmps = data.length;
    const perCapita = totalEmps > 0 ? totalCosto / totalEmps : 0;
    const activos = data.filter(e => e.estado === 'Activo').length;
    const cesados = data.filter(e => e.estado === 'Cesado').length;
    return { totalCosto, totalEmps, perCapita, activos, cesados };
  }, [data]);

  // ✅ JERARQUÍA ACTUALIZADA: Grupo -> Campaña -> Gerencia (AJ) -> Cargo
  const hierarchyTree = useMemo(() => {
    const root = new Map<string, HierarchyNode>();

    data.forEach(e => {
      const dirName = e.director || 'SIN DIRECCIÓN';
      const groupName = e.grupo || 'OTROS';
      const campName = e.campaña || 'SIN CAMPAÑA';
      const gerenciaName = e.gerencia || 'SIN GERENCIA'; 
      const cargoName = e.cargo || 'SIN CARGO';
      const cost = e.costoMesActual;

      // Level 1: Director
      if (!root.has(dirName)) {
        root.set(dirName, { name: dirName, total: 0, type: 'DIRECTOR', children: new Map() });
      }
      const dirNode = root.get(dirName)!;
      dirNode.total += cost;

      // Level 2: Group
      if (!dirNode.children.has(groupName)) {
        dirNode.children.set(groupName, { name: groupName, total: 0, type: 'GROUP', children: new Map() });
      }
      const groupNode = dirNode.children.get(groupName)!;
      groupNode.total += cost;

      // Level 3: Campaign
      if (!groupNode.children.has(campName)) {
        groupNode.children.set(campName, { name: campName, total: 0, type: 'CAMPAIGN', children: new Map() });
      }
      const campNode = groupNode.children.get(campName)!;
      campNode.total += cost;

      let parentForCargo = campNode;
      if (!isSubGerenteView) {
        // Level 4: Gerencia
        if (!campNode.children.has(gerenciaName)) {
          campNode.children.set(gerenciaName, { name: gerenciaName, total: 0, type: 'GERENCIA', children: new Map() });
        }
        parentForCargo = campNode.children.get(gerenciaName)!;
        parentForCargo.total += cost;
      }

      // Level 5: Cargo
      if (!parentForCargo.children.has(cargoName)) {
        parentForCargo.children.set(cargoName, { 
          name: cargoName, 
          total: 0, 
          type: 'CARGO', 
          children: new Map(),
          employees: []
        });
      }
      const cargoNode = parentForCargo.children.get(cargoName)!;
      cargoNode.total += cost;
      // Se agrega ID para búsqueda exacta
      cargoNode.employees?.push({ name: e.nombre, cost: cost, id: e.id });
    });

    return Array.from(root.values());
  }, [data]);

  // Lógica de Filtrado Avanzado (Recursivo)
  const filteredTree = useMemo(() => {
    if (!searchTerm || searchTerm.length < 2) return hierarchyTree;
    const lowerTerm = searchTerm.toLowerCase();

    const filterNodes = (nodes: HierarchyNode[]): HierarchyNode[] => {
      return nodes.reduce((acc, node) => {
        // 1. ¿El nodo actual coincide? (Grupo, Campaña, Cargo)
        const isSelfMatch = node.name.toLowerCase().includes(lowerTerm);

        // 2. Si el nodo coincide, LO MOSTRAMOS COMPLETO (No filtramos sus hijos) - Requerimiento del usuario
        if (isSelfMatch) {
          acc.push(node);
          return acc;
        }

        // 3. Si no coincide, buscamos en sus empleados (Caso hoja Cargo)
        let matchingEmployees = node.employees;
        if (node.employees) {
          matchingEmployees = node.employees.filter(e => e.name.toLowerCase().includes(lowerTerm));
        }
        const hasEmployeeMatch = matchingEmployees && matchingEmployees.length > 0;

        // 4. Buscamos recursivamente en los hijos
        const childrenArray = Array.from(node.children.values());
        const filteredChildren = filterNodes(childrenArray);
        const hasChildMatch = filteredChildren.length > 0;

        // 5. Si hay coincidencia en hijos o empleados, reconstruimos el nodo
        if (hasChildMatch || hasEmployeeMatch) {
          const newChildrenMap = new Map<string, HierarchyNode>();
          filteredChildren.forEach(c => newChildrenMap.set(c.name, c));

          acc.push({
            ...node,
            children: newChildrenMap,
            // Si hay match de empleados, mostramos solo esos. Si el match vino por hijos (pero no por empleados en este nivel),
            // mostramos lista vacia de empleados o los originales? 
            // Para CARGO, si no hubo match propio ni de hijos (imposible en cargo), solo nos queda match de empleado.
            employees: hasEmployeeMatch ? matchingEmployees : [] 
          });
        }

        return acc;
      }, [] as HierarchyNode[]);
    };

    return filterNodes(hierarchyTree);
  }, [hierarchyTree, searchTerm]);

  const normalizeString = (str: string) => str.toUpperCase().trim().replace(/\s+/g, ' ');

  const employeeEvolution = useMemo(() => {
    if (!selectedEmployeeEvo) return [];
    const normalizedSearchName = normalizeString(selectedEmployeeEvo.name);
    const employeeRecords = allData.filter(e => normalizeString(e.nombre) === normalizedSearchName);
    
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
        ex.totalES += e.totalES || 0;
        ex.costoMesActual += e.costoMesActual || 0;
      }
    });

    return Array.from(historyMap.values()).sort((a, b) => {
      const yearComp = Number(a.año) - Number(b.año);
      if (yearComp !== 0) return yearComp;
      return MONTHS_ORDER.indexOf(a.mes.toUpperCase().trim()) - MONTHS_ORDER.indexOf(b.mes.toUpperCase().trim());
    });
  }, [allData, selectedEmployeeEvo]);

  const handleSort = (key: 'name' | 'total') => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const toggleNode = (key: string) => {
    const next = new Set(expandedKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    setExpandedKeys(next);
  };

  const unifiedChartData = useMemo(() => {
    const filtered = chartView === 'LOCADORES' 
      ? data.filter(e => e.planilla.toUpperCase().includes('RH')) 
      : data.filter(e => e.planilla.toUpperCase().startsWith('PLANILLA'));
    const map = new Map();
    const totalCostoFiltered = filtered.reduce((acc, curr) => acc + curr.costoMesActual, 0) || 1;
    
    filtered.forEach(e => {
      const val = e.planilla || 'OTRO';
      map.set(val, (map.get(val) || 0) + e.costoMesActual);
    });
    
    return Array.from(map.entries()).map(([name, value]) => ({ 
      name, 
      value,
      count: filtered.filter(f => f.planilla === name).length,
      percent: ((value / totalCostoFiltered) * 100).toFixed(1) + '%'
    }))
    .sort((a, b) => b.value - a.value);
  }, [data, chartView]);

  const renderTreeRows = (nodes: HierarchyNode[], parentKey = '') => {
    // Ya no filtramos aquí, usamos filteredTree directamente. Solo ordenamos.
    const sortedNodes = [...nodes].sort((a, b) => {
      const valA = sortConfig.key === 'name' ? a.name : a.total;
      const valB = sortConfig.key === 'name' ? b.name : b.total;
      
      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortConfig.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortConfig.direction === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
    });

    return sortedNodes.map(node => {
      const currentKey = parentKey ? `${parentKey}|${node.name}` : node.name;
      // Expandir automáticamente si hay una búsqueda activa (para mostrar el resultado encontrado)
      const isExpanded = expandedKeys.has(currentKey) || (searchTerm.length > 1);
      const hasChildren = node.children.size > 0 || (node.employees && node.employees.length > 0);
      
      let indentClass = "pl-4";
      let bgClass = "bg-white";
      let textClass = "text-black";
      let icon = null;

      if (node.type === 'DIRECTOR') {
        indentClass = "pl-4";
        bgClass = "bg-gray-200/50 hover:bg-blue-100/50";
        textClass = "font-black text-[#0a1f3c] uppercase text-[11px]";
        icon = <FolderOpen size={16} className="text-[#0a1f3c]" />;
      } else if (node.type === 'GROUP') {
        indentClass = "pl-8";
        bgClass = "bg-gray-100/50 hover:bg-blue-50/50";
        textClass = "font-black text-[#0a1f3c] uppercase";
        icon = <FolderOpen size={14} className="text-blue-600" />;
      } else if (node.type === 'CAMPAIGN') {
        indentClass = "pl-12";
        bgClass = "bg-white hover:bg-gray-50";
        textClass = "font-bold text-gray-800 uppercase italic";
        icon = <Layers size={13} className="text-orange-500" />;
      } else if (node.type === 'GERENCIA') {
        indentClass = "pl-16";
        bgClass = "bg-gray-50/30 hover:bg-gray-50";
        textClass = "font-semibold text-gray-700 uppercase text-[9px]";
      } else if (node.type === 'CARGO') {
        indentClass = "pl-20";
        bgClass = "bg-white hover:bg-gray-50";
        textClass = "font-medium text-gray-600 text-[9px] italic";
        icon = <Users size={12} className="text-green-600" />;
      }

      return (
        <React.Fragment key={currentKey}>
          <tr className={`${bgClass} group border-b border-gray-50 last:border-0 transition-colors`}>
            <td className={`py-2 pr-4 ${indentClass} flex items-center gap-2`}>
              {hasChildren && (
                <button 
                  onClick={() => toggleNode(currentKey)} 
                  className="text-[#0a1f3c] hover:text-blue-600 shrink-0 transition-transform active:scale-95"
                >
                  {isExpanded ? <MinusSquare size={14} /> : <PlusSquare size={14} />}
                </button>
              )}
              {icon}
              <span 
                 onClick={() => node.type === 'CAMPAIGN' && setModalCampaign(node.name)}
                 className={`${textClass} ${node.type === 'CAMPAIGN' ? 'cursor-pointer hover:underline' : ''}`}
              >
                {node.name}
              </span>
            </td>
            <td className="py-2 px-4 text-right font-black text-[#0a1f3c] text-[10px]">
              S/ {node.total.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
            </td>
          </tr>
          
          {isExpanded && node.children.size > 0 && renderTreeRows(Array.from(node.children.values()), currentKey)}
          
          {isExpanded && node.type === 'CARGO' && node.employees && (
             node.employees.sort((a,b) => b.cost - a.cost).map((emp, idx) => (
               <tr key={`${currentKey}-emp-${idx}`} className="bg-blue-50/10 hover:bg-blue-100/50 transition-colors">
                 <td 
                    className="py-1 pl-24 pr-4 text-[9px] text-gray-500 italic flex items-center gap-2 cursor-pointer hover:text-blue-700 hover:font-bold hover:underline"
                    onClick={() => setSelectedEmployeeEvo({ name: emp.name, id: emp.id })}
                    title="Ver evolución histórica de costos"
                 >
                    <div className="w-1 h-1 rounded-full bg-gray-300"></div>
                    <TrendingUp size={10} className="text-blue-400" />
                    {emp.name}
                 </td>
                 <td className="py-1 px-4 text-right text-gray-500 font-bold text-[9px]">
                    S/ {emp.cost.toLocaleString('es-PE', { minimumFractionDigits: 2 })}
                 </td>
               </tr>
             ))
          )}
        </React.Fragment>
      );
    });
  };

  const getPieData = (campName: string) => {
    let targetCampNode: HierarchyNode | undefined;
    for (const dirNode of hierarchyTree) {
      for (const groupNode of Array.from(dirNode.children.values())) {
        if (groupNode.children.has(campName)) {
          targetCampNode = groupNode.children.get(campName);
          break;
        }
      }
      if (targetCampNode) break;
    }
    if (!targetCampNode) return [];
    const cargoMap = new Map<string, number>();
    let totalCamp = 0;
    targetCampNode.children.forEach(gerenciaNode => {
        gerenciaNode.children.forEach(cargoNode => {
            cargoMap.set(cargoNode.name, (cargoMap.get(cargoNode.name) || 0) + cargoNode.total);
            totalCamp += cargoNode.total;
        });
    });
    return Array.from(cargoMap.entries())
       .map(([name, val]) => ({
           name,
           value: val,
           percent: ((val / totalCamp) * 100).toFixed(1) + '%'
       }))
       .sort((a,b) => b.value - a.value);
  };

  return (
    <div className="space-y-6">
      <header className="bg-[#0a1f3c] rounded-t-xl p-4 flex justify-between items-center text-white">
        <h2 className="text-3xl font-black italic tracking-tighter">Resumen Corporativo</h2>
        <div className="bg-white text-[#0a1f3c] rounded-lg px-4 py-1 flex flex-col min-w-[150px]">
          <span className="text-[9px] font-black uppercase opacity-60">Mes Seleccionado</span>
          <div className="flex justify-between items-center">
            <span className="text-[11px] font-bold">{selectedMonth}</span>
            <ChevronDown size={14} />
          </div>
        </div>
      </header>

      <div className="grid grid-cols-5 gap-4">
        {[
          { label: "Costo Total Empleador", value: `S/ ${stats.totalCosto.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`, color: 'text-[#0a1f3c]' },
          { label: "Costo Percápita", value: `S/ ${stats.perCapita.toLocaleString('es-PE', { minimumFractionDigits: 2 })}`, color: 'text-red-600' },
          { label: "Total Empleados", value: stats.totalEmps, color: 'text-[#0a1f3c]' },
          { label: "Personal Activo", value: stats.activos, color: 'text-green-600' },
          { label: "Personal Cesado", value: stats.cesados, color: 'text-red-600' }
        ].map((k, i) => (
          <div key={i} className="bg-white p-4 rounded-xl border border-gray-200 shadow-sm flex flex-col items-center">
            <p className="text-[10px] font-bold text-blue-900 mb-2 uppercase">{k.label}</p>
            <p className={`text-2xl font-black ${k.color}`}>{k.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-6 bg-white rounded-xl border border-gray-200 shadow-sm flex flex-col overflow-hidden h-[600px]">
          <div className="bg-[#0a1f3c] text-white py-3 px-4 flex flex-col gap-3">
             <div className="flex justify-between items-center">
                <span className="font-bold text-sm tracking-widest uppercase italic">Jerarquía de Costos <span className="text-xs text-blue-300 ml-2 normal-case not-italic">({isSubGerenteView ? 'Líder / Grupo / Campaña / Cargo / Empleado' : 'Director / Grupo / Campaña / Gerencia / Cargo / Empleado'})</span></span>
                <button onClick={() => { setExpandedKeys(new Set()); setSearchTerm(''); }} className="text-[9px] bg-white/10 hover:bg-white/20 px-2 py-1 rounded transition-colors uppercase font-bold">Contraer / Limpiar</button>
             </div>
             <div className="relative w-full">
                <input 
                  type="text" 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Buscar Grupo, Campaña, Cargo o Empleado..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg text-black text-[10px] font-bold focus:outline-none focus:ring-2 focus:ring-blue-400"
                />
                <Search size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-gray-400" />
                {searchTerm && (
                   <button onClick={() => setSearchTerm('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-400 hover:text-red-500">
                     <X size={12} />
                   </button>
                )}
             </div>
          </div>
          <div className="overflow-y-auto flex-1 custom-scrollbar">
            <table className="w-full text-[10px]">
              <thead className="bg-gray-50 text-[#0a1f3c] border-b uppercase sticky top-0 z-10 font-black shadow-sm">
                <tr>
                  <th onClick={() => handleSort('name')} className="py-3 px-4 text-left cursor-pointer hover:bg-gray-100 transition-colors group" style={{ width: '70%' }}>
                    <div className="flex items-center gap-2">
                      Nivel Jerárquico
                      <ArrowUpDown size={10} className={`text-gray-400 ${sortConfig.key === 'name' ? 'text-blue-600' : ''}`} />
                    </div>
                  </th>
                  <th onClick={() => handleSort('total')} className="py-3 px-4 text-right cursor-pointer hover:bg-gray-100 transition-colors group">
                    <div className="flex items-center justify-end gap-2">
                      Costo Total
                      <ArrowUpDown size={10} className={`text-gray-400 ${sortConfig.key === 'total' ? 'text-blue-600' : ''}`} />
                    </div>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {renderTreeRows(filteredTree)}
                {filteredTree.length === 0 && (
                  <tr>
                    <td colSpan={2} className="py-10 text-center text-gray-400 font-bold italic">No se encontraron coincidencias para "{searchTerm}"</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-6 space-y-6">
          <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-sm flex flex-col h-full">
            <div className="flex justify-between items-center mb-6">
              <h3 
                onClick={() => setAuditModal({ title: `Auditoría: Costos por ${chartView}`, rows: unifiedChartData })}
                className="font-black text-[#0a1f3c] text-sm uppercase tracking-wider flex items-center gap-2 italic cursor-pointer hover:text-blue-600 transition-colors"
              >
                <BarChart3 size={18} /> Detalle de Costos por {chartView}
              </h3>
              <button 
                onClick={() => setChartView(prev => prev === 'PLANILLA' ? 'LOCADORES' : 'PLANILLA')}
                className="bg-[#0a1f3c] text-white px-4 py-2 rounded-lg font-black text-[10px] uppercase hover:bg-blue-900 transition-all flex items-center gap-2 italic shadow-md"
              >
                Cambiar a {chartView === 'PLANILLA' ? 'Locadores' : 'Planilla'}
              </button>
            </div>
            <div className="flex-1 h-[450px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={unifiedChartData} layout="vertical" margin={{ left: 120, right: 120 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                  <XAxis type="number" hide />
                  <YAxis dataKey="name" type="category" width={110} fontSize={9} fontWeight="bold" axisLine={false} tickLine={false} />
                  <Tooltip cursor={{fill: 'transparent'}} formatter={(v: number) => `S/ ${v.toLocaleString('es-PE')}`} />
                  <Bar dataKey="value" fill="#0a1f3c" barSize={35} radius={[0, 4, 4, 0]}>
                    <LabelList dataKey="value" position="right" fontSize={10} fontWeight="black" fill="#0a1f3c" offset={15} formatter={(v: number) => `S/ ${v.toLocaleString('es-PE', { maximumFractionDigits: 0 })}`} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {auditModal && (
        <div className="fixed inset-0 bg-black/50 z-[150] flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-300">
              <div className="bg-[#0a1f3c] p-8 text-white flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <TableIcon size={32} className="opacity-60" />
                    <div>
                      <h2 className="text-xl font-black uppercase italic leading-none">{auditModal.title}</h2>
                      <p className="text-[10px] font-bold text-blue-300 mt-2 tracking-[0.2em] uppercase italic">Distribución Económica Detallada</p>
                    </div>
                 </div>
                 <button onClick={() => setAuditModal(null)} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={28} /></button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                 <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-white">
                       <tr className="border-b-2 border-gray-100">
                          <th className="py-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Segmento</th>
                          <th className="py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest">Costo (S/)</th>
                          <th className="py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest">Q</th>
                          <th className="py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest">Dist. (%)</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                       {auditModal.rows.map((row, i) => (
                         <tr key={i} className="hover:bg-gray-50 transition-colors">
                            <td className="py-4 text-sm font-black text-[#0a1f3c] uppercase italic">{row.name}</td>
                            <td className="py-4 text-right text-sm font-bold text-[#0a1f3c]">S/ {row.value.toLocaleString()}</td>
                            <td className="py-4 text-right text-sm font-bold text-blue-600">{row.count}</td>
                            <td className="py-4 text-right">
                               <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-black">{row.percent}</span>
                            </td>
                         </tr>
                       ))}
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
                        <td className="py-3 px-2 text-right border-r border-gray-100">{formatValue(evo.totalES || 0)}</td>
                        <td className="py-3 px-2 text-right font-black text-[#0a1f3c] bg-blue-50/30">{formatValue(evo.costoMesActual)}</td>
                      </tr>
                    );
                  })}
                  {employeeEvolution.length === 0 && (
                     <tr>
                        <td colSpan={11} className="py-10 text-center text-gray-400 font-bold uppercase italic">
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

      {modalCampaign && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] w-full max-w-2xl overflow-hidden shadow-2xl relative">
            <button onClick={() => setModalCampaign(null)} className="absolute top-6 right-6 p-2 hover:bg-gray-100 rounded-full transition-all text-gray-400 hover:text-red-500"><X size={24} /></button>
            <div className="p-8">
              <div className="flex items-center gap-3 mb-6 border-b border-gray-100 pb-3">
                <PieIcon className="text-[#0a1f3c]" size={28} />
                <div>
                  <h3 className="text-2xl font-black text-[#0a1f3c] uppercase italic leading-none">{modalCampaign}</h3>
                  <p className="text-[10px] font-bold text-gray-400 mt-1 tracking-widest uppercase italic">Cruce de Costos por Cargo</p>
                </div>
              </div>
              <div className="h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={getPieData(modalCampaign)} dataKey="value" cx="50%" cy="50%" outerRadius={130} innerRadius={80} paddingAngle={5} label={({percent}) => `${percent}`}>
                      {getPieData(modalCampaign).map((_, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={({active, payload}: any) => {
                      if (active && payload?.length) {
                        return (
                          <div className="bg-white p-4 border border-gray-100 shadow-2xl rounded-xl text-xs font-black">
                            <p className="text-[#0a1f3c] mb-1">{payload[0].name}</p>
                            <p className="text-blue-500">S/ {payload[0].value.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</p>
                            <p className="text-gray-400">Distribución: {payload[0].payload.percent}</p>
                          </div>
                        );
                      }
                      return null;
                    }} />
                    <Legend verticalAlign="bottom" align="center" iconType="circle" wrapperStyle={{fontSize: '9px', fontWeight: 'black', paddingTop: '20px'}} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
