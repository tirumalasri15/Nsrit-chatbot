import React, { useState } from 'react';
import {
  X,
  GraduationCap,
  ShieldCheck,
  UserCheck,
  ArrowRight,
  User,
  KeyRound,
  AlertCircle,
  Building2,
  Bot,
  CheckCircle2,
  FileCheck2,
} from 'lucide-react';
import { NSRITLogo } from '../common/NSRITLogo';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginStudent: (rollNumber: string) => boolean;
  onLoginStaff: () => boolean;
  onLoginAdmin: () => boolean;
  onOpenVerify?: () => void;
  onOpenAssistant?: () => void;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginStudent,
  onLoginStaff,
  onLoginAdmin,
  onOpenVerify,
  onOpenAssistant,
}) => {
  const [activeTab, setActiveTab] = useState<'student' | 'staff' | 'admin'>('student');
  const [rollNumber, setRollNumber] = useState('22L31A0501');
  const [password, setPassword] = useState('••••••••');
  const [staffEmail, setStaffEmail] = useState('staff@nsrit.edu.in');
  const [staffPassword, setStaffPassword] = useState('••••••••');
  const [adminEmail, setAdminEmail] = useState('admin@nsrit.edu.in');
  const [adminPassword, setAdminPassword] = useState('••••••••');
  const [error, setError] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  if (!isOpen) return null;

  const handleStudentSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const success = onLoginStudent(rollNumber);
    if (success) {
      onClose();
    } else {
      setError(`Roll number "${rollNumber}" not found. Try one of the demo roll numbers below.`);
    }
  };

  const handleStaffSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const success = onLoginStaff();
    if (success) {
      onClose();
    } else {
      setError('Staff credentials invalid.');
    }
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const success = onLoginAdmin();
    if (success) {
      onClose();
    } else {
      setError('Admin credentials invalid.');
    }
  };

  const handleSelectDemoStudent = (roll: string) => {
    setRollNumber(roll);
    setError(null);
    onLoginStudent(roll);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#1E3A5F]/45 backdrop-blur-[2px] overflow-y-auto"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-[#E5EAF1] overflow-hidden grid grid-cols-1 md:grid-cols-12 my-4">
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-20 p-1.5 rounded-lg text-[#64748B] hover:text-[#1F2937] hover:bg-[#F5F7FB] transition-colors"
          aria-label="Close sign in"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Left Branding / College Panel */}
        <div className="md:col-span-5 bg-[#1E3A5F] text-white p-7 sm:p-8 flex flex-col justify-between relative overflow-hidden">
          <div className="space-y-6 relative z-10">
            <NSRITLogo size="md" variant="light" />

            <div className="space-y-2.5 pt-2">
              <h2 className="text-2xl font-bold tracking-tight leading-snug">
                Apply for certificates online
              </h2>
              <p className="text-sm text-white/75 leading-relaxed">
                Track every request from apply to collection.
              </p>
            </div>

            {/* Subtle College Building Placeholder Card */}
            <div className="rounded-xl bg-white/8 border border-white/15 p-4 flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-lg bg-white/12 flex items-center justify-center shrink-0 text-[#F6C453]">
                <Building2 className="w-6 h-6" />
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-white truncate">
                  NSRIT Autonomous Campus
                </p>
                <p className="text-[11px] text-white/70 truncate">
                  Sontyam, Visakhapatnam • Est. 2008
                </p>
              </div>
            </div>

            <ul className="space-y-2.5 text-xs text-white/80">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#6EE7B7] shrink-0" />
                <span>Provisional Certificate, CMM & Official Transcripts</span>
              </li>
              <li className="flex items-center gap-2">
                <FileCheck2 className="w-4 h-4 text-[#6EE7B7] shrink-0" />
                <span>Stage-by-stage verification and dispatch tracking</span>
              </li>
            </ul>
          </div>

          {/* Quick Utility Links */}
          <div className="relative z-10 pt-6 mt-6 border-t border-white/15 flex flex-wrap gap-2">
            {onOpenVerify && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenVerify();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#6EE7B7]" />
                <span>Verify Certificate</span>
              </button>
            )}
            {onOpenAssistant && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAssistant();
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-xs font-medium text-white transition-colors"
              >
                <Bot className="w-3.5 h-3.5 text-[#F6C453]" />
                <span>EMS Assistant</span>
              </button>
            )}
          </div>
        </div>

        {/* Right Login Form Panel */}
        <div className="md:col-span-7 p-7 sm:p-8 flex flex-col justify-center relative">
          <div className="mb-5 pr-6">
            <h3 className="text-lg font-bold text-[#1E3A5F]">Portal Sign In</h3>
            <p className="text-xs text-[#64748B] mt-0.5">
              Select your role and sign in with your institutional credentials.
            </p>
          </div>

          {/* Role Tabs: Student | Staff | COE */}
          <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] mb-5">
            <button
              type="button"
              onClick={() => {
                setActiveTab('student');
                setError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'student'
                  ? 'bg-white text-[#1E3A5F] shadow-xs border border-[#E5EAF1]'
                  : 'text-[#64748B] hover:text-[#1F2937]'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>Student</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('staff');
                setError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'staff'
                  ? 'bg-white text-[#1E3A5F] shadow-xs border border-[#E5EAF1]'
                  : 'text-[#64748B] hover:text-[#1F2937]'
              }`}
            >
              <UserCheck className="w-4 h-4 shrink-0" />
              <span>Staff</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('admin');
                setError(null);
              }}
              className={`py-2 px-2 rounded-md text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                activeTab === 'admin'
                  ? 'bg-white text-[#1E3A5F] shadow-xs border border-[#E5EAF1]'
                  : 'text-[#64748B] hover:text-[#1F2937]'
              }`}
            >
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>COE</span>
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-lg bg-[#DC5454]/8 border border-[#DC5454]/25 flex items-start gap-2 text-xs text-[#B83B3B]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'student' ? (
            <div>
              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <div>
                  <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1.5">
                    Roll Number
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                    <input
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. 22L31A0501"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs font-mono font-semibold uppercase text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider">
                      Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="text-[11px] text-[#3156A5] hover:underline font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3 top-2.5" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                      required
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors shadow-xs"
                >
                  <span>Sign In as Student</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Demo Student Quick Select */}
              <div className="mt-5 pt-4 border-t border-[#E5EAF1]">
                <span className="text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block mb-2">
                  Demo Student Accounts
                </span>
                <div className="space-y-1.5">
                  {[
                    { roll: '22L31A0501', name: 'K. Sai Kiran', meta: 'CSE • Ready PC & Processing Transcript' },
                    { roll: '22L31A0412', name: 'P. Ananya', meta: 'ECE • Documents Required Action' },
                    { roll: '21L31A1208', name: 'V. Rakesh', meta: 'IT • Graduated Alumnus' },
                  ].map((s) => (
                    <button
                      key={s.roll}
                      type="button"
                      onClick={() => handleSelectDemoStudent(s.roll)}
                      className="w-full px-3 py-2 rounded-lg bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-left flex items-center justify-between gap-2 transition-colors"
                    >
                      <div className="min-w-0">
                        <span className="text-xs font-semibold text-[#1F2937]">{s.name}</span>
                        <span className="text-[11px] font-mono text-[#3156A5] ml-1.5">{s.roll}</span>
                        <p className="text-[10px] text-[#64748B] truncate">{s.meta}</p>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            </div>
          ) : activeTab === 'staff' ? (
            <div>
              <form onSubmit={handleStaffSubmit} className="space-y-4">
                <div className="p-3 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs text-[#475569] flex items-start gap-2.5">
                  <UserCheck className="w-4 h-4 text-[#3156A5] shrink-0 mt-0.5" />
                  <span>
                    Examination Cell verification staff access for reviewing applications and verifying supporting documents.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1.5">
                    Staff Email / ID
                  </label>
                  <input
                    type="text"
                    value={staffEmail}
                    onChange={(e) => setStaffEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={staffPassword}
                    onChange={(e) => setStaffPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#3156A5] hover:bg-[#27468A] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>Sign In as Staff</span>
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-[#E5EAF1]">
                <button
                  type="button"
                  onClick={() => {
                    onLoginStaff();
                    onClose();
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-[#1E3A5F] text-xs font-semibold transition-colors"
                >
                  Demo Session: Verifying Officer (M. Lakshmi)
                </button>
              </div>
            </div>
          ) : (
            <div>
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div className="p-3 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1] text-xs text-[#475569] flex items-start gap-2.5">
                  <ShieldCheck className="w-4 h-4 text-[#1E3A5F] shrink-0 mt-0.5" />
                  <span>
                    Authorized access for the Controller of Examinations and Examination Cell officers.
                  </span>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1.5">
                    Institutional Email
                  </label>
                  <input
                    type="text"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                    required
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-[#1F2937] uppercase tracking-wider mb-1.5">
                    Password
                  </label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#E5EAF1] bg-[#F5F7FB] focus:bg-white text-xs text-[#1F2937] focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20 focus:border-[#3156A5]"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Sign In to COE Portal</span>
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-[#E5EAF1]">
                <button
                  type="button"
                  onClick={() => {
                    onLoginAdmin();
                    onClose();
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-[#1E3A5F] text-xs font-semibold transition-colors"
                >
                  Quick Demo: Controller of Examinations
                </button>
              </div>
            </div>
          )}

          {/* Forgot Password Overlay */}
          {showForgotModal && (
            <div className="absolute inset-0 z-20 bg-white p-7 sm:p-8 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-[#E5EAF1]">
                  <h3 className="text-sm font-bold text-[#1E3A5F]">Password Reset Assistance</h3>
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(false)}
                    className="p-1 rounded-md text-[#64748B] hover:bg-[#F5F7FB]"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="mt-4 space-y-3 text-xs text-[#475569] leading-relaxed">
                  <p>To reset your student EMS password, follow either option below:</p>
                  <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1]">
                    <p className="font-semibold text-[#1E3A5F]">Option 1: Examination Cell Counter</p>
                    <p className="mt-1">Visit Room 104, Administrative Block with your College ID card.</p>
                  </div>
                  <div className="p-3.5 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1]">
                    <p className="font-semibold text-[#1E3A5F]">Option 2: Institutional Email</p>
                    <p className="mt-1">
                      Email <strong className="text-[#1F2937]">examcell@nsrit.edu.in</strong> from your{' '}
                      <code className="font-mono text-[#3156A5]">@nsrit.edu.in</code> account with your roll number.
                    </p>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowForgotModal(false)}
                className="w-full py-2.5 rounded-lg bg-[#1E3A5F] hover:bg-[#152B47] text-white font-semibold text-xs"
              >
                Back to Sign In
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
