import React from 'react';
import { ApplicationStatus } from '../../types';
import {
  Clock,
  Search,
  AlertTriangle,
  CheckCircle2,
  Printer,
  PackageCheck,
  CheckCheck,
  XCircle,
} from 'lucide-react';

interface StatusBadgeProps {
  status: ApplicationStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
}) => {
  const getStatusConfig = (st: ApplicationStatus) => {
    switch (st) {
      case 'Submitted':
        return {
          bg: 'bg-[#3156A5]/8 text-[#3156A5] border-[#3156A5]/20',
          icon: Clock,
          dot: 'bg-[#3156A5]',
        };
      case 'Under Verification':
        return {
          bg: 'bg-[#1E3A5F]/8 text-[#1E3A5F] border-[#1E3A5F]/20',
          icon: Search,
          dot: 'bg-[#1E3A5F]',
        };
      case 'Documents Required':
        return {
          bg: 'bg-[#D99A28]/12 text-[#9A670E] border-[#D99A28]/35',
          icon: AlertTriangle,
          dot: 'bg-[#D99A28]',
        };
      case 'Approved':
        return {
          bg: 'bg-[#3156A5]/10 text-[#1E3A5F] border-[#3156A5]/25',
          icon: CheckCircle2,
          dot: 'bg-[#3156A5]',
        };
      case 'Processing':
        return {
          bg: 'bg-[#EEF2F8] text-[#1E3A5F] border-[#CBD5E1]',
          icon: Printer,
          dot: 'bg-[#3156A5]',
        };
      case 'Ready':
        return {
          bg: 'bg-[#16845B]/10 text-[#16845B] border-[#16845B]/25 font-semibold',
          icon: PackageCheck,
          dot: 'bg-[#16845B]',
        };
      case 'Completed':
        return {
          bg: 'bg-[#16845B]/8 text-[#126B4A] border-[#16845B]/20',
          icon: CheckCheck,
          dot: 'bg-[#16845B]',
        };
      case 'Rejected':
        return {
          bg: 'bg-[#DC5454]/10 text-[#B83B3B] border-[#DC5454]/25',
          icon: XCircle,
          dot: 'bg-[#DC5454]',
        };
      default:
        return {
          bg: 'bg-[#F5F7FB] text-[#64748B] border-[#E5EAF1]',
          icon: Clock,
          dot: 'bg-[#64748B]',
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-xs px-3 py-1.5 gap-2',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border whitespace-nowrap select-none ${config.bg} ${sizeClasses[size]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dot}`} />
      {showIcon && <Icon className={`${iconSizes[size]} shrink-0`} />}
      <span>{status}</span>
    </span>
  );
};
