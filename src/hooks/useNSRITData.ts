import { useState, useEffect, useCallback } from 'react';
import { DataStore } from '../services/store';
import {
  testFirestoreConnection,
  seedInitialFirestoreData,
  syncStudentsAndNoticesToFirestore,
  subscribeToRequests,
} from '../services/firebase';
import {
  StudentProfile,
  AdminProfile,
  StaffProfile,
  ServiceRequest,
  NotificationItem,
  AuditLogItem,
  VerifiedCertificate,
  NoticeItem,
} from '../types';

export function useNSRITData() {
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [staff, setStaff] = useState<StaffProfile | null>(null);
  const [admin, setAdmin] = useState<AdminProfile | null>(null);
  const [requests, setRequests] = useState<ServiceRequest[]>([]);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [certificates, setCertificates] = useState<VerifiedCertificate[]>([]);
  const [notices, setNotices] = useState<NoticeItem[]>([]);
  const [isCloudConnected, setIsCloudConnected] = useState<boolean>(false);
  const [session, setSessionState] = useState<{ role: 'student' | 'staff' | 'admin' | null; studentId?: string }>({
    role: null,
  });

  const refresh = useCallback(() => {
    setStudents(DataStore.getStudents());
    setStaff(DataStore.getStaff());
    setAdmin(DataStore.getAdmin());
    setRequests(DataStore.getAllRequests());
    setAuditLogs(DataStore.getAuditLogs());
    setCertificates(DataStore.getCertificates());
    setNotices(DataStore.getNotices());
    const sess = DataStore.getCurrentSession();
    setSessionState(sess);
    if (sess.role === 'student' && sess.studentId) {
      setNotifications(DataStore.getNotifications(sess.studentId));
    } else {
      setNotifications([]);
    }
  }, []);

  useEffect(() => {
    refresh();

    // Validate Firestore connection and seed data
    testFirestoreConnection().then((connected) => {
      setIsCloudConnected(connected);
      const currStudents = DataStore.getStudents();
      const currRequests = DataStore.getAllRequests();
      const currCerts = DataStore.getCertificates();
      const currLogs = DataStore.getAuditLogs();
      const currNotices = DataStore.getNotices();
      seedInitialFirestoreData(currStudents, currRequests, currCerts, currLogs).then(() => {
        syncStudentsAndNoticesToFirestore(currStudents, currNotices);
      });
    });

    // Real-time Firestore subscription for requests
    const unsubscribe = subscribeToRequests((firestoreRequests) => {
      if (firestoreRequests && firestoreRequests.length > 0) {
        setRequests(firestoreRequests);
      }
    });

    const handleUpdate = () => {
      refresh();
    };

    window.addEventListener('nsrit_store_updated', handleUpdate);
    window.addEventListener('storage', handleUpdate);

    return () => {
      window.removeEventListener('nsrit_store_updated', handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      if (unsubscribe) unsubscribe();
    };
  }, [refresh]);

  const currentStudent = session.role === 'student' && session.studentId
    ? students.find((s) => s.id === session.studentId) || null
    : null;

  const currentStaff = session.role === 'staff' ? staff : null;

  const currentAdmin = session.role === 'admin' ? admin : null;

  const currentUser = session.role === 'student' && currentStudent
    ? { role: 'student' as const, ...currentStudent }
    : session.role === 'staff' && staff
    ? { role: 'staff' as const, ...staff }
    : session.role === 'admin' && admin
    ? { role: 'admin' as const, ...admin }
    : null;

  const studentRequests = currentStudent
    ? requests.filter((r) => r.studentId === currentStudent.id)
    : [];

  const unreadNotificationsCount = notifications.filter((n) => !n.isRead).length;

  return {
    students,
    staff,
    currentStaff,
    admin,
    currentAdmin,
    currentUser,
    requests,
    notifications,
    unreadNotificationsCount,
    auditLogs,
    certificates,
    notices,
    isCloudConnected,
    session,
    currentStudent,
    studentRequests,
    currentStudentRequests: studentRequests,
    refresh,
    loginAsStudent: (rollOrId: string) => {
      const std = DataStore.getStudentByRoll(rollOrId) || DataStore.getStudentById(rollOrId);
      if (std) {
        DataStore.setSession('student', std.id);
        refresh();
        return true;
      }
      return false;
    },
    loginAsStaff: () => {
      DataStore.setSession('staff');
      refresh();
      return true;
    },
    loginAsAdmin: (adminId?: string) => {
      DataStore.setSession('admin');
      refresh();
      return true;
    },
    logout: () => {
      DataStore.setSession(null);
      refresh();
    },
    resetData: () => {
      DataStore.resetToDemoData();
      refresh();
    },
    markNotificationRead: (id: string) => {
      DataStore.markNotificationRead(id);
      refresh();
    },
    markAllNotificationsRead: (studentId?: string) => {
      const targetId = studentId || currentStudent?.id;
      if (targetId) {
        DataStore.markAllNotificationsRead(targetId);
        refresh();
      }
    },
    getRequestById: (id: string) => {
      return DataStore.getRequestById(id);
    },
    getCertificateByNumber: (certNumber: string) => {
      return DataStore.verifyCertificateByNumber(certNumber);
    },
  };
}
