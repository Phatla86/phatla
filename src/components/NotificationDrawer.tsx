import React from 'react';
import { Bell, BellOff, BellRing, CheckCheck, X } from 'lucide-react';
import { BrowserNotifPermission } from '../hooks/usePushNotifications';
import { MemberRole, PushNotificationEvent } from '../types/lumio';
import { PWAInstallButton } from './PWAInstallButton';

interface NotificationDrawerProps {
  open: boolean;
  onClose: () => void;
  notifications: PushNotificationEvent[];
  currentStaffId: string;
  currentRole: MemberRole;
  lastReadAt: Date;
  notificationsEnabled: boolean;
  browserPermission: BrowserNotifPermission;
  onRequestBrowserPermission: () => Promise<unknown>;
  onToggleNotificationsEnabled: (enabled: boolean) => Promise<void>;
  onMarkAllRead: () => Promise<void>;
}

function formatNotifTime(date: Date): string {
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const dd = date.getDate();
  const mo = date.getMonth() + 1;
  return `${hh}:${mm} · ${dd}/${mo}`;
}

export const NotificationDrawer: React.FC<NotificationDrawerProps> = ({
  open,
  onClose,
  notifications,
  currentStaffId,
  currentRole,
  lastReadAt,
  notificationsEnabled,
  browserPermission,
  onRequestBrowserPermission,
  onToggleNotificationsEnabled,
  onMarkAllRead,
}) => {
  if (!open) return null;

  const visibleNotifs = notifications.filter(
    (n) =>
      n.targetStaffId === 'all' ||
      n.targetStaffId === currentStaffId ||
      (n.targetStaffId === 'managers' && currentRole === 'manager')
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/45 backdrop-blur-xs">
      <div
        className="flex-1"
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className="w-full max-w-md h-full bg-white dark:bg-[#111827] border-l border-slate-200 dark:border-slate-800 flex flex-col">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Bell className="w-5 h-5 text-teal-700 dark:text-teal-400" />
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
              Thông báo thời gian thực
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng thông báo"
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Push Controls & PWA Install */}
        <div className="px-5 py-4 border-b border-slate-100 dark:border-slate-800 space-y-3 bg-slate-50/70 dark:bg-slate-900/40">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Thông báo đẩy trên thiết bị
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                {browserPermission === 'granted'
                  ? notificationsEnabled
                    ? 'Đang bật · Tự động báo khi đổi ca hoặc gần giờ trực'
                    : 'Đang tạm tắt thông báo'
                  : browserPermission === 'denied'
                    ? 'Trình duyệt đang chặn thông báo — bật lại trong Cài đặt web'
                    : browserPermission === 'unsupported'
                      ? 'Trình duyệt hiện tại chỉ hỗ trợ thông báo trong ứng dụng'
                      : 'Chưa cấp quyền thông báo hệ thống'}
              </p>
            </div>

            {browserPermission === 'granted' ? (
              <button
                type="button"
                onClick={() => void onToggleNotificationsEnabled(!notificationsEnabled)}
                className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer ${
                  notificationsEnabled
                    ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                    : 'border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                }`}
              >
                {notificationsEnabled ? (
                  <>
                    <BellRing className="w-3.5 h-3.5" />
                    <span>Đang bật</span>
                  </>
                ) : (
                  <>
                    <BellOff className="w-3.5 h-3.5" />
                    <span>Đã tắt</span>
                  </>
                )}
              </button>
            ) : (
              browserPermission === 'default' && (
                <button
                  type="button"
                  onClick={() => void onRequestBrowserPermission()}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold shrink-0 cursor-pointer"
                >
                  Cấp quyền
                </button>
              )
            )}
          </div>

          <div className="flex items-center justify-between gap-2 pt-1">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => void onMarkAllRead()}
              className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 inline-flex items-center gap-1.5 cursor-pointer"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Đánh dấu đã đọc</span>
            </button>
          </div>
        </div>

        {/* Feed */}
        <div className="flex-1 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 px-5">
          {visibleNotifs.length === 0 ? (
            <div className="py-16 text-center space-y-2">
              <Bell className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Chưa có thông báo mới.
              </p>
            </div>
          ) : (
            visibleNotifs.map((n) => {
              const unread = n.createdAt.getTime() > lastReadAt.getTime();
              return (
                <div
                  key={n.id}
                  className={`py-4 space-y-1 ${
                    unread ? 'opacity-100' : 'opacity-80'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {n.title}
                      {unread && (
                        <span className="ml-2 text-[11px] font-semibold text-teal-700 dark:text-teal-400">
                          · Mới
                        </span>
                      )}
                    </p>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                    {n.body}
                  </p>
                  <p className="text-[11px] text-slate-400 dark:text-slate-500 font-mono tabular-nums">
                    {n.actorName} · {formatNotifTime(n.createdAt)}
                  </p>
                </div>
              );
            })
          )}
        </div>
      </aside>
    </div>
  );
};
