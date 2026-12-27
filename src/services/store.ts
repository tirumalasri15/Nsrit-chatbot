/**
 * NSRIT Examination Management System - Data Store & Local Persistence Layer
 */
import {
  StudentProfile,
  AdminProfile,
  StaffProfile,
  ServiceRequest,
  NotificationItem,
  AuditLogItem,
  VerifiedCertificate,
  ApplicationStatus,
  UploadedDocument,
  NoticeItem,
} from '../types';
import {
  saveRequestToFirestore,
  saveCertificateToFirestore,
  saveAuditLogToFirestore,
} from './firebase';
import { UPLOADED_STUDENTS } from '../data/uploadedStudents';
import { NSRIT_NOTICES } from '../data/servicesData';

// Key names for localStorage
const STORAGE_KEYS = {
  CURRENT_USER: 'nsrit_ems_current_user',
  CURRENT_ROLE: 'nsrit_ems_current_role',
  STUDENTS: 'nsrit_ems_students',
  STAFF: 'nsrit_ems_staff',
  ADMINS: 'nsrit_ems_admins',
  REQUESTS: 'nsrit_ems_requests',
  NOTIFICATIONS: 'nsrit_ems_notifications',
  AUDIT_LOGS: 'nsrit_ems_audit_logs',
  CERTIFICATES: 'nsrit_ems_certificates',
  NOTICES: 'nsrit_ems_notices',
};

// Initial Demo Students
export const INITIAL_STUDENTS: StudentProfile[] = [
  {
    id: 'std_01',
    rollNumber: '22L31A0501',
    name: 'K. Sai Kiran',
    fatherName: 'K. Venkata Rao',
    dob: '2004-05-14',
    gender: 'Male',
    branch: 'Computer Science & Engineering',
    branchCode: 'CSE',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '22l31a0501@nsrit.edu.in',
    phone: '+91 98480 22331',
    cgpa: 8.74,
    admissionYear: '2022',
    completionYear: '2026',
    address: 'Plot 42, Midhilapuri Colony, Madhurawada, Visakhapatnam, AP - 530048',
    avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    section: 'CSE-A',
  },
  {
    id: 'std_02',
    rollNumber: '22L31A0412',
    name: 'P. Ananya',
    fatherName: 'P. Subba Rao',
    dob: '2004-08-22',
    gender: 'Female',
    branch: 'Electronics & Communication Engineering',
    branchCode: 'ECE',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '22l31a0412@nsrit.edu.in',
    phone: '+91 94401 88992',
    cgpa: 9.12,
    admissionYear: '2022',
    completionYear: '2026',
    address: 'H.No 12-4-15, MVP Colony, Sector 3, Visakhapatnam, AP - 530017',
    avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=150&auto=format&fit=crop&q=80',
    section: 'ECE-B',
  },
  {
    id: 'std_03',
    rollNumber: '21L31A1208',
    name: 'V. Rakesh',
    fatherName: 'V. Appala Naidu',
    dob: '2003-11-09',
    gender: 'Male',
    branch: 'Information Technology',
    branchCode: 'IT',
    year: 'Graduated (Batch 2025)',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '21l31a1208@nsrit.edu.in',
    phone: '+91 99890 11223',
    cgpa: 8.35,
    admissionYear: '2021',
    completionYear: '2025',
    address: 'D.No 5-21, Pendurthi Road, Visakhapatnam, AP - 531173',
    section: 'IT-A',
  },
  {
    id: 'std_04',
    rollNumber: '23L35A0504',
    name: 'S. Divya',
    fatherName: 'S. Prasad',
    dob: '2004-02-18',
    gender: 'Female',
    branch: 'Artificial Intelligence & Data Science',
    branchCode: 'AI&DS',
    year: 'III B.Tech II Sem',
    regulation: 'NR21',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '23l35a0504@nsrit.edu.in',
    phone: '+91 88970 44556',
    cgpa: 8.52,
    admissionYear: '2023',
    completionYear: '2026',
    address: 'Gajuwaka, Visakhapatnam, AP - 530026',
    section: 'AI&DS',
  },
  {
    id: 'std_05',
    rollNumber: '22L31A0307',
    name: 'B. Tarun',
    fatherName: 'B. Nageswara Rao',
    dob: '2004-07-30',
    gender: 'Male',
    branch: 'Mechanical Engineering',
    branchCode: 'MECH',
    year: 'IV B.Tech I Sem',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '22l31a0307@nsrit.edu.in',
    phone: '+91 91771 55667',
    cgpa: 7.68,
    admissionYear: '2022',
    completionYear: '2026',
    address: 'Simhachalam, Visakhapatnam, AP - 530028',
    section: 'MECH',
  },
  {
    id: 'std_06',
    rollNumber: '22L31A0215',
    name: 'M. Sneha',
    fatherName: 'M. Jagannatham',
    dob: '2004-09-12',
    gender: 'Female',
    branch: 'Electrical & Electronics Engineering',
    branchCode: 'EEE',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '22l31a0215@nsrit.edu.in',
    phone: '+91 93902 33445',
    cgpa: 8.41,
    admissionYear: '2022',
    completionYear: '2026',
    address: 'Seethammadhara, Visakhapatnam, AP - 530013',
    section: 'EEE',
  },
  {
    id: 'std_07',
    rollNumber: '22L31A0109',
    name: 'G. Rohit',
    fatherName: 'G. Satyanarayana',
    dob: '2004-01-25',
    gender: 'Male',
    branch: 'Civil Engineering',
    branchCode: 'CIVIL',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '22l31a0109@nsrit.edu.in',
    phone: '+91 96180 77889',
    cgpa: 7.95,
    admissionYear: '2022',
    completionYear: '2026',
    address: 'Anakapalle, Visakhapatnam District, AP - 531001',
    section: 'CIVIL',
  },
  {
    id: 'std_08',
    rollNumber: '23L31A0589',
    name: 'K. Bhavani',
    fatherName: 'K. Sanyasi Rao',
    dob: '2005-04-10',
    gender: 'Female',
    branch: 'CSE (Data Science)',
    branchCode: 'CSE-DS',
    year: 'II B.Tech II Sem',
    regulation: 'NR23',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '23l31a0589@nsrit.edu.in',
    phone: '+91 80081 99001',
    cgpa: 8.90,
    admissionYear: '2023',
    completionYear: '2027',
    address: 'Sontyam, Anandapuram Mandal, Visakhapatnam, AP - 531173',
    section: 'CSE-DS',
  },
  {
    id: 'std_09',
    rollNumber: '22L31A0545',
    name: 'N. Manoj',
    fatherName: 'N. Krishna Murthy',
    dob: '2004-03-05',
    gender: 'Male',
    branch: 'Computer Science & Engineering',
    branchCode: 'CSE',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '22l31a0545@nsrit.edu.in',
    phone: '+91 95500 12345',
    cgpa: 8.15,
    admissionYear: '2022',
    completionYear: '2026',
    address: 'Kommadi, Visakhapatnam, AP - 530048',
    section: 'CSE-B',
  },
  {
    id: 'std_10',
    rollNumber: '20L31A0420',
    name: 'Ch. Harika',
    fatherName: 'Ch. Rama Rao',
    dob: '2002-12-14',
    gender: 'Female',
    branch: 'Electronics & Communication Engineering',
    branchCode: 'ECE',
    year: 'Alumna (Batch 2024)',
    regulation: 'NR19',
    college: 'Nadimpalli Satyanarayana Raju Institute of Technology',
    email: '20l31a0420@nsrit.edu.in',
    phone: '+91 97000 67890',
    cgpa: 8.85,
    admissionYear: '2020',
    completionYear: '2024',
    address: 'Kurmannapalem, Visakhapatnam, AP - 530046',
    section: 'ECE-A',
  },
  ...UPLOADED_STUDENTS,
];

// Initial Demo Staff (matches Verifying Officer referenced in request timeline)
export const INITIAL_STAFF: StaffProfile = {
  id: 'stf_01',
  name: 'M. Lakshmi',
  email: 'staff@nsrit.edu.in',
  employeeId: 'NSRIT-STF-0208',
  designation: 'Verifying Officer',
  department: 'Examination Cell',
  role: 'staff',
  phone: 'Not Recorded',
};

// Initial Demo Admin
export const INITIAL_ADMIN: AdminProfile = {
  id: 'adm_01',
  name: 'Dr. K. V. Ramana Rao',
  email: 'admin@nsrit.edu.in',
  employeeId: 'NSRIT-FAC-0142',
  designation: 'Controller of Examinations',
  department: 'Examination Cell',
  role: 'admin',
  phone: '+91 891 2822000 (Ext 104)',
};

// Initial Demo Requests
export const INITIAL_REQUESTS: ServiceRequest[] = [
  {
    id: 'EMS-2026-00124',
    studentId: 'std_01',
    studentName: 'K. Sai Kiran',
    rollNumber: '22L31A0501',
    branch: 'Computer Science & Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'pc',
    serviceName: 'Provisional Certificate (PC)',
    serviceCode: 'NSRIT-PC',
    submittedAt: '2026-09-08T10:15:00Z',
    updatedAt: '2026-09-14T15:30:00Z',
    status: 'Ready',
    assignedTo: 'Dr. K. V. Ramana Rao',
    certificateNumber: 'NSRIT-PC-2026-001245',
    deliveryMode: 'In-Person Collection',
    deliveryAddress: 'Counter Room 104, Administrative Block, NSRIT Campus',
    purpose: 'Campus Placement & Higher Studies Application',
    remarks: 'All semester credits verified. Certificate printed with hologram seal and signed by Controller of Examinations. Ready for collection.',
    documents: [
      {
        id: 'doc_101',
        name: 'All_Sem_Marks_Memos_Consolidated.pdf',
        size: '3.4 MB',
        type: 'pdf',
        uploadedAt: '2026-09-08T10:18:00Z',
        status: 'verified',
        label: 'Semester Grade Memos (I-I to IV-II)',
      },
      {
        id: 'doc_102',
        name: 'SSC_Certificate_Board_Copy.pdf',
        size: '1.2 MB',
        type: 'pdf',
        uploadedAt: '2026-09-08T10:19:00Z',
        status: 'verified',
        label: 'SSC 10th Marks Certificate',
      },
      {
        id: 'doc_103',
        name: 'Aadhaar_Card_Copy.jpg',
        size: '850 KB',
        type: 'jpg',
        uploadedAt: '2026-09-08T10:20:00Z',
        status: 'verified',
        label: 'Aadhaar ID Card',
      },
    ],
    timeline: [
      {
        status: 'Submitted',
        title: 'Application Submitted',
        description: 'Application successfully registered online and fee receipt generated.',
        timestamp: '2026-09-08T10:20:00Z',
        actor: 'Student (K. Sai Kiran)',
      },
      {
        status: 'Under Verification',
        title: 'Document Verification',
        description: 'Semester memos and SSC credentials verified against institutional tabulation ledger.',
        timestamp: '2026-09-09T14:10:00Z',
        actor: 'Verifying Officer (M. Lakshmi)',
      },
      {
        status: 'Approved',
        title: 'Examination Cell Review',
        description: 'Approved by Controller of Examinations with Grade First Class with Distinction.',
        timestamp: '2026-09-11T11:45:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
      {
        status: 'Processing',
        title: 'Certificate Processing',
        description: 'Printing on watermarked security parchment paper and affixing institutional hologram.',
        timestamp: '2026-09-13T09:30:00Z',
        actor: 'Examination Cell Tech Staff',
      },
      {
        status: 'Ready',
        title: 'Certificate Ready for Collection',
        description: 'Document is ready for pickup at Counter 104 or downloadable digital verification copy.',
        timestamp: '2026-09-14T15:30:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
    ],
    payment: {
      amount: 350,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99014',
      date: '2026-09-08',
    },
    certificateDetails: {
      certificateId: 'NSRIT-PC-2026-001245',
      issueDate: '14 September 2026',
      qrCodeText: 'https://nsrit.edu.in/verify?cert=NSRIT-PC-2026-001245',
      division: 'FIRST CLASS WITH DISTINCTION',
      cgpa: 8.74,
    },
  },
  {
    id: 'EMS-2026-00125',
    studentId: 'std_01',
    studentName: 'K. Sai Kiran',
    rollNumber: '22L31A0501',
    branch: 'Computer Science & Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'transcript',
    serviceName: 'Transcript (3 Official Sets)',
    serviceCode: 'NSRIT-TR',
    submittedAt: '2026-09-11T14:40:00Z',
    updatedAt: '2026-09-14T11:00:00Z',
    status: 'Processing',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'Speed Post / Courier',
    deliveryAddress: 'Plot 42, Midhilapuri Colony, Madhurawada, Visakhapatnam, AP - 530048',
    purpose: 'MS in Computer Science applications (Fall 2027 admissions - US Universities)',
    remarks: 'Transcripts printed on anti-photocopy security paper. Currently being placed in sealed, signed envelopes.',
    documents: [
      {
        id: 'doc_104',
        name: 'All_Sem_Memos.pdf',
        size: '4.1 MB',
        type: 'pdf',
        uploadedAt: '2026-09-11T14:45:00Z',
        status: 'verified',
        label: 'All Semester Grade Cards',
      },
      {
        id: 'doc_105',
        name: 'Passport_Front_Back.pdf',
        size: '1.5 MB',
        type: 'pdf',
        uploadedAt: '2026-09-11T14:47:00Z',
        status: 'verified',
        label: 'Valid Passport Copy',
      },
    ],
    timeline: [
      {
        status: 'Submitted',
        title: 'Application Submitted',
        description: 'Application submitted for 3 sealed sets.',
        timestamp: '2026-09-11T14:47:00Z',
        actor: 'Student (K. Sai Kiran)',
      },
      {
        status: 'Under Verification',
        title: 'Document Verification',
        description: 'Course credits and conversion percentages verified.',
        timestamp: '2026-09-12T16:00:00Z',
        actor: 'Verifying Officer',
      },
      {
        status: 'Approved',
        title: 'Examination Cell Review',
        description: 'Approved for printing and sealing.',
        timestamp: '2026-09-13T10:15:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
      {
        status: 'Processing',
        title: 'Certificate Processing',
        description: 'Transcripts in printing and official envelope sealing queue.',
        timestamp: '2026-09-14T11:00:00Z',
        actor: 'Examination Cell Office',
      },
    ],
    payment: {
      amount: 700,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99342',
      date: '2026-09-11',
    },
  },
  {
    id: 'EMS-2026-00098',
    studentId: 'std_01',
    studentName: 'K. Sai Kiran',
    rollNumber: '22L31A0501',
    branch: 'Computer Science & Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'bonafide',
    serviceName: 'Bonafide Certificate (Examination)',
    serviceCode: 'NSRIT-BC',
    submittedAt: '2026-08-20T11:00:00Z',
    updatedAt: '2026-08-21T16:00:00Z',
    status: 'Completed',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Education Bank Loan Renewal (State Bank of India)',
    remarks: 'Bonafide issued and collected at counter. Soft copy available.',
    documents: [
      {
        id: 'doc_106',
        name: 'College_ID_Card.jpg',
        size: '620 KB',
        type: 'jpg',
        uploadedAt: '2026-08-20T11:02:00Z',
        status: 'verified',
        label: 'College ID Card',
      },
    ],
    timeline: [
      {
        status: 'Submitted',
        title: 'Application Submitted',
        description: 'Requested for Bank Loan verification.',
        timestamp: '2026-08-20T11:02:00Z',
        actor: 'Student',
      },
      {
        status: 'Approved',
        title: 'Approved',
        description: 'Student registration verified.',
        timestamp: '2026-08-21T10:00:00Z',
        actor: 'Exam Cell',
      },
      {
        status: 'Ready',
        title: 'Certificate Ready',
        description: 'Digital Bonafide generated.',
        timestamp: '2026-08-21T14:00:00Z',
        actor: 'System',
      },
      {
        status: 'Completed',
        title: 'Completed',
        description: 'Student received document.',
        timestamp: '2026-08-21T16:00:00Z',
        actor: 'Staff',
      },
    ],
    payment: {
      amount: 50,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-88123',
      date: '2026-08-20',
    },
  },
  {
    id: 'EMS-2026-00130',
    studentId: 'std_02',
    studentName: 'P. Ananya',
    rollNumber: '22L31A0412',
    branch: 'Electronics & Communication Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'cmm',
    serviceName: 'Consolidated Marks Memo (CMM)',
    serviceCode: 'NSRIT-CMM',
    submittedAt: '2026-09-10T09:15:00Z',
    updatedAt: '2026-09-12T14:20:00Z',
    status: 'Documents Required',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Post-graduate registration & core industry recruitment',
    remarks: 'Action Required: The uploaded scanned file for Semester III-I is blurry and page 2 (laboratory grade list) is clipped. Please upload a clear 300 DPI scanned copy of Semester III-I grade card to proceed with CMM collation.',
    documents: [
      {
        id: 'doc_201',
        name: 'Semester_Memos_Batch_1.pdf',
        size: '5.2 MB',
        type: 'pdf',
        uploadedAt: '2026-09-10T09:18:00Z',
        status: 'rejected',
        rejectionReason: 'Page 2 clipped and blurry',
        label: 'Semester Grade Cards',
      },
      {
        id: 'doc_202',
        name: 'SSC_Memo_Ananya.pdf',
        size: '980 KB',
        type: 'pdf',
        uploadedAt: '2026-09-10T09:20:00Z',
        status: 'verified',
        label: 'SSC Certificate',
      },
    ],
    timeline: [
      {
        status: 'Submitted',
        title: 'Application Submitted',
        description: 'Application for CMM registered.',
        timestamp: '2026-09-10T09:20:00Z',
        actor: 'Student (P. Ananya)',
      },
      {
        status: 'Under Verification',
        title: 'Document Verification',
        description: 'Scrutiny of individual semester marks cards in progress.',
        timestamp: '2026-09-11T11:00:00Z',
        actor: 'Exam Cell Scrutiny Team',
      },
      {
        status: 'Documents Required',
        title: 'Additional Documents Required',
        description: 'Officer requested clear resubmission of Semester III-I grade card.',
        timestamp: '2026-09-12T14:20:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
    ],
    payment: {
      amount: 450,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99118',
      date: '2026-09-10',
    },
  },
  {
    id: 'EMS-2026-00135',
    studentId: 'std_02',
    studentName: 'P. Ananya',
    rollNumber: '22L31A0412',
    branch: 'Electronics & Communication Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'pc',
    serviceName: 'Provisional Certificate (PC)',
    serviceCode: 'NSRIT-PC',
    submittedAt: '2026-09-14T08:30:00Z',
    updatedAt: '2026-09-14T12:00:00Z',
    status: 'Under Verification',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Job Offer Onboarding (Qualcomm India)',
    remarks: 'Application received. Pending cross-verification with autonomous evaluation database.',
    documents: [
      {
        id: 'doc_203',
        name: 'Ananya_Grade_Cards_All.pdf',
        size: '4.8 MB',
        type: 'pdf',
        uploadedAt: '2026-09-14T08:35:00Z',
        status: 'uploaded',
        label: 'Semester Grade Cards',
      },
      {
        id: 'doc_204',
        name: 'SSC_Certificate.pdf',
        size: '1.1 MB',
        type: 'pdf',
        uploadedAt: '2026-09-14T08:36:00Z',
        status: 'uploaded',
        label: 'SSC Certificate',
      },
    ],
    timeline: [
      {
        status: 'Submitted',
        title: 'Application Submitted',
        description: 'PC application filed successfully.',
        timestamp: '2026-09-14T08:36:00Z',
        actor: 'Student (P. Ananya)',
      },
      {
        status: 'Under Verification',
        title: 'Under Verification',
        description: 'Assigned to Verification Officer.',
        timestamp: '2026-09-14T12:00:00Z',
        actor: 'System',
      },
    ],
    payment: {
      amount: 350,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99411',
      date: '2026-09-14',
    },
  },
  {
    id: 'EMS-2026-00110',
    studentId: 'std_03',
    studentName: 'V. Rakesh',
    rollNumber: '21L31A1208',
    branch: 'Information Technology',
    year: 'Graduated (Batch 2025)',
    regulation: 'NR20',
    serviceId: 'cmm',
    serviceName: 'Consolidated Marks Memo (CMM)',
    serviceCode: 'NSRIT-CMM',
    submittedAt: '2025-07-15T10:00:00Z',
    updatedAt: '2025-07-22T16:00:00Z',
    status: 'Completed',
    assignedTo: 'Dr. K. V. Ramana Rao',
    certificateNumber: 'NSRIT-CMM-2026-003891',
    deliveryMode: 'Speed Post / Courier',
    purpose: 'Employment Verification',
    remarks: 'Dispatched via India Post Speed Post. Consignment: ED981244512IN. Delivered to candidate.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Submitted',
        description: 'Request submitted.',
        timestamp: '2025-07-15T10:00:00Z',
        actor: 'Student',
      },
      {
        status: 'Completed',
        title: 'Delivered',
        description: 'CMM successfully dispatched and verified.',
        timestamp: '2025-07-22T16:00:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
    ],
    payment: {
      amount: 450,
      status: 'Paid',
      reference: 'TXN-NSRIT-2025-78112',
      date: '2025-07-15',
    },
    certificateDetails: {
      certificateId: 'NSRIT-CMM-2026-003891',
      issueDate: '22 July 2025',
      qrCodeText: 'https://nsrit.edu.in/verify?cert=NSRIT-CMM-2026-003891',
      division: 'FIRST CLASS WITH DISTINCTION',
      cgpa: 8.35,
    },
  },
  {
    id: 'EMS-2026-00111',
    studentId: 'std_03',
    studentName: 'V. Rakesh',
    rollNumber: '21L31A1208',
    branch: 'Information Technology',
    year: 'Graduated (Batch 2025)',
    regulation: 'NR20',
    serviceId: 'pc',
    serviceName: 'Provisional Certificate (PC)',
    serviceCode: 'NSRIT-PC',
    submittedAt: '2025-07-15T10:05:00Z',
    updatedAt: '2025-07-20T14:00:00Z',
    status: 'Completed',
    assignedTo: 'Dr. K. V. Ramana Rao',
    certificateNumber: 'NSRIT-PC-2025-000842',
    deliveryMode: 'In-Person Collection',
    purpose: 'Degree formalities',
    remarks: 'PC issued and verified.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Submitted',
        description: 'Application registered.',
        timestamp: '2025-07-15T10:05:00Z',
        actor: 'Student',
      },
      {
        status: 'Completed',
        title: 'Collected',
        description: 'Received in person at Exam Cell counter.',
        timestamp: '2025-07-20T14:00:00Z',
        actor: 'Staff',
      },
    ],
    payment: {
      amount: 350,
      status: 'Paid',
      reference: 'TXN-NSRIT-2025-78113',
      date: '2025-07-15',
    },
    certificateDetails: {
      certificateId: 'NSRIT-PC-2025-000842',
      issueDate: '20 July 2025',
      qrCodeText: 'https://nsrit.edu.in/verify?cert=NSRIT-PC-2025-000842',
      division: 'FIRST CLASS WITH DISTINCTION',
      cgpa: 8.35,
    },
  },
  {
    id: 'EMS-2026-00140',
    studentId: 'std_05',
    studentName: 'B. Tarun',
    rollNumber: '22L31A0307',
    branch: 'Mechanical Engineering',
    year: 'IV B.Tech I Sem',
    regulation: 'NR20',
    serviceId: 'migration',
    serviceName: 'Migration Certificate',
    serviceCode: 'NSRIT-MC',
    submittedAt: '2026-09-12T11:00:00Z',
    updatedAt: '2026-09-14T16:00:00Z',
    status: 'Approved',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Admission to State Technical University in Maharashtra',
    remarks: 'Verified with departmental records. No disciplinary holds. Approved for printing.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Submitted',
        description: 'Application submitted.',
        timestamp: '2026-09-12T11:00:00Z',
        actor: 'Student',
      },
      {
        status: 'Approved',
        title: 'Approved',
        description: 'Approved by Controller of Examinations.',
        timestamp: '2026-09-14T16:00:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
    ],
    payment: {
      amount: 300,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99223',
      date: '2026-09-12',
    },
  },
  {
    id: 'EMS-2026-00142',
    studentId: 'std_04',
    studentName: 'S. Divya',
    rollNumber: '23L35A0504',
    branch: 'Artificial Intelligence & Data Science',
    year: 'III B.Tech II Sem',
    regulation: 'NR21',
    serviceId: 'sgm',
    serviceName: 'Semester Grade Memo (III-I Regular)',
    serviceCode: 'NSRIT-SGM',
    submittedAt: '2026-09-15T08:00:00Z',
    updatedAt: '2026-09-15T08:00:00Z',
    status: 'Submitted',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Internship verification at Microsoft IDC',
    remarks: 'Application queued for verification.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Application Submitted',
        description: 'Submitted for III-I Grade Memo.',
        timestamp: '2026-09-15T08:00:00Z',
        actor: 'Student (S. Divya)',
      },
    ],
    payment: {
      amount: 100,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99501',
      date: '2026-09-15',
    },
  },
  {
    id: 'EMS-2026-00144',
    studentId: 'std_06',
    studentName: 'M. Sneha',
    rollNumber: '22L31A0215',
    branch: 'Electrical & Electronics Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'duplicate_sgm',
    serviceName: 'Duplicate Grade Memo (II-II)',
    serviceCode: 'NSRIT-DSGM',
    submittedAt: '2026-09-05T10:00:00Z',
    updatedAt: '2026-09-07T11:30:00Z',
    status: 'Rejected',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Replacement of damaged memo',
    remarks: 'Rejection Reason: Notarized affidavit copy on Rs. 100 non-judicial stamp paper was not uploaded. A plain paper declaration cannot be accepted for duplicate memo issuance under autonomous regulations. Please submit a fresh request with the sworn affidavit.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Submitted',
        description: 'Application submitted without affidavit.',
        timestamp: '2026-09-05T10:00:00Z',
        actor: 'Student',
      },
      {
        status: 'Rejected',
        title: 'Application Rejected',
        description: 'Rejected due to missing statutory affidavit.',
        timestamp: '2026-09-07T11:30:00Z',
        actor: 'Dr. K. V. Ramana Rao',
      },
    ],
    payment: {
      amount: 250,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-98774',
      date: '2026-09-05',
    },
  },
  {
    id: 'EMS-2026-00146',
    studentId: 'std_10',
    studentName: 'Ch. Harika',
    rollNumber: '20L31A0420',
    branch: 'Electronics & Communication Engineering',
    year: 'Alumna (Batch 2024)',
    regulation: 'NR19',
    serviceId: 'original_degree',
    serviceName: 'Original Degree (OD)',
    serviceCode: 'NSRIT-OD',
    submittedAt: '2026-09-13T16:20:00Z',
    updatedAt: '2026-09-14T10:00:00Z',
    status: 'Under Verification',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'Speed Post / Courier',
    deliveryAddress: 'Kurmannapalem, Visakhapatnam, AP - 530046',
    purpose: 'Government Public Service Commission (APPSC) Document Verification',
    remarks: 'Convocation clearance verified. Cross-checking JNTU affiliation records.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Submitted',
        description: 'Convocation post-dispatch request.',
        timestamp: '2026-09-13T16:20:00Z',
        actor: 'Alumna (Ch. Harika)',
      },
      {
        status: 'Under Verification',
        title: 'Under Verification',
        description: 'Checking autonomous convocation scroll.',
        timestamp: '2026-09-14T10:00:00Z',
        actor: 'Exam Cell',
      },
    ],
    payment: {
      amount: 1500,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99399',
      date: '2026-09-13',
    },
  },
  {
    id: 'EMS-2026-00148',
    studentId: 'std_07',
    studentName: 'G. Rohit',
    rollNumber: '22L31A0109',
    branch: 'Civil Engineering',
    year: 'IV B.Tech II Sem',
    regulation: 'NR20',
    serviceId: 'memo_correction',
    serviceName: 'Marks Memo Correction',
    serviceCode: 'NSRIT-MMC',
    submittedAt: '2026-09-11T12:00:00Z',
    updatedAt: '2026-09-14T14:00:00Z',
    status: 'Processing',
    assignedTo: 'Dr. K. V. Ramana Rao',
    deliveryMode: 'In-Person Collection',
    purpose: 'Internal marks discrepancy in Structural Analysis lab',
    remarks: 'HOD Civil letter verified. Recalculation complete. Awaiting reprint of corrected semester memo.',
    documents: [],
    timeline: [
      {
        status: 'Submitted',
        title: 'Submitted',
        description: 'Correction application filed with HOD letter.',
        timestamp: '2026-09-11T12:00:00Z',
        actor: 'Student',
      },
      {
        status: 'Approved',
        title: 'Discrepancy Confirmed',
        description: 'Tabulation register cross-verified.',
        timestamp: '2026-09-13T11:00:00Z',
        actor: 'Controller of Examinations',
      },
      {
        status: 'Processing',
        title: 'Corrected Memo Printing',
        description: 'Re-printing memo with corrected internal mark.',
        timestamp: '2026-09-14T14:00:00Z',
        actor: 'Exam Cell Tech Staff',
      },
    ],
    payment: {
      amount: 250,
      status: 'Paid',
      reference: 'TXN-NSRIT-2026-99281',
      date: '2026-09-11',
    },
  },
];

// Initial Demo Notifications
export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif_01',
    studentId: 'std_01',
    title: 'Certificate Ready for Collection',
    message: 'Your Provisional Certificate (EMS-2026-00124) is now ready. You can download the digital copy or collect the physical embossed certificate from Counter 104.',
    type: 'success',
    requestId: 'EMS-2026-00124',
    createdAt: '2026-09-14T15:30:00Z',
    isRead: false,
  },
  {
    id: 'notif_02',
    studentId: 'std_01',
    title: 'Transcript Processing Started',
    message: 'Your application for Official Transcripts (EMS-2026-00125) has been approved and moved to the printing and sealing stage.',
    type: 'info',
    requestId: 'EMS-2026-00125',
    createdAt: '2026-09-14T11:00:00Z',
    isRead: false,
  },
  {
    id: 'notif_03',
    studentId: 'std_01',
    title: 'Application Successfully Submitted',
    message: 'Your application for Provisional Certificate (EMS-2026-00124) has been registered with the Examination Cell.',
    type: 'info',
    requestId: 'EMS-2026-00124',
    createdAt: '2026-09-08T10:20:00Z',
    isRead: true,
  },
  {
    id: 'notif_04',
    studentId: 'std_02',
    title: 'Action Required: Documents Resubmission',
    message: 'The verifying officer requested a clearer scan for Semester III-I memo in your CMM request (EMS-2026-00130). Please upload a clear file.',
    type: 'warning',
    requestId: 'EMS-2026-00130',
    createdAt: '2026-09-12T14:20:00Z',
    isRead: false,
  },
  {
    id: 'notif_05',
    studentId: 'std_02',
    title: 'PC Application Under Verification',
    message: 'Your Provisional Certificate request (EMS-2026-00135) is currently being audited by the Examination Cell.',
    type: 'info',
    requestId: 'EMS-2026-00135',
    createdAt: '2026-09-14T12:00:00Z',
    isRead: false,
  },
];

// Initial Demo Audit Logs
export const INITIAL_AUDIT_LOGS: AuditLogItem[] = [
  {
    id: 'audit_01',
    adminName: 'Dr. K. V. Ramana Rao',
    adminRole: 'Controller of Examinations',
    action: 'Mark Certificate Ready',
    requestId: 'EMS-2026-00124',
    studentRoll: '22L31A0501',
    timestamp: '2026-09-14T15:30:00Z',
    remarks: 'Approved certificate print and assigned verification ID NSRIT-PC-2026-001245',
  },
  {
    id: 'audit_02',
    adminName: 'Dr. K. V. Ramana Rao',
    adminRole: 'Controller of Examinations',
    action: 'Move to Processing',
    requestId: 'EMS-2026-00125',
    studentRoll: '22L31A0501',
    timestamp: '2026-09-14T11:00:00Z',
    remarks: 'Verified passport and course transcripts for 3 foreign admission sets',
  },
  {
    id: 'audit_03',
    adminName: 'Dr. K. V. Ramana Rao',
    adminRole: 'Controller of Examinations',
    action: 'Request Documents',
    requestId: 'EMS-2026-00130',
    studentRoll: '22L31A0412',
    timestamp: '2026-09-12T14:20:00Z',
    remarks: 'Requested high-resolution re-scan of Semester III-I grade card',
  },
  {
    id: 'audit_04',
    adminName: 'Dr. K. V. Ramana Rao',
    adminRole: 'Controller of Examinations',
    action: 'Approve Application',
    requestId: 'EMS-2026-00140',
    studentRoll: '22L31A0307',
    timestamp: '2026-09-14T16:00:00Z',
    remarks: 'Migration clearance verified against university database',
  },
  {
    id: 'audit_05',
    adminName: 'Dr. K. V. Ramana Rao',
    adminRole: 'Controller of Examinations',
    action: 'Reject Application',
    requestId: 'EMS-2026-00144',
    studentRoll: '22L31A0215',
    timestamp: '2026-09-07T11:30:00Z',
    remarks: 'Statutory affidavit on stamp paper was missing for duplicate memo request',
  },
];

// Initial Demo Public Certificates
export const INITIAL_CERTIFICATES: VerifiedCertificate[] = [
  {
    certificateNumber: 'NSRIT-PC-2026-001245',
    serviceType: 'Provisional Certificate (PC)',
    studentName: 'K. Sai Kiran',
    rollNumber: '22L31A0501',
    course: 'B.Tech - Computer Science & Engineering',
    branch: 'Computer Science & Engineering',
    regulation: 'NR20',
    yearOfPassing: 'May 2026',
    cgpa: 8.74,
    division: 'FIRST CLASS WITH DISTINCTION',
    issueDate: '14 September 2026',
    isValid: true,
    remarks: 'Valid academic credential issued by Nadimpalli Satyanarayana Raju Institute of Technology (Autonomous).',
  },
  {
    certificateNumber: 'NSRIT-CMM-2026-003891',
    serviceType: 'Consolidated Marks Memo (CMM)',
    studentName: 'V. Rakesh',
    rollNumber: '21L31A1208',
    course: 'B.Tech - Information Technology',
    branch: 'Information Technology',
    regulation: 'NR20',
    yearOfPassing: 'May 2025',
    cgpa: 8.35,
    division: 'FIRST CLASS WITH DISTINCTION',
    issueDate: '22 July 2025',
    isValid: true,
    remarks: 'Consolidated grade transcript verified against NSRIT Tabulation Register Volume 12, Page 84.',
  },
  {
    certificateNumber: 'NSRIT-PC-2025-000842',
    serviceType: 'Provisional Certificate (PC)',
    studentName: 'V. Rakesh',
    rollNumber: '21L31A1208',
    course: 'B.Tech - Information Technology',
    branch: 'Information Technology',
    regulation: 'NR20',
    yearOfPassing: 'May 2025',
    cgpa: 8.35,
    division: 'FIRST CLASS WITH DISTINCTION',
    issueDate: '20 July 2025',
    isValid: true,
    remarks: 'Autonomous Provisional Certificate. Valid and authenticated.',
  },
  {
    certificateNumber: 'NSRIT-OD-2024-001928',
    serviceType: 'Original Degree (OD)',
    studentName: 'Ch. Harika',
    rollNumber: '20L31A0420',
    course: 'B.Tech - Electronics & Communication Engineering',
    branch: 'Electronics & Communication Engineering',
    regulation: 'NR19',
    yearOfPassing: 'May 2024',
    cgpa: 8.85,
    division: 'FIRST CLASS WITH DISTINCTION',
    issueDate: '18 December 2024',
    isValid: true,
    remarks: 'Conferred at the 5th Annual Convocation of NSRIT.',
  },
];

// Helper functions for LocalStorage management
function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return JSON.parse(raw);
    }
  } catch (e) {
    console.error(`Error loading ${key} from storage:`, e);
  }
  return fallback;
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    // Dispatch custom event for reactive listeners
    window.dispatchEvent(new Event('nsrit_store_updated'));
  } catch (e) {
    console.error(`Error saving ${key} to storage:`, e);
  }
}

// Master Data Store Class
export class DataStore {
  static getStudents(): StudentProfile[] {
    const stored = loadFromStorage(STORAGE_KEYS.STUDENTS, INITIAL_STUDENTS);
    // Merge any newly added students (e.g. uploaded batch records) into existing localStorage
    const existingRolls = new Set(stored.map((s) => s.rollNumber.toUpperCase()));
    const missing = INITIAL_STUDENTS.filter((s) => !existingRolls.has(s.rollNumber.toUpperCase()));
    if (missing.length > 0) {
      const merged = [...stored, ...missing];
      saveToStorage(STORAGE_KEYS.STUDENTS, merged);
      return merged;
    }
    return stored;
  }

  static getNotices(): NoticeItem[] {
    const stored = loadFromStorage<NoticeItem[]>(STORAGE_KEYS.NOTICES, NSRIT_NOTICES);
    const existingIds = new Set(stored.map((n) => n.id));
    const missing = NSRIT_NOTICES.filter((n) => !existingIds.has(n.id));
    if (missing.length > 0) {
      const merged = [...missing, ...stored];
      saveToStorage(STORAGE_KEYS.NOTICES, merged);
      return merged;
    }
    return stored;
  }

  static getStudentByRoll(roll: string): StudentProfile | undefined {
    const students = this.getStudents();
    return students.find((s) => s.rollNumber.toLowerCase() === roll.trim().toLowerCase());
  }

  static getStudentById(id: string): StudentProfile | undefined {
    const students = this.getStudents();
    return students.find((s) => s.id === id);
  }

  static updateStudentProfile(updated: StudentProfile): void {
    const students = this.getStudents();
    const idx = students.findIndex((s) => s.id === updated.id);
    if (idx !== -1) {
      students[idx] = updated;
      saveToStorage(STORAGE_KEYS.STUDENTS, students);
    }
  }

  static getAdmin(): AdminProfile {
    return loadFromStorage(STORAGE_KEYS.ADMINS, INITIAL_ADMIN);
  }

  static getStaff(): StaffProfile {
    return loadFromStorage(STORAGE_KEYS.STAFF, INITIAL_STAFF);
  }

  static getAllRequests(): ServiceRequest[] {
    return loadFromStorage(STORAGE_KEYS.REQUESTS, INITIAL_REQUESTS);
  }

  static getStudentRequests(studentId: string): ServiceRequest[] {
    const requests = this.getAllRequests();
    return requests.filter((r) => r.studentId === studentId);
  }

  static getRequestById(requestId: string): ServiceRequest | undefined {
    const requests = this.getAllRequests();
    return requests.find((r) => r.id.toLowerCase() === requestId.trim().toLowerCase());
  }

  static createRequest(newReq: Omit<ServiceRequest, 'id' | 'submittedAt' | 'updatedAt' | 'timeline'> & { id?: string }): ServiceRequest {
    const requests = this.getAllRequests();
    const year = new Date().getFullYear();
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const requestId = newReq.id || `EMS-${year}-${randomSuffix}`;
    const now = new Date().toISOString();

    const created: ServiceRequest = {
      ...newReq,
      id: requestId,
      submittedAt: now,
      updatedAt: now,
      timeline: [
        {
          status: 'Submitted',
          title: 'Application Submitted',
          description: `Application registered for ${newReq.serviceName}. Ready for document verification.`,
          timestamp: now,
          actor: `Student (${newReq.studentName})`,
        },
      ],
    };

    requests.unshift(created);
    saveToStorage(STORAGE_KEYS.REQUESTS, requests);

    // Add student notification
    this.addNotification({
      studentId: created.studentId,
      title: 'Application Submitted Successfully',
      message: `Your request for ${created.serviceName} has been submitted with Request ID ${created.id}.`,
      type: 'info',
      requestId: created.id,
    });

    // Asynchronously save to Firebase Firestore
    saveRequestToFirestore(created);

    return created;
  }

  static updateRequestStatus(
    requestId: string,
    newStatus: ApplicationStatus,
    adminName: string,
    remarks?: string,
    certificateNumber?: string
  ): ServiceRequest | undefined {
    const requests = this.getAllRequests();
    const idx = requests.findIndex((r) => r.id === requestId);
    if (idx === -1) return undefined;

    const current = requests[idx];
    const now = new Date().toISOString();

    const timelineTitleMap: Record<ApplicationStatus, string> = {
      Submitted: 'Application Submitted',
      'Under Verification': 'Document Verification',
      'Documents Required': 'Additional Documents Required',
      Approved: 'Examination Cell Approved',
      Processing: 'Certificate Processing',
      Ready: 'Certificate Ready for Collection',
      Completed: 'Request Completed & Dispatched',
      Rejected: 'Application Rejected',
    };

    const newTimelineEvent = {
      status: newStatus,
      title: timelineTitleMap[newStatus] || newStatus,
      description: remarks || `Application status changed to ${newStatus}.`,
      timestamp: now,
      actor: adminName,
    };

    current.status = newStatus;
    current.updatedAt = now;
    if (remarks) current.remarks = remarks;
    if (certificateNumber) current.certificateNumber = certificateNumber;
    current.timeline.push(newTimelineEvent);

    // If marked Ready or Completed and no certificate exists, auto-generate certificate record
    if ((newStatus === 'Ready' || newStatus === 'Completed') && !current.certificateNumber) {
      const certNum = `NSRIT-${current.serviceCode.replace('NSRIT-', '')}-2026-${Math.floor(100000 + Math.random() * 900000)}`;
      current.certificateNumber = certNum;
      current.certificateDetails = {
        certificateId: certNum,
        issueDate: new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }),
        qrCodeText: `https://nsrit.edu.in/verify?cert=${certNum}`,
        division: 'FIRST CLASS WITH DISTINCTION',
        cgpa: 8.74,
      };

      // Add to public certificates
      this.registerCertificate({
        certificateNumber: certNum,
        serviceType: current.serviceName,
        studentName: current.studentName,
        rollNumber: current.rollNumber,
        course: `B.Tech - ${current.branch}`,
        branch: current.branch,
        regulation: current.regulation,
        yearOfPassing: 'May 2026',
        cgpa: 8.74,
        division: 'FIRST CLASS WITH DISTINCTION',
        issueDate: current.certificateDetails.issueDate,
        isValid: true,
        remarks: `Official ${current.serviceName} issued by NSRIT Examination Cell.`,
      });
    }

    requests[idx] = current;
    saveToStorage(STORAGE_KEYS.REQUESTS, requests);

    // Add Audit Log
    this.addAuditLog({
      adminName,
      adminRole: 'Examination Cell Officer',
      action: `Status Change: ${newStatus}`,
      requestId: current.id,
      studentRoll: current.rollNumber,
      remarks: remarks || `Updated status to ${newStatus}`,
    });

    // Notify Student
    const notifType: 'info' | 'success' | 'warning' | 'danger' =
      newStatus === 'Ready' || newStatus === 'Completed' || newStatus === 'Approved'
        ? 'success'
        : newStatus === 'Documents Required'
        ? 'warning'
        : newStatus === 'Rejected'
        ? 'danger'
        : 'info';

    this.addNotification({
      studentId: current.studentId,
      title: `Application ${newStatus}: ${current.serviceName}`,
      message: remarks || `Your application ${current.id} for ${current.serviceName} has been moved to ${newStatus}.`,
      type: notifType,
      requestId: current.id,
    });

    // Asynchronously update in Firebase Firestore
    saveRequestToFirestore(current);

    return current;
  }

  static uploadAdditionalDocument(requestId: string, docItem: UploadedDocument): boolean {
    const requests = this.getAllRequests();
    const idx = requests.findIndex((r) => r.id === requestId);
    if (idx === -1) return false;

    const current = requests[idx];
    current.documents.push(docItem);
    current.status = 'Under Verification';
    current.updatedAt = new Date().toISOString();
    current.timeline.push({
      status: 'Under Verification',
      title: 'Additional Document Uploaded',
      description: `Student uploaded ${docItem.name} (${docItem.label}). Queued for re-verification.`,
      timestamp: new Date().toISOString(),
      actor: `Student (${current.studentName})`,
    });

    requests[idx] = current;
    saveToStorage(STORAGE_KEYS.REQUESTS, requests);

    // Asynchronously update in Firebase Firestore
    saveRequestToFirestore(current);
    return true;
  }

  static verifyDocument(requestId: string, docId: string, isVerified: boolean, rejectionReason?: string): boolean {
    const requests = this.getAllRequests();
    const idx = requests.findIndex((r) => r.id === requestId);
    if (idx === -1) return false;

    const current = requests[idx];
    const docIdx = current.documents.findIndex((d) => d.id === docId);
    if (docIdx !== -1) {
      current.documents[docIdx].status = isVerified ? 'verified' : 'rejected';
      if (rejectionReason) {
        current.documents[docIdx].rejectionReason = rejectionReason;
      } else if (isVerified) {
        delete current.documents[docIdx].rejectionReason;
      }
      current.updatedAt = new Date().toISOString();
      requests[idx] = current;
      saveToStorage(STORAGE_KEYS.REQUESTS, requests);
      saveRequestToFirestore(current);
      return true;
    }
    return false;
  }

  static getNotifications(studentId: string): NotificationItem[] {
    const all = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    return all.filter((n) => n.studentId === studentId);
  }

  static addNotification(item: Omit<NotificationItem, 'id' | 'createdAt' | 'isRead'>): void {
    const all = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    const newNotif: NotificationItem = {
      ...item,
      id: `notif_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      createdAt: new Date().toISOString(),
      isRead: false,
    };
    all.unshift(newNotif);
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, all);
  }

  static markNotificationRead(id: string): void {
    const all = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    const idx = all.findIndex((n) => n.id === id);
    if (idx !== -1) {
      all[idx].isRead = true;
      saveToStorage(STORAGE_KEYS.NOTIFICATIONS, all);
    }
  }

  static markAllNotificationsRead(studentId: string): void {
    const all = loadFromStorage(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    for (const n of all) {
      if (n.studentId === studentId) {
        n.isRead = true;
      }
    }
    saveToStorage(STORAGE_KEYS.NOTIFICATIONS, all);
  }

  static getAuditLogs(): AuditLogItem[] {
    return loadFromStorage(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);
  }

  static addAuditLog(log: Omit<AuditLogItem, 'id' | 'timestamp'>): void {
    const logs = this.getAuditLogs();
    const newLog: AuditLogItem = {
      ...log,
      id: `audit_${Date.now()}`,
      timestamp: new Date().toISOString(),
    };
    logs.unshift(newLog);
    saveToStorage(STORAGE_KEYS.AUDIT_LOGS, logs);
    saveAuditLogToFirestore(newLog);
  }

  static getCertificates(): VerifiedCertificate[] {
    return loadFromStorage(STORAGE_KEYS.CERTIFICATES, INITIAL_CERTIFICATES);
  }

  static registerCertificate(cert: VerifiedCertificate): void {
    const certs = this.getCertificates();
    const existingIdx = certs.findIndex((c) => c.certificateNumber.toLowerCase() === cert.certificateNumber.toLowerCase());
    if (existingIdx !== -1) {
      certs[existingIdx] = cert;
    } else {
      certs.unshift(cert);
    }
    saveToStorage(STORAGE_KEYS.CERTIFICATES, certs);
    saveCertificateToFirestore(cert);
  }

  static verifyCertificateByNumber(certNumber: string): VerifiedCertificate | null {
    const certs = this.getCertificates();
    const found = certs.find((c) => c.certificateNumber.trim().toLowerCase() === certNumber.trim().toLowerCase());
    return found || null;
  }

  // Session & Authentication (per-tab via sessionStorage so different roles in two tabs do not mix)
  static getCurrentSession(): { role: 'student' | 'staff' | 'admin' | null; studentId?: string } {
    try {
      const rawRole = sessionStorage.getItem(STORAGE_KEYS.CURRENT_ROLE);
      const rawUser = sessionStorage.getItem(STORAGE_KEYS.CURRENT_USER);
      if (rawRole === 'student' && rawUser) {
        return { role: 'student', studentId: rawUser };
      }
      if (rawRole === 'staff') {
        return { role: 'staff' };
      }
      if (rawRole === 'admin') {
        return { role: 'admin' };
      }
    } catch (e) {
      console.error(e);
    }
    return { role: null };
  }

  static setSession(role: 'student' | 'staff' | 'admin' | null, studentId?: string): void {
    try {
      if (!role) {
        sessionStorage.removeItem(STORAGE_KEYS.CURRENT_ROLE);
        sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
      } else {
        sessionStorage.setItem(STORAGE_KEYS.CURRENT_ROLE, role);
        if (studentId) {
          sessionStorage.setItem(STORAGE_KEYS.CURRENT_USER, studentId);
        } else {
          sessionStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
        }
      }
    } catch (e) {
      console.error(e);
    }
    window.dispatchEvent(new Event('nsrit_store_updated'));
  }

  static resetToDemoData(): void {
    localStorage.setItem(STORAGE_KEYS.STUDENTS, JSON.stringify(INITIAL_STUDENTS));
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(INITIAL_STAFF));
    localStorage.setItem(STORAGE_KEYS.ADMINS, JSON.stringify(INITIAL_ADMIN));
    localStorage.setItem(STORAGE_KEYS.REQUESTS, JSON.stringify(INITIAL_REQUESTS));
    localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(INITIAL_AUDIT_LOGS));
    localStorage.setItem(STORAGE_KEYS.CERTIFICATES, JSON.stringify(INITIAL_CERTIFICATES));
    localStorage.setItem(STORAGE_KEYS.NOTICES, JSON.stringify(NSRIT_NOTICES));
    window.dispatchEvent(new Event('nsrit_store_updated'));
  }
}
