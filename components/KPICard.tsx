import React from 'react';

interface KPICardProps {
  label: string;
  value: string | number;
  onClick?: () => void;
}

export const KPICard: React.FC<KPICardProps> = ({ label, value, onClick }) => {
  return (
    <div
      className={`bg-white p-3 rounded-lg border border-gray-300 shadow-[0_4px_10px_rgba(0,0,0,0.1)] flex flex-col items-center justify-between min-h-[110px] w-full ${onClick ? 'cursor-pointer hover:shadow-lg hover:border-blue-400 transition-all' : ''}`}
      onClick={onClick}
      title={onClick ? 'Clic para ver evolutivo mes a mes' : undefined}
    >
      <p className="text-[11px] font-semibold text-[#0a1f3c] text-center mb-4 leading-tight">{label}</p>
      <p className="text-[38px] font-bold text-[#0a1f3c] leading-none mb-2">{value}</p>
      {onClick && <span className="text-[8px] text-blue-400 font-bold uppercase tracking-widest">Ver evolutivo →</span>}
    </div>
  );
};