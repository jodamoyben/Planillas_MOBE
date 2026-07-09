import React, { useState } from 'react';
import { TabType, User } from '../types';
import { Menu, Info, ShieldAlert, X } from 'lucide-react';
import { MobeLogo } from './MobeLogo';

interface SidebarProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  onShowAdmin: () => void;
  isAdmin: boolean;
  authUser: User | null;
  allowedTabs: TabType[];
}

export const Sidebar: React.FC<SidebarProps> = ({ activeTab, setActiveTab, isAdmin, allowedTabs }) => {
  const [isOpen, setIsOpen] = useState(true);
  const [showInfoModal, setShowInfoModal] = useState(false);

  const navItems = allowedTabs;

  return (
    <>
      <div className={`fixed left-0 top-0 h-screen bg-gradient-to-b from-[#0a1f3c] to-[#061428] text-white flex transition-all duration-300 z-[100] shadow-2xl ${isOpen ? 'w-16' : 'w-0 overflow-hidden'}`}>
        <div className="flex flex-col h-full w-full relative">
          <button
            onClick={() => setIsOpen(!isOpen)}
            className="p-3 hover:bg-white/10 flex items-center justify-center transition-colors border-b border-white/10"
            title="MOBE Intelligence"
          >
            <MobeLogo size={30} variant="light" />
          </button>

          <div className="flex-1 flex flex-col justify-start overflow-y-auto no-scrollbar pt-2">
            {navItems.map((item) => (
              <button
                key={item}
                onClick={() => setActiveTab(item)}
                className={`relative py-7 px-2 flex items-center justify-center transition-all duration-200 group border-r-4 ${
                  activeTab === item
                    ? 'bg-white text-[#0a1f3c] border-[#1f8fcc]'
                    : 'text-gray-300 border-transparent hover:bg-white/5'
                }`}
              >
                <span
                  className="whitespace-nowrap text-[10px] font-black tracking-[0.2em]"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  {item}
                </span>
              </button>
            ))}

            <div className="mt-auto flex flex-col items-center gap-2 pb-6">
              {isAdmin && (
                <button
                  onClick={() => setActiveTab('USUARIOS')}
                  className={`p-4 transition-all rounded-xl mb-2 border-2 border-dashed ${
                    activeTab === 'USUARIOS' ? 'bg-[#5fc9ef] text-[#0a1f3c] border-[#5fc9ef]' : 'text-[#5fc9ef] border-[#5fc9ef]/30 hover:bg-[#5fc9ef]/10'
                  }`}
                  title="Gestión de Accesos"
                >
                  <ShieldAlert size={22} />
                </button>
              )}

              <button
                onClick={() => setShowInfoModal(true)}
                className="p-4 flex items-center justify-center transition-all hover:bg-white/10"
                title="Acerca del demo"
              >
                <Info size={20} />
              </button>
            </div>
          </div>
        </div>

        {!isOpen && (
          <button
            onClick={() => setIsOpen(true)}
            className="fixed left-4 top-4 z-50 p-3 bg-[#0a1f3c] text-white rounded-full shadow-lg hover:bg-[#1f8fcc] transition-all"
          >
            <Menu size={20} />
          </button>
        )}
      </div>

      {showInfoModal && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden animate-fade-in-up">
            <div className="bg-gradient-to-r from-[#0a1f3c] to-[#061428] p-4 flex justify-between items-center text-white">
              <div className="flex items-center gap-3">
                <MobeLogo size={26} variant="light" />
                <h3 className="font-black italic tracking-widest uppercase text-sm">Acerca del demo</h3>
              </div>
              <button onClick={() => setShowInfoModal(false)} className="hover:bg-white/20 p-1 rounded transition-colors">
                <X size={18} />
              </button>
            </div>
            <div className="p-6 text-sm text-gray-700 leading-relaxed space-y-3">
              <p>
                <b>MOBE Intelligence</b> es la plataforma de analítica de personas y planilla de
                <b> MOBE Services Group</b>. Esta es una versión demostrativa.
              </p>
              <p className="text-gray-500">
                Toda la información —colaboradores, clientes, costos y liquidaciones— es
                <b> 100% ficticia</b> y generada de forma sintética. Cualquier parecido con
                personas o empresas reales es pura coincidencia.
              </p>
            </div>
            <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setShowInfoModal(false)}
                className="px-6 py-2 bg-[#0a1f3c] text-white rounded-lg font-bold text-xs hover:bg-[#1f8fcc] transition-colors"
              >
                Cerrar
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
