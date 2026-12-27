import React, { useState } from 'react';
import {
  X,
  AlertTriangle,
  FileText,
  UploadCloud,
  Check,
  Printer,
  ShieldCheck,
  Eye,
} from 'lucide-react';
import { ServiceRequest } from '../../types';
import { StatusBadge } from '../common/StatusBadge';
import { ApplicationProgressTracker } from '../common/ApplicationProgressTracker';
import { apiClient } from '../../services/apiClient';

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
  const [isUploading, setIsUploading] = useState(false);
  const [uploadSuccess, setUploadSuccess] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!isOpen || !request) return null;

  const isDocsRequired = request.status === 'Documents Required';

  const handleReupload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    setUploadSuccess(false);
    setUploadError(null);
    try {
      await apiClient.uploadApplicationDocument(
        request.id,
        files[0],
        'Re-uploaded Replacement Document',
        'resubmitted_document'
      );
      setUploadSuccess(true);
    } catch (err: any) {
      setUploadError(err?.message || 'Document upload failed.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleOpenDocument = async (docId: string) => {
    try {
      const { signedUrl } = await apiClient.getDocumentSignedUrl(request.id, docId);
      window.open(signedUrl, '_blank', 'noopener,noreferrer');
    } catch (err: any) {
      setUploadError(err?.message || 'Unable to open document.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E3A5F]/45 backdrop-blur-[2px] overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-3xl bg-white rounded-xl shadow-2xl border border-[#E5EAF1] overflow-hidden my-6">
        {/* Header */}
        <div className="px-6 py-4 bg-[#1E3A5F] text-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-white/12 border border-white/20 flex items-center justify-center font-mono font-bold text-xs text-[#F6C453] shrink-0">
              {request.serviceCode.replace('NSRIT-', '')}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold tracking-tight truncate">
                  {request.serviceName}
                </h3>
                <span className="font-mono text-xs text-white/75">{request.id}</span>
              </div>
              <p className="text-[11px] text-white/70">
                Submitted{' '}
                {new Date(request.submittedAt).toLocaleDateString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <StatusBadge status={request.status} size="sm" />
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-6 max-h-[75vh] overflow-y-auto space-y-6">
          {/* Progress Tracker */}
          <div className="p-4 rounded-xl bg-[#F5F7FB] border border-[#E5EAF1]">
            <h4 className="text-[11px] font-semibold text-[#64748B] uppercase tracking-wider mb-3">
              Application Progress
            </h4>
            <ApplicationProgressTracker status={request.status} />
          </div>

          {/* Documents Required Callout */}
          {isDocsRequired && (
            <div className="p-4 rounded-xl bg-[#D99A28]/10 border border-[#D99A28]/35">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-[#B47B15] shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="text-xs font-semibold text-[#7C530A] uppercase tracking-wider">
                    Action Required: Resubmit Supporting Documents
                  </h4>
                  <p className="text-xs text-[#9A670E] mt-1 leading-relaxed">
                    {request.remarks || 'The verifying officer requested a clearer or missing document.'}
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#D99A28] hover:bg-[#B8801C] text-white text-xs font-semibold transition-colors">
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
                      <span className="text-xs font-semibold text-[#16845B] flex items-center gap-1">
                        <Check className="w-4 h-4" />
                        Uploaded and queued for re-verification.
                      </span>
                    )}
                    {uploadError && (
                      <span className="text-xs font-semibold text-[#DC5454]">{uploadError}</span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Issued Certificate Callout */}
          {(request.status === 'Ready' || request.status === 'Completed') && request.certificateNumber && (
            <div className="p-4 rounded-xl bg-[#16845B]/8 border border-[#16845B]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-[#126B4A] flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-[#16845B]" />
                  Official Certificate Issued
                </span>
                <p className="text-xs text-[#16845B] mt-0.5">
                  Certificate Number: <strong className="font-mono">{request.certificateNumber}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenCertificatePreview?.(request.certificateNumber!)}
                className="px-4 py-2 rounded-lg bg-[#16845B] hover:bg-[#126B4A] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors self-start sm:self-auto"
              >
                <Eye className="w-4 h-4" />
                <span>View Certificate</span>
              </button>
            </div>
          )}

          {/* Timeline */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h4 className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wider">
                Activity Timeline
              </h4>
              <span className="text-[11px] text-[#64748B]">
                Assigned to: <strong className="text-[#1F2937] font-medium">{request.assignedTo}</strong>
              </span>
            </div>

            <div className="relative pl-6 space-y-4 before:absolute before:left-[9px] before:top-2 before:bottom-2 before:w-px before:bg-[#E5EAF1]">
              {request.timeline.map((event, idx) => {
                const isLatest = idx === request.timeline.length - 1;
                return (
                  <div key={idx} className="relative">
                    <div
                      className={`absolute -left-6 top-1.5 w-[18px] h-[18px] rounded-full border-2 bg-white flex items-center justify-center ${
                        isLatest ? 'border-[#3156A5]' : 'border-[#CBD5E1]'
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full ${isLatest ? 'bg-[#3156A5]' : 'bg-[#CBD5E1]'}`} />
                    </div>
                    <div className="bg-[#F5F7FB] rounded-lg p-3.5 border border-[#E5EAF1] text-xs space-y-1">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="font-semibold text-[#1F2937]">{event.title}</span>
                        <span className="text-[11px] text-[#64748B] font-mono">
                          {new Date(event.timestamp).toLocaleString('en-GB', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-[#475569] leading-relaxed text-[11px]">{event.description}</p>
                      <div className="text-[10px] text-[#64748B]">By: {event.actor}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Metadata */}
          <div className="p-4 rounded-xl bg-[#F5F7FB] border border-[#E5EAF1] text-xs grid grid-cols-2 sm:grid-cols-3 gap-4">
            <div>
              <span className="text-[#64748B] block text-[10px] uppercase tracking-wider">Applicant</span>
              <span className="font-semibold text-[#1F2937]">{request.studentName}</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px] uppercase tracking-wider">Roll Number</span>
              <span className="font-mono font-semibold text-[#3156A5]">{request.rollNumber}</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px] uppercase tracking-wider">Branch & Reg.</span>
              <span className="font-medium text-[#1F2937]">
                {request.branch} ({request.regulation})
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px] uppercase tracking-wider">Delivery Mode</span>
              <span className="font-medium text-[#1F2937]">{request.deliveryMode}</span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px] uppercase tracking-wider">Fee</span>
              <span className="font-semibold text-[#1E3A5F]">
                ₹{request.payment.amount} ({request.payment.status})
              </span>
            </div>
            <div>
              <span className="text-[#64748B] block text-[10px] uppercase tracking-wider">Payment Ref</span>
              <span className="font-mono text-[#64748B]">{request.payment.reference}</span>
            </div>
          </div>

          {/* Documents */}
          <div>
            <h4 className="text-xs font-semibold text-[#1E3A5F] uppercase tracking-wider mb-2">
              Submitted Documents ({request.documents.length})
            </h4>
            {request.documents.length === 0 ? (
              <p className="text-xs text-[#64748B] italic">No document attachments uploaded.</p>
            ) : (
              <div className="space-y-2">
                {request.documents.map((doc) => (
                  <div
                    key={doc.id}
                    className="p-3 rounded-lg bg-white border border-[#E5EAF1] flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <FileText className="w-4 h-4 text-[#3156A5] shrink-0" />
                      <div className="min-w-0">
                        <span className="font-semibold text-[#1F2937] block truncate">{doc.label}</span>
                        <p className="text-[11px] text-[#64748B] font-mono truncate">
                          {doc.name} • {doc.size}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {doc.fileUrl && (
                        <button
                          type="button"
                          onClick={() => handleOpenDocument(doc.id)}
                          className="px-2.5 py-1 rounded-md bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-[#3156A5] text-[11px] font-semibold flex items-center gap-1"
                        >
                          <Eye className="w-3 h-3" />
                          View
                        </button>
                      )}
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-semibold uppercase shrink-0 ${
                          doc.status === 'verified'
                            ? 'bg-[#16845B]/10 text-[#16845B]'
                            : doc.status === 'rejected'
                            ? 'bg-[#DC5454]/10 text-[#DC5454]'
                            : 'bg-[#F5F7FB] text-[#64748B]'
                        }`}
                      >
                        {doc.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-[#F5F7FB] border-t border-[#E5EAF1] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onOpenReceiptPreview?.(request)}
            className="px-4 py-2 rounded-lg bg-white border border-[#E5EAF1] hover:bg-[#EEF2F8] text-xs font-semibold text-[#1F2937] flex items-center gap-1.5 transition-colors"
          >
            <Printer className="w-4 h-4 text-[#64748B]" />
            <span>View Receipt</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white font-semibold text-xs transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
