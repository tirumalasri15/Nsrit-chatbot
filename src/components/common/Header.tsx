import React from 'react';
import { NSRITLogo } from './NSRITLogo';
import { NotificationsDropdown } from './NotificationsDropdown';
import {
  Search,
  Bot,
  User,
  LogOut,
  ShieldCheck,
  Menu,
} from 'lucide-react';
import { StudentProfile, AdminProfile, NotificationItem } from '../../types';
import type { AuthRole } from '../../context/AuthContext';

interface HeaderProps {
  role: AuthRole | null;
  student?: StudentProfile | null;
  admin?: AdminProfile | null;
  notifications?: NotificationItem[];
  onOpenSearch: () => void;
  onOpenAssistant: () => void;
  onOpenProfile?: () => void;
  onOpenLoginModal?: () => void;
  onLogout: () => void;
  onToggleSidebar?: () => void;
  onRequestClick?: (requestId: string) => void;
  onNavigateHome?: () => void;
  onNavigatePublicVerification?: () => void;
}

const ROLE_LABEL: Record<AuthRole, string> = {
  student: 'Student',
  staff: 'Staff',
  coe: 'Controller of Examinations',
};

export const Header: React.FC<HeaderProps> = ({
  role,
  student,
  admin,
  notifications = [],
  onOpenSearch,
  onOpenAssistant,
  onOpenProfile,
  onOpenLoginModal,
  onLogout,
  onToggleSidebar,
  onRequestClick,
  onNavigateHome,
  onNavigatePublicVerification,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-xs">
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 gap-3">
          {/* Left: Mobile Menu Toggle + Logo */}
          <div className="flex items-center gap-3">
            {role && onToggleSidebar && (
              <button
                onClick={onToggleSidebar}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none"
                aria-label="Toggle Navigation"
              >
                <Menu className="w-5 h-5" />
              </button>
            )}
            <div
              className="cursor-pointer"
              onClick={() => {
                if (onNavigateHome) onNavigateHome();
                else window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            >
              <NSRITLogo size="sm" showSubtitle={false} />
            </div>
            {/* Desktop Institution Subtext */}
            <div className="hidden xl:flex flex-col border-l border-slate-200 pl-3">
              <span className="text-[11px] font-bold text-slate-800 tracking-tight">
                Nadimpalli Satyanarayana Raju Institute of Technology
              </span>
              <span className="text-[10px] text-slate-500 font-medium">
                Autonomous • Affiliated to JNTU-GV • Accredited by NAAC with 'A' Grade
              </span>
            </div>
          </div>

          {/* Middle: Quick Search trigger bar */}
          <div className="flex-1 max-w-md mx-2 hidden md:block">
            <button
              onClick={onOpenSearch}
              className="w-full flex items-center justify-between px-3.5 py-1.5 rounded-xl bg-slate-100/90 hover:bg-slate-100 border border-slate-200/80 text-slate-500 text-xs transition-colors group"
            >
              <span className="flex items-center gap-2">
                <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                <span className="text-slate-500 font-normal">
                  Search examination services, requests, rules...
                </span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-white text-[10px] text-slate-400 font-mono border border-slate-200 shadow-2xs">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-2.5">
            {/* Search icon for small mobile */}
            <button
              onClick={onOpenSearch}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100"
              title="Search"
            >
              <Search className="w-5 h-5" />
            </button>

            {/* Public Certificate Verification Link */}
            {onNavigatePublicVerification && (
              <button
                onClick={onNavigatePublicVerification}
                className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-700 hover:text-blue-700 hover:bg-blue-50/70 border border-slate-200/70 transition-all"
                title="Verify NSRIT Issued Certificate"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                <span>Verify Certificate</span>
              </button>
            )}

            {/* AI Assistant Button */}
            <button
              onClick={onOpenAssistant}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-gradient-to-r from-blue-600 to-indigo-600 text-white shadow-xs hover:shadow-md hover:from-blue-700 hover:to-indigo-700 transition-all active:scale-95"
              title="Open AI Examination Assistant"
            >
              <Bot className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">EMS Assistant</span>
              <span className="sm:hidden">AI</span>
            </button>

            {/* Role specific elements */}
            {role === 'student' && student && (
              <>
                <NotificationsDropdown
                  notifications={notifications}
                  studentId={student.id}
                  onRequestClick={onRequestClick}
                />

                {/* Profile Pill */}
                <button
                  onClick={onOpenProfile}
                  className="flex items-center gap-2 p-1.5 sm:pr-3 rounded-xl hover:bg-slate-100 transition-colors border border-slate-200/60"
                  title="View Student Profile"
                >
                  <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 font-bold text-xs flex items-center justify-center border border-indigo-200">
                    {student.name.charAt(0)}
                  </div>
                  <div className="hidden md:flex flex-col text-left">
                    <span className="text-xs font-bold text-slate-800 leading-tight">
                      {student.name}
                    </span>
                    <span className="text-[10px] text-indigo-600 font-mono leading-none">
                      {ROLE_LABEL.student} • {student.rollNumber}
                    </span>
                  </div>
                </button>
              </>
            )}

            {(role === 'staff' || role === 'coe') && admin && (
              <div className="flex items-center gap-2">
                <div className="hidden sm:flex flex-col text-right">
                  <span className="text-xs font-bold text-slate-900 leading-tight">
                    {admin.name}
                  </span>
                  <span
                    className={`text-[10px] font-semibold px-1.5 py-0.2 rounded border ${
                      role === 'coe'
                        ? 'text-amber-800 bg-amber-50 border-amber-200'
                        : 'text-teal-800 bg-teal-50 border-teal-200'
                    }`}
                  >
                    {ROLE_LABEL[role]}
                  </span>
                </div>
                <div
                  className={`w-8 h-8 rounded-xl font-bold text-xs flex items-center justify-center shadow-xs ${
                    role === 'coe'
                      ? 'bg-slate-900 text-amber-400 border border-amber-400/50'
                      : 'bg-teal-600 text-white'
                  }`}
                >
                  {role === 'coe' ? 'COE' : 'STF'}
                </div>
              </div>
            )}

            {/* If not logged in */}
            {!role && onOpenLoginModal && (
              <button
                onClick={onOpenLoginModal}
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-xl text-xs font-bold bg-indigo-700 hover:bg-indigo-800 text-white shadow-xs transition-all"
              >
                <User className="w-3.5 h-3.5" />
                <span>Portal Sign In</span>
              </button>
            )}

            {/* Sign Out */}
            {role && (
              <button
                onClick={onLogout}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200/70 transition-colors"
                title="Sign Out"
                aria-label="Sign out"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
