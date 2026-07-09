import React, { useState, useMemo } from 'react';
import { DIRECTORS } from '../mockData';
import { Search, Lock, ChevronDown, ChevronRight, Folder } from 'lucide-react';
import { Employee, Settlement } from '../types';

interface FilterPanelProps {
  selectedDirectors: string[];
  setSelectedDirectors: (directors: string[]) => void;
  selectedMonths: string[];
  setSelectedMonths: (months: string[]) => void;
  selectedYears: string[];
  setSelectedYears: (years: string[]) => void;
  selectedCampaigns?: string[];
  setSelectedCampaigns?: (campaigns: string[]) => void;
  selectedStatuses?: string[];
  setSelectedStatuses?: (statuses: string[]) => void;
  selectedGenders?: string[];
  setSelectedGenders?: (genders: string[]) => void;
  selectedPlanillas?: string[];
  setSelectedPlanillas?: (planillas: string[]) => void;
  selectedRegimens?: string[];
  setSelectedRegimens?: (regimens: string[]) => void;
  lockDirector?: boolean;
  data: Employee[];
  settlements: Settlement[];
}

export const FilterPanel: React.FC<FilterPanelProps> = ({
  selectedDirectors,
  setSelectedDirectors,
  selectedMonths,
  setSelectedMonths,
  selectedYears,
  setSelectedYears,
  selectedCampaigns = [],
  setSelectedCampaigns = (_: string[]) => {},
  selectedStatuses = [],
  setSelectedStatuses = (_: string[]) => {},
  selectedGenders = [],
  setSelectedGenders = (_: string[]) => {},
  selectedPlanillas = [],
  setSelectedPlanillas = (_: string[]) => {},
  selectedRegimens = [],
  setSelectedRegimens = (_: string[]) => {},
  lockDirector = false,
  data,
  settlements
}) => {
  const MONTHS = ['ENERO', 'FEBRERO', 'MARZO', 'ABRIL', 'MAYO', 'JUNIO', 'JULIO', 'AGOSTO', 'SETIEMBRE', 'OCTUBRE', 'NOVIEMBRE', 'DICIEMBRE'];
  const STATUSES = ['Activo', 'Cesado'];
  const GENDERS = ['F', 'M'];
  const [campSearch, setCampSearch] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

  const YEARS = useMemo(() => {
    const years = new Set([...data.map(e => e.año), ...settlements.map(s => s.año)]);
    return Array.from(years).filter(Boolean).sort().reverse();
  }, [data, settlements]);

  // ✅ CORRECCIÓN: Extraer campañas directamente desde data y settlements
  const availableCampaigns = useMemo(() => {
    const campaigns = new Set([
      ...data.map(e => e.campaña),
      ...settlements.map(s => s.campaña)
    ]);
    return Array.from(campaigns).filter(Boolean).sort();
  }, [data, settlements]);

  // ✅ Extraer planillas dinámicos basados en el mes seleccionado
  const availablePlanillas = useMemo(() => {
    const applicableData = selectedMonths.length > 0 ? data.filter(e => selectedMonths.includes(e.mes)) : data;
    const applicableSettlements = selectedMonths.length > 0 ? settlements.filter(s => selectedMonths.includes(s.mes)) : settlements;
    const planillas = new Set([
      ...applicableData.map(e => e.planilla),
      ...applicableSettlements.map(s => (s as any).planilla)
    ]);
    return Array.from(planillas).filter(Boolean).sort();
  }, [data, settlements, selectedMonths]);

  // ✅ Extraer regimenes dinámicos basados en el mes seleccionado
  const availableRegimens = useMemo(() => {
    const applicableData = selectedMonths.length > 0 ? data.filter(e => selectedMonths.includes(e.mes)) : data;
    const applicableSettlements = selectedMonths.length > 0 ? settlements.filter(s => selectedMonths.includes(s.mes)) : settlements;
    const regimens = new Set([
      ...applicableData.map(e => e.regimen || 'SIN RÉGIMEN'),
      ...applicableSettlements.map(s => (s as any).regimen || 'SIN RÉGIMEN')
    ]);
    return Array.from(regimens).filter(Boolean).sort();
  }, [data, settlements, selectedMonths]);

  // Agrupación automática de Tipo de Planilla
  const getPlanillaGroup = (planilla: string) => {
    const upper = planilla.toUpperCase();
    if (upper.includes('FACTURA')) return 'FACTURA';
    if (upper.includes('PLANILLA')) return 'PLANILLA';
    if (upper.includes('RXH') || upper.includes('RECIBO')) return 'RECIBO POR HONORARIOS';
    if (upper.includes('PRACTICANTE') || upper.includes('FORMATIVA')) return 'MODALIDAD FORMATIVA';
    return 'RH';
  };

  const planillaGroups = useMemo(() => {
    const groups: Record<string, string[]> = {};
    availablePlanillas.forEach(p => {
      const groupName = getPlanillaGroup(p);
      if (!groups[groupName]) groups[groupName] = [];
      groups[groupName].push(p);
    });
    return Object.entries(groups)
      .map(([name, items]) => ({ name, items: items.sort() }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [availablePlanillas]);

  // Agrupación automática de campañas
  const campaignGroups = useMemo(() => {
    const groups: Record<string, string[]> = {};
    
    // ✅ Usar availableCampaigns en lugar de CAMPAIGNS
    availableCampaigns.forEach(camp => {
      const firstWord = camp.split(/[\s-]+/)[0].toUpperCase();
      if (!groups[firstWord]) groups[firstWord] = [];
      groups[firstWord].push(camp);
    });

    // Identificar grupos vs campañas únicas
    const finalGroups: { name: string, items: string[], isSingle: boolean }[] = [];
    Object.entries(groups).forEach(([name, items]) => {
      if (items.length > 1) {
        finalGroups.push({ name, items: items.sort(), isSingle: false });
      } else {
        finalGroups.push({ name: items[0], items: [items[0]], isSingle: true });
      }
    });

    return finalGroups.sort((a, b) => a.name.localeCompare(b.name));
  }, [availableCampaigns]); // ✅ Dependencia correcta

  const filteredGroups = useMemo(() => {
    if (!campSearch) return campaignGroups;
    const search = campSearch.toLowerCase();
    return campaignGroups.map(group => {
      const filteredItems = group.items.filter(item => item.toLowerCase().includes(search));
      if (filteredItems.length > 0 || group.name.toLowerCase().includes(search)) {
        return { ...group, items: filteredItems.length > 0 ? filteredItems : group.items };
      }
      return null;
    }).filter(Boolean) as typeof campaignGroups;
  }, [campaignGroups, campSearch]);

  const toggleFilter = (list: string[], setList: (val: string[]) => void, item: string) => {
    if (lockDirector && list === selectedDirectors) return; 
    if (list.includes(item)) {
      setList(list.filter(i => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const toggleGroup = (groupName: string) => {
    const next = new Set(expandedGroups);
    if (next.has(groupName)) next.delete(groupName);
    else next.add(groupName);
    setExpandedGroups(next);
  };

  const toggleFullGroup = (items: string[]) => {
    const allSelected = items.every(item => selectedCampaigns.includes(item));
    if (allSelected) {
      setSelectedCampaigns(selectedCampaigns.filter(c => !items.includes(c)));
    } else {
      const newCamps = Array.from(new Set([...selectedCampaigns, ...items]));
      setSelectedCampaigns(newCamps);
    }
  };

  return (
    <div className="w-full space-y-8 pb-20">
      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Año</h3>
        <div className="flex flex-wrap gap-2">
          {YEARS.map(año => (
            <label key={año} className={`flex items-center justify-center px-4 py-1.5 rounded-lg border-2 text-[10px] font-black transition-all cursor-pointer ${selectedYears.includes(año) ? 'bg-[#0a1f3c] border-[#0a1f3c] text-white' : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'}`}>
              <input type="checkbox" className="hidden" checked={selectedYears.includes(año)} onChange={() => toggleFilter(selectedYears, setSelectedYears, año)} />
              {año}
            </label>
          ))}
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-2">
          <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest italic">Dirección</h3>
          {lockDirector
            ? <Lock size={12} className="text-[#1f8fcc]" />
            : <button
                onClick={() => {
                  if (selectedDirectors.length === DIRECTORS.length) {
                    setSelectedDirectors([]);
                  } else {
                    setSelectedDirectors([...DIRECTORS]);
                  }
                }}
                className="text-[9px] font-black uppercase tracking-widest text-[#0a1f3c] hover:text-white hover:bg-[#0a1f3c] border border-[#0a1f3c] px-2 py-0.5 rounded-md transition-all"
              >
                {selectedDirectors.length === DIRECTORS.length ? 'Ninguno' : 'Todos'}
              </button>
          }
        </div>
        <div className={`space-y-1 pr-2 ${lockDirector ? 'opacity-60 grayscale cursor-not-allowed' : ''}`}>
          {DIRECTORS.map(dir => (
            <label key={dir} className="flex items-center gap-3 text-[11px] text-gray-600 hover:bg-gray-50 p-1.5 rounded-lg cursor-pointer transition-all">
              <input type="checkbox" disabled={lockDirector} checked={selectedDirectors.includes(dir)} onChange={() => toggleFilter(selectedDirectors, setSelectedDirectors, dir)} className="rounded-md border-gray-200 text-[#0a1f3c] focus:ring-[#0a1f3c]" />
              <span className="font-bold">{dir}</span>
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Mes</h3>
        <div className="grid grid-cols-2 gap-2">
          {MONTHS.map(mes => (
            <label key={mes} className={`flex items-center justify-center px-2 py-1.5 rounded-lg border-2 text-[9px] font-black transition-all cursor-pointer ${selectedMonths.includes(mes) ? 'bg-[#0a1f3c] border-[#0a1f3c] text-white' : 'bg-white border-gray-100 text-gray-400 hover:border-gray-200'}`}>
              <input type="checkbox" className="hidden" checked={selectedMonths.includes(mes)} onChange={() => toggleFilter(selectedMonths, setSelectedMonths, mes)} />
              {mes}
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Tipo de Planilla</h3>
        <div className="flex flex-col gap-2 max-h-[250px] overflow-y-auto custom-scrollbar pr-2">
          {planillaGroups.length === 0 && <span className="text-[10px] text-gray-400 italic">No hay planillas disponibles</span>}
          {planillaGroups.map(group => (
            <div key={group.name} className="bg-gray-50 rounded-xl overflow-hidden border border-gray-100">
              <button 
                onClick={() => toggleGroup(`planilla-${group.name}`)}
                className="w-full px-3 py-2 flex justify-between items-center bg-gray-100 hover:bg-gray-200 transition-colors"
              >
                <div className="flex items-center gap-2 text-[10px] font-black text-[#0a1f3c]">
                  {expandedGroups.has(`planilla-${group.name}`) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                  <span className="uppercase">{group.name} ({group.items.length})</span>
                </div>
              </button>
              
              {expandedGroups.has(`planilla-${group.name}`) && (
                <div className="p-2 space-y-1 bg-white">
                  {group.items.map(planilla => (
                    <label key={planilla} className={`flex items-center justify-between px-2 py-2 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${selectedPlanillas.includes(planilla) ? 'bg-[#0a1f3c] text-white' : 'bg-white text-gray-600 hover:bg-gray-50 border border-gray-100'}`}>
                      <span className="truncate pr-2">{planilla}</span>
                      <input type="checkbox" className={`rounded-md border-gray-200 focus:ring-[#0a1f3c] w-3 h-3 ${selectedPlanillas.includes(planilla) ? 'text-white border-white/30' : 'text-[#0a1f3c]'}`} checked={selectedPlanillas.includes(planilla)} onChange={() => toggleFilter(selectedPlanillas, setSelectedPlanillas, planilla)} />
                    </label>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Régimen</h3>
        <div className="flex flex-col gap-1 max-h-[250px] overflow-y-auto custom-scrollbar pr-2">
          {availableRegimens.length === 0 && <span className="text-[10px] text-gray-400 italic">No hay regímenes disponibles</span>}
          {availableRegimens.map(reg => (
            <label key={reg} className={`flex items-center justify-between px-3 py-2 rounded-lg text-[9px] font-bold transition-all cursor-pointer ${selectedRegimens.includes(reg) ? 'bg-[#0a1f3c] border border-[#0a1f3c] text-white' : 'bg-white border border-gray-100 text-gray-600 hover:bg-gray-50'}`}>
              <span className="truncate pr-2 uppercase">{reg}</span>
              <input type="checkbox" className={`rounded-md border-gray-200 focus:ring-[#0a1f3c] w-3 h-3 ${selectedRegimens.includes(reg) ? 'text-white border-white/30' : 'text-[#0a1f3c]'}`} checked={selectedRegimens.includes(reg)} onChange={() => toggleFilter(selectedRegimens, setSelectedRegimens, reg)} />
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Género</h3>
        <div className="flex gap-2">
          {GENDERS.map(gender => (
            <label key={gender} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border-2 text-[10px] font-black cursor-pointer transition-all ${selectedGenders.includes(gender) ? 'bg-[#0a1f3c] border-[#0a1f3c] text-white' : 'bg-white border-gray-100 text-gray-400'}`}>
              <input type="checkbox" className="hidden" checked={selectedGenders.includes(gender)} onChange={() => toggleFilter(selectedGenders, setSelectedGenders, gender)} />
              {gender === 'F' ? 'Femenino' : 'Masculino'}
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Estado</h3>
        <div className="flex gap-2">
          {STATUSES.map(status => (
            <label key={status} className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-xl border-2 text-[10px] font-black cursor-pointer transition-all ${selectedStatuses.includes(status) ? 'bg-blue-600 border-blue-600 text-white' : 'bg-white border-gray-100 text-gray-400'}`}>
              <input type="checkbox" className="hidden" checked={selectedStatuses.includes(status)} onChange={() => toggleFilter(selectedStatuses, setSelectedStatuses, status)} />
              {status}
            </label>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-[12px] font-black text-[#0a1f3c] uppercase tracking-widest mb-4 border-b border-gray-100 pb-2 italic">Grupos de Campañas</h3>
        <div className="relative mb-4">
          <input type="text" value={campSearch} onChange={(e) => setCampSearch(e.target.value)} placeholder="Filtrar grupos o nombres..." className="w-full text-[10px] pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:ring-2 focus:ring-[#0a1f3c] font-bold" />
          <Search size={14} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>
        
        {/* ✅ Agregado: Mostrar contador de campañas disponibles */}
        {availableCampaigns.length > 0 && (
          <div className="mb-3 px-3 py-2 bg-blue-50 rounded-lg border border-blue-100">
            <p className="text-[9px] font-bold text-blue-700 uppercase">
              {availableCampaigns.length} campaña{availableCampaigns.length !== 1 ? 's' : ''} disponible{availableCampaigns.length !== 1 ? 's' : ''}
            </p>
          </div>
        )}
        
        <div className="space-y-2 pr-2 max-h-[400px] overflow-y-auto custom-scrollbar">
          {filteredGroups.map(group => (
            <div key={group.name} className="border border-gray-50 rounded-xl overflow-hidden">
              {group.isSingle ? (
                <label className="flex items-center gap-3 text-[10px] text-gray-600 hover:bg-gray-50 p-2 rounded-lg cursor-pointer transition-colors bg-white">
                  <input type="checkbox" checked={selectedCampaigns.includes(group.name)} onChange={() => toggleFilter(selectedCampaigns, setSelectedCampaigns, group.name)} className="rounded-md border-gray-200 text-[#0a1f3c] focus:ring-[#0a1f3c]" />
                  <span className="font-bold truncate uppercase">{group.name}</span>
                </label>
              ) : (
                <>
                  <div className="flex items-center justify-between p-2 bg-gray-50/50 hover:bg-gray-50 cursor-pointer transition-all group" onClick={() => toggleGroup(group.name)}>
                    <div className="flex items-center gap-2">
                      <Folder size={14} className="text-blue-500" />
                      <span className="text-[11px] font-black text-[#0a1f3c] uppercase italic group-hover:text-blue-600">{group.name}</span>
                      <span className="text-[9px] bg-gray-200 px-1.5 rounded text-gray-500 font-bold">{group.items.length}</span>
                    </div>
                    <div className="flex items-center gap-2">
                       <input 
                         type="checkbox" 
                         checked={group.items.every(item => selectedCampaigns.includes(item))}
                         onClick={(e) => e.stopPropagation()}
                         onChange={() => toggleFullGroup(group.items)}
                         className="rounded-md border-gray-300 text-[#0a1f3c] focus:ring-[#0a1f3c]"
                       />
                       {expandedGroups.has(group.name) ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </div>
                  </div>
                  
                  {expandedGroups.has(group.name) && (
                    <div className="bg-white p-2 pl-6 space-y-1 animate-in slide-in-from-top-2 duration-200">
                      {group.items.map(item => (
                        <label key={item} className="flex items-center gap-3 text-[10px] text-gray-500 hover:bg-blue-50 p-1.5 rounded-lg cursor-pointer transition-colors">
                          <input type="checkbox" checked={selectedCampaigns.includes(item)} onChange={() => toggleFilter(selectedCampaigns, setSelectedCampaigns, item)} className="rounded-md border-gray-200 text-[#0a1f3c] focus:ring-[#0a1f3c]" />
                          <span className="font-medium truncate uppercase">{item}</span>
                        </label>
                      ))}
                    </div>
                  )}
                </>
              )}
            </div>
          ))}
          
          {filteredGroups.length === 0 && (
            <div className="text-center p-6 bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
              <p className="text-[11px] text-gray-400 font-bold uppercase italic mb-1">Sin resultados</p>
              {availableCampaigns.length === 0 && (
                <p className="text-[9px] text-gray-300 font-medium">
                  Esperando datos de Google Sheets...
                </p>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};