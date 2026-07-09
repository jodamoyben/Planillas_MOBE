
import React, { useState, useMemo } from 'react';
import { SearchCheck, Database, ReceiptText, ShieldAlert, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { Employee, Settlement } from '../types';

interface RequirementsDashboardProps {
  data?: Employee[];
  settlements?: Settlement[];
}

export const RequirementsDashboard: React.FC<RequirementsDashboardProps> = ({ data = [], settlements = [] }) => {
  const [showAudit, setShowAudit] = useState(false);

  const columnsPlanilla = [
    { col: "B", name: "MES", purpose: "Filtro temporal principal (Índice 1)." },
    { col: "C", name: "DNI", purpose: "Identificador único (Índice 2)." },
    { col: "D", name: "SEXO", purpose: "Género (Índice 3)." },
    { col: "H", name: "TIPO PLANILLA", purpose: "Segmentación Planilla/Factura (Índice 7)." },
    { col: "K", name: "CAMPAÑA", purpose: "Unidad de negocio (Índice 10)." },
    { col: "W", name: "COSTO TOTAL", purpose: "Costo empleador (Índice 22)." },
    { col: "X", name: "EMPRESA", purpose: "Entidad legal (Índice 23)." },
    { col: "Y", name: "SEDE", purpose: "Ubicación (Índice 24)." },
    { col: "AB", name: "BAJAS", purpose: "Lógica 1=Cesado (Índice 27)." },
    { col: "AD", name: "BAJAS ROTACION", purpose: "Métrica de estado para Absentismo (Índice 29)." },
    { col: "AE", name: "DIRECCIÓN", purpose: "Director responsable (Índice 30)." },
    { col: "AF", name: "AÑO", purpose: "Filtro de año corporativo (Índice 31)." },
    { col: "AG", name: "ANTIGÜEDAD", purpose: "Meses permanencia (Índice 32)." },
    { col: "AH", name: "NACIONALIDAD", purpose: "Origen (Índice 33)." },
    { col: "AI", name: "EDAD", purpose: "Edad biológica (Índice 34)." },
    { col: "AL", name: "SUELDO BASICO", purpose: "Sueldo base del cargo (Índice 37)." },
    { col: "AM", name: "ASIG. FAMILIAR", purpose: "Asignación por familia (Índice 38)." },
    { col: "AN", name: "BONO NOCTURNO", purpose: "Adicional por horario (Índice 39)." },
    { col: "AO", name: "BONO CUMPLIMIENTO", purpose: "Premios por KPI (Índice 40)." },
    { col: "AP", name: "INASISTENCIAS", purpose: "Días de falta (Índice 41)." },
    { col: "AQ", name: "VACACIONES", purpose: "Pagos de descanso (Índice 42)." },
    { col: "AR", name: "REINTEGRO", purpose: "Ajustes de nómina (Índice 43)." },
    { col: "AS", name: "COMISIONES", purpose: "Variable por ventas (Índice 44)." },
    { col: "AT", name: "BONO INCENTIVOS", purpose: "Motivación extra (Índice 45)." },
    { col: "AU", name: "BONO REFERENCIA", purpose: "Premios por reclutamiento (Índice 46)." },
    { col: "AV", name: "TOTAL DESCUENTOS", purpose: "Deducciones totales (Índice 47)." },
  ];

  const columnsLiq = [
    { col: "B", name: "RANGO", purpose: "Segmentación por permanencia." },
    { col: "C", name: "NETO LIQ.", purpose: "Importe liquidación." },
    { col: "D", name: "CAMPAÑA", purpose: "Unidad asociada a la baja." },
    { col: "G", name: "GERENCIA", purpose: "Gerente responsable." },
    { col: "I", name: "CARGO", purpose: "Posición laboral." },
    { col: "J", name: "MOTIVO CESE", purpose: "Razón de la baja." },
    { col: "O", name: "BANCO PAGO", purpose: "Entidad de depósito." },
    { col: "P", name: "ESTADO", purpose: "Proceso (Liquidado/Pendiente)." },
    { col: "R", name: "MES", purpose: "Mes de liquidación (Índice 17)." },
    { col: "S", name: "AÑO", purpose: "Año de liquidación (Índice 18)." },
  ];

  const auditResults = useMemo(() => {
    const findings = [];
    
    // Auditoría de Años (Incluyendo 2026)
    const years = Array.from(new Set([...data.map(e => e.año), ...settlements.map(s => s.año)])).filter(Boolean);
    const has2026 = years.includes('2026');
    
    findings.push({
      status: has2026 ? 'FIXED' : 'WARNING',
      source: 'Planilla (Columna AF)',
      issue: "Validación de Años Corporativos",
      detail: `Se detectaron ${years.length} años en total: ${years.sort().join(', ')}.`,
      reason: has2026 ? "El año 2026 ha sido detectado y procesado exitosamente." : "El año 2026 NO ha sido detectado en la columna AF del GID 0."
    });

    // Auditoría de Rango '- 30'
    const dashThirtyCount = settlements.filter(s => s.rango === '- 30').length;
    if (dashThirtyCount > 0) {
      findings.push({
        status: 'FIXED',
        source: 'Liquidaciones (Columna B)',
        issue: "Rango '- 30' detectado",
        detail: `Se encontraron ${dashThirtyCount} registros con el rango '- 30' (permanencia inferior a un mes).`,
        reason: "Normalizado e incluido satisfactoriamente en todas las métricas."
      });
    }

    // Registros sin DNI en planilla
    const missingDni = data.filter(e => !e.id || e.id.includes('ID-')).length;
    if (missingDni > 0) {
      findings.push({
        status: 'WARNING',
        source: 'Planilla (Columna C)',
        issue: "DNI no especificado",
        detail: `${missingDni} colaboradores no cuentan con DNI en el archivo origen.`,
        reason: "Asignación de ID temporal automática para no perder la métrica de costo."
      });
    }

    return findings;
  }, [data, settlements]);

  return (
    <div className="max-w-4xl mx-auto space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500 pb-20">
      <div className="bg-[#0a1f3c] p-8 rounded-3xl text-white shadow-xl relative overflow-hidden flex flex-col md:flex-row justify-between items-center gap-6">
        <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none"><Database size={160} /></div>
        <div className="z-10">
          <h2 className="text-3xl font-black italic tracking-tighter mb-2 uppercase italic">Mapeo de Datos & Auditoría</h2>
          <p className="text-blue-200 text-sm max-w-xl">
            Sincronización validada para Planilla General (GID 0) y Liquidaciones (GID 679326689).
          </p>
        </div>
        <button 
          onClick={() => setShowAudit(true)}
          className="z-10 bg-white text-[#0a1f3c] px-6 py-3 rounded-2xl font-black uppercase text-xs tracking-widest hover:bg-blue-50 transition-all flex items-center gap-2 shadow-lg"
        >
          <ShieldAlert size={18} /> Auditoría de Datos
        </button>
      </div>

      <section className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6 text-[#0a1f3c]">
          <SearchCheck size={28} />
          <h3 className="text-xl font-black uppercase tracking-tight">Reporte: Planilla General</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {columnsPlanilla.map((col, idx) => (
            <div key={idx} className="bg-gray-50/50 p-4 rounded-xl border border-gray-100 flex items-center gap-3">
              <div className="bg-white min-w-[32px] w-8 h-8 flex items-center justify-center rounded-lg font-black text-[#0a1f3c] text-xs shadow-sm shrink-0">{col.col}</div>
              <div className="flex-1">
                <p className="font-bold text-[#0a1f3c] uppercase text-[9px] mb-1">{col.name}</p>
                <p className="text-gray-400 text-[8px] leading-tight">{col.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
        <div className="flex items-center gap-3 mb-6 text-[#1f8fcc]">
          <ReceiptText size={28} />
          <h3 className="text-xl font-black uppercase tracking-tight">Reporte: Liquidaciones</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {columnsLiq.map((col, idx) => (
            <div key={idx} className="bg-red-50/30 p-4 rounded-xl border border-red-100 flex items-center gap-3">
              <div className="bg-white min-w-[32px] w-8 h-8 flex items-center justify-center rounded-lg font-black text-[#1f8fcc] text-xs shadow-sm shrink-0">{col.col}</div>
              <div className="flex-1">
                <p className="font-bold text-[#1f8fcc] uppercase text-[9px] mb-1">{col.name}</p>
                <p className="text-gray-400 text-[8px] leading-tight">{col.purpose}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {showAudit && (
        <div className="fixed inset-0 bg-[#0a1f3c]/80 backdrop-blur-sm z-[300] flex items-center justify-center p-4">
          <div className="bg-white w-full max-w-2xl rounded-[2.5rem] shadow-2xl overflow-hidden flex flex-col animate-in zoom-in-95 duration-300">
            <div className="bg-[#0a1f3c] p-8 text-white flex justify-between items-center">
              <div className="flex items-center gap-4">
                <ShieldAlert size={32} className="text-yellow-400" />
                <div>
                  <h3 className="text-2xl font-black uppercase italic italic leading-none">Bitácora de Auditoría</h3>
                  <p className="text-[10px] font-bold text-blue-300 mt-2 tracking-widest uppercase italic">Validación de Integridad de Datos</p>
                </div>
              </div>
              <button onClick={() => setShowAudit(false)} className="p-2 hover:bg-white/10 rounded-full transition-colors"><X size={28} /></button>
            </div>
            
            <div className="p-10 space-y-6 overflow-y-auto max-h-[60vh] custom-scrollbar">
              <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100 mb-8">
                <h4 className="text-blue-800 font-black uppercase italic text-sm mb-2 flex items-center gap-2">
                  <CheckCircle2 size={16} /> Resumen de Procesamiento
                </h4>
                <p className="text-blue-700 text-[11px] leading-relaxed font-bold italic">
                  Hallazgos detallados de normalizaciones y exclusiones detectadas durante la sincronización con Google Sheets.
                </p>
              </div>

              <div className="space-y-4">
                {auditResults.map((res, i) => (
                  <div key={i} className="bg-white border border-gray-100 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all">
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg ${res.status === 'FIXED' ? 'bg-green-100 text-green-600' : res.status === 'WARNING' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                          {res.status === 'FIXED' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
                        </div>
                        <div>
                          <p className="text-[9px] font-black text-gray-400 uppercase tracking-widest">{res.source}</p>
                          <h5 className="text-sm font-black text-[#0a1f3c] uppercase italic">{res.issue}</h5>
                        </div>
                      </div>
                      <span className={`text-[8px] font-black px-2 py-1 rounded-full uppercase ${res.status === 'FIXED' ? 'bg-green-500 text-white' : res.status === 'WARNING' ? 'bg-orange-500 text-white' : 'bg-blue-500 text-white'}`}>
                        {res.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-gray-600 font-medium mb-3">{res.detail}</p>
                    <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
                      <p className="text-[10px] font-black text-[#0a1f3c] uppercase italic">Acción tomada:</p>
                      <p className="text-[10px] text-gray-500 font-bold mt-1">{res.reason}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="bg-gray-50 p-6 border-t border-gray-100 flex justify-end">
              <button 
                onClick={() => setShowAudit(false)}
                className="bg-[#0a1f3c] text-white px-8 py-3 rounded-xl font-black uppercase text-[10px] tracking-widest shadow-lg hover:bg-blue-900 transition-all"
              >
                Cerrar Bitácora
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
