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
    xl: 'w-14 h-14',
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
      {/* Institutional Crest */}
      <div
        className={`${iconSizes[size]} relative flex items-center justify-center rounded-lg shrink-0 ${
          isLight
            ? 'bg-white/12 border border-white/25 text-white'
            : 'bg-[#1E3A5F] border border-[#1E3A5F] text-white shadow-xs'
        }`}
      >
        <svg
          viewBox="0 0 48 48"
          className={`w-[72%] h-[72%] ${isLight ? 'text-white' : 'text-[#F6C453]'}`}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true"
        >
          <path
            d="M24 4L7 11V23C7 33.5 14.3 43.2 24 46C33.7 43.2 41 33.5 41 23V11L24 4Z"
            fill="currentColor"
            fillOpacity="0.14"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M24 12.5V22.5M24 12.5C24 12.5 21.2 15.3 21.2 17.2C21.2 18.75 22.45 20 24 20C25.55 20 26.8 18.75 26.8 17.2C26.8 15.3 24 12.5 24 12.5Z"
            fill="currentColor"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M14 26.5C17 25.5 21 25.5 24 27.5C27 25.5 31 25.5 34 26.5V35.5C31 34.5 27 34.5 24 36.5C21 34.5 17 34.5 14 35.5V26.5Z"
            fill="currentColor"
            fillOpacity="0.32"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M24 27.5V36.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>

      {/* Brand Typography */}
      <div className="flex flex-col leading-none">
        <div className="flex items-center gap-1.5">
          <span
            className={`font-bold tracking-tight ${textSizes[size]} ${
              isLight ? 'text-white' : 'text-[#1E3A5F]'
            }`}
          >
            NSRIT
          </span>
          <span
            className={`px-1.5 py-0.5 rounded text-[10px] font-bold tracking-wider uppercase ${
              isLight
                ? 'bg-white/15 text-white border border-white/25'
                : 'bg-[#3156A5]/10 text-[#3156A5] border border-[#3156A5]/20'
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
