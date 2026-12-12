import React, { useEffect, useMemo, useState } from 'react';
import {
  BellRing,
  CalendarDays,
  Check,
  CheckSquare,
  Clock,
  Coffee,
  FileSpreadsheet,
  Plus,
  RefreshCw,
  Users,
} from 'lucide-react';
import {
  formatShortDateVn,
  getLocalIsoDate,
  getShiftLiveStatus,
  getVietnameseDayLabel,
} from '../lib/lumioSeed';
import {
  SHIFT_META,
  ShiftEntry,
  StaffProfile,
  WorkTask,
} from '../types/lumio';
import { SHIFT_TONE_CLASSES, ShiftIcon, ShiftTag } from './ShiftBadge';

interface TodayViewProps {
  currentStaffId: string;
  currentStaffName: string;
  staffList: StaffProfile[];
  shifts: ShiftEntry[];
  tasks: WorkTask[];
  sheetUrl: string;
  syncingSheet: boolean;
  notifPermission: NotificationPermission | 'unsupported';
  onRequestNotifPermission: () => Promise<unknown>;
  onToggleChecklistItem: (task: WorkTask, itemId: string) => Promise<void>;
  onSetTaskStatus: (task: WorkTask, status: WorkTask['status']) => Promise<void>;
  onOpenNewTaskModal: (presetDate: string) => void;
  onSyncNow: () => Promise<void>;
  onGoToWeeklySchedule: () => void;
  onGoToSheetSettings: () => void;
}

export const TodayView: React.FC<TodayViewProps> = ({
  currentStaffId,
  currentStaffName,
  staffList,
  shifts,
  tasks,
  sheetUrl,
  syncingSheet,
  notifPermission,
  onRequestNotifPermission,
  onToggleChecklistItem,
  onSetTaskStatus,
  onOpenNewTaskModal,
  onSyncNow,
  onGoToWeeklySchedule,
  onGoToSheetSettings,
}) => {
  const [now, setNow] = useState(() => new Date());
  const [taskScope, setTaskScope] = useState<'mine' | 'all'>('mine');

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const todayIso = getLocalIsoDate(now);
  const todayDayLabel = getVietnameseDayLabel(todayIso);
  const todayShortDate = formatShortDateVn(todayIso);
  const isSunday = now.getDay() === 0;

  const todayShifts = useMemo(
    () => shifts.filter((s) => s.date === todayIso),
    [shifts, todayIso]
  );

  const myTodayShift = useMemo(
    () => todayShifts.find((s) => s.staffId === currentStaffId),
    [todayShifts, currentStaffId]
  );

  const liveTiming = useMemo(
    () => getShiftLiveStatus(myTodayShift, now),
    [myTodayShift, now]
  );

  const todayTasks = useMemo(() => {
    const dayTasks = tasks.filter((t) => t.date === todayIso);
    if (taskScope === 'all') return dayTasks;
    return dayTasks.filter(
      (t) =>
        t.assigneeStaffId === 'all' ||
        t.assigneeStaffId === currentStaffId ||
        (myTodayShift && myTodayShift.shiftCode !== 'OFF' && t.shiftCode === myTodayShift.shiftCode)
    );
  }, [tasks, todayIso, taskScope, currentStaffId, myTodayShift]);

  const completedCount = todayTasks.filter((t) => t.status === 'done').length;

  const myShiftTone = myTodayShift
    ? SHIFT_TONE_CLASSES[myTodayShift.shiftCode]
    : SHIFT_TONE_CLASSES.OFF;

  const currentClockText = `${String(now.getHours()).padStart(2, '0')}:${String(
    now.getMinutes()
  ).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      {/* Header row with unboxed metadata */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {todayDayLabel}, {todayShortDate} · {currentClockText} · Chi nhánh 3/2
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-1 text-balance">
            Xin chào, {currentStaffName}
          </h1>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {notifPermission === 'default' && (
            <button
              type="button"
              onClick={() => void onRequestNotifPermission()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200 text-xs font-semibold inline-flex items-center gap-2 hover:bg-amber-100 dark:hover:bg-amber-950/70 transition-colors cursor-pointer whitespace-nowrap"
            >
              <BellRing className="w-4 h-4 shrink-0" />
              <span>Bật thông báo ca</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onOpenNewTaskModal(todayIso)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>Thêm công việc</span>
          </button>
        </div>
      </div>

      {/* Prompt to link Google Sheet if not yet linked */}
      {!sheetUrl && (
        <div className="rounded-2xl border border-teal-200 dark:border-teal-800/70 bg-teal-50/70 dark:bg-teal-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <FileSpreadsheet className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-teal-950 dark:text-teal-100">
                Chưa gắn đường link Google Sheet lịch làm việc
              </p>
              <p className="text-xs text-teal-800 dark:text-teal-300 mt-0.5">
                Dán link Google Sheet chỉ xem để ứng dụng tự động đồng bộ mỗi khi mở và báo đẩy khi có ca thay đổi.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onGoToSheetSettings}
            className="min-h-[42px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
          >
            Gắn link Sheet
          </button>
        </div>
      )}

      {/* Sunday Schedule Rule Banner */}
      {isSunday && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/90 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <CalendarDays className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                Hôm nay là Chủ Nhật — Kiểm tra lịch tuần mới
              </p>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                Theo quy định Lumio, lịch làm việc tuần mới được cập nhật vào Chủ Nhật trên Google Sheet.
              </p>
            </div>
          </div>
          {sheetUrl && (
            <button
              type="button"
              disabled={syncingSheet}
              onClick={() => void onSyncNow()}
              className="min-h-[40px] px-3.5 py-2 rounded-xl bg-amber-700 hover:bg-amber-800 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60"
            >
              {syncingSheet ? 'Đang kiểm tra...' : 'Đồng bộ ngay'}
            </button>
          )}
        </div>
      )}

      {/* Main 2-column responsive layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: My Shift Today + Team On Duty */}
        <div className="lg:col-span-5 space-y-6">
          {/* Today's Shift Focal Card */}
          <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Ca làm hôm nay · Chỉ đọc theo Sheet
                </p>
                <div className="flex items-center gap-2.5 flex-wrap">
                  <h2 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-50">
                    {myTodayShift ? SHIFT_META[myTodayShift.shiftCode].label : 'Chưa xếp ca'}
                  </h2>
                </div>
              </div>
              {myTodayShift && (
                <div
                  className={`w-11 h-11 rounded-xl border flex items-center justify-center shrink-0 ${myShiftTone.surface} ${myShiftTone.border} ${myShiftTone.accentText}`}
                >
                  <ShiftIcon code={myTodayShift.shiftCode} className="w-5 h-5" />
                </div>
              )}
            </div>

            {myTodayShift && myTodayShift.shiftCode !== 'OFF' ? (
              <div className="grid grid-cols-2 gap-3 pt-1 border-t border-slate-100 dark:border-slate-800/80">
                <div className="pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5" />
                    <span>Giờ làm việc</span>
                  </div>
                  <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {myTodayShift.startTime} – {myTodayShift.endTime}
                  </p>
                </div>
                <div className="pt-3">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Coffee className="w-3.5 h-3.5" />
                    <span>Nghỉ giữa ca</span>
                  </div>
                  <p className="font-mono tabular-nums text-base sm:text-lg font-semibold text-slate-900 dark:text-slate-100 mt-1">
                    {myTodayShift.breakStart} – {myTodayShift.breakEnd}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-600 dark:text-slate-400 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                {myTodayShift
                  ? 'Hôm nay bạn được nghỉ theo bảng xếp ca trên Google Sheet.'
                  : 'Chưa có dữ liệu ca cho ngày hôm nay. Hãy kiểm tra đồng bộ Google Sheet.'}
              </p>
            )}

            {/* Live countdown status line + Quick Sync */}
            <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 px-3.5 py-2.5 flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                  {liveTiming.label}
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                  {liveTiming.detail}
                </p>
              </div>
              {sheetUrl && (
                <button
                  type="button"
                  disabled={syncingSheet}
                  onClick={() => void onSyncNow()}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 inline-flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer disabled:opacity-60"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${syncingSheet ? 'animate-spin' : ''}`} />
                  <span>{syncingSheet ? 'Đang tải' : 'Đồng bộ'}</span>
                </button>
              )}
            </div>
          </section>

          {/* Team on duty today */}
          <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Nhân sự trực hôm nay
                </h2>
              </div>
              <button
                type="button"
                onClick={onGoToWeeklySchedule}
                className="min-h-[36px] text-xs font-semibold text-teal-700 dark:text-teal-400 hover:underline cursor-pointer"
              >
                Xem cả tuần
              </button>
            </div>

            {staffList.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                Chưa có danh sách nhân sự.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
                {staffList.map((staff) => {
                  const sh = todayShifts.find((item) => item.staffId === staff.id);
                  const code = sh ? sh.shiftCode : 'OFF';
                  const isMe = staff.id === currentStaffId;
                  return (
                    <div
                      key={staff.id}
                      className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                            {staff.name}
                          </span>
                          {isMe && (
                            <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                              · Bạn
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                          {code === 'OFF'
                            ? 'Nghỉ hôm nay'
                            : `${SHIFT_META[code].timeRangeLabel} · Nghỉ ${SHIFT_META[code].breakLabel}`}
                        </p>
                      </div>
                      <ShiftTag code={code} compact />
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Today's Tasks & Checklists */}
        <section className="lg:col-span-7 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <CheckSquare className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                  Công việc & Checklist hôm nay
                </h2>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono tabular-nums">
                {completedCount}/{todayTasks.length} đầu việc hoàn thành
              </p>
            </div>

            <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 self-start">
              <button
                type="button"
                onClick={() => setTaskScope('mine')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  taskScope === 'mine'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Theo ca của tôi
              </button>
              <button
                type="button"
                onClick={() => setTaskScope('all')}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                  taskScope === 'all'
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                Toàn chi nhánh
              </button>
            </div>
          </div>

          {todayTasks.length === 0 ? (
            <div className="py-10 text-center space-y-3 border-t border-slate-100 dark:border-slate-800">
              <p className="text-sm text-slate-600 dark:text-slate-400">
                Chưa có công việc nào cho hôm nay ({todayShortDate}).
              </p>
              <button
                type="button"
                onClick={() => onOpenNewTaskModal(todayIso)}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo công việc đầu tiên</span>
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {todayTasks.map((task) => {
                const isDone = task.status === 'done';
                const doneItems = task.checklist.filter((c) => c.done).length;
                const assigneeName =
                  task.assigneeStaffId === 'all'
                    ? 'Cả nhóm'
                    : staffList.find((s) => s.id === task.assigneeStaffId)?.name ||
                      task.assigneeStaffId;

                return (
                  <div key={task.id} className="py-4 first:pt-2 last:pb-1 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        type="button"
                        onClick={() =>
                          void onSetTaskStatus(task, isDone ? 'todo' : 'done')
                        }
                        aria-label={`Đánh dấu ${task.title}`}
                        className="flex items-start gap-3 text-left group flex-1 min-w-0 cursor-pointer"
                      >
                        <span
                          className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                            isDone
                              ? 'bg-teal-700 border-teal-700 text-white'
                              : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900 group-hover:border-teal-600'
                          }`}
                        >
                          {isDone && <Check className="w-4 h-4" />}
                        </span>
                        <div className="min-w-0">
                          <h3
                            className={`text-sm font-semibold leading-snug ${
                              isDone
                                ? 'line-through text-slate-400 dark:text-slate-500'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            {task.title}
                          </h3>
                          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-mono tabular-nums">
                            {assigneeName} ·{' '}
                            {task.shiftCode === 'ALL'
                              ? 'Mọi ca'
                              : SHIFT_META[task.shiftCode].shortLabel}
                            {task.dueTime ? ` · Hạn ${task.dueTime}` : ''}
                            {task.priority === 'high' ? ' · Ưu tiên cao' : ''}
                          </p>
                        </div>
                      </button>

                      {task.checklist.length > 0 && (
                        <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400 shrink-0 pt-0.5">
                          {doneItems}/{task.checklist.length}
                        </span>
                      )}
                    </div>

                    {task.description && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 pl-9 leading-relaxed">
                        {task.description}
                      </p>
                    )}

                    {task.checklist.length > 0 && (
                      <div className="pl-9 space-y-1">
                        {task.checklist.map((item) => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => void onToggleChecklistItem(task, item.id)}
                            className="w-full min-h-[40px] px-2.5 py-1.5 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-900/70 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                          >
                            <span
                              className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 ${
                                item.done
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : 'border-slate-300 dark:border-slate-600'
                              }`}
                            >
                              {item.done && <Check className="w-3 h-3" />}
                            </span>
                            <span
                              className={`text-xs ${
                                item.done
                                  ? 'line-through text-slate-400 dark:text-slate-500'
                                  : 'text-slate-700 dark:text-slate-300'
                              }`}
                            >
                              {item.text}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
