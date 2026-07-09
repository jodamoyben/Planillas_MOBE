import React, { useState, useEffect, useMemo } from 'react';
import { Sidebar } from './components/Sidebar';
import { FilterPanel } from './components/FilterPanel';
import { GeneralesDashboard } from './components/GeneralesDashboard';
import { CostosDashboard } from './components/CostosDashboard';
import { AiInsightsDashboard } from './components/AiInsightsDashboard';
import { InsightsPlanillaDashboard } from './components/InsightsPlanillaDashboard';
import { IngresoCostosDashboard } from './components/IngresoCostosDashboard';
import { DetallePlanillaDashboard } from './components/DetallePlanillaDashboard';
import { DetalleCostosDashboard } from './components/DetalleCostosDashboard';
import { AbsentismoDashboard } from './components/AbsentismoDashboard';
import { RequirementsDashboard } from './components/RequirementsDashboard';
import { UserManagement } from './components/UserManagement';
import { DirectorsDashboard } from './components/DirectorsDashboard';
import { LiquidacionesDashboard } from './components/LiquidacionesDashboard';
import { ColaboradoresSaludDashboard } from './components/ColaboradoresSaludDashboard';
import { MobeLogo } from './components/MobeLogo';
import { LoginScreen } from './components/LoginScreen';
import { TabType, Employee, User, Settlement } from './types';
import { INITIAL_USERS, CAMPAIGNS, hasFullAccess, getAllowedTabs, COMPANY_NAME } from './mockData';
import { generateDataset, HEALTH_DIRECTOR, HEALTH_EXTRA_DNIS } from './data/mobeDataset';
import {
  AlertTriangle, SlidersHorizontal, LogOut, Sparkles
} from 'lucide-react';

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('DEMOGRAFÍA');
  const [isLoaded, setIsLoaded] = useState(false);
  const [data, setData] = useState<Employee[]>([]);
  const [dataQuincena, setDataQuincena] = useState<Employee[]>([]);
  const [isQuincenaMode, setIsQuincenaMode] = useState(false);
  const [configDates, setConfigDates] = useState({ cerradoCurrent: '', cerradoPrev: '', quincenaCurrent: '' });
  const [ingresosData, setIngresosData] = useState<any[]>([]);
  const [headersP, setHeadersP] = useState<string[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [users, setUsers] = useState<User[]>(INITIAL_USERS);

  const [authUser, setAuthUser] = useState<User | null>(null);

  // FILTROS GLOBALES
  const [selectedDirectors, setSelectedDirectors] = useState<string[]>([]);
  const [selectedMonths, setSelectedMonths] = useState<string[]>([]);
  const [selectedYears, setSelectedYears] = useState<string[]>([]);
  const [selectedCampaigns, setSelectedCampaigns] = useState<string[]>([]);
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>([]);
  const [selectedGenders, setSelectedGenders] = useState<string[]>([]);
  const [selectedPlanillas, setSelectedPlanillas] = useState<string[]>([]);
  const [selectedRegimens, setSelectedRegimens] = useState<string[]>([]);

  // FILTROS INDEPENDIENTES PARA LIQUIDACIONES
  const [liqSelectedDirectors, setLiqSelectedDirectors] = useState<string[]>([]);
  const [liqSelectedMonths, setLiqSelectedMonths] = useState<string[]>([]);
  const [liqSelectedYears, setLiqSelectedYears] = useState<string[]>([]);
  const [liqSelectedCampaigns, setLiqSelectedCampaigns] = useState<string[]>([]);
  const [liqSelectedStatuses, setLiqSelectedStatuses] = useState<string[]>([]);
  const [liqSelectedGenders, setLiqSelectedGenders] = useState<string[]>([]);
  const [liqSelectedPlanillas, setLiqSelectedPlanillas] = useState<string[]>([]);
  const [liqSelectedRegimens, setLiqSelectedRegimens] = useState<string[]>([]);

  const fullAccess = useMemo(() => hasFullAccess(authUser), [authUser]);
  const allowedTabs = useMemo(() => getAllowedTabs(authUser), [authUser]);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [activeTab, isLoaded]);

  // Carga del dataset ficticio embebido (simula sincronización enterprise).
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const ds = generateDataset();
        setData(ds.employees);
        setDataQuincena(ds.quincena.sort((a, b) => b.costoMesActual - a.costoMesActual));
        setSettlements(ds.settlements);
        setIngresosData(ds.ingresos);
        setHeadersP(ds.headersP);
        setConfigDates(ds.configDates);

        const [m, y] = ds.configDates.cerradoCurrent.split(' ');
        if (m && y) {
          setSelectedMonths([m]); setSelectedYears([y]);
          setLiqSelectedMonths([m]); setLiqSelectedYears([y]);
        }

        // Alimenta el catálogo global de campañas.
        const allCampaigns = Array.from(new Set(ds.employees.map(e => e.campaña))).sort();
        CAMPAIGNS.length = 0;
        CAMPAIGNS.push(...allCampaigns);

        setIsLoaded(true);
      } catch (err: any) {
        console.error('Dataset error:', err);
        setError(`No se pudo inicializar el dataset demostrativo. ${err.message || String(err)}`);
        setIsLoaded(true);
      }
    }, 850);
    return () => clearTimeout(timer);
  }, []);

  const { baseDataFiltered, baseSettlementsFiltered } = useMemo(() => {
    if (!authUser) return { baseDataFiltered: [], baseSettlementsFiltered: [] };

    const activeDataSource = isQuincenaMode ? dataQuincena : data;

    if (fullAccess) return { baseDataFiltered: activeDataSource, baseSettlementsFiltered: settlements };

    // Rol DIRECTOR: acotado a su propia dirección.
    const directorName = authUser.nombre.toUpperCase();
    const isHealthOwner = directorName === HEALTH_DIRECTOR;

    const restrictedEmployees = activeDataSource.filter(e => {
      if (e.director === directorName) return true;
      // El dueño del programa de bienestar también monitorea DNIs de otras direcciones.
      if (isHealthOwner && HEALTH_EXTRA_DNIS.includes((e.id || '').toString())) return true;
      return false;
    });

    const allowedGerencias = new Set(restrictedEmployees.map(e => e.gerencia));
    const restrictedSettlements = settlements.filter(s => allowedGerencias.has(s.gerencia));

    return { baseDataFiltered: restrictedEmployees, baseSettlementsFiltered: restrictedSettlements };
  }, [data, dataQuincena, isQuincenaMode, settlements, authUser, fullAccess]);

  const comparisonData = useMemo(() => {
    return baseDataFiltered.filter(emp => {
      const matchDir = selectedDirectors.length === 0 || selectedDirectors.includes(emp.director);
      const matchYear = selectedYears.length === 0 || selectedYears.includes(emp.año);
      const matchCamp = selectedCampaigns.length === 0 || selectedCampaigns.includes(emp.campaña);
      const matchStatus = selectedStatuses.length === 0 || selectedStatuses.includes(emp.estado);
      const matchGender = selectedGenders.length === 0 || selectedGenders.includes(emp.genero);
      const matchPlanilla = selectedPlanillas.length === 0 || selectedPlanillas.includes(emp.planilla);
      const rowReg = emp.regimen || 'SIN RÉGIMEN';
      const matchRegimen = selectedRegimens.length === 0 || selectedRegimens.includes(rowReg);
      return matchDir && matchYear && matchCamp && matchStatus && matchGender && matchPlanilla && matchRegimen;
    });
  }, [baseDataFiltered, selectedDirectors, selectedYears, selectedCampaigns, selectedStatuses, selectedGenders, selectedPlanillas, selectedRegimens]);

  const filteredData = useMemo(() => {
    return comparisonData.filter(emp => selectedMonths.length === 0 || selectedMonths.includes(emp.mes));
  }, [comparisonData, selectedMonths]);

  const filteredSettlements = useMemo(() => {
    const gerenciasOfSelectedDirs = new Set(
      baseDataFiltered
        .filter(e => liqSelectedDirectors.length === 0 || liqSelectedDirectors.includes(e.director))
        .map(e => e.gerencia)
    );

    return baseSettlementsFiltered.filter(s => {
      const matchMonth = liqSelectedMonths.length === 0 || liqSelectedMonths.includes(s.mes);
      const matchYear = liqSelectedYears.length === 0 || liqSelectedYears.includes(s.año);
      const matchCamp = liqSelectedCampaigns.length === 0 || liqSelectedCampaigns.includes(s.campaña);
      const matchStatus = liqSelectedStatuses.length === 0 || liqSelectedStatuses.includes(s.estado);
      const matchDir = liqSelectedDirectors.length === 0 || gerenciasOfSelectedDirs.has(s.gerencia);
      return matchMonth && matchYear && matchCamp && matchDir && matchStatus;
    });
  }, [baseSettlementsFiltered, baseDataFiltered, liqSelectedDirectors, liqSelectedMonths, liqSelectedYears, liqSelectedCampaigns, liqSelectedStatuses]);

  if (!isLoaded) {
    return (
      <div className="min-h-screen bg-[#0a1f3c] flex items-center justify-center p-4">
        <div className="flex flex-col items-center justify-center animate-fade-in">
          <MobeLogo size={64} variant="light" withWordmark withTagline />
          <div className="mt-8 w-12 h-12 border-4 border-[#1f8fcc]/30 border-t-[#1f8fcc] rounded-full animate-spin"></div>
          <p className="mt-6 text-white/80 font-black uppercase text-[11px] tracking-[0.35em] animate-pulse">Inicializando MOBE Intelligence…</p>
          <p className="mt-2 text-white/40 text-[10px] tracking-widest uppercase">Sincronizando data corporativa</p>
        </div>
      </div>
    );
  }

  const doLogin = (dni: string, password: string): boolean => {
    const user = users.find(u => u.dni.toLowerCase() === dni.toLowerCase() && u.password === password);
    if (!user) return false;

    setAuthUser(user);

    const tabs = getAllowedTabs(user);
    setActiveTab(tabs[0] || 'DEMOGRAFÍA');

    if (!hasFullAccess(user)) {
      const name = user.nombre.toUpperCase();
      setSelectedDirectors([name]);
      setLiqSelectedDirectors([name]);
    } else {
      setSelectedDirectors([]);
      setLiqSelectedDirectors([]);
    }

    if (configDates.cerradoCurrent) {
      const [m, y] = configDates.cerradoCurrent.split(' ');
      if (m && y) {
        setSelectedMonths([m]); setSelectedYears([y]);
        setLiqSelectedMonths([m]); setLiqSelectedYears([y]);
      }
    }
    return true;
  };

  if (!authUser) {
    return <LoginScreen onLogin={doLogin} />;
  }

  const handleToggleQuincenaMode = () => {
    const newVal = !isQuincenaMode;
    setIsQuincenaMode(newVal);
    if (newVal && configDates.quincenaCurrent) {
      const [m, y] = configDates.quincenaCurrent.split(' ');
      if (m && y) { setSelectedMonths([m]); setSelectedYears([y]); }
    } else if (!newVal && configDates.cerradoCurrent) {
      const [m, y] = configDates.cerradoCurrent.split(' ');
      if (m && y) { setSelectedMonths([m]); setSelectedYears([y]); }
    }
  };

  const renderContent = () => {
    if (!allowedTabs.includes(activeTab) && activeTab !== 'USUARIOS' && activeTab !== 'REQUISITOS') {
      return (
        <div className="p-16 text-center">
          <div className="inline-flex flex-col items-center gap-4 bg-white rounded-3xl border border-gray-100 shadow-sm px-12 py-10">
            <AlertTriangle className="text-[#1f8fcc]" size={40} />
            <p className="text-[#0a1f3c] font-black uppercase italic tracking-widest">Acceso restringido</p>
            <p className="text-gray-400 text-xs max-w-xs">Tu perfil <b>{authUser?.cargo || authUser?.role}</b> no tiene habilitado este módulo.</p>
          </div>
        </div>
      );
    }
    switch (activeTab) {
      case 'DEMOGRAFÍA': return <GeneralesDashboard data={filteredData} allData={baseDataFiltered} />;
      case 'AI INSIGHTS': return (
        <AiInsightsDashboard
          data={filteredData}
          allData={baseDataFiltered}
          settlements={filteredSettlements}
          selectedMonths={selectedMonths}
          selectedYears={selectedYears}
          role={authUser.role}
        />
      );
      case 'COSTOS': return (
        <CostosDashboard
          data={filteredData}
          allData={baseDataFiltered}
          selectedMonths={selectedMonths}
          selectedYears={selectedYears}
          selectedDirectors={selectedDirectors}
          selectedCampaigns={selectedCampaigns}
          selectedStatuses={selectedStatuses}
          isSubGerenteView={false}
        />
      );
      case 'INSIGHTS PLANILLA': return (
        <InsightsPlanillaDashboard
          allData={baseDataFiltered}
          selectedMonths={selectedMonths}
          selectedYears={selectedYears}
          selectedDirectors={selectedDirectors}
          selectedCampaigns={selectedCampaigns}
          selectedStatuses={selectedStatuses}
          headersP={headersP}
        />
      );
      case 'VAR. DE PLANILLA Y DRIVER DE FAC.': return (
        <IngresoCostosDashboard
          data={filteredData}
          allData={baseDataFiltered}
          ingresosData={ingresosData}
          selectedMonths={selectedMonths}
          selectedYears={selectedYears}
          selectedDirectors={selectedDirectors}
          selectedCampaigns={selectedCampaigns}
          selectedStatuses={selectedStatuses}
        />
      );
      case 'DETALLE DE PLANILLA':
        return (
          <DetallePlanillaDashboard
            data={filteredData}
            allData={baseDataFiltered}
            selectedMonths={selectedMonths}
            selectedYears={selectedYears}
            selectedDirectors={selectedDirectors}
            selectedCampaigns={selectedCampaigns}
            selectedStatuses={selectedStatuses}
            headersP={headersP}
            isSubGerenteView={false}
          />
        );
      case 'ESTRUCTURA SALARIAL':
        return (
          <DetalleCostosDashboard
            data={filteredData}
            allData={baseDataFiltered}
            selectedMonths={selectedMonths}
            selectedYears={selectedYears}
            selectedDirectors={selectedDirectors}
            selectedCampaigns={selectedCampaigns}
            selectedStatuses={selectedStatuses}
          />
        );
      case 'DIRECTORES': return <DirectorsDashboard data={filteredData} allData={baseDataFiltered} selectedMonths={selectedMonths} isSubGerenteView={false} />;
      case 'LIQUIDACIONES': return <LiquidacionesDashboard data={filteredSettlements} />;
      case 'ABSENTISMO Y ROTACION': return <AbsentismoDashboard data={filteredData} isSubGerenteView={false} />;
      case 'USUARIOS': return <UserManagement users={users} onUpdateUsers={setUsers} />;
      case 'REQUISITOS': return <RequirementsDashboard data={data} settlements={settlements} />;
      case 'COLABORADORES SALUD': return <ColaboradoresSaludDashboard data={filteredData} allData={baseDataFiltered} />;
      default: return <div className="p-10 text-center text-gray-400 font-bold uppercase italic tracking-widest">Módulo en Desarrollo</div>;
    }
  };

  const isLiqTab = activeTab === 'LIQUIDACIONES';
  const roleBadge: Record<string, string> = {
    ADMIN: 'ADMINISTRADOR', RRHH: 'GESTIÓN HUMANA', FINANZAS: 'FINANZAS', DIRECTOR: 'DIRECCIÓN',
  };

  return (
    <div className="min-h-screen bg-[#f3f4f6] flex relative">

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onShowAdmin={() => setActiveTab('USUARIOS')}
        isAdmin={authUser?.role === 'ADMIN'}
        authUser={authUser}
        allowedTabs={allowedTabs}
      />

      <div className="fixed top-1/2 right-0 -translate-y-1/2 z-[130]">
        <button
          onClick={() => setIsFilterOpen(!isFilterOpen)}
          className={`flex flex-col items-center justify-center w-12 h-32 rounded-l-2xl shadow-2xl transition-all duration-300 transform ${
            isFilterOpen ? 'translate-x-full opacity-0' : 'bg-[#0a1f3c] text-white hover:bg-[#1f8fcc] border-l border-t border-b border-white/20'
          }`}
          title="Filtros"
        >
          <SlidersHorizontal size={20} className="mb-2" />
          <span className="text-[9px] font-black uppercase italic tracking-[0.2em]" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>FILTROS</span>
        </button>
      </div>

      <main className={`flex-1 ml-16 min-h-screen transition-all duration-300 ${isFilterOpen ? 'mr-80' : 'mr-0'}`} style={{ minWidth: 0 }}>
        <header className="bg-gradient-to-r from-[#0a1f3c] to-[#061428] px-10 py-4 flex items-center justify-between shadow-lg sticky top-0 z-40">
          <div className="flex items-center gap-5 text-white">
            <MobeLogo size={30} variant="light" withWordmark />
            <div className="h-7 w-px bg-white/15"></div>
            <div className="flex flex-col leading-tight">
              <span className="text-[10px] font-black opacity-90 uppercase tracking-wide">{authUser?.nombre}</span>
              <span className="text-[9px] text-[#5fc9ef] font-bold uppercase tracking-widest">{authUser?.cargo || roleBadge[authUser.role]}</span>
            </div>
            <div className="bg-[#1f8fcc]/15 text-[#5fc9ef] border border-[#1f8fcc]/40 px-3 py-1 rounded-full font-black text-[9px] tracking-widest ml-1 whitespace-nowrap uppercase">
              {roleBadge[authUser.role] || authUser.role}
            </div>
          </div>
          <div className="flex items-center gap-6">
            {!isLiqTab && selectedMonths.length === 1 && selectedYears.length === 1 && (
              <div className="flex items-center gap-2 mr-2">
                <button
                  onClick={handleToggleQuincenaMode}
                  className={`px-3 py-1.5 rounded-lg border text-[10px] font-black uppercase tracking-wider transition-all shadow-sm ${
                    isQuincenaMode
                      ? 'bg-gradient-to-br from-sky-500 to-sky-700 text-white border-sky-400'
                      : 'bg-white/10 text-white/50 border-white/20 hover:bg-white/20 hover:text-white'
                  }`}
                >
                  Comparativa Quincenal
                </button>
                <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 text-white font-black text-xs uppercase tracking-wider">
                  {selectedMonths[0]} {selectedYears[0]}
                </div>
              </div>
            )}
            {isLiqTab && liqSelectedMonths.length === 1 && liqSelectedYears.length === 1 && (
              <div className="bg-white/10 px-4 py-2 rounded-xl border border-white/20 text-white font-black text-xs uppercase tracking-wider mr-2">
                {liqSelectedMonths[0]} {liqSelectedYears[0]}
              </div>
            )}
            <button onClick={() => setAuthUser(null)} className="flex items-center gap-2 text-white/50 hover:text-white text-[11px] font-black uppercase tracking-widest transition-all">
              <LogOut size={14} /> Salir
            </button>
          </div>
        </header>

        <div className="p-10 animate-fade-in" key={activeTab}>
          {error && <div className="bg-red-50 p-6 rounded-2xl mb-8 text-red-800 font-bold flex items-center gap-4 border-2 border-red-100"><AlertTriangle /> {error}</div>}
          {renderContent()}
        </div>
      </main>

      <div className={`fixed top-0 right-0 h-screen w-80 bg-white shadow-2xl z-[120] transform transition-transform duration-300 ease-in-out ${isFilterOpen ? 'translate-x-0' : 'translate-x-full'}`}>
        <div className="p-6 h-full flex flex-col relative">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-black text-[#0a1f3c] uppercase italic tracking-tighter">
              {isLiqTab ? 'Filtros Liquidaciones' : 'Filtros Globales'}
            </h2>
            <button onClick={() => setIsFilterOpen(false)} className="text-gray-400 hover:text-[#1f8fcc] p-2 font-black text-[10px] uppercase">Cerrar</button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar pr-2 min-h-0">
            <FilterPanel
              selectedDirectors={isLiqTab ? liqSelectedDirectors : selectedDirectors}
              setSelectedDirectors={isLiqTab ? setLiqSelectedDirectors : setSelectedDirectors}
              selectedMonths={isLiqTab ? liqSelectedMonths : selectedMonths}
              setSelectedMonths={isLiqTab ? setLiqSelectedMonths : setSelectedMonths}
              selectedYears={isLiqTab ? liqSelectedYears : selectedYears}
              setSelectedYears={isLiqTab ? setLiqSelectedYears : setSelectedYears}
              selectedCampaigns={isLiqTab ? liqSelectedCampaigns : selectedCampaigns}
              setSelectedCampaigns={isLiqTab ? setLiqSelectedCampaigns : setSelectedCampaigns}
              selectedStatuses={isLiqTab ? liqSelectedStatuses : selectedStatuses}
              setSelectedStatuses={isLiqTab ? setLiqSelectedStatuses : setSelectedStatuses}
              selectedGenders={isLiqTab ? liqSelectedGenders : selectedGenders}
              setSelectedGenders={isLiqTab ? setLiqSelectedGenders : setSelectedGenders}
              selectedPlanillas={isLiqTab ? liqSelectedPlanillas : selectedPlanillas}
              setSelectedPlanillas={isLiqTab ? setLiqSelectedPlanillas : setSelectedPlanillas}
              selectedRegimens={isLiqTab ? liqSelectedRegimens : selectedRegimens}
              setSelectedRegimens={isLiqTab ? setLiqSelectedRegimens : setSelectedRegimens}
              lockDirector={!fullAccess}
              data={baseDataFiltered}
              settlements={baseSettlementsFiltered}
            />
          </div>
          {isLiqTab && (
            <div className="mt-4 p-3 bg-sky-50 rounded-xl">
              <p className="text-[9px] font-bold text-sky-700 uppercase italic">
                Nota: Estos filtros solo afectan al dashboard de Liquidaciones.
              </p>
            </div>
          )}
        </div>
      </div>

      {isFilterOpen && <div onClick={() => setIsFilterOpen(false)} className="fixed inset-0 bg-black/5 z-[110]"></div>}
    </div>
  );
};

export default App;
