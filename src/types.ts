/**
 * NSRIT Examination Management System (EMS) - TypeScript Definitions
 */

export type UserRole = 'student' | 'staff' | 'admin';

export interface StudentProfile {
  id: string;
  rollNumber: string;
  name: string;
  fatherName: string;
  dob: string;
  gender: string;
  branch: string;
  branchCode: string;
  year: string; // e.g. "IV B.Tech II Sem"
  regulation: string; // e.g. "NR20"
  college: string;
  email: string;
  phone: string;
  cgpa: number;
  admissionYear: string;
  completionYear: string;
  address: string;
  avatarUrl?: string;
  section: string;
  batch?: string;
  status?: string;
}

export interface AdminProfile {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  designation: string;
  department: string;
  role: 'admin';
  phone: string;
}

export interface StaffProfile {
  id: string;
  name: string;
  email: string;
  employeeId: string;
  designation: string;
  department: string;
  role: 'staff';
  phone: string;
  avatarUrl?: string;
}

export type ApplicationStatus =
  | 'Submitted'
  | 'Under Verification'
  | 'Documents Required'
  | 'Approved'
  | 'Processing'
  | 'Ready'
  | 'Completed'
  | 'Rejected';

export type RequestStatus = ApplicationStatus;

export interface UploadedDocument {
  id: string;
  name: string;
  size: string;
  type: string; // 'pdf' | 'jpg' | 'png'
  fileUrl?: string;
  uploadedAt: string;
  status: 'uploaded' | 'verified' | 'rejected';
  rejectionReason?: string;
  label: string;
}

export interface TimelineEvent {
  status: ApplicationStatus;
  title: string;
  description: string;
  timestamp: string;
  actor: string;
}

export interface ServiceRequest {
  id: string; // e.g. "EMS-2026-00124"
  studentId: string;
  studentName: string;
  rollNumber: string;
  branch: string;
  year: string;
  regulation: string;
  serviceId: string;
  serviceName: string;
  serviceCode: string;
  submittedAt: string;
  updatedAt: string;
  status: ApplicationStatus;
  documents: UploadedDocument[];
  remarks?: string;
  assignedTo: string;
  certificateNumber?: string;
  deliveryMode: 'In-Person Collection' | 'Speed Post / Courier';
  deliveryAddress?: string;
  purpose: string;
  extraDetails?: Record<string, any>;
  timeline: TimelineEvent[];
  payment: {
    amount: number;
    status: 'Paid' | 'Exempted';
    reference: string;
    date: string;
  };
  certificateDetails?: {
    certificateId: string;
    issueDate: string;
    qrCodeText: string;
    division: string;
    cgpa: number;
  };
}

export interface CircularFeeRow {
  label: string;
  lastDate: string;
  amount: string;
}

export interface NoticeItem {
  id: string;
  date: string;
  title: string;
  tag: string;
  description: string;
  isImportant?: boolean;
  issuedBy?: string;
  academicYear?: string;
  regulation?: string;
  batch?: string;
  examSchedule?: string;
  examFeeSummary?: string;
  feeStructure?: CircularFeeRow[];
  medicalEmergencyFine?: string;
  instructions?: string[];
  copyTo?: string[];
}

export interface ServiceItem {
  id: string;
  name: string;
  shortName: string;
  code: string;
  description: string;
  iconName: string;
  estimatedTime: string;
  fee: number;
  category: 'Degrees & Certificates' | 'Marks Memos' | 'Verification & Migration' | 'Corrections & Duplicates';
  requiredDocuments: string[];
  eligibility: string;
  whatIsIt: string;
  whoCanApply: string;
  steps: string[];
  notes: string[];
}

export interface NotificationItem {
  id: string;
  studentId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'danger';
  requestId?: string;
  createdAt: string;
  isRead: boolean;
  actionUrl?: string;
}

export interface AuditLogItem {
  id: string;
  adminName: string;
  adminRole: string;
  action: string;
  requestId: string;
  studentRoll: string;
  timestamp: string;
  remarks: string;
}

export type AuditLog = AuditLogItem;

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category:
    | 'PC & CMM'
    | 'Marks Memos'
    | 'Migration'
    | 'Transcripts'
    | 'Bonafide'
    | 'Corrections'
    | 'Duplicate Certificates'
    | 'Original Degree'
    | 'Application Tracking'
    | 'General Examination Services';
  tags: string[];
}

export interface VerifiedCertificate {
  id?: string;
  certificateNumber: string;
  serviceType: string;
  studentName: string;
  rollNumber: string;
  course: string;
  branch: string;
  regulation: string;
  yearOfPassing: string;
  cgpa: number;
  division: string;
  issueDate: string;
  isValid: boolean;
  signedBy?: string;
  remarks?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: string;
}
