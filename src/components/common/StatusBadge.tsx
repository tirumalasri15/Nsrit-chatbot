import React from 'react';
import { ApplicationStatus } from '../../types';
import {
  Clock,
  Search,
  AlertTriangle,
  CheckCircle2,
  Cpu,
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
          bg: 'bg-sky-50 text-sky-700 border-sky-200',
          icon: Clock,
          dot: 'bg-sky-500',
        };
      case 'Under Verification':
        return {
          bg: 'bg-indigo-50 text-indigo-700 border-indigo-200',
          icon: Search,
          dot: 'bg-indigo-500',
        };
      case 'Documents Required':
        return {
          bg: 'bg-amber-50 text-amber-800 border-amber-300',
          icon: AlertTriangle,
          dot: 'bg-amber-500 animate-pulse',
        };
      case 'Approved':
        return {
          bg: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: CheckCircle2,
          dot: 'bg-blue-500',
        };
      case 'Processing':
        return {
          bg: 'bg-purple-50 text-purple-700 border-purple-200',
          icon: Cpu,
          dot: 'bg-purple-500',
        };
      case 'Ready':
        return {
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-300 font-semibold',
          icon: PackageCheck,
          dot: 'bg-emerald-500 animate-pulse',
        };
      case 'Completed':
        return {
          bg: 'bg-slate-100 text-slate-800 border-slate-300',
          icon: CheckCheck,
          dot: 'bg-slate-600',
        };
      case 'Rejected':
        return {
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: XCircle,
          dot: 'bg-rose-500',
        };
      default:
        return {
          bg: 'bg-gray-100 text-gray-700 border-gray-200',
          icon: Clock,
          dot: 'bg-gray-500',
        };
    }
  };

  const config = getStatusConfig(status);
  const Icon = config.icon;

  const sizeClasses = {
    sm: 'text-[11px] px-2 py-0.5 gap-1',
    md: 'text-xs px-2.5 py-1 gap-1.5',
    lg: 'text-sm px-3.5 py-1.5 gap-2',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-3.5 h-3.5',
    lg: 'w-4 h-4',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full font-medium border shadow-xs select-none ${config.bg} ${sizeClasses[size]}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${config.dot}`} />
      {showIcon && <Icon className={`${iconSizes[size]} shrink-0`} />}
      <span>{status}</span>
    </span>
  );
};
