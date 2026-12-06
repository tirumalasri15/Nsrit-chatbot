import React from 'react';
import {
  Award,
  ShieldCheck,
  Printer,
  ExternalLink,
  QrCode,
  FileCheck2,
  Calendar,
  CheckCircle2,
  FilePlus,
  Eye,
} from 'lucide-react';
import { VerifiedCertificate, ServiceRequest } from '../../types';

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
    <div className="space-y-6 pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 font-display tracking-tight">
            Certificates & Academic Credentials
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            Digitally signed, QR-verifiable autonomous credentials issued by NSRIT Examination Cell.
          </p>
        </div>

        <button
          onClick={onApplyService}
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-2 self-start sm:self-auto transition-colors"
        >
          <FilePlus className="w-4 h-4" />
          <span>Apply for New Certificate</span>
        </button>
      </div>

      {certificates.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-3xl border border-slate-200 p-8 space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-amber-50 border border-amber-200 text-amber-600 mx-auto flex items-center justify-center">
            <Award className="w-8 h-8 stroke-1" />
          </div>
          <div>
            <h3 className="text-base font-bold text-slate-900 font-display">
              No Issued Certificates Yet
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
              When your applications for Provisional Certificate (PC), Consolidated Marks Memo (CMM), or
              Migration are approved and processed, your credentials will appear here.
            </p>
          </div>
          <button
            onClick={onApplyService}
            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 transition-colors"
          >
            Apply for Provisional Certificate
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {certificates.map((cert) => (
            <div
              key={cert.id}
              className="p-6 rounded-3xl bg-white border border-slate-200/80 shadow-xs hover:shadow-lg hover:border-blue-200 transition-all flex flex-col justify-between"
            >
              <div>
                {/* Top Badge */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-emerald-500" />
                    <span className="text-[11px] font-bold uppercase tracking-wider text-emerald-800">
                      Authentic NSRIT Credential
                    </span>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    {cert.certificateNumber}
                  </span>
                </div>

                <h3 className="text-base font-bold text-slate-900 font-display">
                  {cert.serviceType}
                </h3>
                <p className="text-xs text-slate-500 mt-1">
                  Autonomous B.Tech in {cert.branch} ({cert.regulation})
                </p>

                {/* Details Grid */}
                <div className="mt-4 p-4 rounded-2xl bg-slate-50 border border-slate-100 grid grid-cols-2 gap-3 text-xs">
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Student Name
                    </span>
                    <span className="font-bold text-slate-800">{cert.studentName}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Roll Number
                    </span>
                    <span className="font-mono font-bold text-blue-700">{cert.rollNumber}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Cumulative CGPA
                    </span>
                    <span className="font-mono font-black text-slate-900">
                      {cert.cgpa.toFixed(2)} / 10.0
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Classification
                    </span>
                    <span className="font-semibold text-emerald-700">{cert.division}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Issue Date
                    </span>
                    <span className="font-medium text-slate-700">{cert.issueDate}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">
                      Signatory
                    </span>
                    <span className="font-medium text-slate-700 truncate block">
                      {cert.signedBy}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
                <button
                  onClick={() => onNavigateVerify(cert.certificateNumber)}
                  className="text-xs font-semibold text-blue-600 hover:text-blue-800 flex items-center gap-1"
                >
                  <QrCode className="w-3.5 h-3.5" />
                  <span>Public Dossier</span>
                  <ExternalLink className="w-3 h-3" />
                </button>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => onOpenCertificatePreview(cert.certificateNumber)}
                    className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center gap-1.5 transition-colors"
                  >
                    <Eye className="w-4 h-4" />
                    <span>View & Print</span>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
