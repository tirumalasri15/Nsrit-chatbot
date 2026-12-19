import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  Award,
  FileCheck,
  ShieldCheck,
  Clock,
  ArrowRight,
  Search,
  Sparkles,
  Bot,
  HelpCircle,
  CheckCircle2,
  FileSpreadsheet,
  ScrollText,
  Compass,
  BadgeCheck,
  ExternalLink,
  MapPin,
  Mail,
  Phone,
  Building,
  X,
  Calendar,
  FileText,
} from 'lucide-react';
import { NSRITLogo } from '../common/NSRITLogo';
import { NSRIT_SERVICES, NSRIT_NOTICES } from '../../data/servicesData';
import { VerifiedCertificate, NoticeItem } from '../../types';
import { DataStore } from '../../services/store';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenAssistant: () => void;
  onNavigateVerify: (certNumber?: string) => void;
  onNavigateServiceGuide: (serviceId?: string) => void;
  notices?: NoticeItem[];
}

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenLogin,
  onOpenAssistant,
  onNavigateVerify,
  onNavigateServiceGuide,
  notices: propNotices,
}) => {
  const [quickCertQuery, setQuickCertQuery] = useState('');
  const [quickVerifyResult, setQuickVerifyResult] = useState<VerifiedCertificate | null | 'NOT_FOUND'>(null);
  const [selectedNotice, setSelectedNotice] = useState<NoticeItem | null>(null);

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCertQuery.trim()) return;
    const res = DataStore.verifyCertificateByNumber(quickCertQuery);
    if (res) {
      setQuickVerifyResult(res);
    } else {
      setQuickVerifyResult('NOT_FOUND');
    }
  };

  const sampleCertificates = [
    'NSRIT-PC-2026-001245',
    'NSRIT-CMM-2026-003891',
    'NSRIT-PC-2025-000842',
  ];

  const featuredServices = NSRIT_SERVICES.slice(0, 6);

  const notices = propNotices && propNotices.length > 0 ? propNotices : NSRIT_NOTICES;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* Top Academic Banner */}
      <div className="bg-slate-900 text-slate-300 py-1.5 px-4 text-[11px] border-b border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-2 h-2 rounded-full bg-emerald-400" />
            <span>NSRIT Autonomous Examination Cell • Sontyam, Visakhapatnam</span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-slate-400">
            <span>Counter Timings: Mon-Sat 9:30 AM - 4:30 PM</span>
            <span>•</span>
            <a href="mailto:examcell@nsrit.edu.in" className="hover:text-white transition-colors">
              examcell@nsrit.edu.in
            </a>
          </div>
        </div>
      </div>

      {/* Hero Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-blue-950 to-slate-900 text-white pt-12 pb-20 px-4 sm:px-6 lg:px-8 border-b border-blue-900/40">
        {/* Subtle geometric pattern overlay */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#38bdf8_1px,transparent_1px)] [background-size:16px_16px] pointer-events-none" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center max-w-3xl mx-auto">
            {/* Accreditation Badges */}
            <div className="inline-flex flex-wrap items-center justify-center gap-2 px-3.5 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 text-xs font-semibold text-blue-200 mb-6 shadow-xs">
              <span className="text-amber-400">★ Autonomous</span>
              <span>•</span>
              <span>NAAC 'A' Grade</span>
              <span>•</span>
              <span>Affiliated to JNTU-GV</span>
              <span>•</span>
              <span>ISO 9001:2015</span>
            </div>

            <h1 className="text-3xl sm:text-5xl font-black font-display tracking-tight text-white leading-tight sm:leading-tight">
              Examination Management System
            </h1>

            <p className="mt-4 text-base sm:text-lg text-slate-300 font-normal leading-relaxed max-w-2xl mx-auto">
              Secure, transparent, and streamlined digital portal for students and alumni of{' '}
              <span className="text-white font-semibold">
                Nadimpalli Satyanarayana Raju Institute of Technology
              </span>{' '}
              to apply for certificates, marks memos, and transcripts.
            </p>

            {/* Action Buttons */}
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <button
                onClick={onOpenLogin}
                className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-600/30 flex items-center gap-2 transition-all active:scale-95"
              >
                <GraduationCap className="w-5 h-5 text-amber-300" />
                <span>Student Portal Login</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                onClick={() => onNavigateVerify()}
                className="px-6 py-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-sm border border-white/20 flex items-center gap-2 backdrop-blur-xs transition-all active:scale-95"
              >
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>Verify a Certificate</span>
              </button>

              <button
                onClick={onOpenAssistant}
                className="px-5 py-3 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-amber-300 font-bold text-sm border border-slate-700 flex items-center gap-2 transition-all active:scale-95"
              >
                <Bot className="w-4 h-4" />
                <span>Ask EMS Assistant</span>
              </button>
            </div>
          </div>

          {/* Quick Certificate Verification Search Widget */}
          <div className="mt-14 max-w-2xl mx-auto bg-white text-slate-900 rounded-2xl p-4 sm:p-5 shadow-2xl border border-slate-200">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-emerald-600" />
                <h2 className="text-sm font-bold text-slate-800">
                  Instant Public Credential Verification
                </h2>
              </div>
              <span className="text-[11px] font-semibold text-slate-400">
                For Employers & Embassies
              </span>
            </div>

            <form onSubmit={handleQuickVerify} className="flex gap-2">
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="text"
                  value={quickCertQuery}
                  onChange={(e) => setQuickCertQuery(e.target.value)}
                  placeholder="Enter Certificate No. (e.g. NSRIT-PC-2026-001245)"
                  className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-300 text-xs font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                />
              </div>
              <button
                type="submit"
                className="px-4 py-2.5 rounded-xl bg-blue-900 hover:bg-blue-950 text-white font-bold text-xs shadow-xs transition-colors shrink-0"
              >
                Verify Now
              </button>
            </form>

            {/* Sample Chips */}
            <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-slate-500 overflow-x-auto pb-1">
              <span className="shrink-0 text-slate-400">Try sample:</span>
              {sampleCertificates.map((cert) => (
                <button
                  key={cert}
                  type="button"
                  onClick={() => {
                    setQuickCertQuery(cert);
                    const res = DataStore.verifyCertificateByNumber(cert);
                    setQuickVerifyResult(res || 'NOT_FOUND');
                  }}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-blue-50 text-blue-700 font-mono text-[10px] border border-slate-200 shrink-0"
                >
                  {cert}
                </button>
              ))}
            </div>

            {/* Quick Result Preview */}
            {quickVerifyResult && quickVerifyResult !== 'NOT_FOUND' && (
              <div className="mt-3 p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 animate-in fade-in duration-150">
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold flex items-center gap-1.5 text-emerald-800">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    AUTHENTIC NSRIT CREDENTIAL
                  </span>
                  <button
                    onClick={() => onNavigateVerify(quickVerifyResult.certificateNumber)}
                    className="text-[11px] font-semibold text-blue-700 hover:underline flex items-center gap-1"
                  >
                    View Official Dossier
                    <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
                <p className="text-[11px] text-emerald-800">
                  Issued to <strong className="font-bold">{quickVerifyResult.studentName}</strong> (
                  {quickVerifyResult.rollNumber}) • {quickVerifyResult.serviceType}
                </p>
              </div>
            )}

            {quickVerifyResult === 'NOT_FOUND' && (
              <div className="mt-3 p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700">
                No certificate found matching "{quickCertQuery}". Please check the serial number or
                contact Room 104 Examination Cell.
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Key Metrics Strip */}
      <section className="bg-white border-b border-slate-200 py-6 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
          <div>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 font-display">13+</div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              Online Examination Services
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-blue-600 font-display">
              3 - 5 Days
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">Average PC Turnaround</div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 font-display">
              100%
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              QR Verified Credentials
            </div>
          </div>
          <div>
            <div className="text-2xl sm:text-3xl font-black text-indigo-600 font-display">
              24/7
            </div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">
              AI Student Assistance
            </div>
          </div>
        </div>
      </section>

      {/* 5-Step How It Works Workflow */}
      <section className="py-14 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
            End-to-End Digital Process
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1 font-display">
            How NSRIT Examination Services Work
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-2">
            No physical lines or manual slips. Follow each step digitally from application to
            collection.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
          {[
            {
              step: '01',
              title: 'Student Login',
              desc: 'Sign in with your 10-digit roll number to access your pre-verified academic profile.',
              icon: GraduationCap,
            },
            {
              step: '02',
              title: 'Select Service',
              desc: 'Choose from 13 services (PC, CMM, Transcripts, etc.) and upload scanned memos.',
              icon: FileCheck,
            },
            {
              step: '03',
              title: 'Document Scrutiny',
              desc: 'Exam Cell officers verify credits and memos against the autonomous master ledger.',
              icon: ShieldCheck,
            },
            {
              step: '04',
              title: 'Certificate Printing',
              desc: 'Security parchment paper printing, hologram affixing, and Controller sign-off.',
              icon: Award,
            },
            {
              step: '05',
              title: 'Collect or Courier',
              desc: 'Collect in person from Room 104 counter or receive via tracked Speed Post.',
              icon: Clock,
            },
          ].map((s, idx) => {
            const Icon = s.icon;
            return (
              <div
                key={idx}
                className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs relative group hover:shadow-md transition-shadow"
              >
                <div className="text-[11px] font-black text-blue-600 font-mono tracking-wider mb-3">
                  STEP {s.step}
                </div>
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-700 flex items-center justify-center mb-3 group-hover:scale-110 transition-transform">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 mb-1">{s.title}</h3>
                <p className="text-xs text-slate-500 leading-relaxed">{s.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Featured Services Catalog Grid */}
      <section className="py-12 bg-white border-y border-slate-200 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
            <div>
              <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
                Examination Services Catalog
              </span>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1 font-display">
                Key Examination & Credential Services
              </h2>
            </div>
            <button
              onClick={() => onNavigateServiceGuide()}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-800"
            >
              <span>View All 13 Services</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredServices.map((svc) => (
              <div
                key={svc.id}
                className="p-6 rounded-2xl bg-slate-50/60 border border-slate-200/80 hover:bg-white hover:border-blue-200 hover:shadow-lg transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-blue-100 text-blue-800">
                      {svc.code}
                    </span>
                    <span className="text-xs font-semibold text-slate-500">
                      ₹{svc.fee} • {svc.estimatedTime}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                    {svc.name}
                  </h3>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {svc.description}
                  </p>
                  <div className="mt-4 pt-3 border-t border-slate-200/60">
                    <span className="text-[11px] font-bold text-slate-700 block mb-1">
                      Required Documents:
                    </span>
                    <ul className="text-[11px] text-slate-500 space-y-1">
                      {svc.requiredDocuments.slice(0, 2).map((doc, dIdx) => (
                        <li key={dIdx} className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600 shrink-0" />
                          <span className="truncate">{doc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="mt-5 pt-3 flex items-center justify-between">
                  <button
                    onClick={() => onNavigateServiceGuide(svc.id)}
                    className="text-xs font-semibold text-slate-600 hover:text-blue-600 transition-colors"
                  >
                    View Guidelines
                  </button>
                  <button
                    onClick={onOpenLogin}
                    className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-colors flex items-center gap-1"
                  >
                    <span>Apply</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Latest Examination Cell Notices & Circulars */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600">
              Official Examination Circulars
            </span>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 tracking-tight font-display">
              Latest Notices & Announcements
            </h2>
          </div>
          <span className="text-xs font-semibold text-slate-400">Updated Daily</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {notices.map((n, i) => (
            <button
              type="button"
              key={n.id || i}
              onClick={() => setSelectedNotice(n)}
              className="p-4 rounded-xl bg-white border border-slate-200 hover:border-blue-300 hover:shadow-xs transition-all flex items-start gap-3 text-left w-full group"
            >
              <div className="px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-100 text-center shrink-0">
                <span className="text-[10px] font-bold text-blue-700 block uppercase">
                  {n.date.split(' ')[1]}
                </span>
                <span className="text-sm font-black text-slate-900 leading-none">
                  {n.date.split(' ')[0]}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                    {n.tag}
                  </span>
                  {n.isImportant && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-amber-100 text-amber-800">
                      Important
                    </span>
                  )}
                  {n.regulation && (
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-semibold bg-blue-50 text-blue-700">
                      {n.regulation.split(' ')[0]}
                    </span>
                  )}
                </div>
                <h4 className="text-xs font-bold text-slate-800 group-hover:text-blue-600 transition-colors">
                  {n.title}
                </h4>
                <p className="text-[11px] text-slate-500 mt-1 line-clamp-2">{n.description}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Circular Detail Modal */}
      {selectedNotice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-2xl shadow-2xl border border-slate-200">
            <div className="sticky top-0 bg-slate-900 text-white px-6 py-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 text-[11px] text-blue-200 mb-1">
                  <Calendar className="w-3.5 h-3.5" />
                  <span>{selectedNotice.date}</span>
                  <span>•</span>
                  <span className="font-semibold text-amber-300">{selectedNotice.tag}</span>
                  {selectedNotice.academicYear && (
                    <>
                      <span>•</span>
                      <span>{selectedNotice.academicYear}</span>
                    </>
                  )}
                </div>
                <h3 className="text-sm sm:text-base font-bold leading-snug">
                  {selectedNotice.title}
                </h3>
              </div>
              <button
                onClick={() => setSelectedNotice(null)}
                className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-white/10"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs text-slate-700">
              {(selectedNotice.issuedBy || selectedNotice.regulation || selectedNotice.batch) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  {selectedNotice.issuedBy && (
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Issued By</span>
                      <span className="font-semibold text-slate-800">{selectedNotice.issuedBy}</span>
                    </div>
                  )}
                  {selectedNotice.regulation && (
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Regulation</span>
                      <span className="font-semibold text-slate-800">{selectedNotice.regulation}</span>
                    </div>
                  )}
                  {selectedNotice.batch && (
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Target Batch</span>
                      <span className="font-semibold text-slate-800">{selectedNotice.batch}</span>
                    </div>
                  )}
                </div>
              )}

              <p className="leading-relaxed text-slate-700">{selectedNotice.description}</p>

              {selectedNotice.examSchedule && (
                <div className="p-3 rounded-xl bg-blue-50 border border-blue-100 text-blue-900">
                  <strong className="block text-[11px] uppercase tracking-wider text-blue-700 mb-0.5">
                    Tentative Exam Schedule
                  </strong>
                  <span>{selectedNotice.examSchedule}</span>
                </div>
              )}

              {selectedNotice.examFeeSummary && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 font-semibold">
                  Examination Fee: {selectedNotice.examFeeSummary}
                </div>
              )}

              {selectedNotice.feeStructure && selectedNotice.feeStructure.length > 0 && (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-slate-100 text-[11px] font-bold text-slate-700 uppercase">
                      <tr>
                        <th className="px-3 py-2">Exam Registration</th>
                        <th className="px-3 py-2">Last Date</th>
                        <th className="px-3 py-2">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {selectedNotice.feeStructure.map((row, idx) => (
                        <tr key={idx}>
                          <td className="px-3 py-2 font-medium text-slate-800">{row.label}</td>
                          <td className="px-3 py-2 text-slate-700">{row.lastDate}</td>
                          <td className="px-3 py-2 font-bold text-slate-900">{row.amount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {selectedNotice.medicalEmergencyFine && (
                <p className="text-[11px] italic text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {selectedNotice.medicalEmergencyFine}
                </p>
              )}

              {selectedNotice.instructions && selectedNotice.instructions.length > 0 && (
                <div>
                  <h4 className="font-bold text-slate-900 mb-1.5 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    Instructions to the Students
                  </h4>
                  <ol className="list-decimal list-inside space-y-1 text-slate-700">
                    {selectedNotice.instructions.map((inst, idx) => (
                      <li key={idx}>{inst}</li>
                    ))}
                  </ol>
                </div>
              )}

              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  onClick={() => {
                    setSelectedNotice(null);
                    onOpenAssistant();
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Bot className="w-4 h-4" />
                  Ask EMS Assistant about this Circular
                </button>
                <button
                  onClick={() => setSelectedNotice(null)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Institutional Footer */}
      <footer className="mt-auto bg-slate-900 text-slate-300 border-t border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            {/* Col 1: Institute Info */}
            <div className="space-y-3">
              <NSRITLogo size="md" variant="light" />
              <p className="text-xs text-slate-400 leading-relaxed mt-2">
                Nadimpalli Satyanarayana Raju Institute of Technology (NSRIT) is an autonomous
                engineering institution dedicated to academic excellence, innovative research, and
                student empowerment.
              </p>
              <div className="text-[11px] text-slate-500 space-y-0.5">
                <p>• Autonomous Institution</p>
                <p>• Affiliated to JNTU-GV, Vizianagaram</p>
                <p>• Approved by AICTE, New Delhi</p>
                <p>• Accredited by NAAC with 'A' Grade</p>
              </div>
            </div>

            {/* Col 2: Quick Links */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 font-display">
                Examination Services
              </h4>
              <ul className="text-xs space-y-2 text-slate-400">
                <li>
                  <button onClick={() => onNavigateServiceGuide('pc')} className="hover:text-white">
                    Provisional Certificate (PC)
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigateServiceGuide('cmm')} className="hover:text-white">
                    Consolidated Marks Memo (CMM)
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigateServiceGuide('transcript')} className="hover:text-white">
                    Official Transcripts (WES)
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigateServiceGuide('migration')} className="hover:text-white">
                    Migration Certificate
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigateServiceGuide('duplicate_pc')} className="hover:text-white">
                    Duplicate Certificates
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 3: Student Assistance */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 font-display">
                Student Portals & Help
              </h4>
              <ul className="text-xs space-y-2 text-slate-400">
                <li>
                  <button onClick={onOpenLogin} className="hover:text-white">
                    Student Login
                  </button>
                </li>
                <li>
                  <Link to="/login/staff" className="hover:text-white">
                    Staff Sign-in
                  </Link>
                </li>
                <li>
                  <Link to="/login/coe" className="hover:text-white">
                    CoE Sign-in
                  </Link>
                </li>
                <li>
                  <button onClick={() => onNavigateVerify()} className="hover:text-white">
                    Public Certificate Verification
                  </button>
                </li>
                <li>
                  <button onClick={onOpenAssistant} className="hover:text-white flex items-center gap-1">
                    <Bot className="w-3.5 h-3.5 text-amber-400" />
                    EMS AI Assistant
                  </button>
                </li>
                <li>
                  <button onClick={() => onNavigateServiceGuide()} className="hover:text-white">
                    Fee Structures & Guidelines
                  </button>
                </li>
              </ul>
            </div>

            {/* Col 4: Contact & Office */}
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider mb-3 font-display">
                Examination Cell Office
              </h4>
              <div className="text-xs text-slate-400 space-y-2.5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
                  <span>
                    Room 104, Administrative Block, NSRIT Campus, Sontyam, Anandapuram Mandal,
                    Visakhapatnam, AP - 531173
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-slate-500 shrink-0" />
                  <a href="mailto:examcell@nsrit.edu.in" className="hover:text-white">
                    examcell@nsrit.edu.in
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>+91 891 2822000 (Ext 104)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-500 shrink-0" />
                  <span>Mon - Sat: 9:30 AM - 4:30 PM</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 text-center sm:flex sm:justify-between text-[11px] text-slate-500">
            <p>© {new Date().getFullYear()} NSRIT Examination Cell. All rights reserved.</p>
            <p className="mt-2 sm:mt-0">
              Nadimpalli Satyanarayana Raju Institute of Technology • Autonomous ERP
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
