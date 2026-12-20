import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
}) => {
  return (
    <div className="bg-white rounded-xl border border-[#E5EAF1] p-8 sm:p-12 text-center">
      <div className="w-12 h-12 rounded-xl bg-[#F5F7FB] border border-[#E5EAF1] text-[#64748B] mx-auto flex items-center justify-center mb-4">
        <Icon className="w-6 h-6 stroke-[1.75]" />
      </div>
      <h3 className="text-sm font-semibold text-[#1F2937]">{title}</h3>
      <p className="text-xs text-[#64748B] max-w-md mx-auto mt-1 leading-relaxed">
        {description}
      </p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-5 px-4 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold transition-colors shadow-xs"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
