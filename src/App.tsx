import React, { useEffect, useMemo, useState } from 'react';
import {
  Bell,
  CalendarDays,
  CheckSquare,
  Clock,
  Eye,
  FileSpreadsheet,
  LogOut,
  Moon,
  Sun,
  X,
} from 'lucide-react';
import { AuthGate } from './components/AuthGate';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotificationDrawer } from './components/NotificationDrawer';
import { OfflineIndicator, PWAInstallButton } from './components/PWAInstallButton';
import { SheetSyncView } from './components/SheetSyncView';
import { TasksView } from './components/TasksView';
import { TodayView } from './components/TodayView';
import { WeeklyScheduleView } from './components/WeeklyScheduleView';
import { useLumioWorkspace } from './hooks/useLumioWorkspace';
import { usePushNotifications } from './hooks/usePushNotifications';
import { useTheme } from './hooks/useTheme';
import { getLocalIsoDate } from './lib/lumioSeed';
import { MemberRole } from './types/lumio';

type NavTab = 'today' | 'schedule' | 'tasks' | 'sync';

function AppShell() {
  const { theme, toggleTheme } = useTheme();
  const ws = useLumioWorkspace();

  const [activeTab, setActiveTab] = useState<NavTab>('today');
  const [notifDrawerOpen, setNotifDrawerOpen] = useState(false);
  const [taskModalOpen, setTaskModalOpen] = useState(false);
  const [taskPresetDate, setTaskPresetDate] = useState(getLocalIsoDate());
  const [previewAsEmployee, setPreviewAsEmployee] = useState(false);
  const [showProfileSheet, setShowProfileSheet] = useState(false);

  const actualRole: MemberRole = ws.member?.role || 'employee';
  const effectiveRole: MemberRole =
    actualRole === 'manager' && previewAsEmployee ? 'employee' : actualRole;

  const currentStaffId = ws.member?.staffId || 'phat';
  const currentStaffName = ws.member?.staffName || ws.user?.displayName || 'Thành viên';

  const todayIso = getLocalIsoDate();
  const todayShift = useMemo(
    () => ws.shifts.find((s) => s.date === todayIso && s.staffId === currentStaffId),
    [ws.shifts, todayIso, currentStaffId]
  );

  const pushNotifs = usePushNotifications({
    notifications: ws.notifications,
    currentStaffId,
    currentRole: effectiveRole,
    todayShift,
    enabledInProfile: ws.member?.notificationsEnabled ?? true,
  });

  const unreadCount = useMemo(() => {
    if (!ws.member) return 0;
    const readTime = ws.member.lastReadNotifAt.getTime();
    return ws.notifications.filter(
      (n) =>
        n.createdAt.getTime() > readTime &&
        (n.targetStaffId === 'all' ||
          n.targetStaffId === currentStaffId ||
          (n.targetStaffId === 'managers' && effectiveRole === 'manager'))
    ).length;
  }, [ws.member, ws.notifications, currentStaffId, effectiveRole]);

  useEffect(() => {
    if (ws.lastSyncError) {
      pushNotifs.pushToast({
        title: 'Đồng bộ Google Sheet chưa thành công',
        body: ws.lastSyncError,
        tone: 'warning',
      });
    }
  }, [ws.lastSyncError, pushNotifs.pushToast]);

  if (!ws.authReady || (ws.user && ws.memberLoading)) {
    return (
      <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 rounded-xl bg-teal-700 text-white font-display font-bold text-lg flex items-center justify-center mx-auto">
            L
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Đang đồng bộ lịch làm việc Lumio...
          </p>
        </div>
      </div>
    );
  }

  if (!ws.user || !ws.member) {
    return (
      <AuthGate
        user={ws.user}
        isBootstrappedAdmin={ws.isBootstrappedAdmin}
        busyAction={ws.busyAction}
        theme={theme}
        onToggleTheme={toggleTheme}
        onSignIn={ws.signInWithGoogle}
        onSignOut={ws.logout}
        onInitWorkspace={ws.initializeAndSeedWorkspace}
        onJoinWorkspace={ws.joinWorkspaceWithCode}
      />
    );
  }

  const navItems: { id: NavTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'today', label: 'Hôm nay', icon: <Clock className="w-5 h-5" /> },
    { id: 'schedule', label: 'Lịch tuần', icon: <CalendarDays className="w-5 h-5" /> },
    { id: 'tasks', label: 'Công việc', icon: <CheckSquare className="w-5 h-5" /> },
    {
      id: 'sync',
      label: 'Đồng bộ',
      icon: <FileSpreadsheet className="w-5 h-5" />,
    },
  ];

  const handleOpenNewTaskModal = (dateStr: string) => {
    setTaskPresetDate(dateStr);
    setActiveTab('tasks');
    setTaskModalOpen(true);
  };

  const handleSyncNow = async () => {
    const outcome = await ws.syncFromGoogleSheet();
    if (outcome.ok && outcome.status === 'no_changes') {
      pushNotifs.pushToast({
        title: 'Lịch làm việc đã mới nhất',
        body: outcome.message,
        tone: 'info',
      });
    } else if (outcome.ok && outcome.status === 'updated') {
      pushNotifs.pushToast({
        title: 'Đã đồng bộ ca mới từ Sheet',
        body: outcome.message,
        tone: 'success',
      });
    }
  };

  const handleOpenNotifDrawer = () => {
    setNotifDrawerOpen(true);
    if (unreadCount > 0) {
      void ws.markAllNotificationsRead();
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 flex">
      {/* Desktop / Tablet Sidebar (>= md) */}
      <aside className="hidden md:flex md:w-60 lg:w-64 md:flex-col md:fixed md:inset-y-0 bg-white dark:bg-[#0E1422] border-r border-slate-200 dark:border-slate-800/90 z-30">
        <div className="h-14 px-5 flex items-center gap-2.5 border-b border-slate-100 dark:border-slate-800/80">
          <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center font-display font-bold text-base shrink-0">
            L
          </div>
          <span className="font-display font-bold text-base tracking-tight whitespace-nowrap truncate">
            Lumio WorkSync
          </span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-xl flex items-center justify-between gap-2 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200 font-semibold'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && (
                  <span className="font-mono tabular-nums text-xs font-semibold text-amber-700 dark:text-amber-400">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-100 dark:border-slate-800/80 space-y-3">
          {actualRole === 'manager' && (
            <button
              type="button"
              onClick={() => setPreviewAsEmployee((v) => !v)}
              className={`w-full min-h-[40px] px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                previewAsEmployee
                  ? 'border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                  : 'border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50'
              }`}
            >
              <Eye className="w-4 h-4 shrink-0" />
              <span className="truncate">
                {previewAsEmployee ? 'Đang xem: Nhân viên' : 'Thử góc nhìn Nhân viên'}
              </span>
            </button>
          )}

          <PWAInstallButton />

          <div className="flex items-center justify-between gap-2 pt-1">
            <button
              type="button"
              onClick={() => setShowProfileSheet(true)}
              className="min-w-0 text-left hover:opacity-80 cursor-pointer"
            >
              <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentStaffName}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                {effectiveRole === 'manager' ? 'Quản lý' : 'Nhân viên'} · {ws.member.branch}
              </p>
            </button>
            <button
              type="button"
              onClick={() => void ws.logout()}
              aria-label="Đăng xuất"
              title="Đăng xuất"
              className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 md:pl-60 lg:pl-64 flex flex-col min-w-0">
        {/* Top Bar (Compact 52px on mobile, 56px on tablet/desktop) */}
        <header className="sticky top-0 z-30 h-[52px] md:h-14 bg-white/90 dark:bg-[#090D16]/90 backdrop-blur-md border-b border-slate-200/90 dark:border-slate-800/90 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="md:hidden w-7 h-7 rounded-lg bg-teal-700 text-white flex items-center justify-center font-display font-bold text-sm shrink-0">
              L
            </div>
            <span className="md:hidden font-display font-bold text-sm tracking-tight whitespace-nowrap truncate">
              Lumio WorkSync
            </span>
            <span className="hidden md:inline text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">
              {ws.workspace?.branch || 'Chi nhánh 3/2'} · {ws.staffList.length} nhân sự Sale
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Chuyển sang chế độ sáng' : 'Chuyển sang chế độ tối'}
              className="min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={handleOpenNotifDrawer}
              aria-label="Mở thông báo"
              className="relative min-h-[42px] min-w-[42px] flex items-center justify-center rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-teal-700 text-white text-[10px] font-mono font-bold flex items-center justify-center tabular-nums">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setShowProfileSheet(true)}
              aria-label="Hồ sơ cá nhân"
              className="md:hidden min-h-[40px] px-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap cursor-pointer"
            >
              {currentStaffName}
            </button>
          </div>
        </header>

        {/* Scrollable Workspace Content */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 md:pb-10">
          {activeTab === 'today' && (
            <TodayView
              currentStaffId={currentStaffId}
              currentStaffName={currentStaffName}
              staffList={ws.staffList}
              shifts={ws.shifts}
              tasks={ws.tasks}
              sheetUrl={ws.workspace?.sheetUrl || ''}
              syncingSheet={ws.syncingSheet}
              notifPermission={pushNotifs.permission}
              onRequestNotifPermission={pushNotifs.requestPermission}
              onToggleChecklistItem={ws.toggleTaskChecklistItem}
              onSetTaskStatus={ws.setTaskStatus}
              onOpenNewTaskModal={handleOpenNewTaskModal}
              onSyncNow={handleSyncNow}
              onGoToWeeklySchedule={() => setActiveTab('schedule')}
              onGoToSheetSettings={() => setActiveTab('sync')}
            />
          )}

          {activeTab === 'schedule' && (
            <WeeklyScheduleView
              currentStaffId={currentStaffId}
              staffList={ws.staffList}
              shifts={ws.shifts}
              sheetUrl={ws.workspace?.sheetUrl || ''}
              lastSyncedAt={ws.workspace?.lastSyncedAt}
              lastSyncSummary={ws.workspace?.lastSyncSummary || ''}
              syncingSheet={ws.syncingSheet}
              onSyncNow={handleSyncNow}
              onGoToSheetSettings={() => setActiveTab('sync')}
            />
          )}

          {activeTab === 'tasks' && (
            <TasksView
              currentUid={ws.user.uid}
              currentStaffId={currentStaffId}
              effectiveRole={effectiveRole}
              staffList={ws.staffList}
              tasks={ws.tasks}
              onToggleChecklistItem={ws.toggleTaskChecklistItem}
              onSetTaskStatus={ws.setTaskStatus}
              onDeleteTask={ws.deleteTask}
              onCreateTask={ws.createTask}
              modalOpen={taskModalOpen}
              presetDate={taskPresetDate}
              onOpenModal={(d) => {
                setTaskPresetDate(d);
                setTaskModalOpen(true);
              }}
              onCloseModal={() => setTaskModalOpen(false)}
            />
          )}

          {activeTab === 'sync' && (
            <SheetSyncView
              currentUid={ws.user.uid}
              actualRole={actualRole}
              workspace={ws.workspace}
              membersList={ws.membersList}
              notifications={ws.notifications}
              syncingSheet={ws.syncingSheet}
              lastSyncError={ws.lastSyncError}
              notificationsEnabled={ws.member.notificationsEnabled}
              browserPermission={pushNotifs.permission}
              onPreviewSheetUrl={ws.previewGoogleSheetUrl}
              onSyncSheetUrl={ws.syncFromGoogleSheet}
              onRequestBrowserPermission={pushNotifs.requestPermission}
              onToggleNotificationsEnabled={ws.toggleNotificationsEnabled}
              onUpdateMemberRole={ws.updateMemberRole}
            />
          )}
        </main>
      </div>

      {/* Mobile Fixed Bottom Thumb Navigation (< md, compact <= 60px + safe area) */}
      <nav
        aria-label="Điều hướng chính"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/92 dark:bg-[#0E1422]/92 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-[58px]">
          {navItems.map((item) => {
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active
                    ? 'text-teal-700 dark:text-teal-400 font-semibold'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span className="relative">
                  {item.icon}
                  {item.count !== undefined && (
                    <span className="absolute -top-1 -right-2 min-w-[14px] h-3.5 px-1 rounded-full bg-amber-600 text-white text-[9px] font-mono font-bold flex items-center justify-center">
                      {item.count}
                    </span>
                  )}
                </span>
                <span className="text-[11px] tracking-tight whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Real-time Push Toast Stack */}
      {pushNotifs.toasts.length > 0 && (
        <div className="fixed top-16 right-4 left-4 sm:left-auto sm:w-88 z-50 space-y-2 pointer-events-none">
          {pushNotifs.toasts.map((toast) => (
            <div
              key={toast.id}
              className="pointer-events-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-lg p-3.5 flex items-start justify-between gap-3"
            >
              <div className="min-w-0">
                <p className="text-xs font-bold text-slate-900 dark:text-slate-100">
                  {toast.title}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                  {toast.body}
                </p>
              </div>
              <button
                type="button"
                onClick={() => pushNotifs.dismissToast(toast.id)}
                aria-label="Đóng thông báo"
                className="min-h-[32px] min-w-[32px] flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Profile / Identity & Mobile Quick Actions Sheet */}
      {showProfileSheet && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                  {currentStaffName}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {actualRole === 'manager' ? 'Quản lý' : 'Nhân viên'} · {ws.member.branch}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowProfileSheet(false)}
                aria-label="Đóng"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <p className="text-xs font-medium text-slate-600 dark:text-slate-400">
                Đổi hồ sơ nhân sự đang xem
              </p>
              <div className="grid grid-cols-3 gap-2">
                {ws.staffList.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => {
                      void ws.updateMyStaffIdentity(s.id, s.name);
                      setShowProfileSheet(false);
                    }}
                    className={`min-h-[40px] px-2.5 py-1.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                      s.id === currentStaffId
                        ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 text-teal-800 dark:text-teal-200'
                        : 'border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {s.name}
                  </button>
                ))}
              </div>
            </div>

            {actualRole === 'manager' && (
              <button
                type="button"
                onClick={() => setPreviewAsEmployee((v) => !v)}
                className="w-full min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>
                  {previewAsEmployee ? 'Quay lại quyền Quản lý' : 'Xem thử giao diện Nhân viên'}
                </span>
              </button>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <PWAInstallButton compact />
              <button
                type="button"
                onClick={() => void ws.logout()}
                className="min-h-[44px] px-4 rounded-xl border border-rose-200 dark:border-rose-900/70 text-xs font-semibold text-rose-600 dark:text-rose-400 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Đăng xuất</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Notification Slide-over Drawer */}
      <NotificationDrawer
        open={notifDrawerOpen}
        onClose={() => setNotifDrawerOpen(false)}
        notifications={ws.notifications}
        currentStaffId={currentStaffId}
        currentRole={effectiveRole}
        lastReadAt={ws.member.lastReadNotifAt}
        notificationsEnabled={ws.member.notificationsEnabled}
        browserPermission={pushNotifs.permission}
        onRequestBrowserPermission={pushNotifs.requestPermission}
        onToggleNotificationsEnabled={ws.toggleNotificationsEnabled}
        onMarkAllRead={ws.markAllNotificationsRead}
      />

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
