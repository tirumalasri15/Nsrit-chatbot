import React, { useRef } from 'react';
import {
  X,
  Printer,
  Download,
  ShieldCheck,
  Award,
  QrCode,
  Building,
  CheckCircle2,
} from 'lucide-react';
import { VerifiedCertificate, ServiceRequest } from '../../types';
import { NSRITLogo } from '../common/NSRITLogo';

interface CertificatePreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  certificate?: VerifiedCertificate | null;
  receiptRequest?: ServiceRequest | null;
  mode?: 'certificate' | 'receipt';
}

export const CertificatePreviewModal: React.FC<CertificatePreviewModalProps> = ({
  isOpen,
  onClose,
  certificate,
  receiptRequest,
  mode = 'certificate',
}) => {
  const printRef = useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-[#1E3A5F]/50 backdrop-blur-[2px] overflow-y-auto">
      <div className="relative w-full max-w-4xl bg-white rounded-xl shadow-2xl border border-[#E5EAF1] overflow-hidden my-6">
        {/* Top Control Bar */}
        <div className="px-6 py-3.5 bg-[#1E3A5F] text-white flex items-center justify-between no-print">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#F6C453]" />
            <span className="text-xs font-semibold tracking-tight">
              {mode === 'certificate' ? 'Official Examination Certificate' : 'Examination Service Receipt'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-1.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save PDF</span>
            </button>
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

        {/* Certificate / Receipt Canvas */}
        <div className="p-6 sm:p-10 max-h-[80vh] overflow-y-auto bg-[#F5F7FB] flex justify-center">
          {mode === 'certificate' && certificate ? (
            /* ================= OFFICIAL NSRIT CERTIFICATE ================= */
            <div
              ref={printRef}
              className="relative w-full max-w-3xl bg-white text-slate-900 p-8 sm:p-12 shadow-xl border-8 border-double border-slate-800 rounded-sm font-serif select-none"
              style={{
                backgroundImage: 'radial-gradient(#0f172a 0.35px, transparent 0.35px)',
                backgroundSize: '24px 24px',
              }}
            >
              {/* Inner Decorative Border */}
              <div className="absolute inset-2 border border-amber-600/40 pointer-events-none" />

              {/* Watermark Crest */}
              <div className="absolute inset-0 flex items-center justify-center opacity-4 pointer-events-none select-none">
                <div className="w-96 h-96 rounded-full border-8 border-slate-900 flex items-center justify-center font-bold text-7xl font-display">
                  NSRIT
                </div>
              </div>

              {/* Certificate Header */}
              <div className="relative z-10 text-center space-y-1.5 pb-6 border-b-2 border-slate-800">
                <div className="flex justify-center mb-2">
                  <NSRITLogo size="xl" showSubtitle={false} />
                </div>
                <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-display uppercase">
                  Nadimpalli Satyanarayana Raju Institute of Technology
                </h1>
                <p className="text-xs font-semibold text-slate-700 tracking-wider uppercase font-sans">
                  (Autonomous Institution • Affiliated to JNTU-GV, Vizianagaram)
                </p>
                <p className="text-[11px] text-slate-600 font-sans">
                  Approved by AICTE, New Delhi • Accredited by NAAC with 'A' Grade
                </p>
                <p className="text-[11px] text-slate-500 font-sans">
                  Sontyam, Anandapuram Mandal, Visakhapatnam, Andhra Pradesh - 531173
                </p>
              </div>

              {/* Certificate Title & Serial */}
              <div className="relative z-10 my-8 text-center">
                <div className="flex items-center justify-between text-xs font-mono font-bold text-slate-600 mb-4 px-2">
                  <span>Serial No: {certificate.certificateNumber.replace('NSRIT-', '')}</span>
                  <span>Date: {certificate.issueDate}</span>
                </div>

                <div className="inline-block px-8 py-2 border-b-2 border-slate-900 font-display tracking-widest text-lg sm:text-2xl font-black text-slate-950 uppercase">
                  {certificate.serviceType}
                </div>
              </div>

              {/* Body Text */}
              <div className="relative z-10 space-y-5 text-sm sm:text-base leading-loose text-slate-800 text-justify font-serif px-2 sm:px-6">
                <p>
                  This is to certify that Mr. / Ms.{' '}
                  <strong className="text-slate-950 font-bold border-b border-slate-900 pb-0.5 px-1 font-sans">
                    {certificate.studentName}
                  </strong>
                  , bearing Autonomous Hall Ticket Number{' '}
                  <strong className="text-slate-950 font-bold border-b border-slate-900 pb-0.5 px-1 font-mono">
                    {certificate.rollNumber}
                  </strong>
                  , has successfully completed and satisfied all academic requirements prescribed by
                  the Academic Council for the award of the Degree of
                </p>

                <div className="text-center py-2 font-display text-base sm:text-xl font-black text-blue-950 tracking-wide">
                  BACHELOR OF TECHNOLOGY
                  <div className="text-xs sm:text-sm font-semibold text-slate-700 font-sans tracking-normal mt-1">
                    in {certificate.branch}
                  </div>
                </div>

                <p>
                  having passed the comprehensive examinations held in{' '}
                  <strong className="text-slate-950 font-bold">{certificate.yearOfPassing}</strong>{' '}
                  under the <strong className="text-slate-950 font-bold">{certificate.regulation}</strong>{' '}
                  Autonomous Academic Regulations, securing a Cumulative Grade Point Average (CGPA) of{' '}
                  <strong className="text-slate-950 font-mono font-bold text-base">
                    {certificate.cgpa.toFixed(2)}
                  </strong>{' '}
                  on a 10.0 scale.
                </p>

                <p className="text-center pt-2">
                  He / She is placed in the classification of:
                  <span className="block text-base sm:text-lg font-black text-slate-950 font-display mt-1 tracking-wider uppercase">
                    ★ {certificate.division} ★
                  </span>
                </p>
              </div>

              {/* Security Hologram & Signatures */}
              <div className="relative z-10 mt-12 pt-8 border-t border-slate-300 grid grid-cols-3 items-end text-center font-sans">
                {/* QR Code Verification */}
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 bg-slate-50 border-2 border-slate-900 rounded p-1 shadow-xs flex items-center justify-center">
                    <QrCode className="w-16 h-16 text-slate-900" />
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-slate-600 mt-1.5">
                    Scan to Verify Authenticity
                  </span>
                </div>

                {/* Golden Emblem Seal */}
                <div className="flex flex-col items-center">
                  <div className="w-20 h-20 rounded-full bg-gradient-to-tr from-amber-600 via-amber-400 to-amber-500 text-slate-950 flex flex-col items-center justify-center shadow-md border-4 border-amber-300 font-sans text-center">
                    <Award className="w-6 h-6 text-slate-950" />
                    <span className="text-[8px] font-black uppercase tracking-tighter leading-none mt-0.5">
                      NSRIT SEAL
                    </span>
                    <span className="text-[7px] font-bold">AUTONOMOUS</span>
                  </div>
                  <span className="text-[10px] font-semibold text-slate-600 mt-1.5">
                    Affixed with Hologram
                  </span>
                </div>

                {/* Controller Signature */}
                <div className="flex flex-col items-center text-center">
                  <div className="font-serif italic text-sm text-slate-800 pb-1 border-b border-slate-700 w-36">
                    K. V. Ramana Rao
                  </div>
                  <span className="text-xs font-bold text-slate-900 mt-1">
                    Dr. K. V. Ramana Rao
                  </span>
                  <span className="text-[10px] text-slate-600 leading-tight">
                    Controller of Examinations
                  </span>
                  <span className="text-[9px] text-slate-400">NSRIT, Visakhapatnam</span>
                </div>
              </div>
            </div>
          ) : (
            /* ================= OFFICIAL APPLICATION RECEIPT ================= */
            <div
              ref={printRef}
              className="w-full max-w-2xl bg-white text-slate-900 p-8 shadow-xl border border-slate-300 rounded-2xl font-sans"
            >
              <div className="flex items-center justify-between pb-4 border-b border-slate-200">
                <div className="flex items-center gap-3">
                  <NSRITLogo size="sm" showSubtitle={false} />
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      NSRIT Examination Management System
                    </h2>
                    <p className="text-[11px] text-slate-500">
                      Autonomous Examination Cell Service Acknowledgement
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800">
                  FEE PAID
                </span>
              </div>

              {receiptRequest && (
                <div className="mt-6 space-y-6 text-xs">
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Acknowledgement / Request ID
                      </span>
                      <span className="font-mono font-bold text-blue-700 text-sm">
                        {receiptRequest.id}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Submission Date
                      </span>
                      <span className="font-semibold text-slate-800">
                        {new Date(receiptRequest.submittedAt).toLocaleString()}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Student Name
                      </span>
                      <span className="font-bold text-slate-900">{receiptRequest.studentName}</span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">Roll Number</span>
                      <span className="font-mono font-bold text-slate-900">
                        {receiptRequest.rollNumber}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Service Requested
                      </span>
                      <span className="font-semibold text-slate-900">
                        {receiptRequest.serviceName}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400 block text-[10px] uppercase">
                        Delivery Mode
                      </span>
                      <span className="font-semibold text-slate-800">
                        {receiptRequest.deliveryMode}
                      </span>
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 flex justify-between items-center">
                    <div>
                      <span className="text-blue-900 font-bold block">
                        Statutory Examination Cell Fee
                      </span>
                      <span className="text-[11px] text-blue-700">
                        Transaction Ref: {receiptRequest.payment.reference}
                      </span>
                    </div>
                    <span className="text-lg font-black text-blue-950 font-mono">
                      ₹{receiptRequest.payment.amount}.00
                    </span>
                  </div>

                  <div className="text-[11px] text-slate-500 space-y-1">
                    <p>
                      <strong>Note:</strong> Please present this receipt or quote the Request ID{' '}
                      <code className="font-mono font-bold text-slate-700">{receiptRequest.id}</code>{' '}
                      when collecting documents at Room 104, Administrative Block.
                    </p>
                    <p>
                      Official Examination Cell inquiries: <strong>examcell@nsrit.edu.in</strong>
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
