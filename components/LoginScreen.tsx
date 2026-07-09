import React, { useState } from 'react';
import { Lock, Eye, EyeOff, Zap, ShieldCheck, Users, Briefcase, ArrowRight } from 'lucide-react';
import { MobeLogo } from './MobeLogo';
import { QUICK_ACCESS_PROFILES, QuickProfile } from '../mockData';

interface LoginScreenProps {
  onLogin: (dni: string, password: string) => boolean;
}

const roleColors: Record<string, string> = {
  ADMIN: 'from-slate-600 to-slate-800',
  RRHH: 'from-sky-500 to-cyan-700',
  FINANZAS: 'from-cyan-600 to-cyan-800',
  DIRECTOR: 'from-[#0a1f3c] to-[#1f8fcc]',
};

export const LoginScreen: React.FC<LoginScreenProps> = ({ onLogin }) => {
  const [dni, setDni] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [activeProfile, setActiveProfile] = useState<string | null>(null);

  const submit = (d: string, p: string) => {
    const ok = onLogin(d, p);
    if (!ok) setLoginError('Credenciales incorrectas');
  };

  const useProfile = (profile: QuickProfile) => {
    // Copiamos las credenciales a los campos (visible) y accedemos.
    setDni(profile.dni);
    setPassword(profile.password);
    setLoginError('');
    setActiveProfile(profile.dni);
    setTimeout(() => submit(profile.dni, profile.password), 260);
  };

  const ejecutivos = QUICK_ACCESS_PROFILES.filter(p => p.grupo === 'EJECUTIVO');
  const directores = QUICK_ACCESS_PROFILES.filter(p => p.grupo === 'DIRECTOR');

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#061428] via-[#0d3f7a] to-[#1f8fcc] flex items-center justify-center p-4 relative overflow-hidden">
      {/* Fondo decorativo */}
      <div className="absolute inset-0 opacity-50">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#37d0f2]/25 rounded-full blur-3xl"></div>
        <div className="absolute bottom-0 right-0 w-[30rem] h-[30rem] bg-[#0a1f3c]/60 rounded-full blur-3xl"></div>
        <div className="absolute top-1/3 right-1/4 w-72 h-72 bg-[#5fc9ef]/15 rounded-full blur-3xl"></div>
      </div>

      <div className="relative grid lg:grid-cols-[1fr_1.1fr] gap-6 w-full max-w-5xl animate-fade-in">
        {/* Panel de credenciales */}
        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
          <div className="bg-gradient-to-br from-[#0a1f3c] to-[#061428] p-8 flex flex-col items-center">
            <MobeLogo size={56} variant="light" withWordmark withTagline />
            <p className="text-[#5fc9ef] text-[10px] font-bold uppercase tracking-[0.3em] mt-4">People &amp; Payroll Analytics</p>
          </div>

          <form
            onSubmit={(e) => { e.preventDefault(); submit(dni, password); }}
            className="p-8 space-y-5 flex-1 flex flex-col justify-center"
          >
            <div className="flex items-center gap-2 text-[#0a1f3c]">
              <Lock size={16} />
              <span className="text-xs font-black uppercase tracking-widest">Ingreso seguro</span>
            </div>
            <input
              type="text"
              value={dni}
              onChange={(e) => setDni(e.target.value)}
              className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl outline-none focus:border-[#1f8fcc] transition-colors"
              placeholder="Usuario"
              required
            />
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 border-2 border-gray-100 rounded-xl outline-none focus:border-[#1f8fcc] pr-12 transition-colors"
                placeholder="Contraseña"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#0a1f3c] transition-colors"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
            {loginError && <p className="text-red-500 text-xs font-bold text-center uppercase">{loginError}</p>}
            <button type="submit" className="w-full py-4 rounded-xl font-black bg-gradient-to-r from-[#0a1f3c] to-[#1f8fcc] text-white uppercase tracking-widest hover:shadow-lg hover:shadow-sky-500/30 transition-all italic flex items-center justify-center gap-2">
              Entrar <ArrowRight size={16} />
            </button>
            <p className="text-[9px] text-gray-300 text-center uppercase tracking-widest">Demo comercial · Datos 100% ficticios</p>
          </form>
        </div>

        {/* Bloque de acceso rápido */}
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-6 shadow-2xl">
          <div className="flex items-center gap-2 mb-1">
            <Zap size={16} className="text-[#5fc9ef]" />
            <h2 className="text-white font-black uppercase tracking-widest text-sm">Acceso rápido a perfiles</h2>
          </div>
          <p className="text-white/50 text-[11px] mb-5">Elige un perfil: sus credenciales se copian al formulario y se inicia sesión automáticamente.</p>

          <div className="mb-5">
            <div className="flex items-center gap-2 text-[#5fc9ef] mb-2">
              <ShieldCheck size={13} />
              <span className="text-[10px] font-black uppercase tracking-widest">Acceso ejecutivo · visión global</span>
            </div>
            <div className="grid gap-2">
              {ejecutivos.map(p => (
                <ProfileCard key={p.dni} p={p} active={activeProfile === p.dni} onClick={() => useProfile(p)} />
              ))}
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 text-[#5fc9ef] mb-2">
              <Users size={13} />
              <span className="text-[10px] font-black uppercase tracking-widest">Directores de área · visión acotada</span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {directores.map(p => (
                <ProfileCard key={p.dni} p={p} active={activeProfile === p.dni} onClick={() => useProfile(p)} compact />
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const ProfileCard: React.FC<{ p: QuickProfile; active: boolean; onClick: () => void; compact?: boolean }> = ({ p, active, onClick, compact }) => {
  const initials = p.nombre.split(' ').slice(0, 2).map(w => w[0]).join('');
  return (
    <button
      onClick={onClick}
      className={`group flex items-center gap-3 w-full text-left rounded-xl p-3 border transition-all duration-200 ${
        active
          ? 'bg-[#1f8fcc]/20 border-[#1f8fcc] scale-[0.98]'
          : 'bg-white/5 border-white/10 hover:bg-white/10 hover:border-[#1f8fcc]/50 hover:-translate-y-0.5'
      }`}
    >
      <div className={`shrink-0 w-9 h-9 rounded-lg bg-gradient-to-br ${roleColors[p.role]} flex items-center justify-center text-white font-black text-xs`}>
        {compact ? initials : <Briefcase size={16} />}
      </div>
      <div className="min-w-0 flex-1">
        <p className="text-white font-bold text-[12px] truncate">{p.nombre}</p>
        <p className="text-white/45 text-[10px] truncate">{p.cargo}</p>
      </div>
      <ArrowRight size={14} className="text-white/20 group-hover:text-[#5fc9ef] transition-colors shrink-0" />
    </button>
  );
};
