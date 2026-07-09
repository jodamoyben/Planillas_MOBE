import React from 'react';

interface MobeLogoProps {
  /** Alto en px del isotipo (la marca gráfica). */
  size?: number;
  /** 'light' para fondos oscuros (texto blanco), 'dark' para fondos claros (texto navy). */
  variant?: 'light' | 'dark';
  /** Muestra el wordmark "MOBE / INTELLIGENCE" junto a la marca. */
  withWordmark?: boolean;
  /** Muestra la bajada "DATA · INSIGHT · IMPACT". */
  withTagline?: boolean;
  className?: string;
}

/**
 * Identidad MOBE Intelligence — reconstrucción vectorial del logotipo oficial:
 * barras ascendentes + flecha, wordmark "MOBE" (con la E de barras) e "INTELLIGENCE".
 * SVG autocontenido (sin assets externos) y theme-aware: alterna colores según el fondo.
 */
export const MobeLogo: React.FC<MobeLogoProps> = ({
  size = 40,
  variant = 'dark',
  withWordmark = false,
  withTagline = false,
  className = '',
}) => {
  const isLight = variant === 'light';
  const wordFill = isLight ? '#ffffff' : '#0a1f3c';
  const arrowFill = isLight ? '#ffffff' : '#0a1f3c';
  const intel = isLight ? '#3fc3ef' : '#1c6fb0';
  const tagline = isLight ? 'rgba(255,255,255,0.72)' : '#5b6b82';
  const gid = React.useId().replace(/:/g, '');

  // Escala del wordmark relativa al tamaño de la marca.
  const mobeSize = Math.round(size * 0.66);
  const intelSize = Math.max(7, Math.round(size * 0.19));
  const barH = Math.max(2, Math.round(mobeSize * 0.16));
  const barW = Math.round(mobeSize * 0.52);

  const Mark = (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-label="MOBE Intelligence" role="img">
      <defs>
        <linearGradient id={`mobeBars-${gid}`} x1="8" y1="54" x2="48" y2="8" gradientUnits="userSpaceOnUse">
          <stop stopColor="#1f8fcc" />
          <stop offset="1" stopColor="#37d0f2" />
        </linearGradient>
      </defs>
      {/* Barra corta izquierda */}
      <rect x="6" y="34" width="11" height="18" rx="1.5" fill={`url(#mobeBars-${gid})`} opacity="0.85" />
      {/* Barra alta con pico (bandera / gráfico ascendente) */}
      <path d="M22 52 V20 L30 8 L34 14 V52 Z" fill={`url(#mobeBars-${gid})`} />
      {/* Flecha ascendente superpuesta */}
      <path
        d="M40 52 V28 H34 L44.5 15 L55 28 H49 V52 Z"
        fill={arrowFill}
        stroke={isLight ? '#0a1f3c' : '#ffffff'}
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );

  if (!withWordmark) {
    return <div className={`inline-flex items-center ${className}`}>{Mark}</div>;
  }

  // "E" de barras (tres barras horizontales que se desvanecen), como en el logo oficial.
  const BarE = (
    <span className="inline-flex flex-col justify-between" style={{ height: mobeSize * 0.62, marginLeft: mobeSize * 0.1 }}>
      <span style={{ width: barW, height: barH, background: wordFill, borderRadius: 1 }} />
      <span style={{ width: barW * 0.82, height: barH, background: intel, borderRadius: 1 }} />
      <span style={{ width: barW, height: barH, background: wordFill, borderRadius: 1 }} />
    </span>
  );

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      {Mark}
      <div className="flex flex-col leading-none">
        <span className="inline-flex items-center" style={{ height: mobeSize }}>
          <span
            style={{
              color: wordFill,
              fontSize: mobeSize,
              fontWeight: 900,
              letterSpacing: '0.02em',
              lineHeight: 1,
            }}
          >
            MOB
          </span>
          {BarE}
        </span>
        <span
          style={{
            color: intel,
            fontSize: intelSize,
            fontWeight: 800,
            letterSpacing: '0.34em',
            marginTop: size * 0.06,
          }}
        >
          INTELLIGENCE
        </span>
        {withTagline && (
          <span
            style={{
              color: tagline,
              fontSize: Math.max(6, intelSize * 0.7),
              fontWeight: 700,
              letterSpacing: '0.18em',
              marginTop: size * 0.05,
            }}
          >
            DATA · INSIGHT · IMPACT
          </span>
        )}
      </div>
    </div>
  );
};
