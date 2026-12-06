import React, { useState, useEffect, useRef } from 'react';
import { Search, X, ArrowRight, FileText, Award, HelpCircle, FileCheck, Layers } from 'lucide-react';
import { NSRIT_SERVICES, NSRIT_FAQS } from '../../data/servicesData';
import { ServiceRequest, VerifiedCertificate } from '../../types';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  userRequests?: ServiceRequest[];
  certificates?: VerifiedCertificate[];
  onSelectService?: (serviceId: string) => void;
  onSelectRequest?: (requestId: string) => void;
  onSelectFaq?: (faqId: string) => void;
}

export const GlobalSearchModal: React.FC<GlobalSearchModalProps> = ({
  isOpen,
  onClose,
  userRequests = [],
  certificates = [],
  onSelectService,
  onSelectRequest,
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
      if (e.key === 'k' && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        if (isOpen) onClose();
        else onClose(); // parent can toggle
      }
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const cleanQuery = query.toLowerCase().trim();

  // Filter Services
  const matchedServices = cleanQuery
    ? NSRIT_SERVICES.filter(
        (s) =>
          s.name.toLowerCase().includes(cleanQuery) ||
          s.description.toLowerCase().includes(cleanQuery) ||
          s.code.toLowerCase().includes(cleanQuery)
      )
    : NSRIT_SERVICES.slice(0, 4);

  // Filter Requests
  const matchedRequests = cleanQuery
    ? userRequests.filter(
        (r) =>
          r.id.toLowerCase().includes(cleanQuery) ||
          r.serviceName.toLowerCase().includes(cleanQuery) ||
          r.status.toLowerCase().includes(cleanQuery)
      )
    : [];

  // Filter FAQs
  const matchedFaqs = cleanQuery
    ? NSRIT_FAQS.filter(
        (f) =>
          f.question.toLowerCase().includes(cleanQuery) ||
          f.answer.toLowerCase().includes(cleanQuery) ||
          f.tags.some((t) => t.toLowerCase().includes(cleanQuery))
      ).slice(0, 4)
    : [];

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 sm:pt-24 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <Search className="w-5 h-5 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search NSRIT examination services, request ID, certificates, FAQs..."
            className="flex-1 bg-transparent text-sm text-slate-800 placeholder-slate-400 focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
          )}
          <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-slate-400 bg-slate-100 border border-slate-200 rounded">
            ESC
          </kbd>
        </div>

        {/* Results Body */}
        <div className="max-h-[60vh] overflow-y-auto p-3 space-y-4">
          {/* Active Requests (if any matched) */}
          {matchedRequests.length > 0 && (
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
                Your Service Requests
              </span>
              <div className="mt-1 space-y-1">
                {matchedRequests.map((req) => (
                  <button
                    key={req.id}
                    onClick={() => {
                      onSelectRequest?.(req.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-blue-50 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileCheck className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-slate-800">{req.id}</span>
                          <span className="text-[11px] font-medium text-slate-500">
                            • {req.serviceName}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400">
                          Status: {req.status}
                        </span>
                      </div>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-blue-600 group-hover:translate-x-0.5 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Services Section */}
          <div>
            <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
              Examination Services
            </span>
            <div className="mt-1 space-y-1">
              {matchedServices.length > 0 ? (
                matchedServices.map((svc) => (
                  <button
                    key={svc.id}
                    onClick={() => {
                      onSelectService?.(svc.id);
                      onClose();
                    }}
                    className="w-full flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 text-left transition-colors group"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center font-bold text-xs shrink-0">
                        {svc.code.replace('NSRIT-', '')}
                      </div>
                      <div>
                        <p className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                          {svc.name}
                        </p>
                        <p className="text-[11px] text-slate-500 line-clamp-1">
                          {svc.description}
                        </p>
                      </div>
                    </div>
                    <span className="text-[11px] font-medium text-slate-400 shrink-0 group-hover:text-blue-600">
                      {svc.estimatedTime}
                    </span>
                  </button>
                ))
              ) : (
                <p className="text-xs text-slate-400 p-2">No matching examination services found.</p>
              )}
            </div>
          </div>

          {/* FAQ Answers */}
          {matchedFaqs.length > 0 && (
            <div>
              <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider px-2">
                Knowledge Base & FAQs
              </span>
              <div className="mt-1 space-y-1">
                {matchedFaqs.map((faq) => (
                  <button
                    key={faq.id}
                    onClick={() => {
                      onSelectFaq?.(faq.id);
                      onClose();
                    }}
                    className="w-full p-2.5 rounded-xl hover:bg-slate-50 text-left transition-colors group block"
                  >
                    <div className="flex items-start gap-2">
                      <HelpCircle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-slate-800 group-hover:text-blue-600 transition-colors">
                          {faq.question}
                        </p>
                        <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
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
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
          <span>Search NSRIT autonomous examination catalogs</span>
          <div className="flex items-center gap-2">
            <span>Press</span>
            <kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]">
              ESC
            </kbd>
            <span>to close</span>
          </div>
        </div>
      </div>
    </div>
  );
};
