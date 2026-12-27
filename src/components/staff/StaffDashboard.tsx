import React, { useState } from 'react';
import {
  FileText,
  Clock,
  FileCheck2,
  Award,
  Search,
  Eye,
  Check,
  X,
  AlertTriangle,
  Bell,
  ArrowRight,
  User,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import {
  StaffProfile,
  ServiceRequest,
  VerifiedCertificate,
  StudentProfile,
  AuditLog,
  NotificationItem,
} from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { StatCard } from '../common/StatCard';
import { EmptyState } from '../common/EmptyState';
import { ApplicationProgressTracker } from '../common/ApplicationProgressTracker';
import { apiClient } from '../../services/apiClient';

interface StaffDashboardProps {
  staff: StaffProfile;
  requests: ServiceRequest[];
  certificates: VerifiedCertificate[];
  students: StudentProfile[];
  auditLogs: AuditLog[];
  notifications?: NotificationItem[];
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenCertificatePreview: (certNumber: string) => void;
  onRequestClick: (requestId: string) => void;
}

export const StaffDashboard: React.FC<StaffDashboardProps> = ({
  staff,
  requests,
  certificates,
  students,
  auditLogs,
  notifications = [],
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  currentTab,
  onSelectTab,
  onOpenCertificatePreview,
  onRequestClick,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentBranchFilter, setStudentBranchFilter] = useState('All');
  const [certSearch, setCertSearch] = useState('');
  const [trackQuery, setTrackQuery] = useState('');

  // Resubmission / Action Dialog State
  const [actionRequest, setActionRequest] = useState<ServiceRequest | null>(null);
  const [actionType, setActionType] = useState<'start_verify' | 'request_docs' | null>(null);
  const [remarks, setRemarks] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Computed metrics strictly from existing store records
  const pendingVerification = requests.filter(
    (r) => r.status === 'Submitted' || r.status === 'Under Verification'
  );
  const docsRequired = requests.filter((r) => r.status === 'Documents Required');
  const verificationQueue = requests.filter(
    (r) =>
      r.status === 'Submitted' ||
      r.status === 'Under Verification' ||
      r.status === 'Documents Required'
  );

  const recentRequests = [...requests]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);

  const filteredApplications = requests.filter((r) => {
    if (statusFilter !== 'All' && r.status !== statusFilter) return false;
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      r.id.toLowerCase().includes(q) ||
      r.studentName.toLowerCase().includes(q) ||
      r.rollNumber.toLowerCase().includes(q) ||
      r.serviceName.toLowerCase().includes(q)
    );
  });

  // Derive live staff notifications from requests needing attention
  const staffNotifications = verificationQueue.map((req) => ({
    id: req.id,
    title:
      req.status === 'Submitted'
        ? `New Application: ${req.serviceName}`
        : req.status === 'Documents Required'
        ? `Awaiting Resubmission: ${req.serviceName}`
        : `Pending Scrutiny: ${req.serviceName}`,
    message: `${req.studentName} (${req.rollNumber}) • ${
      req.remarks || 'Ready for staff document verification.'
    }`,
    status: req.status,
    timestamp: req.updatedAt,
    tone:
      req.status === 'Documents Required'
        ? ('warning' as const)
        : req.status === 'Submitted'
        ? ('royal' as const)
        : ('navy' as const),
  }));

  const handleOpenAction = (req: ServiceRequest, type: 'start_verify' | 'request_docs') => {
    setActionRequest(req);
    setActionType(type);
    setRemarks('');
    setActionError(null);
  };

  const handleConfirmAction = async () => {
    if (!actionRequest || !actionType) return;
    setActionLoading(true);
    setActionError(null);
    try {
      if (actionType === 'start_verify') {
        await apiClient.updateApplicationStatus(
          actionRequest.id,
          'Under Verification',
          remarks || 'Application picked up for document verification by Examination Cell staff.'
        );
      } else {
        await apiClient.updateApplicationStatus(
          actionRequest.id,
          'Documents Required',
          remarks || 'Please upload clear scanned replacement documents for verification.'
        );
      }
      setActionRequest(null);
      setActionType(null);
      setRemarks('');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to update application status.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDocumentDecision = async (requestId: string, docId: string, isVerified: boolean) => {
    setActionError(null);
    try {
      await apiClient.reviewApplicationDocument(
        requestId,
        docId,
        isVerified ? 'approved' : 'changes_requested',
        isVerified ? 'Verified by Examination Staff.' : 'Document marked unclear or incomplete by verifying officer.'
      );
    } catch (err: any) {
      setActionError(err?.message || 'Failed to verify document.');
    }
  };

  const handleForwardToCoe = async (req: ServiceRequest) => {
    setActionError(null);
    try {
      await apiClient.updateApplicationStatus(
        req.id,
        'Approved',
        `Documents verified by ${staff.name}; forwarded to CoE for approval.`
      );
    } catch (err: any) {
      setActionError(err?.message || 'Failed to forward application.');
    }
  };

  const handleOpenDocSignedUrl = async (requestId: string, docId: string) => {
    try {
      const { signedUrl } = await apiClient.getDocumentSignedUrl(requestId, docId);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setActionError(err?.message || 'Failed to open document.');
    }
  };

  const renderStaffActions = (req: ServiceRequest) => (
    <div className="flex items-center justify-end gap-1.5 flex-wrap">
      {req.status === 'Submitted' && (
        <button
          type="button"
          onClick={() => handleOpenAction(req, 'start_verify')}
          className="px-2.5 py-1 rounded-md bg-[#3156A5] hover:bg-[#27468A] text-white text-[11px] font-semibold transition-colors"
        >
          Start Verification
        </button>
      )}
      {req.status === 'Under Verification' && (
        <>
          <button
            type="button"
            onClick={() => onSelectTab('verification')}
            className="px-2.5 py-1 rounded-md bg-[#1E3A5F] hover:bg-[#152B47] text-white text-[11px] font-semibold transition-colors"
          >
            Verify Docs
          </button>
          <button
            type="button"
            onClick={() => handleOpenAction(req, 'request_docs')}
            className="px-2.5 py-1 rounded-md bg-[#D99A28]/15 text-[#9A670E] border border-[#D99A28]/35 text-[11px] font-semibold hover:bg-[#D99A28]/25 transition-colors"
          >
            Req. Docs
          </button>
        </>
      )}
      {req.status === 'Documents Required' && (
        <button
          type="button"
          onClick={() => handleOpenAction(req, 'start_verify')}
          className="px-2.5 py-1 rounded-md bg-[#D99A28] hover:bg-[#B8801C] text-white text-[11px] font-semibold transition-colors"
        >
          Re-verify
        </button>
      )}
      <button
        type="button"
        onClick={() => onRequestClick(req.id)}
        className="px-2.5 py-1 rounded-md bg-[#F5F7FB] border border-[#E5EAF1] text-[#1E3A5F] hover:bg-[#EEF2F8] text-[11px] font-semibold transition-colors"
      >
        Details
      </button>
    </div>
  );

  return (
    <div className="space-y-6 pb-10">
      {/* MAIN CONTENT HEADER: Staff Profile Section (photo/avatar on the right) */}
      <div className="bg-white rounded-xl border border-[#E5EAF1] p-5 sm:p-6 shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight truncate">
              {staff.name}
            </h1>
            <span className="px-2.5 py-0.5 rounded-md bg-[#3156A5]/10 text-[#3156A5] font-mono text-xs font-semibold">
              {staff.employeeId}
            </span>
          </div>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            {staff.designation} • {staff.department}
          </p>
          <p className="text-xs text-[#64748B] mt-1 truncate">
            {staff.email}
            {staff.phone && staff.phone !== 'Not Recorded' ? ` • ${staff.phone}` : ''}
          </p>
        </div>

        {/* Profile Photo / Neutral Placeholder on the Right */}
        <div className="flex items-center gap-3 shrink-0 self-start sm:self-center">
          <div className="hidden md:block text-right">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#16845B]/10 text-[#16845B] text-[11px] font-semibold border border-[#16845B]/20">
              <ShieldCheck className="w-3.5 h-3.5" />
              Staff Access
            </span>
          </div>
          {staff.avatarUrl ? (
            <img
              src={staff.avatarUrl}
              alt={staff.name}
              className="w-16 h-16 rounded-xl object-cover border-2 border-[#E5EAF1] shadow-xs"
            />
          ) : (
            <div
              className="w-16 h-16 rounded-xl bg-[#F5F7FB] border-2 border-[#E5EAF1] text-[#1E3A5F] flex flex-col items-center justify-center shrink-0"
              aria-label="Staff profile avatar"
            >
              <User className="w-7 h-7 stroke-[1.75]" />
            </div>
          )}
        </div>
      </div>

      {/* 1. DASHBOARD OVERVIEW */}
      {currentTab === 'dashboard' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Total Applications"
              value={requests.length}
              sublabel="Active & archived requests"
              icon={FileText}
              tone="navy"
              onClick={() => onSelectTab('applications')}
            />
            <StatCard
              label="Pending Review"
              value={pendingVerification.length}
              sublabel="Submitted & under verification"
              icon={Clock}
              tone="royal"
              onClick={() => onSelectTab('verification')}
            />
            <StatCard
              label="Documents Required"
              value={docsRequired.length}
              sublabel="Awaiting student resubmission"
              icon={AlertTriangle}
              tone={docsRequired.length > 0 ? 'warning' : 'neutral'}
              onClick={() => onSelectTab('verification')}
            />
            <StatCard
              label="Verified Certificates"
              value={certificates.length}
              sublabel="Issued & verifiable credentials"
              icon={Award}
              tone="success"
              onClick={() => onSelectTab('certificates')}
            />
          </div>

          {/* Pending Verification Tasks + Recent Activity */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <div className="xl:col-span-7 bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Pending Verification Tasks</h2>
                  <p className="text-xs text-[#64748B]">
                    Applications awaiting document scrutiny before COE approval
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectTab('verification')}
                  className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F] shrink-0"
                >
                  Open Queue →
                </button>
              </div>

              {verificationQueue.length === 0 ? (
                <div className="py-8 text-center text-xs text-[#64748B]">
                  No applications currently awaiting verification.
                </div>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {verificationQueue.slice(0, 5).map((req) => (
                    <div
                      key={req.id}
                      className="py-3 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-xs font-semibold text-[#1F2937]">
                            {req.studentName}
                          </span>
                          <span className="font-mono text-[11px] text-[#3156A5]">
                            {req.rollNumber}
                          </span>
                          <StatusBadge status={req.status} size="sm" />
                        </div>
                        <p className="text-[11px] text-[#64748B] mt-0.5 truncate">
                          {req.serviceName} • {req.documents.length} attachment
                          {req.documents.length !== 1 ? 's' : ''}
                        </p>
                      </div>
                      <div className="shrink-0">{renderStaffActions(req)}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="xl:col-span-5 bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Activities</h2>
                  <p className="text-xs text-[#64748B]">Latest Examination Cell log entries</p>
                </div>
              </div>
              {auditLogs.length === 0 ? (
                <p className="text-xs text-[#64748B] py-8 text-center">No recent activities yet.</p>
              ) : (
                <div className="divide-y divide-[#E5EAF1]">
                  {auditLogs.slice(0, 5).map((log) => (
                    <div key={log.id} className="py-2.5 first:pt-0 last:pb-0 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#1F2937] truncate">{log.action}</span>
                        <span className="font-mono text-[10px] text-[#3156A5] shrink-0">
                          {log.requestId}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] truncate mt-0.5">{log.remarks}</p>
                      <span className="text-[10px] text-[#64748B]">
                        {log.adminName} •{' '}
                        {new Date(log.timestamp).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Recent Student Applications Table */}
          <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5EAF1] flex items-center justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Student Applications</h2>
                <p className="text-xs text-[#64748B]">
                  Overview of latest submitted examination requests
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectTab('applications')}
                className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F]"
              >
                View All →
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[720px]">
                <thead className="bg-[#F5F7FB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#E5EAF1]">
                  <tr>
                    <th className="px-5 py-3">Student</th>
                    <th className="px-4 py-3">Roll Number</th>
                    <th className="px-4 py-3">Application Type</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF1]">
                  {recentRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-[#F5F7FB] transition-colors">
                      <td className="px-5 py-3.5 font-semibold text-[#1F2937]">
                        {req.studentName}
                      </td>
                      <td className="px-4 py-3.5 font-mono font-semibold text-[#3156A5]">
                        {req.rollNumber}
                      </td>
                      <td className="px-4 py-3.5 text-[#1F2937]">{req.serviceName}</td>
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
                      <td className="px-5 py-3.5 text-right">{renderStaffActions(req)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 2. APPLICATIONS */}
      {currentTab === 'applications' && (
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
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] font-semibold uppercase tracking-wider text-[11px]">
                  <tr>
                    <th className="px-5 py-3">Request ID</th>
                    <th className="px-4 py-3">Student & Roll No.</th>
                    <th className="px-4 py-3">Application Type</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF1]">
                  {filteredApplications.map((req) => (
                    <tr key={req.id} className="hover:bg-[#F5F7FB] transition-colors">
                      <td className="px-5 py-3.5 font-mono font-semibold text-[#3156A5]">
                        {req.id}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-semibold text-[#1F2937] block">{req.studentName}</span>
                        <span className="font-mono text-[11px] text-[#64748B]">
                          {req.rollNumber} • {req.branch}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-[#1F2937]">{req.serviceName}</td>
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
                      <td className="px-5 py-3.5 text-right">{renderStaffActions(req)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="text-[11px] text-[#64748B]">
            Note: Final certificate approval, printing, and dispatch are performed by the Controller of Examinations (COE).
          </p>
        </div>
      )}

      {/* 3. DOCUMENT VERIFICATION */}
      {currentTab === 'verification' && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold text-[#1E3A5F]">Document Verification Queue</h2>
            <p className="text-xs text-[#64748B]">
              Verify or flag each uploaded supporting document. Uses the existing verification status store.
            </p>
          </div>

          {verificationQueue.length === 0 ? (
            <EmptyState
              icon={CheckCircle2}
              title="All documents verified"
              description="There are no pending applications in the document verification queue."
            />
          ) : (
            <div className="space-y-4">
              {verificationQueue.map((req) => (
                <div
                  key={req.id}
                  className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] space-y-4"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-3 border-b border-[#E5EAF1]">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-[#3156A5]">
                          {req.id}
                        </span>
                        <StatusBadge status={req.status} size="sm" />
                      </div>
                      <h3 className="text-sm font-semibold text-[#1F2937] mt-1">
                        {req.serviceName} — {req.studentName}{' '}
                        <span className="font-mono text-[#64748B]">({req.rollNumber})</span>
                      </h3>
                      <p className="text-xs text-[#64748B] mt-0.5">
                        {req.branch} • Regulation {req.regulation} • Submitted{' '}
                        {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                        })}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 flex-wrap">
                      {req.status === 'Submitted' && (
                        <button
                          type="button"
                          onClick={() => handleOpenAction(req, 'start_verify')}
                          className="px-3 py-1.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold"
                        >
                          Start Verification
                        </button>
                      )}
                      {req.status !== 'Documents Required' && (
                        <button
                          type="button"
                          onClick={() => handleOpenAction(req, 'request_docs')}
                          className="px-3 py-1.5 rounded-lg bg-[#D99A28]/15 text-[#9A670E] border border-[#D99A28]/35 text-xs font-semibold hover:bg-[#D99A28]/25"
                        >
                          Request Resubmission
                        </button>
                      )}
                      {req.status === 'Under Verification' && (
                        <button
                          type="button"
                          onClick={() => handleForwardToCoe(req)}
                          className="px-3 py-1.5 rounded-lg bg-[#16845B] hover:bg-[#126B4A] text-white text-xs font-semibold"
                        >
                          Approve Verification
                        </button>
                      )}
                    </div>
                  </div>

                  {req.documents.length === 0 ? (
                    <p className="text-xs text-[#64748B] italic">
                      No document attachments submitted for this application.
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {req.documents.map((doc) => (
                        <div
                          key={doc.id}
                          className="p-3 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1F2937]">{doc.label}</p>
                            <p className="text-[11px] font-mono text-[#64748B] truncate">
                              {doc.name} • {doc.size}
                            </p>
                            {doc.rejectionReason && (
                              <p className="text-[11px] text-[#DC5454] mt-0.5">
                                Flagged: {doc.rejectionReason}
                              </p>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {doc.fileUrl && (
                              <button
                                type="button"
                                onClick={() => handleOpenDocSignedUrl(req.id, doc.id)}
                                className="px-2.5 py-1 rounded-md bg-white border border-[#E5EAF1] text-[#3156A5] font-semibold text-[11px] flex items-center gap-1"
                              >
                                <Eye className="w-3 h-3" />
                                View
                              </button>
                            )}
                            <span
                              className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                                doc.status === 'verified'
                                  ? 'bg-[#16845B]/12 text-[#16845B]'
                                  : doc.status === 'rejected'
                                  ? 'bg-[#DC5454]/12 text-[#DC5454]'
                                  : 'bg-white border border-[#E5EAF1] text-[#64748B]'
                              }`}
                            >
                              {doc.status}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleDocumentDecision(req.id, doc.id, true)}
                              className="px-2.5 py-1 rounded-md bg-[#16845B] hover:bg-[#126B4A] text-white font-semibold text-[11px] flex items-center gap-1"
                            >
                              <Check className="w-3 h-3" />
                              Verify
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDocumentDecision(req.id, doc.id, false)}
                              className="px-2.5 py-1 rounded-md bg-[#DC5454]/10 hover:bg-[#DC5454]/20 text-[#DC5454] font-semibold text-[11px] flex items-center gap-1"
                            >
                              <X className="w-3 h-3" />
                              Flag
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {req.remarks && (
                    <div className="text-[11px] text-[#475569] bg-[#F5F7FB] border border-[#E5EAF1] rounded-lg px-3 py-2">
                      <strong className="text-[#1E3A5F]">Current Remarks:</strong> {req.remarks}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 4. VERIFIED CERTIFICATES */}
      {currentTab === 'certificates' &&
        (() => {
          const filteredCerts = certificates.filter((c) => {
            if (!certSearch.trim()) return true;
            const q = certSearch.toLowerCase().trim();
            return (
              c.certificateNumber.toLowerCase().includes(q) ||
              c.studentName.toLowerCase().includes(q) ||
              c.rollNumber.toLowerCase().includes(q) ||
              c.serviceType.toLowerCase().includes(q)
            );
          });

          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1E3A5F]">
                    Verified Certificates ({certificates.length})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Read-only registry of issued and verified NSRIT academic credentials
                  </p>
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={certSearch}
                    onChange={(e) => setCertSearch(e.target.value)}
                    placeholder="Search certificate or roll no..."
                    className="w-full pl-9 pr-3 py-2 rounded-lg bg-white border border-[#E5EAF1] text-xs focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                  />
                </div>
              </div>

              {filteredCerts.length === 0 ? (
                <EmptyState
                  icon={Award}
                  title="No matching certificates"
                  description="No verified certificates matched your search."
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {filteredCerts.map((c) => (
                    <div
                      key={c.certificateNumber}
                      className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="font-mono font-semibold text-xs text-[#3156A5]">
                            {c.certificateNumber}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#16845B]/10 text-[#16845B]">
                            Verified
                          </span>
                        </div>
                        <h3 className="text-sm font-semibold text-[#1F2937]">{c.serviceType}</h3>
                        <p className="text-xs text-[#64748B] mt-0.5">
                          {c.studentName} ({c.rollNumber}) • {c.branch}
                        </p>
                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-[#64748B]">
                          <div>
                            CGPA: <strong className="text-[#1F2937] font-mono">{c.cgpa.toFixed(2)}</strong>
                          </div>
                          <div>
                            Issued: <strong className="text-[#1F2937]">{c.issueDate}</strong>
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
              )}
            </div>
          );
        })()}

      {/* 5. STUDENTS */}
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
              s.branch.toLowerCase().includes(q) ||
              s.branchCode.toLowerCase().includes(q)
            );
          });

          return (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-[#1E3A5F]">
                    Students Directory ({students.length})
                  </h2>
                  <p className="text-xs text-[#64748B]">
                    Showing {filteredStudents.length} records across {branches.length - 1} branches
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
                    className="px-3 py-2 rounded-lg border border-[#E5EAF1] text-xs font-medium bg-white text-[#1F2937]"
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
                  <table className="w-full text-left border-collapse text-xs min-w-[700px]">
                    <thead className="bg-[#F5F7FB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#E5EAF1]">
                      <tr>
                        <th className="px-4 py-3">Roll Number</th>
                        <th className="px-4 py-3">Name</th>
                        <th className="px-4 py-3">Branch</th>
                        <th className="px-4 py-3">Batch</th>
                        <th className="px-4 py-3">Regulation</th>
                        <th className="px-4 py-3">CGPA</th>
                        <th className="px-4 py-3">Email</th>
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
                          <td className="px-4 py-2.5 text-[#64748B]">{s.regulation}</td>
                          <td className="px-4 py-2.5 font-mono font-semibold text-[#16845B]">
                            {s.cgpa.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5 text-[#64748B]">{s.email}</td>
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

      {/* 6. NOTIFICATIONS */}
      {currentTab === 'notifications' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#1E3A5F]">Staff Notifications</h2>
              <p className="text-xs text-[#64748B]">
                Live database notifications from applications, circular updates, and CoE broadcasts
              </p>
            </div>
            {onMarkAllNotificationsRead && notifications.some((n) => !n.isRead) && (
              <button
                type="button"
                onClick={onMarkAllNotificationsRead}
                className="px-3.5 py-2 rounded-lg bg-white border border-[#E5EAF1] text-xs font-semibold text-[#3156A5]"
              >
                Mark all as read
              </button>
            )}
          </div>

          {actionError && (
            <div className="p-3 rounded-lg bg-[#DC5454]/10 border border-[#DC5454]/25 text-xs text-[#DC5454]">
              {actionError}
            </div>
          )}

          {notifications.length === 0 && staffNotifications.length === 0 ? (
            <EmptyState
              icon={Bell}
              title="No pending alerts"
              description="All applications are verified and up to date."
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
              {notifications.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    onMarkNotificationRead?.(n.id);
                    if (n.requestId) onRequestClick(n.requestId);
                  }}
                  className={`w-full p-4 sm:p-5 text-left hover:bg-[#F5F7FB] transition-colors flex items-start gap-3.5 ${
                    !n.isRead ? 'bg-[#3156A5]/[0.03]' : ''
                  }`}
                >
                  <span
                    className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                      !n.isRead ? 'bg-[#3156A5]' : 'bg-[#CBD5E1]'
                    }`}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-[#1F2937]">{n.title}</span>
                      <span className="text-[11px] text-[#64748B]">
                        {new Date(n.createdAt).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{n.message}</p>
                    {n.requestId && (
                      <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#3156A5]">
                        Open {n.requestId} <ArrowRight className="w-3 h-3" />
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 7. TRACK APPLICATION */}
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
                  Search any student request by Request ID, roll number, or name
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
                  title="No matching application"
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
                        {renderStaffActions(req)}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })()}

      {/* Staff Action Dialog */}
      {actionRequest && actionType && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setActionRequest(null);
              setActionType(null);
            }
          }}
        >
          <div className="w-full max-w-md bg-white rounded-xl shadow-2xl border border-[#E5EAF1] p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
              <h3 className="text-sm font-bold text-[#1E3A5F]">
                {actionType === 'start_verify'
                  ? 'Move to Document Verification'
                  : 'Request Replacement Documents'}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setActionRequest(null);
                  setActionType(null);
                }}
                className="p-1 text-[#64748B] hover:text-[#1F2937]"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs space-y-1">
              <p className="text-[#1F2937]">
                <strong>Applicant:</strong> {actionRequest.studentName} ({actionRequest.rollNumber})
              </p>
              <p className="text-[#1F2937]">
                <strong>Service:</strong> {actionRequest.serviceName}
              </p>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1">
                Verification Remarks
              </label>
              <textarea
                rows={3}
                value={remarks}
                onChange={(e) => setRemarks(e.target.value)}
                placeholder={
                  actionType === 'request_docs'
                    ? 'Explain which document scan is missing or needs re-upload...'
                    : 'Optional verification note...'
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
                onClick={() => {
                  setActionRequest(null);
                  setActionType(null);
                }}
                className="px-4 py-2 rounded-lg bg-[#F5F7FB] text-[#1F2937] text-xs font-semibold hover:bg-[#E5EAF1]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConfirmAction}
                className={`px-4 py-2 rounded-lg text-white text-xs font-semibold disabled:opacity-50 ${
                  actionType === 'request_docs'
                    ? 'bg-[#D99A28] hover:bg-[#B8801C]'
                    : 'bg-[#3156A5] hover:bg-[#27468A]'
                }`}
              >
                {actionLoading ? 'Saving...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
