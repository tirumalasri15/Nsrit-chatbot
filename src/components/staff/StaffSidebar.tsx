import React from 'react';
import {
  LayoutDashboard,
  FileText,
  FileCheck2,
  Award,
  Users,
  Bell,
  Search,
  LogOut,
  X,
  UserCheck,
} from 'lucide-react';
import { StaffProfile } from '../../types';

interface StaffSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  staff: StaffProfile;
  verificationCount?: number;
  notificationCount?: number;
  onLogout: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const StaffSidebar: React.FC<StaffSidebarProps> = ({
  currentTab,
  onSelectTab,
  staff,
  verificationCount = 0,
  notificationCount = 0,
  onLogout,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  // Exact required navigation order
  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'applications', label: 'Applications', icon: FileText },
    {
      id: 'verification',
      label: 'Document Verification',
      icon: FileCheck2,
      badge: verificationCount,
      badgeTone: 'warning' as const,
    },
    { id: 'certificates', label: 'Verified Certificates', icon: Award },
    { id: 'students', label: 'Students', icon: Users },
    {
      id: 'notifications',
      label: 'Notifications',
      icon: Bell,
      badge: notificationCount,
      badgeTone: 'danger' as const,
    },
    { id: 'track', label: 'Track Application', icon: Search },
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
          <span className="text-xs font-semibold text-[#1E3A5F]">Staff Portal</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded-md text-[#64748B] hover:bg-[#F5F7FB]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Staff Mini Identity Card */}
        <div className="p-4 border-b border-[#E5EAF1]">
          <div className="flex items-center gap-3">
            {staff.avatarUrl ? (
              <img
                src={staff.avatarUrl}
                alt={staff.name}
                className="w-10 h-10 rounded-lg object-cover border border-[#E5EAF1] shrink-0"
              />
            ) : (
              <div className="w-10 h-10 rounded-lg bg-[#3156A5]/10 text-[#3156A5] border border-[#3156A5]/20 flex items-center justify-center shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1F2937] truncate">{staff.name}</p>
              <p className="text-[11px] font-medium text-[#3156A5] truncate">
                {staff.designation}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] truncate mt-0.5">
                {staff.employeeId}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <span className="px-3 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block mb-2">
            Staff Menu
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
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
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
                      isActive
                        ? 'bg-white text-[#3156A5]'
                        : item.badgeTone === 'danger'
                        ? 'bg-[#DC5454] text-white'
                        : 'bg-[#D99A28]/18 text-[#9A670E]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Office Info & Logout */}
        <div className="p-3 border-t border-[#E5EAF1] bg-[#F5F7FB]/60 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-white border border-[#E5EAF1] text-[11px] text-[#64748B]">
            <span className="font-semibold text-[#1E3A5F] block">{staff.department}</span>
            <span>Verification Desk • Room 104</span>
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
