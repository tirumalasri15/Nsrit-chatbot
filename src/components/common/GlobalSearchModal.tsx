import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ArrowRight, Award, HelpCircle, FileCheck } from 'lucide-react';
import { NSRIT_SERVICES, NSRIT_FAQS } from '../../data/servicesData';
import { ServiceRequest, VerifiedCertificate } from '../../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  userRequests?: ServiceRequest[];
  certificates?: VerifiedCertificate[];
  onSelectService?: (serviceId: string) => void;
  onSelectRequest?: (requestId: string) => void;
  onSelectCertificate?: (certNumber: string) => void;
  onSelectFaq?: (faqId: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  userRequests = [],
  certificates = [],
  onSelectService,
  onSelectRequest,
  onSelectCertificate,
  onSelectFaq,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanQuery = query.toLowerCase().trim();

  const matchedServices = cleanQuery
    ? NSRIT_SERVICES.filter(
        (s) =>
          s.name.toLowerCase().includes(cleanQuery) ||
          s.description.toLowerCase().includes(cleanQuery) ||
          s.code.toLowerCase().includes(cleanQuery)
      )
    : NSRIT_SERVICES.slice(0, 4);

  const matchedRequests = cleanQuery
    ? userRequests.filter(
        (r) =>
          r.id.toLowerCase().includes(cleanQuery) ||
          r.serviceName.toLowerCase().includes(cleanQuery) ||
          r.rollNumber.toLowerCase().includes(cleanQuery) ||
          r.studentName.toLowerCase().includes(cleanQuery) ||
          r.status.toLowerCase().includes(cleanQuery)
      ).slice(0, 5)
    : [];

  const matchedCertificates = cleanQuery
    ? certificates.filter(
        (c) =>
          c.certificateNumber.toLowerCase().includes(cleanQuery) ||
          c.studentName.toLowerCase().includes(cleanQuery) ||
          c.rollNumber.toLowerCase().includes(cleanQuery) ||
          c.serviceType.toLowerCase().includes(cleanQuery)
      ).slice(0, 4)
    : [];

  const matchedFaqs = cleanQuery
    ? NSRIT_FAQS.filter(
        (f) =>
          f.question.toLowerCase().includes(cleanQuery) ||
          f.answer.toLowerCase().includes(cleanQuery) ||
          f.tags.some((t) => t.toLowerCase().includes(cleanQuery))
      ).slice(0, 4)
    : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24 bg-[#1E3A5F]/40 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-2xl bg-white rounded-xl shadow-2xl shadow-[#1E3A5F]/15 border border-[#E5EAF1] overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#E5EAF1] bg-[#F5F7FB]">
          <Search className="w-4 h-4 text-[#64748B] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search services, application IDs, certificates, or FAQs..."
            className="flex-1 bg-transparent text-sm text-[#1F2937] placeholder-[#64748B] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-[#64748B] hover:text-[#1F2937] hover:bg-[#E5EAF1]"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-[#64748B] bg-white border border-[#E5EAF1] rounded">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {matchedRequests.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider px-2">
                Service Applications
              </span>
              <div className="mt-1 space-y-1">
                {matchedRequests.map((req) => (
                  <button
                    key={req.id}
                    type="button"
                    onClick={() => {
                      onSelectRequest?.(req.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#F5F7FB] text-left transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#3156A5]/10 text-[#3156A5] flex items-center justify-center shrink-0">
                        <FileCheck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-semibold text-[#1E3A5F] font-mono">{req.id}</span>
                          <span className="text-[11px] text-[#64748B] truncate">• {req.serviceName}</span>
                        </div>
                        <span className="text-[11px] text-[#64748B]">
                          {req.studentName} ({req.rollNumber}) • {req.status}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#3156A5] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {matchedCertificates.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider px-2">
                Issued Certificates
              </span>
              <div className="mt-1 space-y-1">
                {matchedCertificates.map((cert) => (
                  <button
                    key={cert.certificateNumber}
                    type="button"
                    onClick={() => {
                      onSelectCertificate?.(cert.certificateNumber);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#F5F7FB] text-left transition-colors group"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-lg bg-[#16845B]/10 text-[#16845B] flex items-center justify-center shrink-0">
                        <Award className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1F2937] font-mono">{cert.certificateNumber}</p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {cert.serviceType} • {cert.studentName} ({cert.rollNumber})
                        </p>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-[#94A3B8] group-hover:text-[#16845B] shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider px-2">
              Examination Services
            </span>
            <div className="mt-1 space-y-1">
              {matchedServices.length > 0 ? (
                matchedServices.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => {
                      onSelectService?.(svc.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-lg hover:bg-[#F5F7FB] text-left transition-colors group gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-8 rounded-lg bg-[#1E3A5F]/8 text-[#1E3A5F] flex items-center justify-center font-bold text-[10px] font-mono shrink-0">
                        {svc.code.replace('NSRIT-', '')}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-[#1F2937] group-hover:text-[#3156A5] transition-colors truncate">
                          {svc.name}
                        </p>
                        <p className="text-[11px] text-[#64748B] line-clamp-1">{svc.description}</p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-[#64748B] shrink-0">
                      ₹{svc.fee}
                    </span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-[#64748B] p-2">No matching examination services found.</p>
              )}
            </div>
          </div>

          {matchedFaqs.length > 0 && (
            <div>
              <span className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider px-2">
                Help Desk & FAQs
              </span>
              <div className="mt-1 space-y-1">
                {matchedFaqs.map((faq) => (
                  <button
                    key={faq.id}
                    type="button"
                    onClick={() => {
                      onSelectFaq?.(faq.id);
                      onClose();
                    }}
                    className="w-full p-2.5 rounded-lg hover:bg-[#F5F7FB] text-left transition-colors group block"
                  >
                    <div className="flex items-start gap-2.5">
                      <HelpCircle className="w-4 h-4 text-[#D99A28] mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-[#1F2937] group-hover:text-[#3156A5] transition-colors">
                          {faq.question}
                        </p>
                        <p className="text-[11px] text-[#64748B] line-clamp-1 mt-0.5">
                          {faq.answer}
                        </p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#F5F7FB] border-t border-[#E5EAF1] flex items-center justify-between text-[11px] text-[#64748B]">
          <span>NSRIT Autonomous Examination Cell Search</span>
          <div className="flex items-center gap-1.5">
            <span>Press</span>
            <kbd className="px-1.5 py-0.5 bg-white border border-[#E5EAF1] rounded font-mono text-[10px]">
              ESC
            </kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  );
};
