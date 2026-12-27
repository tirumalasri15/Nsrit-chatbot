import React, { useState, useEffect } from 'react';
import {
  X,
  Check,
  ArrowRight,
  ArrowLeft,
  UploadCloud,
  FileText,
  Trash2,
  AlertCircle,
  CheckCircle2,
  Clock,
  ShieldCheck,
  Building,
  User,
  GraduationCap,
  Sparkles,
  Download,
  Eye,
} from 'lucide-react';
import { StudentProfile, ServiceItem, ServiceRequest, UploadedDocument } from '../../types';
import { NSRIT_SERVICES } from '../../data/servicesData';
import { apiClient } from '../../services/apiClient';

interface ApplyServiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  student: StudentProfile;
  services?: ServiceItem[];
  initialServiceId?: string;
  onSuccess: (newRequest: ServiceRequest) => void;
}

interface PendingUploadItem {
  id: string;
  docKey: string;
  label: string;
  file: File;
  sizeLabel: string;
}

export const ApplyServiceModal: React.FC<ApplyServiceModalProps> = ({
  isOpen,
  onClose,
  student,
  services = NSRIT_SERVICES,
  initialServiceId,
  onSuccess,
}) => {
  const [step, setStep] = useState<1 | 2 | 3 | 4 | 5>(1);
  const [selectedServiceId, setSelectedServiceId] = useState(initialServiceId || 'pc');

  // Step 1 Editable fields
  const [phone, setPhone] = useState(student.phone);
  const [address, setAddress] = useState(student.address);

  // Step 2 Service details
  const [selectedSemester, setSelectedSemester] = useState('IV-II');
  const [examType, setExamType] = useState('Regular');
  const [transcriptSets, setTranscriptSets] = useState(2);
  const [transcriptAgency, setTranscriptAgency] = useState('WES Reference #');
  const [deliveryMode, setDeliveryMode] = useState<'In-Person Collection' | 'Speed Post / Courier'>('In-Person Collection');
  const [purpose, setPurpose] = useState('Campus Placement / Higher Studies');
  const [specificNotes, setSpecificNotes] = useState('');

  // Step 3 Uploaded documents (queued File objects uploaded securely to Supabase Storage on submit)
  const [pendingFiles, setPendingFiles] = useState<PendingUploadItem[]>([]);
  const [uploadedFiles, setUploadedFiles] = useState<UploadedDocument[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [declarationChecked, setDeclarationChecked] = useState(false);

  // Step 5 Result
  const [createdRequest, setCreatedRequest] = useState<ServiceRequest | null>(null);

  useEffect(() => {
    if (initialServiceId) {
      setSelectedServiceId(initialServiceId);
    }
    if (isOpen) {
      setStep(1);
      setPendingFiles([]);
      setUploadedFiles([]);
      setSubmitError(null);
      setDeclarationChecked(false);
      setCreatedRequest(null);
    }
  }, [isOpen, initialServiceId]);

  if (!isOpen) return null;

  const availableServices = services.length > 0 ? services : NSRIT_SERVICES;
  const currentService: ServiceItem =
    availableServices.find((s) => s.id === selectedServiceId || s.code === selectedServiceId) ||
    availableServices[0];

  const handleFileSelection = (label: string, e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setSubmitError(null);

    const file = files[0];
    if (file.size > 4 * 1024 * 1024) {
      setSubmitError('Each uploaded document must be 4 MB or smaller.');
      return;
    }

    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'jpg', 'jpeg', 'png'].includes(ext)) {
      setSubmitError('Only PDF, JPG, JPEG, and PNG documents are supported.');
      return;
    }

    setIsUploading(true);
    const id = `pending_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    const sizeLabel =
      file.size < 1024 * 1024
        ? `${Math.max(1, Math.round(file.size / 1024))} KB`
        : `${(file.size / (1024 * 1024)).toFixed(2)} MB`;
    const docKey = label.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 64);

    setPendingFiles((prev) => [...prev.filter((p) => p.label !== label), { id, docKey, label, file, sizeLabel }]);
    setUploadedFiles((prev) => [
      ...prev.filter((d) => d.label !== label),
      {
        id,
        docKey,
        name: file.name,
        size: sizeLabel,
        type: ext === 'png' || ext === 'jpg' || ext === 'jpeg' ? 'jpg' : 'pdf',
        uploadedAt: new Date().toISOString(),
        status: 'uploaded',
        label,
      },
    ]);
    setIsUploading(false);
  };

  const handleRemoveFile = (docId: string) => {
    setPendingFiles((prev) => prev.filter((p) => p.id !== docId));
    setUploadedFiles((prev) => prev.filter((d) => d.id !== docId));
  };

  const calculateFee = () => {
    if (currentService.code === 'NSRIT-TR' || currentService.id === 'transcript') {
      return currentService.fee * transcriptSets;
    }
    return currentService.fee;
  };

  const handleSubmitApplication = async () => {
    setSubmitError(null);
    setSubmitting(true);
    try {
      const { application } = await apiClient.createApplication({
        serviceCode: currentService.code,
        deliveryMode: deliveryMode === 'Speed Post / Courier' ? 'post' : 'collection',
        deliveryAddress: deliveryMode === 'Speed Post / Courier' ? address : 'Room 104 Counter, NSRIT',
        purpose,
        details: {
          serviceId: currentService.id,
          serviceName:
            currentService.code === 'NSRIT-TR'
              ? `Transcript (${transcriptSets} Sets)`
              : currentService.name,
          phone,
          year: student.year,
          regulation: student.regulation,
          semester: selectedSemester,
          examType,
          transcriptSets,
          transcriptAgency,
          specificNotes,
        },
      });

      let latestApp = application;
      for (const item of pendingFiles) {
        const uploadedRes = await apiClient.uploadApplicationDocument(
          application.id,
          item.file,
          item.label,
          item.docKey
        );
        latestApp = uploadedRes.application;
      }

      setCreatedRequest(latestApp);
      setStep(5);
      onSuccess(latestApp);
    } catch (err: any) {
      setSubmitError(err?.message || 'Failed to submit application. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px] overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-[#E5EAF1] overflow-hidden my-6">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-[#1E3A5F] text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-white/12 border border-white/20 flex items-center justify-center text-[#F6C453]">
              <GraduationCap className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-semibold tracking-tight">
                Apply for Examination Service
              </h2>
              <p className="text-[11px] text-white/75">
                Autonomous Academic Credential & Document Workflow
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step Progression Bar (1 to 4) */}
        {step < 5 && (
          <div className="bg-[#F5F7FB] border-b border-[#E5EAF1] px-6 py-3">
            <div className="flex items-center justify-between max-w-xl mx-auto text-xs">
              {[
                { num: 1, label: 'Student Info' },
                { num: 2, label: 'Service Details' },
                { num: 3, label: 'Documents' },
                { num: 4, label: 'Review & Pay' },
              ].map((s) => (
                <div key={s.num} className="flex items-center gap-2">
                  <div
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-bold text-xs transition-colors ${
                      step === s.num
                        ? 'bg-[#3156A5] text-white'
                        : step > s.num
                        ? 'bg-[#16845B] text-white'
                        : 'bg-[#E5EAF1] text-[#64748B]'
                    }`}
                  >
                    {step > s.num ? <Check className="w-3.5 h-3.5" /> : s.num}
                  </div>
                  <span
                    className={`hidden sm:inline font-medium ${
                      step === s.num ? 'text-[#1E3A5F] font-semibold' : 'text-[#64748B]'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Modal Body Container */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">
          {/* STEP 1: Student Details */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-start gap-2.5 text-xs text-blue-900">
                <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Verified Autonomous Academic Profile</span>
                  <p className="text-[11px] text-blue-700 mt-0.5">
                    Your institutional records are securely fetched from the Examination Cell database.
                    Academic details are locked; please verify your contact details below.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-xs">
                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Student Full Name
                  </label>
                  <input
                    type="text"
                    value={student.name}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Student Roll Number
                  </label>
                  <input
                    type="text"
                    value={student.rollNumber}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 font-mono font-bold text-blue-700"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Father's Name
                  </label>
                  <input
                    type="text"
                    value={student.fatherName}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Date of Birth (As per SSC)
                  </label>
                  <input
                    type="text"
                    value={student.dob}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Branch & Department
                  </label>
                  <input
                    type="text"
                    value={student.branch}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-800 truncate"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Current Semester & Regulation
                  </label>
                  <input
                    type="text"
                    value={`${student.year} • ${student.regulation}`}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 font-semibold text-slate-800"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Contact Mobile Number *
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 font-medium text-slate-900 focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-1">
                    Institutional Email Address
                  </label>
                  <input
                    type="text"
                    value={student.email}
                    disabled
                    className="w-full px-3.5 py-2 rounded-xl bg-slate-100 border border-slate-200 text-slate-700"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Residential / Postal Address (For Speed Post Delivery) *
                </label>
                <textarea
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-xs text-slate-900 focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
            </div>
          )}

          {/* STEP 2: Service Selection & Requirements */}
          {step === 2 && (
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  Select Required Examination Service
                </label>
                <select
                  value={selectedServiceId}
                  onChange={(e) => setSelectedServiceId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-bold text-slate-900 bg-white focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                >
                  {availableServices.map((svc) => (
                    <option key={svc.code} value={svc.id}>
                      {svc.code} - {svc.name} (Fee: ₹{svc.fee})
                    </option>
                  ))}
                </select>
              </div>

              {/* Service Details Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-slate-900">{currentService.name}</h4>
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">
                    Est. {currentService.estimatedTime}
                  </span>
                </div>
                <p className="text-xs text-slate-600">{currentService.description}</p>
                <div className="pt-2 border-t border-slate-200/60 flex items-center justify-between text-xs font-semibold text-slate-700">
                  <span>Standard Statutory Fee:</span>
                  <span className="text-sm font-bold text-blue-700">₹{calculateFee()}</span>
                </div>
              </div>

              {/* Conditional inputs based on service */}
              {(currentService.id === 'sgm' ||
                currentService.id === 'duplicate_sgm' ||
                currentService.id === 'memo_correction') && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Academic Semester *
                    </label>
                    <select
                      value={selectedSemester}
                      onChange={(e) => setSelectedSemester(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    >
                      {['I-I', 'I-II', 'II-I', 'II-II', 'III-I', 'III-II', 'IV-I', 'IV-II'].map((sem) => (
                        <option key={sem} value={sem}>
                          Semester {sem}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Examination Session
                    </label>
                    <select
                      value={examType}
                      onChange={(e) => setExamType(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    >
                      <option value="Regular">Regular</option>
                      <option value="Supplementary">Supplementary</option>
                    </select>
                  </div>
                </div>
              )}

              {currentService.id === 'transcript' && (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Number of Sealed Sets
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={transcriptSets}
                      onChange={(e) => setTranscriptSets(Math.max(1, parseInt(e.target.value) || 1))}
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                    <span className="text-[10px] text-slate-400 mt-0.5 block">
                      ₹700 per sealed stamped set
                    </span>
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                      Evaluation Agency / Reference
                    </label>
                    <input
                      type="text"
                      value={transcriptAgency}
                      onChange={(e) => setTranscriptAgency(e.target.value)}
                      placeholder="e.g. WES #1234567"
                      className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                    />
                  </div>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Purpose of Certificate *
                  </label>
                  <select
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                  >
                    <option value="Campus Placement / Higher Studies">Campus Placement / Higher Studies</option>
                    <option value="Job Onboarding / Employer Verification">Job Onboarding / Employer Verification</option>
                    <option value="Education Bank Loan">Education Bank Loan</option>
                    <option value="Higher Studies Abroad (WES / USA / UK)">Higher Studies Abroad (WES / USA / UK)</option>
                    <option value="State / Central PSC Document Verification">State / Central PSC Verification</option>
                    <option value="Correction of Typo in Name / DOB">Correction of Typo in Name / DOB</option>
                    <option value="Replacement of Lost Document">Replacement of Lost Document</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 uppercase mb-1">
                    Delivery Preference *
                  </label>
                  <select
                    value={deliveryMode}
                    onChange={(e) => setDeliveryMode(e.target.value as any)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-medium"
                  >
                    <option value="In-Person Collection">
                      In-Person Collection (Room 104 Counter)
                    </option>
                    <option value="Speed Post / Courier">
                      Speed Post / Courier Dispatch (To Postal Address)
                    </option>
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: Document Upload */}
          {step === 3 && (
            <div className="space-y-4">
              <div>
                <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
                  Mandatory Documents for {currentService.name}
                </h4>
                <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-1.5">
                  <span className="font-bold flex items-center gap-1.5 text-amber-800">
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Please ensure clear scans (300 DPI recommended):
                  </span>
                  <ul className="list-disc list-inside text-[11px] text-amber-800/90 pl-1 space-y-0.5">
                    {currentService.requiredDocuments.map((req, rIdx) => (
                      <li key={rIdx}>{req}</li>
                    ))}
                  </ul>
                </div>
              </div>

              {/* Upload slots */}
              <div className="space-y-3">
                {currentService.requiredDocuments.map((reqDoc, idx) => {
                  const uploaded = uploadedFiles.find((f) => f.label === reqDoc);
                  return (
                    <div
                      key={idx}
                      className={`p-3.5 rounded-2xl border transition-all ${
                        uploaded
                          ? 'bg-emerald-50/60 border-emerald-200'
                          : 'bg-white border-slate-200 hover:border-blue-300'
                      }`}
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                            {uploaded && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                            <span>{reqDoc}</span>
                          </p>
                          <span className="text-[10px] text-slate-400">
                            Accepted: PDF, JPG, PNG (Max 4MB)
                          </span>
                        </div>

                        {uploaded ? (
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-mono text-emerald-700 font-medium">
                              {uploaded.name} ({uploaded.size})
                            </span>
                            <button
                              onClick={() => handleRemoveFile(uploaded.id)}
                              className="p-1 rounded-md text-rose-500 hover:bg-rose-50"
                              title="Remove file"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <label className="cursor-pointer inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-semibold border border-blue-200 transition-colors shrink-0">
                            <UploadCloud className="w-4 h-4" />
                            <span>Upload Scan</span>
                            <input
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              className="hidden"
                              onChange={(e) => handleFileSelection(reqDoc, e)}
                            />
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {isUploading && (
                <div className="p-3 rounded-xl bg-blue-50 text-blue-700 text-xs flex items-center gap-2">
                  <span className="w-3 h-3 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span>Uploading and securing document scan...</span>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: Application Review & Declaration */}
          {step === 4 && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200">
                  <span className="font-bold text-slate-800 uppercase text-[11px]">
                    Application Summary
                  </span>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700">
                    {currentService.code}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-3 text-slate-700">
                  <div>
                    <span className="text-slate-400 block text-[10px]">Applicant:</span>
                    <span className="font-bold text-slate-900">{student.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Roll Number:</span>
                    <span className="font-mono font-bold text-blue-700">{student.rollNumber}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Service:</span>
                    <span className="font-semibold text-slate-900">{currentService.name}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Processing Timeline:</span>
                    <span className="font-semibold text-slate-900">
                      {currentService.estimatedTime}
                    </span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Collection Mode:</span>
                    <span className="font-semibold text-slate-900">{deliveryMode}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px]">Examination Fee:</span>
                    <span className="font-bold text-blue-700 text-sm">₹{calculateFee()}</span>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-400 block text-[10px] mb-1">
                    Uploaded Documents ({uploadedFiles.length}):
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {uploadedFiles.length > 0 ? (
                      uploadedFiles.map((doc) => (
                        <span
                          key={doc.id}
                          className="px-2 py-1 rounded bg-white border border-slate-200 text-[11px] font-medium text-slate-700 flex items-center gap-1"
                        >
                          <FileText className="w-3 h-3 text-blue-600" />
                          {doc.name}
                        </span>
                      ))
                    ) : (
                      <span className="text-amber-600 text-[11px]">
                        No documents uploaded (Exam Cell will require re-upload).
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Student Declaration Checkbox */}
              <div className="p-4 rounded-2xl bg-blue-50/50 border border-blue-200">
                <label className="flex items-start gap-3 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={declarationChecked}
                    onChange={(e) => setDeclarationChecked(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 focus:ring-blue-500 mt-0.5"
                  />
                  <span className="text-[11px] text-slate-700 leading-relaxed">
                    I hereby declare that all particulars entered above are correct and authentic to the best of my knowledge. I understand that submitting fraudulent marks memos or tampered documents is an autonomous disciplinary offense and will result in permanent disqualification.
                  </span>
                </label>
              </div>

              {submitError && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{submitError}</span>
                </div>
              )}
            </div>
          )}

          {/* STEP 5: Success Screen */}
          {step === 5 && createdRequest && (
            <div className="text-center py-6 space-y-4">
              <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center shadow-lg shadow-emerald-500/20">
                <Check className="w-7 h-7 stroke-[3]" />
              </div>

              <div>
                <h3 className="text-lg font-bold text-slate-900 font-display">
                  Application Submitted Successfully!
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Your request has been officially recorded in the NSRIT Examination Cell ledger.
                </p>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 max-w-sm mx-auto text-left space-y-2 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Request Tracking ID:</span>
                  <span className="font-mono font-black text-blue-700 text-sm">
                    {createdRequest.id}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Service:</span>
                  <span className="font-semibold text-slate-800">{createdRequest.serviceName}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Status:</span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-100 text-sky-700">
                    {createdRequest.status}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-slate-400">Est. Turnaround:</span>
                  <span className="font-medium text-slate-700">{currentService.estimatedTime}</span>
                </div>
              </div>

              <div className="pt-2 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-all"
                >
                  View in My Requests
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Modal Actions Footer */}
        {step < 5 && (
          <div className="px-6 py-3.5 bg-[#F5F7FB] border-t border-[#E5EAF1] flex items-center justify-between">
            {step > 1 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev - 1) as any)}
                className="px-4 py-2 rounded-lg bg-white border border-[#E5EAF1] text-[#1F2937] hover:bg-[#EEF2F8] text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Previous</span>
              </button>
            ) : (
              <div />
            )}

            {step < 4 ? (
              <button
                type="button"
                onClick={() => setStep((prev) => (prev + 1) as any)}
                className="px-5 py-2 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <span>Continue</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmitApplication}
                disabled={!declarationChecked || submitting}
                className="px-6 py-2 rounded-lg bg-[#16845B] hover:bg-[#126B4A] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{submitting ? 'Submitting & Uploading...' : `Submit & Pay ₹${calculateFee()}`}</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
