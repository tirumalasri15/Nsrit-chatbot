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
  ShieldCheck,
  LogOut,
  X,
} from 'lucide-react';
import { AdminProfile } from '../../types';

interface AdminSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  admin: AdminProfile;
  pendingCount?: number;
  dispatchCount?: number;
  onLogout: () => void;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({
  currentTab,
  onSelectTab,
  admin,
  pendingCount = 0,
  dispatchCount = 0,
  onLogout,
  isOpenMobile = false,
  onCloseMobile,
}) => {
  const mainItems = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'approve', label: 'Certificates to Approve', icon: FileCheck2, badge: pendingCount, badgeTone: 'warning' as const },
    { id: 'students', label: 'Students List', icon: Users },
    { id: 'requests', label: 'Student Requests', icon: Inbox },
    { id: 'announcements', label: 'Announcements', icon: Megaphone },
    { id: 'helpdesk', label: 'Help Desk', icon: Headphones },
    { id: 'dispatch', label: 'Dispatch & Tracking', icon: Truck, badge: dispatchCount, badgeTone: 'success' as const },
    { id: 'services', label: 'Services & Fees', icon: BadgeIndianRupee },
    { id: 'report', label: 'Daily Report', icon: BarChart3 },
    { id: 'track', label: 'Track Application', icon: Search },
  ];

  const recordItems = [
    { id: 'certificates', label: 'Issued Certificates', icon: Award },
    { id: 'audit', label: 'Audit Trail Logs', icon: History },
  ];

  const handleItemClick = (id: string) => {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  const renderItem = (item: {
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: 'warning' | 'success';
  }) => {
    const Icon = item.icon;
    const isActive = currentTab === item.id;
    return (
      <button
        key={item.id}
        type="button"
        onClick={() => handleItemClick(item.id)}
        className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-[13px] font-medium transition-colors ${
          isActive
            ? 'bg-[#3156A5] text-white shadow-xs'
            : 'text-[#475569] hover:text-[#1E3A5F] hover:bg-[#F5F7FB]'
        }`}
      >
        <span className="flex items-center gap-2.5 min-w-0">
          <Icon
            className={`w-[16px] h-[16px] shrink-0 ${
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
          <span className="text-xs font-semibold text-[#1E3A5F]">COE Portal</span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 rounded-md text-[#64748B] hover:bg-[#F5F7FB]"
            aria-label="Close sidebar"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* COE Identity Card */}
        <div className="p-4 border-b border-[#E5EAF1]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-[#1E3A5F] text-[#F6C453] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-semibold text-[#1F2937] truncate">{admin.name}</p>
              <p className="text-[11px] font-medium text-[#3156A5] truncate">
                {admin.designation || 'Controller of Examinations'}
              </p>
              <p className="text-[10px] font-mono text-[#64748B] truncate mt-0.5">
                {admin.employeeId}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
          <span className="px-3 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block mb-1.5">
            COE Administration
          </span>
          {mainItems.map(renderItem)}

          <div className="pt-3 mt-3 border-t border-[#E5EAF1] space-y-0.5">
            <span className="px-3 text-[10px] font-semibold text-[#64748B] uppercase tracking-wider block mb-1.5">
              Records & Audit
            </span>
            {recordItems.map(renderItem)}
          </div>
        </nav>

        {/* Bottom Office Info & Logout */}
        <div className="p-3 border-t border-[#E5EAF1] bg-[#F5F7FB]/60 space-y-2">
          <div className="px-3 py-2 rounded-lg bg-white border border-[#E5EAF1] text-[11px] text-[#64748B]">
            <span className="font-semibold text-[#1E3A5F] block">Office of the COE</span>
            <span>Room 104 • {admin.department}</span>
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
