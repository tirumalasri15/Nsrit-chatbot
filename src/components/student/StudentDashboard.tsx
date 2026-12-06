import React from 'react';
import {
  GraduationCap,
  Award,
  FileCheck2,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ArrowRight,
  FilePlus,
  Search,
  ExternalLink,
  ShieldCheck,
  Building,
  User,
  Phone,
  Mail,
  Calendar,
  Sparkles,
  BookOpen,
} from 'lucide-react';
import { StudentProfile, ServiceRequest } from '../../types';
import { NSRIT_SERVICES } from '../../data/servicesData';
import { StatusBadge } from '../common/StatusBadge';

interface StudentDashboardProps {
  student: StudentProfile;
  requests: ServiceRequest[];
  onApplyService: (serviceId?: string) => void;
  onRequestClick: (requestId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  student,
  requests,
  onApplyService,
  onRequestClick,
  onNavigateTab,
}) => {
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    return 'Good Evening';
  };

  // Calculate metrics
  const totalCount = requests.length;
  const pendingCount = requests.filter(
    (r) => r.status === 'Submitted' || r.status === 'Under Verification'
  ).length;
  const docsReqCount = requests.filter((r) => r.status === 'Documents Required').length;
  const processingCount = requests.filter(
    (r) => r.status === 'Approved' || r.status === 'Processing'
  ).length;
  const readyCount = requests.filter((r) => r.status === 'Ready').length;
  const completedCount = requests.filter((r) => r.status === 'Completed').length;

  const recentRequests = [...requests].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  ).slice(0, 4);

  return (
    <div className="space-y-6 pb-12">
      {/* Top Welcome Banner */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-r from-blue-900 via-blue-950 to-indigo-950 text-white p-6 sm:p-8 shadow-xl border border-blue-900/40">
        <div className="absolute right-0 top-0 bottom-0 w-1/3 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:12px_12px] pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-blue-200 text-xs font-semibold backdrop-blur-xs border border-white/15">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>NSRIT Autonomous Examination Portal</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black font-display tracking-tight text-white">
              {getGreeting()}, {student.name}
            </h1>
            <p className="text-xs sm:text-sm text-blue-200/90 max-w-xl leading-relaxed">
              Welcome to the digital examination services counter. Apply for provisional certificates,
              memos, and transcripts, or monitor current applications in real time.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onApplyService()}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all active:scale-95"
            >
              <FilePlus className="w-4 h-4 text-amber-300" />
              <span>Apply for Service</span>
            </button>
            <button
              onClick={() => onNavigateTab('requests')}
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs border border-white/20 transition-all active:scale-95"
            >
              <span>Track Requests</span>
            </button>
          </div>
        </div>
      </div>

      {/* Action Required Banner (If any document re-upload is pending) */}
      {docsReqCount > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 shadow-xs flex items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                Action Required ({docsReqCount} Request{docsReqCount > 1 ? 's' : ''})
              </h4>
              <p className="text-xs text-amber-800 font-medium">
                The Examination Cell has requested replacement documents for your pending application.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('requests')}
            className="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs shrink-0 transition-colors"
          >
            Review & Re-upload
          </button>
        </div>
      )}

      {/* Ready for Collection Banner */}
      {readyCount > 0 && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 shadow-xs flex items-center justify-between gap-4 animate-in fade-in">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider">
                Certificate Ready for Collection ({readyCount})
              </h4>
              <p className="text-xs text-emerald-800 font-medium">
                Your examination credentials are signed by the Controller of Examinations and ready for collection or download.
              </p>
            </div>
          </div>
          <button
            onClick={() => onNavigateTab('certificates')}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shrink-0 transition-colors"
          >
            View Certificates
          </button>
        </div>
      )}

      {/* Student Comprehensive Academic Profile Card */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-600/10 text-blue-700 flex items-center justify-center font-black text-base border border-blue-200">
              {student.name.charAt(0)}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 font-display">
                  {student.name}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-100 text-blue-800">
                  {student.rollNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500">
                {student.branch} • Regulation: <strong className="text-slate-700">{student.regulation}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 bg-slate-50 px-4 py-2 rounded-2xl border border-slate-200/60">
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Cumulative CGPA
              </span>
              <span className="text-lg font-black text-blue-700 font-mono">
                {student.cgpa.toFixed(2)}
              </span>
            </div>
            <div className="h-8 w-px bg-slate-200" />
            <div>
              <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                Classification
              </span>
              <span className="text-xs font-bold text-emerald-700">
                Distinction
              </span>
            </div>
          </div>
        </div>

        {/* Detailed Profile Grid */}
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Father's Name
            </span>
            <span className="font-medium text-slate-800">{student.fatherName}</span>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Date of Birth
            </span>
            <span className="font-mono text-slate-800">{student.dob}</span>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Semester
            </span>
            <span className="font-semibold text-slate-800">{student.year}</span>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Tenure Batch
            </span>
            <span className="font-mono text-slate-800">
              {student.admissionYear} - {student.completionYear}
            </span>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Mobile Contact
            </span>
            <span className="font-medium text-slate-800">{student.phone}</span>
          </div>

          <div>
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Institutional Email
            </span>
            <span className="text-blue-700 font-mono truncate block">{student.email}</span>
          </div>

          <div className="col-span-2">
            <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
              Institution
            </span>
            <span className="text-slate-800 font-medium truncate block">
              {student.college} (Autonomous)
            </span>
          </div>
        </div>
      </div>

      {/* Metrics Summary Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5">
        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Total Requests
          </div>
          <div className="text-2xl font-black text-slate-900 font-display mt-1">{totalCount}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-sky-600 uppercase tracking-wider">
            Verification
          </div>
          <div className="text-2xl font-black text-sky-700 font-display mt-1">{pendingCount}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-purple-600 uppercase tracking-wider">
            Processing
          </div>
          <div className="text-2xl font-black text-purple-700 font-display mt-1">
            {processingCount}
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
          <div className="text-[11px] font-bold text-emerald-600 uppercase tracking-wider">
            Ready for Pickup
          </div>
          <div className="text-2xl font-black text-emerald-600 font-display mt-1">{readyCount}</div>
        </div>

        <div className="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs col-span-2 sm:col-span-1">
          <div className="text-[11px] font-bold text-slate-600 uppercase tracking-wider">
            Completed
          </div>
          <div className="text-2xl font-black text-slate-700 font-display mt-1">
            {completedCount}
          </div>
        </div>
      </div>

      {/* Recent Applications Section */}
      <div className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              Recent Service Applications
            </h2>
            <p className="text-xs text-slate-500">Live examination processing statuses</p>
          </div>
          <button
            onClick={() => onNavigateTab('requests')}
            className="text-xs font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1"
          >
            <span>View All ({requests.length})</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentRequests.length === 0 ? (
          <div className="text-center py-10 text-slate-400">
            <FileCheck2 className="w-10 h-10 mx-auto mb-2 text-slate-300 stroke-1" />
            <p className="text-xs font-medium">No service requests submitted yet.</p>
            <button
              onClick={() => onApplyService()}
              className="mt-3 px-4 py-2 rounded-xl bg-blue-600 text-white font-bold text-xs"
            >
              Apply for Your First Certificate
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentRequests.map((req) => (
              <div
                key={req.id}
                onClick={() => onRequestClick(req.id)}
                className="p-4 rounded-2xl bg-slate-50/70 hover:bg-blue-50/50 border border-slate-200/80 hover:border-blue-200 transition-all cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-3 group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 flex items-center justify-center font-bold text-xs text-blue-700 shrink-0 shadow-2xs group-hover:bg-blue-600 group-hover:text-white transition-colors">
                    {req.serviceCode.replace('NSRIT-', '')}
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-slate-900">{req.serviceName}</span>
                      <span className="text-[11px] font-mono font-semibold text-slate-500">
                        ({req.id})
                      </span>
                    </div>
                    <div className="text-[11px] text-slate-400 flex items-center gap-2 mt-0.5">
                      <span>
                        Submitted:{' '}
                        {new Date(req.submittedAt).toLocaleDateString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                        })}
                      </span>
                      <span>•</span>
                      <span>Delivery: {req.deliveryMode}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3">
                  <StatusBadge status={req.status} size="sm" />
                  <span className="text-xs font-bold text-blue-600 flex items-center gap-1 group-hover:translate-x-1 transition-transform">
                    <span>Timeline</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 13 Examination Services Quick Apply Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-slate-900 font-display">
              Examination Services Catalog
            </h2>
            <p className="text-xs text-slate-500">Select any credential to apply directly online</p>
          </div>
          <span className="text-xs font-semibold text-slate-400">13 Services Available</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NSRIT_SERVICES.map((svc) => (
            <div
              key={svc.id}
              className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs hover:border-blue-300 hover:shadow-md transition-all flex flex-col justify-between group"
            >
              <div>
                <div className="flex items-center justify-between mb-2.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-blue-50 text-blue-800 border border-blue-200">
                    {svc.code}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-500">
                    ₹{svc.fee} • {svc.estimatedTime}
                  </span>
                </div>
                <h3 className="text-sm font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                  {svc.name}
                </h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 leading-relaxed">
                  {svc.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <button
                  onClick={() => onNavigateTab('catalog')}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Guide
                </button>
                <button
                  onClick={() => onApplyService(svc.id)}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-1 shadow-2xs"
                >
                  <span>Apply Now</span>
                  <ArrowRight className="w-3 h-3" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
