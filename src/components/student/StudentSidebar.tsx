import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  FolderOpen,
  Megaphone,
  Headphones,
  Bell,
  User,
  LogOut,
  X,
} from 'lucide-react';
import { StudentProfile } from '../../types';

interface StudentSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  student: StudentProfile;
  unreadCount?: number;
  onLogout: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  currentTab,
  onSelectTab,
  student,
  unreadCount = 0,
  onLogout,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'apply', label: 'Apply', icon: FilePlus2 },
    { id: 'requests', label: 'My Applications', icon: FileText },
    { id: 'certificates', label: 'Documents', icon: FolderOpen },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'helpdesk', label: 'Help Desk', icon: Headphones },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
  ];

  const handleItemClick = (id: string) => {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-[#1E3A5F]/35 backdrop-blur-[1px] lg:hidden"
        />
      )}

      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-white border-r border-[#E5EAF1] flex flex-col transition-transform duration-200 lg:translate-x-0 no-print ${
          isOpenMobile ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        {/* Mobile Close Header */}
        <div className="flex items-center justify-between px-4 py-2.5 border-b border-[#E5EAF1] lg:hidden">
          <span className="text-xs font-semibold text-[#1E3A5F]">Student Portal</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded-md text-[#64748B] hover:bg-[#F5F7FB]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Student Profile Summary */}
        <button
          type="button"
          onClick={() => handleItemClick('profile')}
          className="p-4 border-b border-[#E5EAF1] text-left hover:bg-[#F5F7FB] transition-colors"
        >
          <div className="flex items-center gap-3">
            {student.avatarUrl ? (
              <img
                src={student.avatarUrl}
                alt={student.name}
                className="w-10 h-10 rounded-lg object-cover border border-[#E5EAF1] shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-[#1E3A5F] text-white font-semibold flex items-center justify-center text-sm shrink-0">
                {student.name.charAt(0)}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1F2937] truncate">{student.name}</p>
              <p className="text-[11px] font-mono font-medium text-[#3156A5] mt-0.5 truncate">
                {student.rollNumber}
              </p>
              <p className="text-[10px] text-[#64748B] truncate mt-0.5">
                {student.branchCode} • {student.regulation}
              </p>
            </div>
          </div>
        </button>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <span className="px-3 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block mb-2">
            Student Menu
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              currentTab === item.id ||
              (item.id === 'requests' && currentTab === 'track');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors ${
                  isActive
                    ? 'bg-[#3156A5] text-white shadow-xs'
                    : 'text-[#475569] hover:text-[#1E3A5F] hover:bg-[#F5F7FB]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon
                    className={`w-[17px] h-[17px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#64748B]'
                    }`}
                  />
                  <span className="truncate">{item.label}</span>
                </span>

                {item.badge !== undefined && item.badge > 0 && (
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none ${
                      isActive ? 'bg-white text-[#3156A5]' : 'bg-[#DC5454] text-white'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}

          <div className="pt-3 mt-3 border-t border-[#E5EAF1]">
            <button
              type="button"
              onClick={() => handleItemClick('profile')}
              className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors ${
                currentTab === 'profile'
                  ? 'bg-[#3156A5] text-white shadow-xs'
                  : 'text-[#475569] hover:text-[#1E3A5F] hover:bg-[#F5F7FB]'
              }`}
            >
              <User
                className={`w-[17px] h-[17px] shrink-0 ${
                  currentTab === 'profile' ? 'text-white' : 'text-[#64748B]'
                }`}
              />
              <span>My Profile</span>
            </button>
          </div>
        </nav>

        {/* Bottom Office Info & Logout */}
        <div className="p-3 border-t border-[#E5EAF1] space-y-2 bg-[#F5F7FB]/60">
          <div className="px-3 py-2.5 rounded-lg bg-white border border-[#E5EAF1] text-[11px] text-[#64748B]">
            <span className="font-semibold text-[#1E3A5F] block">Examination Cell</span>
            <span>Room 104 • Mon–Sat, 9:30–4:30</span>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-[#DC5454] hover:bg-[#DC5454]/8 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
