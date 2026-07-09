import React, { useMemo, useState } from 'react';
import { 
  Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LabelList, BarChart, CartesianGrid, Treemap,
  LineChart, Line, ComposedChart
} from 'recharts';
import { Employee } from '../types';
import { KPICard } from './KPICard';
import { Repeat, X, Table as TableIcon, Info, Maximize2, PieChart as PieIcon, ChevronDown, ChevronRight, TrendingUp } from 'lucide-react';

interface GeneralesDashboardProps {
  data: Employee[];
  allData: Employee[];
}

const CELESTE = '#215EBB';
const MARRON_CLARO = '#C3B692'; 

const COLORS_PALETTE = [
  '#215EBB', '#AFCEE3', '#0E2859', '#CE6C37', '#C3B692', '#1f8fcc', '#f59e0b'
];

const GEN_INFO: Record<string, { range: string; years: string }> = {
  'GENERACIÓN Z': { range: '12 a 27 años', years: '1997 – 2012' },
  'MILLENNIALS (GEN Y)': { range: '28 a 43 años', years: '1981 – 1996' },
  'GENERACIÓN X': { range: '44 a 59 años', years: '1965 – 1980' },
  'BABY BOOMERS': { range: '60 a 78 años', years: '1946 – 1964' },
  'SIN DEFINIR': { range: 'N/A', years: 'Sin datos de edad' }
};

const GENERATION_ORDER = [
  'GENERACIÓN Z',
  'MILLENNIALS (GEN Y)',
  'GENERACIÓN X',
  'BABY BOOMERS'
];

const GEN_COLORS: Record<string, string> = {
  'GENERACIÓN Z': '#215EBB',
  'MILLENNIALS (GEN Y)': '#AFCEE3',
  'GENERACIÓN X': '#0E2859',
  'BABY BOOMERS': '#CE6C37'
};

const formatValue = (v: number) => v.toLocaleString('es-PE', { maximumFractionDigits: 2 });

const CustomXAxisTick = (props: any) => {
  const { x, y, payload } = props;
  const val = payload.value || "";
  const words = val.split(' ');
  const lines = words.length > 2 
    ? [words.slice(0, 2).join(' '), words.slice(2).join(' ')]
    : [val];

  return (
    <g transform={`translate(${x},${y})`}>
      {lines.map((line: string, i: number) => (
        <text 
          key={i} 
          x={0} 
          y={i * 12} 
          dy={16} 
          textAnchor="middle" 
          fill="#4b5563" 
          fontSize={10} 
          fontWeight="800" 
          className="uppercase tracking-tight"
        >
          {line}
        </text>
      ))}
    </g>
  );
};

// Helper functions for categorization
const getSeniorityCategory = (m: number) => {
  if (isNaN(m) || m <= 3) return '0 A 3 MESES';
  if (m <= 6) return '3 A 6 MESES';
  if (m <= 9) return '6 A 9 MESES';
  if (m <= 12) return '9 A 12 MESES';
  if (m <= 16) return '12 A 16 MESES';
  return '16 A MAS';
};

const getAgeCategory = (age: number) => {
  if (isNaN(age) || (age >= 18 && age <= 24)) return '18-24 AÑOS';
  if (age <= 34) return '25-34 AÑOS';
  if (age <= 44) return '35-44 AÑOS';
  if (age <= 54) return '45-54 AÑOS';
  if (age <= 64) return '55-64 AÑOS';
  return '65+ AÑOS';
};

const ChartCard: React.FC<{ 
  title: string; 
  children: React.ReactNode; 
  extra?: React.ReactNode; 
  className?: string;
  onTitleClick?: () => void;
}> = ({ title, children, extra, className = "", onTitleClick }) => (
  <div className={`bg-white rounded-[1.5rem] shadow-md border border-gray-100 flex flex-col overflow-visible ${className}`}>
    <div className="bg-[#0a1f3c] px-8 py-4 flex flex-col md:flex-row justify-between items-center gap-4 rounded-t-[1.5rem]">
      <h3 
        onClick={onTitleClick}
        className={`text-sm md:text-base font-black text-white uppercase tracking-wider flex-1 text-center leading-tight italic ${onTitleClick ? 'cursor-pointer hover:text-blue-200 transition-colors' : ''}`}
      >
        {title}
      </h3>
      <div className="flex gap-2 shrink-0">
        {extra}
      </div>
    </div>
    <div className="flex-1 p-6 relative">
      {children}
    </div>
  </div>
);

const MultiSelectDropdown = ({ options, selected, onChange, placeholder = "TODOS" }: { options: string[], selected: string[], onChange: (val: string[]) => void, placeholder?: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter(item => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  const isAllSelected = selected.length === 0;

  return (
    <div className="relative min-w-[200px]" ref={dropdownRef}>
      <div 
        className="bg-gray-50 border border-gray-200 text-[#0a1f3c] text-xs font-bold rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer flex justify-between items-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="truncate max-w-[150px]">
          {isAllSelected ? placeholder : `${selected.length} seleccionados`}
        </span>
        <ChevronDown size={14} className="ml-2 text-gray-400" />
      </div>
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-full bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-60 overflow-y-auto custom-scrollbar">
          <div 
            className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-xs font-bold text-[#0a1f3c] border-b border-gray-100 flex items-center gap-2"
            onClick={() => onChange([])}
          >
            <input type="checkbox" checked={isAllSelected} readOnly className="rounded text-blue-600 focus:ring-blue-500" />
            TODOS
          </div>
          {options.map(opt => (
            <div 
              key={opt}
              className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-xs font-bold text-[#0a1f3c] flex items-center gap-2"
              onClick={() => toggleOption(opt)}
            >
              <input type="checkbox" checked={selected.includes(opt) || isAllSelected} readOnly className="rounded text-blue-600 focus:ring-blue-500" />
              <span className="truncate">{opt}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const getCargoGroup = (cargo: string) => {
  const upper = cargo.toUpperCase();
  if (upper.includes('AGENTE DE SEGURIDAD')) return 'AGENTE DE SEGURIDAD';
  if (upper.includes('AGENTE') || upper.includes('TELEOPERADOR') || upper.includes('ASESOR TELEFONICO') || upper.includes('ATENCION AL CLIENTE')) return 'AGENTE TELEFÓNICO';
  if (upper.includes('ANALISTA')) return 'ANALISTA';
  if (upper.includes('ASESOR')) return 'ASESOR';
  if (upper.includes('ASISTENTE')) return 'ASISTENTE';
  if (upper.includes('COORDINADOR')) return 'COORDINADOR';
  if (upper.includes('ESPECIALISTA')) return 'ESPECIALISTA';
  if (upper.includes('GERENTE')) return 'GERENTE';
  if (upper.includes('JEFE')) return 'JEFE';
  if (upper.includes('SUPERVISOR')) return 'SUPERVISOR';
  if (upper.includes('PRACTICANTE')) return 'PRACTICANTE';
  if (upper.includes('EJECUTIVO')) return 'EJECUTIVO';
  if (upper.includes('OPERARIO')) return 'OPERARIO';
  if (upper.includes('GESTOR')) return 'GESTOR';
  if (upper.includes('SOPORTE')) return 'SOPORTE';
  if (upper.includes('DESARROLLADOR') || upper.includes('PROGRAMADOR')) return 'DESARROLLADOR';
  
  return upper.split(/[\s-]+/)[0] || 'OTROS';
};

const SimpleMultiSelectDropdown = ({ options, selected, onChange, placeholder = "TODOS" }: { options: string[], selected: string[], onChange: (val: string[]) => void, placeholder?: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const ref = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const h = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setIsOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const toggle = (opt: string) => onChange(selected.includes(opt) ? selected.filter(x => x !== opt) : [...selected, opt]);
  const isAll = selected.length === 0;
  return (
    <div className="relative min-w-[180px]" ref={ref}>
      <div className="bg-gray-50 border border-gray-200 text-[#0a1f3c] text-xs font-bold rounded-lg px-3 py-1.5 cursor-pointer flex justify-between items-center" onClick={() => setIsOpen(!isOpen)}>
        <span className="truncate max-w-[130px]">{isAll ? placeholder : `${selected.length} seleccionados`}</span>
        <ChevronDown size={14} className="ml-2 text-gray-400" />
      </div>
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-[220px] bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-72 overflow-y-auto">
          <div className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-xs font-bold text-[#0a1f3c] border-b border-gray-100 flex items-center gap-2" onClick={() => onChange([])}>
            <input type="checkbox" checked={isAll} readOnly className="rounded" /> TODOS
          </div>
          {options.map(opt => (
            <div key={opt} className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-xs font-bold text-gray-700 flex items-center gap-2" onClick={() => toggle(opt)}>
              <input type="checkbox" checked={selected.includes(opt)} readOnly className="rounded" />
              <span className="truncate">{opt}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const GroupedMultiSelectDropdown = ({ groups, selected, onChange, placeholder = "TODOS" }: { groups: { name: string, items: string[] }[], selected: string[], onChange: (val: string[]) => void, placeholder?: string }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
  const dropdownRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleOption = (option: string) => {
    if (selected.includes(option)) {
      onChange(selected.filter(item => item !== option));
    } else {
      onChange([...selected, option]);
    }
  };

  const toggleGroup = (groupName: string, items: string[]) => {
    const allSelected = items.every(item => selected.includes(item));
    if (allSelected) {
      onChange(selected.filter(c => !items.includes(c)));
    } else {
      onChange(Array.from(new Set([...selected, ...items])));
    }
  };

  const toggleExpand = (groupName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const next = new Set(expandedGroups);
    if (next.has(groupName)) next.delete(groupName);
    else next.add(groupName);
    setExpandedGroups(next);
  };

  const isAllSelected = selected.length === 0;

  return (
    <div className="relative min-w-[200px]" ref={dropdownRef}>
      <div 
        className="bg-gray-50 border border-gray-200 text-[#0a1f3c] text-xs font-bold rounded-lg px-3 py-1.5 outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer flex justify-between items-center"
        onClick={() => setIsOpen(!isOpen)}
      >
        <span className="truncate max-w-[150px]">
          {isAllSelected ? placeholder : `${selected.length} seleccionados`}
        </span>
        <ChevronDown size={14} className="ml-2 text-gray-400" />
      </div>
      {isOpen && (
        <div className="absolute top-full left-0 mt-1 w-[250px] bg-white border border-gray-200 rounded-lg shadow-xl z-50 max-h-80 overflow-y-auto custom-scrollbar">
          <div 
            className="px-3 py-2 hover:bg-gray-50 cursor-pointer text-xs font-bold text-[#0a1f3c] border-b border-gray-100 flex items-center gap-2"
            onClick={() => onChange([])}
          >
            <input type="checkbox" checked={isAllSelected} readOnly className="rounded text-blue-600 focus:ring-blue-500" />
            TODOS
          </div>
          {groups.map(group => (
            <div key={group.name} className="border-b border-gray-50 last:border-0">
              <div className="px-3 py-2 hover:bg-gray-50 cursor-pointer flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1" onClick={() => toggleGroup(group.name, group.items)}>
                  <input type="checkbox" checked={group.items.every(item => selected.includes(item)) || isAllSelected} readOnly className="rounded text-blue-600 focus:ring-blue-500" />
                  <span className="text-xs font-bold text-[#0a1f3c] truncate">{group.name}</span>
                </div>
                {group.items.length > 1 && (
                  <div className="p-1 hover:bg-gray-200 rounded" onClick={(e) => toggleExpand(group.name, e)}>
                    {expandedGroups.has(group.name) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  </div>
                )}
              </div>
              {expandedGroups.has(group.name) && group.items.length > 1 && (
                <div className="bg-gray-50/50 py-1">
                  {group.items.map(opt => (
                    <div 
                      key={opt}
                      className="px-3 py-1.5 pl-8 hover:bg-gray-100 cursor-pointer text-[10px] font-bold text-gray-600 flex items-center gap-2"
                      onClick={() => toggleOption(opt)}
                    >
                      <input type="checkbox" checked={selected.includes(opt) || isAllSelected} readOnly className="rounded text-blue-600 focus:ring-blue-500" />
                      <span className="truncate">{opt}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

const CustomTreemapContent = (props: any) => {
  const { root, x, y, width, height, index, name, value } = props;
  
  const percent = root?.value ? ((value / root.value) * 100).toFixed(1) : 0;
  const isStrip = width / height > 2.5;
  
  // Helper for abbreviation
  const getDisplayName = (n: string) => {
      if (n.length > 15) {
          const parts = n.split(' ');
          if (parts.length > 1) {
              return `${parts[0].charAt(0)}. ${parts[parts.length - 1]}`;
          }
      }
      return n;
  };

  const displayName = getDisplayName(name);

  // Hide text if box is too small
  if (width < 30 || height < 30) {
    return (
      <g>
        <rect
          x={x}
          y={y}
          width={width}
          height={height}
          style={{
            fill: COLORS_PALETTE[index % COLORS_PALETTE.length],
            stroke: '#fff',
            strokeWidth: 2,
            strokeOpacity: 1,
          }}
        />
      </g>
    );
  }

  return (
    <g>
      <rect
        x={x}
        y={y}
        width={width}
        height={height}
        style={{
          fill: COLORS_PALETTE[index % COLORS_PALETTE.length],
          stroke: '#fff',
          strokeWidth: 2,
          strokeOpacity: 1,
        }}
      />
      {isStrip ? (
        <text x={x + width / 2} y={y + height / 2} textAnchor="middle" fill="#fff" dominantBaseline="central" fontSize={12}>
          <tspan>{`${percent}%`}</tspan>
          <tspan dx="8">{displayName}</tspan>
          <tspan opacity={0.9} dx="8" fontSize={10}>{`(${formatValue(value)})`}</tspan>
        </text>
      ) : (
        <text x={x + width / 2} y={y + height / 2} textAnchor="middle" fill="#fff">
          <tspan x={x + width / 2} dy="-1.0em" fontSize={Math.min(width / 4, 24)}>{`${percent}%`}</tspan>
          
          {displayName.includes(' ') ? (
             <>
                <tspan x={x + width / 2} dy="1.3em" fontSize={Math.min(width / 7, 12)}>{displayName.split(' ')[0]}</tspan>
                <tspan x={x + width / 2} dy="1.1em" fontSize={Math.min(width / 7, 12)}>{displayName.split(' ').slice(1).join(' ')}</tspan>
             </>
          ) : (
             <tspan x={x + width / 2} dy="1.3em" fontSize={Math.min(width / 6, 12)}>{displayName}</tspan>
          )}
          
          <tspan x={x + width / 2} dy="1.3em" fontSize={10} opacity={0.8}>{`${formatValue(value)}`}</tspan>
        </text>
      )}
    </g>
  );
};

const GroupedCargoTable = ({ data, limit, onViewAll, titleCol = "Categoría / Cargo" }: { data: any[], limit?: number, onViewAll?: () => void, titleCol?: string }) => {
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const toggleGroup = (name: string) => {
    const next = new Set(expandedGroups);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    setExpandedGroups(next);
  };

  const displayData = limit ? data.slice(0, limit) : data;

  return (
    <div className="w-full overflow-y-auto custom-scrollbar h-full pr-2 flex flex-col">
      <table className="w-full text-left border-collapse flex-1 table-fixed">
        <thead className="sticky top-0 bg-white z-10">
          <tr className="border-b-2 border-gray-100">
            <th className="py-3 px-2 text-[10px] font-black text-gray-400 uppercase tracking-widest w-[60%]">{titleCol}</th>
            <th className="py-3 px-2 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest w-[20%]">Cantidad (Q)</th>
            <th className="py-3 px-2 text-right text-[10px] font-black text-gray-400 uppercase tracking-widest w-[20%]">Distribución (%)</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {displayData.map((group, i) => (
            <React.Fragment key={i}>
              <tr 
                className="hover:bg-gray-50 transition-colors cursor-pointer group"
                onClick={() => toggleGroup(group.name)}
              >
                <td className="py-3 px-2 text-xs font-black text-[#0a1f3c] uppercase">
                  <div className="flex items-center gap-2">
                    {expandedGroups.has(group.name) ? <ChevronDown size={14} className="text-blue-500 shrink-0" /> : <ChevronRight size={14} className="text-gray-400 group-hover:text-blue-500 shrink-0" />}
                    <span className="truncate" title={group.name}>{group.name}</span>
                  </div>
                </td>
                <td className="py-3 px-2 text-right text-xs font-bold text-blue-600">{formatValue(group.value)}</td>
                <td className="py-3 px-2 text-right">
                  <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-[10px] font-black">{group.percent}</span>
                </td>
              </tr>
              {expandedGroups.has(group.name) && group.items.map((item: any, j: number) => (
                <tr key={`${i}-${j}`} className="bg-gray-50/50 hover:bg-gray-100 transition-colors">
                  <td className="py-2 px-2 pl-8 text-[10px] font-bold text-gray-600 uppercase">
                    <div className="truncate" title={item.name}>{item.name}</div>
                  </td>
                  <td className="py-2 px-2 text-right text-[10px] font-bold text-gray-500">{formatValue(item.value)}</td>
                  <td className="py-2 px-2 text-right text-[10px] font-bold text-gray-500">{item.percent}</td>
                </tr>
              ))}
            </React.Fragment>
          ))}
        </tbody>
      </table>
      {limit && data.length > limit && onViewAll && (
        <div className="py-4 flex justify-center border-t border-gray-100 mt-auto sticky bottom-0 bg-white z-10">
          <button 
            onClick={onViewAll}
            className="px-6 py-2 bg-[#0a1f3c] text-white rounded-lg text-xs font-black uppercase tracking-widest hover:bg-blue-900 transition-colors shadow-md"
          >
            Ver Todas
          </button>
        </div>
      )}
    </div>
  );
};

const PieOfPieChart = ({ data }: { data: any[] }) => {
  if (!data || data.length === 0) return null;
  
  const sortedData = [...data].sort((a, b) => b.value - a.value);
  const topItem = sortedData[0];
  const others = sortedData.slice(1);
  const othersTotal = others.reduce((acc, curr) => acc + curr.value, 0);
  const total = topItem.value + othersTotal;

  const mainPieData = [
    { name: topItem.name, value: topItem.value, percent: ((topItem.value / total) * 100).toFixed(2) + '%' },
    { name: 'OTROS', value: othersTotal, percent: ((othersTotal / total) * 100).toFixed(2) + '%' }
  ];

  const subPieData = others.map(item => ({
    ...item,
    percent: ((item.value / total) * 100).toFixed(2) + '%'
  }));

  return (
    <div className="w-full h-full flex flex-col relative">
      <div className="flex-1 flex items-center justify-center relative">
        <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
           <line x1="42%" y1="20%" x2="62%" y2="25%" stroke="#cbd5e1" strokeWidth="1" />
           <line x1="42%" y1="80%" x2="62%" y2="75%" stroke="#cbd5e1" strokeWidth="1" />
           <circle cx="42%" cy="20%" r="3" fill="#cbd5e1" />
           <circle cx="42%" cy="80%" r="3" fill="#cbd5e1" />
        </svg>
        
        <div className="w-1/2 h-full z-10">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={mainPieData}
                dataKey="value"
                cx="60%"
                cy="50%"
                outerRadius={120}
                labelLine={false}
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name, value }) => {
                  const RADIAN = Math.PI / 180;
                  const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
                  const x = cx + radius * Math.cos(-midAngle * RADIAN);
                  const y = cy + radius * Math.sin(-midAngle * RADIAN);
                  return (
                    <text x={x} y={y} fill={index === 0 ? "#0a1f3c" : "#fff"} textAnchor={x > cx ? 'start' : 'end'} dominantBaseline="central" fontSize="12" fontWeight="bold">
                      {`${formatValue(value)} (${mainPieData[index].percent})`}
                    </text>
                  );
                }}
              >
                <Cell fill="#b8d4e3" />
                <Cell fill="#1f8fcc" />
              </Pie>
              <Tooltip formatter={(value, name, props) => [`${formatValue(value as number)} (${props.payload.percent})`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        <div className="w-1/2 h-full z-10">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={subPieData}
                dataKey="value"
                cx="40%"
                cy="50%"
                outerRadius={90}
                labelLine={false}
                label={({ cx, cy, midAngle, innerRadius, outerRadius, percent, index, name, value }) => {
                  const RADIAN = Math.PI / 180;
                  const radius = innerRadius + (outerRadius - innerRadius) * 0.6;
                  const x = cx + radius * Math.cos(-midAngle * RADIAN);
                  const y = cy + radius * Math.sin(-midAngle * RADIAN);
                  return (
                    <text x={x} y={y} fill="#fff" textAnchor="middle" dominantBaseline="central" fontSize="10" fontWeight="bold">
                      {`${formatValue(value)} (${subPieData[index].percent})`}
                    </text>
                  );
                }}
              >
                {subPieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value, name, props) => [`${formatValue(value as number)} (${props.payload.percent})`, name]} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      <div className="flex flex-wrap justify-center gap-4 mt-2">
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-[#1f8fcc]"></div><span className="text-[10px] font-black text-[#0a1f3c] uppercase">OTROS</span></div>
        <div className="flex items-center gap-1"><div className="w-3 h-3 rounded-full bg-[#b8d4e3]"></div><span className="text-[10px] font-black text-gray-400 uppercase">{topItem.name}</span></div>
        {subPieData.slice(0, 3).map((item, idx) => (
          <div key={idx} className="flex items-center gap-1"><div className="w-3 h-3 rounded-full" style={{backgroundColor: COLORS_PALETTE[idx % COLORS_PALETTE.length]}}></div><span className="text-[10px] font-black text-[#0a1f3c] uppercase">{item.name}</span></div>
        ))}
      </div>
    </div>
  );
};

const getPlanillaGroup = (planilla: string) => {
  const upper = planilla.toUpperCase();
  if (upper.includes('FACTURA')) return 'FACTURA';
  if (upper.includes('PLANILLA')) return 'PLANILLA';
  if (upper.includes('RXH') || upper.includes('RECIBO')) return 'RECIBO POR HONORARIOS';
  if (upper.includes('PRACTICANTE') || upper.includes('FORMATIVA')) return 'MODALIDAD FORMATIVA';
  return 'RH';
};

export const GeneralesDashboard: React.FC<GeneralesDashboardProps> = ({ data, allData }) => {
  const [topDisplayMode, setTopDisplayMode] = useState<'CANTIDAD' | 'PORCENTAJE'>('CANTIDAD');
  const [demographicView, setDemographicView] = useState<'ANTIGUEDAD' | 'EDAD'>('ANTIGUEDAD');
  const [demographicDisplayMode, setDemographicDisplayMode] = useState<'CANTIDAD' | 'PORCENTAJE'>('CANTIDAD');
  const [pieView, setPieView] = useState<'GENERO' | 'NACIONALIDAD'>('GENERO');
  const [auditSort, setAuditSort] = useState<{key: string, dir: 'asc'|'desc'}>({key: 'value', dir: 'desc'});
  const [auditModal, setAuditModal] = useState<{ title: string; rows: any[]; type?: 'GEN' } | null>(null);
  const [showAllModal, setShowAllModal] = useState<{title: string, data: any[], type?: string} | null>(null);
  const [drillDownRange, setDrillDownRange] = useState<string | null>(null);

  // New state for evolutivo modals
  const [evolutivoColabModal, setEvolutivoColabModal] = useState(false);
  const [evolutivoRotacionModal, setEvolutivoRotacionModal] = useState(false);
  const [selectedMonthForRotacionDetail, setSelectedMonthForRotacionDetail] = useState<string | null>(null);
  const [rotacionDetailTab, setRotacionDetailTab] = useState<'grupos' | 'campañas'>('grupos');
  const [rotacionDetailSort, setRotacionDetailSort] = useState<'contratados' | 'cesados' | 'rotacion'>('cesados');

  // New state for Regimen filter and distribution modal
  const [filterRegimen, setFilterRegimen] = useState<string[]>([]);
  const [regimenDistModal, setRegimenDistModal] = useState(false);
  const [regimenDrilldown, setRegimenDrilldown] = useState<string | null>(null);
  const [ahorroAPEModal, setAhorroAPEModal] = useState(false);
  const [ahorroAPETab, setAhorroAPETab] = useState('comparativa');
  const [ahorroAPEDetailModal, setAhorroAPEDetailModal] = useState(false);
  const [proyeccionCantidad, setProyeccionCantidad] = useState(1);

  // Local Filters State
  const [filterPlanilla, setFilterPlanilla] = useState<string[]>([]);
  const [filterCargo, setFilterCargo] = useState<string[]>([]);

  // Derived Data based on Local Filters
  const filteredData = useMemo(() => {
    return data.filter(e => {
      if (filterPlanilla.length > 0 && !filterPlanilla.includes(e.planilla)) return false;
      if (filterCargo.length > 0 && !filterCargo.includes(e.cargo)) return false;
      if (filterRegimen.length > 0 && !filterRegimen.includes(e.regimen || 'SIN RÉGIMEN')) return false;
      return true;
    });
  }, [data, filterPlanilla, filterCargo, filterRegimen]);

  // Unique values for filters
  const uniquePlanillas = useMemo(() => Array.from(new Set(data.map(e => e.planilla))).sort(), [data]);
  const uniqueCargos = useMemo(() => Array.from(new Set(data.map(e => e.cargo))).sort(), [data]);
  const uniqueRegimenes = useMemo(() => Array.from(new Set(data.map(e => e.regimen || 'SIN RÉGIMEN'))).sort(), [data]);

  const planillaFilterGroups = useMemo(() => {
    const groups: Record<string, string[]> = {};
    uniquePlanillas.forEach(p => {
      const groupName = getPlanillaGroup(p);
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(p);
    });
    return Object.entries(groups)
      .map(([name, items]) => ({ name, items: items.sort() }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [uniquePlanillas]);

  const cargoFilterGroups = useMemo(() => {
    const groups: Record<string, string[]> = {};
    uniqueCargos.forEach(cargo => {
      const groupName = getCargoGroup(cargo);
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(cargo);
    });
    return Object.entries(groups)
      .map(([name, items]) => ({ name, items: items.sort() }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [uniqueCargos]);

  const cargoTableData = useMemo(() => {
    const groups: Record<string, { name: string, value: number, items: { name: string, value: number }[] }> = {};
    let total = 0;
    
    filteredData.forEach(e => {
      const cargo = e.cargo.toUpperCase();
      const groupName = getCargoGroup(cargo);
      
      if (!groups[groupName]) {
        groups[groupName] = { name: groupName, value: 0, items: [] };
      }
      
      groups[groupName].value += 1;
      total += 1;
      
      const existingItem = groups[groupName].items.find(i => i.name === cargo);
      if (existingItem) {
        existingItem.value += 1;
      } else {
        groups[groupName].items.push({ name: cargo, value: 1 });
      }
    });

    return Object.values(groups)
      .map(g => ({
        ...g,
        percent: total > 0 ? ((g.value / total) * 100).toFixed(2) + '%' : '0%',
        items: g.items.sort((a, b) => b.value - a.value).map(i => ({
          ...i,
          percent: total > 0 ? ((i.value / total) * 100).toFixed(2) + '%' : '0%'
        }))
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const distritoTableData = useMemo(() => {
    const groups: Record<string, { name: string, value: number, items: { name: string, value: number }[] }> = {};
    let total = 0;
    
    filteredData.forEach(e => {
      const distrito = e.distrito || 'NO ESPECIFICADO';
      const departamento = e.departamento || 'NO ESPECIFICADO';
      
      if (!groups[departamento]) {
        groups[departamento] = { name: departamento, value: 0, items: [] };
      }
      
      groups[departamento].value += 1;
      total += 1;
      
      const existingItem = groups[departamento].items.find(i => i.name === distrito);
      if (existingItem) {
        existingItem.value += 1;
      } else {
        groups[departamento].items.push({ name: distrito, value: 1 });
      }
    });

    return Object.values(groups)
      .map(g => ({
        ...g,
        percent: total > 0 ? ((g.value / total) * 100).toFixed(2) + '%' : '0%',
        items: g.items.sort((a, b) => b.value - a.value).map(i => ({
          ...i,
          percent: total > 0 ? ((i.value / total) * 100).toFixed(2) + '%' : '0%'
        }))
      }))
      .sort((a, b) => b.value - a.value);
  }, [filteredData]);

  const stats = useMemo(() => {
    const total = filteredData.length;
    const activos = filteredData.filter(e => e.estado === 'Activo').length;
    const cesados = filteredData.filter(e => e.estado === 'Cesado').length;
    const rotacion = total > 0 ? ((cesados / total) * 100).toFixed(2) : "0.00";
    const validAges = filteredData.filter(e => e.edad > 0);
    const promEdad = validAges.length > 0 
      ? (validAges.reduce((acc, curr) => acc + curr.edad, 0) / validAges.length).toFixed(0)
      : "0";
    const campañas = new Set(filteredData.map(e => e.campaña.trim().toUpperCase())).size;
    
    return { total, activos, cesados, rotacion, promEdad, campañas };
  }, [filteredData]);

  // Evolutivo de Colaboradores y Rotación (mes a mes, sobre allData filtrado por planilla/cargo/regimen)
  const MONTH_ORDER_GEN = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
  const evolutivoMesData = useMemo(() => {
    const base = allData.filter(e => {
      if (filterPlanilla.length > 0 && !filterPlanilla.includes(e.planilla)) return false;
      if (filterCargo.length > 0 && !filterCargo.includes(e.cargo)) return false;
      if (filterRegimen.length > 0 && !filterRegimen.includes(e.regimen || 'SIN RÉGIMEN')) return false;
      return true;
    });
    const byMes: Record<string, { mes: string; año: string; total: number; activos: number; cesados: number; rotacion: number }> = {};
    base.forEach(e => {
      const key = `${e.año}-${MONTH_ORDER_GEN.indexOf(e.mes).toString().padStart(2,'0')}-${e.mes} ${e.año}`;
      if (!byMes[key]) byMes[key] = { mes: e.mes, año: e.año, total: 0, activos: 0, cesados: 0, rotacion: 0 };
      byMes[key].total++;
      if (e.estado === 'Activo') byMes[key].activos++;
      if (e.estado === 'Cesado') byMes[key].cesados++;
    });
    return Object.entries(byMes)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([, v]) => ({
        ...v,
        label: `${v.mes.substring(0,3)} ${v.año}`,
        rotacion: v.total > 0 ? parseFloat(((v.cesados / v.total) * 100).toFixed(2)) : 0,
      }));
  }, [allData, filterPlanilla, filterCargo, filterRegimen]);

  const rotacionDetailData = useMemo(() => {
    if (!selectedMonthForRotacionDetail) return { topGrupos: [], topCampañas: [] };
    
    const base = allData.filter(e => {
      if (filterPlanilla.length > 0 && !filterPlanilla.includes(e.planilla)) return false;
      if (filterCargo.length > 0 && !filterCargo.includes(e.cargo)) return false;
      if (filterRegimen.length > 0 && !filterRegimen.includes(e.regimen || 'SIN RÉGIMEN')) return false;
      const lbl = `${e.mes.substring(0,3)} ${e.año}`;
      return lbl === selectedMonthForRotacionDetail;
    });

    const byGrupo: Record<string, { director: string, grupo: string, contratados: number, cesados: number, rotacion: number }> = {};
    const byCampaña: Record<string, { director: string, grupo: string, campaña: string, contratados: number, cesados: number, rotacion: number }> = {};

    base.forEach(e => {
      const dir = e.director || 'SIN DIRECTOR';
      const gru = e.grupo || 'SIN GRUPO';
      const cam = e.campaña || 'SIN CAMPAÑA';

      const gKey = `${dir}|${gru}`;
      if (!byGrupo[gKey]) byGrupo[gKey] = { director: dir, grupo: gru, contratados: 0, cesados: 0, rotacion: 0 };
      byGrupo[gKey].contratados++;
      if (e.estado === 'Cesado') byGrupo[gKey].cesados++;

      const cKey = `${dir}|${gru}|${cam}`;
      if (!byCampaña[cKey]) byCampaña[cKey] = { director: dir, grupo: gru, campaña: cam, contratados: 0, cesados: 0, rotacion: 0 };
      byCampaña[cKey].contratados++;
      if (e.estado === 'Cesado') byCampaña[cKey].cesados++;
    });

    const calcRotacion = (item: any) => {
      item.rotacion = item.contratados > 0 ? parseFloat(((item.cesados / item.contratados) * 100).toFixed(2)) : 0;
    };

    const sortFn = (a: any, b: any) => {
      if (rotacionDetailSort === 'contratados') return b.contratados - a.contratados || b.cesados - a.cesados;
      if (rotacionDetailSort === 'rotacion') return b.rotacion - a.rotacion || b.cesados - a.cesados;
      return b.cesados - a.cesados || b.rotacion - a.rotacion;
    };

    const topGrupos = Object.values(byGrupo);
    topGrupos.forEach(calcRotacion);
    topGrupos.sort(sortFn);
    
    const topCampañas = Object.values(byCampaña);
    topCampañas.forEach(calcRotacion);
    topCampañas.sort(sortFn);

    return {
      topGrupos: topGrupos.slice(0, 5),
      topCampañas: topCampañas.slice(0, 10)
    };
  }, [allData, filterPlanilla, filterCargo, filterRegimen, selectedMonthForRotacionDetail, rotacionDetailSort]);

  // ---- AHORRO APE ----
  const evolutivoAPEData = useMemo(() => {
    const apeEmps = allData.filter(e => (e.regimen || '').toUpperCase().includes('APE'));
    const byMes: Record<string, { label: string; activos: number; bajas: number; contratados: number; he: number; emps: any[] }> = {};
    const orden: string[] = [];
    apeEmps.forEach(e => {
      const key = e.año + '-' + e.mes;
      if (!byMes[key]) { byMes[key] = { label: e.mes.substring(0,3) + ' ' + e.año, activos: 0, bajas: 0, contratados: 0, he: 0, emps: [] }; orden.push(key); }
      
      const isBaja = e.estado.toUpperCase() === 'CESADO';
      if (isBaja) {
        byMes[key].bajas++;
      } else {
        byMes[key].activos++;
      }
      byMes[key].contratados++;
      byMes[key].he += (e.agentesEfectivos || 0); // Using AC column
      byMes[key].emps.push(e);
    });
    const mesesDesde = ['FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
    return [...new Set(orden)].sort().map(k => {
      const row = byMes[k];
      const he = parseFloat(row.he.toFixed(1)); // Round to 1 decimal place as requested
      return { 
        key: k, 
        ...row, 
        he,
        costoReal: he * 1505.40 
      };
    }).filter(r => { const p = r.key.split('-'); const y = parseInt(p[0]); return y > 2026 || (y === 2026 && mesesDesde.includes(p[1])); });
  }, [allData]);

  const calcProyeccion = (qty: number) => [1,3,6,12].map(n => {
    const costoAPE = 1505.40 * n * qty;
    const costoRG = 1817.51 * n * qty;
    const costoMYPE = 1592.41 * n * qty;
    return { meses: n, costoRG, costoMYPE, costoAPE,
      ahorroVsRG: costoRG - costoAPE, ahorroVsRGPct: Math.round(((costoRG-costoAPE)/costoRG)*100),
      ahorroVsMYPE: costoMYPE - costoAPE, ahorroVsMYPEPct: Math.round(((costoMYPE-costoAPE)/costoMYPE)*100) };
  });
  // ---- FIN AHORRO APE ----

  // Distribución por Régimen
  const regimenDistData = useMemo(() => {
    const counts: Record<string, number> = {};
    const total = filteredData.length;
    filteredData.forEach(e => {
      const r = e.regimen || 'SIN RÉGIMEN';
      counts[r] = (counts[r] || 0) + 1;
    });
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        count,
        pct: total > 0 ? parseFloat(((count / total) * 100).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredData]);

  // Drilldown: colaboradores por campaña para un régimen
  const regimenCampañaData = useMemo(() => {
    if (!regimenDrilldown) return [];
    const base = filteredData.filter(e => (e.regimen || 'SIN RÉGIMEN') === regimenDrilldown);
    const total = base.length;
    const counts: Record<string, number> = {};
    base.forEach(e => { counts[e.campaña] = (counts[e.campaña] || 0) + 1; });
    return Object.entries(counts)
      .map(([campaña, count]) => ({
        campaña,
        count,
        pct: total > 0 ? parseFloat(((count / total) * 100).toFixed(2)) : 0,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredData, regimenDrilldown]);

  const sortedAuditRows = useMemo(() => {
    if (!auditModal) return [];
    return [...auditModal.rows].sort((a, b) => {
      const valA = a[auditSort.key];
      const valB = b[auditSort.key];
      if (typeof valA === 'string') return auditSort.dir === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      return auditSort.dir === 'asc' ? valA - valB : valB - valA;
    });
  }, [auditModal, auditSort]);

  const handleAuditSort = (key: string) => {
    setAuditSort(prev => ({ key, dir: prev.key === key && prev.dir === 'desc' ? 'asc' : 'desc' }));
  };


  const getGroupedDataByType = (type: 'PLANILLA' | 'FACTURA' | 'RH') => {
    let baseData = [...filteredData];
    if (type === 'FACTURA') {
      const allowedFacturas = ['MOBE', 'CARE24', 'CARE2424', 'I365'];
      baseData = baseData.filter(e => 
        e.planilla.toUpperCase().includes('FACTURA') && 
        allowedFacturas.some(f => e.factura.toUpperCase().includes(f))
      );
    } else if (type === 'PLANILLA') {
      baseData = baseData.filter(e => e.planilla.toUpperCase().includes('PLANILLA'));
    } else if (type === 'RH') {
      baseData = baseData.filter(e => e.planilla.toUpperCase().includes('RH') || e.factura.toUpperCase().includes('RH'));
    }

    const totalInGroup = baseData.length || 1;
    const map = new Map();
    baseData.forEach(item => {
      let val = '';
      if (type === 'FACTURA') {
        val = `FACTURA ${['MOBE', 'CARE24', 'CARE2424', 'I365'].find(f => item.factura.toUpperCase().includes(f)) || 'OTRA'}`;
      } else {
        val = String(item.planilla).toUpperCase().trim();
      }
      map.set(val, (map.get(val) || 0) + 1);
    });

    return Array.from(map.entries())
      .filter(([_, value]) => value > 0)
      .map(([name, value]) => ({ 
        name, 
        value, 
        percentNum: parseFloat(((value / totalInGroup) * 100).toFixed(2)),
        percent: ((value / totalInGroup) * 100).toFixed(2) + '%' 
      })).sort((a, b) => b.value - a.value);
  };

  const demographicData = useMemo(() => {
    const total = filteredData.length || 1;
    let bins: Record<string, number> = {};
    if (demographicView === 'ANTIGUEDAD') {
      bins = { '0 A 3 MESES': 0, '3 A 6 MESES': 0, '6 A 9 MESES': 0, '9 A 12 MESES': 0, '12 A 16 MESES': 0, '16 A MAS': 0 };
      filteredData.forEach(e => {
        const cat = getSeniorityCategory(Number(e.antiguedad));
        bins[cat] = (bins[cat] || 0) + 1;
      });
    } else {
      bins = { '18-24 AÑOS': 0, '25-34 AÑOS': 0, '35-44 AÑOS': 0, '45-54 AÑOS': 0, '55-64 AÑOS': 0, '65+ AÑOS': 0 };
      filteredData.forEach(e => {
        const cat = getAgeCategory(Number(e.edad));
        bins[cat] = (bins[cat] || 0) + 1;
      });
    }
    return Object.entries(bins).map(([name, value]) => ({
      name, value, percentNum: parseFloat(((value / total) * 100).toFixed(2)), percent: ((value / total) * 100).toFixed(2) + '%'
    }));
  }, [filteredData, demographicView]);

  const drillDownData = useMemo(() => {
    if (!drillDownRange) return [];
    
    let filteredEmployees: Employee[] = [];
    let bins: Record<string, number> = {};
    let total = 0;

    if (demographicView === 'ANTIGUEDAD') {
        filteredEmployees = filteredData.filter(e => getSeniorityCategory(Number(e.antiguedad)) === drillDownRange);
        bins = { '18-24 AÑOS': 0, '25-34 AÑOS': 0, '35-44 AÑOS': 0, '45-54 AÑOS': 0, '55-64 AÑOS': 0, '65+ AÑOS': 0 };
        filteredEmployees.forEach(e => {
            const cat = getAgeCategory(Number(e.edad));
            if (bins[cat] !== undefined) bins[cat]++;
        });
    } else {
        filteredEmployees = filteredData.filter(e => getAgeCategory(Number(e.edad)) === drillDownRange);
        bins = { '0 A 3 MESES': 0, '3 A 6 MESES': 0, '6 A 9 MESES': 0, '9 A 12 MESES': 0, '12 A 16 MESES': 0, '16 A MAS': 0 };
        filteredEmployees.forEach(e => {
            const cat = getSeniorityCategory(Number(e.antiguedad));
            if (bins[cat] !== undefined) bins[cat]++;
        });
    }

    total = filteredEmployees.length || 1;

    return Object.entries(bins)
        .filter(([_, val]) => val > 0)
        .map(([name, value]) => ({
            name, 
            value, 
            percent: ((value / total) * 100).toFixed(1) + '%'
        }))
        .sort((a,b) => b.value - a.value);

  }, [filteredData, drillDownRange, demographicView]);

  const generationData = useMemo(() => {
    const map = new Map();
    let validTotal = 0;
    
    filteredData.forEach(e => {
      let gen = (e.generacion || 'SIN DEFINIR').toUpperCase();
      if (gen === 'SIN DEFINIR' || gen === 'SIN ASIGNAR' || !e.generacion) return;
      
      if (gen === 'MILLENNIALS') gen = 'MILLENNIALS (GEN Y)';

      validTotal++;
      map.set(gen, (map.get(gen) || 0) + 1);
    });

    const totalToUse = validTotal || 1;
    return Array.from(map.entries()).map(([name, value]) => {
      let orderIndex = GENERATION_ORDER.indexOf(name);
      if (orderIndex === -1) orderIndex = 99;
      return {
        name, 
        value, 
        percent: ((value / totalToUse) * 100).toFixed(2) + '%',
        orderIndex
      };
    }).sort((a,b) => a.orderIndex - b.orderIndex);
  }, [filteredData]);

  const getPieData = (field: keyof Employee) => {
    const map = new Map();
    filteredData.forEach(e => {
      let val = String(e[field] || '').toUpperCase().trim();
      if (!val || val === 'SIN SEDE' || val === 'SIN ASIGNAR' || val === 'UNDEFINED' || val === 'NULL') return; 
      if (field === 'genero') val = val.startsWith('F') ? 'FEMENINO' : 'MASCULINO';
      map.set(val, (map.get(val) || 0) + 1);
    });
    const visibleTotal = Array.from(map.values()).reduce((a, b) => a + b, 0) || 1;
    return Array.from(map.entries())
      .filter(([_, value]) => value > 0)
      .map(([name, value]) => ({ 
        name, value, percent: ((value / visibleTotal) * 100).toFixed(2) + '%'
      }));
  };

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white p-4 border-2 border-[#0a1f3c] shadow-2xl rounded-xl text-[11px] font-black z-[100] min-w-[150px]">
          <p className="text-[#0a1f3c] border-b border-gray-100 pb-2 mb-2 uppercase tracking-tight">{label}</p>
          <div className="flex justify-between gap-6 mb-1">
            <span className="text-gray-400 uppercase"># EMPLEADOS:</span>
            <span className="text-[#3b82f6]">{formatValue(payload[0].payload.value)}</span>
          </div>
          <div className="flex justify-between gap-6">
            <span className="text-gray-400 uppercase">% DISTRIBUCIÓN:</span>
            <span className="text-[#C3B692]">{payload[0].payload.percent}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  const GenTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length && label) {
      const genKey = label.toString().toUpperCase();
      const gen = GEN_INFO[genKey] || GEN_INFO['SIN DEFINIR'];
      return (
        <div className="bg-white p-5 border-2 border-[#0a1f3c] shadow-2xl rounded-[1.5rem] text-[10px] font-black z-[100] min-w-[200px]">
          <p className="text-blue-600 text-lg uppercase italic mb-1 tracking-tighter">{label}</p>
          <div className="space-y-3 mt-4 border-t border-gray-100 pt-3">
            <div className="flex items-center gap-2">
              <span className="text-orange-500 font-bold uppercase tracking-widest">{gen.years}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-green-500 font-bold uppercase tracking-widest">Rango: {gen.range}</span>
            </div>
            <div className="flex justify-between border-t border-gray-50 pt-2">
               <span className="text-gray-400">PARTICIPACIÓN:</span>
               <span className="text-[#0a1f3c]">{payload[0].payload.percent}</span>
            </div>
          </div>
        </div>
      );
    }
    return null;
  };

  const HorizontalSegmentChart = ({ title, chartType }: { title: string, chartType: 'PLANILLA' | 'FACTURA' | 'RH' }) => {
    const chartData = getGroupedDataByType(chartType);
    const top5Data = chartData.slice(0, 5);

    return (
      <div className="bg-gray-50/50 rounded-2xl p-4 border border-gray-100 flex flex-col h-full shadow-inner">
        <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-2">
          <h4 className="text-[10px] font-black text-[#0a1f3c] uppercase italic tracking-tighter">{title}</h4>
          <button 
            onClick={() => setShowAllModal({ title: `Detalle: ${title}`, data: chartData })}
            className="text-[8px] bg-[#0a1f3c] text-white px-2 py-1 rounded-lg font-black uppercase hover:bg-blue-900 transition-all flex items-center gap-1 shadow-sm"
          >
            <Maximize2 size={10} /> Ver más
          </button>
        </div>
        <div className="flex-1 min-h-[180px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={top5Data} layout="vertical" margin={{ left: 10, right: 60, top: 10, bottom: 10 }}>
              <XAxis type="number" hide />
              <YAxis dataKey="name" type="category" width={90} fontSize={8} fontWeight="black" axisLine={false} tickLine={false} />
              <Tooltip content={<CustomTooltip />} cursor={{ fill: 'transparent' }} />
              <Bar 
                dataKey={topDisplayMode === 'CANTIDAD' ? "value" : "percentNum"} 
                fill={topDisplayMode === 'CANTIDAD' ? CELESTE : MARRON_CLARO} 
                radius={[0, 4, 4, 0]} barSize={20}
              >
                <LabelList 
                  dataKey={topDisplayMode === 'CANTIDAD' ? "value" : "percent"} 
                  position="right" 
                  fontSize={9} 
                  fontWeight="black" 
                  fill={topDisplayMode === 'CANTIDAD' ? CELESTE : MARRON_CLARO} 
                  offset={10} 
                  formatter={formatValue} 
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    );
  };

  const ahorroAPEDetailData = useMemo(() => {
    if (!ahorroAPEDetailModal) return null;
    const apeEmps = allData.filter(e => (e.regimen || '').toUpperCase().includes('APE'));
    
    const meses = Array.from(new Set(apeEmps.map(e => e.mes.toUpperCase()))).sort((a,b) => {
        const order = ['ENERO','FEBRERO','MARZO','ABRIL','MAYO','JUNIO','JULIO','AGOSTO','SETIEMBRE','OCTUBRE','NOVIEMBRE','DICIEMBRE'];
        return order.indexOf(a) - order.indexOf(b);
    });
    
    const byPlanilla: Record<string, Record<string, Record<string, 'Activo'|'Cesado'>>> = {};
    apeEmps.forEach(e => {
        const p = e.planilla || 'SIN PLANILLA';
        if (!byPlanilla[p]) byPlanilla[p] = {};
        const nom = e.nombre;
        if (!byPlanilla[p][nom]) byPlanilla[p][nom] = {};
        byPlanilla[p][nom][e.mes.toUpperCase()] = e.estado.toUpperCase() === 'CESADO' ? 'Cesado' : 'Activo';
    });

    const result = Object.keys(byPlanilla).sort().map(p => {
        const noms = Object.keys(byPlanilla[p]).sort();
        const empleados = noms.map(n => ({ nombre: n, meses: byPlanilla[p][n] }));
        return { planilla: p, empleados };
    });

    return { meses, planillas: result };
  }, [allData, ahorroAPEDetailModal]);

  return (
    <div className="space-y-12 pb-24 max-w-[1600px] mx-auto px-6">
      
      {/* FILTROS SUPERIORES */}
      <div className="bg-white p-4 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center gap-4 sticky top-[76px] z-30">
        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-[#0a1f3c] uppercase tracking-widest">TIPO DE PLANILLA:</span>
          <GroupedMultiSelectDropdown 
            groups={planillaFilterGroups} 
            selected={filterPlanilla} 
            onChange={setFilterPlanilla} 
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-[#0a1f3c] uppercase tracking-widest">CARGO:</span>
          <GroupedMultiSelectDropdown 
            groups={cargoFilterGroups} 
            selected={filterCargo} 
            onChange={setFilterCargo} 
          />
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-black text-[#0a1f3c] uppercase tracking-widest">RÉGIMEN:</span>
          <SimpleMultiSelectDropdown
            options={uniqueRegimenes}
            selected={filterRegimen}
            onChange={setFilterRegimen}
          />
        </div>

        <button
          onClick={() => { setRegimenDrilldown(null); setRegimenDistModal(true); }}
          className="bg-[#0a1f3c] hover:bg-[#215EBB] text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-2"
        >
          <TableIcon size={12} />
          DISTRIBUCIÓN POR RÉGIMEN
        </button>

        <button 
          onClick={() => { setAhorroAPETab('comparativa'); setAhorroAPEModal(true); }}
          className="bg-sky-700 hover:bg-sky-600 text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-colors flex items-center gap-2"
        >
          <TrendingUp size={12} />
          AHORRO APE
        </button>

        <button 
          onClick={() => { setFilterPlanilla([]); setFilterCargo([]); setFilterRegimen([]); }}
          className="ml-auto bg-red-50 text-red-600 hover:bg-red-100 px-4 py-1.5 rounded-lg text-xs font-black uppercase tracking-widest transition-colors"
        >
          Limpiar Filtros
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-6 gap-4">
        <KPICard label="Total Colaboradores" value={stats.total.toLocaleString()} onClick={() => setEvolutivoColabModal(true)} />
        <KPICard label="Personal Activo" value={stats.activos.toLocaleString()} />
        <KPICard label="Personal Cesado" value={stats.cesados.toLocaleString()} />
        <KPICard label="Ratio Rotación" value={`${stats.rotacion}%`} onClick={() => setEvolutivoRotacionModal(true)} />
        <KPICard label="Edad Promedio" value={stats.promEdad} />
        <KPICard label="Campañas" value={stats.campañas} />
      </div>

      <ChartCard 
        title="DISTRIBUCIÓN DE PERSONAL POR TIPO"
        className="h-[450px]"
        extra={
          <div className="flex bg-white/20 p-1 rounded-xl gap-2">
            <button onClick={() => setTopDisplayMode('CANTIDAD')} className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${topDisplayMode === 'CANTIDAD' ? 'bg-[#215EBB] text-white shadow-md' : 'text-white/60 hover:text-white'}`}>CANTIDAD</button>
            <button onClick={() => setTopDisplayMode('PORCENTAJE')} className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${topDisplayMode === 'PORCENTAJE' ? 'bg-[#C3B692] text-white shadow-md' : 'text-white/60 hover:text-white'}`}>PORCENTAJE</button>
          </div>
        }
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 h-full">
           <HorizontalSegmentChart title="Planilla" chartType="PLANILLA" />
           <HorizontalSegmentChart title="Factura" chartType="FACTURA" />
           <HorizontalSegmentChart title="Recibos (RH)" chartType="RH" />
        </div>
      </ChartCard>

      <ChartCard 
        title={`PERFIL DEMOGRÁFICO: ${demographicView}`} 
        className="h-[550px]"
        onTitleClick={() => setAuditModal({ title: `Auditoría: Perfil Demográfico (${demographicView})`, rows: demographicData })}
        extra={
          <>
            <button 
              onClick={() => setDemographicView(prev => prev === 'ANTIGUEDAD' ? 'EDAD' : 'ANTIGUEDAD')}
              className="flex items-center gap-2 px-3 py-1.5 bg-white text-[#0a1f3c] rounded-lg hover:bg-gray-100 transition-all shadow-md active:scale-95"
            >
              <Repeat size={14} />
              <span className="text-[10px] font-black uppercase tracking-tight">{demographicView === 'ANTIGUEDAD' ? 'VER EDAD' : 'VER ANTIG.'}</span>
            </button>
            <div className="flex bg-white/20 p-1 rounded-xl gap-2">
              <button onClick={() => setDemographicDisplayMode('CANTIDAD')} className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${demographicDisplayMode === 'CANTIDAD' ? 'bg-[#215EBB] text-white' : 'text-white/60 hover:text-white'}`}>CANTIDAD</button>
              <button onClick={() => setDemographicDisplayMode('PORCENTAJE')} className={`px-3 py-1.5 rounded-lg text-[9px] font-black transition-all ${demographicDisplayMode === 'PORCENTAJE' ? 'bg-[#C3B692] text-white' : 'text-white/60 hover:text-white'}`}>PORCENTAJE</button>
            </div>
          </>
        }
      >
        <ResponsiveContainer width="100%" height="100%">
          <BarChart 
            data={demographicData} 
            margin={{ top: 50, right: 30, left: 30, bottom: 80 }}
            onClick={(data) => {
              if (data && data.activeLabel) {
                  setDrillDownRange(String(data.activeLabel));
              }
            }}
            style={{ cursor: 'pointer' }}
          >
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
            <XAxis dataKey="name" tick={<CustomXAxisTick />} interval={0} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip content={<CustomTooltip />} cursor={{ fill: '#f8fafc' }} />
            <Bar dataKey={demographicDisplayMode === 'CANTIDAD' ? "value" : "percentNum"} fill={demographicDisplayMode === 'CANTIDAD' ? CELESTE : MARRON_CLARO} radius={[10, 10, 0, 0]} barSize={55}>
              <LabelList dataKey={demographicDisplayMode === 'CANTIDAD' ? "value" : "percent"} position="top" fontSize={11} fontWeight="900" fill={demographicDisplayMode === 'CANTIDAD' ? CELESTE : MARRON_CLARO} offset={12} formatter={formatValue} />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </ChartCard>

      {/* BLOQUE DIRECCIÓN Y SEDE (ARRIBA) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <ChartCard 
          title="DISTRIBUCIÓN POR DIRECCIÓN" 
          className="h-[550px]" 
          onTitleClick={() => setAuditModal({ title: 'Auditoría: Distribución por Dirección', rows: getPieData('director' as any) })}
        >
           <ResponsiveContainer width="100%" height="100%">
             <Treemap
                data={getPieData('director' as any)}
                dataKey="value"
                aspectRatio={4 / 3}
                stroke="#fff"
                content={<CustomTreemapContent />}
             >
                <Tooltip formatter={formatValue} />
             </Treemap>
           </ResponsiveContainer>
        </ChartCard>

        <ChartCard 
          title="DISTRIBUCIÓN POR SEDE" 
          className="h-[550px]" 
          onTitleClick={() => setAuditModal({ title: 'Auditoría: Distribución por Sede', rows: getPieData('sede') })}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie 
                data={getPieData('sede')} 
                dataKey="value" 
                cx="50%" 
                cy="45%"
                innerRadius={90} 
                outerRadius={140} 
                label={({percent}) => percent}
              >
                {getPieData('sede').map((_, idx) => (
                  <Cell key={`cell-${idx}`} fill={COLORS_PALETTE[idx % COLORS_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip formatter={formatValue} />
              <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: '900'}} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      {/* BLOQUE GÉNERO Y GENERACIÓN (ABAJO) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
        <ChartCard 
          title={`DISTRIBUCIÓN POR ${pieView}`} 
          className="h-[550px]" 
          onTitleClick={() => setAuditModal({ title: `Auditoría: Distribución por ${pieView}`, rows: getPieData(pieView === 'GENERO' ? 'genero' : 'nacionalidad') })}
          extra={
            <button 
              onClick={() => setPieView(prev => prev === 'GENERO' ? 'NACIONALIDAD' : 'GENERO')}
              className="flex items-center gap-2 px-3 py-1.5 bg-white text-[#0a1f3c] rounded-lg hover:bg-gray-100 transition-all shadow-md active:scale-95"
            >
              <Repeat size={14} />
              <span className="text-[10px] font-black uppercase tracking-tight">{pieView === 'GENERO' ? 'NACIONALIDAD' : 'GENERO'}</span>
            </button>
          }
        >
           <ResponsiveContainer width="100%" height="100%">
             <PieChart>
                <Pie 
                  data={getPieData(pieView === 'GENERO' ? 'genero' : 'nacionalidad')} 
                  dataKey="value" 
                  cx="50%" 
                  cy="45%" 
                  outerRadius={135} 
                  innerRadius={90} 
                  label={({ percent }) => `${percent}`}
                >
                  {getPieData(pieView === 'GENERO' ? 'genero' : 'nacionalidad').map((_, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS_PALETTE[index % COLORS_PALETTE.length]} className="outline-none" />
                  ))}
                </Pie>
                <Tooltip formatter={formatValue} />
                <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{fontSize: '9px', fontWeight: '900'}} />
              </PieChart>
           </ResponsiveContainer>
        </ChartCard>

        <ChartCard 
          title="DISTRIBUCIÓN POR GENERACIÓN" 
          className="h-[550px]" 
          onTitleClick={() => {
            setAuditModal({ title: 'Auditoría: Distribución por Generación', rows: generationData, type: 'GEN' });
            setAuditSort({ key: 'orderIndex', dir: 'asc' });
          }}
        >
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie 
                data={generationData} 
                dataKey="value" 
                cx="50%" 
                cy="45%" 
                innerRadius={90} 
                outerRadius={140} 
                label={({percent}) => percent}
              >
                {generationData.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={GEN_COLORS[entry.name] || COLORS_PALETTE[idx % COLORS_PALETTE.length]} />
                ))}
              </Pie>
              <Tooltip content={<GenTooltip />} />
              <Legend verticalAlign="bottom" iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: '900'}} />
            </PieChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <ChartCard 
        title="DISTRIBUCIÓN POR CARGO" 
        className="h-[700px]"
      >
        <GroupedCargoTable 
          data={cargoTableData} 
          limit={10} 
          onViewAll={() => setShowAllModal({ title: 'Distribución por Cargo', data: cargoTableData, type: 'CARGO' })} 
        />
      </ChartCard>

      <ChartCard 
        title="DISTRIBUCIÓN POR DISTRITO" 
        className="h-[700px] mt-8"
      >
        <GroupedCargoTable 
          data={distritoTableData} 
          limit={10} 
          titleCol="Departamento / Distrito"
          onViewAll={() => setShowAllModal({ title: 'Distribución por Distrito', data: distritoTableData, type: 'DISTRITO' })} 
        />
      </ChartCard>

      {showAllModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-md z-[250] flex items-center justify-center p-6 animate-in fade-in duration-300">
           <div className="bg-white rounded-[2rem] w-full max-w-4xl h-[80vh] shadow-2xl overflow-hidden flex flex-col relative">
              <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center shadow-lg shrink-0">
                  <h2 className="text-2xl font-black uppercase italic tracking-tighter">{showAllModal.title}</h2>
                  <button onClick={() => setShowAllModal(null)} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={32} /></button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-10 bg-gray-50">
                 {showAllModal.type === 'CARGO' ? (
                   <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 h-full">
                     <GroupedCargoTable data={showAllModal.data} />
                   </div>
                 ) : showAllModal.type === 'DISTRITO' ? (
                   <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-4 h-full">
                     <GroupedCargoTable data={showAllModal.data} titleCol="Departamento / Distrito" />
                   </div>
                 ) : (
                   <div style={{ height: `${showAllModal.data.length * 40}px`, minHeight: '100%' }}>
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={showAllModal.data} layout="vertical" margin={{ left: 20, right: 100, top: 20 }}>
                           <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e5e7eb" />
                           <XAxis type="number" hide />
                           <YAxis dataKey="name" type="category" width={200} fontSize={10} fontWeight="black" axisLine={false} tickLine={false} />
                           <Tooltip formatter={formatValue} cursor={{fill: 'rgba(26,58,82,0.05)'}} />
                           <Bar dataKey={topDisplayMode === 'CANTIDAD' ? "value" : "percentNum"} fill={topDisplayMode === 'CANTIDAD' ? CELESTE : MARRON_CLARO} barSize={24} radius={[0, 4, 4, 0]}>
                              <LabelList dataKey={topDisplayMode === 'CANTIDAD' ? "value" : "percent"} position="right" fontSize={11} fontWeight="black" fill={topDisplayMode === 'CANTIDAD' ? CELESTE : MARRON_CLARO} offset={10} formatter={formatValue} />
                           </Bar>
                        </BarChart>
                      </ResponsiveContainer>
                   </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {drillDownRange && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[200] flex items-center justify-center p-4 animate-in zoom-in-95">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl p-10 relative">
             <button onClick={() => setDrillDownRange(null)} className="absolute top-8 right-8 text-gray-400 hover:text-red-500 transition-colors"><X size={28} /></button>
             <div className="mb-8 border-b border-gray-100 pb-4">
               <div className="flex items-center gap-3">
                 <PieIcon className="text-[#0a1f3c]" size={32} />
                 <div>
                   <h3 className="text-xl font-black text-[#0a1f3c] uppercase italic leading-none tracking-tight">
                     {demographicView === 'ANTIGUEDAD' ? 'Distribución por Edades' : 'Distribución por Antigüedad'}
                   </h3>
                   <p className="text-[10px] font-bold text-blue-500 mt-2 tracking-widest uppercase italic">
                     {demographicView === 'ANTIGUEDAD' ? 'Rango de Antigüedad' : 'Rango de Edad'}: {drillDownRange}
                   </p>
                 </div>
               </div>
             </div>
             <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={drillDownData} 
                      dataKey="value" 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={80} 
                      outerRadius={120} 
                      paddingAngle={5}
                      label={({ payload }) => payload.percent}
                    >
                      {drillDownData.map((entry, i) => (
                        <Cell key={i} fill={COLORS_PALETTE[i % COLORS_PALETTE.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={({active, payload}: any) => {
                      if (active && payload?.length) {
                         const d = payload[0].payload;
                         return (
                           <div className="bg-white p-3 border border-gray-100 shadow-xl rounded-xl text-xs font-black">
                              <p className="text-[#0a1f3c] mb-1 uppercase">{d.name}</p>
                              <p className="text-blue-500">{d.value} Empleados</p>
                              <p className="text-gray-400">{d.percent}</p>
                           </div>
                         );
                      }
                      return null;
                    }} />
                    <Legend iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: 'black', paddingTop: '20px'}} />
                  </PieChart>
                </ResponsiveContainer>
             </div>
          </div>
        </div>
      )}

      {auditModal && (
        <div className="fixed inset-0 bg-black/50 z-[120] flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95 duration-300">
              <div className="bg-[#0a1f3c] p-8 text-white flex justify-between items-center">
                 <div className="flex items-center gap-4">
                    <TableIcon size={32} className="opacity-60" />
                    <div>
                      <h2 className="text-xl font-black uppercase italic leading-none">{auditModal.title}</h2>
                      <p className="text-[10px] font-bold text-blue-300 mt-2 tracking-[0.2em] uppercase">Auditoría de Datos en Tiempo Real</p>
                    </div>
                 </div>
                 <button onClick={() => { setAuditModal(null); setAuditSort({key: 'value', dir: 'desc'}); }} className="p-2 hover:bg-white/10 rounded-full transition-all"><X size={28} /></button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                 <table className="w-full text-left border-collapse">
                    <thead className="sticky top-0 bg-white">
                       <tr className="border-b-2 border-gray-100">
                          <th onClick={() => handleAuditSort('name')} className="py-4 text-[11px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors">Categoría / Segmento</th>
                          {auditModal.type === 'GEN' && (
                            <>
                              <th className="py-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Rango Años</th>
                              <th className="py-4 text-[11px] font-black text-gray-400 uppercase tracking-widest">Rango Edad</th>
                            </>
                          )}
                          <th onClick={() => handleAuditSort('value')} className="py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest cursor-pointer hover:text-blue-600 transition-colors">Cantidad (Q)</th>
                          <th className="py-4 text-right text-[11px] font-black text-gray-400 uppercase tracking-widest">Distribución (%)</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                       {sortedAuditRows.map((row, i) => {
                         const genInfo = auditModal.type === 'GEN' ? GEN_INFO[row.name.toUpperCase()] : null;
                         return (
                           <tr key={i} className="hover:bg-gray-50 transition-colors group relative">
                              <td className="py-4 text-sm font-black text-[#0a1f3c] uppercase italic">
                                 {row.name}
                                 {!genInfo && auditModal.type === 'GEN' && (
                                    <span className="text-[9px] text-gray-400 block font-normal">Sin información</span>
                                 )}
                              </td>
                              {auditModal.type === 'GEN' && (
                                <>
                                  <td className="py-4 text-xs font-bold text-orange-600 uppercase tracking-wider">{genInfo?.years || '-'}</td>
                                  <td className="py-4 text-xs font-bold text-green-600 uppercase tracking-wider">{genInfo?.range || '-'}</td>
                                </>
                              )}
                              <td className="py-4 text-right text-sm font-bold text-blue-600">{formatValue(row.value)}</td>
                              <td className="py-4 text-right">
                                 <span className="bg-blue-50 text-blue-700 px-3 py-1 rounded-full text-xs font-black">{row.percent}</span>
                              </td>
                           </tr>
                         );
                       })}
                    </tbody>
                 </table>
              </div>
           </div>
        </div>
      )}

      {/* MODAL EVOLUTIVO COLABORADORES */}
      {evolutivoColabModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-2 animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] w-full max-w-[92vw] shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <TrendingUp size={22} />
                <div>
                  <h2 className="text-xl font-semibold uppercase">Evolutivo de Colaboradores — Mes a Mes</h2>
                  <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">Total · Activos · Cesados</p>
                </div>
              </div>
              <button onClick={() => setEvolutivoColabModal(false)} className="text-white hover:text-red-300 transition-colors"><X size={24} /></button>
            </div>
            <div className="overflow-y-auto flex-1 p-6 space-y-6">
              <div className="h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={evolutivoMesData} margin={{ top: 30, right: 30, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fontWeight: 600 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 10 }} tickFormatter={(v) => v.toLocaleString()} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} tickFormatter={(v) => v.toLocaleString()} domain={[0, (dataMax) => Math.ceil(dataMax * 1.5)]} />
                    <Tooltip formatter={(v: any, n: string) => [v.toLocaleString(), n]} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="total" name="Total" fill="#0a1f3c" opacity={0.85} radius={[4,4,0,0]} barSize={28}>
                      <LabelList dataKey="total" position="top" style={{ fontSize: 9, fontWeight: 700, fill: '#0a1f3c' }} formatter={(v: any) => v.toLocaleString()} />
                    </Bar>
                    <Line yAxisId="right" type="monotone" dataKey="activos" name="Activos" stroke="#1f8fcc" strokeWidth={2.5} dot={{ r: 4, fill: '#1f8fcc' }}>
                      <LabelList dataKey="activos" position="top" style={{ fontSize: 9, fontWeight: 700, fill: '#1f8fcc' }} formatter={(v: any) => v.toLocaleString()} />
                    </Line>
                    <Line yAxisId="right" type="monotone" dataKey="cesados" name="Cesados" stroke="#ef4444" strokeWidth={2.5} dot={{ r: 4, fill: '#ef4444' }}>
                      <LabelList dataKey="cesados" position="bottom" content={(props) => {
                        const { x, y, value } = props;
                        if (value == null) return null;
                        const lbl = String(Number(value).toLocaleString());
                        const w = lbl.length * 5.5 + 8;
                        return (<g><rect x={x - w/2} y={y + 6} width={w} height={14} rx={2} fill="white" stroke="#ef4444" strokeWidth={0.5} /><text x={x} y={y + 16} textAnchor="middle" fontSize={9} fontWeight={700} fill="#ef4444">{lbl}</text></g>);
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
                      <th className="py-2 px-4">Total</th>
                      <th className="py-2 px-4">Activos</th>
                      <th className="py-2 px-4">Cesados</th>
                      <th className="py-2 px-4">% Rotación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[...evolutivoMesData].reverse().map((row, i) => (
                      <tr key={row.label} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                        <td className="py-2 px-4 font-semibold uppercase">{row.label}</td>
                        <td className="py-2 px-4 text-center font-bold text-[#0a1f3c]">{row.total.toLocaleString()}</td>
                        <td className="py-2 px-4 text-center text-green-700 font-semibold">{row.activos.toLocaleString()}</td>
                        <td className="py-2 px-4 text-center text-red-600 font-semibold">{row.cesados.toLocaleString()}</td>
                        <td className="py-2 px-4 text-center font-semibold text-orange-600">{row.rotacion.toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL EVOLUTIVO ROTACIÓN */}
      {evolutivoRotacionModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-2 animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] w-full max-w-[92vw] shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <TrendingUp size={22} />
                <div>
                  <h2 className="text-xl font-semibold uppercase">Evolutivo de % Rotación — Mes a Mes</h2>
                  <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">Ratio Rotación = Cesados / Total × 100</p>
                </div>
              </div>
              <button onClick={() => setEvolutivoRotacionModal(false)} className="text-white hover:text-red-300 transition-colors"><X size={24} /></button>
            </div>
            <div className="overflow-y-auto flex-1 p-6 space-y-6">
              <div className="h-[380px]">
                <ResponsiveContainer width="100%" height="100%">
                  <ComposedChart data={evolutivoMesData} margin={{ top: 30, right: 30, left: 10, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" vertical={false} />
                    <XAxis dataKey="label" tick={{ fontSize: 10, fontWeight: 600 }} />
                    <YAxis yAxisId="left" tick={{ fontSize: 10 }} tickFormatter={(v) => v.toLocaleString()} />
                    <YAxis yAxisId="right" orientation="right" tick={{ fontSize: 10 }} tickFormatter={(v) => `${v}%`} domain={[0, (dataMax) => Math.ceil(dataMax * 1.6)]} />
                    <Tooltip formatter={(v: any, n: string) => [n === '% Rotación' ? `${v}%` : v.toLocaleString(), n]} />
                    <Legend iconType="circle" wrapperStyle={{ fontSize: 11 }} />
                    <Bar yAxisId="left" dataKey="cesados" name="Cesados" fill="#ef4444" opacity={0.85} radius={[4,4,0,0]} barSize={28} cursor="pointer" onClick={(data) => setSelectedMonthForRotacionDetail(data.label)}>
                      <LabelList dataKey="cesados" position="top" content={(props) => {
                        const { x, y, value, width, index } = props;
                        if (value == null) return null;
                        const lbl = String(Number(value).toLocaleString());
                        const w = lbl.length * 5.5 + 8;
                        const bx = x + (Number(width) || 0) / 2;
                        return (
                          <g style={{ cursor: 'pointer' }} onClick={() => setSelectedMonthForRotacionDetail(evolutivoMesData[index as number].label)}>
                            <rect x={bx - w/2} y={y - 16} width={w} height={14} rx={2} fill="white" stroke="#ef4444" strokeWidth={0.5} />
                            <text x={bx} y={y - 5} textAnchor="middle" fontSize={9} fontWeight={700} fill="#ef4444">{lbl}</text>
                          </g>
                        );
                      }} />
                    </Bar>
                    <Line yAxisId="right" type="monotone" dataKey="rotacion" name="% Rotación" stroke="#92400e" strokeWidth={2.5} dot={{ r: 4, fill: '#92400e' }}>
                      <LabelList dataKey="rotacion" position="top" content={(props) => {
                        const { x, y, value } = props;
                        if (value == null) return null;
                        const lbl = value + '%';
                        const w = lbl.length * 5.5 + 8;
                        return (<g><rect x={x - w/2} y={y - 18} width={w} height={14} rx={2} fill="white" stroke="#92400e" strokeWidth={0.5} /><text x={x} y={y - 7} textAnchor="middle" fontSize={9} fontWeight={700} fill="#92400e">{lbl}</text></g>);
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
                      <th className="py-2 px-4">Total</th>
                      <th className="py-2 px-4">Cesados</th>
                      <th className="py-2 px-4">% Rotación</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {[...evolutivoMesData].reverse().map((row, i) => (
                      <tr key={row.label} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                        <td className="py-2 px-4 font-semibold uppercase">{row.label}</td>
                        <td className="py-2 px-4 text-center font-bold text-[#0a1f3c]">{row.total.toLocaleString()}</td>
                        <td 
                          className="py-2 px-4 text-center text-red-600 font-semibold cursor-pointer hover:underline hover:bg-red-50 transition-colors"
                          onClick={() => setSelectedMonthForRotacionDetail(row.label)}
                          title="Ver detalle de rotación"
                        >
                          {row.cesados.toLocaleString()}
                        </td>
                        <td className="py-2 px-4 text-center font-bold text-orange-600">{row.rotacion.toFixed(2)}%</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLE ROTACIÓN (TOP 5 GRUPOS / TOP 10 CAMPAÑAS) */}
      {selectedMonthForRotacionDetail && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[800] flex items-center justify-center p-2 animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] w-full max-w-4xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <TrendingUp size={22} />
                <div>
                  <h2 className="text-xl font-semibold uppercase">Detalle de Rotación — {selectedMonthForRotacionDetail}</h2>
                  <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">Top 5 Grupos y Top 10 Campañas</p>
                </div>
              </div>
              <button onClick={() => setSelectedMonthForRotacionDetail(null)} className="text-white hover:text-red-300 transition-colors"><X size={24} /></button>
            </div>
            
            <div className="flex border-b border-gray-200 bg-gray-50">
              <button
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${rotacionDetailTab === 'grupos' ? 'bg-white text-[#0a1f3c] border-b-2 border-[#0a1f3c]' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
                onClick={() => setRotacionDetailTab('grupos')}
              >
                Top 5 por Grupos
              </button>
              <button
                className={`flex-1 py-3 text-xs font-bold uppercase tracking-wider transition-colors ${rotacionDetailTab === 'campañas' ? 'bg-white text-[#0a1f3c] border-b-2 border-[#0a1f3c]' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-100'}`}
                onClick={() => setRotacionDetailTab('campañas')}
              >
                Top 10 por Campañas
              </button>
            </div>

            <div className="overflow-y-auto flex-1 p-6">
              {rotacionDetailTab === 'grupos' ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden shadow-sm border border-gray-100">
                    <thead>
                      <tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                        <th className="py-2 px-4 text-left">Director</th>
                        <th className="py-2 px-4 text-left">Grupo</th>
                        <th className="py-2 px-4 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setRotacionDetailSort('contratados')}>
                          <div className="flex items-center justify-center gap-1">
                            Contratados
                            {rotacionDetailSort === 'contratados' && <ChevronDown size={14} />}
                          </div>
                        </th>
                        <th className="py-2 px-4 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setRotacionDetailSort('cesados')}>
                          <div className="flex items-center justify-center gap-1">
                            Cesados
                            {rotacionDetailSort === 'cesados' && <ChevronDown size={14} />}
                          </div>
                        </th>
                        <th className="py-2 px-4 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setRotacionDetailSort('rotacion')}>
                          <div className="flex items-center justify-center gap-1">
                            % Rotación
                            {rotacionDetailSort === 'rotacion' && <ChevronDown size={14} />}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rotacionDetailData.topGrupos.length > 0 ? rotacionDetailData.topGrupos.map((row, i) => (
                        <tr key={`${row.director}-${row.grupo}`} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="py-2 px-4 font-semibold text-gray-700">{row.director}</td>
                          <td className="py-2 px-4 font-bold text-[#0a1f3c]">{row.grupo}</td>
                          <td className="py-2 px-4 text-center font-bold text-gray-700">{row.contratados.toLocaleString()}</td>
                          <td className="py-2 px-4 text-center text-red-600 font-semibold">{row.cesados.toLocaleString()}</td>
                          <td className="py-2 px-4 text-center font-bold text-orange-600">{row.rotacion.toFixed(2)}%</td>
                        </tr>
                      )) : (
                        <tr><td colSpan={5} className="py-4 text-center text-gray-500 italic">No hay datos para este mes.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden shadow-sm border border-gray-100">
                    <thead>
                      <tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                        <th className="py-2 px-4 text-left">Director</th>
                        <th className="py-2 px-4 text-left">Grupo</th>
                        <th className="py-2 px-4 text-left">Campaña</th>
                        <th className="py-2 px-4 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setRotacionDetailSort('contratados')}>
                          <div className="flex items-center justify-center gap-1">
                            Contratados
                            {rotacionDetailSort === 'contratados' && <ChevronDown size={14} />}
                          </div>
                        </th>
                        <th className="py-2 px-4 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setRotacionDetailSort('cesados')}>
                          <div className="flex items-center justify-center gap-1">
                            Cesados
                            {rotacionDetailSort === 'cesados' && <ChevronDown size={14} />}
                          </div>
                        </th>
                        <th className="py-2 px-4 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setRotacionDetailSort('rotacion')}>
                          <div className="flex items-center justify-center gap-1">
                            % Rotación
                            {rotacionDetailSort === 'rotacion' && <ChevronDown size={14} />}
                          </div>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rotacionDetailData.topCampañas.length > 0 ? rotacionDetailData.topCampañas.map((row, i) => (
                        <tr key={`${row.director}-${row.grupo}-${row.campaña}`} className={`hover:bg-gray-50 ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="py-2 px-4 font-semibold text-gray-700">{row.director}</td>
                          <td className="py-2 px-4 font-semibold text-gray-700">{row.grupo}</td>
                          <td className="py-2 px-4 font-bold text-[#0a1f3c]">{row.campaña}</td>
                          <td className="py-2 px-4 text-center font-bold text-gray-700">{row.contratados.toLocaleString()}</td>
                          <td className="py-2 px-4 text-center text-red-600 font-semibold">{row.cesados.toLocaleString()}</td>
                          <td className="py-2 px-4 text-center font-bold text-orange-600">{row.rotacion.toFixed(2)}%</td>
                        </tr>
                      )) : (
                        <tr><td colSpan={6} className="py-4 text-center text-gray-500 italic">No hay datos para este mes.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {regimenDistModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-2 animate-in fade-in duration-200">
          <div className="bg-white rounded-[2rem] w-full max-w-[98vw] h-[96vh] shadow-2xl overflow-hidden flex flex-col">
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center">
              <div>
                <h2 className="text-xl font-semibold uppercase">Distribución por Régimen de Planilla</h2>
                <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">
                  {filterRegimen.length > 0 ? `Filtro activo: ${filterRegimen.join(', ')}` : 'Todos los regímenes'}
                  {regimenDrilldown ? ` › ${regimenDrilldown}` : ''}
                </p>
              </div>
              <div className="flex items-center gap-3">
                {regimenDrilldown && (
                  <button onClick={() => setRegimenDrilldown(null)} className="bg-white/20 hover:bg-white/30 px-4 py-2 rounded-xl text-xs font-semibold uppercase transition-colors">
                    ← Volver
                  </button>
                )}
                <button onClick={() => { setRegimenDistModal(false); setRegimenDrilldown(null); }} className="text-white hover:text-red-300 transition-colors"><X size={24} /></button>
              </div>
            </div>
            <div className="overflow-y-auto flex-1 p-6">
              {!regimenDrilldown ? (
                <div>
                  <p className="text-[11px] text-gray-500 mb-4 font-semibold">Haga clic en el nombre de un régimen para ver la distribución por campañas.</p>
                  <table className="w-full text-[12px] border-collapse rounded-xl overflow-hidden shadow-sm">
                    <thead>
                      <tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                        <th className="py-3 px-6 text-left">#</th>
                        <th className="py-3 px-6 text-left">Régimen</th>
                        <th className="py-3 px-6">Cantidad de Colaboradores</th>
                        <th className="py-3 px-6">% del Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {regimenDistData.map((row, i) => (
                        <tr key={row.name} className={`hover:bg-blue-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="py-3 px-6 font-semibold text-gray-400">{i + 1}</td>
                          <td className="py-3 px-6 font-bold text-blue-600 cursor-pointer hover:underline uppercase" onClick={() => setRegimenDrilldown(row.name)}>
                            {row.name}
                          </td>
                          <td className="py-3 px-6 text-center font-bold text-[#0a1f3c] text-base">{row.count.toLocaleString()}</td>
                          <td className="py-3 px-6 text-center">
                            <span className="bg-blue-100 text-blue-800 px-3 py-1 rounded-full text-xs font-black">{row.pct.toFixed(2)}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-100 font-bold text-[#0a1f3c]">
                        <td className="py-3 px-6" colSpan={2}>TOTAL</td>
                        <td className="py-3 px-6 text-center text-base">{regimenDistData.reduce((s, r) => s + r.count, 0).toLocaleString()}</td>
                        <td className="py-3 px-6 text-center"><span className="bg-blue-200 text-blue-900 px-3 py-1 rounded-full text-xs font-black">100.00%</span></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              ) : (
                <div>
                  <p className="text-[11px] text-gray-500 mb-4 font-semibold">
                    Colaboradores de <span className="text-[#0a1f3c] font-black uppercase">{regimenDrilldown}</span> distribuidos por campaña.
                  </p>
                  <table className="w-full text-[12px] border-collapse rounded-xl overflow-hidden shadow-sm">
                    <thead>
                      <tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                        <th className="py-3 px-6 text-left">#</th>
                        <th className="py-3 px-6 text-left">Campaña</th>
                        <th className="py-3 px-6">Colaboradores</th>
                        <th className="py-3 px-6">% del Régimen</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {regimenCampañaData.map((row, i) => (
                        <tr key={row.campaña} className={`hover:bg-blue-50 transition-colors ${i % 2 === 0 ? 'bg-white' : 'bg-gray-50/50'}`}>
                          <td className="py-3 px-6 font-semibold text-gray-400">{i + 1}</td>
                          <td className="py-3 px-6 font-bold text-[#0a1f3c] uppercase">{row.campaña}</td>
                          <td className="py-3 px-6 text-center font-bold text-[#0a1f3c] text-base">{row.count.toLocaleString()}</td>
                          <td className="py-3 px-6 text-center">
                            <span className="bg-green-100 text-green-800 px-3 py-1 rounded-full text-xs font-black">{row.pct.toFixed(2)}%</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot>
                      <tr className="bg-gray-100 font-bold text-[#0a1f3c]">
                        <td className="py-3 px-6" colSpan={2}>TOTAL RÉGIMEN</td>
                        <td className="py-3 px-6 text-center text-base">{regimenCampañaData.reduce((s, r) => s + r.count, 0).toLocaleString()}</td>
                        <td className="py-3 px-6 text-center"><span className="bg-green-200 text-green-900 px-3 py-1 rounded-full text-xs font-black">100.00%</span></td>
                      </tr>
                    </tfoot>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* MODAL AHORRO APE */}
      {ahorroAPEModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[700] flex items-center justify-center p-2">
          <div className="bg-white rounded-[2rem] w-full max-w-[92vw] shadow-2xl overflow-hidden flex flex-col max-h-[94vh]">
            <div className="bg-sky-800 p-6 text-white flex justify-between items-center">
              <div className="flex items-center gap-3">
                <TrendingUp size={22} />
                <div>
                  <h2 className="text-xl font-semibold uppercase">Ahorro APE — Análisis de Régimen</h2>
                  <p className="text-[10px] font-bold text-sky-300 mt-1 uppercase tracking-widest">Régimen APE vs Régimen General vs MYPE</p>
                </div>
              </div>
              <button onClick={() => setAhorroAPEModal(false)} className="text-white hover:text-red-300 transition-colors"><X size={24} /></button>
            </div>
            <div className="flex border-b border-gray-200 bg-gray-50">
              {[{id:'comparativa',label:'Comparativa de Regímenes'},{id:'evolutivo',label:'Evolutivo Real de Ahorro'},{id:'proyeccion',label:'Proyección de Ahorro'}].map(t => (
                <button key={t.id} onClick={() => setAhorroAPETab(t.id)}
                  className={`px-6 py-3 text-xs font-black uppercase tracking-wider transition-colors ${ahorroAPETab === t.id ? 'border-b-2 border-sky-700 text-sky-800 bg-white' : 'text-gray-500 hover:text-gray-800'}`}>
                  {t.label}
                </button>
              ))}
            </div>
            <div className="overflow-y-auto flex-1 p-6 space-y-6">
              {ahorroAPETab === 'comparativa' && (
                <div className="space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden shadow">
                      <thead><tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center">
                        <th className="py-2 px-4 text-left">Concepto</th><th className="py-2 px-4">Régimen General</th><th className="py-2 px-4">Régimen MYPE</th><th className="py-2 px-4">Régimen APE</th>
                      </tr></thead>
                      <tbody className="divide-y divide-gray-100">
                        {[{c:'Ingreso Mensual',rg:'S/ 1,243.00',my:'S/ 1,243.00',ap:'S/ 1,200.00'},{c:'Sueldo Base',rg:'S/ 1,130.00',my:'S/ 1,130.00',ap:'S/ 1,200.00'},{c:'AF',rg:'S/ 113.00',my:'S/ 113.00',ap:'-'},{c:'CTS',rg:'9.72% / S/ 120.82',my:'4.11% / S/ 51.09',ap:'0.00% / S/ -'},{c:'Vacaciones',rg:'8.33% / S/ 103.54',my:'4.17% / S/ 51.83',ap:'4.17% / S/ 50.04'},{c:'Gratificación',rg:'16.67% / S/ 207.21',my:'8.33% / S/ 103.54',ap:'8.33% / S/ 99.96'},{c:'EsSalud',rg:'9.00% / S/ 111.87',my:'9.00% / S/ 111.87',ap:'5.00% / S/ 60.00'},{c:'Vida Ley',rg:'1.00% / S/ 12.43',my:'1.00% / S/ 12.43',ap:'-'},{c:'Bonif. Gratificación',rg:'1.50% / S/ 18.65',my:'1.50% / S/ 18.65',ap:'0.00% / S/ -'},{c:'Estudio Aprendiz',rg:'-',my:'-',ap:'7.50% / S/ 90.00'},{c:'Gastos Admin.',rg:'-',my:'-',ap:'0.45% / S/ 5.40'}]
                          .map((row,i) => (<tr key={row.c} className={i%2===0?'bg-white':'bg-gray-50'}><td className="py-2 px-4 font-semibold text-gray-700">{row.c}</td><td className="py-2 px-4 text-center text-blue-800">{row.rg}</td><td className="py-2 px-4 text-center text-orange-700">{row.my}</td><td className="py-2 px-4 text-center text-sky-700 font-semibold">{row.ap}</td></tr>))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-sky-50 font-black text-[11px]"><td className="py-3 px-4 text-sky-900 uppercase">Costo Adicional Empleador</td><td className="py-3 px-4 text-center text-blue-900">46.22% / S/ 574.51</td><td className="py-3 px-4 text-center text-orange-900">28.11% / S/ 349.41</td><td className="py-3 px-4 text-center text-sky-900">25.45%</td></tr>
                        <tr className="bg-[#0a1f3c] font-black text-white text-[11px]"><td className="py-3 px-4 uppercase">Costo Total Mensual</td><td className="py-3 px-4 text-center text-blue-200">S/ 1,817.51</td><td className="py-3 px-4 text-center text-orange-200">S/ 1,592.41</td><td className="py-3 px-4 text-center text-sky-200">S/ 1,505.40</td></tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}
              {ahorroAPETab === 'evolutivo' && (
                <div className="space-y-4">
                  <div className="flex justify-between items-end">
                    <h3 className="text-sm font-black uppercase text-gray-700 cursor-pointer hover:text-blue-600 transition-colors" onClick={() => setAhorroAPEDetailModal(true)}>Seguimiento Real — Régimen APE (desde Feb 2026) <Info size={14} className="inline ml-1" /></h3>
                    <div className="flex gap-4 text-xs font-bold">
                      <div className="bg-blue-50 text-blue-800 px-3 py-1.5 rounded-lg border border-blue-200">Ahorro vs RG: <span className="text-blue-600">S/ 312.11 / persona</span></div>
                      <div className="bg-orange-50 text-orange-800 px-3 py-1.5 rounded-lg border border-orange-200">Ahorro vs MYPE: <span className="text-orange-600">S/ 87.01 / persona</span></div>
                    </div>
                  </div>
                  {evolutivoAPEData.length === 0 ? <p className="text-gray-500 text-sm italic">Sin datos APE desde Feb 2026.</p> : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-[11px] border-collapse rounded-xl overflow-hidden shadow">
                        <thead><tr className="bg-[#0a1f3c] text-white font-semibold uppercase text-center text-[10px]">
                          <th className="py-2 px-3 text-left">Mes</th><th className="py-2 px-3">Contratados</th><th className="py-2 px-3">Activos</th><th className="py-2 px-3">Bajas</th><th className="py-2 px-3 cursor-pointer hover:bg-[#2a4a62] transition-colors" onClick={() => setAhorroAPEDetailModal(true)}>HC Efectivo</th><th className="py-2 px-3">Costo APE</th><th className="py-2 px-3">Costo si RG</th><th className="py-2 px-3 text-sky-300">Ahorro vs RG</th><th className="py-2 px-3">Costo si MYPE</th><th className="py-2 px-3 text-sky-300">Ahorro vs MYPE</th>
                        </tr></thead>
                        <tbody className="divide-y divide-gray-100">
                          {evolutivoAPEData.map((row,i) => {
                            const tot = row.he;
                            const cRG = tot*1817.51, cMY = tot*1592.41;
                            const f = (n: number) => 'S/ '+n.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
                            return (<tr key={row.key} className={i%2===0?'bg-white':'bg-gray-50'}>
                              <td className="py-2 px-3 font-bold uppercase">{row.label}</td>
                              <td className="py-2 px-3 text-center font-bold text-gray-800">{row.contratados}</td>
                              <td className="py-2 px-3 text-center font-bold text-sky-600">{row.activos}</td>
                              <td className="py-2 px-3 text-center font-bold text-red-500">{row.bajas}</td>
                              <td className="py-2 px-3 text-center font-bold text-[#0a1f3c]">{tot.toFixed(1)}</td>
                              <td className="py-2 px-3 text-right">{f(row.costoReal)}</td>
                              <td className="py-2 px-3 text-right text-blue-700">{f(cRG)}</td>
                              <td className="py-2 px-3 text-right font-bold text-sky-700">{f(cRG-row.costoReal)}</td>
                              <td className="py-2 px-3 text-right text-orange-700">{f(cMY)}</td>
                              <td className="py-2 px-3 text-right font-bold text-sky-700">{f(cMY-row.costoReal)}</td>
                            </tr>);
                          })}
                        </tbody>
                        <tfoot><tr className="bg-sky-800 text-white font-black text-[10px]">
                          {(() => {
                            const tt = evolutivoAPEData.reduce((a,r)=>{ const t=r.he; return {cont:a.cont+r.contratados,act:a.act+r.activos,baj:a.baj+r.bajas,tot:a.tot+t,cR:a.cR+r.costoReal,cRG:a.cRG+t*1817.51,cMY:a.cMY+t*1592.41}; },{cont:0,act:0,baj:0,tot:0,cR:0,cRG:0,cMY:0});
                            const f = (n: number) => 'S/ '+n.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
                            return (<><td className="py-2 px-3">Total Acum.</td><td className="py-2 px-3 text-center text-blue-100">{tt.cont}</td><td className="py-2 px-3 text-center text-sky-200">{tt.act}</td><td className="py-2 px-3 text-center text-red-200">{tt.baj}</td><td className="py-2 px-3 text-center text-white">{tt.tot.toFixed(1)}</td><td className="py-2 px-3 text-right">{f(tt.cR)}</td><td className="py-2 px-3 text-right">{f(tt.cRG)}</td><td className="py-2 px-3 text-right text-sky-200">{f(tt.cRG-tt.cR)}</td><td className="py-2 px-3 text-right">{f(tt.cMY)}</td><td className="py-2 px-3 text-right text-sky-200">{f(tt.cMY-tt.cR)}</td></>);
                          })()}
                        </tr></tfoot>
                      </table>
                    </div>
                  )}
                </div>
              )}
              {ahorroAPETab === 'proyeccion' && (
                <div className="space-y-6">
                  <div className="flex items-center justify-between bg-sky-50 border border-sky-200 rounded-xl p-4">
                    <div className="flex items-center gap-4">
                      <label className="text-sm font-black uppercase text-sky-800 whitespace-nowrap">Empleados APE:</label>
                      <input type="number" min={1} value={proyeccionCantidad}
                        onChange={e => setProyeccionCantidad(Math.max(1, parseInt(e.target.value)||1))}
                        className="w-24 border-2 border-sky-400 rounded-lg px-3 py-1.5 text-sm font-black text-sky-900 text-center focus:outline-none" />
                      <span className="text-xs text-gray-500">Modifica para recalcular el ahorro proyectado.</span>
                    </div>
                    <div className="flex gap-4 text-xs font-bold">
                      <div className="bg-white text-blue-800 px-3 py-1.5 rounded-lg border border-blue-200 shadow-sm">Ahorro vs RG: <span className="text-blue-600">S/ 312.11 / mes / persona</span></div>
                      <div className="bg-white text-orange-800 px-3 py-1.5 rounded-lg border border-orange-200 shadow-sm">Ahorro vs MYPE: <span className="text-orange-600">S/ 87.01 / mes / persona</span></div>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {[
                      {titulo:'vs Régimen General', hbg:'bg-[#0a1f3c]', getCosto:(r:any)=>r.costoRG, getAhorro:(r:any)=>r.ahorroVsRG, getPct:(r:any)=>r.ahorroVsRGPct},
                      {titulo:'vs Régimen MYPE', hbg:'bg-orange-800', getCosto:(r:any)=>r.costoMYPE, getAhorro:(r:any)=>r.ahorroVsMYPE, getPct:(r:any)=>r.ahorroVsMYPEPct},
                    ].map(cfg => {
                      const proy = calcProyeccion(proyeccionCantidad);
                      const f = (n: number) => 'S/ '+n.toLocaleString('es-PE',{minimumFractionDigits:2,maximumFractionDigits:2});
                      return (
                        <div key={cfg.titulo}>
                          <h4 className="text-xs font-black uppercase px-4 py-2 rounded-t-xl bg-gray-100 text-gray-800">
                            Ahorro ({proyeccionCantidad} emp.) — {cfg.titulo}
                          </h4>
                          <table className="w-full text-[11px] border-collapse border border-gray-100 rounded-b-xl overflow-hidden">
                            <thead><tr className={`${cfg.hbg} text-white font-semibold uppercase text-center`}>
                              <th className="py-2 px-4">Período</th><th className="py-2 px-4">Costo Referencia</th><th className="py-2 px-4">Costo APE</th><th className="py-2 px-4 text-sky-300">Ahorro (S/)</th><th className="py-2 px-4 text-sky-300">Ahorro (%)</th>
                            </tr></thead>
                            <tbody className="divide-y divide-gray-100">
                              {proy.map((row,i) => (
                                <tr key={row.meses} className={i%2===0?'bg-white':'bg-gray-50'}>
                                  <td className="py-2 px-4 font-bold">{row.meses} {row.meses===1?'Mes':'Meses'}</td>
                                  <td className="py-2 px-4 text-right text-gray-700">{f(cfg.getCosto(row))}</td>
                                  <td className="py-2 px-4 text-right text-sky-700">{f(row.costoAPE)}</td>
                                  <td className="py-2 px-4 text-right font-black text-sky-800">{f(cfg.getAhorro(row))}</td>
                                  <td className="py-2 px-4 text-center"><span className="bg-sky-100 text-sky-800 px-2 py-0.5 rounded-full font-black">{cfg.getPct(row)}%</span></td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {/* MODAL DETALLE AHORRO APE */}
      {ahorroAPEDetailModal && ahorroAPEDetailData && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[800] flex items-center justify-center p-2">
          <div className="bg-white rounded-[2rem] w-full max-w-[95vw] shadow-2xl overflow-hidden flex flex-col max-h-[96vh]">
            <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center shrink-0">
              <div className="flex items-center gap-3">
                <TableIcon size={22} />
                <div>
                  <h2 className="text-xl font-semibold uppercase italic tracking-tighter">Detalle Seguimiento APE</h2>
                  <p className="text-[10px] font-bold text-blue-300 mt-1 uppercase tracking-widest">Desglose de Efectivos por Mes</p>
                </div>
              </div>
              <button onClick={() => setAhorroAPEDetailModal(false)} className="text-white hover:text-red-400 transition-colors"><X size={24} /></button>
            </div>
            
            <div className="p-6 overflow-y-auto flex-1 custom-scrollbar">
              <table className="w-full text-[11px] border-collapse bg-white shadow-sm ring-1 ring-gray-100 rounded-xl overflow-hidden">
                <thead className="bg-[#0a1f3c] text-white">
                  <tr>
                    <th className="py-2 px-3 text-left font-bold uppercase border-r border-[#2a4a62]">Tipo Planilla</th>
                    <th className="py-2 px-3 text-left font-bold uppercase border-r border-[#2a4a62]">Nombre</th>
                    {ahorroAPEDetailData.meses.map(m => (
                      <th key={m} className="py-2 px-3 text-center font-bold uppercase">{m}</th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {ahorroAPEDetailData.planillas.map((p, pIdx) => {
                    const rowCount = p.empleados.length;
                    return p.empleados.map((emp, i) => (
                      <tr key={emp.nombre} className="hover:bg-gray-50/50">
                        {i === 0 && (
                          <td rowSpan={rowCount + 1} className="py-2 px-3 font-black text-[#0a1f3c] bg-gray-50 border-r border-gray-100 align-top max-w-[150px] break-words uppercase">
                            {p.planilla}
                          </td>
                        )}
                        <td className="py-1 px-3 text-gray-700 font-medium border-r border-gray-100 whitespace-nowrap">{emp.nombre}</td>
                        {ahorroAPEDetailData.meses.map(m => {
                          const status = emp.meses[m];
                          return (
                            <td key={m} className="py-1 px-3 text-center border-l border-gray-50">
                              {status && (
                                <div className={`inline-flex items-center justify-center w-6 h-6 rounded font-black text-[10px] mx-auto ${status === 'Activo' ? 'bg-sky-100 text-sky-700' : 'bg-amber-100 text-amber-700'}`}>
                                  1
                                </div>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    )).concat(
                      <tr key={`total-${p.planilla}`} className="bg-slate-500 text-white font-bold border-t-2 border-gray-100">
                        <td className="py-2 px-3 uppercase border-r border-slate-400 text-left">Total {p.planilla}</td>
                        {ahorroAPEDetailData.meses.map(m => {
                           const total = p.empleados.reduce((acc, emp) => acc + (emp.meses[m] ? 1 : 0), 0);
                           return (
                             <td key={m} className="py-2 px-3 text-center border-l border-slate-400">{total > 0 ? total : ''}</td>
                           );
                        })}
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="bg-slate-600 font-black text-white">
                  <tr>
                    <td colSpan={2} className="py-2 px-3 text-left uppercase border-r border-slate-500">Total general</td>
                    {ahorroAPEDetailData.meses.map(m => {
                       const grandTotal = ahorroAPEDetailData.planillas.reduce((sum, p) => 
                         sum + p.empleados.reduce((acc, e) => acc + (e.meses[m] ? 1 : 0), 0)
                       , 0);
                       return <td key={m} className="py-2 px-3 text-center border-l border-slate-500">{grandTotal > 0 ? grandTotal : ''}</td>;
                    })}
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};