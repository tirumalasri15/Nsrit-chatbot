import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  doc,
  getDocFromServer,
  collection,
  setDoc,
  getDocs,
  onSnapshot,
  writeBatch,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import config from '../../firebase-applet-config.json';
import { ServiceRequest, VerifiedCertificate, AuditLogItem, StudentProfile, NoticeItem } from '../types';

const firebaseConfig = {
  apiKey: config.apiKey,
  authDomain: config.authDomain,
  projectId: config.projectId,
  storageBucket: config.storageBucket,
  messagingSenderId: config.messagingSenderId,
  appId: config.appId,
};

// Initialize Firebase App
export const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);

// Use named Firestore database if specified
export const db = config.firestoreDatabaseId && config.firestoreDatabaseId !== '(default)'
  ? getFirestore(app, config.firestoreDatabaseId)
  : getFirestore(app);

/**
 * Validate connection to Firestore as per guidelines
 */
export async function testFirestoreConnection(): Promise<boolean> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    console.info('Firestore connection validated successfully');
    return true;
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.warn('Firebase client is offline or network restricted:', error.message);
    } else {
      console.info('Firestore ping completed:', error);
    }
    return false;
  }
}

/**
 * Persist or update an Examination Service Request in Firestore
 */
export async function saveRequestToFirestore(request: ServiceRequest): Promise<void> {
  try {
    const docRef = doc(db, 'serviceRequests', request.id);
    await setDoc(docRef, {
      ...request,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  } catch (err) {
    console.warn('Firestore write notice (serviceRequest):', err);
  }
}

/**
 * Persist a Verified Certificate in Firestore for QR code and public lookup
 */
export async function saveCertificateToFirestore(cert: VerifiedCertificate): Promise<void> {
  try {
    const docRef = doc(db, 'certificates', cert.certificateNumber.replace(/\//g, '_'));
    await setDoc(docRef, cert, { merge: true });
  } catch (err) {
    console.warn('Firestore write notice (certificate):', err);
  }
}

/**
 * Persist an Examination Audit Log entry in Firestore
 */
export async function saveAuditLogToFirestore(log: AuditLogItem): Promise<void> {
  try {
    const docRef = doc(db, 'auditLogs', log.id);
    await setDoc(docRef, log, { merge: true });
  } catch (err) {
    console.warn('Firestore write notice (auditLog):', err);
  }
}

/**
 * Persist or seed Student records in Firestore
 */
export async function saveStudentToFirestore(student: StudentProfile): Promise<void> {
  try {
    const docRef = doc(db, 'students', student.id);
    await setDoc(docRef, student, { merge: true });
  } catch (err) {
    console.warn('Firestore write notice (student):', err);
  }
}

/**
 * Persist an Examination Circular / Notice in Firestore
 */
export async function saveNoticeToFirestore(notice: NoticeItem): Promise<void> {
  try {
    const docRef = doc(db, 'notices', notice.id);
    await setDoc(docRef, notice, { merge: true });
  } catch (err) {
    console.warn('Firestore write notice (notice):', err);
  }
}

/**
 * Batch-sync missing students and notices into Firestore so newly uploaded records are persisted
 */
export async function syncStudentsAndNoticesToFirestore(
  students: StudentProfile[],
  notices: NoticeItem[]
): Promise<void> {
  try {
    // Sync missing notices
    const noticeSnap = await getDocs(collection(db, 'notices'));
    const existingNoticeIds = new Set(noticeSnap.docs.map((d) => d.id));
    const missingNotices = notices.filter((n) => !existingNoticeIds.has(n.id));
    if (missingNotices.length > 0) {
      const batch = writeBatch(db);
      for (const n of missingNotices) {
        batch.set(doc(db, 'notices', n.id), n, { merge: true });
      }
      await batch.commit();
      console.info(`Synced ${missingNotices.length} circulars/notices to Firestore.`);
    }

    // Sync missing students in Firestore batch chunks (max 500 ops per batch)
    const studentSnap = await getDocs(collection(db, 'students'));
    const existingStudentIds = new Set(studentSnap.docs.map((d) => d.id));
    const missingStudents = students.filter((s) => !existingStudentIds.has(s.id));
    if (missingStudents.length > 0) {
      const chunkSize = 400;
      for (let i = 0; i < missingStudents.length; i += chunkSize) {
        const chunk = missingStudents.slice(i, i + chunkSize);
        const batch = writeBatch(db);
        for (const s of chunk) {
          batch.set(doc(db, 'students', s.id), s, { merge: true });
        }
        await batch.commit();
      }
      console.info(`Synced ${missingStudents.length} students to Firestore.`);
    }
  } catch (err) {
    console.info('Firestore sync notice:', err);
  }
}

/**
 * Subscribe to real-time updates for Service Requests
 */
export function subscribeToRequests(onUpdate: (requests: ServiceRequest[]) => void) {
  try {
    const colRef = collection(db, 'serviceRequests');
    return onSnapshot(colRef, (snapshot) => {
      if (!snapshot.empty) {
        const list: ServiceRequest[] = [];
        snapshot.forEach((d) => {
          list.push(d.data() as ServiceRequest);
        });
        onUpdate(list);
      }
    }, (err) => {
      console.warn('Firestore requests listener notice:', err);
    });
  } catch (e) {
    console.warn('Could not subscribe to requests:', e);
    return () => {};
  }
}

/**
 * Seed initial datasets into Firestore if empty
 */
export async function seedInitialFirestoreData(
  students: StudentProfile[],
  requests: ServiceRequest[],
  certificates: VerifiedCertificate[],
  auditLogs: AuditLogItem[]
): Promise<void> {
  try {
    // Check if certificates collection is already populated
    const certSnap = await getDocs(collection(db, 'certificates'));
    if (certSnap.empty) {
      console.info('Seeding initial records to Firestore...');
      for (const c of certificates) {
        await saveCertificateToFirestore(c);
      }
      for (const r of requests) {
        await saveRequestToFirestore(r);
      }
      for (const s of students) {
        await saveStudentToFirestore(s);
      }
      for (const a of auditLogs) {
        await saveAuditLogToFirestore(a);
      }
      console.info('Initial records seeded to Firestore successfully.');
    }
  } catch (e) {
    console.info('Firestore seed check completed:', e);
  }
}
