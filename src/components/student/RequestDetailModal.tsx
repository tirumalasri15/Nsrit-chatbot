import React, { useState } from 'react';
import {
  X,
  Clock,
  CheckCircle2,
  AlertTriangle,
  FileText,
  UploadCloud,
  Check,
  Building,
  User,
  ExternalLink,
  Printer,
  ShieldCheck,
  Eye,
  Trash2,
} from 'lucide-react';
import { ServiceRequest, UploadedDocument } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { DataStore } from '../../services/store';

interface RequestDetailModalProps {
  request: ServiceRequest | null;
  isOpen: boolean;
  onClose: () => void;
  onOpenCertificatePreview?: (certNumber: string) => void;
  onOpenReceiptPreview?: (request: ServiceRequest) => void;
}

export const RequestDetailModal: React.FC<RequestDetailModalProps> = ({
  request,
  isOpen,
  onClose,
  onOpenCertificatePreview,
  onOpenReceiptPreview,
}) => {
  const [reuploadFile, setReuploadFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  if (!isOpen || !request) return null;

  const stages = [
    { key: 'Submitted', label: 'Application Submitted' },
    { key: 'Under Verification', label: 'Document Verification' },
    { key: 'Approved', label: 'Examination Cell Review' },
    { key: 'Processing', label: 'Certificate Processing' },
    { key: 'Ready', label: 'Certificate Ready' },
    { key: 'Completed', label: 'Completed' },
  ];

  const currentStageIndex = stages.findIndex((s) => s.key === request.status);
  const isRejected = request.status === 'Rejected';
  const isDocsRequired = request.status === 'Documents Required';

  const handleReupload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setTimeout(() => {
      const f = files[0];
      const docItem: UploadedDocument = {
        id: `reup_${Date.now()}`,
        name: f.name,
        size: `${(f.size / (1024 * 1024)).toFixed(2)} MB`,
        type: 'pdf',
        uploadedAt: new Date().toISOString(),
        status: 'uploaded',
        label: 'Re-uploaded Replacement Document',
      };

      DataStore.uploadAdditionalDocument(request.id, docItem);
      setIsUploading(false);
      setUploadSuccess(true);
    }, 800);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
      <div className="relative w-full max-w-3xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden my-6 animate-in zoom-in-95 duration-150">
        {/* Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-blue-900 via-blue-950 to-indigo-950 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-blue-400/30 flex items-center justify-center text-amber-400 font-mono font-bold text-xs">
              {request.serviceCode.replace('NSRIT-', '')}
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold font-display tracking-tight">
                  {request.serviceName}
                </h3>
                <span className="font-mono text-xs text-blue-300 font-bold">
                  ({request.id})
                </span>
              </div>
              <p className="text-xs text-blue-200/80">
                Submitted on {new Date(request.submittedAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status={request.status} size="md" />
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-blue-200 hover:text-white hover:bg-white/10 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {/* Documents Required Urgent Alert */}
          {isDocsRequired && (
            <div className="p-4 rounded-2xl bg-amber-50 border-2 border-amber-300 shadow-xs">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
                    Action Required: Resubmit Supporting Documents
                  </h4>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed font-medium">
                    {request.remarks || 'The reviewing officer has requested a clearer or missing document.'}
                  </p>

                  <div className="mt-3 pt-3 border-t border-amber-200/80 flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-xs transition-colors">
                      <UploadCloud className="w-4 h-4" />
                      <span>{isUploading ? 'Uploading...' : 'Upload Corrected Document'}</span>
                      <input
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        className="hidden"
                        onChange={handleReupload}
                        disabled={isUploading}
                      />
                    </label>
                    {uploadSuccess && (
                      <span className="text-xs font-bold text-emerald-700 flex items-center gap-1">
                        <Check className="w-4 h-4" />
                        Uploaded successfully! Examination Cell re-notified.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Certificate Ready Badge Callout */}
          {(request.status === 'Ready' || request.status === 'Completed') && request.certificateNumber && (
            <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-xs">
              <div>
                <span className="text-xs font-bold text-emerald-900 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  Official Credential Generated & Signed
                </span>
                <p className="text-xs text-emerald-700 mt-0.5">
                  Certificate Number:{' '}
                  <strong className="font-mono font-bold text-emerald-900">
                    {request.certificateNumber}
                  </strong>
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  onClick={() => onOpenCertificatePreview?.(request.certificateNumber!)}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-xs transition-colors flex items-center gap-1.5"
                >
                  <Eye className="w-4 h-4" />
                  <span>View Official Certificate</span>
                </button>
              </div>
            </div>
          )}

          {/* Visual Tracking Timeline */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-4 flex items-center justify-between">
              <span>Application Lifecycle Timeline</span>
              <span className="text-[11px] font-semibold text-slate-400">
                Assigned Officer: {request.assignedTo}
              </span>
            </h4>

            <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {request.timeline.map((event, idx) => (
                <div key={idx} className="relative group">
                  {/* Timeline Dot */}
                  <div
                    className={`absolute -left-6 top-1 w-5 h-5 rounded-full border-2 bg-white flex items-center justify-center transition-colors ${
                      idx === request.timeline.length - 1
                        ? 'border-blue-600 bg-blue-50 text-blue-600 shadow-xs'
                        : 'border-slate-300 text-slate-400'
                    }`}
                  >
                    <div
                      className={`w-2 h-2 rounded-full ${
                        idx === request.timeline.length - 1 ? 'bg-blue-600' : 'bg-slate-300'
                      }`}
                    />
                  </div>

                  {/* Event Box */}
                  <div className="bg-slate-50/80 rounded-2xl p-3.5 border border-slate-200/80 text-xs space-y-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-bold text-slate-900">{event.title}</span>
                      <span className="text-[11px] text-slate-400 font-mono">
                        {new Date(event.timestamp).toLocaleString('en-GB', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-slate-600 leading-relaxed text-[11px]">
                      {event.description}
                    </p>
                    <div className="pt-1 text-[10px] text-slate-400 font-medium">
                      Actioned by: {event.actor}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Application Metadata Grid */}
          <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Applicant</span>
              <span className="font-bold text-slate-800">{request.studentName}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Roll Number</span>
              <span className="font-mono font-bold text-blue-700">{request.rollNumber}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Branch & Reg.</span>
              <span className="font-medium text-slate-700">
                {request.branch} ({request.regulation})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Delivery Mode</span>
              <span className="font-semibold text-slate-800">{request.deliveryMode}</span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Statutory Fee</span>
              <span className="font-bold text-blue-700">
                ₹{request.payment.amount} ({request.payment.status})
              </span>
            </div>
            <div>
              <span className="text-slate-400 block text-[10px] uppercase">Payment Ref.</span>
              <span className="font-mono text-slate-600">{request.payment.reference}</span>
            </div>
          </div>

          {/* Uploaded Documents List */}
          <div>
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Submitted Documents ({request.documents.length})
            </h4>
            <div className="space-y-2">
              {request.documents.length === 0 ? (
                <p className="text-xs text-slate-400 italic">No document attachments found.</p>
              ) : (
                request.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between text-xs"
                  >
                    <div className="flex items-center gap-2.5">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <div>
                        <span className="font-bold text-slate-800">{doc.label}</span>
                        <p className="text-[11px] text-slate-500 font-mono">
                          {doc.name} • {doc.size}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        doc.status === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : doc.status === 'rejected'
                          ? 'bg-rose-100 text-rose-800'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {doc.status.toUpperCase()}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={() => onOpenReceiptPreview?.(request)}
            className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4" />
            <span>Download Official Receipt</span>
          </button>

          <button
            onClick={onClose}
            className="px-5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
