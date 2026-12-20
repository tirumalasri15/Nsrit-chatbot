import React from 'react';
import {
  LayoutDashboard,
  FileCheck2,
  Users,
  Inbox,
  Megaphone,
  Headphones,
  Truck,
  BadgeIndianRupee,
  BarChart3,
  Search,
  Award,
  History,
  X,
} from 'lucide-react';
import { AdminProfile } from '../../types';

interface AdminSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  admin: AdminProfile;
  pendingCount?: number;
  dispatchCount?: number;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentTab,
  onSelectTab,
  pendingCount = 0,
  dispatchCount = 0,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const navItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    {
      id: 'approve',
      label: 'Certificates to Approve',
      icon: FileCheck2,
      badge: pendingCount,
      badgeTone: 'warning' as const,
    },
    { id: 'students', label: 'Student List', icon: Users },
    { id: 'requests', label: 'Student Requests', icon: Inbox },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'helpdesk', label: 'Help Desk', icon: Headphones },
    {
      id: 'dispatch',
      label: 'Dispatch & Collection',
      icon: Truck,
      badge: dispatchCount,
      badgeTone: 'success' as const,
    },
    { id: 'services', label: 'Services & Fees', icon: BadgeIndianRupee },
    { id: 'report', label: 'Daily Report', icon: BarChart3 },
    { id: 'track', label: 'Track Application', icon: Search },
    { id: 'certificates', label: 'Issued Certificates', icon: Award },
    { id: 'audit', label: 'Audit Trail Logs', icon: History },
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
        aria-label="COE navigation"
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-white border-r border-[#E5EAF1] flex flex-col transition-transform duration-200 lg:translate-x-0 no-print ${
          isOpenMobile ? 'translate-x-0 shadow-xl' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between px-4 py-3 border-b border-[#E5EAF1] lg:hidden">
          <span className="text-xs font-semibold text-[#1E3A5F]">Navigation</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded-md text-[#64748B] hover:bg-[#F5F7FB]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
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
                        : item.badgeTone === 'success'
                        ? 'bg-[#16845B]/12 text-[#16845B]'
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
      </aside>
    </>
  );
};
