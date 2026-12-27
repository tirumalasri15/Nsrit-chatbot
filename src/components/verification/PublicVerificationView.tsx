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
import { apiClient } from '../../services/apiClient';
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
  const [isSearching, setIsSearching] = useState(false);

  const runVerification = async (serial: string) => {
    const clean = serial.trim();
    if (!clean) return;
    setIsSearching(true);
    setHasSearched(true);
    const res = await apiClient.verifyCertificatePublic(clean);
    setResult(res || 'NOT_FOUND');
    setIsSearching(false);
  };

  useEffect(() => {
    if (initialCertNumber) {
      setQuery(initialCertNumber);
      runVerification(initialCertNumber);
    }
  }, [initialCertNumber]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    runVerification(query);
  };

  const sampleCertificates: string[] = [];

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col font-sans">
      {/* Top Bar */}
      <div className="bg-[#1E3A5F] text-white py-3 px-4 border-b border-[#152B47]">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <NSRITLogo size="sm" variant="light" />
            <div className="hidden sm:block h-5 w-px bg-white/20" />
            <span className="hidden sm:inline text-xs font-medium text-white/80">
              Autonomous Credential Verification Portal
            </span>
          </div>

          <button
            type="button"
            onClick={onBackToHome}
            className="text-xs font-semibold text-white/90 hover:text-white flex items-center gap-1.5 transition-colors"
          >
            <span>Return to EMS</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Main Container */}
      <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-10 space-y-6">
        {/* Verification Hero Card */}
        <div className="text-center max-w-2xl mx-auto space-y-2.5">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#3156A5]/10 text-[#3156A5] text-xs font-semibold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Public Academic Verification Repository</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] tracking-tight">
            Verify NSRIT Autonomous Credentials
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B]">
            For employers, background verification agencies, embassies, and universities
            to validate certificates issued by the NSRIT Examination Cell.
          </p>
        </div>

        {/* Search Box */}
        <div className="bg-white p-6 rounded-xl shadow-[0_1px_2px_rgba(30,58,95,0.04)] border border-[#E5EAF1]">
          <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-3" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Enter Certificate Serial Number (e.g. NSRIT-PC-2026-001245)"
                className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white font-mono text-xs sm:text-sm text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
              />
            </div>
            <button
              type="submit"
              disabled={isSearching}
              className="px-5 py-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] disabled:opacity-50 text-white font-semibold text-xs sm:text-sm transition-colors flex items-center justify-center gap-2 shrink-0"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isSearching ? 'Verifying...' : 'Verify Credential'}</span>
            </button>
          </form>

          {sampleCertificates.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
              {sampleCertificates.map((cert) => (
                <button
                  key={cert}
                  type="button"
                  onClick={() => {
                    setQuery(cert);
                    runVerification(cert);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-blue-700 font-mono text-xs border border-slate-200 font-medium transition-colors"
                >
                  {cert}
                </button>
              ))}
            </div>
          )}
          <p className="mt-3 text-[11px] text-[#64748B]">
            Verification queries the live NSRIT Examination Cell credential registry.
          </p>
        </div>

        {/* Search Results */}
        {hasSearched && result && result !== 'NOT_FOUND' && (
          <div className="bg-white rounded-xl shadow-md border border-[#16845B]/40 overflow-hidden">
            {/* Verification Banner */}
            <div className="bg-[#16845B] text-white px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
