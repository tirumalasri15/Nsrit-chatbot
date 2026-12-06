import React from 'react';
import {
  LayoutDashboard,
  FileCheck2,
  FilePlus,
  Award,
  Search,
  Bell,
  HelpCircle,
  BookOpen,
  Bot,
  User,
  LogOut,
  ChevronRight,
  ShieldCheck,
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
    { id: 'requests', label: 'My Requests', icon: FileCheck2 },
    { id: 'apply', label: 'Apply for Service', icon: FilePlus, highlight: true },
    { id: 'certificates', label: 'Certificates & Downloads', icon: Award },
    { id: 'track', label: 'Track Request', icon: Search },
    { id: 'catalog', label: 'Services Guide', icon: BookOpen },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadCount },
    { id: 'faqs', label: 'FAQs & Help', icon: HelpCircle },
    { id: 'assistant', label: 'EMS Assistant', icon: Bot, isAi: true },
    { id: 'profile', label: 'Student Profile', icon: User },
  ];

  const handleItemClick = (id: string) => {
    onSelectTab(id);
    if (onCloseMobile) onCloseMobile();
  };

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          onClick={onCloseMobile}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden"
        />
      )}

      <aside
        className={`fixed top-16 bottom-0 left-0 z-40 w-64 bg-slate-900 text-slate-300 border-r border-slate-800 flex flex-col transition-transform duration-200 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Student Mini Card */}
        <div className="p-4 border-b border-slate-800/80 bg-slate-950/40">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white font-bold flex items-center justify-center text-sm shadow-md shadow-blue-600/20 shrink-0">
              {student.name.charAt(0)}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-bold text-white truncate">{student.name}</p>
              <p className="text-[11px] font-mono text-blue-400 font-semibold">{student.rollNumber}</p>
              <p className="text-[10px] text-slate-400 truncate mt-0.5">{student.branchCode} • {student.regulation}</p>
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          <span className="px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
            Student Examination Services
          </span>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = currentTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => handleItemClick(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                    : item.highlight
                    ? 'text-blue-300 bg-blue-950/40 hover:bg-blue-900/40 border border-blue-800/40'
                    : item.isAi
                    ? 'text-amber-300 hover:bg-slate-800/80'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <div className="flex items-center gap-2.5">
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive
                        ? 'text-white'
                        : item.isAi
                        ? 'text-amber-400'
                        : item.highlight
                        ? 'text-blue-400'
                        : 'text-slate-400'
                    }`}
                  />
                  <span>{item.label}</span>
                </div>

                {item.badge !== undefined && item.badge > 0 && (
                  <span className="px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-blue-500 text-white">
                    {item.badge}
                  </span>
                )}

                {item.highlight && !isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Support & Sign Out */}
        <div className="p-3 border-t border-slate-800 bg-slate-950/40 space-y-1">
          <div className="px-3 py-2 rounded-xl bg-slate-800/50 border border-slate-700/50 text-[11px] text-slate-400">
            <span className="font-semibold text-slate-300 block mb-0.5">Examination Cell Help</span>
            <span>Room 104 • ext 104</span>
          </div>

          <button
            onClick={onLogout}
            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-950/30 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};
