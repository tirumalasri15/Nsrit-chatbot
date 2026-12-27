import React, { useState } from 'react';
import {
  FileCheck2,
  Award,
  Search,
  Eye,
  X,
  Clock,
  AlertCircle,
  Truck,
  CheckCircle2,
  ShieldCheck,
  Printer,
  Bot,
} from 'lucide-react';
import {
  AdminProfile,
  ServiceRequest,
  RequestStatus,
  VerifiedCertificate,
  AuditLog,
  StudentProfile,
  NoticeItem,
  CircularRecord,
  BranchItem,
  ServiceItem,
} from '../../types';
import { NSRIT_SERVICES, NSRIT_FAQS } from '../../data/servicesData';
import { StatusBadge } from '../common/StatusBadge';
import { StatCard } from '../common/StatCard';
import { EmptyState } from '../common/EmptyState';
import { ApplicationProgressTracker } from '../common/ApplicationProgressTracker';
import { CoeCircularsAndNotificationsPanel } from './CoeCircularsAndNotificationsPanel';
import { apiClient } from '../../services/apiClient';

interface AdminDashboardProps {
  admin: AdminProfile;
  requests: ServiceRequest[];
  certificates: VerifiedCertificate[];
  auditLogs: AuditLog[];
  students?: StudentProfile[];
  notices?: NoticeItem[];
  circulars?: CircularRecord[];
  branches?: BranchItem[];
  services?: ServiceItem[];
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenCertificatePreview: (certNumber: string) => void;
  onOpenAssistant?: () => void;
  onRequestClick?: (requestId: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  admin,
  requests,
  certificates,
  auditLogs,
  students = [],
  circulars = [],
  branches = [],
  services = NSRIT_SERVICES,
  currentTab,
  onSelectTab,
  onOpenCertificatePreview,
  onOpenAssistant,
  onRequestClick,
}) => {
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentBranchFilter, setStudentBranchFilter] = useState('All');
  const [trackQuery, setTrackQuery] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);

  // Officer Action Dialog
  const [actionModalType, setActionModalType] = useState<'status' | 'request_docs' | 'reject' | null>(null);
  const [targetStatus, setTargetStatus] = useState<RequestStatus>('Under Verification');
  const [officerRemarks, setOfficerRemarks] = useState('');
  const [customCertNumber, setCustomCertNumber] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Computed metrics strictly from live props
  const waitingForApproval = requests.filter(
    (r) => r.status === 'Submitted' || r.status === 'Under Verification'
  );
  const overdueApplications = requests.filter((r) => {
    if (r.status === 'Completed' || r.status === 'Rejected' || r.status === 'Ready') return false;
    const ageDays = (Date.now() - new Date(r.submittedAt).getTime()) / (1000 * 60 * 60 * 24);
    return ageDays > 5;
  });
  const todayStr = new Date().toISOString().split('T')[0];
  const issuedToday = requests.filter(
    (r) =>
      (r.status === 'Ready' || r.status === 'Completed') &&
      r.updatedAt.startsWith(todayStr)
  ).length;
  const toDispatch = requests.filter((r) => r.status === 'Ready');
  const completedCount = requests.filter((r) => r.status === 'Completed').length;
  const inProcessing = requests.filter(
    (r) => r.status === 'Approved' || r.status === 'Processing'
  ).length;
  const totalRevenue = requests.reduce((acc, r) => acc + (r.payment?.amount || 0), 0);

  const filteredRequests = requests.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      return (
        r.id.toLowerCase().includes(q) ||
        r.studentName.toLowerCase().includes(q) ||
        r.rollNumber.toLowerCase().includes(q) ||
        r.serviceName.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const handleOpenActionModal = (
    req: ServiceRequest,
    type: 'status' | 'request_docs' | 'reject',
    newStatus?: RequestStatus
  ) => {
    setSelectedRequest(req);
    setActionModalType(type);
    setOfficerRemarks('');
    setActionError(null);
    if (newStatus) {
      setTargetStatus(newStatus);
      if (newStatus === 'Ready') {
        const prefix = req.serviceCode || 'NSRIT-CERT';
        setCustomCertNumber(`${prefix}-2026-00${Math.floor(1000 + Math.random() * 9000)}`);
      }
    }
  };

  const handleExecuteStatusUpdate = async () => {
    if (!selectedRequest) return;
    setActionLoading(true);
    setActionError(null);

    try {
      if (actionModalType === 'request_docs') {
        await apiClient.updateApplicationStatus(
          selectedRequest.id,
          'Documents Required',
          officerRemarks || 'Additional document scan required by Examination Cell.'
        );
      } else if (actionModalType === 'reject') {
        await apiClient.updateApplicationStatus(
          selectedRequest.id,
          'Rejected',
          officerRemarks || 'Application rejected due to eligibility non-compliance.'
        );
      } else {
        await apiClient.updateApplicationStatus(
          selectedRequest.id,
          targetStatus,
          officerRemarks || `Application moved to ${targetStatus}.`
        );
      }

      setActionModalType(null);
      setSelectedRequest(null);
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update application status.');
    } finally {
      setActionLoading(false);
    }
  };

  const renderRowActions = (req: ServiceRequest) => (
    <div className="flex items-center justify-end gap-1.5 flex-wrap">
      {req.status === 'Submitted' && (
        <button
          type="button"
          onClick={() => handleOpenActionModal(req, 'status', 'Under Verification')}
          className="px-2.5 py-1 rounded-md bg-[#3156A5] text-white font-semibold text-[11px] hover:bg-[#27468A] transition-colors"
        >
          Verify
        </button>
      )}
      {req.status === 'Under Verification' && (
        <>
          <button
            type="button"
            onClick={() => handleOpenActionModal(req, 'status', 'Approved')}
            className="px-2.5 py-1 rounded-md bg-[#16845B] text-white font-semibold text-[11px] hover:bg-[#126B4A] transition-colors"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => handleOpenActionModal(req, 'request_docs')}
            className="px-2.5 py-1 rounded-md bg-[#D99A28]/15 text-[#9A670E] border border-[#D99A28]/35 font-semibold text-[11px] hover:bg-[#D99A28]/25 transition-colors"
          >
            Req. Docs
          </button>
        </>
      )}
      {req.status === 'Approved' && (
        <button
          type="button"
          onClick={() => handleOpenActionModal(req, 'status', 'Processing')}
          className="px-2.5 py-1 rounded-md bg-[#1E3A5F] text-white font-semibold text-[11px] hover:bg-[#152B47] transition-colors"
        >
          Process
        </button>
      )}
      {req.status === 'Processing' && (
        <button
          type="button"
          onClick={() => handleOpenActionModal(req, 'status', 'Ready')}
          className="px-2.5 py-1 rounded-md bg-[#16845B] text-white font-semibold text-[11px] hover:bg-[#126B4A] transition-colors"
        >
          Mark Ready
        </button>
      )}
      {req.status === 'Ready' && (
        <button
          type="button"
          onClick={() => handleOpenActionModal(req, 'status', 'Completed')}
          className="px-2.5 py-1 rounded-md bg-[#1E3A5F] text-white font-semibold text-[11px] hover:bg-[#152B47] transition-colors"
        >
          Dispatch
        </button>
      )}
      {req.status === 'Documents Required' && (
        <button
          type="button"
          onClick={() => handleOpenActionModal(req, 'status', 'Under Verification')}
          className="px-2.5 py-1 rounded-md bg-[#D99A28] text-white font-semibold text-[11px] hover:bg-[#B8801C] transition-colors"
        >
          Re-verify
        </button>
      )}
      {req.status !== 'Completed' && req.status !== 'Rejected' && (
        <button
          type="button"
          onClick={() => handleOpenActionModal(req, 'reject')}
          className="px-2 py-1 rounded-md bg-[#DC5454]/10 text-[#DC5454] font-semibold text-[11px] hover:bg-[#DC5454]/18 transition-colors"
        >
          Reject
        </button>
      )}
      {req.certificateNumber && (
        <button
          type="button"
          onClick={() => onOpenCertificatePreview(req.certificateNumber!)}
          className="px-2 py-1 rounded-md bg-[#F5F7FB] border border-[#E5EAF1] text-[#1E3A5F] font-semibold text-[11px] hover:bg-[#EEF2F8] transition-colors"
        >
          View
        </button>
      )}
      {onRequestClick && (
        <button
          type="button"
          onClick={() => onRequestClick(req.id)}
          className="px-2 py-1 rounded-md bg-white border border-[#E5EAF1] text-[#3156A5] font-semibold text-[11px] hover:bg-[#F5F7FB] transition-colors"
        >
          Docs
        </button>
      )}
    </div>
  );

  // Dynamic service & branch aggregations for Daily Report
  const serviceCounts: Record<string, { count: number; amount: number }> = {};
  for (const r of requests) {
    const key = r.serviceName;
    if (!serviceCounts[key]) serviceCounts[key] = { count: 0, amount: 0 };
    serviceCounts[key].count += 1;
    serviceCounts[key].amount += r.payment?.amount || 0;
  }

  const statusBreakdown = (
    [
      'Submitted',
      'Under Verification',
      'Documents Required',
      'Approved',
      'Processing',
      'Ready',
      'Completed',
      'Rejected',
    ] as RequestStatus[]
  ).map((st) => ({
    status: st,
    count: requests.filter((r) => r.status === st).length,
  }));

  return (
    <div className="space-y-6 pb-10">
      {/* COE Page Header */}
      <div className="bg-white rounded-xl border border-[#E5EAF1] px-5 py-4 shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="w-11 h-11 rounded-xl bg-[#1E3A5F] text-[#F6C453] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg sm:text-xl font-bold text-[#1E3A5F] tracking-tight truncate">
                {admin.designation || 'Controller of Examinations'}
              </h1>
              <span className="px-2 py-0.5 rounded bg-[#1E3A5F]/8 text-[#1E3A5F] font-mono text-[11px] font-semibold">
                {admin.employeeId}
              </span>
            </div>
            <p className="text-xs text-[#64748B] truncate mt-0.5">
              {admin.name} • {admin.department} • Room 104, Administrative Block
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => onSelectTab('approve')}
            className="px-4 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Approvals ({waitingForApproval.length})</span>
          </button>
        </div>
      </div>

      {/* TAB: OVERVIEW */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Waiting for Approval"
              value={waitingForApproval.length}
              sublabel="Submitted & under verification"
              icon={Clock}
              tone="warning"
              onClick={() => onSelectTab('approve')}
            />
            <StatCard
              label="Overdue Applications"
              value={overdueApplications.length}
              sublabel="Open longer than 5 days"
              icon={AlertCircle}
              tone={overdueApplications.length > 0 ? 'danger' : 'neutral'}
              onClick={() => onSelectTab('requests')}
            />
            <StatCard
              label="Certificates Issued Today"
              value={issuedToday}
              sublabel={`${certificates.length} total issued`}
              icon={CheckCircle2}
              tone="success"
              onClick={() => onSelectTab('certificates')}
            />
            <StatCard
              label="Certificates to Dispatch"
              value={toDispatch.length}
              sublabel="Ready for pickup / courier"
              icon={Truck}
              tone="royal"
              onClick={() => onSelectTab('dispatch')}
            />
          </div>

          {/* Certificates to Approve Table */}
          <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5EAF1] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Certificates to Approve</h2>
                <p className="text-xs text-[#64748B]">
                  Review pending applications and advance verification or approval status
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('requests')}
                className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F]"
              >
                View All Requests ({requests.length}) →
              </button>
            </div>

            {waitingForApproval.length === 0 ? (
              <div className="p-6">
                <EmptyState
                  icon={CheckCircle2}
                  title="All caught up"
                  description="There are no applications currently waiting for approval."
                />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-[#F5F7FB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#E5EAF1]">
                    <tr>
                      <th className="px-5 py-3">Certificate / Application</th>
                      <th className="px-4 py-3">Roll Number</th>
                      <th className="px-4 py-3">Student</th>
                      <th className="px-4 py-3">Submitted Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {waitingForApproval.map((req) => (
                      <tr key={req.id} className="hover:bg-[#F5F7FB] transition-colors">
                        <td className="px-5 py-3.5">
                          <span className="font-semibold text-[#1F2937] block">{req.serviceName}</span>
                          <span className="text-[11px] font-mono text-[#64748B]">{req.id}</span>
                        </td>
                        <td className="px-4 py-3.5 font-mono font-semibold text-[#3156A5]">
                          {req.rollNumber}
                        </td>
                        <td className="px-4 py-3.5 text-[#1F2937]">{req.studentName}</td>
                        <td className="px-4 py-3.5 text-[#64748B]">
                          {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={req.status} size="sm" />
                        </td>
                        <td className="px-5 py-3.5 text-right">{renderRowActions(req)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Secondary Row: Dispatch Queue + Recent Audit */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#1E3A5F]">Ready for Dispatch</h3>
                <button
                  type="button"
                  onClick={() => onSelectTab('dispatch')}
                  className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F]"
                >
                  Open queue
                </button>
              </div>
              {toDispatch.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 text-center">No certificates awaiting dispatch.</p>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {toDispatch.slice(0, 4).map((req) => (
                    <div key={req.id} className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs">
                      <div className="min-w-0">
                        <p className="font-semibold text-[#1F2937] truncate">
                          {req.serviceName} • <span className="font-mono text-[#3156A5]">{req.rollNumber}</span>
                        </p>
                        <p className="text-[11px] text-[#64748B] truncate">
                          {req.certificateNumber || req.id} • {req.deliveryMode}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleOpenActionModal(req, 'status', 'Completed')}
                        className="px-3 py-1.5 rounded-lg bg-[#1E3A5F] text-white text-[11px] font-semibold hover:bg-[#152B47] shrink-0"
                      >
                        Dispatch
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-[#1E3A5F]">Recent Activity Log</h3>
                <button
                  type="button"
                  onClick={() => onSelectTab('audit')}
                  className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F]"
                >
                  Full audit
                </button>
              </div>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4 text-center">No audit entries recorded yet.</p>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {auditLogs.slice(0, 4).map((log) => (
                    <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1F2937] truncate">{log.action}</span>
                        <span className="font-mono text-[10px] text-[#3156A5] shrink-0">
                          {log.requestId}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] truncate mt-0.5">{log.remarks}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB: CERTIFICATES TO APPROVE */}
      {currentTab === 'approve' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">Certificates to Approve</h2>
            <p className="text-xs text-[#64748B]">
              {waitingForApproval.length} awaiting scrutiny/approval • {inProcessing} currently approved or processing
            </p>
          </div>

          {waitingForApproval.length === 0 ? (
            <EmptyState
              icon={FileCheck2}
              title="No pending approvals"
              description="Every submitted application has already been processed or rejected."
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[740px]">
                  <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-5 py-3">Request ID</th>
                      <th className="px-4 py-3">Student & Roll No.</th>
                      <th className="px-4 py-3">Certificate Type</th>
                      <th className="px-4 py-3">Forwarded Date</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {waitingForApproval.map((req) => (
                      <tr key={req.id} className="hover:bg-[#F5F7FB]">
                        <td className="px-5 py-3.5 font-mono font-semibold text-[#3156A5]">
                          {req.id}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-[#1F2937] block">{req.studentName}</span>
                          <span className="font-mono text-[11px] text-[#64748B]">
                            {req.rollNumber} • {req.branch}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 font-medium text-[#1F2937]">
                          {req.serviceName}
                        </td>
                        <td className="px-4 py-3.5 text-[#64748B]">
                          {new Date(req.updatedAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={req.status} size="sm" />
                        </td>
                        <td className="px-5 py-3.5 text-right">{renderRowActions(req)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: STUDENT REQUESTS */}
      {currentTab === 'requests' && (
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
              {[
                'All',
                'Submitted',
                'Under Verification',
                'Documents Required',
                'Approved',
                'Processing',
                'Ready',
                'Completed',
                'Rejected',
              ].map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors ${
                    statusFilter === st
                      ? 'bg-[#3156A5] text-white'
                      : 'bg-[#F5F7FB] text-[#64748B] hover:text-[#1E3A5F]'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            <div className="relative w-full xl:w-72 shrink-0">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search roll no, name, request ID..."
                className="w-full pl-9 pr-3 py-2 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs text-[#1F2937] focus:outline-none focus:bg-white focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
              />
            </div>
          </div>

          <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[780px]">
                <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3">Request ID</th>
                    <th className="px-4 py-3">Student</th>
                    <th className="px-4 py-3">Service</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-4 py-3">Fee</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF1]">
                  {filteredRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-[#F5F7FB] transition-colors">
                      <td className="px-5 py-3.5">
                        <span className="font-mono font-semibold text-[#3156A5] block">{req.id}</span>
                        <span className="text-[10px] text-[#64748B]">
                          {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-[#1F2937] block">{req.studentName}</span>
                        <span className="text-[11px] font-mono text-[#64748B]">
                          {req.rollNumber} • {req.branch}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-medium text-[#1F2937] block">{req.serviceName}</span>
                        <span className="text-[10px] text-[#64748B]">{req.deliveryMode}</span>
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusBadge status={req.status} size="sm" />
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#1F2937]">
                        ₹{req.payment.amount}
                      </td>
                      <td className="px-5 py-3.5 text-right">{renderRowActions(req)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: STUDENT LIST */}
      {currentTab === 'students' &&
        (() => {
          const branches = ['All', ...Array.from(new Set(students.map((s) => s.branchCode)))];
          const filteredStudents = students.filter((s) => {
            if (studentBranchFilter !== 'All' && s.branchCode !== studentBranchFilter) return false;
            if (!studentSearch.trim()) return true;
            const q = studentSearch.toLowerCase().trim();
            return (
              s.rollNumber.toLowerCase().includes(q) ||
              s.name.toLowerCase().includes(q) ||
              s.email.toLowerCase().includes(q) ||
              s.phone.toLowerCase().includes(q) ||
              s.branch.toLowerCase().includes(q) ||
              s.branchCode.toLowerCase().includes(q)
            );
          });
          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1E3A5F]">
                    Student List ({students.length} Records)
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Showing {filteredStudents.length} matching records across {branches.length - 1} branches
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={studentSearch}
                      onChange={(e) => setStudentSearch(e.target.value)}
                      placeholder="Search roll no, name, email..."
                      className="pl-9 pr-3 py-2 rounded-lg border border-[#E5EAF1] text-xs bg-white w-60 focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                    />
                  </div>
                  <select
                    value={studentBranchFilter}
                    onChange={(e) => setStudentBranchFilter(e.target.value)}
                    className="px-3 py-2 rounded-lg border border-[#E5EAF1] text-xs font-medium bg-white text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20"
                  >
                    {branches.map((b) => (
                      <option key={b} value={b}>
                        {b === 'All' ? 'All Branches' : b}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse text-xs min-w-[760px]">
                    <thead className="bg-[#F5F7FB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#E5EAF1]">
                      <tr>
                        <th className="px-4 py-3">Roll Number</th>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Branch</th>
                        <th className="px-4 py-3">Batch</th>
                        <th className="px-4 py-3">Gender</th>
                        <th className="px-4 py-3">CGPA</th>
                        <th className="px-4 py-3">Email</th>
                        <th className="px-4 py-3">Phone</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E5EAF1]">
                      {filteredStudents.slice(0, 100).map((s) => (
                        <tr key={s.id} className="hover:bg-[#F5F7FB]">
                          <td className="px-4 py-2.5 font-mono font-semibold text-[#3156A5]">
                            {s.rollNumber}
                          </td>
                          <td className="px-4 py-2.5 font-medium text-[#1F2937]">{s.name}</td>
                          <td className="px-4 py-2.5">
                            <span className="px-2 py-0.5 rounded bg-[#1E3A5F]/8 text-[#1E3A5F] font-semibold text-[10px]">
                              {s.branchCode}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B]">
                            {s.batch || `${s.admissionYear}-${s.completionYear}`}
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B]">{s.gender}</td>
                          <td className="px-4 py-2.5 font-mono font-semibold text-[#16845B]">
                            {s.cgpa.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B]">{s.email}</td>
                          <td className="px-4 py-2.5 font-mono text-[#64748B]">{s.phone}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {filteredStudents.length > 100 && (
                  <div className="px-4 py-2.5 bg-[#F5F7FB] border-t border-[#E5EAF1] text-[11px] text-[#64748B]">
                    Showing first 100 of {filteredStudents.length} records. Use search or branch filter to narrow results.
                  </div>
                )}
              </div>
            </div>
          );
        })()}

      {/* TAB: ANNOUNCEMENTS & CIRCULAR MANAGEMENT */}
      {currentTab === 'announcements' && (
        <CoeCircularsAndNotificationsPanel circulars={circulars} branches={branches} />
      )}

      {/* TAB: HELP DESK */}
      {currentTab === 'helpdesk' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1E3A5F]">Examination Help Desk & FAQs</h2>
              <p className="text-xs text-[#64748B]">
                Standard operating guidance for student certificate inquiries
              </p>
            </div>
            {onOpenAssistant && (
              <button
                type="button"
                onClick={onOpenAssistant}
                className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold flex items-center gap-1.5 self-start sm:self-auto"
              >
                <Bot className="w-4 h-4 text-[#F6C453]" />
                <span>Open EMS Assistant</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {NSRIT_FAQS.map((faq) => (
              <div
                key={faq.id}
                className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]"
              >
                <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#3156A5]/10 text-[#3156A5]">
                  {faq.category}
                </span>
                <h3 className="text-sm font-semibold text-[#1F2937] mt-2">{faq.question}</h3>
                <p className="text-xs text-[#64748B] mt-1.5 leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: DISPATCH & COLLECTION */}
      {currentTab === 'dispatch' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">Dispatch & Collection</h2>
            <p className="text-xs text-[#64748B]">
              {toDispatch.length} certificates ready for counter pickup or courier • {completedCount} completed
            </p>
          </div>

          {toDispatch.length === 0 ? (
            <EmptyState
              icon={Truck}
              title="No certificates ready for dispatch"
              description="Approved certificates will appear here once marked Ready by the Examination Cell."
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] font-semibold uppercase tracking-wider text-[11px]">
                    <tr>
                      <th className="px-5 py-3">Certificate No.</th>
                      <th className="px-4 py-3">Candidate</th>
                      <th className="px-4 py-3">Service</th>
                      <th className="px-4 py-3">Delivery Mode</th>
                      <th className="px-4 py-3">Status</th>
                      <th className="px-5 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {toDispatch.map((req) => (
                      <tr key={req.id} className="hover:bg-[#F5F7FB]">
                        <td className="px-5 py-3.5 font-mono font-semibold text-[#16845B]">
                          {req.certificateNumber || req.id}
                        </td>
                        <td className="px-4 py-3.5">
                          <span className="font-semibold text-[#1F2937] block">{req.studentName}</span>
                          <span className="font-mono text-[11px] text-[#64748B]">{req.rollNumber}</span>
                        </td>
                        <td className="px-4 py-3.5 text-[#1F2937]">{req.serviceName}</td>
                        <td className="px-4 py-3.5 text-[#64748B]">{req.deliveryMode}</td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={req.status} size="sm" />
                        </td>
                        <td className="px-5 py-3.5 text-right">{renderRowActions(req)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB: SERVICES & FEES */}
      {currentTab === 'services' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">Services & Fee Schedule</h2>
            <p className="text-xs text-[#64748B]">
              Official NSRIT Examination Cell statutory fees and processing timelines
            </p>
          </div>
          <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[680px]">
                <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3">Code</th>
                    <th className="px-4 py-3">Service Name</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3">Processing Time</th>
                    <th className="px-5 py-3 text-right">Statutory Fee</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF1]">
                  {services.map((svc) => (
                    <tr key={svc.code} className="hover:bg-[#F5F7FB]">
                      <td className="px-5 py-3 font-mono font-semibold text-[#3156A5]">
                        {svc.code}
                      </td>
                      <td className="px-4 py-3 font-semibold text-[#1F2937]">{svc.name}</td>
                      <td className="px-4 py-3 text-[#64748B]">{svc.category}</td>
                      <td className="px-4 py-3 text-[#64748B]">{svc.estimatedTime}</td>
                      <td className="px-5 py-3 text-right font-mono font-bold text-[#1E3A5F]">
                        ₹{svc.fee}.00
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB: DAILY REPORT */}
      {currentTab === 'report' && (
        <div className="space-y-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1E3A5F]">Daily Examination Report</h2>
              <p className="text-xs text-[#64748B]">
                Live summary computed from current portal records
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="px-3.5 py-2 rounded-lg bg-white border border-[#E5EAF1] hover:bg-[#F5F7FB] text-xs font-semibold text-[#1E3A5F] flex items-center gap-1.5 no-print"
            >
              <Printer className="w-4 h-4" />
              <span>Print Report</span>
            </button>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Total Applications" value={requests.length} tone="navy" />
            <StatCard label="Issued Certificates" value={certificates.length} tone="success" />
            <StatCard label="Total Fee Collected" value={`₹${totalRevenue.toLocaleString()}`} tone="royal" />
            <StatCard label="Registered Students" value={students.length} tone="neutral" />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            <div className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
              <h3 className="text-sm font-bold text-[#1E3A5F] mb-4">Applications by Status</h3>
              <div className="space-y-3">
                {statusBreakdown.map((item) => {
                  const pct = requests.length ? Math.round((item.count / requests.length) * 100) : 0;
                  return (
                    <div key={item.status} className="text-xs">
                      <div className="flex items-center justify-between mb-1">
                        <StatusBadge status={item.status} size="sm" />
                        <span className="font-mono font-semibold text-[#1F2937]">
                          {item.count} ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[#F5F7FB] overflow-hidden">
                        <div className="h-full bg-[#3156A5] rounded-full" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
              <h3 className="text-sm font-bold text-[#1E3A5F] mb-4">Applications by Service</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#F5F7FB] text-[10px] font-semibold uppercase text-[#64748B]">
                    <tr>
                      <th className="px-3 py-2">Service</th>
                      <th className="px-3 py-2 text-right">Count</th>
                      <th className="px-3 py-2 text-right">Fee Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {Object.entries(serviceCounts).map(([svcName, data]) => (
                      <tr key={svcName}>
                        <td className="px-3 py-2.5 font-medium text-[#1F2937]">{svcName}</td>
                        <td className="px-3 py-2.5 text-right font-mono text-[#64748B]">{data.count}</td>
                        <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#1E3A5F]">
                          ₹{data.amount.toLocaleString()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB: TRACK APPLICATION */}
      {currentTab === 'track' &&
        (() => {
          const matched = trackQuery.trim()
            ? requests.filter(
                (r) =>
                  r.id.toLowerCase().includes(trackQuery.toLowerCase().trim()) ||
                  r.rollNumber.toLowerCase().includes(trackQuery.toLowerCase().trim()) ||
                  r.studentName.toLowerCase().includes(trackQuery.toLowerCase().trim())
              )
            : requests.slice(0, 6);

          return (
            <div className="space-y-4">
              <div>
                <h2 className="text-lg font-bold text-[#1E3A5F]">Track Application</h2>
                <p className="text-xs text-[#64748B]">
                  Search by Request ID, student roll number, or candidate name
                </p>
              </div>

              <div className="relative max-w-lg">
                <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={trackQuery}
                  onChange={(e) => setTrackQuery(e.target.value)}
                  placeholder="Enter Request ID (e.g. EMS-2026-00124) or Roll No..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg bg-white border border-[#E5EAF1] text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                />
              </div>

              {matched.length === 0 ? (
                <EmptyState
                  icon={Search}
                  title="No matching application found"
                  description={`No request matched "${trackQuery}".`}
                />
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                  {matched.map((req) => (
                    <div
                      key={req.id}
                      className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] space-y-4"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="font-mono text-xs font-semibold text-[#3156A5]">
                            {req.id}
                          </span>
                          <h3 className="text-sm font-semibold text-[#1F2937] truncate">
                            {req.serviceName}
                          </h3>
                          <p className="text-xs text-[#64748B]">
                            {req.studentName} ({req.rollNumber})
                          </p>
                        </div>
                        <StatusBadge status={req.status} size="sm" />
                      </div>
                      <ApplicationProgressTracker status={req.status} compact />
                      <div className="pt-3 border-t border-[#E5EAF1] flex items-center justify-between gap-2">
                        <span className="text-[11px] text-[#64748B]">{req.deliveryMode}</span>
                        {renderRowActions(req)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

      {/* TAB: ISSUED CERTIFICATES */}
      {currentTab === 'certificates' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-[#1E3A5F]">Issued Certificates Registry</h2>
              <p className="text-xs text-[#64748B]">
                All digitally signed credentials verified by the Controller of Examinations
              </p>
            </div>
            <span className="text-xs font-semibold text-[#16845B] font-mono">
              {certificates.length} Issued
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {certificates.map((c) => (
              <div
                key={c.certificateNumber}
                className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="font-mono font-semibold text-xs text-[#3156A5]">
                      {c.certificateNumber}
                    </span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#16845B]/10 text-[#16845B]">
                      Verified
                    </span>
                  </div>
                  <h4 className="text-sm font-semibold text-[#1F2937]">{c.serviceType}</h4>
                  <p className="text-xs text-[#64748B] mt-0.5">
                    {c.studentName} ({c.rollNumber}) • {c.branch}
                  </p>
                  <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#64748B]">
                    <div>
                      CGPA: <strong className="text-[#1F2937] font-mono">{c.cgpa.toFixed(2)}</strong>
                    </div>
                    <div>
                      Issue Date: <strong className="text-[#1F2937]">{c.issueDate}</strong>
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t border-[#E5EAF1] flex items-center justify-between">
                  <span className="text-[11px] font-medium text-[#16845B] truncate pr-2">
                    {c.division}
                  </span>
                  <button
                    type="button"
                    onClick={() => onOpenCertificatePreview(c.certificateNumber)}
                    className="px-3 py-1.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center gap-1 shrink-0"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>View</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB: AUDIT TRAIL LOGS */}
      {currentTab === 'audit' && (
        <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#E5EAF1]">
            <h2 className="text-sm font-bold text-[#1E3A5F]">Audit Trail Logs</h2>
            <p className="text-xs text-[#64748B]">
              Chronological record of verification decisions, status updates, and certificate issuance
            </p>
          </div>

          <div className="divide-y divide-[#E5EAF1]">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="px-5 py-3.5 flex flex-col sm:flex-row sm:items-start justify-between gap-2 text-xs hover:bg-[#F5F7FB]"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-[#1F2937]">{log.action}</span>
                    {log.requestId && (
                      <span className="font-mono text-[11px] text-[#3156A5]">{log.requestId}</span>
                    )}
                    {log.studentRoll && (
                      <span className="font-mono text-[11px] text-[#64748B]">
                        ({log.studentRoll})
                      </span>
                    )}
                  </div>
                  <p className="text-[#64748B] mt-0.5">{log.remarks}</p>
                  <span className="text-[10px] text-[#64748B]">
                    {log.adminName} • {log.adminRole}
                  </span>
                </div>
                <span className="text-[11px] font-mono text-[#64748B] shrink-0">
                  {new Date(log.timestamp).toLocaleString('en-GB', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* OFFICER ACTION DIALOG */}
      {actionModalType && selectedRequest && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActionModalType(null);
          }}
        >
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-[#E5EAF1] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
              <h3 className="text-sm font-bold text-[#1E3A5F]">
                {actionModalType === 'request_docs'
                  ? 'Request Replacement Documents'
                  : actionModalType === 'reject'
                  ? 'Reject Application'
                  : `Update Status: ${targetStatus}`}
              </h3>
              <button
                type="button"
                onClick={() => setActionModalType(null)}
                className="p-1 text-[#64748B] hover:text-[#1F2937]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs space-y-1">
              <p className="text-[#1F2937]">
                <strong>Applicant:</strong> {selectedRequest.studentName} ({selectedRequest.rollNumber})
              </p>
              <p className="text-[#1F2937]">
                <strong>Service:</strong> {selectedRequest.serviceName}
              </p>
            </div>

            {actionModalType === 'status' && targetStatus === 'Ready' && (
              <div>
                <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1">
                  Certificate Serial Number
                </label>
                <input
                  type="text"
                  value={customCertNumber}
                  onChange={(e) => setCustomCertNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] font-mono text-xs font-semibold text-[#16845B] focus:outline-none focus:ring-2 focus:ring-[#16845B]/20 focus:border-[#16845B]"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1">
                Officer Remarks
              </label>
              <textarea
                rows={3}
                value={officerRemarks}
                onChange={(e) => setOfficerRemarks(e.target.value)}
                placeholder={
                  actionModalType === 'request_docs'
                    ? 'Specify which document needs to be re-uploaded...'
                    : actionModalType === 'reject'
                    ? 'State the reason for rejection...'
                    : 'Add verification or dispatch notes...'
                }
                className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
              />
            </div>

            {actionError && (
              <div className="p-3 rounded-lg bg-[#DC5454]/10 border border-[#DC5454]/25 text-xs text-[#DC5454]">
                {actionError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5EAF1]">
              <button
                type="button"
                onClick={() => setActionModalType(null)}
                className="px-4 py-2 rounded-lg bg-[#F5F7FB] text-[#1F2937] text-xs font-semibold hover:bg-[#E5EAF1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleExecuteStatusUpdate}
                className={`px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-50 ${
                  actionModalType === 'reject'
                    ? 'bg-[#DC5454] hover:bg-[#B83B3B]'
                    : actionModalType === 'request_docs'
                    ? 'bg-[#D99A28] hover:bg-[#B8801C]'
                    : 'bg-[#3156A5] hover:bg-[#27468A]'
                }`}
              >
                {actionLoading ? 'Updating...' : 'Confirm Action'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
