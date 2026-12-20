import React from 'react';
import {
  LayoutDashboard,
  FilePlus2,
  FileText,
  FolderOpen,
  Megaphone,
  Headphones,
  Bell,
  X,
} from 'lucide-react';
import { StudentProfile } from '../../types';

interface StudentSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  student: StudentProfile;
  unreadCount?: number;
  isOpenMobile?: boolean;
  onCloseMobile?: () => void;
}

export const StudentSidebar: React.FC<StudentSidebarProps> = ({
  currentTab,
  onSelectTab,
  unreadCount = 0,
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
        aria-label="Student navigation"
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
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold leading-none shrink-0 ${
                      isActive ? 'bg-white text-[#3156A5]' : 'bg-[#DC5454] text-white'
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
