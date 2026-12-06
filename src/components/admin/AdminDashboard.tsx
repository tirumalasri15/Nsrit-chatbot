import React, { useState } from 'react';
import {
  LayoutDashboard,
  FileCheck,
  Award,
  BarChart3,
  History,
  ShieldCheck,
  Search,
  Filter,
  CheckCircle2,
  Clock,
  AlertTriangle,
  ArrowRight,
  Eye,
  FileText,
  User,
  Building,
  DollarSign,
  Download,
  Calendar,
  Check,
  X,
  Send,
} from 'lucide-react';
import {
  AdminProfile,
  ServiceRequest,
  RequestStatus,
  VerifiedCertificate,
  AuditLog,
  StudentProfile,
  NoticeItem,
} from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { DataStore } from '../../services/store';

interface AdminDashboardProps {
  admin: AdminProfile;
  requests: ServiceRequest[];
  certificates: VerifiedCertificate[];
  auditLogs: AuditLog[];
  students?: StudentProfile[];
  notices?: NoticeItem[];
  currentTab: string;
  onSelectTab: (tab: string) => void;
  onOpenCertificatePreview: (certNumber: string) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  admin,
  requests,
  certificates,
  auditLogs,
  students = [],
  notices = [],
  currentTab,
  onSelectTab,
  onOpenCertificatePreview,
}) => {
  // Requests Tab Filter & Search
  const [statusFilter, setStatusFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [studentBranchFilter, setStudentBranchFilter] = useState('All');
  const [selectedRequest, setSelectedRequest] = useState<ServiceRequest | null>(null);

  // Officer Action Dialog State
  const [actionModalType, setActionModalType] = useState<
    'status' | 'request_docs' | 'reject' | null
  >(null);
  const [targetStatus, setTargetStatus] = useState<RequestStatus>('Under Verification');
  const [officerRemarks, setOfficerRemarks] = useState('');
  const [customCertNumber, setCustomCertNumber] = useState('');

  // Stats
  const totalApps = requests.length;
  const pendingScrutiny = requests.filter(
    (r) => r.status === 'Submitted' || r.status === 'Under Verification'
  ).length;
  const inProcessing = requests.filter(
    (r) => r.status === 'Approved' || r.status === 'Processing'
  ).length;
  const readyDispatch = requests.filter((r) => r.status === 'Ready').length;
  const completedCount = requests.filter((r) => r.status === 'Completed').length;
  const totalRevenue = requests.reduce((acc, r) => acc + (r.payment?.amount || 0), 0);

  // Filter requests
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
    if (newStatus) {
      setTargetStatus(newStatus);
      if (newStatus === 'Ready') {
        setCustomCertNumber(`NSRIT-PC-2026-00${Math.floor(1000 + Math.random() * 9000)}`);
      }
    }
  };

  const handleExecuteStatusUpdate = () => {
    if (!selectedRequest) return;

    if (actionModalType === 'request_docs') {
      DataStore.updateRequestStatus(
        selectedRequest.id,
        'Documents Required',
        admin.name,
        officerRemarks || 'Additional document scan required by Examination Cell.'
      );
    } else if (actionModalType === 'reject') {
      DataStore.updateRequestStatus(
        selectedRequest.id,
        'Rejected',
        admin.name,
        officerRemarks || 'Application rejected due to eligibility non-compliance.'
      );
    } else {
      DataStore.updateRequestStatus(
        selectedRequest.id,
        targetStatus,
        admin.name,
        officerRemarks || `Application advanced to ${targetStatus}`,
        targetStatus === 'Ready' ? customCertNumber : undefined
      );
    }

    setActionModalType(null);
    setSelectedRequest(null);
  };

  return (
    <div className="space-y-6 pb-16">
      {/* Officer Header Greeting */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-2 border-b border-slate-200 gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300">
              AUTONOMOUS EXAMINATION CELL
            </span>
            <span className="text-xs text-slate-400">•</span>
            <span className="text-xs font-semibold text-slate-500">Room 104 Admin Counter</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-display mt-0.5">
            {admin.name} ({admin.role})
          </h1>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => onSelectTab('requests')}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition-colors"
          >
            <FileCheck className="w-4 h-4" />
            <span>Review Queue ({pendingScrutiny})</span>
          </button>
        </div>
      </div>

      {/* TAB 1: OVERVIEW */}
      {currentTab === 'overview' && (
        <div className="space-y-6">
          {/* Key ERP Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Total Applications
              </span>
              <span className="text-2xl sm:text-3xl font-black text-slate-900 font-display mt-1 block">
                {totalApps}
              </span>
              <span className="text-[10px] text-slate-500 mt-1 block">Autonomous Session</span>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-sky-600 block">
                Pending Scrutiny
              </span>
              <span className="text-2xl sm:text-3xl font-black text-sky-700 font-display mt-1 block">
                {pendingScrutiny}
              </span>
              <span className="text-[10px] text-sky-600 mt-1 block">Action required</span>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-purple-600 block">
                In Processing
              </span>
              <span className="text-2xl sm:text-3xl font-black text-purple-700 font-display mt-1 block">
                {inProcessing}
              </span>
              <span className="text-[10px] text-purple-600 mt-1 block">Parchment Printing</span>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs">
              <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-600 block">
                Ready for Dispatch
              </span>
              <span className="text-2xl sm:text-3xl font-black text-emerald-600 font-display mt-1 block">
                {readyDispatch}
              </span>
              <span className="text-[10px] text-emerald-600 mt-1 block">Counter Collection</span>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-xs col-span-2 sm:col-span-1">
              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                Statutory Revenue
              </span>
              <span className="text-2xl sm:text-3xl font-black text-slate-900 font-display mt-1 block">
                ₹{totalRevenue.toLocaleString()}
              </span>
              <span className="text-[10px] text-emerald-600 font-semibold mt-1 block">100% Reconciled</span>
            </div>
          </div>

          {/* Pending Applications Queue */}
          <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-display">
                  Urgent Scrutiny Queue (Latest Submissions)
                </h3>
                <p className="text-xs text-slate-500">
                  Applications awaiting officer document verification & credit scrutiny
                </p>
              </div>
              <button
                onClick={() => onSelectTab('requests')}
                className="text-xs font-bold text-blue-600 hover:text-blue-800"
              >
                Open Full Registry →
              </button>
            </div>

            <div className="space-y-3">
              {requests.slice(0, 5).map((req) => (
                <div
                  key={req.id}
                  className="p-4 rounded-2xl bg-slate-50/70 border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold font-mono text-xs text-blue-700 shrink-0">
                      {req.serviceCode.replace('NSRIT-', '')}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{req.studentName}</span>
                        <span className="text-xs font-mono font-bold text-blue-700">
                          ({req.rollNumber})
                        </span>
                        <StatusBadge status={req.status} size="sm" />
                      </div>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {req.serviceName} • {req.branch} • Submitted on{' '}
                        {new Date(req.submittedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <button
                      onClick={() => handleOpenActionModal(req, 'status', 'Under Verification')}
                      className="px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-600 hover:text-white text-xs font-bold transition-colors"
                    >
                      Scrutinize
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: REQUESTS MANAGEMENT */}
      {currentTab === 'requests' && (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-3xl border border-slate-200 shadow-xs space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
              {/* Status Chips */}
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
                ].map((st) => (
                  <button
                    key={st}
                    onClick={() => setStatusFilter(st)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
                      statusFilter === st
                        ? 'bg-blue-600 text-white shadow-2xs'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative w-full md:w-72">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by Roll No., Name, Request ID..."
                  className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          </div>

          {/* Requests Table */}
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                  <tr>
                    <th className="px-5 py-3.5">Req ID & Date</th>
                    <th className="px-4 py-3.5">Candidate Details</th>
                    <th className="px-4 py-3.5">Service Requested</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Fee Paid</th>
                    <th className="px-5 py-3.5 text-right">Officer Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRequests.map((req) => (
                    <tr key={req.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="px-5 py-4">
                        <span className="font-mono font-bold text-blue-700 block">{req.id}</span>
                        <span className="text-[10px] text-slate-400">
                          {new Date(req.submittedAt).toLocaleDateString()}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span className="font-bold text-slate-900 block">{req.studentName}</span>
                        <span className="text-[11px] font-mono text-slate-600">
                          {req.rollNumber} • {req.branch}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <span className="font-semibold text-slate-800 block">{req.serviceName}</span>
                        <span className="text-[10px] text-slate-400">Mode: {req.deliveryMode}</span>
                      </td>

                      <td className="px-4 py-4">
                        <StatusBadge status={req.status} size="sm" />
                      </td>

                      <td className="px-4 py-4 font-mono font-bold text-slate-700">
                        ₹{req.payment.amount}
                      </td>

                      <td className="px-5 py-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {req.status === 'Submitted' && (
                            <button
                              onClick={() => handleOpenActionModal(req, 'status', 'Under Verification')}
                              className="px-2.5 py-1 rounded-lg bg-sky-600 text-white font-bold text-[11px] hover:bg-sky-700"
                            >
                              Verify Docs
                            </button>
                          )}

                          {req.status === 'Under Verification' && (
                            <>
                              <button
                                onClick={() => handleOpenActionModal(req, 'status', 'Approved')}
                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700"
                              >
                                Approve
                              </button>
                              <button
                                onClick={() => handleOpenActionModal(req, 'request_docs')}
                                className="px-2.5 py-1 rounded-lg bg-amber-500 text-slate-950 font-bold text-[11px] hover:bg-amber-600"
                              >
                                Req. Docs
                              </button>
                            </>
                          )}

                          {req.status === 'Approved' && (
                            <button
                              onClick={() => handleOpenActionModal(req, 'status', 'Processing')}
                              className="px-2.5 py-1 rounded-lg bg-purple-600 text-white font-bold text-[11px] hover:bg-purple-700"
                            >
                              Print Parchment
                            </button>
                          )}

                          {req.status === 'Processing' && (
                            <button
                              onClick={() => handleOpenActionModal(req, 'status', 'Ready')}
                              className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white font-bold text-[11px] hover:bg-emerald-700"
                            >
                              Issue & Ready
                            </button>
                          )}

                          {req.status === 'Ready' && (
                            <button
                              onClick={() => handleOpenActionModal(req, 'status', 'Completed')}
                              className="px-2.5 py-1 rounded-lg bg-slate-800 text-white font-bold text-[11px] hover:bg-slate-900"
                            >
                              Dispatch / Handover
                            </button>
                          )}

                          {req.status === 'Documents Required' && (
                            <button
                              onClick={() => handleOpenActionModal(req, 'status', 'Under Verification')}
                              className="px-2.5 py-1 rounded-lg bg-amber-600 text-white font-bold text-[11px] hover:bg-amber-700"
                            >
                              Re-examine
                            </button>
                          )}

                          {req.status !== 'Completed' && req.status !== 'Rejected' && (
                            <button
                              onClick={() => handleOpenActionModal(req, 'reject')}
                              className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 font-bold text-[11px] hover:bg-rose-100"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: ISSUED CREDENTIALS */}
      {currentTab === 'certificates' && (
        <div className="space-y-4">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-base font-bold text-slate-900 font-display">
                  Autonomous Master Certificate Registry
                </h3>
                <p className="text-xs text-slate-500">
                  All signed certificates verified against Controller of Examinations records
                </p>
              </div>
              <span className="text-xs font-bold text-emerald-700 font-mono">
                {certificates.length} Total Issued
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {certificates.map((c) => (
                <div
                  key={c.id}
                  className="p-5 rounded-2xl bg-slate-50/80 border border-slate-200 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="font-mono font-bold text-xs text-blue-700">
                        {c.certificateNumber}
                      </span>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                        AUTHENTIC
                      </span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">{c.serviceType}</h4>
                    <p className="text-xs text-slate-600 mt-1">
                      {c.studentName} ({c.rollNumber}) • {c.branch}
                    </p>
                    <div className="mt-3 grid grid-cols-2 gap-2 text-[11px] text-slate-500">
                      <div>
                        <span>CGPA:</span>{' '}
                        <strong className="text-slate-800 font-mono">{c.cgpa.toFixed(2)}</strong>
                      </div>
                      <div>
                        <span>Division:</span>{' '}
                        <strong className="text-slate-800">{c.division}</strong>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">Date: {c.issueDate}</span>
                    <button
                      onClick={() => onOpenCertificatePreview(c.certificateNumber)}
                      className="px-3 py-1 rounded-xl bg-blue-600 text-white font-bold text-xs hover:bg-blue-700 flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>View Credential</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: ANALYTICS */}
      {currentTab === 'analytics' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Applications by Service
              </h4>
              <div className="space-y-2 text-xs">
                {[
                  { name: 'Provisional Certificate (PC)', count: 85, pct: 45 },
                  { name: 'Consolidated Marks Memo (CMM)', count: 48, pct: 25 },
                  { name: 'Official Transcripts (WES)', count: 32, pct: 16 },
                  { name: 'Migration Certificate', count: 18, pct: 9 },
                  { name: 'Others (Duplicate / Bonafide)', count: 10, pct: 5 },
                ].map((s, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span className="truncate pr-2">{s.name}</span>
                      <span className="font-bold">{s.count} ({s.pct}%)</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-blue-600 rounded-full" style={{ width: `${s.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                Distribution by Branch
              </h4>
              <div className="space-y-2 text-xs">
                {[
                  { branch: 'Computer Science & Engg (CSE)', count: 92, pct: 48 },
                  { branch: 'Electronics & Comm (ECE)', count: 42, pct: 22 },
                  { branch: 'Mechanical Engineering (MECH)', count: 28, pct: 14 },
                  { branch: 'Civil Engineering (CIVIL)', count: 18, pct: 9 },
                  { branch: 'Electrical & Electronics (EEE)', count: 13, pct: 7 },
                ].map((b, idx) => (
                  <div key={idx}>
                    <div className="flex justify-between text-slate-700 mb-1">
                      <span className="truncate pr-2">{b.branch}</span>
                      <span className="font-bold">{b.count}</span>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                      <div className="h-full bg-indigo-600 rounded-full" style={{ width: `${b.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 rounded-3xl bg-white border border-slate-200 shadow-xs space-y-3">
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider">
                SLA & Turnaround Health
              </h4>
              <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                <span className="font-bold text-emerald-800">Average Scrutiny Time:</span>
                <p className="text-xl font-black font-display text-emerald-700">1.8 Business Days</p>
                <p className="text-[11px] text-emerald-700 mt-1">
                  100% of PC and CMM requests are processed within statutory autonomous timelines.
                </p>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200 text-xs text-blue-900 space-y-1">
                <span className="font-bold text-blue-800">Courier Dispatch Rate:</span>
                <p className="text-xl font-black font-display text-blue-700">98.4% On-Time</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: AUDIT LOGS */}
      {currentTab === 'audit' && (
        <div className="bg-white rounded-3xl border border-slate-200 shadow-xs p-6 space-y-4">
          <div>
            <h3 className="text-base font-bold text-slate-900 font-display">
              Autonomous Examination Cell Audit Trail
            </h3>
            <p className="text-xs text-slate-500">
              Immutable ledger tracking officer verification decisions, status mutations, and credential issuance
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {auditLogs.map((log) => (
              <div key={log.id} className="py-3 flex items-start justify-between gap-4 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-900">{log.action}</span>
                    <span className="font-mono text-[10px] text-blue-700">({log.targetId})</span>
                  </div>
                  <p className="text-slate-600 mt-0.5">{log.details}</p>
                  <span className="text-[10px] text-slate-400">Actor: {log.actor}</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400 shrink-0">
                  {new Date(log.timestamp).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 6: STUDENTS DATABASE */}
      {currentTab === 'students' && (() => {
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
                <h2 className="text-lg font-black text-slate-900 font-display">
                  NSRIT Students Master Database ({students.length} Records)
                </h2>
                <p className="text-xs text-slate-500">
                  Showing {filteredStudents.length} matching students across {branches.length - 1} branches/tracks
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    placeholder="Search roll no, name, email, phone..."
                    className="pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-white w-64 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  />
                </div>
                <select
                  value={studentBranchFilter}
                  onChange={(e) => setStudentBranchFilter(e.target.value)}
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-semibold bg-white text-slate-700"
                >
                  {branches.map((b) => (
                    <option key={b} value={b}>
                      {b === 'All' ? 'All Branches' : b}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-slate-50 text-[11px] font-bold uppercase text-slate-600 border-b border-slate-200">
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
                <tbody className="divide-y divide-slate-100">
                  {filteredStudents.slice(0, 100).map((s) => (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-mono font-bold text-blue-700">{s.rollNumber}</td>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{s.name}</td>
                      <td className="px-4 py-2.5">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 font-bold text-[10px]">
                          {s.branchCode}
                        </span>
                      </td>
                      <td className="px-4 py-2.5 text-slate-600">{s.batch || `${s.admissionYear}-${s.completionYear}`}</td>
                      <td className="px-4 py-2.5 text-slate-600">{s.gender}</td>
                      <td className="px-4 py-2.5 font-mono font-bold text-emerald-700">{s.cgpa.toFixed(2)}</td>
                      <td className="px-4 py-2.5 text-slate-600">{s.email}</td>
                      <td className="px-4 py-2.5 font-mono text-slate-600">{s.phone}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredStudents.length > 100 && (
                <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-200 text-[11px] text-slate-500">
                  Showing first 100 of {filteredStudents.length} records. Use search or branch filter to narrow results.
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* OFFICER ACTION DIALOG MODAL */}
      {actionModalType && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-bold text-slate-900 font-display">
                {actionModalType === 'request_docs'
                  ? 'Request Document Replacement'
                  : actionModalType === 'reject'
                  ? 'Reject Application'
                  : `Advance Status: ${targetStatus}`}
              </h3>
              <button
                onClick={() => setActionModalType(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
              <p>
                <strong>Applicant:</strong> {selectedRequest.studentName} (
                {selectedRequest.rollNumber})
              </p>
              <p>
                <strong>Service:</strong> {selectedRequest.serviceName}
              </p>
            </div>

            {actionModalType === 'status' && targetStatus === 'Ready' && (
              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                  Assign Official Certificate Serial Number *
                </label>
                <input
                  type="text"
                  value={customCertNumber}
                  onChange={(e) => setCustomCertNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 font-mono text-xs font-bold text-emerald-800"
                />
              </div>
            )}

            <div>
              <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                Officer Remarks / Ledger Note *
              </label>
              <textarea
                rows={3}
                value={officerRemarks}
                onChange={(e) => setOfficerRemarks(e.target.value)}
                placeholder={
                  actionModalType === 'request_docs'
                    ? 'Explain which document needs re-scanning (e.g. Please upload a clearer 300 DPI scan of Semester IV-II Memo)...'
                    : actionModalType === 'reject'
                    ? 'State official rejection cause...'
                    : 'Add audit note...'
                }
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => setActionModalType(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 text-slate-700 text-xs font-semibold hover:bg-slate-200"
              >
                Cancel
              </button>
              <button
                onClick={handleExecuteStatusUpdate}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs ${
                  actionModalType === 'reject'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : actionModalType === 'request_docs'
                    ? 'bg-amber-600 hover:bg-amber-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                Confirm Action
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
