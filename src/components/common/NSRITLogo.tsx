import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  variant?: 'light' | 'dark' | 'color';
  showSubtitle?: boolean;
}

export const NSRITLogo: React.FC<LogoProps> = ({
  size = 'md',
  variant = 'color',
  showSubtitle = true,
}) => {
  const iconSizes = {
    sm: 'w-8 h-8',
    md: 'w-10 h-10',
    lg: 'w-12 h-12',
    xl: 'w-16 h-16',
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-2xl',
  };

  const isLight = variant === 'light';

  return (
    <div className="flex items-center gap-3 select-none">
      {/* NSRIT Emblem Crest */}
      <div
        className={`${iconSizes[size]} relative flex items-center justify-center rounded-xl bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 border border-blue-400/30 shadow-md shadow-blue-950/20 text-white shrink-0 overflow-hidden group`}
      >
        {/* Subtle decorative inner ring */}
        <div className="absolute inset-0.5 rounded-[10px] border border-amber-400/40 pointer-events-none" />
        
        {/* Crest glyph */}
        <svg
          viewBox="0 0 48 48"
          className="w-3/4 h-3/4 text-amber-400 drop-shadow"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Shield Outline */}
          <path
            d="M24 4L7 11V23C7 33.5 14.3 43.2 24 46C33.7 43.2 41 33.5 41 23V11L24 4Z"
            fill="currentColor"
            fillOpacity="0.15"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Torch / Flame & Book of Knowledge */}
          <path
            d="M24 13V24M24 13C24 13 21 16 21 18C21 19.6569 22.3431 21 24 21C25.6569 21 27 19.6569 27 18C27 16 24 13 24 13Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Open Book */}
          <path
            d="M14 27C17 26 21 26 24 28C27 26 31 26 34 27V36C31 35 27 35 24 37C21 35 17 35 14 36V27Z"
            fill="currentColor"
            fillOpacity="0.4"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M24 28V37" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>

        {/* Small Golden Star Accent */}
        <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
      </div>

      {/* Brand Typography */}
      <div className="flex flex-col">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-black tracking-tight font-display ${textSizes[size]} ${
              isLight ? 'text-white' : 'text-slate-900'
            }`}
          >
            NSRIT
          </span>
          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase bg-blue-600/15 text-blue-600 border border-blue-600/20">
            EMS
          </span>
        </div>
        {showSubtitle && (
          <span
            className={`text-[11px] font-medium tracking-tight leading-tight ${
              isLight ? 'text-slate-300' : 'text-slate-500'
            }`}
          >
            Examination Management System
          </span>
        )}
      </div>
    </div>
  );
};
