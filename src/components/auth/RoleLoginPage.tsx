import React, { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Award,
  GraduationCap,
  KeyRound,
  Mail,
  ShieldCheck,
  User,
  X,
} from 'lucide-react';
import { NSRITLogo } from '../common/NSRITLogo';
import { supabase, isSupabaseAuthConfigured } from '../../services/supabaseClient';
import { AuthRole, AuthProfile, useAuth } from '../../context/AuthContext';

interface RoleLoginPageProps {
  role: AuthRole;
}

interface RoleThemeConfig {
  title: string;
  subtitle: string;
  badge: string;
  identifierLabel: string;
  identifierPlaceholder: string;
  identifierType: 'text' | 'email';
  submitLabel: string;
  headerBg: string;
  accentRing: string;
  submitBtn: string;
  badgeClass: string;
  icon: React.ReactNode;
  showStudentLinks: boolean;
}

const ROLE_CONFIGS: Record<AuthRole, RoleThemeConfig> = {
  student: {
    title: 'Student Portal Sign-in',
    subtitle: 'Access examination applications, hall tickets, and official certificates.',
    badge: 'Student Portal',
    identifierLabel: 'Roll number or email',
    identifierPlaceholder: 'e.g. 22NU1A0560 or student@nsrit.edu.in',
    identifierType: 'text',
    submitLabel: 'Sign In as Student',
    headerBg: 'bg-gradient-to-br from-indigo-950 via-indigo-900 to-slate-900',
    accentRing: 'focus:ring-indigo-600/20 focus:border-indigo-600',
    submitBtn: 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20',
    badgeClass: 'bg-indigo-500/20 text-indigo-200 border border-indigo-400/30',
    icon: <GraduationCap className="w-5 h-5 text-indigo-300" />,
    showStudentLinks: true,
  },
  staff: {
    title: 'Examination Administrator Sign-in',
    subtitle: 'Document verification, scrutiny queue, and student request processing.',
    badge: 'Staff Portal',
    identifierLabel: 'Institutional Email',
    identifierPlaceholder: 'staff@nsrit.edu.in',
    identifierType: 'email',
    submitLabel: 'Sign In as Administrator',
    headerBg: 'bg-gradient-to-br from-teal-950 via-teal-900 to-slate-900',
    accentRing: 'focus:ring-teal-600/20 focus:border-teal-600',
    submitBtn: 'bg-teal-600 hover:bg-teal-700 text-white shadow-md shadow-teal-600/20',
    badgeClass: 'bg-teal-500/20 text-teal-200 border border-teal-400/30',
    icon: <ShieldCheck className="w-5 h-5 text-teal-300" />,
    showStudentLinks: false,
  },
  coe: {
    title: 'Controller of Examinations Sign-in',
    subtitle: 'Final approval authority, credential issuance, and institutional audit.',
    badge: 'CoE Executive Portal',
    identifierLabel: 'Institutional Email',
    identifierPlaceholder: 'coe@nsrit.edu.in',
    identifierType: 'email',
    submitLabel: 'Sign In as Controller of Examinations',
    headerBg: 'bg-gradient-to-br from-slate-950 via-blue-950 to-slate-900 border-b-2 border-amber-400/70',
    accentRing: 'focus:ring-amber-500/25 focus:border-amber-600',
    submitBtn: 'bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md shadow-amber-500/20',
    badgeClass: 'bg-amber-500/20 text-amber-300 border border-amber-400/40',
    icon: <Award className="w-5 h-5 text-amber-400" />,
    showStudentLinks: false,
  },
};

export const RoleLoginPage: React.FC<RoleLoginPageProps> = ({ role }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, loading: authLoading, refreshProfile } = useAuth();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showForgotModal, setShowForgotModal] = useState(false);

  const cfg = ROLE_CONFIGS[role];

  if (!authLoading && profile) {
    if (profile.role === role) {
      return <Navigate to={`/${role}`} replace />;
    }
    return <Navigate to="/forbidden" replace />;
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!isSupabaseAuthConfigured || !supabase) {
      setError('Supabase authentication is not configured in this environment.');
      return;
    }

    const trimmedIdentifier = identifier.trim();
    if (!trimmedIdentifier || !password) {
      setError('Please enter both your login ID and password.');
      return;
    }

    setSubmitting(true);
    try {
      let loginEmail = trimmedIdentifier;

      // Resolve roll number -> email via backend when identifier is not already an email
      if (!trimmedIdentifier.includes('@')) {
        const resolveRes = await fetch('/api/auth/resolve', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ identifier: trimmedIdentifier }),
        });

        if (resolveRes.status === 429) {
          setError('Too many sign-in attempts. Please wait a minute and try again.');
          return;
        }

        const resolveData = await resolveRes.json().catch(() => ({}));
        if (!resolveRes.ok) {
          setError(resolveData.error || 'Could not resolve student identifier.');
          return;
        }
        loginEmail = resolveData.email || trimmedIdentifier;
      }

      if (!loginEmail.includes('@')) {
        setError('Invalid credentials. Please check your roll number/email and password.');
        return;
      }

      const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
        email: loginEmail,
        password,
      });

      if (signInError || !signInData.session?.access_token) {
        const msg = signInError?.message?.toLowerCase() || '';
        if (msg.includes('invalid login credentials') || msg.includes('invalid')) {
          setError('Incorrect roll number/email or password.');
        } else if (msg.includes('email not confirmed')) {
          setError('Your email is not confirmed yet. Please contact the Examination Cell.');
        } else {
          setError(signInError?.message || 'Sign in failed. Please try again.');
        }
        return;
      }

      const meRes = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${signInData.session.access_token}`,
        },
      });
      const contentType = meRes.headers.get('content-type') || '';
      const meData = contentType.includes('application/json')
        ? await meRes.json().catch(() => ({}))
        : {};

      if (!meRes.ok) {
        await supabase.auth.signOut().catch(() => {});
        if (!contentType.includes('application/json')) {
          setError('Authentication API (/api/auth/me) is unreachable. Check serverless API deployment.');
        } else if (meRes.status === 403 && String(meData.error || '').toLowerCase().includes('inactive')) {
          setError('Your account has been deactivated. Contact the NSRIT Examination Cell.');
        } else {
          setError(meData.error || 'Unable to verify your account profile.');
        }
        return;
      }

      const fetchedProfile = meData.profile as AuthProfile | undefined;
      if (!fetchedProfile || !fetchedProfile.active) {
        await supabase.auth.signOut().catch(() => {});
        setError('Your account has been deactivated. Contact the NSRIT Examination Cell.');
        return;
      }

      if (fetchedProfile.role !== role) {
        await supabase.auth.signOut().catch(() => {});
        setError('This account cannot sign in here. Use the correct sign-in page.');
        return;
      }

      await refreshProfile(signInData.session.access_token);
      const fromPath = (location.state as { from?: { pathname?: string } } | null)?.from?.pathname;
      const target = fromPath && fromPath.startsWith(`/${role}`) ? fromPath : `/${role}`;
      navigate(target, { replace: true });
    } catch {
      setError('Network error while signing in. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] bg-slate-100 flex flex-col items-center justify-center p-4 font-sans">
      <div className="w-full max-w-md mb-4 flex items-center justify-between">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to EMS Home</span>
        </Link>
        <div className="flex items-center gap-2 text-[11px] text-slate-500">
          <Link to="/login/student" className={`hover:text-slate-900 ${role === 'student' ? 'font-bold text-indigo-700' : ''}`}>
            Student
          </Link>
          <span>•</span>
          <Link to="/login/staff" className={`hover:text-slate-900 ${role === 'staff' ? 'font-bold text-teal-700' : ''}`}>
            Staff
          </Link>
          <span>•</span>
          <Link to="/login/coe" className={`hover:text-slate-900 ${role === 'coe' ? 'font-bold text-amber-700' : ''}`}>
            CoE
          </Link>
        </div>
      </div>

      <div className="relative w-full max-w-md bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
        <div className={`${cfg.headerBg} p-6 text-white text-center`}>
          <div className="flex justify-center mb-3">
            <NSRITLogo size="md" variant="light" showSubtitle={false} />
          </div>
          <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold mb-2 ${cfg.badgeClass}`}>
            {cfg.icon}
            <span>{cfg.badge}</span>
          </div>
          <h1 className="text-xl font-bold tracking-tight">{cfg.title}</h1>
          <p className="text-xs text-slate-300 mt-1">{cfg.subtitle}</p>
        </div>

        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl bg-rose-50 border border-rose-200 flex items-start gap-2 text-xs text-rose-700">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                {cfg.identifierLabel}
              </label>
              <div className="relative">
                {role === 'student' ? (
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                ) : (
                  <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                )}
                <input
                  type={cfg.identifierType}
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  placeholder={cfg.identifierPlaceholder}
                  autoComplete="username"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs font-medium text-slate-900 focus:outline-none focus:ring-2 ${cfg.accentRing}`}
                  required
                />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Password
                </label>
                {cfg.showStudentLinks && (
                  <button
                    type="button"
                    onClick={() => setShowForgotModal(true)}
                    className="text-[11px] text-indigo-600 hover:underline font-medium"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  autoComplete="current-password"
                  className={`w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-300 text-xs text-slate-900 focus:outline-none focus:ring-2 ${cfg.accentRing}`}
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className={`w-full py-2.5 px-4 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition-all disabled:opacity-50 ${cfg.submitBtn}`}
            >
              <span>{submitting ? 'Signing in...' : cfg.submitLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {cfg.showStudentLinks && (
            <div className="mt-5 pt-4 border-t border-slate-100 text-center text-xs text-slate-600">
              <span>New student? </span>
              <Link to="/register" className="font-bold text-indigo-600 hover:text-indigo-700 hover:underline">
                Register with your Roll Number
              </Link>
            </div>
          )}
        </div>

        {showForgotModal && (
          <div className="absolute inset-0 z-20 bg-white p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-800">Password Reset Assistance</h3>
                <button
                  type="button"
                  onClick={() => setShowForgotModal(false)}
                  className="p-1 rounded-md text-slate-400 hover:text-slate-600"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="mt-4 space-y-3 text-xs text-slate-600 leading-relaxed">
                <p>To reset your student EMS password, please contact the Examination Cell:</p>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <p className="font-semibold text-slate-800">In-Person Verification</p>
                  <p className="text-[11px]">
                    Visit Room 104, Administrative Block with your College ID card.
                  </p>
                </div>
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                  <p className="font-semibold text-slate-800">Institutional Email</p>
                  <p className="text-[11px]">
                    Email <strong>examcell@nsrit.edu.in</strong> with your roll number and registered email.
                  </p>
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowForgotModal(false)}
              className="w-full py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
            >
              Back to Sign In
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
