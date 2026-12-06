import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  Search,
  CheckCircle2,
  AlertCircle,
  Award,
  Building,
  GraduationCap,
  Calendar,
  Lock,
  ArrowRight,
  Eye,
  ExternalLink,
  QrCode,
} from 'lucide-react';
import { VerifiedCertificate } from '../../types';
import { DataStore } from '../../services/store';
import { NSRITLogo } from '../common/NSRITLogo';

interface PublicVerificationViewProps {
  initialCertNumber?: string;
  onOpenCertificatePreview: (certNumber: string) => void;
  onBackToHome: () => void;
}

export const PublicVerificationView: React.FC<PublicVerificationViewProps> = ({
  initialCertNumber,
  onOpenCertificatePreview,
  onBackToHome,
}) => {
  const [query, setQuery] = useState(initialCertNumber || '');
  const [result, setResult] = useState<VerifiedCertificate | null | 'NOT_FOUND'>(null);
  const [hasSearched, setHasSearched] = useState(false);

  useEffect(() => {
    if (initialCertNumber) {
      setQuery(initialCertNumber);
      const res = DataStore.verifyCertificateByNumber(initialCertNumber);
      setResult(res || 'NOT_FOUND');
      setHasSearched(true);
    }
  }, [initialCertNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim()) return;
    setHasSearched(true);
    const res = DataStore.verifyCertificateByNumber(query);
    if (res) {
      setResult(res);
    } else {
      setResult('NOT_FOUND');
    }
  };

  const sampleCertificates = [
    'NSRIT-PC-2026-001245',
    'NSRIT-CMM-2026-003891',
    'NSRIT-PC-2025-000842',
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Bar */}
      <div className="bg-slate-900 text-white py-3 px-4 border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NSRITLogo size="sm" variant="light" />
            <div className="hidden sm:block h-6 w-px bg-slate-700" />
            <span className="hidden sm:inline text-xs font-semibold text-slate-300">
              Autonomous Credential Verification Portal
            </span>
          </div>

          <button
            onClick={onBackToHome}
            className="text-xs font-bold text-blue-400 hover:text-blue-300 flex items-center gap-1.5 transition-colors"
          >
            <span>Return to EMS Home</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-10 space-y-8">
        {/* Verification Hero Card */}
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
            <ShieldCheck className="w-4 h-4 text-blue-600" />
            <span>Public Academic Verification Repository</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-black text-slate-900 font-display tracking-tight">
            Verify NSRIT Autonomous Credentials
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            For employers, background verification agencies, embassies, and universities worldwide
            to validate certificates issued by NSRIT Examination Cell.
          </p>
        </div>

        {/* Search Box */}
        <div className="bg-white p-6 rounded-3xl shadow-lg border border-slate-200">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-5 h-5 text-slate-400 absolute left-4 top-3.5" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Certificate Serial Number (e.g. NSRIT-PC-2026-001245) or Roll No."
                className="w-full pl-12 pr-4 py-3 rounded-2xl border border-slate-300 font-mono text-xs sm:text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
              />
            </div>
            <button
              type="submit"
              className="px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm shadow-md shadow-blue-600/20 transition-all flex items-center justify-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Verify Credential</span>
            </button>
          </form>

          {/* Preset Samples */}
          <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span className="font-medium text-slate-400">Quick Test Samples:</span>
            {sampleCertificates.map((cert) => (
              <button
                key={cert}
                type="button"
                onClick={() => {
                  setQuery(cert);
                  const res = DataStore.verifyCertificateByNumber(cert);
                  setResult(res || 'NOT_FOUND');
                  setHasSearched(true);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-blue-700 font-mono text-xs border border-slate-200 font-medium transition-colors"
              >
                {cert}
              </button>
            ))}
          </div>
        </div>

        {/* Search Results */}
        {hasSearched && result && result !== 'NOT_FOUND' && (
          <div className="bg-white rounded-3xl shadow-xl border-2 border-emerald-500 overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Verification Banner */}
            <div className="bg-emerald-600 text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-white text-emerald-600 flex items-center justify-center font-bold">
                  <CheckCircle2 className="w-6 h-6 stroke-[3]" />
                </div>
                <div>
                  <h3 className="text-sm font-black uppercase tracking-wider">
                    Authentic & Verified NSRIT Credential
                  </h3>
                  <p className="text-xs text-emerald-100">
                    Validated against the Autonomous Master Examination Ledger
                  </p>
                </div>
              </div>
              <button
                onClick={() => onOpenCertificatePreview(result.certificateNumber)}
                className="px-4 py-2 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-xs flex items-center gap-1.5 shadow-xs transition-colors self-start sm:self-auto"
              >
                <Eye className="w-4 h-4" />
                <span>View Full Certificate</span>
              </button>
            </div>

            {/* Credential Dossier Grid */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-200 gap-2">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Certificate Type
                  </span>
                  <h2 className="text-lg font-bold text-slate-900 font-display">
                    {result.serviceType}
                  </h2>
                </div>
                <div className="text-left sm:text-right">
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Official Certificate Number
                  </span>
                  <span className="font-mono font-bold text-sm text-blue-700">
                    {result.certificateNumber}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 text-xs">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Candidate Name
                  </span>
                  <span className="text-sm font-bold text-slate-900 mt-0.5 block">
                    {result.studentName}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Autonomous Roll Number
                  </span>
                  <span className="font-mono font-bold text-blue-700 text-sm mt-0.5 block">
                    {result.rollNumber}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Academic Branch
                  </span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {result.branch}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Autonomous Regulation
                  </span>
                  <span className="font-bold text-slate-800 mt-0.5 block">
                    {result.regulation}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Cumulative CGPA
                  </span>
                  <span className="font-mono font-black text-slate-900 text-sm mt-0.5 block">
                    {result.cgpa.toFixed(2)} / 10.0
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Awarded Division
                  </span>
                  <span className="font-bold text-emerald-700 mt-0.5 block">
                    {result.division}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Year of Passing
                  </span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {result.yearOfPassing}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Issue Date
                  </span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {result.issueDate}
                  </span>
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                    Authorized Signatory
                  </span>
                  <span className="font-semibold text-slate-800 mt-0.5 block">
                    {result.signedBy}
                  </span>
                </div>
              </div>

              {/* Institution Footnote */}
              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-[11px] text-slate-500 gap-2">
                <div className="flex items-center gap-2">
                  <Lock className="w-3.5 h-3.5 text-emerald-600" />
                  <span>Tamper-Proof Autonomous Record • Room 104 Examination Cell</span>
                </div>
                <span>Nadimpalli Satyanarayana Raju Institute of Technology</span>
              </div>
            </div>
          </div>
        )}

        {/* Not Found Screen */}
        {hasSearched && result === 'NOT_FOUND' && (
          <div className="bg-white rounded-3xl p-8 border border-rose-200 shadow-lg text-center space-y-4 animate-in fade-in">
            <div className="w-14 h-14 rounded-full bg-rose-100 text-rose-600 mx-auto flex items-center justify-center">
              <AlertCircle className="w-8 h-8 stroke-2" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">Credential Not Found</h3>
              <p className="text-xs text-slate-500 max-w-md mx-auto mt-1">
                We could not find any active certificate matching{' '}
                <strong className="font-mono text-slate-800">"{query}"</strong>.
              </p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left text-xs max-w-lg mx-auto space-y-1.5 text-slate-600">
              <span className="font-bold text-slate-800 block">Verification Tips:</span>
              <p>• Ensure the full certificate prefix is included (e.g. <code>NSRIT-PC-2026-001245</code>).</p>
              <p>• Check if the certificate was issued under an earlier affiliated batch or autonomous regulations.</p>
              <p>• For official verification requests, email <strong>examcell@nsrit.edu.in</strong> with an attached scan.</p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
