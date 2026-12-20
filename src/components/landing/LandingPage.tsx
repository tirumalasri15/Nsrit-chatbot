import React, { useState, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  Search,
  Bot,
  CheckCircle2,
  ExternalLink,
  MapPin,
  Mail,
  Phone,
  Clock,
  FilePlus2,
  FileCheck2,
  Stamp,
  Route,
  PackageCheck,
  UserCheck,
  Building2,
  Layers,
  LogIn,
  UploadCloud,
} from 'lucide-react';
import { NSRITLogo } from '../common/NSRITLogo';
import { VerifiedCertificate } from '../../types';
import { DataStore } from '../../services/store';

interface LandingPageProps {
  onOpenLogin: () => void;
  onOpenAssistant: () => void;
  onNavigateVerify: (certNumber?: string) => void;
}

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  delayMs?: number;
  variant?: 'up' | 'image';
}

const RevealOnScroll: React.FC<RevealProps> = ({
  children,
  className = '',
  delayMs = 0,
  variant = 'up',
}) => {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -30px 0px' }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const baseClass = variant === 'image' ? 'reveal-image' : 'reveal-base';

  return (
    <div
      ref={ref}
      style={{ transitionDelay: `${delayMs}ms` }}
      className={`${baseClass} ${visible ? 'reveal-visible' : ''} ${className}`}
    >
      {children}
    </div>
  );
};

export const LandingPage: React.FC<LandingPageProps> = ({
  onOpenLogin,
  onOpenAssistant,
  onNavigateVerify,
}) => {
  const [quickCertQuery, setQuickCertQuery] = useState('');
  const [quickVerifyResult, setQuickVerifyResult] = useState<VerifiedCertificate | null | 'NOT_FOUND'>(null);

  const handleQuickVerify = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickCertQuery.trim()) return;
    const res = DataStore.verifyCertificateByNumber(quickCertQuery);
    setQuickVerifyResult(res || 'NOT_FOUND');
  };

  const purposeItems = [
    {
      title: 'Digital Applications',
      description: 'Submit examination certificate applications online.',
      icon: FilePlus2,
    },
    {
      title: 'Document Verification',
      description: 'Simplify document scrutiny and verification.',
      icon: FileCheck2,
    },
    {
      title: 'Approval Management',
      description: 'Streamline certificate approval workflows.',
      icon: Stamp,
    },
    {
      title: 'Application Tracking',
      description: 'Track application progress digitally.',
      icon: Route,
    },
    {
      title: 'Certificate Collection',
      description: 'Manage certificate dispatch and collection.',
      icon: PackageCheck,
    },
    {
      title: 'AI Assistance',
      description: 'Get assistance through the integrated EMS AI chatbot.',
      icon: Bot,
    },
  ];

  const workflowSteps = [
    { step: '01', title: 'Student Login', icon: LogIn },
    { step: '02', title: 'Select Examination Service', icon: Layers },
    { step: '03', title: 'Submit Required Documents', icon: UploadCloud },
    { step: '04', title: 'Verification and Approval', icon: FileCheck2 },
    { step: '05', title: 'Certificate Collection', icon: PackageCheck },
  ];

  const portals = [
    {
      title: 'Student Portal',
      description: 'Apply for certificates, manage documents and track applications.',
      icon: GraduationCap,
      accent: 'bg-[#3156A5]/10 text-[#3156A5]',
    },
    {
      title: 'Staff Portal',
      description: 'Review applications and verify submitted documents.',
      icon: UserCheck,
      accent: 'bg-[#1E3A5F]/10 text-[#1E3A5F]',
    },
    {
      title: 'COE Portal',
      description: 'Approve certificates, manage requests and oversee dispatch.',
      icon: ShieldCheck,
      accent: 'bg-[#16845B]/10 text-[#16845B]',
    },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col font-sans">
      {/* Top Academic Info Strip */}
      <div className="bg-[#152B47] text-white/80 py-1.5 px-4 text-[11px]">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="inline-block w-1.5 h-1.5 rounded-full bg-[#6EE7B7]" />
            <span>NSRIT Autonomous Examination Cell • Sontyam, Visakhapatnam</span>
          </div>
          <div className="hidden sm:flex items-center gap-4 text-white/70">
            <span>Counter Timings: Mon–Sat, 9:30 AM – 4:30 PM</span>
            <span>•</span>
            <a href="mailto:examcell@nsrit.edu.in" className="hover:text-white transition-colors">
              examcell@nsrit.edu.in
            </a>
          </div>
        </div>
      </div>

      {/* SECTION 1 – HERO */}
      <section
        id="hero"
        className="relative overflow-hidden text-white pt-14 pb-18 sm:pt-16 sm:pb-20 px-4 sm:px-6 lg:px-8 border-b border-[#152B47]"
        style={{
          backgroundImage: "url('/nsrit-campus-hero.png')",
          backgroundSize: 'cover',
          backgroundPosition: 'center',
          backgroundRepeat: 'no-repeat',
        }}
      >
        {/* Layered navy-blue transparent overlay matching the reference tone */}
        <div
          className="absolute inset-0 pointer-events-none"
          aria-hidden="true"
          style={{
            background:
              'linear-gradient(90deg, rgba(0, 32, 82, 0.56) 0%, rgba(0, 42, 102, 0.16) 48%, rgba(0, 34, 88, 0.28) 100%), linear-gradient(180deg, rgba(0, 46, 112, 0.28) 0%, rgba(0, 38, 96, 0.32) 55%, rgba(0, 30, 74, 0.58) 100%)',
          }}
        />

        <div className="relative z-10 max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 text-center lg:text-left">
              <div className="inline-flex flex-wrap items-center justify-center lg:justify-start gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-[11px] font-medium text-white/90 mb-5">
                <span className="text-[#F6C453] font-semibold">Autonomous</span>
                <span>•</span>
                <span>NAAC &apos;A&apos; Grade</span>
                <span>•</span>
                <span>Affiliated to JNTU-GV</span>
                <span>•</span>
                <span>ISO 9001:2015</span>
              </div>

              <h1 className="text-3xl sm:text-4xl lg:text-[44px] font-bold tracking-tight text-white leading-tight">
                Apply for Certificates Online
              </h1>

              <p className="mt-3 text-base sm:text-lg font-medium text-[#F6C453]">
                Your Digital Gateway to Examination Services
              </p>

              <p className="mt-3 text-sm sm:text-[15px] text-white/85 leading-relaxed max-w-xl mx-auto lg:mx-0">
                NSRIT Examination Management System provides a convenient digital platform for
                students and authorized college personnel to manage examination-related certificate
                applications, document verification, approvals and certificate collection.
              </p>

              <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3">
                <button
                  type="button"
                  onClick={onOpenLogin}
                  className="px-5 py-2.5 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-sm flex items-center gap-2 transition-colors shadow-xs"
                >
                  <GraduationCap className="w-4 h-4 text-[#F6C453]" />
                  <span>Portal Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={() => onNavigateVerify()}
                  className="px-5 py-2.5 rounded-lg bg-white/12 hover:bg-white/20 text-white font-semibold text-sm border border-white/25 flex items-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4 text-[#6EE7B7]" />
                  <span>Verify Certificate</span>
                </button>

                <button
                  type="button"
                  onClick={onOpenAssistant}
                  className="px-4 py-2.5 rounded-lg bg-transparent hover:bg-white/10 text-white font-medium text-sm border border-white/20 flex items-center gap-2 transition-colors"
                >
                  <Bot className="w-4 h-4 text-[#F6C453]" />
                  <span>EMS Assistant</span>
                </button>
              </div>
            </div>

            {/* Public Certificate Verification Card */}
            <div className="lg:col-span-5 bg-white text-[#1F2937] rounded-xl p-5 sm:p-6 shadow-xl border border-[#E5EAF1]">
              <div className="flex items-center gap-2.5 mb-2">
                <div className="w-9 h-9 rounded-lg bg-[#16845B]/10 text-[#16845B] flex items-center justify-center shrink-0">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-bold text-[#1E3A5F]">Verify a Certificate</h2>
                  <p className="text-[11px] text-[#64748B]">
                    Public verification for issued NSRIT credentials
                  </p>
                </div>
              </div>

              <form onSubmit={handleQuickVerify} className="flex flex-col sm:flex-row gap-2 mt-4">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                  <input
                    type="text"
                    value={quickCertQuery}
                    onChange={(e) => setQuickCertQuery(e.target.value)}
                    placeholder="Enter Certificate Serial Number"
                    className="w-full pl-9 pr-3 py-2 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs font-mono text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                  />
                </div>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white font-semibold text-xs transition-colors shrink-0"
                >
                  Verify
                </button>
              </form>

              <p className="mt-3 text-[11px] text-[#64748B] leading-relaxed">
                Employers, universities, and verification agencies can validate certificate
                authenticity using the official serial number printed on the credential.
              </p>

              {quickVerifyResult && quickVerifyResult !== 'NOT_FOUND' && (
                <div className="mt-4 p-3.5 rounded-lg bg-[#16845B]/8 border border-[#16845B]/25 text-xs text-[#126B4A]">
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-semibold flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-[#16845B]" />
                      Verified Credential
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigateVerify(quickVerifyResult.certificateNumber)}
                      className="text-[11px] font-semibold text-[#3156A5] hover:underline flex items-center gap-1"
                    >
                      View <ExternalLink className="w-3 h-3" />
                    </button>
                  </div>
                  <p className="text-[11px]">
                    Serial <strong className="font-mono">{quickVerifyResult.certificateNumber}</strong> is an authentic NSRIT credential.
                  </p>
                </div>
              )}

              {quickVerifyResult === 'NOT_FOUND' && (
                <div className="mt-4 p-3 rounded-lg bg-[#DC5454]/8 border border-[#DC5454]/25 text-xs text-[#B83B3B]">
                  No certificate matched &ldquo;{quickCertQuery}&rdquo;. Please verify the serial
                  number or contact the Examination Cell.
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 2 – ABOUT NSRIT EMS */}
      <section id="about" className="bg-white border-b border-[#E5EAF1] py-16 sm:py-20 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <RevealOnScroll className="lg:col-span-6 space-y-5">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#3156A5]">
              About the Platform
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] tracking-tight leading-snug">
              About NSRIT Examination Management System
            </h2>
            <div className="space-y-4 text-sm sm:text-[15px] text-[#475569] leading-relaxed">
              <p>
                NSRIT EMS is a digital examination management platform designed to simplify and
                streamline examination-related services at NSRIT.
              </p>
              <p>
                The platform connects students, college staff and the Controller of Examinations
                through a unified system for managing certificate applications, document
                verification, approval workflows and certificate dispatch.
              </p>
            </div>

            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={onOpenLogin}
                className="px-4 py-2.5 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors"
              >
                <span>Access Your Portal</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
              <a
                href="#how-it-works"
                className="px-4 py-2.5 rounded-lg bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-[#1E3A5F] text-xs font-semibold transition-colors"
              >
                See How It Works
              </a>
            </div>
          </RevealOnScroll>

          <RevealOnScroll variant="image" delayMs={120} className="lg:col-span-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5EAF1] shadow-md bg-[#F5F7FB]">
              <div className="aspect-[16/10] w-full overflow-hidden">
                <img
                  src="/nsrit-campus-hero.png"
                  alt="Nadimpalli Satyanarayana Raju Institute of Technology Campus"
                  className="w-full h-full object-cover object-center transition-transform duration-700 hover:scale-[1.03]"
                />
              </div>
              <div className="px-5 py-3.5 bg-white border-t border-[#E5EAF1] flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-[#1E3A5F]/8 text-[#1E3A5F] flex items-center justify-center shrink-0">
                  <Building2 className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-[#1E3A5F] truncate">
                    Nadimpalli Satyanarayana Raju Institute of Technology
                  </p>
                  <p className="text-[11px] text-[#64748B] truncate">
                    Autonomous Institution • Sontyam, Visakhapatnam
                  </p>
                </div>
              </div>
            </div>
          </RevealOnScroll>
        </div>
      </section>

      {/* STATISTICS SECTION */}
      <section aria-label="NSRIT EMS Statistics" className="w-full bg-white border-b border-[#E5EAF1]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-7">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-y-6 lg:gap-y-0">
            <div className="px-4 text-center border-r border-[#E5EAF1]">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1556A8]">
                13+
              </div>
              <p className="mt-1 text-xs font-medium text-[#64748B]">
                Online Examination Services
              </p>
            </div>

            <div className="px-4 text-center lg:border-r border-[#E5EAF1]">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1556A8]">
                3 – 5 Days
              </div>
              <p className="mt-1 text-xs font-medium text-[#64748B]">
                Revaluation Turnaround
              </p>
            </div>

            <div className="px-4 text-center border-r border-[#E5EAF1]">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#15965B]">
                100%
              </div>
              <p className="mt-1 text-xs font-medium text-[#64748B]">
                Certificate Services
              </p>
            </div>

            <div className="px-4 text-center">
              <div className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1556A8]">
                24/7
              </div>
              <p className="mt-1 text-xs font-medium text-[#64748B]">
                EEE Assistance Support
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3 – PURPOSE OF THE PLATFORM */}
      <section id="purpose" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#3156A5]">
            Platform Purpose
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] tracking-tight mt-1.5">
            Making Examination Services Simpler
          </h2>
          <p className="text-sm text-[#64748B] mt-2">
            Designed to bring clarity, accountability, and convenience to every examination workflow.
          </p>
        </RevealOnScroll>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {purposeItems.map((item, idx) => {
            const Icon = item.icon;
            return (
              <RevealOnScroll key={item.title} delayMs={idx * 65}>
                <div className="h-full bg-white rounded-xl border border-[#E5EAF1] p-6 shadow-[0_1px_2px_rgba(30,58,95,0.04)] hover:border-[#3156A5]/35 hover:shadow-[0_6px_16px_rgba(30,58,95,0.06)] hover:-translate-y-0.5 transition-all duration-300">
                  <div className="w-11 h-11 rounded-lg bg-[#3156A5]/10 text-[#3156A5] flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-sm font-bold text-[#1E3A5F]">{item.title}</h3>
                  <p className="text-xs sm:text-[13px] text-[#64748B] mt-1.5 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* SECTION 4 – HOW THE SYSTEM WORKS */}
      <section
        id="how-it-works"
        className="bg-white border-y border-[#E5EAF1] py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
      >
        <div className="max-w-7xl mx-auto">
          <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12">
            <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#3156A5]">
              Process Overview
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] tracking-tight mt-1.5">
              How NSRIT EMS Works
            </h2>
            <p className="text-sm text-[#64748B] mt-2">
              A straightforward five-step digital journey from request submission to collection.
            </p>
          </RevealOnScroll>

          {/* Desktop Horizontal Timeline / Mobile Vertical Timeline */}
          <div className="relative">
            {/* Horizontal connector (desktop) */}
            <div
              className="hidden lg:block absolute top-8 left-[10%] right-[10%] h-px bg-[#E5EAF1]"
              aria-hidden="true"
            />
            {/* Vertical connector (mobile) */}
            <div
              className="lg:hidden absolute top-6 bottom-6 left-6 w-px bg-[#E5EAF1]"
              aria-hidden="true"
            />

            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 lg:gap-4">
              {workflowSteps.map((s, idx) => {
                const Icon = s.icon;
                return (
                  <RevealOnScroll key={s.step} delayMs={idx * 80}>
                    <div className="relative flex lg:flex-col items-start lg:items-center gap-4 lg:gap-3 lg:text-center">
                      <div className="relative z-10 w-12 h-12 lg:w-16 lg:h-16 rounded-full bg-white border-2 border-[#3156A5] text-[#1E3A5F] flex items-center justify-center shadow-xs shrink-0">
                        <Icon className="w-5 h-5 lg:w-6 lg:h-6 text-[#3156A5]" />
                      </div>
                      <div className="pt-0.5 lg:pt-1">
                        <span className="text-[10px] font-bold font-mono uppercase tracking-wider text-[#3156A5] block">
                          Step {s.step}
                        </span>
                        <h3 className="text-sm font-semibold text-[#1E3A5F] mt-0.5 leading-snug">
                          {s.title}
                        </h3>
                      </div>
                    </div>
                  </RevealOnScroll>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 5 – ROLE-BASED ACCESS */}
      <section id="portals" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full">
        <RevealOnScroll className="text-center max-w-2xl mx-auto mb-12">
          <span className="inline-block text-xs font-semibold uppercase tracking-wider text-[#3156A5]">
            Role-Based Access
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-[#1E3A5F] tracking-tight mt-1.5">
            One Platform, Three Dedicated Portals
          </h2>
          <p className="text-sm text-[#64748B] mt-2">
            Each role receives a tailored workspace designed for its examination responsibilities.
          </p>
        </RevealOnScroll>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {portals.map((portal, idx) => {
            const Icon = portal.icon;
            return (
              <RevealOnScroll key={portal.title} delayMs={idx * 90}>
                <div className="h-full bg-white rounded-xl border border-[#E5EAF1] p-6 sm:p-7 shadow-[0_1px_2px_rgba(30,58,95,0.04)] hover:border-[#3156A5]/35 hover:shadow-[0_8px_20px_rgba(30,58,95,0.07)] hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between">
                  <div>
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 ${portal.accent}`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="text-base font-bold text-[#1E3A5F]">{portal.title}</h3>
                    <p className="text-xs sm:text-[13px] text-[#64748B] mt-2 leading-relaxed">
                      {portal.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="mt-6 pt-4 border-t border-[#E5EAF1] w-full flex items-center justify-between text-xs font-semibold text-[#3156A5] hover:text-[#1E3A5F] transition-colors"
                  >
                    <span>Sign In</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </RevealOnScroll>
            );
          })}
        </div>
      </section>

      {/* SECTION 6 – FOOTER */}
      <footer className="mt-auto bg-[#1E3A5F] text-white/80 border-t border-[#152B47]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Institution Info */}
            <div className="space-y-3">
              <NSRITLogo size="md" variant="light" />
              <p className="text-xs text-white/75 leading-relaxed">
                Nadimpalli Satyanarayana Raju Institute of Technology (NSRIT) — Autonomous
                engineering institution affiliated to JNTU-GV, Vizianagaram.
              </p>
              <div className="text-[11px] text-white/60 space-y-0.5">
                <p>• Autonomous Institution</p>
                <p>• Approved by AICTE, New Delhi</p>
                <p>• Accredited by NAAC with &apos;A&apos; Grade</p>
              </div>
            </div>

            {/* Platform Navigation */}
            <div>
              <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">
                Platform
              </h4>
              <ul className="text-xs space-y-2 text-white/75">
                <li>
                  <a href="#about" className="hover:text-white transition-colors">
                    About NSRIT EMS
                  </a>
                </li>
                <li>
                  <a href="#purpose" className="hover:text-white transition-colors">
                    Platform Purpose
                  </a>
                </li>
                <li>
                  <a href="#how-it-works" className="hover:text-white transition-colors">
                    How It Works
                  </a>
                </li>
                <li>
                  <a href="#portals" className="hover:text-white transition-colors">
                    Dedicated Portals
                  </a>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigateVerify()}
                    className="hover:text-white transition-colors"
                  >
                    Certificate Verification
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={onOpenLogin}
                    className="hover:text-white transition-colors"
                  >
                    Student Login
                  </button>
                </li>
                <li>
                  <Link to="/login/staff" className="hover:text-white transition-colors">
                    Staff Sign-in
                  </Link>
                </li>
                <li>
                  <Link to="/login/coe" className="hover:text-white transition-colors">
                    CoE Sign-in
                  </Link>
                </li>
                <li>
                  <Link to="/guide" className="hover:text-white transition-colors">
                    Service Guide &amp; Fees
                  </Link>
                </li>
              </ul>
            </div>

            {/* Examination Cell Office */}
            <div>
              <h4 className="text-xs font-semibold text-white uppercase tracking-wider mb-3">
                Examination Cell Office
              </h4>
              <div className="text-xs text-white/75 space-y-2.5">
                <div className="flex items-start gap-2">
                  <MapPin className="w-4 h-4 text-white/55 shrink-0 mt-0.5" />
                  <span>
                    Room 104, Administrative Block, NSRIT Campus, Sontyam, Anandapuram Mandal,
                    Visakhapatnam, AP - 531173
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Mail className="w-4 h-4 text-white/55 shrink-0" />
                  <a href="mailto:examcell@nsrit.edu.in" className="hover:text-white transition-colors">
                    examcell@nsrit.edu.in
                  </a>
                </div>
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-white/55 shrink-0" />
                  <span>+91 891 2822000 (Ext 104)</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-white/55 shrink-0" />
                  <span>Mon–Sat: 9:30 AM – 4:30 PM</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-8 pt-6 border-t border-white/15 text-center sm:flex sm:justify-between text-[11px] text-white/60">
            <p>© {new Date().getFullYear()} NSRIT Examination Cell. All rights reserved.</p>
            <p className="mt-2 sm:mt-0">
              Nadimpalli Satyanarayana Raju Institute of Technology
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
};
