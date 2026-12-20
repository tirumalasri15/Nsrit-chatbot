import React, { useState } from 'react';
import {
  BookOpen,
  Search,
  CheckCircle2,
  Clock,
  ArrowRight,
  HelpCircle,
  ChevronDown,
  ChevronUp,
  FileText,
  Bot,
  AlertCircle,
  Building,
} from 'lucide-react';
import { NSRIT_SERVICES, NSRIT_FAQS } from '../../data/servicesData';

interface ServiceGuideViewProps {
  initialSelectedServiceId?: string;
  onApplyService: (serviceId?: string) => void;
  onOpenAssistant: () => void;
}

export const ServiceGuideView: React.FC<ServiceGuideViewProps> = ({
  initialSelectedServiceId,
  onApplyService,
  onOpenAssistant,
}) => {
  const [selectedServiceId, setSelectedServiceId] = useState(
    initialSelectedServiceId || NSRIT_SERVICES[0].id
  );
  const [faqSearch, setFaqSearch] = useState('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [selectedFaqCategory, setSelectedFaqCategory] = useState<string>('All');

  const currentService =
    NSRIT_SERVICES.find((s) => s.id === selectedServiceId) || NSRIT_SERVICES[0];

  const faqCategories = ['All', 'PC & CMM', 'Transcripts', 'Marks Memos', 'Corrections'];

  const filteredFaqs = NSRIT_FAQS.filter((faq) => {
    if (selectedFaqCategory !== 'All' && faq.category !== selectedFaqCategory) {
      return false;
    }
    if (faqSearch.trim()) {
      const q = faqSearch.toLowerCase();
      return (
        faq.question.toLowerCase().includes(q) ||
        faq.answer.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
            Examination Services Guide & FAQs
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Required documents, fee structures, timelines, and examination cell procedures.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAssistant}
          className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white font-semibold text-xs flex items-center gap-1.5 self-start sm:self-auto transition-colors"
        >
          <Bot className="w-4 h-4 text-[#F6C453]" />
          <span>Ask EMS Assistant</span>
        </button>
      </div>

      {/* Services Master-Detail Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Side: Services List (4 cols) */}
        <div className="lg:col-span-4 bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] p-3 space-y-1 max-h-[600px] overflow-y-auto">
          <span className="px-3 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block py-1.5">
            Select Examination Service
          </span>
          {NSRIT_SERVICES.map((svc) => (
            <button
              key={svc.id}
              type="button"
              onClick={() => setSelectedServiceId(svc.id)}
              className={`w-full text-left p-3 rounded-lg text-xs transition-colors flex items-center justify-between ${
                selectedServiceId === svc.id
                  ? 'bg-[#3156A5] text-white font-semibold'
                  : 'text-[#1F2937] hover:bg-[#F5F7FB] font-medium'
              }`}
            >
              <div className="min-w-0 pr-2">
                <span
                  className={`text-[10px] font-mono block ${
                    selectedServiceId === svc.id ? 'text-white/75' : 'text-[#64748B]'
                  }`}
                >
                  {svc.code}
                </span>
                <span className="truncate block mt-0.5">{svc.name}</span>
              </div>
              <span
                className={`text-[11px] shrink-0 font-semibold ${
                  selectedServiceId === svc.id ? 'text-white' : 'text-[#64748B]'
                }`}
              >
                ₹{svc.fee}
              </span>
            </button>
          ))}
        </div>

        {/* Right Side: Selected Service Full Guidelines (8 cols) */}
        <div className="lg:col-span-8 bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] p-6 sm:p-7 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between pb-4 border-b border-[#E5EAF1] gap-4">
            <div>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#1E3A5F]/8 text-[#1E3A5F]">
                {currentService.code}
              </span>
              <h2 className="text-xl font-bold text-[#1E3A5F] mt-1.5">
                {currentService.name}
              </h2>
              <p className="text-xs text-[#64748B] mt-1">{currentService.description}</p>
            </div>

            <button
              type="button"
              onClick={() => onApplyService(currentService.id)}
              className="px-5 py-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center gap-2 shrink-0 transition-colors self-start"
            >
              <span>Apply Now</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Key Facts Pills */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Statutory Fee
              </span>
              <span className="text-base font-black text-blue-700 font-mono mt-0.5 block">
                ₹{currentService.fee}.00
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Turnaround Time
              </span>
              <span className="text-sm font-bold text-slate-800 mt-0.5 block">
                {currentService.estimatedTime}
              </span>
            </div>

            <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Issuing Authority
              </span>
              <span className="text-xs font-semibold text-slate-800 mt-0.5 block">
                Controller of Examinations
              </span>
            </div>
          </div>

          {/* Eligibility & Overview */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Eligibility & Guidelines
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              {currentService.eligibility}
            </p>
          </div>

          {/* Required Documents Checklist */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Mandatory Supporting Documents
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {currentService.requiredDocuments.map((doc, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 flex items-start gap-2 text-xs text-slate-700"
                >
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>{doc}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Application Procedure Steps */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
              Autonomous Application Procedure
            </h3>
            <ol className="list-decimal list-inside space-y-1.5 text-xs text-slate-600 pl-1">
              <li>Sign in using your autonomous 10-digit roll number.</li>
              <li>Verify your personal and academic details in Step 1.</li>
              <li>Upload 300-DPI clear scanned copies of required documents in Step 3.</li>
              <li>Pay the autonomous statutory fee of ₹{currentService.fee} online.</li>
              <li>
                Track scrutiny progress online until certificate is marked <strong>Ready</strong>.
              </li>
              <li>
                Collect in person at Room 104 with Hall Ticket or receive via Speed Post.
              </li>
            </ol>
          </div>
        </div>
      </div>

      {/* Frequently Asked Questions Section */}
      <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <span className="text-xs font-bold text-blue-600 uppercase tracking-wider">
              Student Queries & Resolutions
            </span>
            <h2 className="text-xl font-bold text-slate-900 font-display mt-0.5">
              Frequently Asked Questions (FAQs)
            </h2>
          </div>

          {/* FAQ Search */}
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-2.5" />
            <input
              type="text"
              value={faqSearch}
              onChange={(e) => setFaqSearch(e.target.value)}
              placeholder="Search FAQs..."
              className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
            />
          </div>
        </div>

        {/* Categories Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {faqCategories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedFaqCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                selectedFaqCategory === cat
                  ? 'bg-[#3156A5] text-white'
                  : 'bg-[#F5F7FB] text-[#64748B] hover:text-[#1E3A5F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        {/* FAQ Accordion */}
        <div className="space-y-3">
          {filteredFaqs.length === 0 ? (
            <p className="text-xs text-slate-400 italic py-4 text-center">
              No questions found matching your search.
            </p>
          ) : (
            filteredFaqs.map((faq, index) => {
              const isOpen = openFaqIndex === index;
              return (
                <div
                  key={index}
                  className="rounded-2xl border border-slate-200/80 overflow-hidden transition-all"
                >
                  <button
                    onClick={() => setOpenFaqIndex(isOpen ? null : index)}
                    className="w-full p-4 text-left flex items-center justify-between gap-3 bg-slate-50/60 hover:bg-slate-50 transition-colors"
                  >
                    <span className="text-xs font-bold text-slate-900">{faq.question}</span>
                    {isOpen ? (
                      <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="p-4 bg-white border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                      {faq.answer}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
