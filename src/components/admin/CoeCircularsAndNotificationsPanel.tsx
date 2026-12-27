import React, { useEffect, useState } from 'react';
import {
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  Megaphone,
  Plus,
  Send,
  Trash2,
  UploadCloud,
  Users,
  X,
} from 'lucide-react';
import type {
  BranchItem,
  CircularReader,
  CircularRecord,
  RecipientUser,
} from '../../types';
import { apiClient } from '../../services/apiClient';
import { EmptyState } from '../common/EmptyState';

interface CoeCircularsAndNotificationsPanelProps {
  circulars: CircularRecord[];
  branches: BranchItem[];
}

export const CoeCircularsAndNotificationsPanel: React.FC<
  CoeCircularsAndNotificationsPanelProps
> = ({ circulars, branches }) => {
  const [subTab, setSubTab] = useState<'circulars' | 'notifications'>('circulars');
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Circular form state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [refNumber, setRefNumber] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState('Examination Schedule');
  const [targetRole, setTargetRole] = useState<'all' | 'student' | 'staff' | 'coe'>('all');
  const [departmentCode, setDepartmentCode] = useState('');
  const [priority, setPriority] = useState<'normal' | 'important' | 'urgent'>('important');
  const [status, setStatus] = useState<'draft' | 'published'>('published');
  const [publicationDate, setPublicationDate] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [pinned, setPinned] = useState(false);
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);

  // Read receipts modal
  const [readersModalCircular, setReadersModalCircular] = useState<CircularRecord | null>(null);
  const [readers, setReaders] = useState<CircularReader[]>([]);
  const [loadingReaders, setLoadingReaders] = useState(false);

  // Notification composer & analytics state
  const [recipients, setRecipients] = useState<RecipientUser[]>([]);
  const [sentItems, setSentItems] = useState<any[]>([]);
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [audienceType, setAudienceType] = useState<
    'all_students' | 'all_staff' | 'all' | 'department' | 'users'
  >('all_students');
  const [notifBranch, setNotifBranch] = useState('');
  const [selectedUserIds, setSelectedUserIds] = useState<string[]>([]);
  const [userFilter, setUserFilter] = useState('');
  const [notifType, setNotifType] = useState<'info' | 'success' | 'warning' | 'danger'>('info');
  const [scheduledFor, setScheduledFor] = useState('');
  const [sendPush, setSendPush] = useState(true);
  const [sendEmail, setSendEmail] = useState(false);

  const loadNotificationMeta = async () => {
    try {
      const [recRes, sentRes] = await Promise.all([
        apiClient.fetchNotificationRecipients(),
        apiClient.fetchSentNotifications(),
      ]);
      setRecipients(recRes.users || []);
      setSentItems(sentRes.items || []);
    } catch {
      // ignore if user switches quickly
    }
  };

  useEffect(() => {
    if (subTab === 'notifications') {
      loadNotificationMeta();
    }
  }, [subTab]);

  const resetCircularForm = () => {
    setEditingId(null);
    setTitle('');
    setRefNumber('');
    setBody('');
    setCategory('Examination Schedule');
    setTargetRole('all');
    setDepartmentCode('');
    setPriority('important');
    setStatus('published');
    setPublicationDate('');
    setExpiryDate('');
    setPinned(false);
    setAttachmentFile(null);
  };

  const handleSaveCircular = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!title.trim() || !body.trim()) {
      setError('Circular title and description are required.');
      return;
    }

    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('body', body.trim());
      if (refNumber.trim()) fd.append('ref_number', refNumber.trim());
      fd.append('category', category);
      fd.append('target_role', targetRole);
      if (departmentCode) fd.append('department_code', departmentCode);
      fd.append('priority', priority);
      fd.append('status', status);
      fd.append('pinned', String(pinned));
      if (publicationDate) fd.append('publication_date', new Date(publicationDate).toISOString());
      if (expiryDate) fd.append('expiry_date', new Date(expiryDate).toISOString());
      if (attachmentFile) fd.append('attachment', attachmentFile);

      if (editingId) {
        await apiClient.updateCircular(editingId, fd);
        setSuccessMsg('Circular updated successfully.');
      } else {
        const res = await apiClient.createCircular(fd);
        const notifiedCount = res.notificationSummary?.created || 0;
        setSuccessMsg(
          status === 'published'
            ? `Circular published and ${notifiedCount} user notification(s) dispatched.`
            : 'Circular saved as draft (hidden from students & staff).'
        );
      }
      resetCircularForm();
    } catch (err: any) {
      setError(err?.message || 'Failed to save circular.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditCircular = (c: CircularRecord) => {
    setEditingId(c.id);
    setTitle(c.title);
    setRefNumber(c.ref_number || '');
    setBody(c.body);
    setCategory(c.category || 'Examination Schedule');
    setTargetRole(c.target_role || 'all');
    setDepartmentCode(c.department_code || '');
    setPriority(c.priority || 'normal');
    setStatus(c.status === 'archived' ? 'draft' : c.status);
    setPinned(Boolean(c.pinned));
    setAttachmentFile(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleQuickStatus = async (c: CircularRecord, nextStatus: 'published' | 'archived') => {
    setError(null);
    setSuccessMsg(null);
    try {
      await apiClient.updateCircular(c.id, { status: nextStatus });
      setSuccessMsg(
        nextStatus === 'published' ? `Published "${c.title}".` : `Withdrew/archived "${c.title}".`
      );
    } catch (err: any) {
      setError(err?.message || 'Failed to update circular status.');
    }
  };

  const handleDeleteCircular = async (c: CircularRecord) => {
    setError(null);
    setSuccessMsg(null);
    try {
      await apiClient.deleteCircular(c.id);
      if (editingId === c.id) resetCircularForm();
      setSuccessMsg(`Deleted circular "${c.title}".`);
    } catch (err: any) {
      setError(err?.message || 'Failed to delete circular.');
    }
  };

  const handleViewReaders = async (c: CircularRecord) => {
    setReadersModalCircular(c);
    setLoadingReaders(true);
    try {
      const res = await apiClient.getCircularReaders(c.id);
      setReaders(res.readers || []);
    } catch {
      setReaders([]);
    } finally {
      setLoadingReaders(false);
    }
  };

  const handleOpenAttachment = async (c: CircularRecord) => {
    try {
      const { signedUrl } = await apiClient.getCircularAttachmentUrl(c.id);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setError(err?.message || 'Could not open PDF attachment.');
    }
  };

  const handleSendNotification = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!notifTitle.trim() || !notifMessage.trim()) {
      setError('Notification title and message are required.');
      return;
    }

    setSubmitting(true);
    try {
      const { summary } = await apiClient.sendNotification({
        title: notifTitle.trim(),
        message: notifMessage.trim(),
        audienceType,
        branchCode: audienceType === 'department' ? notifBranch : null,
        userIds: audienceType === 'users' ? selectedUserIds : undefined,
        type: notifType,
        scheduledFor: scheduledFor ? new Date(scheduledFor).toISOString() : null,
        sendPush,
        sendEmail,
      });

      setSuccessMsg(
        summary.scheduled
          ? `Scheduled notification for ${summary.created} recipient(s).`
          : `Sent to ${summary.created} user(s) (Push: ${summary.pushSent} sent, Email: ${summary.emailSent} sent).`
      );
      setNotifTitle('');
      setNotifMessage('');
      setScheduledFor('');
      setSelectedUserIds([]);
      await loadNotificationMeta();
    } catch (err: any) {
      setError(err?.message || 'Failed to send notification.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProcessScheduled = async () => {
    setError(null);
    setSuccessMsg(null);
    try {
      const res = await apiClient.processScheduledNotifications();
      setSuccessMsg(
        `Processed ${res.processed} due scheduled notification(s) (Push: ${res.pushSent}, Email: ${res.emailSent}).`
      );
      await loadNotificationMeta();
    } catch (err: any) {
      setError(err?.message || 'Failed to process scheduled notifications.');
    }
  };

  const filteredRecipients = recipients.filter((u) => {
    if (!userFilter.trim()) return true;
    const q = userFilter.toLowerCase();
    return (
      u.full_name.toLowerCase().includes(q) ||
      (u.roll_number || '').toLowerCase().includes(q) ||
      (u.email || '').toLowerCase().includes(q) ||
      u.role.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-[#1E3A5F]">
            CoE Circulars & Notification Control
          </h2>
          <p className="text-xs text-[#64748B]">
            Publish official examination circulars with PDF attachments and dispatch targeted or scheduled alerts.
          </p>
        </div>

        <div className="inline-flex rounded-lg border border-[#E5EAF1] bg-white p-1 self-start">
          <button
            type="button"
            onClick={() => setSubTab('circulars')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              subTab === 'circulars'
                ? 'bg-[#3156A5] text-white'
                : 'text-[#64748B] hover:text-[#1E3A5F]'
            }`}
          >
            <Megaphone className="w-3.5 h-3.5" />
            Circulars ({circulars.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('notifications')}
            className={`px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              subTab === 'notifications'
                ? 'bg-[#3156A5] text-white'
                : 'text-[#64748B] hover:text-[#1E3A5F]'
            }`}
          >
            <Bell className="w-3.5 h-3.5" />
            Notifications & Scheduling
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-[#DC5454]/10 border border-[#DC5454]/25 text-xs text-[#B83B3B]">
          {error}
        </div>
      )}
      {successMsg && (
        <div className="p-3.5 rounded-xl bg-[#16845B]/10 border border-[#16845B]/25 text-xs text-[#126B4A] flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {subTab === 'circulars' && (
        <div className="space-y-6">
          {/* Publish / Edit Circular Form */}
          <form
            onSubmit={handleSaveCircular}
            className="bg-white rounded-xl border border-[#E5EAF1] p-5 sm:p-6 shadow-[0_1px_2px_rgba(30,58,95,0.04)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5EAF1] pb-3">
              <h3 className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                <Plus className="w-4 h-4 text-[#3156A5]" />
                {editingId ? 'Edit Examination Circular' : 'Create / Publish New Circular'}
              </h3>
              {editingId && (
                <button
                  type="button"
                  onClick={resetCircularForm}
                  className="text-xs font-semibold text-[#64748B] hover:text-[#1F2937]"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Circular Title *
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. B.Tech IV-I End Semester Examination Fee Notification"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white"
                  required
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Reference Number
                </label>
                <input
                  type="text"
                  value={refNumber}
                  onChange={(e) => setRefNumber(e.target.value)}
                  placeholder="e.g. NSRIT/COE/2026/042"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="Examination Schedule">Examination Schedule</option>
                  <option value="Fee Notification">Fee Notification</option>
                  <option value="Results & Revaluation">Results & Revaluation</option>
                  <option value="Hall Tickets">Hall Tickets</option>
                  <option value="Certificate Distribution">Certificate Distribution</option>
                  <option value="General Circular">General Circular</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Target Audience
                </label>
                <select
                  value={targetRole}
                  onChange={(e) => setTargetRole(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="all">All Users (Students & Staff)</option>
                  <option value="student">Students Only</option>
                  <option value="staff">Staff Only</option>
                  <option value="coe">CoE Internal</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Department (Optional)
                </label>
                <select
                  value={departmentCode}
                  onChange={(e) => setDepartmentCode(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="">All Departments</option>
                  {branches.map((b) => (
                    <option key={b.code} value={b.code}>
                      {b.code} — {b.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="normal">Normal</option>
                  <option value="important">Important</option>
                  <option value="urgent">Urgent</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Publication Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="published">Published (Visible & Notify)</option>
                  <option value="draft">Draft (Hidden from Users)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Publication Date (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={publicationDate}
                  onChange={(e) => setPublicationDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB]"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Expiry Date (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={expiryDate}
                  onChange={(e) => setExpiryDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB]"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  PDF / Document Attachment (Max 4 MB)
                </label>
                <label className="cursor-pointer inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] hover:bg-[#EEF2F8] text-xs font-medium text-[#1E3A5F]">
                  <UploadCloud className="w-4 h-4 text-[#3156A5]" />
                  <span>{attachmentFile ? attachmentFile.name : 'Choose PDF or Image'}</span>
                  <input
                    type="file"
                    accept=".pdf,.jpg,.jpeg,.png"
                    className="hidden"
                    onChange={(e) => setAttachmentFile(e.target.files?.[0] || null)}
                  />
                </label>
              </div>
            </div>

            <div className="text-xs">
              <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                Circular Description / Body *
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Enter official instructions, schedule dates, fee details, or notice text..."
                className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white"
                required
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5EAF1]">
              <label className="inline-flex items-center gap-2 text-xs text-[#475569] cursor-pointer">
                <input
                  type="checkbox"
                  checked={pinned}
                  onChange={(e) => setPinned(e.target.checked)}
                  className="rounded"
                />
                Pin circular at top
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>
                  {submitting
                    ? 'Saving...'
                    : editingId
                    ? 'Update Circular'
                    : status === 'published'
                    ? 'Publish & Notify Audience'
                    : 'Save Draft'}
                </span>
              </button>
            </div>
          </form>

          {/* Circulars Registry */}
          {circulars.length === 0 ? (
            <EmptyState
              icon={Megaphone}
              title="No circulars created yet"
              description="Use the form above to publish official examination circulars and attach PDF notices."
            />
          ) : (
            <div className="bg-white rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
              {circulars.map((c) => (
                <div
                  key={c.id}
                  className="p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#F5F7FB]"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                          c.status === 'published'
                            ? 'bg-[#16845B]/12 text-[#16845B]'
                            : c.status === 'draft'
                            ? 'bg-[#D99A28]/15 text-[#9A670E]'
                            : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {c.status}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-[#1E3A5F]/8 text-[#1E3A5F]">
                        {c.category}
                      </span>
                      {c.ref_number && (
                        <span className="font-mono text-[10px] text-[#64748B]">
                          {c.ref_number}
                        </span>
                      )}
                      <span className="text-[10px] text-[#3156A5] font-medium">
                        Target: {c.target_role.toUpperCase()}
                        {c.department_code ? ` (${c.department_code})` : ''}
                      </span>
                      <span className="text-[10px] text-[#64748B]">
                        Reads: {c.readCount ?? 0}
                      </span>
                    </div>
                    <h4 className="text-sm font-semibold text-[#1F2937]">{c.title}</h4>
                    <p className="text-xs text-[#64748B] line-clamp-2">{c.body}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {c.attachment_path && (
                      <button
                        type="button"
                        onClick={() => handleOpenAttachment(c)}
                        className="px-2.5 py-1.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs font-semibold text-[#3156A5] flex items-center gap-1"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        PDF
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleViewReaders(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs font-semibold text-[#1E3A5F] flex items-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      Readers
                    </button>
                    <button
                      type="button"
                      onClick={() => handleEditCircular(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5EAF1] text-xs font-semibold text-[#475569]"
                    >
                      Edit
                    </button>
                    {c.status !== 'published' ? (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(c, 'published')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#16845B] text-white text-xs font-semibold"
                      >
                        Publish
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQuickStatus(c, 'archived')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#DC5454]/10 text-[#DC5454] text-xs font-semibold"
                      >
                        Withdraw
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleDeleteCircular(c)}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#E5EAF1] hover:border-[#DC5454]/40 text-xs font-semibold text-[#DC5454] flex items-center gap-1"
                      title="Delete circular"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {subTab === 'notifications' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSendNotification}
            className="bg-white rounded-xl border border-[#E5EAF1] p-5 sm:p-6 shadow-[0_1px_2px_rgba(30,58,95,0.04)] space-y-4"
          >
            <div className="flex items-center justify-between border-b border-[#E5EAF1] pb-3">
              <h3 className="text-sm font-bold text-[#1E3A5F] flex items-center gap-2">
                <Send className="w-4 h-4 text-[#3156A5]" />
                Send or Schedule Notification
              </h3>
              <button
                type="button"
                onClick={handleProcessScheduled}
                className="px-3 py-1.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-[11px] font-semibold text-[#1E3A5F] flex items-center gap-1"
              >
                <Clock className="w-3.5 h-3.5" />
                Run Due Scheduled
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Target Audience
                </label>
                <select
                  value={audienceType}
                  onChange={(e) => setAudienceType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="all_students">All Students</option>
                  <option value="all_staff">All Staff</option>
                  <option value="all">All Users (Students, Staff, CoE)</option>
                  <option value="department">Specific Department</option>
                  <option value="users">Selected Individual Users</option>
                </select>
              </div>

              {audienceType === 'department' && (
                <div>
                  <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                    Department / Branch *
                  </label>
                  <select
                    value={notifBranch}
                    onChange={(e) => setNotifBranch(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                    required
                  >
                    <option value="">Select branch...</option>
                    {branches.map((b) => (
                      <option key={b.code} value={b.code}>
                        {b.code} — {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Alert Type
                </label>
                <select
                  value={notifType}
                  onChange={(e) => setNotifType(e.target.value as any)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-white"
                >
                  <option value="info">Information</option>
                  <option value="success">Success / Approval</option>
                  <option value="warning">Important / Deadline</option>
                  <option value="danger">Urgent Alert</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Schedule For Future (Optional)
                </label>
                <input
                  type="datetime-local"
                  value={scheduledFor}
                  onChange={(e) => setScheduledFor(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB]"
                />
              </div>

              <div className="md:col-span-2 lg:col-span-3">
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Title *
                </label>
                <input
                  type="text"
                  value={notifTitle}
                  onChange={(e) => setNotifTitle(e.target.value)}
                  placeholder="e.g. Hall Ticket Download Window Open"
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white"
                  required
                />
              </div>

              <div className="md:col-span-2 lg:col-span-3">
                <label className="block text-[11px] font-semibold text-[#475569] uppercase mb-1">
                  Message *
                </label>
                <textarea
                  rows={3}
                  value={notifMessage}
                  onChange={(e) => setNotifMessage(e.target.value)}
                  placeholder="Write notification message..."
                  className="w-full px-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white"
                  required
                />
              </div>
            </div>

            {audienceType === 'users' && (
              <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] space-y-2 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#1E3A5F] flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5" />
                    Select Recipients ({selectedUserIds.length} selected)
                  </span>
                  <input
                    type="text"
                    value={userFilter}
                    onChange={(e) => setUserFilter(e.target.value)}
                    placeholder="Filter name, roll no, role..."
                    className="px-2.5 py-1 rounded border border-[#E5EAF1] bg-white text-xs"
                  />
                </div>
                <div className="max-h-40 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                  {filteredRecipients.map((u) => {
                    const checked = selectedUserIds.includes(u.id);
                    return (
                      <label
                        key={u.id}
                        className="flex items-center gap-2 p-2 rounded bg-white border border-[#E5EAF1] cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() =>
                            setSelectedUserIds((prev) =>
                              checked ? prev.filter((x) => x !== u.id) : [...prev, u.id]
                            )
                          }
                        />
                        <span className="truncate">
                          <strong>{u.full_name}</strong> ({u.role}
                          {u.roll_number ? ` • ${u.roll_number}` : ''})
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#E5EAF1] text-xs">
              <div className="flex flex-wrap items-center gap-4 text-[#475569]">
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendPush}
                    onChange={(e) => setSendPush(e.target.checked)}
                  />
                  Browser Push Notification
                </label>
                <label className="inline-flex items-center gap-1.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={sendEmail}
                    onChange={(e) => setSendEmail(e.target.checked)}
                  />
                  Send Email (if provider configured)
                </label>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] disabled:opacity-50 text-white text-xs font-semibold flex items-center gap-1.5"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{scheduledFor ? 'Schedule Notification' : 'Send Notification Now'}</span>
              </button>
            </div>
          </form>

          {/* Delivery & Read Tracking Log */}
          <div className="bg-white rounded-xl border border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#E5EAF1] flex items-center justify-between">
              <div>
                <h4 className="text-sm font-bold text-[#1E3A5F]">
                  Delivery & Read Status Log
                </h4>
                <p className="text-xs text-[#64748B]">
                  Live delivery outcomes across In-App, Web Push, and Email
                </p>
              </div>
              <span className="text-xs font-mono text-[#64748B]">{sentItems.length} records</span>
            </div>

            {sentItems.length === 0 ? (
              <div className="p-8 text-center text-xs text-[#64748B]">
                No notifications published by CoE yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs min-w-[700px]">
                  <thead className="bg-[#F5F7FB] border-b border-[#E5EAF1] text-[#64748B] text-[11px] uppercase">
                    <tr>
                      <th className="px-4 py-2.5">Recipient</th>
                      <th className="px-4 py-2.5">Title</th>
                      <th className="px-4 py-2.5">Delivery</th>
                      <th className="px-4 py-2.5">Channels</th>
                      <th className="px-4 py-2.5">Read Status</th>
                      <th className="px-4 py-2.5">Timestamp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF1]">
                    {sentItems.map((item) => (
                      <tr key={item.id} className="hover:bg-[#F5F7FB]">
                        <td className="px-4 py-3">
                          <span className="font-semibold text-[#1F2937] block">
                            {item.profiles?.full_name || 'User'}
                          </span>
                          <span className="text-[10px] font-mono text-[#64748B]">
                            {item.profiles?.role}
                            {item.profiles?.roll_number ? ` • ${item.profiles.roll_number}` : ''}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-medium text-[#1F2937]">{item.title}</td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase ${
                              item.delivery_status === 'sent'
                                ? 'bg-[#16845B]/12 text-[#16845B]'
                                : item.delivery_status === 'scheduled'
                                ? 'bg-[#D99A28]/15 text-[#9A670E]'
                                : 'bg-[#DC5454]/12 text-[#DC5454]'
                            }`}
                          >
                            {item.delivery_status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-[#64748B]">
                          {(item.deliveries || []).map((d: any, i: number) => (
                            <span key={i} className="inline-block mr-2">
                              {d.channel}:{d.status}
                            </span>
                          ))}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                              item.read
                                ? 'bg-[#16845B]/12 text-[#16845B]'
                                : 'bg-slate-100 text-[#64748B]'
                            }`}
                          >
                            {item.read ? 'Read' : 'Unread'}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[11px] text-[#64748B]">
                          {new Date(item.scheduled_for || item.created_at).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Readers Modal */}
      {readersModalCircular && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px]"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReadersModalCircular(null);
          }}
        >
          <div className="w-full max-w-lg bg-white rounded-xl shadow-2xl border border-[#E5EAF1] p-5 space-y-4">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5EAF1] pb-3">
              <div>
                <h3 className="text-sm font-bold text-[#1E3A5F]">Circular Read Receipts</h3>
                <p className="text-xs text-[#64748B] mt-0.5">{readersModalCircular.title}</p>
              </div>
              <button
                type="button"
                onClick={() => setReadersModalCircular(null)}
                className="text-[#64748B]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {loadingReaders ? (
              <p className="text-xs text-[#64748B] py-6 text-center">Loading read receipts...</p>
            ) : readers.length === 0 ? (
              <p className="text-xs text-[#64748B] py-6 text-center">
                No users have opened this circular yet.
              </p>
            ) : (
              <div className="max-h-72 overflow-y-auto divide-y divide-[#E5EAF1]">
                {readers.map((r) => (
                  <div key={r.user_id} className="py-2.5 flex items-center justify-between text-xs">
                    <div>
                      <p className="font-semibold text-[#1F2937]">
                        {r.profiles?.full_name || r.user_id}
                      </p>
                      <p className="text-[11px] text-[#64748B]">
                        {r.profiles?.role?.toUpperCase()}
                        {r.profiles?.roll_number ? ` • ${r.profiles.roll_number}` : ''}
                      </p>
                    </div>
                    <span className="text-[11px] text-[#64748B] flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      {new Date(r.read_at).toLocaleString('en-GB', {
                        day: 'numeric',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
