
import React, { useMemo, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, 
  Cell, CartesianGrid, Legend, PieChart, Pie, ComposedChart, Line, LabelList
} from 'recharts';
import { Settlement } from '../types';
import { X, Maximize2, ListFilter, DollarSign, PieChart as PieIcon } from 'lucide-react';

interface LiquidacionesDashboardProps {
  data: Settlement[];
}

const MONTHS_ORDER = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
const COLORS = ['#215EBB', '#AFCEE3', '#0E2859', '#CE6C37', '#C3B692'];
const ORDER_OF_RANGES = ['- 30', '30', '31 - 60', '61 - 90', '91 - 120', '121 - 360', '>360'];

const RANGE_COLORS: Record<string, string> = {
  '>360': '#0E2859',
  '121 - 360': '#215EBB',
  '91 - 120': '#CE6C37',
  '61 - 90': '#1f8fcc',
  '31 - 60': '#AFCEE3',
  '30': '#3b82f6',
  '- 30': '#C3B692'
};

const formatValue = (v: number) => v.toLocaleString('es-PE', { maximumFractionDigits: 2 });

const KPILiqq: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-white px-10 py-6 rounded-[2rem] border border-gray-100 shadow-sm flex flex-col items-center flex-1 transition-all hover:shadow-md">
    <p className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-2 opacity-80">{label}</p>
    <p className="text-5xl font-black text-[#0a1f3c] tracking-tighter">{value}</p>
  </div>
);

const SectionHeader: React.FC<{ title: string; onExpand?: () => void; onTitleClick?: () => void; toggleNode?: React.ReactNode }> = ({ title, onExpand, onTitleClick, toggleNode }) => (
  <div className="bg-[#0a1f3c] text-white py-3 px-6 rounded-t-2xl flex items-center justify-between shadow-inner">
    <div className="flex items-center gap-2">
      <span className="text-lg">📊</span>
      <h3 
        onClick={onTitleClick}
        className={`font-black uppercase italic tracking-widest text-[11px] ${onTitleClick ? 'cursor-pointer hover:text-blue-200 transition-colors' : ''}`}
      >
        {title}
      </h3>
    </div>
    <div className="flex items-center gap-4">
      {toggleNode}
      {onExpand && (
        <button onClick={onExpand} className="text-white/60 hover:text-white transition-colors flex items-center gap-1 text-[9px] font-black uppercase">
          <Maximize2 size={12} /> Ver Todo
        </button>
      )}
    </div>
  </div>
);

const CustomLabel = (props: any) => {
  const { x, y, width, value, height } = props;
  if (!value || value === 0 || height < 15) return null;
  return (
    <text x={x + width / 2} y={y + height - 5} fill="#fff" textAnchor="middle" fontSize={10} fontWeight="900">
      {formatValue(value)}
    </text>
  );
};

const CustomTopLabel = (props: any) => {
  const { x, y, width, value } = props;
  if (!value || value === 0) return null;
  return (
    <text x={x + width / 2} y={y - 10} fill="#0a1f3c" textAnchor="middle" fontSize={10} fontWeight="900">
      {formatValue(value)}
    </text>
  );
};

const BarBottomLabel = (props: any) => {
  const { x, y, width, value, height } = props;
  if (!value || height < 20) return null;
  return (
    <text x={x + width / 2} y={y + height - 10} textAnchor="middle" fill="white" fontSize="11" fontWeight="900">
      {formatValue(value)}
    </text>
  );
};

const LineYellowLabel = (props: any) => {
  const { x, y, value } = props;
  if (!value) return null;
  return (
    <g transform={`translate(${x - 45}, ${y - 30})`}>
      <rect width="90" height="20" rx="10" fill="#CE6C37" />
      <text x="45" y="14" textAnchor="middle" fill="white" fontSize="9" fontWeight="900">
        S/ {formatValue(value)}
      </text>
    </g>
  );
};

const MonthYearTick = (props: any) => {
  const { x, y, payload } = props;
  if (!payload || !payload.value) return null;
  const [mes, año] = String(payload.value).split(' ');
  return (
    <g transform={`translate(${x},${y})`}>
      <text x={0} y={0} dy={12} textAnchor="middle" fill="#666" fontSize={9} fontWeight="900">
        {mes}
      </text>
      {año && (
        <text x={0} y={0} dy={24} textAnchor="middle" fill="#999" fontSize={8} fontWeight="bold">
          {año}
        </text>
      )}
    </g>
  );
};

export const LiquidacionesDashboard: React.FC<LiquidacionesDashboardProps> = ({ data }) => {
  const [leftChartType, setLeftChartType] = useState<'CAMPAÑA' | 'GERENTE' | 'GRUPO' | 'GERENCIA'>('CAMPAÑA');
  const [rightChartType, setRightChartType] = useState<'BANCO' | 'RANGO' | 'ANTIGÜEDAD'>('BANCO');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [auditSort, setAuditSort] = useState<{key: string, dir: 'asc'|'desc'}>({key: 'value', dir: 'desc'});
  const [auditModal, setAuditModal] = useState<{ title: string; rows: any[] } | null>(null);
  const [selectedMonthTrend, setSelectedMonthTrend] = useState<string | null>(null);
  const [drillDownReason, setDrillDownReason] = useState<string | null>(null);

  const stats = useMemo(() => {
    const totalMonto = data.reduce((acc, curr) => acc + curr.monto, 0);
    const totalBajas = data.length;
    return {
      monto: `S/ ${formatValue(totalMonto)}`,
      bajas: totalBajas.toLocaleString()
    };
  }, [data]);

  const campDataFull = useMemo(() => {
    const map = new Map();
    data.forEach(s => map.set(s.campaña, (map.get(s.campaña) || 0) + s.monto));
    const total = data.reduce((acc, curr) => acc + curr.monto, 0) || 1;
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value, percent: ((value / total) * 100).toFixed(2) + '%' }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const managerDataFull = useMemo(() => {
    const map = new Map();
    data.forEach(s => map.set(s.gerencia, (map.get(s.gerencia) || 0) + 1));
    const total = data.length || 1;
    return Array.from(map.entries()).map(([name, value]) => ({ name, value, percent: ((value / total) * 100).toFixed(2) + '%' }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const groupCampDataFull = useMemo(() => {
    const map = new Map();
    data.forEach(s => {
      const groupName = s.campaña.split(/[\s-]+/)[0].toUpperCase();
      map.set(groupName, (map.get(groupName) || 0) + 1);
    });
    const total = data.length || 1;
    return Array.from(map.entries()).map(([name, value]) => ({ 
      name, 
      value, 
      percent: ((value / total) * 100).toFixed(2) + '%' 
    })).sort((a, b) => b.value - a.value);
  }, [data]);

  const bankData = useMemo(() => {
    const map = new Map();
    data.forEach(s => map.set(s.bancoPago || 'OTROS', (map.get(s.bancoPago || 'OTROS') || 0) + s.monto));
    const total = data.reduce((acc, curr) => acc + curr.monto, 0) || 1;
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value, percent: ((value / total) * 100).toFixed(2) + '%' }))
      .sort((a, b) => b.value - a.value);
  }, [data]);

  const rangeData = useMemo(() => {
    const map = new Map();
    data.forEach(s => map.set(s.rango, (map.get(s.rango) || 0) + 1));
    const total = data.length || 1;
    return ORDER_OF_RANGES.map(name => {
      const value = map.get(name) || 0;
      return {
        name,
        value,
        percent: ((value / total) * 100).toFixed(1) + '%'
      };
    }).filter(d => d.value > 0);
  }, [data]);

  const reasonData = useMemo(() => {
    const map = new Map();
    data.forEach(s => map.set(s.motivoCese || 'OTRO', (map.get(s.motivoCese || 'OTRO') || 0) + 1));
    const total = data.length || 1;
    return Array.from(map.entries()).map(([name, value]) => ({
      name, value, percent: ((value / total) * 100).toFixed(2) + '%'
    })).sort((a, b) => b.value - a.value);
  }, [data]);

  const getReasonDrillDownData = useMemo(() => {
    if (!drillDownReason) return [];
    const filtered = data.filter(s => (s.motivoCese || 'OTRO') === drillDownReason);
    const total = filtered.length || 1;
    const map = new Map();

    // Solo lógica de Antigüedad
    filtered.forEach(s => map.set(s.rango, (map.get(s.rango) || 0) + 1));
    return ORDER_OF_RANGES.map(rango => ({
        name: rango,
        value: map.get(rango) || 0,
        percent: (((map.get(rango) || 0) / total) * 100).toFixed(1) + '%'
    })).filter(d => d.value > 0);
  }, [data, drillDownReason]);

  const costByJobData = useMemo(() => {
    const map = new Map();
    data.forEach(s => map.set(s.cargo || 'SIN CARGO', (map.get(s.cargo || 'SIN CARGO') || 0) + s.monto));
    return Array.from(map.entries()).map(([name, value]) => ({
      name, value
    })).sort((a, b) => b.value - a.value);
  }, [data]);

  const evolData = useMemo(() => {
    const map = new Map();
    data.forEach(s => {
      const key = `${s.mes} ${s.año}`;
      if (!map.has(key)) map.set(key, { count: 0, amount: 0, mes: s.mes, año: s.año });
      const mObj = map.get(key);
      mObj.count++;
      mObj.amount += s.monto;
    });
    const totalCount = data.length || 1;
    
    const sortedKeys = Array.from(map.keys()).sort((a, b) => {
      const objA = map.get(a);
      const objB = map.get(b);
      if (objA.año !== objB.año) return parseInt(objA.año) - parseInt(objB.año);
      return MONTHS_ORDER.indexOf(objA.mes) - MONTHS_ORDER.indexOf(objB.mes);
    });

    return sortedKeys.map(key => {
      const mObj = map.get(key);
      return {
        name: key,
        value: mObj.count,
        amount: mObj.amount,
        percent: (((mObj.count) / totalCount) * 100).toFixed(2) + '%'
      };
    }).filter(d => d.value > 0 || d.amount > 0);
  }, [data]);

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

  const getLeftChartTitle = () => {
    if (leftChartType === 'CAMPAÑA') return "S/. Liquidaciones por campaña";
    if (leftChartType === 'GERENTE' || leftChartType === 'GERENCIA') return `Q Ceses por ${leftChartType.toLowerCase()}`;
    return "Q Ceses por Grupos de Campaña";
  };

  const getLeftChartData = () => {
    if (leftChartType === 'CAMPAÑA') return campDataFull;
    if (leftChartType === 'GERENTE' || leftChartType === 'GERENCIA') return managerDataFull;
    return groupCampDataFull;
  };

  const handleLeftToggle = () => {
    const types: ('CAMPAÑA' | 'GERENTE' | 'GRUPO' | 'GERENCIA')[] = ['CAMPAÑA', 'GERENTE', 'GRUPO', 'GERENCIA'];
    const idx = types.indexOf(leftChartType);
    setLeftChartType(types[(idx + 1) % types.length]);
  };

  const handleRightToggle = () => {
    const types: ('BANCO' | 'RANGO' | 'ANTIGÜEDAD')[] = ['BANCO', 'RANGO', 'ANTIGÜEDAD'];
    const idx = types.indexOf(rightChartType);
    setRightChartType(types[(idx + 1) % types.length]);
  };

  const activeRanges = useMemo(() => {
    return ORDER_OF_RANGES.filter(o => data.some(s => s.rango === o));
  }, [data]);

  const monthlyRangeData = useMemo(() => {
    const map = new Map();
    data.forEach(s => {
      const key = `${s.mes} ${s.año}`;
      if (!map.has(key)) map.set(key, { mes: s.mes, año: s.año });
      const monthObj = map.get(key);
      monthObj[s.rango] = (monthObj[s.rango] || 0) + 1;
    });
    
    const sortedKeys = Array.from(map.keys()).sort((a, b) => {
      const objA = map.get(a);
      const objB = map.get(b);
      if (objA.año !== objB.año) return parseInt(objA.año) - parseInt(objB.año);
      return MONTHS_ORDER.indexOf(objA.mes) - MONTHS_ORDER.indexOf(objB.mes);
    });

    return sortedKeys.map(key => {
      const obj = map.get(key);
      const { mes, año, ...rest } = obj;
      return {
        month: key,
        ...rest
      };
    }).filter(d => Object.keys(d).length > 1);
  }, [data]);

  const rangeDataForMonth = (monthKey: string) => {
    const filtered = data.filter(s => `${s.mes} ${s.año}` === monthKey);
    const map = new Map();
    filtered.forEach(s => map.set(s.rango, (map.get(s.rango) || 0) + 1));
    const total = filtered.length || 1;
    return ORDER_OF_RANGES.map(name => ({
      name,
      value: map.get(name) || 0,
      percent: (((map.get(name) || 0) / total) * 100).toFixed(1) + '%'
    })).filter(d => d.value > 0);
  };

  // Función compartida para etiquetas de gráfico circular (SIMPLE)
  const renderPieLabel = ({ cx, cy, midAngle, innerRadius, outerRadius, payload }: any) => {
    const percentStr = payload.percent || '0%';
    const percentNum = parseFloat(percentStr);
    if (isNaN(percentNum) || percentNum < 5) return null;

    const RADIAN = Math.PI / 180;
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);

    return (
      <text x={x} y={y} fill="white" textAnchor="middle" dominantBaseline="central" fontSize={10} fontWeight="900">
        {percentStr}
      </text>
    );
  };

  // Función para etiquetas personalizadas con fondo blanco (MODAL)
  const renderPieLabelWithBackground = ({ cx, cy, midAngle, innerRadius, outerRadius, payload }: any) => {
    const percentStr = payload.percent || '0%';
    const percentNum = parseFloat(percentStr);
    
    // Ocultar si es menor al 3% para evitar superposición
    if (isNaN(percentNum) || percentNum < 3) return null;

    const RADIAN = Math.PI / 180;
    // Posicionar etiqueta más hacia afuera en el anillo
    const radius = innerRadius + (outerRadius - innerRadius) * 0.5;
    const x = cx + radius * Math.cos(-midAngle * RADIAN);
    const y = cy + radius * Math.sin(-midAngle * RADIAN);
    
    // Ancho aproximado del texto
    const textWidth = percentStr.length * 7 + 10;
    const textHeight = 18;

    return (
      <g>
        <rect 
          x={x - textWidth / 2} 
          y={y - textHeight / 2} 
          width={textWidth} 
          height={textHeight} 
          fill="white" 
          rx={4} 
          ry={4} 
          filter="drop-shadow(0px 2px 2px rgba(0,0,0,0.1))"
        />
        <text x={x} y={y} fill="black" textAnchor="middle" dominantBaseline="central" fontSize={9} fontWeight="900">
          {percentStr}
        </text>
      </g>
    );
  };

  return (
    <div className="space-y-8 pb-20 max-w-[1600px] mx-auto px-6">
      <div className="flex gap-6 max-w-6xl mx-auto pt-6">
        <KPILiqq label="S/ LIQUIDACIÓN TOTAL" value={stats.monto} />
        <KPILiqq label="CANTIDAD DE BAJAS" value={stats.bajas} />
      </div>

      <div className="grid grid-cols-12 gap-6">
        <div className="col-span-4 bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden h-[480px] flex flex-col">
          <SectionHeader 
            title={getLeftChartTitle()} 
            onExpand={() => setIsModalOpen(true)}
            onTitleClick={() => setAuditModal({ 
              title: `Auditoría: ${getLeftChartTitle()}`, 
              rows: getLeftChartData()
            })}
            toggleNode={
              <button onClick={handleLeftToggle} className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded-lg text-[8px] font-black transition-all uppercase">
                CAMBIAR VISTA
              </button>
            }
          />
          <div className="flex-1 p-6">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={getLeftChartData().slice(0, 5)} layout="vertical" margin={{ left: 80, right: 80 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" fontSize={8} fontWeight="black" width={70} axisLine={false} tickLine={false} />
                <Tooltip formatter={(v: number) => formatValue(v)} />
                <Bar dataKey="value" fill="#0a1f3c" barSize={40} radius={[0, 4, 4, 0]}>
                  <LabelList dataKey="value" position="right" fontSize={9} fontWeight="900" fill="#0a1f3c" formatter={formatValue} />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-8 bg-white rounded-2xl border border-gray-100 shadow-xl h-[480px] flex flex-col">
          <SectionHeader 
            title={rightChartType === 'BANCO' ? "Distribución por Banco" : rightChartType === 'RANGO' ? "Segmentación por Rango" : "Permanencia Promedio"} 
            onTitleClick={() => setAuditModal({ title: `Auditoría: ${rightChartType}`, rows: rightChartType === 'BANCO' ? bankData : rangeData })}
            toggleNode={
              <button onClick={handleRightToggle} className="bg-white/10 hover:bg-white/20 px-3 py-1 rounded-lg text-[8px] font-black transition-all uppercase">
                ALTERNAR DATOS
              </button>
            }
          />
          <div className="flex-1 p-8">
            {rightChartType === 'BANCO' || rightChartType === 'ANTIGÜEDAD' ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rightChartType === 'BANCO' ? bankData : rangeData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="name" fontSize={8} fontWeight="black" axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Bar dataKey="value" radius={[5, 5, 0, 0]} barSize={40}>
                    {(rightChartType === 'BANCO' ? bankData : rangeData).map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    <LabelList dataKey="value" content={<CustomTopLabel />} />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart 
                  data={monthlyRangeData}
                  onClick={(payload) => {
                    if (payload && payload.activeLabel) {
                      // FIX: Convert ActiveLabel to string to match state type
                      setSelectedMonthTrend(String(payload.activeLabel));
                    }
                  }}
                  style={{cursor: 'pointer'}}
                >
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                  <XAxis dataKey="month" tick={<MonthYearTick />} axisLine={false} tickLine={false} interval={0} />
                  <YAxis hide />
                  <Tooltip cursor={{fill: 'rgba(26,58,82,0.05)'}} />
                  <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'bold', paddingTop: 10 }} />
                  {activeRanges.map((range) => (
                    <Bar key={range} dataKey={range} stackId="a" fill={RANGE_COLORS[range] || '#ccc'} barSize={40}>
                      <LabelList dataKey={range} content={<CustomLabel />} />
                    </Bar>
                  ))}
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="col-span-4 bg-white rounded-2xl border border-gray-100 shadow-xl h-[330px] flex flex-col">
          <SectionHeader title="% Cesados por Rango" onTitleClick={() => setAuditModal({ title: 'Auditoría: Cesados por Rango', rows: rangeData })} />
          <div className="flex-1 p-4">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie 
                  data={rangeData} 
                  dataKey="value" 
                  cx="50%" 
                  cy="50%" 
                  innerRadius={60} 
                  outerRadius={90} 
                  labelLine={false}
                  label={renderPieLabel}
                >
                  {rangeData.map((entry, i) => <Cell key={i} fill={RANGE_COLORS[entry.name] || COLORS[i % COLORS.length]} strokeWidth={0} />)}
                </Pie>
                <Tooltip formatter={v => formatValue(Number(v))} />
                <Legend iconType="circle" wrapperStyle={{ fontSize: '9px', fontWeight: 'black' }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="col-span-8 bg-white rounded-2xl border border-gray-100 shadow-xl h-[330px] flex flex-col">
          <SectionHeader title="Histórico Mensual de Liquidaciones" onTitleClick={() => setAuditModal({ title: 'Auditoría: Seguimiento Mensual', rows: evolData })} />
          <div className="flex-1 p-6">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={evolData} margin={{ top: 20, right: 10, left: 10, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee" />
                <XAxis dataKey="name" tick={<MonthYearTick />} axisLine={false} tickLine={false} interval={0} />
                <YAxis hide yAxisId="left" />
                <YAxis hide yAxisId="right" orientation="right" />
                <Tooltip formatter={formatValue} />
                <Bar 
                  yAxisId="left" 
                  dataKey="value" 
                  name="Empleados" 
                  fill="#0a1f3c" 
                  barSize={40} 
                  radius={[5, 5, 0, 0]}
                  onClick={(payload) => {
                    if (payload && payload.name) {
                      setSelectedMonthTrend(payload.name);
                    }
                  }}
                  style={{cursor: 'pointer'}}
                >
                  <LabelList dataKey="value" content={<BarBottomLabel />} />
                </Bar>
                <Line yAxisId="right" type="monotone" dataKey="amount" name="S/ Liquidación" stroke="#CE6C37" strokeWidth={3} dot={{ r: 4, fill: '#CE6C37' }}>
                   <LabelList dataKey="amount" content={<LineYellowLabel />} />
                </Line>
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-6 mt-12">
         <div className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden flex flex-col h-[500px]">
            <div className="bg-[#0a1f3c] text-white py-3 px-6 flex items-center justify-between">
               <div className="flex items-center gap-2">
                  <ListFilter size={18} />
                  <h3 className="font-black uppercase italic tracking-widest text-[11px]">Q & Motivos de Baja (Click para ver detalle)</h3>
               </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
               <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-gray-50 border-b-2 sticky top-0 z-20">
                     <tr>
                        <th className="py-3 px-2 font-black text-[#0a1f3c] uppercase">Motivo de Cese</th>
                        <th className="py-3 px-2 text-right font-black text-[#0a1f3c] uppercase">Q</th>
                        <th className="py-3 px-2 text-right font-black text-[#0a1f3c] uppercase">%</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                     {reasonData.map((row, i) => (
                        <tr 
                          key={i} 
                          className="hover:bg-blue-50/50 transition-colors cursor-pointer"
                          onClick={() => setDrillDownReason(row.name)}
                        >
                           <td className="py-2 px-2 font-bold text-[#0a1f3c] uppercase">{row.name}</td>
                           <td className="py-2 px-2 text-right font-medium text-gray-800">{row.value.toLocaleString()}</td>
                           <td className="py-2 px-2 text-right font-black text-blue-600">{row.percent}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>

         <div className="bg-white rounded-2xl border border-gray-100 shadow-xl overflow-hidden flex flex-col h-[500px]">
            <div className="bg-[#0a1f3c] text-white py-3 px-6 flex items-center justify-between">
               <div className="flex items-center gap-2">
                  <DollarSign size={18} />
                  <h3 className="font-black uppercase italic tracking-widest text-[11px]">Detalle de Costos por Cargo</h3>
               </div>
            </div>
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
               <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-gray-50 border-b-2 sticky top-0 z-20">
                     <tr>
                        <th className="py-3 px-2 font-black text-[#0a1f3c] uppercase">Cargo</th>
                        <th className="py-3 px-2 text-right font-black text-[#0a1f3c] uppercase">Costo Total</th>
                     </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                     {costByJobData.map((row, i) => (
                        <tr key={i} className="hover:bg-blue-50/50 transition-colors">
                           <td className="py-2 px-2 font-bold text-[#0a1f3c] uppercase">{row.name}</td>
                           <td className="py-2 px-2 text-right font-black text-blue-600">S/ {formatValue(row.value)}</td>
                        </tr>
                     ))}
                  </tbody>
               </table>
            </div>
         </div>
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[250] flex items-center justify-center p-4 animate-in fade-in">
          <div className="bg-white rounded-[2.5rem] w-full max-w-5xl shadow-2xl overflow-hidden flex flex-col h-[85vh] animate-in zoom-in-95">
             <div className="bg-[#0a1f3c] p-6 text-white flex justify-between items-center">
                <h2 className="text-xl font-black uppercase italic italic">{getLeftChartTitle()} (LISTADO COMPLETO)</h2>
                <button onClick={() => setIsModalOpen(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={28} /></button>
             </div>
             <div className="flex-1 p-10 overflow-y-auto custom-scrollbar">
                <div style={{ height: `${getLeftChartData().length * 45}px`, minHeight: '100%' }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={getLeftChartData()} layout="vertical" margin={{ left: 180, right: 120 }}>
                      <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#f0f0f0" />
                      <XAxis type="number" hide />
                      <YAxis dataKey="name" type="category" fontSize={9} fontWeight="black" width={170} axisLine={false} tickLine={false} />
                      <Tooltip formatter={formatValue} />
                      <Bar dataKey="value" fill="#0a1f3c" barSize={35} radius={[0, 4, 4, 0]}>
                        <LabelList dataKey="value" position="right" fontSize={11} fontWeight="900" fill="#0a1f3c" formatter={formatValue} />
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
             </div>
          </div>
        </div>
      )}

      {selectedMonthTrend && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4 animate-in zoom-in-95">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl p-10 relative">
             <button onClick={() => setSelectedMonthTrend(null)} className="absolute top-8 right-8 text-gray-400 hover:text-red-500 transition-colors"><X size={28} /></button>
             <div className="mb-8 border-b border-gray-100 pb-4">
               <h3 className="text-2xl font-black text-[#0a1f3c] uppercase italic leading-none tracking-tight">Distribución Mensual</h3>
               <p className="text-[10px] font-bold text-blue-500 mt-2 tracking-widest uppercase italic">{selectedMonthTrend}</p>
             </div>
             <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={rangeDataForMonth(selectedMonthTrend)} 
                      dataKey="value" 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={80} 
                      outerRadius={120} 
                      paddingAngle={5}
                      label={({ payload }) => payload.percent}
                    >
                      {rangeDataForMonth(selectedMonthTrend).map((entry, i) => (
                        <Cell key={i} fill={RANGE_COLORS[entry.name] || COLORS[i % COLORS.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip formatter={v => v.toLocaleString()} />
                    <Legend iconType="circle" wrapperStyle={{fontSize: '10px', fontWeight: 'black', paddingTop: '20px'}} />
                  </PieChart>
                </ResponsiveContainer>
             </div>
          </div>
        </div>
      )}

      {/* MODAL DRILL DOWN MOTIVO CESE */}
      {drillDownReason && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[300] flex items-center justify-center p-4 animate-in zoom-in-95">
          <div className="bg-white rounded-[2.5rem] w-full max-w-lg shadow-2xl p-10 relative">
             <button onClick={() => setDrillDownReason(null)} className="absolute top-8 right-8 text-gray-400 hover:text-red-500 transition-colors"><X size={28} /></button>
             <div className="mb-8 border-b border-gray-100 pb-4 flex flex-col gap-4">
               <div className="flex items-center gap-3">
                 <PieIcon className="text-[#0a1f3c]" size={32} />
                 <div>
                   <h3 className="text-xl font-black text-[#0a1f3c] uppercase italic leading-none tracking-tight">Distribución por Antigüedad</h3>
                   <p className="text-[10px] font-bold text-blue-500 mt-2 tracking-widest uppercase italic">Motivo: {drillDownReason}</p>
                 </div>
               </div>
             </div>
             <div className="h-[350px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie 
                      data={getReasonDrillDownData} 
                      dataKey="value" 
                      cx="50%" 
                      cy="50%" 
                      innerRadius={80} 
                      outerRadius={120} 
                      paddingAngle={5}
                      labelLine={false}
                      label={renderPieLabelWithBackground}
                    >
                      {getReasonDrillDownData.map((entry, i) => (
                        <Cell key={i} fill={RANGE_COLORS[entry.name] || COLORS[i % COLORS.length]} strokeWidth={0} />
                      ))}
                    </Pie>
                    <Tooltip content={({active, payload}: any) => {
                      if (active && payload?.length) {
                         const d = payload[0].payload;
                         return (
                           <div className="bg-white p-3 border border-gray-100 shadow-xl rounded-xl text-xs font-black">
                              <p className="text-[#0a1f3c] mb-1 uppercase">{d.name}</p>
                              <p className="text-blue-500">{d.value} Casos</p>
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
        <div className="fixed inset-0 bg-black/50 z-[250] flex items-center justify-center p-4 animate-in fade-in duration-200">
           <div className="bg-white rounded-[2.5rem] w-full max-w-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh] animate-in zoom-in-95">
              <div className="bg-[#0a1f3c] p-8 text-white flex justify-between items-center">
                 <h2 className="text-xl font-black uppercase italic">{auditModal.title}</h2>
                 <button onClick={() => setAuditModal(null)} className="p-2 hover:bg-white/10 rounded-full transition-all transition-colors"><X size={28} /></button>
              </div>
              <div className="flex-1 overflow-y-auto custom-scrollbar p-8">
                 <table className="w-full text-left border-collapse text-[11px]">
                    <thead className="sticky top-0 bg-white z-20">
                       <tr className="border-b-2">
                          <th onClick={() => handleAuditSort('name')} className="py-4 text-[10px] font-black uppercase tracking-widest cursor-pointer hover:text-blue-500">Segmento</th>
                          <th onClick={() => handleAuditSort('value')} className="py-4 text-right text-[10px] font-black uppercase tracking-widest cursor-pointer hover:text-blue-500">Valor / Q</th>
                          <th className="py-4 text-right text-[10px] font-black uppercase tracking-widest">Distribución (%)</th>
                       </tr>
                    </thead>
                    <tbody className="divide-y">
                       {sortedAuditRows.map((row, i) => (
                         <tr key={i} className="hover:bg-gray-50 transition-colors">
                            <td className="py-4 text-sm font-black text-[#0a1f3c] uppercase italic">{row.name}</td>
                            <td className="py-4 text-right text-sm font-bold text-blue-600">{formatValue(row.value)}</td>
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
    </div>
  );
};
