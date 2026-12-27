import React, { useState } from 'react';
import {
  Megaphone,
  Calendar,
  X,
  FileText,
  Bot,
  Download,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { CircularRecord, NoticeItem } from '../../types';
import { EmptyState } from '../common/EmptyState';
import { apiClient } from '../../services/apiClient';

interface StudentAnnouncementsViewProps {
  notices: NoticeItem[];
  circulars?: CircularRecord[];
  onOpenAssistant?: () => void;
  title?: string;
  subtitle?: string;
}

export const StudentAnnouncementsView: React.FC<StudentAnnouncementsViewProps> = ({
  notices,
  circulars = [],
  onOpenAssistant,
  title = 'Announcements & Circulars',
  subtitle = 'Official notifications issued by the Office of the Controller of Examinations.',
}) => {
  const [selectedCircular, setSelectedCircular] = useState<CircularRecord | null>(null);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);
  const [tagFilter, setTagFilter] = useState('All');
  const [attachmentLoading, setAttachmentLoading] = useState(false);
  const [attachmentError, setAttachmentError] = useState<string | null>(null);

  const hasDbCirculars = circulars.length > 0;
  const tags = hasDbCirculars
    ? ['All', ...Array.from(new Set(circulars.map((c) => c.category || 'Circular')))]
    : ['All', ...Array.from(new Set(notices.map((n) => n.tag)))];

  const filteredCirculars =
    tagFilter === 'All'
      ? circulars
      : circulars.filter((c) => (c.category || 'Circular') === tagFilter);

  const filteredNotices =
    tagFilter === 'All' ? notices : notices.filter((n) => n.tag === tagFilter);

  const handleOpenCircular = async (c: CircularRecord) => {
    setAttachmentError(null);
    setSelectedCircular(c);
    if (!c.isRead) {
      await apiClient.markCircularRead(c.id).catch(() => {});
    }
  };

  const handleOpenAttachment = async (c: CircularRecord, download = false) => {
    setAttachmentLoading(true);
    setAttachmentError(null);
    try {
      const { signedUrl } = await apiClient.getCircularAttachmentUrl(c.id, download);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setAttachmentError(err?.message || 'Could not open attachment.');
    } finally {
      setAttachmentLoading(false);
    }
  };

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

      {hasDbCirculars ? (
        filteredCirculars.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="No circulars found"
            description="There are no examination circulars matching the selected category."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredCirculars.map((c) => {
              const dt = new Date(c.publication_date || c.created_at);
              const day = dt.toLocaleDateString('en-GB', { day: '2-digit' });
              const month = dt.toLocaleDateString('en-GB', { month: 'short' });
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => handleOpenCircular(c)}
                  className={`bg-white rounded-xl border p-5 text-left hover:border-[#3156A5]/40 hover:shadow-[0_4px_12px_rgba(30,58,95,0.06)] transition-all flex items-start gap-4 ${
                    !c.isRead ? 'border-[#3156A5]/40 bg-[#3156A5]/[0.02]' : 'border-[#E5EAF1]'
                  }`}
                >
                  <div className="px-3 py-2 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-center shrink-0 min-w-[54px]">
                    <span className="text-[10px] font-semibold text-[#3156A5] uppercase block">
                      {month}
                    </span>
                    <span className="text-base font-bold text-[#1E3A5F] leading-tight block">
                      {day}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#1E3A5F]/8 text-[#1E3A5F]">
                        {c.category}
                      </span>
                      {c.ref_number && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-[#F5F7FB] text-[#64748B] border border-[#E5EAF1]">
                          {c.ref_number}
                        </span>
                      )}
                      {c.priority === 'urgent' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#DC5454]/12 text-[#DC5454]">
                          Urgent
                        </span>
                      )}
                      {c.priority === 'important' && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#D99A28]/15 text-[#9A670E]">
                          Important
                        </span>
                      )}
                      {!c.isRead ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#3156A5]/12 text-[#3156A5]">
                          Unread
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#16845B]/10 text-[#16845B] flex items-center gap-0.5">
                          <CheckCircle2 className="w-2.5 h-2.5" /> Read
                        </span>
                      )}
                      {c.attachment_name && (
                        <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-[#F5F7FB] text-[#3156A5] flex items-center gap-1">
                          <FileText className="w-2.5 h-2.5" /> PDF
                        </span>
                      )}
                    </div>
                    <h3 className="text-sm font-semibold text-[#1F2937] leading-snug">{c.title}</h3>
                    <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 leading-relaxed">
                      {c.body}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        )
      ) : filteredNotices.length === 0 ? (
        <EmptyState
          icon={Megaphone}
          title="No circulars found"
          description="Published examination circulars from the Controller of Examinations will appear here."
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNotices.map((n) => (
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
                </div>
                <h3 className="text-sm font-semibold text-[#1F2937] leading-snug">{n.title}</h3>
                <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 leading-relaxed">
                  {n.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      )}

      {selectedCircular && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedCircular(null);
          }}
        >
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-xl shadow-2xl border border-[#E5EAF1]">
            <div className="sticky top-0 bg-[#1E3A5F] text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px] text-white/75 mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>
                    {new Date(selectedCircular.publication_date || selectedCircular.created_at).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                  <span>•</span>
                  <span className="font-semibold text-[#F6C453]">{selectedCircular.category}</span>
                  {selectedCircular.ref_number && (
                    <>
                      <span>•</span>
                      <span className="font-mono">{selectedCircular.ref_number}</span>
                    </>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-semibold leading-snug">
                  {selectedCircular.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCircular(null)}
                className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-[#1F2937]">
              <div className="flex flex-wrap gap-2">
                <span className="px-2.5 py-1 rounded-md bg-[#F5F7FB] border border-[#E5EAF1] text-[#1E3A5F] font-semibold">
                  Audience: {selectedCircular.target_role.toUpperCase()}
                </span>
                {selectedCircular.department_code && (
                  <span className="px-2.5 py-1 rounded-md bg-[#F5F7FB] border border-[#E5EAF1] text-[#3156A5] font-semibold">
                    Department: {selectedCircular.department_code}
                  </span>
                )}
                {selectedCircular.expiry_date && (
                  <span className="px-2.5 py-1 rounded-md bg-[#F5F7FB] border border-[#E5EAF1] text-[#64748B]">
                    Valid until{' '}
                    {new Date(selectedCircular.expiry_date).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                )}
              </div>

              <div className="p-4 rounded-xl bg-[#F5F7FB] border border-[#E5EAF1] whitespace-pre-wrap leading-relaxed text-[13px] text-[#1F2937]">
                {selectedCircular.body}
              </div>

              {selectedCircular.attachment_path && (
                <div className="p-4 rounded-xl bg-white border border-[#E5EAF1] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <FileText className="w-5 h-5 text-[#3156A5] shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-[#1F2937] truncate">
                        {selectedCircular.attachment_name || 'Circular_Attachment.pdf'}
                      </p>
                      <p className="text-[11px] text-[#64748B]">Official Attached Document</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={attachmentLoading}
                      onClick={() => handleOpenAttachment(selectedCircular, false)}
                      className="px-3.5 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs transition-colors"
                    >
                      Open PDF
                    </button>
                    <button
                      type="button"
                      disabled={attachmentLoading}
                      onClick={() => handleOpenAttachment(selectedCircular, true)}
                      className="px-3.5 py-2 rounded-lg bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-[#1E3A5F] font-semibold text-xs flex items-center gap-1 transition-colors"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Download
                    </button>
                  </div>
                </div>
              )}

              {attachmentError && (
                <div className="p-3 rounded-lg bg-[#DC5454]/10 border border-[#DC5454]/25 text-xs text-[#DC5454] flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{attachmentError}</span>
                </div>
              )}

              <div className="pt-2 border-t border-[#E5EAF1] flex items-center justify-between">
                {onOpenAssistant ? (
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCircular(null);
                      onOpenAssistant();
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F]"
                  >
                    <Bot className="w-4 h-4" />
                    Ask EMS Assistant about this circular
                  </button>
                ) : (
                  <div />
                )}
                <button
                  type="button"
                  onClick={() => setSelectedCircular(null)}
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] text-white text-xs font-semibold"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {selectedNotice && !selectedCircular && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedNotice(null);
          }}
        >
          <div className="w-full max-w-xl bg-white rounded-xl shadow-2xl border border-[#E5EAF1] p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-bold text-[#1E3A5F]">{selectedNotice.title}</h3>
              <button type="button" onClick={() => setSelectedNotice(null)} className="text-[#64748B]">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-[#475569] leading-relaxed whitespace-pre-wrap">
              {selectedNotice.description}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};
