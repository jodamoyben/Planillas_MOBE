import React, { useMemo, useState } from 'react';
import { Employee } from '../types';
import { PlusSquare, MinusSquare, Search, ArrowUpDown, Filter } from 'lucide-react';

interface AbsentismoDashboardProps {
  data: Employee[];
  isSubGerenteView?: boolean;
}

type SortKey = 'name' | 'empleados' | 'trabajadores' | 'inasistencias' | 'planillaTotal' | 'rotacion' | 'bajas';

interface HierarchyNode {
  id: string;
  name: string;
  level: number;
  type: 'DIRECTOR' | 'GRUPO' | 'CAMPAÑA' | 'GERENCIA' | 'CARGO' | 'EMPLEADO';
  empleados: number;
  trabajadores: number;
  inasistencias: number;
  planillaTotal: number;
  bajas: number;
  rotacion: number;
  children?: HierarchyNode[];
}

export const AbsentismoDashboard: React.FC<AbsentismoDashboardProps> = ({ data, isSubGerenteView = false }) => {
  const [expandedNodes, setExpandedNodes] = useState<Set<string>>(new Set());
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState<{ key: SortKey; direction: 'asc' | 'desc' }>({
    key: 'trabajadores',
    direction: 'desc'
  });
  const [selectedDepartamentos, setSelectedDepartamentos] = useState<string[]>([]);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const departamentos = useMemo(() => {
    const deps = new Set(data.map(e => e.departamentos || 'NO ESPECIFICADO'));
    return Array.from(deps).sort();
  }, [data]);

  const toggleDepartamento = (dep: string) => {
    setSelectedDepartamentos(prev => 
      prev.includes(dep) ? prev.filter(d => d !== dep) : [...prev, dep]
    );
  };

  const filteredData = useMemo(() => {
    return data.filter(emp => {
      if (selectedDepartamentos.length > 0 && !selectedDepartamentos.includes(emp.departamentos || 'NO ESPECIFICADO')) {
        return false;
      }
      return true;
    });
  }, [data, selectedDepartamentos]);

  const hierarchyData = useMemo(() => {
    const buildNode = (id: string, name: string, level: number, type: HierarchyNode['type'], employees: Employee[], children?: HierarchyNode[]): HierarchyNode => {
      const isActivo = (e: Employee) => e.bajasRotacion === 'ACTIVO' ? 1 : 0;
      const isBaja = (e: Employee) => e.bajasRotacion === 'BAJA' ? 1 : 0;
      
      const trabajadores = employees.reduce((sum, e) => sum + isActivo(e), 0);
      const bajas = employees.reduce((sum, e) => sum + isBaja(e), 0);
      const empleados = trabajadores + bajas;
      const inasistencias = employees.reduce((sum, e) => sum + (e.inasistencias || 0), 0);
      const planillaTotal = employees.reduce((sum, e) => sum + (e.costoMesActual || 0), 0);
      const rotacion = trabajadores > 0 ? (bajas / trabajadores) * 100 : 0;

      return {
        id, name, level, type, empleados, trabajadores, inasistencias, planillaTotal, bajas, rotacion, children
      };
    };

    const keyExtractors = isSubGerenteView 
      ? [
          (e: Employee) => e.director || 'SIN DIRECCIÓN',
          (e: Employee) => e.grupo || 'OTROS',
          (e: Employee) => e.campaña || 'SIN CAMPAÑA',
          (e: Employee) => e.cargo || 'SIN CARGO',
          (e: Employee) => e.nombre || 'SIN NOMBRE'
        ]
      : [
          (e: Employee) => e.director || 'SIN DIRECCIÓN',
          (e: Employee) => e.grupo || 'OTROS',
          (e: Employee) => e.campaña || 'SIN CAMPAÑA',
          (e: Employee) => e.gerencia || 'SIN GERENCIA',
          (e: Employee) => e.cargo || 'SIN CARGO',
          (e: Employee) => e.nombre || 'SIN NOMBRE'
        ];

    const types = isSubGerenteView 
      ? ['DIRECTOR', 'GRUPO', 'CAMPAÑA', 'CARGO', 'EMPLEADO']
      : ['DIRECTOR', 'GRUPO', 'CAMPAÑA', 'GERENCIA', 'CARGO', 'EMPLEADO'];

    const buildHierarchy = (emps: Employee[], levelIndex: number, currentIdPrefix: string): HierarchyNode[] => {
      if (levelIndex >= keyExtractors.length) return [];
      const getVal = keyExtractors[levelIndex];
      const keys = Array.from(new Set(emps.map(getVal)));
      
      const type = types[levelIndex] as HierarchyNode['type'];
      const isLastLevel = levelIndex === keyExtractors.length - 1;

      return keys.map(key => {
        const cEmps = emps.filter(e => getVal(e) === key);
        const nextIdPrefix = `${currentIdPrefix}-${key}`;
        
        let children: HierarchyNode[] | undefined;
        if (!isLastLevel) {
          children = buildHierarchy(cEmps, levelIndex + 1, nextIdPrefix);
        }

        return buildNode(`L${levelIndex}-${nextIdPrefix}`, key, isLastLevel ? 5 : levelIndex, type, cEmps, children);
      });
    };

    const result = buildHierarchy(filteredData, 0, 'root');

    const sortNodes = (nodes: HierarchyNode[]) => {
      return [...nodes].sort((a, b) => {
        let valA: any = a[sortConfig.key];
        let valB: any = b[sortConfig.key];

        if (typeof valA === 'string') {
          return sortConfig.direction === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
        }
        return sortConfig.direction === 'asc' ? valA - valB : valB - valA;
      });
    };

    const sortTree = (nodes: HierarchyNode[]): HierarchyNode[] => {
      const sorted = sortNodes(nodes);
      sorted.forEach(node => {
        if (node.children) {
          node.children = sortTree(node.children);
        }
      });
      return sorted;
    };

    return sortTree(result);
  }, [filteredData, sortConfig, isSubGerenteView]);

  const toggleNode = (id: string) => {
    const next = new Set(expandedNodes);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setExpandedNodes(next);
  };

  const handleSort = (key: SortKey) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'desc' ? 'asc' : 'desc'
    }));
  };

  const normalizeForSearch = (str: string) => str.toUpperCase().replace(/,/g, '').trim().replace(/\s+/g, ' ');

  const renderNode = (node: HierarchyNode) => {
    const isExpanded = expandedNodes.has(node.id);
    const hasChildren = node.children && node.children.length > 0;
    
    if (searchTerm.length > 2 && !normalizeForSearch(node.name).includes(normalizeForSearch(searchTerm)) && !hasChildren) {
      return null;
    }

    const paddingLeft = node.level === 0 ? '1.5rem' : `${(node.level * 1.5) + 1.5}rem`;
    const bgColor = node.level === 0 ? 'bg-gray-50/80' : node.level === 1 ? 'bg-white' : node.level === 2 ? 'bg-gray-50/30' : 'bg-white';
    const textColor = node.level === 0 ? 'text-[#0a1f3c]' : node.level === 1 ? 'text-blue-900' : node.level === 2 ? 'text-blue-800' : 'text-gray-600';

    return (
      <React.Fragment key={node.id}>
        <tr className={`${bgColor} hover:bg-blue-50 transition-colors border-b border-gray-100`}>
          <td className="py-3 pr-6 flex items-center gap-3" style={{ paddingLeft }}>
            {hasChildren ? (
              <button 
                onClick={() => toggleNode(node.id)}
                className={`${textColor} hover:scale-110 transition-transform`}
              >
                {isExpanded ? <MinusSquare size={16} /> : <PlusSquare size={16} />}
              </button>
            ) : (
              <div className="w-4" />
            )}
            <span className={`uppercase ${node.level === 0 ? 'font-black' : node.level < 4 ? 'font-bold' : 'font-medium'} ${textColor} text-xs`}>
              {node.name}
            </span>
          </td>
          <td className="py-3 px-4 text-center font-medium text-blue-900">{node.empleados}</td>
          <td className="py-3 px-4 text-center font-medium text-blue-700">{node.trabajadores}</td>
          <td className="py-3 px-4 text-center font-medium text-gray-500">{node.inasistencias}</td>
          <td className="py-3 px-4 text-right font-medium text-[#0a1f3c]">S/ {node.planillaTotal.toLocaleString('es-PE', { minimumFractionDigits: 2 })}</td>
          <td className={`py-3 px-4 text-center font-bold ${node.rotacion > 10 ? 'text-red-600' : 'text-green-600'}`}>{node.rotacion.toFixed(2)} %</td>
          <td className="py-3 px-4 text-center font-medium text-red-500">{node.bajas}</td>
        </tr>
        {isExpanded && node.children?.map(child => renderNode(child))}
      </React.Fragment>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="bg-[#0a1f3c] rounded-t-xl p-6 text-white shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
        <div>
          <h2 className="text-3xl font-black italic tracking-tighter uppercase">Absentismo y Rotación</h2>
          <p className="text-blue-200 text-xs mt-1 font-bold italic tracking-widest uppercase">Métricas de Permanencia e Inasistencias</p>
        </div>
        <div className="flex flex-col md:flex-row items-center gap-4 w-full md:w-auto">
          <div className="relative">
            <button
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-sm transition-all ${
                selectedDepartamentos.length > 0 
                  ? 'bg-blue-500 text-white' 
                  : 'bg-white/10 text-white hover:bg-white/20'
              }`}
            >
              <Filter size={18} />
              DEPARTAMENTOS {selectedDepartamentos.length > 0 && `(${selectedDepartamentos.length})`}
            </button>
            
            {isFilterOpen && (
              <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-gray-100 z-50 max-h-96 flex flex-col">
                <div className="p-3 border-b border-gray-100 flex justify-between items-center bg-gray-50 rounded-t-xl">
                  <span className="font-bold text-gray-700 text-sm">Departamentos</span>
                  <button 
                    onClick={() => setSelectedDepartamentos([])}
                    className="text-xs text-blue-600 hover:text-blue-800 font-bold"
                  >
                    Limpiar
                  </button>
                </div>
                <div className="overflow-y-auto p-2">
                  {departamentos.map(dep => (
                    <label key={dep} className="flex items-center gap-3 p-2 hover:bg-blue-50 rounded-lg cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={selectedDepartamentos.includes(dep)}
                        onChange={() => toggleDepartamento(dep)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                      <span className="text-sm text-gray-700 font-medium">{dep}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="relative w-full md:w-80">
            <input 
              type="text" 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar..."
              className="w-full bg-white/10 border border-white/20 rounded-xl px-10 py-2.5 text-sm text-white placeholder-blue-200 outline-none focus:bg-white/20 transition-all font-bold"
            />
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-blue-200" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-gray-200 shadow-xl overflow-hidden">
        <table className="w-full text-[11px] border-collapse">
          <thead className="bg-[#0a1f3c] text-white uppercase italic font-black sticky top-0 z-10">
            <tr>
              <th onClick={() => handleSort('name')} className="py-4 px-6 text-left border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group" style={{ minWidth: '350px', width: '35%' }}>
                <div className="flex items-center gap-2">
                  {isSubGerenteView ? 'LÍDER / GRUPO / CAMPAÑA / CARGO / EMPLEADO' : 'DIRECTOR / GRUPO / CAMPAÑA / GERENCIA / CARGO / EMPLEADO'}
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'name' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
              <th onClick={() => handleSort('empleados')} className="py-4 px-4 text-center border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group">
                <div className="flex items-center justify-center gap-2">
                  # EMPLEADOS
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'empleados' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
              <th onClick={() => handleSort('trabajadores')} className="py-4 px-4 text-center border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group">
                <div className="flex items-center justify-center gap-2">
                  # TRABAJADORES (ACTIVOS)
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'trabajadores' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
              <th onClick={() => handleSort('inasistencias')} className="py-4 px-4 text-center border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group">
                <div className="flex items-center justify-center gap-2">
                  # INASISTENCIAS
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'inasistencias' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
              <th onClick={() => handleSort('planillaTotal')} className="py-4 px-4 text-right border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group">
                <div className="flex items-center justify-end gap-2">
                  PLANILLA TOTAL
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'planillaTotal' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
              <th onClick={() => handleSort('rotacion')} className="py-4 px-4 text-center border-r border-white/10 cursor-pointer hover:bg-blue-900 transition-colors group">
                <div className="flex items-center justify-center gap-2">
                  % ROTACION
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'rotacion' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
              <th onClick={() => handleSort('bajas')} className="py-4 px-4 text-center cursor-pointer hover:bg-blue-900 transition-colors group">
                <div className="flex items-center justify-center gap-2">
                  BAJAS
                  <ArrowUpDown size={12} className={`opacity-40 group-hover:opacity-100 ${sortConfig.key === 'bajas' ? 'opacity-100 text-blue-400' : ''}`} />
                </div>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {hierarchyData.map(node => renderNode(node))}
            {hierarchyData.length === 0 && (
              <tr>
                <td colSpan={7} className="py-20 text-center text-gray-400 font-bold italic uppercase tracking-widest bg-gray-50/50">
                  No se encontraron coincidencias
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
};
