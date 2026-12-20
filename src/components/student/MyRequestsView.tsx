import React, { useState } from 'react';
import {
  FileText,
  Search,
  ArrowRight,
  Award,
  AlertTriangle,
  Printer,
  FilePlus2,
  LayoutGrid,
  List,
} from 'lucide-react';
import { ServiceRequest } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { EmptyState } from '../common/EmptyState';
import { ApplicationProgressTracker } from '../common/ApplicationProgressTracker';

interface MyRequestsViewProps {
  requests: ServiceRequest[];
  onRequestClick: (requestId: string) => void;
  onApplyService: () => void;
  onOpenCertificatePreview?: (certNumber: string) => void;
  onOpenReceiptPreview?: (request: ServiceRequest) => void;
}

export const MyRequestsView: React.FC<MyRequestsViewProps> = ({
  requests,
  onRequestClick,
  onApplyService,
  onOpenCertificatePreview,
  onOpenReceiptPreview,
}) => {
  const [filterTab, setFilterTab] = useState<'all' | 'active' | 'action_required' | 'completed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');

  const filteredRequests = requests.filter((req) => {
    if (filterTab === 'active') {
      if (req.status === 'Completed' || req.status === 'Rejected') return false;
    } else if (filterTab === 'action_required') {
      if (req.status !== 'Documents Required') return false;
    } else if (filterTab === 'completed') {
      if (req.status !== 'Completed' && req.status !== 'Ready') return false;
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        req.id.toLowerCase().includes(q) ||
        req.serviceName.toLowerCase().includes(q) ||
        req.status.toLowerCase().includes(q) ||
        (req.certificateNumber && req.certificateNumber.toLowerCase().includes(q))
      );
    }
    return true;
  });

  const tabs = [
    { id: 'all' as const, label: 'All Applications', count: requests.length },
    {
      id: 'active' as const,
      label: 'In Progress',
      count: requests.filter((r) => r.status !== 'Completed' && r.status !== 'Rejected').length,
    },
    {
      id: 'action_required' as const,
      label: 'Action Required',
      count: requests.filter((r) => r.status === 'Documents Required').length,
      urgent: true,
    },
    {
      id: 'completed' as const,
      label: 'Ready / Completed',
      count: requests.filter((r) => r.status === 'Completed' || r.status === 'Ready').length,
    },
  ];

  return (
    <div className="space-y-6 pb-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
            My Applications
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Track live processing stages, respond to verification remarks, and view receipts.
          </p>
        </div>

        <button
          type="button"
          onClick={onApplyService}
          className="px-4 py-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs self-start sm:self-auto transition-colors"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Apply Now</span>
        </button>
      </div>

      {/* Control Bar */}
      <div className="bg-white p-4 rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                  filterTab === tab.id
                    ? 'bg-[#3156A5] text-white'
                    : tab.urgent && tab.count > 0
                    ? 'bg-[#D99A28]/12 text-[#9A670E] border border-[#D99A28]/35'
                    : 'bg-[#F5F7FB] text-[#64748B] hover:text-[#1E3A5F]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-semibold leading-none ${
                    filterTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-[#1F2937] border border-[#E5EAF1]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          <div className="hidden sm:flex items-center gap-1 bg-[#F5F7FB] p-1 rounded-lg border border-[#E5EAF1] shrink-0">
            <button
              type="button"
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'cards' ? 'bg-white text-[#3156A5] shadow-2xs' : 'text-[#64748B]'
              }`}
              title="Card View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-md transition-colors ${
                viewMode === 'table' ? 'bg-white text-[#3156A5] shadow-2xs' : 'text-[#64748B]'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-2.5" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Application ID, service name, status, or certificate number..."
            className="w-full pl-10 pr-4 py-2 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs text-[#1F2937] placeholder-[#64748B] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
          />
        </div>
      </div>

      {/* Results */}
      {filteredRequests.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No matching applications"
          description={
            searchQuery
              ? `No applications matched "${searchQuery}". Try another Application ID or service name.`
              : 'There are no applications under this filter.'
          }
          actionLabel="Apply for Examination Service"
          onAction={onApplyService}
        />
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className={`bg-white rounded-xl border p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] hover:shadow-[0_4px_12px_rgba(30,58,95,0.06)] transition-all flex flex-col justify-between ${
                req.status === 'Documents Required'
                  ? 'border-[#D99A28]/50'
                  : req.status === 'Ready'
                  ? 'border-[#16845B]/40'
                  : 'border-[#E5EAF1]'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div className="min-w-0">
                    <span className="text-[11px] font-mono font-semibold text-[#3156A5] block">
                      {req.id}
                    </span>
                    <h3 className="text-sm font-semibold text-[#1F2937] mt-0.5 truncate">
                      {req.serviceName}
                    </h3>
                  </div>
                  <StatusBadge status={req.status} size="sm" />
                </div>

                <div className="my-4 pt-3 border-t border-[#E5EAF1]">
                  <ApplicationProgressTracker status={req.status} compact />
                </div>

                {req.status === 'Documents Required' && req.remarks && (
                  <div className="mb-3 p-3 rounded-lg bg-[#D99A28]/10 border border-[#D99A28]/30 text-xs text-[#7C530A] flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-[#B47B15] shrink-0 mt-0.5" />
                    <p className="line-clamp-2 text-[11px] leading-relaxed">{req.remarks}</p>
                  </div>
                )}

                {req.certificateNumber && (
                  <div className="mb-3 px-3 py-2 rounded-lg bg-[#16845B]/8 border border-[#16845B]/20 flex items-center justify-between text-xs gap-2">
                    <span className="text-[11px] font-medium text-[#126B4A] flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-[#16845B]" />
                      Certificate No.
                    </span>
                    <span className="font-mono font-semibold text-[#126B4A] text-[11px] truncate">
                      {req.certificateNumber}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-xs text-[#64748B] pt-2 border-t border-[#E5EAF1]">
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider">Submitted</span>
                    <span className="font-medium text-[#1F2937]">
                      {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase tracking-wider">Delivery</span>
                    <span className="font-medium text-[#1F2937] truncate block">
                      {req.deliveryMode}
                    </span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E5EAF1] flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onOpenReceiptPreview?.(req)}
                  className="text-xs font-medium text-[#64748B] hover:text-[#1E3A5F] flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Receipt</span>
                </button>

                <div className="flex items-center gap-2">
                  {req.certificateNumber && (
                    <button
                      type="button"
                      onClick={() => onOpenCertificatePreview?.(req.certificateNumber!)}
                      className="px-3 py-1.5 rounded-lg bg-[#16845B]/10 text-[#16845B] hover:bg-[#16845B]/18 text-xs font-semibold transition-colors"
                    >
                      Certificate
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => onRequestClick(req.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                  >
                    <span>Track</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="px-5 py-3">Application ID</th>
                  <th className="px-4 py-3">Service Name</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Delivery</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF1]">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-[#F5F7FB] transition-colors">
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#3156A5]">
                      {req.id}
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-[#1F2937] block">{req.serviceName}</span>
                      {req.certificateNumber && (
                        <span className="text-[10px] font-mono text-[#16845B]">
                          Cert: {req.certificateNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B]">
                      {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-3.5 text-[#64748B]">{req.deliveryMode}</td>
                    <td className="px-4 py-3.5">
                      <StatusBadge status={req.status} size="sm" />
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-2">
                        {req.certificateNumber && (
                          <button
                            type="button"
                            onClick={() => onOpenCertificatePreview?.(req.certificateNumber!)}
                            className="px-2.5 py-1 rounded-md bg-[#16845B]/10 text-[#16845B] hover:bg-[#16845B]/20 text-[11px] font-semibold"
                          >
                            Certificate
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onRequestClick(req.id)}
                          className="px-2.5 py-1 rounded-md bg-[#3156A5]/10 text-[#3156A5] hover:bg-[#3156A5] hover:text-white font-semibold text-[11px] transition-colors"
                        >
                          Track
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
