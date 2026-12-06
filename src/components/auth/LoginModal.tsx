import React, { useState } from 'react';
import {
  X,
  GraduationCap,
  ShieldCheck,
  ArrowRight,
  User,
  KeyRound,
  AlertCircle,
  CheckCircle2,
  HelpCircle,
  Sparkles,
} from 'lucide-react';
import { NSRITLogo } from '../common/NSRITLogo';
import { INITIAL_STUDENTS } from '../../services/store';

interface LoginModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoginStudent: (rollNumber: string) => boolean;
  onLoginAdmin: () => boolean;
}

export const LoginModal: React.FC<LoginModalProps> = ({
  isOpen,
  onClose,
  onLoginStudent,
  onLoginAdmin,
}) => {
  const [activeTab, setActiveTab] = useState<'student' | 'admin'>('student');
  const [rollNumber, setRollNumber] = useState('22L31A0501');
  const [password, setPassword] = useState('••••••••');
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
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-200">
        {/* Modal Header */}
        <div className="bg-gradient-to-br from-slate-900 via-blue-950 to-blue-900 p-6 text-white text-center relative">
          <button
            onClick={onClose}
            className="absolute top-4 right-4 p-1.5 rounded-full text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex justify-center mb-3">
            <NSRITLogo size="lg" variant="light" showSubtitle={false} />
          </div>
          <h2 className="text-xl font-bold font-display tracking-tight">
            Examination Portal Sign In
          </h2>
          <p className="text-xs text-blue-200/80 mt-1">
            Nadimpalli Satyanarayana Raju Institute of Technology
          </p>
        </div>

        {/* Role Tabs */}
        <div className="flex border-b border-slate-200 bg-slate-50">
          <button
            onClick={() => {
              setActiveTab('student');
              setError(null);
            }}
            className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === 'student'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <GraduationCap className="w-4 h-4" />
            Student Login
          </button>
          <button
            onClick={() => {
              setActiveTab('admin');
              setError(null);
            }}
            className={`flex-1 py-3 text-xs font-bold flex items-center justify-center gap-2 border-b-2 transition-all ${
              activeTab === 'admin'
                ? 'border-purple-600 text-purple-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-700'
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            Exam Cell Officer
          </button>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {activeTab === 'student' ? (
            <div>
              <form onSubmit={handleStudentSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Student Roll Number
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="text"
                      value={rollNumber}
                      onChange={(e) => setRollNumber(e.target.value.toUpperCase())}
                      placeholder="e.g. 22L31A0501"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs font-mono font-semibold uppercase text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      required
                    />
                  </div>
                  <span className="text-[10px] text-slate-400 mt-1 block">
                    Format: 10-character autonomous roll number
                  </span>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                      EMS Portal Password
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowForgotModal(true)}
                      className="text-[11px] text-blue-600 hover:underline font-medium"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                    <input
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-600/20 focus:border-blue-600"
                      required
                    />
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs text-slate-600">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="rounded text-blue-600 focus:ring-blue-500 w-3.5 h-3.5"
                    />
                    <span>Remember this session</span>
                  </label>
                  <span className="text-[11px] text-slate-400">Autonomous Server</span>
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition-all"
                >
                  <span>Sign In as Student</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </form>

              {/* Demo Accounts Quick Select */}
              <div className="mt-5 pt-4 border-t border-slate-100">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Sparkles className="w-3 h-3 text-amber-500" />
                    Instant Demo Students
                  </span>
                  <span className="text-[10px] text-blue-600 font-medium">Click to test</span>
                </div>

                <div className="space-y-1.5">
                  <button
                    onClick={() => handleSelectDemoStudent('22L31A0501')}
                    className="w-full p-2 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200 text-left transition-colors flex items-center justify-between group"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                        K. Sai Kiran
                      </span>
                      <span className="text-[10px] text-slate-500 ml-1.5 font-mono">
                        (22L31A0501 - CSE)
                      </span>
                      <p className="text-[10px] text-emerald-600 font-medium">
                        Ready PC & Processing Transcript
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-700 group-hover:bg-blue-600 group-hover:text-white transition-colors">
                      Select
                    </span>
                  </button>

                  <button
                    onClick={() => handleSelectDemoStudent('22L31A0412')}
                    className="w-full p-2 rounded-xl bg-slate-50 hover:bg-amber-50 border border-slate-200 text-left transition-colors flex items-center justify-between group"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800 group-hover:text-amber-700">
                        P. Ananya
                      </span>
                      <span className="text-[10px] text-slate-500 ml-1.5 font-mono">
                        (22L31A0412 - ECE)
                      </span>
                      <p className="text-[10px] text-amber-600 font-medium">
                        Action Required (Documents Required)
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 group-hover:bg-amber-600 group-hover:text-white transition-colors">
                      Select
                    </span>
                  </button>

                  <button
                    onClick={() => handleSelectDemoStudent('21L31A1208')}
                    className="w-full p-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-left transition-colors flex items-center justify-between group"
                  >
                    <div>
                      <span className="text-xs font-bold text-slate-800">V. Rakesh</span>
                      <span className="text-[10px] text-slate-500 ml-1.5 font-mono">
                        (21L31A1208 - IT)
                      </span>
                      <p className="text-[10px] text-slate-500 font-medium">
                        Graduated Alumnus (Completed CMM & PC)
                      </p>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 group-hover:bg-slate-700 group-hover:text-white transition-colors">
                      Select
                    </span>
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div>
              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div className="p-3 rounded-xl bg-purple-50 border border-purple-200 text-xs text-purple-900 flex items-start gap-2">
                  <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold">Authorized Officer Access Only</span>
                    <p className="text-[11px] text-purple-700 mt-0.5">
                      Controller of Examinations & Examination Cell Verifying Officers
                    </p>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Institutional Email / Employee ID
                  </label>
                  <input
                    type="text"
                    value={adminEmail}
                    onChange={(e) => setAdminEmail(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                    Secure Password
                  </label>
                  <input
                    type="password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-purple-600/20 focus:border-purple-600"
                    required
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 px-4 rounded-xl bg-purple-700 hover:bg-purple-800 active:scale-[0.99] text-white font-bold text-xs shadow-md shadow-purple-700/20 flex items-center justify-center gap-2 transition-all"
                >
                  <ShieldCheck className="w-4 h-4" />
                  <span>Access Examination Cell Console</span>
                </button>
              </form>

              <div className="mt-5 pt-4 border-t border-slate-100 text-center">
                <button
                  type="button"
                  onClick={() => {
                    onLoginAdmin();
                    onClose();
                  }}
                  className="w-full py-2 px-3 rounded-xl bg-purple-50 hover:bg-purple-100 border border-purple-200 text-purple-800 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-purple-600" />
                  <span>One-Click Login as Controller of Examinations</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Forgot Password Modal */}
        {showForgotModal && (
          <div className="absolute inset-0 z-20 bg-white p-6 flex flex-col justify-between animate-in fade-in">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800">Password Reset Assistance</h3>
                <button
                  onClick={() => setShowForgotModal(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>
                  To reset your student EMS password, please follow the institutional protocol:
                </p>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="font-semibold text-slate-800">Option 1: In-Person Verification</p>
                  <p className="text-[11px] text-slate-600">
                    Visit Room 104, Administrative Block (Examination Cell) with your College ID card.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                  <p className="font-semibold text-slate-800">Option 2: Institutional Email</p>
                  <p className="text-[11px] text-slate-600">
                    Send an email from your official domain address (
                    <code className="text-blue-600 font-mono">@nsrit.edu.in</code>) to{' '}
                    <strong className="text-slate-800">examcell@nsrit.edu.in</strong> with your roll
                    number and full name.
                  </p>
                </div>
              </div>
            </div>
            <button
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
