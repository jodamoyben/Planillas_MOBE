import React, { useState, useMemo } from 'react';
import { Employee } from '../types';
import { Download, LayoutList, TableProperties, Search } from 'lucide-react';
import * as XLSX from 'xlsx-js-style';

interface DetallePlanillaDashboardProps {
  data: Employee[];
  allData: Employee[];
  selectedMonths: string[];
  selectedYears: string[];
  selectedDirectors: string[];
  selectedCampaigns: string[];
  selectedStatuses: string[];
  headersP: string[];
  isSubGerenteView?: boolean;
}

export const DetallePlanillaDashboard: React.FC<DetallePlanillaDashboardProps> = ({
  data,
  headersP,
  isSubGerenteView = false
}) => {
  const [isSummaryView, setIsSummaryView] = useState(true);
  const [localDirector, setLocalDirector] = useState<string>('');
  const [localSubGerente, setLocalSubGerente] = useState<string>('');
  const [localGrupo, setLocalGrupo] = useState<string>('');
  const [localCampana, setLocalCampana] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 50;
  
  // Extract unique values for filters from the current data
  const directors = useMemo(() => Array.from(new Set(data.map(d => d.director))).sort(), [data]);
  
  const subGerentes = useMemo(() => {
    const filtered = localDirector ? data.filter(d => d.director === localDirector) : data;
    return Array.from(new Set(filtered.map(d => d.subGerente || 'SIN ASIGNAR'))).sort();
  }, [data, localDirector]);

  const grupos = useMemo(() => {
    let filtered = data;
    if (localDirector) filtered = filtered.filter(d => d.director === localDirector);
    if (localSubGerente) filtered = filtered.filter(d => (d.subGerente || 'SIN ASIGNAR') === localSubGerente);
    return Array.from(new Set(filtered.map(d => d.grupo))).sort();
  }, [data, localDirector, localSubGerente]);

  const campanas = useMemo(() => {
    let filtered = data;
    if (localDirector) filtered = filtered.filter(d => d.director === localDirector);
    if (localSubGerente) filtered = filtered.filter(d => (d.subGerente || 'SIN ASIGNAR') === localSubGerente);
    if (localGrupo) filtered = filtered.filter(d => d.grupo === localGrupo);
    return Array.from(new Set(filtered.map(d => d.campaña))).sort();
  }, [data, localDirector, localSubGerente, localGrupo]);

  const handleDirectorChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLocalDirector(e.target.value);
    setLocalSubGerente('');
    setLocalGrupo('');
    setLocalCampana('');
    setCurrentPage(1);
  };

  const handleSubGerenteChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLocalSubGerente(e.target.value);
    setLocalGrupo('');
    setLocalCampana('');
    setCurrentPage(1);
  };

  const handleGrupoChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setLocalGrupo(e.target.value);
    setLocalCampana('');
    setCurrentPage(1);
  };

  // Apply local filters
  const filteredData = useMemo(() => {
    let result = data.filter(emp => {
      const matchDir = !localDirector || emp.director === localDirector;
      const matchSub = !localSubGerente || (emp.subGerente || 'SIN ASIGNAR') === localSubGerente;
      const matchGrupo = !localGrupo || emp.grupo === localGrupo;
      const matchCampana = !localCampana || emp.campaña === localCampana;
      const matchSearch = !searchTerm || emp.nombre.toLowerCase().includes(searchTerm.toLowerCase());
      return matchDir && matchSub && matchGrupo && matchCampana && matchSearch;
    });

    const getRoleRank = (role: string) => {
      if (!role) return 100;
      const r = role.toUpperCase();
      if (r.includes('DIRECTOR')) return 1;
      if (r.includes('GERENTE') && !r.includes('SUB')) return 2;
      if (r.includes('SUB GERENTE') || r.includes('SUBGERENTE')) return 3;
      if (r.includes('JEFE') || r.includes('JEFATURA')) return 4;
      if (r.includes('COORDINADOR')) return 5;
      if (r.includes('SUPERVISOR')) return 6;
      if (r.includes('LIDER') || r.includes('LÍDER')) return 7;
      if (r.includes('ANALISTA')) return 8;
      if (r.includes('ASISTENTE')) return 9;
      if (r.includes('PRACTICANTE')) return 10;
      return 100;
    };

    result.sort((a, b) => {
      const rankA = getRoleRank(a.cargo);
      const rankB = getRoleRank(b.cargo);
      if (rankA !== rankB) return rankA - rankB;
      // Secondary sort by name
      return a.nombre.localeCompare(b.nombre);
    });

    return result;
  }, [data, localDirector, localSubGerente, localGrupo, localCampana, searchTerm]);

  // Reset page relative to generic filters
  useMemo(() => {
    setCurrentPage(1);
  }, [localCampana, searchTerm]);

  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage, itemsPerPage]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage);

  const formatValue = (val: number) => {
    return new Intl.NumberFormat('es-PE', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(val);
  };

  const exportToExcel = () => {
    let wsData: any[][] = [];

    if (isSummaryView) {
      wsData.push([
        'MES / AÑO',
        'EMPLEADO',
        'CARGO',
        'SUELDO BASICO',
        'COMISIONES',
        'B. CUMPLIMIENTO',
        'B. INCENTIVOS',
        'B. NOCTURNO',
        'SODEXO',
        'VACACIONES',
        'TOTAL ES',
        'COSTO TOTAL',
        'ESTADO DE BONO',
        'BONO REFERENCIA',
        'NUEVO ESTADO DE BONO',
        'NUEVO BONO REFERENCIA'
      ]);

      filteredData.forEach(emp => {
        const isExcedido = emp.bonoReferencia < emp.bonoCumplimiento;
        const isNuevoExcedido = (emp.nuevoBonoReferencia || 0) < emp.bonoCumplimiento;
        wsData.push([
          `${emp.mes} ${emp.año}`,
          emp.nombre,
          emp.cargo,
          emp.sueldoBasico,
          emp.comisiones,
          emp.bonoCumplimiento,
          emp.bonoIncentivos,
          emp.bonoNocturno,
          emp.sodexo,
          emp.vacaciones,
          emp.totalES || 0,
          emp.costoMesActual,
          isExcedido ? 'EXCEDIDO' : 'OK',
          emp.bonoReferencia,
          isNuevoExcedido ? 'EXCEDIDO' : 'OK',
          emp.nuevoBonoReferencia || 0
        ]);
      });
    } else {
      wsData.push(headersP);
      filteredData.forEach(emp => {
        wsData.push(headersP.map((_, idx) => emp.rawData?.[idx] || ''));
      });
    }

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
    XLSX.utils.book_append_sheet(wb, ws, 'Detalle Planilla');
    XLSX.writeFile(wb, `Detalle_Planilla_${isSummaryView ? 'Resumida' : 'Completa'}.xlsx`);
  };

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

  return (
    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
      <div className="bg-white p-4 sm:p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col gap-4">
        {/* Botones pegados al filtro de Campaña (ahora arriba a la derecha) */}
        <div className="flex justify-end gap-2">
          <button
            onClick={() => setIsSummaryView(!isSummaryView)}
            className={`flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg font-black text-[10px] uppercase tracking-widest transition-all whitespace-nowrap ${
              isSummaryView 
                ? 'bg-[#0a1f3c] text-white shadow-md' 
                : 'bg-white text-[#0a1f3c] border border-[#0a1f3c] hover:bg-gray-50'
            }`}
          >
            {isSummaryView ? <TableProperties size={14} /> : <LayoutList size={14} />}
            {isSummaryView ? 'Vista Completa' : 'Vista Resumida'}
          </button>
          <button
            onClick={exportToExcel}
            className="flex items-center justify-center gap-2 px-3 py-1.5 bg-sky-600 text-white rounded-lg font-black text-[10px] uppercase tracking-widest hover:bg-sky-700 transition-all shadow-md shadow-sky-600/20 whitespace-nowrap"
          >
            <Download size={14} />
            Descargar Excel
          </button>
        </div>

        <div className="flex flex-wrap items-end gap-4">
          <div className="flex flex-col min-w-[140px]">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">{isSubGerenteView ? 'Líder' : 'Director'}</label>
            <select
              value={localDirector}
              onChange={handleDirectorChange}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c]"
            >
              <option value="">TODOS</option>
              {directors.map(d => <option key={d} value={d}>{d}</option>)}
            </select>
          </div>
          
          {!isSubGerenteView && (
            <div className="flex flex-col min-w-[140px]">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Líder</label>
              <select
                value={localSubGerente}
                onChange={handleSubGerenteChange}
                className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c]"
              >
                <option value="">TODOS</option>
                {subGerentes.map(sg => <option key={sg} value={sg}>{sg}</option>)}
              </select>
            </div>
          )}

          <div className="flex flex-col min-w-[140px]">
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Grupo</label>
            <select
              value={localGrupo}
              onChange={handleGrupoChange}
              className="px-3 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c]"
            >
              <option value="">TODOS</option>
              {grupos.map(g => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
          <div className="flex flex-col min-w-[140px]">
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
            <label className="text-[10px] font-black text-gray-400 uppercase tracking-widest mb-1">Buscar Empleado</label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Nombre del empleado..."
                className="w-full pl-9 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg text-sm font-bold text-[#0a1f3c] focus:outline-none focus:border-[#0a1f3c] transition-colors placeholder:font-normal"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100" style={{ overflow: 'auto', maxHeight: '70vh', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>
          <table className="text-sm whitespace-nowrap" style={{ borderCollapse: 'separate', borderSpacing: 0, width: 'max-content', minWidth: '100%' }}>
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
                  <th className="py-4 px-4 text-center font-black text-[10px] uppercase tracking-widest border-r border-white/10">ESTADO DE BONO</th>
                  <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest border-r border-white/10">BONO REFERENCIA</th>
                  <th className="py-4 px-4 text-center font-black text-[10px] uppercase tracking-widest border-r border-white/10">NUEVO ESTADO DE BONO</th>
                  <th className="py-4 px-4 text-right font-black text-[10px] uppercase tracking-widest">NUEVO BONO REFERENCIA</th>
                </tr>
              ) : (
                <tr>
                  {headersP.map((header, idx) => (
                    <th 
                      key={idx} 
                      className={`py-4 px-4 text-left font-black text-[10px] uppercase tracking-widest border-r border-white/10 ${idx <= 4 ? 'bg-[#0a1f3c]' : ''}`}
                      style={getStickyStyles(idx, false, true)}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              )}
            </thead>
            <tbody className="divide-y divide-gray-100">
              {paginatedData.map((emp, idx) => {
                if (isSummaryView) {
                  const isExcedido = emp.bonoReferencia < emp.bonoCumplimiento;
                  const isNuevoExcedido = (emp.nuevoBonoReferencia || 0) < emp.bonoCumplimiento;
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
                      <td className={`py-3 px-4 text-center border-r border-gray-100 font-black ${isExcedido ? 'text-red-600' : 'text-green-600'}`}>
                        {isExcedido ? 'EXCEDIDO' : 'OK'}
                      </td>
                      <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.bonoReferencia)}</td>
                      <td className={`py-3 px-4 text-center border-r border-gray-100 font-black ${isNuevoExcedido ? 'text-red-600' : 'text-green-600'}`}>
                        {isNuevoExcedido ? 'EXCEDIDO' : 'OK'}
                      </td>
                      <td className="py-3 px-4 text-right border-r border-gray-100">{formatValue(emp.nuevoBonoReferencia || 0)}</td>
                    </tr>
                  );
                } else {
                  return (
                    <tr key={idx} className="hover:bg-gray-50 transition-colors group">
                      {headersP.map((_, cellIdx) => {
                        const isSticky = cellIdx <= 4;
                        return (
                          <td 
                            key={cellIdx} 
                            className={`py-3 px-4 border-r border-gray-100 text-gray-600 ${isSticky ? 'bg-white group-hover:bg-gray-50 overflow-hidden text-ellipsis' : ''}`}
                            style={getStickyStyles(cellIdx, false)}
                          >
                            {emp.rawData?.[cellIdx] || ''}
                          </td>
                        );
                      })}
                    </tr>
                  );
                }
              })}
              {paginatedData.length === 0 && (
                <tr>
                  <td colSpan={isSummaryView ? 16 : headersP.length} className="py-8 text-center text-gray-400 font-bold italic">
                    No hay datos para mostrar con los filtros seleccionados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl shadow-sm border border-gray-100">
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