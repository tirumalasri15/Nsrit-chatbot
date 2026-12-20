import React, { useState, useRef, useEffect } from 'react';
import { Bell, CheckCheck, ExternalLink } from 'lucide-react';
import { NotificationItem } from '../../types';
import { DataStore } from '../../services/store';

interface NotificationsDropdownProps {
  notifications: NotificationItem[];
  unreadCount?: number;
  studentId?: string;
  onMarkRead?: (id: string) => void;
  onMarkAllRead?: () => void;
  onRequestClick?: (requestId: string) => void;
}

export const NotificationsDropdown: React.FC<NotificationsDropdownProps> = ({
  notifications,
  unreadCount: propUnreadCount,
  studentId,
  onMarkRead,
  onMarkAllRead,
  onRequestClick,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const unreadCount =
    propUnreadCount !== undefined
      ? propUnreadCount
      : notifications.filter((n) => !n.isRead).length;

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleMarkAllRead = () => {
    if (onMarkAllRead) {
      onMarkAllRead();
    } else if (studentId) {
      DataStore.markAllNotificationsRead(studentId);
    }
  };

  const handleItemClick = (n: NotificationItem) => {
    if (onMarkRead) {
      onMarkRead(n.id);
    } else {
      DataStore.markNotificationRead(n.id);
    }
    if (n.requestId && onRequestClick) {
      onRequestClick(n.requestId);
      setIsOpen(false);
    }
  };

  const formatTime = (iso: string) => {
    try {
      const d = new Date(iso);
      const now = new Date();
      const diffHrs = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60));
      if (diffHrs < 1) return 'Just now';
      if (diffHrs < 24) return `${diffHrs}h ago`;
      return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
    } catch {
      return '';
    }
  };

  const typeDot = (type: NotificationItem['type'], isRead: boolean) => {
    if (isRead) return 'bg-transparent border border-[#E5EAF1]';
    if (type === 'success') return 'bg-[#16845B]';
    if (type === 'warning') return 'bg-[#D99A28]';
    if (type === 'danger') return 'bg-[#DC5454]';
    return 'bg-[#3156A5]';
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2 rounded-lg text-[#64748B] hover:text-[#1E3A5F] hover:bg-[#F5F7FB] transition-colors focus:outline-none focus:ring-2 focus:ring-[#3156A5]/20"
        title="Notifications"
        aria-label="View notifications"
      >
        <Bell className="w-[18px] h-[18px]" />
        {unreadCount > 0 && (
          <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#DC5454] text-[10px] font-bold text-white">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-xl bg-white border border-[#E5EAF1] shadow-xl shadow-[#1E3A5F]/10 z-50 overflow-hidden">
          <div className="flex items-center justify-between px-4 py-3 bg-[#F5F7FB] border-b border-[#E5EAF1]">
            <div className="flex items-center gap-2">
              <h4 className="text-sm font-semibold text-[#1F2937]">Notifications</h4>
              {unreadCount > 0 && (
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#3156A5]/10 text-[#3156A5]">
                  {unreadCount} new
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="text-xs text-[#3156A5] hover:text-[#1E3A5F] font-medium flex items-center gap-1 transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                Mark all read
              </button>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto divide-y divide-[#E5EAF1]">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-[#64748B]">
                <Bell className="w-7 h-7 mx-auto mb-2 text-[#94A3B8] stroke-[1.5]" />
                <p className="text-xs font-medium text-[#1F2937]">No notifications yet</p>
                <p className="text-[11px] text-[#64748B] mt-0.5">Status updates will appear here</p>
              </div>
            ) : (
              notifications.map((item) => (
                <div
                  key={item.id}
                  onClick={() => handleItemClick(item)}
                  className={`p-3.5 hover:bg-[#F5F7FB] transition-colors cursor-pointer text-left ${
                    !item.isRead ? 'bg-[#3156A5]/[0.03]' : ''
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${typeDot(item.type, item.isRead)}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-[#1F2937] truncate">{item.title}</p>
                        <span className="text-[10px] text-[#64748B] shrink-0">
                          {formatTime(item.createdAt)}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#64748B] line-clamp-2 mt-0.5 leading-relaxed">
                        {item.message}
                      </p>
                      {item.requestId && (
                        <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold text-[#3156A5] hover:underline">
                          Track Request: {item.requestId}
                          <ExternalLink className="w-2.5 h-2.5" />
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          <div className="px-4 py-2.5 bg-[#F5F7FB] border-t border-[#E5EAF1] text-center">
            <span className="text-[11px] text-[#64748B]">
              NSRIT Examination Cell • Academic Updates
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
