import React from 'react';
import { Check, AlertTriangle, XCircle } from 'lucide-react';
import { ApplicationStatus } from '../../types';

interface ApplicationProgressTrackerProps {
  status: ApplicationStatus;
  compact?: boolean;
}

const STAGES: Array<{ keys: ApplicationStatus[]; label: string }> = [
  { keys: ['Submitted'], label: 'Applied' },
  { keys: ['Under Verification', 'Documents Required'], label: 'Under Verification' },
  { keys: ['Approved'], label: 'Approved' },
  { keys: ['Processing'], label: 'Processing' },
  { keys: ['Ready', 'Completed'], label: 'Ready for Collection' },
];

export const ApplicationProgressTracker: React.FC<ApplicationProgressTrackerProps> = ({
  status,
  compact = false,
}) => {
  const isRejected = status === 'Rejected';
  const isDocsRequired = status === 'Documents Required';
  const isCompleted = status === 'Completed';

  const activeIndex = isRejected
    ? -1
    : STAGES.findIndex((stage) => stage.keys.includes(status));

  return (
    <div className="w-full">
      {isRejected && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#DC5454]/25 bg-[#DC5454]/5 px-3 py-2 text-xs font-medium text-[#DC5454]">
          <XCircle className="w-4 h-4 shrink-0" />
          <span>Application Rejected — see remarks for details.</span>
        </div>
      )}

      {isDocsRequired && (
        <div className="mb-3 flex items-center gap-2 rounded-lg border border-[#D99A28]/35 bg-[#D99A28]/8 px-3 py-2 text-xs font-medium text-[#9A670E]">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>Action Required — replacement documents requested during verification.</span>
        </div>
      )}

      <div className="relative flex items-start justify-between gap-1 overflow-x-auto no-scrollbar pb-1">
        {STAGES.map((stage, idx) => {
          const isDone =
            !isRejected &&
            (isCompleted || (activeIndex > -1 && idx < activeIndex) || (stage.keys.includes(status) && status === 'Completed'));
          const isCurrent = !isRejected && !isCompleted && idx === activeIndex;
          const isWarning = isCurrent && isDocsRequired;

          return (
            <div key={stage.label} className="relative flex-1 min-w-[78px] flex flex-col items-center text-center">
              {/* Connector line */}
              {idx < STAGES.length - 1 && (
                <div
                  className={`absolute top-3.5 left-1/2 w-full h-0.5 ${
                    !isRejected && activeIndex > idx ? 'bg-[#16845B]' : 'bg-[#E5EAF1]'
                  }`}
                />
              )}

              {/* Step dot */}
              <div
                className={`relative z-10 w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold border-2 transition-colors ${
                  isDone
                    ? 'bg-[#16845B] border-[#16845B] text-white'
                    : isWarning
                    ? 'bg-[#D99A28] border-[#D99A28] text-white'
                    : isCurrent
                    ? 'bg-[#3156A5] border-[#3156A5] text-white ring-4 ring-[#3156A5]/15'
                    : 'bg-white border-[#CBD5E1] text-[#64748B]'
                }`}
              >
                {isDone ? (
                  <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                ) : isWarning ? (
                  <AlertTriangle className="w-3.5 h-3.5" />
                ) : (
                  idx + 1
                )}
              </div>

              <span
                className={`mt-2 leading-tight font-medium ${compact ? 'text-[10px]' : 'text-[11px]'} ${
                  isDone
                    ? 'text-[#16845B]'
                    : isWarning
                    ? 'text-[#9A670E] font-semibold'
                    : isCurrent
                    ? 'text-[#1E3A5F] font-semibold'
                    : 'text-[#64748B]'
                }`}
              >
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
