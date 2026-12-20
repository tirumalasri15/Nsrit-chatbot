import React, { useState } from 'react';
import { Megaphone, Calendar, X, FileText, Bot } from 'lucide-react';
import { NoticeItem } from '../../types';
import { EmptyState } from '../common/EmptyState';

interface StudentAnnouncementsViewProps {
  notices: NoticeItem[];
  onOpenAssistant?: () => void;
  title?: string;
  subtitle?: string;
}

export const StudentAnnouncementsView: React.FC<StudentAnnouncementsViewProps> = ({
  notices,
  onOpenAssistant,
  title = 'Announcements & Circulars',
  subtitle = 'Official notifications issued by the Office of the Controller of Examinations.',
}) => {
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [tagFilter, setTagFilter] = useState('All');

  const tags = ['All', ...Array.from(new Set(notices.map((n) => n.tag)))];
  const filtered =
    tagFilter === 'All' ? notices : notices.filter((n) => n.tag === tagFilter);

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
            {title}
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">{subtitle}</p>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
          {tags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTagFilter(tag)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                tagFilter === tag
                  ? 'bg-[#3156A5] text-white'
                  : 'bg-white border border-[#E5EAF1] text-[#64748B] hover:text-[#1E3A5F]'
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No circulars found"
          description="There are no examination circulars matching the selected category."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((n) => (
            <button
              key={n.id}
              type="button"
              onClick={() => setSelectedNotice(n)}
              className="bg-white rounded-xl border border-[#E5EAF1] p-5 text-left hover:border-[#3156A5]/40 hover:shadow-[0_4px_12px_rgba(30,58,95,0.06)] transition-all flex items-start gap-4"
            >
              <div className="px-3 py-2 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-center shrink-0 min-w-[54px]">
                <span className="text-[10px] font-semibold text-[#3156A5] uppercase block">
                  {n.date.split(' ')[1] || ''}
                </span>
                <span className="text-base font-bold text-[#1E3A5F] leading-tight block">
                  {n.date.split(' ')[0] || n.date}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#1E3A5F]/8 text-[#1E3A5F]">
                    {n.tag}
                  </span>
                  {n.isImportant && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#D99A28]/15 text-[#9A670E]">
                      Important
                    </span>
                  )}
                  {n.regulation && (
                    <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#3156A5]/8 text-[#3156A5]">
                      {n.regulation.split(' ')[0]}
                    </span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-[#1F2937] leading-snug">
                  {n.title}
                </h3>
                <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 leading-relaxed">
                  {n.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedNotice && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedNotice(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-2xl border border-[#E5EAF1]">
            <div className="sticky top-0 bg-[#1E3A5F] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/75 mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{selectedNotice.date}</span>
                  <span>•</span>
                  <span className="font-semibold text-[#F6C453]">{selectedNotice.tag}</span>
                  {selectedNotice.academicYear && (
                    <>
                      <span>•</span>
                      <span>{selectedNotice.academicYear}</span>
                    </>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-semibold leading-snug">
                  {selectedNotice.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNotice(null)}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-[#1F2937]">
              {(selectedNotice.issuedBy || selectedNotice.regulation || selectedNotice.batch) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1]">
                  {selectedNotice.issuedBy && (
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#64748B] block">Issued By</span>
                      <span className="font-semibold text-[#1E3A5F]">{selectedNotice.issuedBy}</span>
                    </div>
                  )}
                  {selectedNotice.regulation && (
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#64748B] block">Regulation</span>
                      <span className="font-semibold text-[#1E3A5F]">{selectedNotice.regulation}</span>
                    </div>
                  )}
                  {selectedNotice.batch && (
                    <div>
                      <span className="text-[10px] font-semibold uppercase text-[#64748B] block">Target Batch</span>
                      <span className="font-semibold text-[#1E3A5F]">{selectedNotice.batch}</span>
                    </div>
                  )}
                </div>
              )}

              <p className="leading-relaxed text-[#1F2937]">{selectedNotice.description}</p>

              {selectedNotice.examSchedule && (
                <div className="p-3.5 rounded-lg bg-[#3156A5]/6 border border-[#3156A5]/20 text-[#1E3A5F]">
                  <strong className="block text-[10px] uppercase tracking-wider text-[#3156A5] mb-0.5">
                    Tentative Exam Schedule
                  </strong>
                  <span>{selectedNotice.examSchedule}</span>
                </div>
              )}

              {selectedNotice.feeStructure && selectedNotice.feeStructure.length > 0 && (
                <div className="overflow-x-auto rounded-lg border border-[#E5EAF1]">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-[#F5F7FB] text-[11px] font-semibold text-[#64748B] uppercase">
                      <tr>
                        <th className="px-3 py-2.5">Registration Period</th>
                        <th className="px-3 py-2.5">Last Date</th>
                        <th className="px-3 py-2.5">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAF1]">
                      {selectedNotice.feeStructure.map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-medium">{row.label}</td>
                          <td className="px-3 py-2 text-[#64748B]">{row.lastDate}</td>
                          <td className="px-3 py-2 font-semibold text-[#1E3A5F]">{row.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedNotice.medicalEmergencyFine && (
                <p className="text-[11px] text-[#B83B3B] bg-[#DC5454]/6 border border-[#DC5454]/20 rounded-lg px-3 py-2">
                  {selectedNotice.medicalEmergencyFine}
                </p>
              )}

              {selectedNotice.instructions && selectedNotice.instructions.length > 0 && (
                <div>
                  <h4 className="font-semibold text-[#1E3A5F] mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-[#3156A5]" />
                    Instructions to Students
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-[#475569]">
                    {selectedNotice.instructions.map((inst, idx) => (
                      <li key={idx}>{inst}</li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="pt-4 border-t border-[#E5EAF1] flex flex-wrap items-center justify-between gap-2">
                {onOpenAssistant ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedNotice(null);
                      onOpenAssistant();
                    }}
                    className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white font-semibold text-xs flex items-center gap-1.5"
                  >
                    <Bot className="w-4 h-4 text-[#F6C453]" />
                    Ask EMS Assistant
                  </button>
                ) : (
                  <div />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedNotice(null)}
                  className="px-4 py-2 rounded-lg bg-[#F5F7FB] hover:bg-[#E5EAF1] text-[#1F2937] font-semibold text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
