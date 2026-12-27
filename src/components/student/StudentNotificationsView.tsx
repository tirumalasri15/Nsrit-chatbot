import React, { useEffect, useState } from 'react';
import { Bell, BellOff, CheckCheck, ExternalLink } from 'lucide-react';
import { NotificationItem } from '../../types';
import { EmptyState } from '../common/EmptyState';
import {
  disableBrowserPushNotifications,
  enableBrowserPushNotifications,
  getCurrentPushStatus,
} from '../../utils/pushNotifications';

interface StudentNotificationsViewProps {
  notifications: NotificationItem[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onRequestClick: (requestId: string) => void;
}

export const StudentNotificationsView: React.FC<StudentNotificationsViewProps> = ({
  notifications,
  onMarkRead,
  onMarkAllRead,
  onRequestClick,
}) => {
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const [pushState, setPushState] = useState<{
    supported: boolean;
    permission: NotificationPermission | 'unsupported';
    subscribed: boolean;
    serverConfigured: boolean;
  } | null>(null);
  const [pushFeedback, setPushFeedback] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);

  const loadPushStatus = async () => {
    const s = await getCurrentPushStatus();
    setPushState(s);
  };

  useEffect(() => {
    loadPushStatus();
  }, []);

  const handleTogglePush = async () => {
    setPushBusy(true);
    setPushFeedback(null);
    try {
      if (pushState?.subscribed) {
        await disableBrowserPushNotifications();
        setPushFeedback('Browser push notifications disabled.');
      } else {
        const res = await enableBrowserPushNotifications();
        setPushFeedback(res.message);
      }
      await loadPushStatus();
    } catch (err: any) {
      setPushFeedback(err?.message || 'Unable to update push settings.');
    } finally {
      setPushBusy(false);
    }
  };

  const badgeStyle = (type: NotificationItem['type']) => {
    if (type === 'success') return 'bg-[#16845B]/10 text-[#16845B]';
    if (type === 'warning') return 'bg-[#D99A28]/15 text-[#9A670E]';
    if (type === 'danger') return 'bg-[#DC5454]/10 text-[#DC5454]';
    return 'bg-[#3156A5]/10 text-[#3156A5]';
  };

  return (
    <div className="space-y-6 pb-10">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-[#1E3A5F] tracking-tight">
            Notifications
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-0.5">
            {unreadCount > 0
              ? `You have ${unreadCount} unread update${unreadCount > 1 ? 's' : ''} from the Examination Cell.`
              : 'All examination alerts and status updates are read.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-auto">
          {pushState?.supported && (
            <button
              type="button"
              disabled={pushBusy || !pushState.serverConfigured}
              onClick={handleTogglePush}
              className={`px-3.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50 ${
                pushState.subscribed
                  ? 'bg-[#16845B]/10 border-[#16845B]/25 text-[#16845B]'
                  : 'bg-white hover:bg-[#F5F7FB] border-[#E5EAF1] text-[#1E3A5F]'
              }`}
              title={
                !pushState.serverConfigured
                  ? 'Configure VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY on the server to enable browser push.'
                  : undefined
              }
            >
              {pushState.subscribed ? <Bell className="w-3.5 h-3.5" /> : <BellOff className="w-3.5 h-3.5" />}
              <span>
                {!pushState.serverConfigured
                  ? 'Push Key Missing'
                  : pushState.subscribed
                  ? 'Browser Push Active'
                  : 'Enable Browser Push'}
              </span>
            </button>
          )}

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={onMarkAllRead}
              className="px-4 py-2 rounded-lg bg-white hover:bg-[#F5F7FB] border border-[#E5EAF1] text-xs font-semibold text-[#3156A5] flex items-center gap-1.5 transition-colors"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all as read</span>
            </button>
          )}
        </div>
      </div>

      {pushFeedback && (
        <div className="px-4 py-2.5 rounded-xl bg-white border border-[#E5EAF1] text-xs text-[#1E3A5F]">
          {pushFeedback}
        </div>
      )}

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Application submission confirmations, document verification alerts, circulars, and certificate readiness notices will appear here."
        />
      ) : (
        <div className="bg-white rounded-xl border border-[#E5EAF1] divide-y divide-[#E5EAF1] shadow-[0_1px_2px_rgba(30,58,95,0.04)] overflow-hidden">
          {notifications.map((n) => (
            <div
              key={n.id}
              onClick={() => {
                onMarkRead(n.id);
                if (n.requestId) onRequestClick(n.requestId);
              }}
              className={`p-4 sm:p-5 flex items-start gap-3.5 cursor-pointer hover:bg-[#F5F7FB] transition-colors ${
                !n.isRead ? 'bg-[#3156A5]/[0.03]' : ''
              }`}
            >
              <span
                className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                  !n.isRead ? 'bg-[#3156A5]' : 'bg-[#CBD5E1]'
                }`}
              />
              <div className="flex-1 min-w-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <h3 className="text-sm font-semibold text-[#1F2937] truncate">
                      {n.title}
                    </h3>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold capitalize ${badgeStyle(n.type)}`}>
                      {n.type}
                    </span>
                  </div>
                  <span className="text-[11px] text-[#64748B] shrink-0">
                    {new Date(n.createdAt).toLocaleString('en-GB', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                <p className="text-xs text-[#64748B] mt-1 leading-relaxed">{n.message}</p>
                {n.requestId && (
                  <span className="inline-flex items-center gap-1 mt-2 text-xs font-semibold text-[#3156A5]">
                    Open Application {n.requestId}
                    <ExternalLink className="w-3 h-3" />
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
