import React from 'react';
import {
  Award,
  ExternalLink,
  QrCode,
  FilePlus2,
  Eye,
  ShieldCheck,
} from 'lucide-react';
import { VerifiedCertificate } from '../../types';
import { EmptyState } from '../common/EmptyState';

interface CertificatesViewProps {
  certificates: VerifiedCertificate[];
  onOpenCertificatePreview: (certNumber: string) => void;
  onNavigateVerify: (certNumber: string) => void;
  onApplyService: () => void;
}

export const CertificatesView: React.FC<CertificatesViewProps> = ({
  certificates,
  onOpenCertificatePreview,
  onNavigateVerify,
  onApplyService,
}) => {
  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
            Documents & Certificates
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            Official digitally issued and verifiable academic credentials from NSRIT Examination Cell.
          </p>
        </div>

        <button
          type="button"
          onClick={onApplyService}
          className="px-4 py-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center gap-1.5 shadow-xs self-start sm:self-auto transition-colors"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Apply for Certificate</span>
        </button>
      </div>

      {certificates.length === 0 ? (
        <EmptyState
          icon={Award}
          title="No issued documents yet"
          description="Once your applications for Provisional Certificate (PC), CMM, Migration, or Transcripts are approved and processed, they will appear here."
          actionLabel="Apply for Provisional Certificate"
          onAction={onApplyService}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {certificates.map((cert) => (
            <div
              key={cert.certificateNumber}
              className="bg-white rounded-xl border border-[#E5EAF1] p-5 shadow-[0_1px_2px_rgba(30,58,95,0.04)] hover:border-[#3156A5]/40 hover:shadow-[0_4px_12px_rgba(30,58,95,0.06)] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#16845B]/10 text-[#16845B] border border-[#16845B]/20">
                    <ShieldCheck className="w-3.5 h-3.5" />
                    Verified Credential
                  </span>
                  <span className="px-2 py-0.5 rounded text-[11px] font-mono font-semibold bg-[#F5F7FB] text-[#1E3A5F] border border-[#E5EAF1]">
                    {cert.certificateNumber}
                  </span>
                </div>

                <h3 className="text-base font-bold text-[#1F2937]">{cert.serviceType}</h3>
                <p className="text-xs text-[#64748B] mt-0.5">
                  {cert.branch} • Regulation {cert.regulation}
                </p>

                <div className="mt-4 p-4 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block">
                      Student Name
                    </span>
                    <span className="font-semibold text-[#1F2937]">{cert.studentName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block">
                      Roll Number
                    </span>
                    <span className="font-mono font-semibold text-[#3156A5]">{cert.rollNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block">
                      CGPA
                    </span>
                    <span className="font-mono font-bold text-[#1E3A5F]">
                      {cert.cgpa.toFixed(2)} / 10.0
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block">
                      Issue Date
                    </span>
                    <span className="font-medium text-[#1F2937]">{cert.issueDate}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block">
                      Division
                    </span>
                    <span className="font-semibold text-[#16845B]">{cert.division}</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-[#E5EAF1] flex flex-wrap items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => onNavigateVerify(cert.certificateNumber)}
                  className="text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F] flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Verify Record</span>
                  <ExternalLink className="w-3 h-3" />
                </button>

                <button
                  type="button"
                  onClick={() => onOpenCertificatePreview(cert.certificateNumber)}
                  className="px-3.5 py-1.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>View & Print</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
