import { useCallback, useEffect, useRef, useState } from 'react';
import { getLocalIsoDate, parseTimeToMinutes } from '../lib/lumioSeed';
import {
  MemberRole,
  PushNotificationEvent,
  SHIFT_META,
  ShiftEntry,
} from '../types/lumio';

export type BrowserNotifPermission = NotificationPermission | 'unsupported';

export interface InAppToast {
  id: string;
  title: string;
  body: string;
  tone: 'info' | 'warning' | 'success';
}

interface UsePushNotificationsProps {
  notifications: PushNotificationEvent[];
  currentStaffId: string;
  currentRole: MemberRole;
  todayShift: ShiftEntry | undefined;
  enabledInProfile: boolean;
}

export function usePushNotifications({
  notifications,
  currentStaffId,
  currentRole,
  todayShift,
  enabledInProfile,
}: UsePushNotificationsProps) {
  const [permission, setPermission] = useState<BrowserNotifPermission>(() => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      return 'unsupported';
    }
    return Notification.permission;
  });

  const [toasts, setToasts] = useState<InAppToast[]>([]);
  const seenNotifIdsRef = useRef<Set<string>>(new Set());
  const initialHydratedRef = useRef(false);

  const pushToast = useCallback((toast: Omit<InAppToast, 'id'>) => {
    const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 5500);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showNativeNotification = useCallback(
    async (title: string, body: string, tag: string) => {
      if (!enabledInProfile) return;
      if (typeof window === 'undefined' || !('Notification' in window)) return;
      if (Notification.permission !== 'granted') return;

      try {
        if ('serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.getRegistration();
          if (reg) {
            await reg.showNotification(title, {
              body,
              icon: '/pwa-192x192.png',
              badge: '/pwa-192x192.png',
              tag,
            });
            return;
          }
        }
        new Notification(title, {
          body,
          icon: '/pwa-192x192.png',
          tag,
        });
      } catch {
        // Notification API blocked in embedded iframe context; in-app toast still notifies user
      }
    },
    [enabledInProfile]
  );

  const requestPermission = useCallback(async (): Promise<BrowserNotifPermission> => {
    if (typeof window === 'undefined' || !('Notification' in window)) {
      setPermission('unsupported');
      return 'unsupported';
    }
    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      if (result === 'granted') {
        pushToast({
          title: 'Đã bật thông báo đẩy',
          body: 'Bạn sẽ nhận cảnh báo ngay khi có thay đổi ca hoặc việc mới.',
          tone: 'success',
        });
        void showNativeNotification(
          'Lumio WorkSync',
          'Thông báo đẩy theo thời gian thực đã sẵn sàng trên thiết bị của bạn.',
          'lumio-ready'
        );
      }
      return result;
    } catch {
      return permission;
    }
  }, [permission, pushToast, showNativeNotification]);

  // Trigger real-time push alert when new Firestore notifications arrive after initial load
  useEffect(() => {
    if (!initialHydratedRef.current) {
      if (notifications.length > 0) {
        notifications.forEach((n) => seenNotifIdsRef.current.add(n.id));
        initialHydratedRef.current = true;
      } else {
        const timer = window.setTimeout(() => {
          initialHydratedRef.current = true;
        }, 1200);
        return () => window.clearTimeout(timer);
      }
      return;
    }

    const fresh = notifications.filter((n) => !seenNotifIdsRef.current.has(n.id));
    if (fresh.length === 0) return;

    fresh.forEach((n) => {
      seenNotifIdsRef.current.add(n.id);
      const isTargeted =
        n.targetStaffId === 'all' ||
        n.targetStaffId === currentStaffId ||
        (n.targetStaffId === 'managers' && currentRole === 'manager');

      if (!isTargeted) return;

      pushToast({
        title: n.title,
        body: n.body,
        tone: n.type === 'swap_resolved' ? 'success' : 'info',
      });
      void showNativeNotification(n.title, n.body, `notif-${n.id}`);
    });
  }, [notifications, currentStaffId, currentRole, pushToast, showNativeNotification]);

  // Smart Shift & Break & Sunday Schedule local push reminder loop
  useEffect(() => {
    const checkReminders = () => {
      if (!enabledInProfile) return;
      const now = new Date();
      const todayIso = getLocalIsoDate(now);
      const nowMinutes = now.getHours() * 60 + now.getMinutes();

      const fireOncePerDay = (key: string, title: string, body: string, tone: InAppToast['tone']) => {
        const storageKey = `lumio_rem_${todayIso}_${key}`;
        try {
          if (localStorage.getItem(storageKey)) return;
          localStorage.setItem(storageKey, '1');
        } catch {
          // ignore
        }
        pushToast({ title, body, tone });
        void showNativeNotification(title, body, storageKey);
      };

      if (todayShift && todayShift.shiftCode !== 'OFF') {
        const startMin = parseTimeToMinutes(todayShift.startTime);
        const breakStartMin = parseTimeToMinutes(todayShift.breakStart);

        if (startMin > 0 && nowMinutes >= startMin - 30 && nowMinutes < startMin) {
          fireOncePerDay(
            `shift_${todayShift.id}`,
            `Sắp vào ${SHIFT_META[todayShift.shiftCode].label}`,
            `Ca của bạn bắt đầu lúc ${todayShift.startTime} tại ${todayShift.branch}.`,
            'warning'
          );
        }

        if (breakStartMin > 0 && nowMinutes >= breakStartMin - 10 && nowMinutes < breakStartMin) {
          fireOncePerDay(
            `break_${todayShift.id}`,
            'Sắp đến giờ nghỉ giữa ca',
            `Khung nghỉ giữa ca ${todayShift.breakStart} - ${todayShift.breakEnd} chuẩn bị bắt đầu.`,
            'info'
          );
        }
      }

      // Sunday weekly schedule reminder for managers
      if (now.getDay() === 0 && currentRole === 'manager' && nowMinutes >= 9 * 60) {
        fireOncePerDay(
          'sunday_schedule',
          'Nhắc xếp lịch Chủ Nhật',
          'Hôm nay là Chủ Nhật — hãy hoàn tất bảng xếp ca tuần mới cho Chi nhánh 3/2.',
          'warning'
        );
      }
    };

    checkReminders();
    const intervalId = window.setInterval(checkReminders, 30000);
    return () => window.clearInterval(intervalId);
  }, [todayShift, currentRole, enabledInProfile, pushToast, showNativeNotification]);

  return {
    permission,
    requestPermission,
    toasts,
    pushToast,
    dismissToast,
  };
}
