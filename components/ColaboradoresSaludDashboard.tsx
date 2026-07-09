import React, { useState, useMemo } from 'react';
import { Employee } from '../types';
import { Download, Search, LayoutList, PieChart, X, ChevronDown, ChevronRight } from 'lucide-react';
import * as XLSX from 'xlsx-js-style';
import { HEALTH_DIRECTOR, HEALTH_EXTRA_DNIS } from '../data/mobeDataset';

interface ColaboradoresSaludDashboardProps {
  data: Employee[];
  allData?: Employee[];
}

export const ColaboradoresSaludDashboard: React.FC<ColaboradoresSaludDashboardProps> = ({
  data,
  allData = []
}) => {
  const specificDnis = useMemo(() => HEALTH_EXTRA_DNIS, []);

  const saludData = useMemo(() => {
    return data.filter(d =>
      (d.director || '').toUpperCase() === HEALTH_DIRECTOR || specificDnis.includes((d.id || '').toString())
    );
  }, [data, specificDnis]);

  const saludDataAll = useMemo(() => {
    return allData.filter(d =>
      (d.director || '').toUpperCase() === HEALTH_DIRECTOR || specificDnis.includes((d.id || '').toString())
    );
  }, [allData, specificDnis]);

  const allPeriods = useMemo(() => {
    const list = Array.from(new Set(saludDataAll.map(d => `${d.año}|${d.mes}`)));
    // Sort logic for YYYY|MES could be complex, assuming standard array sort works for now, or just leave it
    return list;
  }, [saludDataAll]);

  const defaultPeriods = useMemo(() => {
    return Array.from(new Set(saludData.map(d => `${d.año}|${d.mes}`)));
  }, [saludData]);

  const [selectedModalPeriods, setSelectedModalPeriods] = useState<string[]>([]);
  React.useEffect(() => {
    // Only set default if we have none selected and default has values, or to sync
    if (defaultPeriods.length > 0 && selectedModalPeriods.length === 0) {
      setSelectedModalPeriods(defaultPeriods);
    }
  }, [defaultPeriods]);

  // Turnover Calculations for Card (Global filters)
  const turnoverStats = useMemo(() => {
    const total = saludData.length;
    if (total === 0) return { global: 0, total: 0, bajas: 0, porGrupo: [], porCampana: [] };
    
    const bajas = saludData.filter(e => e.bajasRotacion === 'BAJA').length; 
    const global = (bajas / total) * 100;
    return { global, total, bajas };
  }, [saludData]);

  // Turnover Calculations for Modal
  const modalTurnoverStats = useMemo(() => {
    const selectedData = saludDataAll.filter(d => selectedModalPeriods.includes(`${d.año}|${d.mes}`));
    const total = selectedData.length;
    if (total === 0) return { global: 0, total: 0, bajas: 0, porGrupo: [], porCampana: [], selectedData: [] };

    const bajas = selectedData.filter(e => e.bajasRotacion === 'BAJA').length; 
    const global = (bajas / total) * 100;

    const grupos = selectedData.reduce((acc, curr) => {
      const g = curr.grupo || 'SIN GRUPO';
      if (!acc[g]) acc[g] = { total: 0, bajas: 0 };
      acc[g].total++;
      if (curr.bajasRotacion === 'BAJA') acc[g].bajas++;
      return acc;
    }, {} as Record<string, { total: number; bajas: number }>);

    const porGrupo = Object.entries(grupos).map(([label, stats]) => ({
      label,
      total: stats.total,
      bajas: stats.bajas,
      rate: (stats.bajas / stats.total) * 100
    })).sort((a, b) => b.rate - a.rate);

    const campañas = selectedData.reduce((acc, curr) => {
      const c = curr.campaña || 'SIN CAMPAÑA';
      if (!acc[c]) acc[c] = { total: 0, bajas: 0 };
      acc[c].total++;
      if (curr.bajasRotacion === 'BAJA') acc[c].bajas++;
      return acc;
    }, {} as Record<string, { total: number; bajas: number }>);

    const porCampana = Object.entries(campañas).map(([label, stats]) => ({
      label,
      total: stats.total,
      bajas: stats.bajas,
      rate: (stats.bajas / stats.total) * 100
    })).sort((a, b) => b.rate - a.rate);

    return { global, total, bajas, porGrupo, porCampana, selectedData };
  }, [saludDataAll, selectedModalPeriods]);

  const [modalOpen, setModalOpen] = useState(false);
  const [modalView, setModalView] = useState<'grupo' | 'campana'>('grupo');

  const [localDirector, setLocalDirector] = useState<string>('');
  const [localEmpresa, setLocalEmpresa] = useState<string>('');
  const [localCampana, setLocalCampana] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  // Extract unique values for filters from the current data
  const directors = useMemo(() => Array.from(new Set(saludData.map(d => d.director))).sort(), [saludData]);
  
  const empresas = useMemo(() => {
    const filtered = localDirector ? saludData.filter(d => d.director === localDirector) : saludData;
    return Array.from(new Set(filtered.map(d => d.compañia))).sort();
  }, [saludData, localDirector]);

  const campanas = useMemo(() => {
    let filtered = saludData;
    if (localDirector) filtered = filtered.filter(d => d.director === localDirector);
    if (localEmpresa) filtered = filtered.filter(d => d.compañia === localEmpresa);
    return Array.from(new Set(filtered.map(d => d.campaña))).sort();
  }, [saludData, localDirector, localEmpresa]);

  const handleDirectorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLocalDirector(e.target.value);
    setLocalEmpresa('');
    setLocalCampana('');
  };

  const handleEmpresaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLocalEmpresa(e.target.value);
    setLocalCampana('');
  };

  // Apply local filters
  const filteredData = useMemo(() => {
    const filtered = saludData.filter(emp => {
      const matchDir = !localDirector || emp.director === localDirector;
      const matchEmpresa = !localEmpresa || emp.compañia === localEmpresa;
      const matchCampana = !localCampana || emp.campaña === localCampana;
      const matchSearch = !searchTerm || 
        emp.nombre.toLowerCase().includes(searchTerm.toLowerCase()) || 
        (emp.id && emp.id.includes(searchTerm));
      return matchDir && matchEmpresa && matchCampana && matchSearch;
    });

    // Sort to put specific IDs at the top
    return filtered.sort((a, b) => {
      const aIsSpecific = specificDnis.includes(a.id?.toString());
      const bIsSpecific = specificDnis.includes(b.id?.toString());
      
      if (aIsSpecific && !bIsSpecific) return -1;
      if (!aIsSpecific && bIsSpecific) return 1;
      return a.nombre.localeCompare(b.nombre);
    });
  }, [saludData, localDirector, localEmpresa, localCampana, searchTerm, specificDnis]);

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;

  useMemo(() => {
    setCurrentPage(1);
  }, [localDirector, localEmpresa, localCampana, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const exportToExcel = () => {
    let wsData: any[][] = [];

    wsData.push([
      'N° Mes',
      'MES',
      'AÑO',
      'Nombre Completo',
      'DNI',
      'GENERO',
      'CARGO',
      'EDAD',
      'FECHA DE INGRESO PLANILLA',
      'TIEMPO DE PERMANENCIA',
      'EMPRESA',
      'ESTADO',
      'CAMPAÑA',
      'TIPO DE PLANILLA',
      'GRUPO',
      'TELEFONO FINAL',
      'CORREO FINAL',
      'FECHA INGRESO FINAL'
    ]);

    const formatMes = (mesText: string) => {
      const mesMap: Record<string, string> = {
        'ENERO': '1', 'FEBRERO': '2', 'MARZO': '3', 'ABRIL': '4', 'MAYO': '5', 'JUNIO': '6',
        'JULIO': '7', 'AGOSTO': '8', 'SETIEMBRE': '9', 'OCTUBRE': '10', 'NOVIEMBRE': '11', 'DICIEMBRE': '12'
      };
      return mesMap[mesText.toUpperCase()] || '';
    };

    const formatDate = (dateStr: string) => {
      if (!dateStr) return '';
      const parts = String(dateStr).trim().split(/[\/\-]/);
      if (parts.length === 3) {
        if (parts[2].length === 4) {
          return `${parts[2]}/${parts[1].padStart(2, '0')}/${parts[0].padStart(2, '0')}`;
        } else if (parts[0].length === 4) {
          return `${parts[0]}/${parts[1].padStart(2, '0')}/${parts[2].padStart(2, '0')}`;
        }
      }
      return String(dateStr);
    };

    filteredData.forEach(emp => {
      wsData.push([
        formatMes(emp.mes),
        emp.mes,
        emp.año,
        emp.nombre,
        emp.id,
        emp.genero,
        emp.cargo,
        !isNaN(Number(emp.edad)) ? Math.floor(Number(emp.edad)) : emp.edad,
        formatDate(emp.fechaIngreso),
        emp.antiguedad,
        emp.compañia,
        emp.bajasRotacion,
        emp.campaña,
        emp.planilla,
        emp.grupo,
        emp.rawData?.[63] || '',
        emp.rawData?.[64] || '',
        formatDate(emp.rawData?.[65] || '')
      ]);
    });

    const ws = XLSX.utils.aoa_to_sheet(wsData);

    // Apply blue header style
    const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
    for (let C = range.s.c; C <= range.e.c; ++C) {
      const address = XLSX.utils.encode_cell({ r: 0, c: C });
      if (!ws[address]) continue;
      ws[address].s = {
        fill: { fgColor: { rgb: "1A3A52" } },
        font: { color: { rgb: "FFFFFF" }, bold: true }
      };
    }

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Colaboradores Salud');
    XLSX.writeFile(wb, `Colaboradores_Salud.xlsx`);
  };

  const currentMonth = filteredData.length > 0 ? filteredData[filteredData.length - 1].mes : '';
  const currentYear = filteredData.length > 0 ? filteredData[filteredData.length - 1].año : '';

  const formatMesNum = (mesText: string) => {
      const mesMap: Record<string, string> = {
        'ENERO': '1', 'FEBRERO': '2', 'MARZO': '3', 'ABRIL': '4', 'MAYO': '5', 'JUNIO': '6',
        'JULIO': '7', 'AGOSTO': '8', 'SETIEMBRE': '9', 'OCTUBRE': '10', 'NOVIEMBRE': '11', 'DICIEMBRE': '12'
      };
      return mesMap[(mesText || '').toUpperCase()] || '';
  };

  const formatDate = (dateStr: string) => {
    if (!dateStr) return '';
    const parts = String(dateStr).trim().split(/[\/\-]/);
    if (parts.length === 3) {
      if (parts[2].length === 4) {
        return `${parts[2]}/${parts[1].padStart(2, '0')}/${parts[0].padStart(2, '0')}`;
      } else if (parts[0].length === 4) {
        return `${parts[0]}/${parts[1].padStart(2, '0')}/${parts[2].padStart(2, '0')}`;
      }
    }
    return String(dateStr);
  };

  const exportDetalleRotacion = () => {
    const wb = XLSX.utils.book_new();

    const gruposWsData: any[][] = [['Periodo', 'Grupo', 'Total Empleados', 'Bajas', '% Rotación']];
    const campanasWsData: any[][] = [['Periodo', 'Campaña', 'Total Empleados', 'Bajas', '% Rotación']];

    selectedModalPeriods.forEach(period => {
      const pData = modalTurnoverStats.selectedData.filter(d => `${d.año}|${d.mes}` === period);
      if (pData.length === 0) return;
      
      const grupos = pData.reduce((acc, curr) => {
        const g = curr.grupo || 'SIN GRUPO';
        if (!acc[g]) acc[g] = { total: 0, bajas: 0 };
        acc[g].total++;
        if (curr.bajasRotacion === 'BAJA') acc[g].bajas++;
        return acc;
      }, {} as Record<string, { total: number; bajas: number }>);
      Object.entries(grupos)
        .sort((a,b) => (b[1].bajas/b[1].total) - (a[1].bajas/a[1].total))
        .forEach(([label, stats]) => {
         gruposWsData.push([period.replace('|', ' '), label, stats.total, stats.bajas, (stats.bajas / stats.total)]);
      });

      const campanas = pData.reduce((acc, curr) => {
        const c = curr.campaña || 'SIN CAMPAÑA';
        if (!acc[c]) acc[c] = { total: 0, bajas: 0 };
        acc[c].total++;
        if (curr.bajasRotacion === 'BAJA') acc[c].bajas++;
        return acc;
      }, {} as Record<string, { total: number; bajas: number }>);
      Object.entries(campanas)
        .sort((a,b) => (b[1].bajas/b[1].total) - (a[1].bajas/a[1].total))
        .forEach(([label, stats]) => {
         campanasWsData.push([period.replace('|', ' '), label, stats.total, stats.bajas, (stats.bajas / stats.total)]);
      });
    });

    const formatHeader = (ws: XLSX.WorkSheet) => {
      const range = XLSX.utils.decode_range(ws['!ref'] || 'A1:A1');
      for (let C = range.s.c; C <= range.e.c; ++C) {
        const address = XLSX.utils.encode_cell({ r: 0, c: C });
        if (!ws[address]) continue;
        ws[address].s = {
          fill: { fgColor: { rgb: "1A3A52" } },
          font: { color: { rgb: "FFFFFF" }, bold: true }
        };
      }
      
      // format percentages
      for (let R = 1; R <= range.e.r; ++R) {
        const address = XLSX.utils.encode_cell({ r: R, c: 4 });
        if (ws[address]) {
          ws[address].z = "0.0%";
        }
      }
    };

    const wsG = XLSX.utils.aoa_to_sheet(gruposWsData);
    const wsC = XLSX.utils.aoa_to_sheet(campanasWsData);
    
    formatHeader(wsG);
    formatHeader(wsC);

    XLSX.utils.book_append_sheet(wb, wsG, "Por Grupo");
    XLSX.utils.book_append_sheet(wb, wsC, "Por Campaña");
    XLSX.writeFile(wb, "Detalle_Rotacion.xlsx");
  };

  const getStickyStyles = (idx: number, isHeader: boolean = false) => {
    const baseZ = isHeader ? 50 : 30;
    if (idx === 0) return { position: 'sticky', left: 0, zIndex: baseZ, width: '60px', minWidth: '60px' } as React.CSSProperties;
    if (idx === 1) return { position: 'sticky', left: '60px', zIndex: baseZ, width: '100px', minWidth: '100px' } as React.CSSProperties;
    if (idx === 2) return { position: 'sticky', left: '160px', zIndex: baseZ, width: '80px', minWidth: '80px' } as React.CSSProperties;
    if (idx === 3) return { position: 'sticky', left: '240px', zIndex: baseZ, width: '320px', minWidth: '320px', maxWidth: '320px', boxShadow: '2px 0 6px rgba(0,0,0,0.10)' } as React.CSSProperties;
    return {};
  };

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Turnover Card */}
      <div 
        className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 cursor-pointer hover:bg-gray-50 flex items-center justify-between"
        onClick={() => setModalOpen(true)}
      >
        <div className="flex items-center gap-4">
          <div className="bg-red-50 p-3 rounded-xl text-red-500">
            <PieChart size={24} />
          </div>
          <div>
            <p className="text-sm font-black text-gray-500 uppercase tracking-widest">Rotación Global</p>
            <p className="text-3xl font-black text-gray-800">{turnoverStats.global.toFixed(1)}%</p>
            <p className="text-xs text-gray-400 mt-1">
              <span className="font-bold text-gray-600">{turnoverStats.bajas}</span> bajas de <span className="font-bold text-gray-600">{turnoverStats.total}</span> empleados
            </p>
          </div>
        </div>
        <p className="text-xs text-blue-600 font-bold uppercase underline">Ver detalle</p>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4" onClick={() => setModalOpen(false)}>
          <div className="bg-white rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <div className="p-4 border-b flex justify-between items-center bg-white">
              <h3 className="font-black text-lg text-[#0a1f3c] uppercase tracking-wider">Detalle de Rotación</h3>
              <div className="flex gap-2">
                <button
                  onClick={exportDetalleRotacion}
                  className="flex items-center justify-center gap-2 px-3 py-1.5 bg-sky-600 text-white rounded-lg font-black text-[10px] uppercase tracking-widest hover:bg-sky-700 transition-all shadow-md"
                >
                  <Download size={14} />
                  Excel por Periodo
                </button>
                <button onClick={() => setModalOpen(false)} className="hover:bg-gray-100 p-1.5 rounded-lg transition-colors text-gray-500">
                  <X size={20} />
                </button>
              </div>
            </div>
            
            <div className="bg-gray-50 border-b p-4">
              <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-2">Seleccionar Periodos ({selectedModalPeriods.length})</p>
              <div className="flex flex-wrap gap-2">
                {allPeriods.map(p => (
                  <button
                    key={p}
                    onClick={() => {
                      if (selectedModalPeriods.includes(p)) {
                        setSelectedModalPeriods(selectedModalPeriods.filter(x => x !== p));
                      } else {
                        setSelectedModalPeriods([...selectedModalPeriods, p]);
                      }
                    }}
                    className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase transition-colors ${selectedModalPeriods.includes(p) ? 'bg-[#0a1f3c] text-white shadow-md' : 'bg-white text-gray-500 border border-gray-200 hover:bg-gray-100'}`}
                  >
                    {p.replace('|', ' ')}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex border-b bg-white shrink-0">
              <button 
                className={`flex-1 py-3 text-sm font-black ${modalView === 'grupo' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
                onClick={() => setModalView('grupo')}
              >Por Grupo</button>
              <button 
                className={`flex-1 py-3 text-sm font-black ${modalView === 'campana' ? 'bg-blue-50 text-blue-700 border-b-2 border-blue-600' : 'text-gray-500 hover:bg-gray-50'}`}
                onClick={() => setModalView('campana')}
              >Por Campaña</button>
            </div>
            
            <div className="flex-1 overflow-y-auto">
              <div className="grid grid-cols-[2fr,1fr,1fr,1fr] gap-2 p-3 text-[10px] font-black text-gray-400 uppercase border-b bg-gray-50 sticky top-0 z-10 shadow-sm">
                 <span>{modalView === 'grupo' ? 'Grupo' : 'Campaña'}</span>
                 <span className="text-right">Empleados</span>
                 <span className="text-right">Bajas</span>
                 <span className="text-right">% Rotación</span>
              </div>
              {(modalView === 'grupo' ? modalTurnoverStats.porGrupo : modalTurnoverStats.porCampana).map((item, i) => (
                <div key={i} className="grid grid-cols-[2fr,1fr,1fr,1fr] gap-2 p-3 border-b text-sm items-center hover:bg-gray-50">
                  <span className="font-bold text-gray-700">{item.label}</span>
                  <span className="text-right font-bold text-gray-600">{item.total}</span>
                  <span className="text-right font-bold text-gray-600">{item.bajas}</span>
                  <span className="text-right font-black text-red-600">{item.rate.toFixed(1)}%</span>
                </div>
              ))}
              {(modalView === 'grupo' ? modalTurnoverStats.porGrupo : modalTurnoverStats.porCampana).length === 0 && (
                <div className="p-8 text-center text-gray-400 font-bold italic">
                   No hay datos para los periodos seleccionados
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Director</label>
            <select
              value={localDirector}
              onChange={handleDirectorChange}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c]"
            >
              <option value="">TODOS</option>
              {directors.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Empresa</label>
            <select
              value={localEmpresa}
              onChange={handleEmpresaChange}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c]"
            >
              <option value="">TODAS</option>
              {empresas.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="flex flex-col">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Campaña</label>
            <select
              value={localCampana}
              onChange={(e) => setLocalCampana(e.target.value)}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c]"
            >
              <option value="">TODAS</option>
              {campanas.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>

          <div className="flex flex-col flex-1 min-w-[200px]">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Buscar Empleado o DNI</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nombre del empleado o DNI..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c] transition-colors placeholder:font-normal"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 ml-auto">
            <button
              onClick={exportToExcel}
              className="flex items-center justify-center gap-2 px-3 py-2 bg-sky-600 text-white rounded-lg font-black text-xs uppercase tracking-widest hover:bg-sky-700 transition-all shadow-md shadow-sky-600/20 whitespace-nowrap"
            >
              <Download size={16} />
              Descargar Excel
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100" style={{ overflow: 'auto', maxHeight: '70vh', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
          <table className="text-sm whitespace-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%' }}>
            <thead className="bg-[#0a1f3c] text-white" style={{ position: 'sticky', top: 0, zIndex: 40 }}>
                <tr>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 bg-[#0a1f3c]" style={getStickyStyles(0, true)}>N° Mes</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 bg-[#0a1f3c]" style={getStickyStyles(1, true)}>MES</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 bg-[#0a1f3c]" style={getStickyStyles(2, true)}>AÑO</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 bg-[#0a1f3c]" style={getStickyStyles(3, true)}>Nombre Completo</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">DNI</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">GENERO</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">CARGO</th>
                  <th className="py-4 px-4 text-center font-black text-[10px] uppercase tracking-widest border-r border-white/10">EDAD</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">FECHA DE INGRESO PLANILLA</th>
                  <th className="py-4 px-4 text-center font-black text-[10px] uppercase tracking-widest border-r border-white/10">TIEMPO DE PERMANENCIA</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">EMPRESA</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">ESTADO</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">CAMPAÑA</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">TIPO DE PLANILLA</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">GRUPO</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">TELEFONO FINAL</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">CORREO FINAL</th>
                  <th className="py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10">FECHA INGRESO FINAL</th>
                </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedData.length > 0 ? (
                paginatedData.map((emp, i) => {
                  return (
                    <tr key={`${emp.id}-${i}`} className="hover:bg-blue-50/50 transition-colors bg-white">
                      <td className="py-3 px-4 font-bold text-gray-500 bg-white" style={getStickyStyles(0)}>{formatMesNum(emp.mes)}</td>
                      <td className="py-3 px-4 font-black text-[#0a1f3c] uppercase bg-white" style={getStickyStyles(1)}>{emp.mes}</td>
                      <td className="py-3 px-4 font-bold text-gray-500 bg-white" style={getStickyStyles(2)}>{emp.año}</td>
                      <td className="py-3 px-4 font-black text-gray-900 truncate bg-white" style={getStickyStyles(3)} title={emp.nombre}>
                        {emp.nombre}
                      </td>
                      <td className="py-3 px-4 font-bold text-gray-600">{emp.id}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.genero}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.cargo}</td>
                      <td className="py-3 px-4 text-center text-gray-700">{!isNaN(Number(emp.edad)) ? Math.floor(Number(emp.edad)) : emp.edad}</td>
                      <td className="py-3 px-4 text-gray-700">{formatDate(emp.fechaIngreso)}</td>
                      <td className="py-3 px-4 text-center text-gray-700">{emp.antiguedad}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.compañia}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.bajasRotacion}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.campaña}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.planilla}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.grupo}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.rawData?.[63] || ''}</td>
                      <td className="py-3 px-4 text-gray-700">{emp.rawData?.[64] || ''}</td>
                      <td className="py-3 px-4 text-gray-700">{formatDate(emp.rawData?.[65] || '')}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={18} className="py-12 text-center">
                    <div className="flex flex-col items-center justify-center text-gray-400">
                      <LayoutList size={48} className="mb-4 opacity-50" />
                      <p className="text-lg font-bold">No se encontraron colaboradores de salud</p>
                      <p className="text-sm">Intenta ajustar los filtros de búsqueda</p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-100 mt-4">
          <div className="text-sm font-bold text-gray-500 uppercase tracking-widest">
            Mostrando {(currentPage - 1) * itemsPerPage + 1} - {Math.min(currentPage * itemsPerPage, filteredData.length)} de {filteredData.length} registros
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors uppercase tracking-widest"
            >
              Anterior
            </button>
            <div className="px-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c]">
              {currentPage} / {totalPages}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] disabled:opacity-50 disabled:cursor-not-allowed hover:bg-gray-50 transition-colors uppercase tracking-widest"
            >
              Siguiente
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
