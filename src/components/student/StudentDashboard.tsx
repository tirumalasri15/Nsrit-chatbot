import React from 'react';
import {
  FileText,
  Clock,
  AlertTriangle,
  Award,
  CheckCircle2,
  FilePlus2,
  ArrowRight,
  Megaphone,
  Search,
  ChevronRight,
} from 'lucide-react';
import { StudentProfile, ServiceRequest, NoticeItem } from '../../types';
import { NSRIT_SERVICES } from '../../data/servicesData';
import { StatusBadge } from '../common/StatusBadge';
import { StatCard } from '../common/StatCard';
import { EmptyState } from '../common/EmptyState';
import { ApplicationProgressTracker } from '../common/ApplicationProgressTracker';

interface StudentDashboardProps {
  student: StudentProfile;
  requests: ServiceRequest[];
  notices?: NoticeItem[];
  onApplyService: (serviceId?: string) => void;
  onRequestClick: (requestId: string) => void;
  onNavigateTab: (tab: string) => void;
}

export const StudentDashboard: React.FC<StudentDashboardProps> = ({
  student,
  requests,
  notices = [],
  onApplyService,
  onRequestClick,
  onNavigateTab,
}) => {
  const activeCount = requests.filter(
    (r) => r.status !== 'Completed' && r.status !== 'Rejected'
  ).length;
  const docsReqCount = requests.filter((r) => r.status === 'Documents Required').length;
  const readyCount = requests.filter((r) => r.status === 'Ready').length;
  const completedCount = requests.filter((r) => r.status === 'Completed').length;

  const sortedRequests = [...requests].sort(
    (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
  );
  const recentRequests = sortedRequests.slice(0, 5);
  const featuredTrackingRequest =
    sortedRequests.find((r) => r.status !== 'Completed' && r.status !== 'Rejected') ||
    sortedRequests[0];

  const recentNotices = notices.slice(0, 3);

  return (
    <div className="space-y-6 pb-10">
      {/* Page Header Card */}
      <div className="bg-white rounded-xl border border-[#E5EAF1] p-5 sm:p-6 shadow-[0_1px_2px_rgba(30,58,95,0.04)]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
          <div className="flex items-center gap-4 min-w-0">
            {student.avatarUrl ? (
              <img
                src={student.avatarUrl}
                alt={student.name}
                className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl object-cover border border-[#E5EAF1] shrink-0"
              />
            ) : (
              <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#1E3A5F] text-white font-bold text-xl flex items-center justify-center shrink-0">
                {student.name.charAt(0)}
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight truncate">
                  {student.name}
                </h1>
                <span className="px-2.5 py-0.5 rounded-md bg-[#3156A5]/10 text-[#3156A5] font-mono text-xs font-semibold">
                  {student.rollNumber}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#64748B] mt-1">
                {student.branch} • {student.year} • Regulation {student.regulation}
              </p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1.5 text-xs text-[#64748B]">
                <span>
                  CGPA: <strong className="text-[#1F2937] font-mono">{student.cgpa.toFixed(2)}</strong>
                </span>
                <span className="hidden sm:inline text-[#CBD5E1]">|</span>
                <span>Batch: {student.admissionYear}–{student.completionYear}</span>
                {student.section && student.section !== '-' && (
                  <>
                    <span className="hidden sm:inline text-[#CBD5E1]">|</span>
                    <span>Section {student.section}</span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('requests')}
              className="px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5F7FB] border border-[#E5EAF1] text-[#1E3A5F] text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span>Track Application</span>
            </button>
            <button
              type="button"
              onClick={() => onApplyService()}
              className="px-4 py-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-colors"
            >
              <FilePlus2 className="w-4 h-4" />
              <span>Apply Now</span>
            </button>
          </div>
        </div>
      </div>

      {/* Pending Action Alert */}
      {docsReqCount > 0 && (
        <div className="bg-[#D99A28]/10 border border-[#D99A28]/35 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#D99A28] text-white flex items-center justify-center shrink-0">
              <AlertTriangle className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#7C530A]">
                Pending Action: {docsReqCount} application{docsReqCount > 1 ? 's' : ''} require document resubmission
              </p>
              <p className="text-[11px] text-[#9A670E] mt-0.5">
                Review the verification remarks and upload clear replacement scans to continue processing.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('requests')}
            className="px-3.5 py-2 rounded-lg bg-[#D99A28] hover:bg-[#B8801C] text-white text-xs font-semibold shrink-0 transition-colors self-start sm:self-auto"
          >
            Review & Upload
          </button>
        </div>
      )}

      {/* Ready to Collect Alert */}
      {readyCount > 0 && (
        <div className="bg-[#16845B]/8 border border-[#16845B]/25 rounded-xl px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#16845B] text-white flex items-center justify-center shrink-0">
              <Award className="w-4 h-4" />
            </div>
            <div>
              <p className="text-xs font-semibold text-[#126B4A]">
                {readyCount} certificate{readyCount > 1 ? 's' : ''} ready for collection
              </p>
              <p className="text-[11px] text-[#16845B] mt-0.5">
                Collect your signed copy at Examination Cell (Room 104) or preview the digital record.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('certificates')}
            className="px-3.5 py-2 rounded-lg bg-[#16845B] hover:bg-[#126B4A] text-white text-xs font-semibold shrink-0 transition-colors self-start sm:self-auto"
          >
            View Documents
          </button>
        </div>
      )}

      {/* Statistics Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Active Requests"
          value={activeCount}
          sublabel={`${requests.length} total applications`}
          icon={Clock}
          tone="royal"
          onClick={() => onNavigateTab('requests')}
        />
        <StatCard
          label="Pending Action"
          value={docsReqCount}
          sublabel={docsReqCount > 0 ? 'Documents required' : 'All documents clear'}
          icon={AlertTriangle}
          tone={docsReqCount > 0 ? 'warning' : 'neutral'}
          onClick={() => onNavigateTab('requests')}
        />
        <StatCard
          label="Ready to Collect"
          value={readyCount}
          sublabel="Signed by Exam Cell"
          icon={Award}
          tone={readyCount > 0 ? 'success' : 'neutral'}
          onClick={() => onNavigateTab('certificates')}
        />
        <StatCard
          label="Completed"
          value={completedCount}
          sublabel="Issued & dispatched"
          icon={CheckCircle2}
          tone="navy"
          onClick={() => onNavigateTab('requests')}
        />
      </div>

      {/* Application Tracking Progress + Announcements */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Certificate Tracking Card */}
        <div className="xl:col-span-8 bg-white rounded-xl border border-[#E5EAF1] p-5 sm:p-6 shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
              <div>
                <h2 className="text-sm font-bold text-[#1E3A5F]">
                  Application Tracking Progress
                </h2>
                <p className="text-xs text-[#64748B] mt-0.5">
                  Live stage status of your most recent certificate application
                </p>
              </div>
              {featuredTrackingRequest && (
                <StatusBadge status={featuredTrackingRequest.status} size="sm" />
              )}
            </div>

            {featuredTrackingRequest ? (
              <div className="space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2 p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs">
                  <div className="min-w-0">
                    <span className="font-mono font-semibold text-[#3156A5]">
                      {featuredTrackingRequest.id}
                    </span>
                    <span className="mx-2 text-[#CBD5E1]">•</span>
                    <span className="font-semibold text-[#1F2937]">
                      {featuredTrackingRequest.serviceName}
                    </span>
                  </div>
                  <span className="text-[#64748B]">
                    Updated{' '}
                    {new Date(featuredTrackingRequest.updatedAt).toLocaleDateString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </span>
                </div>

                <ApplicationProgressTracker status={featuredTrackingRequest.status} />
              </div>
            ) : (
              <div className="py-6 text-center text-xs text-[#64748B]">
                No applications submitted yet. Click <strong className="text-[#1F2937]">Apply Now</strong> to start your first certificate request.
              </div>
            )}
          </div>

          {featuredTrackingRequest && (
            <div className="mt-6 pt-4 border-t border-[#E5EAF1] flex items-center justify-between gap-3">
              <span className="text-xs text-[#64748B] truncate">
                Delivery: <strong className="text-[#1F2937] font-medium">{featuredTrackingRequest.deliveryMode}</strong>
              </span>
              <button
                type="button"
                onClick={() => onRequestClick(featuredTrackingRequest.id)}
                className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F] flex items-center gap-1 shrink-0"
              >
                <span>View Full Timeline</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        {/* Important Announcements Card */}
        <div className="xl:col-span-4 bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] flex flex-col">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Megaphone className="w-4 h-4 text-[#3156A5]" />
              <h2 className="text-sm font-bold text-[#1E3A5F]">Announcements</h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigateTab('announcements')}
              className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F]"
            >
              View all
            </button>
          </div>

          {recentNotices.length === 0 ? (
            <p className="text-xs text-[#64748B] py-6 text-center">No recent announcements.</p>
          ) : (
            <div className="divide-y divide-[#E5EAF1] flex-1">
              {recentNotices.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => onNavigateTab('announcements')}
                  className="w-full py-3 first:pt-0 last:pb-0 text-left group"
                >
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-[10px] font-semibold text-[#64748B]">{n.date}</span>
                    {n.isImportant && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-[#D99A28]/15 text-[#9A670E]">
                        Important
                      </span>
                    )}
                  </div>
                  <p className="text-xs font-semibold text-[#1F2937] group-hover:text-[#3156A5] line-clamp-2 leading-snug transition-colors">
                    {n.title}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Applications Table */}
      <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#E5EAF1] flex items-center justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-[#1E3A5F]">Recent Applications</h2>
            <p className="text-xs text-[#64748B]">Track certificate status and officer remarks</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('requests')}
            className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F] flex items-center gap-1 shrink-0"
          >
            <span>All Applications ({requests.length})</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {recentRequests.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FileText}
              title="No applications submitted yet"
              description="Apply online for Provisional Certificates, Consolidated Marks Memos, Transcripts, or Bonafide certificates."
              actionLabel="Apply Now"
              onAction={() => onApplyService()}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[640px]">
              <thead className="bg-[#F5F7FB] text-[11px] font-semibold uppercase tracking-wider text-[#64748B] border-b border-[#E5EAF1]">
                <tr>
                  <th className="px-5 py-3">Application ID</th>
                  <th className="px-4 py-3">Service</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Delivery</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF1]">
                {recentRequests.map((req) => (
                  <tr
                    key={req.id}
                    onClick={() => onRequestClick(req.id)}
                    className="hover:bg-[#F5F7FB] transition-colors cursor-pointer"
                  >
                    <td className="px-5 py-3.5 font-mono font-semibold text-[#3156A5]">
                      {req.id}
                    </td>
                    <td className="px-4 py-3.5 font-medium text-[#1F2937]">
                      {req.serviceName}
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
                      <span className="inline-flex items-center gap-1 font-semibold text-[#3156A5] hover:text-[#1E3A5F]">
                        Track <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Quick Apply Services Catalog */}
      <div className="space-y-3.5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-[#1E3A5F]">Examination Services</h2>
            <p className="text-xs text-[#64748B]">Select a service to start a new online application</p>
          </div>
          <span className="text-xs font-medium text-[#64748B]">
            {NSRIT_SERVICES.length} services
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {NSRIT_SERVICES.map((svc) => (
            <div
              key={svc.id}
              className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] hover:border-[#3156A5]/40 hover:shadow-[0_4px_12px_rgba(30,58,95,0.06)] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between gap-2 mb-2.5">
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-semibold bg-[#1E3A5F]/8 text-[#1E3A5F]">
                    {svc.code}
                  </span>
                  <span className="text-[11px] font-medium text-[#64748B]">
                    ₹{svc.fee} • {svc.estimatedTime}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#1F2937]">{svc.name}</h3>
                <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 leading-relaxed">
                  {svc.description}
                </p>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E5EAF1] flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => onNavigateTab('helpdesk')}
                  className="text-xs font-medium text-[#64748B] hover:text-[#1E3A5F]"
                >
                  Guidelines
                </button>
                <button
                  type="button"
                  onClick={() => onApplyService(svc.id)}
                  className="px-3 py-1.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold flex items-center gap-1 transition-colors"
                >
                  <span>Apply</span>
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
