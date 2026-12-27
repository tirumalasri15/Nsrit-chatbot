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
  const badgeSizes = {
    sm: 'h-8 w-[60px]',
    md: 'h-10 w-[74px]',
    lg: 'h-12 w-[90px]',
    xl: 'h-14 w-[104px]',
  };

  const textSizes = {
    sm: 'text-sm',
    md: 'text-base',
    lg: 'text-lg',
    xl: 'text-xl',
  };

  const isLight = variant === 'light';

  return (
    <div className="flex items-center gap-2.5 select-none">
      {/* Official Red NSRIT Wordmark Emblem */}
      <div
        className={`${badgeSizes[size]} relative flex items-center justify-center rounded-md overflow-hidden shrink-0 shadow-xs ${
          isLight
            ? 'ring-1 ring-white/30'
            : 'ring-1 ring-[#991B1B]/25'
        }`}
      >
        <svg
          viewBox="0 0 160 88"
          className="w-full h-full block"
          xmlns="http://www.w3.org/2000/svg"
          role="img"
          aria-label="NSRIT"
        >
          <rect width="160" height="88" rx="6" fill="#C4121A" />
          <rect x="4" y="4" width="152" height="7" rx="1" fill="#F59E0B" />
          <text
            x="80"
            y="56"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="'Plus Jakarta Sans', 'Arial Black', 'Helvetica Neue', Arial, sans-serif"
            fontWeight="900"
            fontSize="43"
            letterSpacing="1.5"
          >
            NSRIT
          </text>
          <rect x="4" y="70" width="152" height="3" rx="0.75" fill="#F59E0B" />
          <rect x="4" y="76" width="152" height="7" rx="1" fill="#F59E0B" />
        </svg>
      </div>

      {/* EMS Portal Typography */}
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-bold tracking-tight ${textSizes[size]} ${
              isLight ? 'text-white' : 'text-[#991B1B]'
            }`}
          >
            NSRIT
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
              isLight
                ? 'bg-white/15 text-white border border-white/25'
                : 'bg-[#FEF2F2] text-[#C4121A] border border-[#FECACA]'
            }`}
          >
            EMS
          </span>
        </div>
        {showSubtitle && (
          <span
            className={`text-[11px] font-medium mt-1 leading-tight ${
              isLight ? 'text-white/75' : 'text-[#64748B]'
            }`}
          >
            Examination Management System
          </span>
        )}
      </div>
    </div>
  );
};
