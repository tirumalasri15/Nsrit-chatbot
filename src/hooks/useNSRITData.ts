import { useState, useEffect, useCallback, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { apiClient } from '../services/apiClient';
import { NSRIT_SERVICES } from '../data/servicesData';
import type {
  StudentProfile,
  ServiceRequest,
  NotificationItem,
  AuditLogItem,
  VerifiedCertificate,
  NoticeItem,
  CircularRecord,
  BranchItem,
  ServiceItem,
} from '../types';

function circularToNoticeItem(c: CircularRecord): NoticeItem {
  const pubDate = new Date(c.publication_date || c.created_at);
  const formattedDate = pubDate.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
  return {
    id: c.id,
    date: formattedDate,
    title: c.title,
    tag: c.category || 'Circular',
    description: c.body,
    isImportant: c.priority === 'urgent' || c.priority === 'important' || c.pinned,
    issuedBy: c.metadata?.issuedBy || 'Controller of Examinations, NSRIT',
    regulation: c.department_code ? `Dept: ${c.department_code}` : undefined,
  };
}

export function useNSRITData() {
  const { session, profile } = useAuth();

  const [branches, setBranches] = useState<BranchItem[]>([]);
  const [dbServices, setDbServices] = useState<
    Array<{ code: string; name: string; category: string; fee: number; active: boolean; description: string }>
  >([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [certificates, setCertificates] = useState<VerifiedCertificate[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [circulars, setCirculars] = useState<CircularRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [unreadNotificationsCount, setUnreadNotificationsCount] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    if (!session?.access_token || !profile) {
      setBranches([]);
      setDbServices([]);
      setStudents([]);
      setRequests([]);
      setCertificates([]);
      setAuditLogs([]);
      setCirculars([]);
      setNotifications([]);
      setUnreadNotificationsCount(0);
      setError(null);
      return;
    }

    setLoading(true);
    try {
      const [boot, circRes, notifRes] = await Promise.all([
        apiClient.fetchBootstrap(),
        apiClient.fetchCirculars().catch(() => ({ circulars: [] as CircularRecord[] })),
        apiClient.fetchNotifications().catch(() => ({ notifications: [], unreadCount: 0 })),
      ]);

      setBranches(boot.branches || []);
      setDbServices(boot.services || []);
      setRequests(boot.applications || []);
      setCertificates(boot.certificates || []);
      setStudents(boot.students || []);
      setAuditLogs(boot.auditLogs || []);
      setCirculars(circRes.circulars || []);

      const mappedNotifications: NotificationItem[] = (notifRes.notifications || []).map((n) => ({
        id: n.id,
        studentId: n.user_id,
        title: n.title,
        message: n.message,
        type: n.type || 'info',
        requestId: n.reference_type === 'application' ? n.reference_id || undefined : undefined,
        createdAt: n.sent_at || n.created_at,
        isRead: Boolean(n.read),
        actionUrl: n.link || undefined,
      }));
      setNotifications(mappedNotifications);
      setUnreadNotificationsCount(
        typeof notifRes.unreadCount === 'number'
          ? notifRes.unreadCount
          : mappedNotifications.filter((n) => !n.isRead).length
      );
      setError(null);
    } catch (err: any) {
      setError(err?.message || 'Failed to sync portal data.');
    } finally {
      setLoading(false);
    }
  }, [session?.access_token, profile]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const handleRefresh = () => {
      refresh();
    };
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refresh();
      }
    };
    window.addEventListener('nsrit_portal_refresh', handleRefresh);
    window.addEventListener('focus', handleRefresh);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('nsrit_portal_refresh', handleRefresh);
      window.removeEventListener('focus', handleRefresh);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [refresh]);

  const notices = useMemo(() => circulars.map(circularToNoticeItem), [circulars]);

  // Merge DB statutory fee/active state with rich UI step metadata
  const services: ServiceItem[] = useMemo(() => {
    if (dbServices.length === 0) return NSRIT_SERVICES;
    return dbServices
      .filter((s) => s.active)
      .map((dbSvc) => {
        const uiMatch = NSRIT_SERVICES.find((u) => u.code === dbSvc.code);
        return {
          ...(uiMatch || {
            id: dbSvc.code.toLowerCase(),
            shortName: dbSvc.name,
            iconName: 'FileText',
            estimatedTime: '3-7 Working Days',
            requiredDocuments: ['Supporting Document Scan'],
            eligibility: 'Active NSRIT Students / Alumni',
            whatIsIt: dbSvc.description || dbSvc.name,
            whoCanApply: 'NSRIT Students',
            steps: ['Submit Application', 'Staff Verification', 'CoE Approval & Issuance'],
            notes: [],
          }),
          code: dbSvc.code,
          name: dbSvc.name,
          fee: Number(dbSvc.fee),
          description: dbSvc.description || uiMatch?.description || '',
          category: (dbSvc.category as ServiceItem['category']) || uiMatch?.category || 'Degrees & Certificates',
        };
      });
  }, [dbServices]);

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) =>
      prev.map((n) => (n.id === id ? { ...n, isRead: true } : n))
    );
    setUnreadNotificationsCount((c) => Math.max(0, c - 1));
    await apiClient.markNotificationRead(id).catch(() => {});
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadNotificationsCount(0);
    await apiClient.markAllNotificationsRead().catch(() => {});
  }, []);

  const getRequestById = useCallback(
    (id: string) => requests.find((r) => r.id === id),
    [requests]
  );

  const getCertificateByNumber = useCallback(
    (certNumber: string) => {
      const clean = certNumber.trim().toUpperCase();
      return certificates.find((c) => c.certificateNumber.toUpperCase() === clean);
    },
    [certificates]
  );

  return {
    branches,
    services,
    dbServices,
    students,
    requests,
    notifications,
    unreadNotificationsCount,
    auditLogs,
    certificates,
    circulars,
    notices,
    loading,
    error,
    refresh,
    markNotificationRead,
    markAllNotificationsRead,
    getRequestById,
    getCertificateByNumber,
  };
}
