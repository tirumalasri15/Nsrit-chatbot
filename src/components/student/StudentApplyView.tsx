import React, { useState } from 'react';
import { Search, ArrowRight, CheckCircle2, Clock } from 'lucide-react';
import { NSRIT_SERVICES } from '../../data/servicesData';
import type { ServiceItem } from '../../types';
import { EmptyState } from '../common/EmptyState';

interface StudentApplyViewProps {
  onApplyService: (serviceId: string) => void;
  services?: ServiceItem[];
}

export const StudentApplyView: React.FC<StudentApplyViewProps> = ({
  onApplyService,
  services = NSRIT_SERVICES,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');

  const activeServices = services.length > 0 ? services : NSRIT_SERVICES;
  const categories = ['All', ...Array.from(new Set(activeServices.map((s) => s.category)))];

  const filteredServices = activeServices.filter((svc) => {
    if (categoryFilter !== 'All' && svc.category !== categoryFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      svc.name.toLowerCase().includes(q) ||
      svc.code.toLowerCase().includes(q) ||
      svc.description.toLowerCase().includes(q) ||
      svc.requiredDocuments.some((d) => d.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 pb-10">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
          Apply for Examination Services
        </h1>
        <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
          Browse available certificate and memo services, review required documents, and apply online.
        </p>
      </div>

      {/* Filter & Search Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                categoryFilter === cat
                  ? 'bg-[#3156A5] text-white'
                  : 'bg-[#F5F7FB] text-[#64748B] hover:text-[#1E3A5F]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72 shrink-0">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search certificate or service..."
            className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs text-[#1F2937] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
          />
        </div>
      </div>

      {/* Services Grid */}
      {filteredServices.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No matching examination services"
          description={`No service matched "${searchQuery}". Try another keyword or category.`}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredServices.map((svc) => (
            <div
              key={svc.id}
              className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] hover:border-[#3156A5]/40 hover:shadow-[0_4px_12px_rgba(30,58,95,0.06)] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#1E3A5F]/8 text-[#1E3A5F]">
                    {svc.code}
                  </span>
                  <span className="text-xs font-bold text-[#1E3A5F] font-mono">
                    ₹{svc.fee}
                  </span>
                </div>

                <h2 className="text-sm font-bold text-[#1F2937]">{svc.name}</h2>
                <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">
                  {svc.description}
                </p>

                <div className="mt-3 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                  <Clock className="w-3.5 h-3.5 text-[#3156A5] shrink-0" />
                  <span>Estimated: {svc.estimatedTime}</span>
                </div>

                <div className="mt-3 pt-3 border-t border-[#E5EAF1]">
                  <span className="text-[10px] font-semibold uppercase tracking-wider text-[#64748B] block mb-1.5">
                    Required Documents
                  </span>
                  <ul className="space-y-1 text-[11px] text-[#475569]">
                    {svc.requiredDocuments.slice(0, 3).map((doc, idx) => (
                      <li key={idx} className="flex items-start gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#16845B] shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{doc}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-[#E5EAF1] flex items-center justify-between">
                <span className="text-[10px] font-medium text-[#64748B] truncate pr-2">
                  {svc.category}
                </span>
                <button
                  type="button"
                  onClick={() => onApplyService(svc.id)}
                  className="px-3.5 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-colors"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
