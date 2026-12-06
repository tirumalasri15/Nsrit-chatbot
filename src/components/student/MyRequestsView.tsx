import React, { useState } from 'react';
import {
  FileCheck2,
  Search,
  Filter,
  ArrowRight,
  ExternalLink,
  Award,
  AlertTriangle,
  Clock,
  Printer,
  FilePlus,
  LayoutGrid,
  List,
} from 'lucide-react';
import { ServiceRequest } from '../../types';
import { StatusBadge } from '../common/StatusBadge';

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
    // Filter Tab
    if (filterTab === 'active') {
      if (req.status === 'Completed' || req.status === 'Rejected') return false;
    } else if (filterTab === 'action_required') {
      if (req.status !== 'Documents Required') return false;
    } else if (filterTab === 'completed') {
      if (req.status !== 'Completed' && req.status !== 'Ready') return false;
    }

    // Search Query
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

  return (
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-display tracking-tight">
            My Examination Service Requests
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Monitor real-time progress, official review remarks, and collect certificates.
          </p>
        </div>

        <button
          onClick={onApplyService}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-2 self-start sm:self-auto transition-colors"
        >
          <FilePlus className="w-4 h-4" />
          <span>Apply for New Service</span>
        </button>
      </div>

      {/* Control Bar: Tabs + Search + View Switch */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* Filter Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
            {[
              { id: 'all', label: 'All Requests', count: requests.length },
              {
                id: 'active',
                label: 'In-Progress',
                count: requests.filter((r) => r.status !== 'Completed' && r.status !== 'Rejected').length,
              },
              {
                id: 'action_required',
                label: 'Action Required',
                count: requests.filter((r) => r.status === 'Documents Required').length,
                urgent: true,
              },
              {
                id: 'completed',
                label: 'Ready / Completed',
                count: requests.filter((r) => r.status === 'Completed' || r.status === 'Ready').length,
              },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilterTab(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-1.5 transition-colors ${
                  filterTab === tab.id
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : tab.urgent && tab.count > 0
                    ? 'bg-amber-100 text-amber-900 border border-amber-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                    filterTab === tab.id
                      ? 'bg-white/20 text-white'
                      : 'bg-white text-slate-700 border border-slate-200'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* View Toggle */}
          <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              onClick={() => setViewMode('cards')}
              className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                viewMode === 'cards' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-500'
              }`}
              title="Cards View"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('table')}
              className={`p-1.5 rounded-lg text-xs font-medium transition-colors ${
                viewMode === 'table' ? 'bg-white text-blue-600 shadow-2xs' : 'text-slate-500'
              }`}
              title="Table View"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Request ID (e.g. EMS-2026-00124), Service Name, or Certificate number..."
            className="w-full pl-10 pr-4 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
          />
        </div>
      </div>

      {/* Requests Content Area */}
      {filteredRequests.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-6 space-y-3">
          <FileCheck2 className="w-12 h-12 text-slate-300 mx-auto stroke-1" />
          <h3 className="text-sm font-bold text-slate-800">No matching requests found</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            {searchQuery
              ? `No requests matched your search "${searchQuery}".`
              : 'You have no applications under this filter.'}
          </p>
          <button
            onClick={onApplyService}
            className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
          >
            Apply for Examination Service
          </button>
        </div>
      ) : viewMode === 'cards' ? (
        /* CARDS VIEW */
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredRequests.map((req) => (
            <div
              key={req.id}
              className={`p-5 rounded-3xl bg-white border transition-all shadow-xs hover:shadow-md flex flex-col justify-between ${
                req.status === 'Documents Required'
                  ? 'border-amber-300 ring-2 ring-amber-100'
                  : req.status === 'Ready'
                  ? 'border-emerald-300 ring-2 ring-emerald-50'
                  : 'border-slate-200/80 hover:border-blue-200'
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-3">
                  <div>
                    <span className="text-[11px] font-mono font-bold text-blue-700 block">
                      {req.id}
                    </span>
                    <h3 className="text-sm font-bold text-slate-900 mt-0.5">{req.serviceName}</h3>
                  </div>
                  <StatusBadge status={req.status} size="sm" />
                </div>

                {/* Urgent Callout if documents required */}
                {req.status === 'Documents Required' && (
                  <div className="mb-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-bold">Action Required:</span>
                      <p className="text-[11px] text-amber-800 mt-0.5 line-clamp-2">
                        {req.remarks || 'Please upload the requested supporting documents.'}
                      </p>
                    </div>
                  </div>
                )}

                {/* Certificate Number Pill */}
                {req.certificateNumber && (
                  <div className="mb-3 p-2.5 rounded-xl bg-emerald-50/80 border border-emerald-200 flex items-center justify-between text-xs">
                    <span className="text-[11px] font-semibold text-emerald-800 flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-emerald-600" />
                      Cert No:
                    </span>
                    <span className="font-mono font-bold text-emerald-900 text-xs">
                      {req.certificateNumber}
                    </span>
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-500 py-2 border-t border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Submitted:</span>
                    <span className="font-medium text-slate-700">
                      {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Delivery Mode:</span>
                    <span className="font-medium text-slate-700 truncate block">
                      {req.deliveryMode}
                    </span>
                  </div>
                </div>
              </div>

              {/* Card Bottom Actions */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                <button
                  onClick={() => onOpenReceiptPreview?.(req)}
                  className="p-1.5 text-slate-400 hover:text-slate-700 text-xs flex items-center gap-1"
                  title="View Receipt"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Receipt</span>
                </button>

                <div className="flex items-center gap-2">
                  {req.certificateNumber && (
                    <button
                      onClick={() => onOpenCertificatePreview?.(req.certificateNumber!)}
                      className="px-3 py-1.5 rounded-xl bg-emerald-100 text-emerald-800 hover:bg-emerald-200 text-xs font-bold transition-colors"
                    >
                      Certificate
                    </button>
                  )}
                  <button
                    onClick={() => onRequestClick(req.id)}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                  >
                    <span>View Timeline</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        /* TABLE VIEW */
        <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="px-5 py-3.5">Request ID</th>
                  <th className="px-4 py-3.5">Service Name</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Delivery</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredRequests.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-5 py-4 font-mono font-bold text-blue-700">{req.id}</td>
                    <td className="px-4 py-4">
                      <span className="font-bold text-slate-900 block">{req.serviceName}</span>
                      {req.certificateNumber && (
                        <span className="text-[10px] font-mono text-emerald-700">
                          Cert: {req.certificateNumber}
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-slate-500">
                      {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="px-4 py-4">
                      <StatusBadge status={req.status} size="sm" />
                    </td>
                    <td className="px-4 py-4 text-slate-600">{req.deliveryMode}</td>
                    <td className="px-5 py-4 text-right">
                      <button
                        onClick={() => onRequestClick(req.id)}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white font-bold text-xs transition-colors"
                      >
                        Inspect
                      </button>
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
