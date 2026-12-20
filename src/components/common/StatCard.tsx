import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  label: string;
  value: string | number;
  sublabel?: string;
  icon?: LucideIcon;
  tone?: 'navy' | 'royal' | 'success' | 'warning' | 'danger' | 'neutral';
  onClick?: () => void;
}

const TONE_MAP = {
  navy: {
    iconBg: 'bg-[#1E3A5F]/10 text-[#1E3A5F]',
    value: 'text-[#1E3A5F]',
    border: 'hover:border-[#1E3A5F]/30',
  },
  royal: {
    iconBg: 'bg-[#3156A5]/10 text-[#3156A5]',
    value: 'text-[#3156A5]',
    border: 'hover:border-[#3156A5]/30',
  },
  success: {
    iconBg: 'bg-[#16845B]/10 text-[#16845B]',
    value: 'text-[#16845B]',
    border: 'hover:border-[#16845B]/30',
  },
  warning: {
    iconBg: 'bg-[#D99A28]/12 text-[#B47B15]',
    value: 'text-[#B47B15]',
    border: 'hover:border-[#D99A28]/40',
  },
  danger: {
    iconBg: 'bg-[#DC5454]/10 text-[#DC5454]',
    value: 'text-[#DC5454]',
    border: 'hover:border-[#DC5454]/30',
  },
  neutral: {
    iconBg: 'bg-[#F5F7FB] text-[#64748B]',
    value: 'text-[#1F2937]',
    border: 'hover:border-[#CBD5E1]',
  },
};

export const StatCard: React.FC<StatCardProps> = ({
  label,
  value,
  sublabel,
  icon: Icon,
  tone = 'neutral',
  onClick,
}) => {
  const styles = TONE_MAP[tone];
  const Comp = onClick ? 'button' : 'div';

  return (
    <Comp
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`w-full text-left bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] transition-all ${
        onClick ? `cursor-pointer hover:shadow-[0_4px_12px_rgba(30,58,95,0.07)] ${styles.border}` : ''
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#64748B] truncate">
            {label}
          </p>
          <p className={`text-2xl sm:text-[28px] font-bold tracking-tight mt-1.5 leading-none ${styles.value}`}>
            {value}
          </p>
          {sublabel && (
            <p className="text-xs text-[#64748B] mt-2 truncate">{sublabel}</p>
          )}
        </div>
        {Icon && (
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${styles.iconBg}`}>
            <Icon className="w-5 h-5" />
          </div>
        )}
      </div>
    </Comp>
  );
};
