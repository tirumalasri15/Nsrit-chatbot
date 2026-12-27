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
import { StudentProfile, AdminProfile, StaffProfile, NotificationItem } from '../../types';
import type { AuthRole } from '../../context/AuthContext';

interface HeaderProps {
  role: AuthRole | null;
  student?: StudentProfile | null;
  admin?: AdminProfile | StaffProfile | null;
  notifications?: NotificationItem[];
  unreadCount?: number;
  onMarkNotificationRead?: (id: string) => void;
  onMarkAllNotificationsRead?: () => void;
  onOpenSearch: () => void;
  onOpenAssistant: () => void;
  onOpenProfile?: () => void;
  onOpenLoginModal?: () => void;
  onLogout: () => void;
  onToggleSidebar?: () => void;
  onRequestClick?: (requestId: string) => void;
  onNavigateHome?: () => void;
  onNavigatePublicVerification?: () => void;
  onNavigateServices?: () => void;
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
  unreadCount,
  onMarkNotificationRead,
  onMarkAllNotificationsRead,
  onOpenSearch,
  onOpenAssistant,
  onOpenProfile,
  onOpenLoginModal,
  onLogout,
  onToggleSidebar,
  onRequestClick,
  onNavigateHome,
  onNavigatePublicVerification,
  onNavigateServices,
}) => {
  const isLoggedIn = !!role;

  return (
    <header className="sticky top-0 z-40 h-16 bg-white border-b border-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.03)] no-print">
      <div className="h-full px-3 sm:px-6 flex items-center justify-between gap-3">
        {/* Left: Mobile Sidebar Toggle + Logo */}
        <div className="flex items-center gap-2.5 min-w-0">
          {isLoggedIn && onToggleSidebar && (
            <button
              type="button"
              onClick={onToggleSidebar}
              className="lg:hidden p-2 rounded-lg text-[#64748B] hover:text-[#1E3A5F] hover:bg-[#F5F7FB] transition-colors"
              aria-label="Toggle Navigation Sidebar"
            >
              <Menu className="w-5 h-5" />
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              if (onNavigateHome) onNavigateHome();
              else window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="flex items-center text-left focus:outline-none shrink-0"
          >
            <NSRITLogo size="sm" showSubtitle={!isLoggedIn} />
          </button>

          {!isLoggedIn && (
            <div className="hidden xl:flex flex-col border-l border-[#E5EAF1] pl-3 ml-1 min-w-0">
              <span className="text-[11px] font-semibold text-[#1E3A5F] truncate">
                Nadimpalli Satyanarayana Raju Institute of Technology
              </span>
              <span className="text-[10px] text-[#64748B] truncate">
                Autonomous • Affiliated to JNTU-GV • NAAC Accredited
              </span>
            </div>
          )}
        </div>

        {/* Middle: Search Bar (Authenticated Portals Only) */}
        {isLoggedIn && (
          <div className="flex-1 max-w-md mx-2 hidden md:block">
            <button
              type="button"
              onClick={onOpenSearch}
              className="w-full flex items-center justify-between px-3.5 py-2 rounded-lg bg-[#F5F7FB] hover:bg-[#EEF2F8] border border-[#E5EAF1] text-[#64748B] text-xs transition-colors"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-[#64748B] shrink-0" />
                <span className="truncate">Search services, applications, certificates...</span>
              </span>
              <kbd className="px-1.5 py-0.5 rounded bg-white text-[10px] text-[#64748B] font-mono border border-[#E5EAF1] shrink-0">
                Ctrl K
              </kbd>
            </button>
          </div>
        )}

        {/* Right Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isLoggedIn && (
            <button
              type="button"
              onClick={onOpenSearch}
              className="md:hidden p-2 rounded-lg text-[#64748B] hover:text-[#1E3A5F] hover:bg-[#F5F7FB]"
              aria-label="Search"
              title="Search"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>
          )}

          {onNavigatePublicVerification && (
            <button
              type="button"
              onClick={onNavigatePublicVerification}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[#1F2937] hover:text-[#1E3A5F] hover:bg-[#F5F7FB] border border-[#E5EAF1] transition-colors"
              title="Verify NSRIT Issued Certificate"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#16845B]" />
              <span>Verify Certificate</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenAssistant}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[#1E3A5F] hover:bg-[#152B47] text-white transition-colors"
            title="Open AI Examination Assistant"
          >
            <Bot className="w-3.5 h-3.5 text-[#F6C453]" />
            <span className="hidden sm:inline">EMS Assistant</span>
            <span className="sm:hidden">AI</span>
          </button>

          {role === 'student' && student && (
            <>
              <NotificationsDropdown
                notifications={notifications}
                unreadCount={unreadCount}
                studentId={student.id}
                onMarkRead={onMarkNotificationRead}
                onMarkAllRead={onMarkAllNotificationsRead}
                onRequestClick={onRequestClick}
              />
              <button
                type="button"
                onClick={onOpenProfile}
                className="flex items-center gap-2 pl-1.5 pr-2 sm:pr-3 py-1 rounded-lg hover:bg-[#F5F7FB] border border-[#E5EAF1] transition-colors"
                title="View Student Profile"
              >
                <div className="w-7 h-7 rounded-md bg-[#3156A5] text-white font-semibold text-xs flex items-center justify-center shrink-0">
                  {student.name.charAt(0)}
                </div>
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-xs font-semibold text-[#1F2937] max-w-[130px] truncate">
                    {student.name}
                  </span>
                  <span className="text-[10px] text-[#64748B] font-mono">
                    {ROLE_LABEL.student} • {student.rollNumber}
                  </span>
                </div>
              </button>
            </>
          )}

          {(role === 'staff' || role === 'coe') && admin && (
            <>
              <NotificationsDropdown
                notifications={notifications}
                unreadCount={unreadCount}
                onMarkRead={onMarkNotificationRead}
                onMarkAllRead={onMarkAllNotificationsRead}
                onRequestClick={onRequestClick}
              />
              <div className="flex items-center gap-2 pl-2 pr-2 sm:pr-3 py-1 rounded-lg bg-[#F5F7FB] border border-[#E5EAF1]">
                <div
                  className={`w-7 h-7 rounded-md font-bold text-[10px] flex items-center justify-center shrink-0 ${
                    role === 'coe'
                      ? 'bg-[#1E3A5F] text-[#F6C453]'
                      : 'bg-[#3156A5] text-white'
                  }`}
                >
                  {role === 'coe' ? 'COE' : 'STF'}
                </div>
                <div className="hidden md:flex flex-col text-left leading-tight">
                  <span className="text-xs font-semibold text-[#1F2937] max-w-[150px] truncate">
                    {admin.name}
                  </span>
                  <span className="text-[10px] font-medium text-[#3156A5]">
                    {ROLE_LABEL[role]}
                  </span>
                </div>
              </div>
            </>
          )}

          {!isLoggedIn && onOpenLoginModal && (
            <button
              type="button"
              onClick={onOpenLoginModal}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[#3156A5] hover:bg-[#27468A] text-white transition-colors"
            >
              <User className="w-3.5 h-3.5" />
              <span>Portal Sign In</span>
            </button>
          )}

          {isLoggedIn && (
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#64748B] hover:text-[#DC5454] hover:bg-[#DC5454]/8 border border-[#E5EAF1] transition-colors"
              title="Sign Out"
              aria-label="Sign out"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Sign out</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
