import React, { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Clock,
  Coffee,
  ExternalLink,
  FileSpreadsheet,
  Info,
  Lock,
  RefreshCw,
  X,
} from 'lucide-react';
import {
  addDaysIso,
  getLocalIsoDate,
  getWeekDaysForStart,
} from '../lib/lumioSeed';
import {
  DEFAULT_BRANCH,
  DEFAULT_WEEK_START,
  SHIFT_META,
  ShiftCode,
  ShiftEntry,
  StaffProfile,
} from '../types/lumio';
import { SHIFT_TONE_CLASSES, ShiftTag } from './ShiftBadge';

interface WeeklyScheduleViewProps {
  currentStaffId: string;
  staffList: StaffProfile[];
  shifts: ShiftEntry[];
  sheetUrl: string;
  lastSyncedAt?: Date;
  lastSyncSummary: string;
  syncingSheet: boolean;
  onSyncNow: () => Promise<void>;
  onGoToSheetSettings: () => void;
}

function formatSyncTime(date?: Date): string {
  if (!date) return 'Chưa đồng bộ';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const d = date.getDate();
  const m = date.getMonth() + 1;
  return `${hh}:${mm} · ${d}/${m}`;
}

export const WeeklyScheduleView: React.FC<WeeklyScheduleViewProps> = ({
  currentStaffId,
  staffList,
  shifts,
  sheetUrl,
  lastSyncedAt,
  lastSyncSummary,
  syncingSheet,
  onSyncNow,
  onGoToSheetSettings,
}) => {
  const [weekStart, setWeekStart] = useState<string>(DEFAULT_WEEK_START);
  const weekDays = useMemo(() => getWeekDaysForStart(weekStart), [weekStart]);
  const todayIso = getLocalIsoDate();

  const [selectedDayIso, setSelectedDayIso] = useState<string>(() => {
    const inDefault = weekDays.some((d) => d.date === todayIso);
    return inDefault ? todayIso : weekDays[0].date;
  });
  const [onlyMe, setOnlyMe] = useState(false);

  // Read-only shift detail popover
  const [inspectCell, setInspectCell] = useState<{
    dayLabel: string;
    shortDate: string;
    staff: StaffProfile;
    code: ShiftCode;
    note: string;
  } | null>(null);

  const visibleStaff = useMemo(
    () => (onlyMe ? staffList.filter((s) => s.id === currentStaffId) : staffList),
    [onlyMe, staffList, currentStaffId]
  );

  const shiftLookup = useMemo(() => {
    const map = new Map<string, ShiftEntry>();
    shifts.forEach((s) => {
      map.set(`${s.date}_${s.staffId}`, s);
    });
    return map;
  }, [shifts]);

  const handleShiftWeek = (deltaDays: number) => {
    const nextStart = addDaysIso(weekStart, deltaDays);
    setWeekStart(nextStart);
    const nextDays = getWeekDaysForStart(nextStart);
    setSelectedDayIso(nextDays[0].date);
  };

  const weekRangeLabel = `${weekDays[0].shortDate} – ${weekDays[6].shortDate}`;

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400 inline-flex items-center gap-1.5">
            <Lock className="w-3.5 h-3.5" />
            <span>Chỉ đọc từ Google Sheet · {DEFAULT_BRANCH}</span>
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            Lịch làm việc tuần
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Week switcher */}
          <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-1">
            <button
              type="button"
              onClick={() => handleShiftWeek(-7)}
              aria-label="Tuần trước"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="px-3 text-xs font-semibold font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
              {weekRangeLabel}
            </span>
            <button
              type="button"
              onClick={() => handleShiftWeek(7)}
              aria-label="Tuần sau"
              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Scope Filter */}
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={() => setOnlyMe(false)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                !onlyMe
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Cả nhóm
            </button>
            <button
              type="button"
              onClick={() => setOnlyMe(true)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                onlyMe
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              Lịch của tôi
            </button>
          </div>

          {sheetUrl ? (
            <button
              type="button"
              disabled={syncingSheet}
              onClick={() => void onSyncNow()}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${syncingSheet ? 'animate-spin' : ''}`} />
              <span>{syncingSheet ? 'Đang đồng bộ...' : 'Đồng bộ ngay'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onGoToSheetSettings}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Gắn link Google Sheet</span>
            </button>
          )}
        </div>
      </div>

      {/* Sync Status Strip */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
            {sheetUrl ? 'Đã kết nối nguồn Google Sheet (Chế độ chỉ đọc)' : 'Chưa gắn đường link Google Sheet'}
          </p>
          <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 font-mono tabular-nums">
            {sheetUrl
              ? `Cập nhật lúc ${formatSyncTime(lastSyncedAt)} · ${lastSyncSummary || 'Đang dùng dữ liệu đồng bộ mới nhất'}`
              : 'Đang hiển thị lịch mẫu Lumio (7/12 – 13/12). Hãy dán link Sheet trong mục Đồng bộ.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {sheetUrl && (
            <a
              href={sheetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Mở Sheet gốc</span>
            </a>
          )}
          <button
            type="button"
            onClick={onGoToSheetSettings}
            className="min-h-[36px] px-3 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-semibold text-teal-700 dark:text-teal-400 hover:bg-teal-50 dark:hover:bg-teal-950/40 whitespace-nowrap cursor-pointer"
          >
            {sheetUrl ? 'Đổi link' : 'Dán link'}
          </button>
        </div>
      </div>

      {/* MOBILE VIEW (< md): Horizontal Day Scroller + Touch Rows */}
      <div className="md:hidden space-y-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 -mx-1 px-1">
          {weekDays.map((day) => {
            const active = selectedDayIso === day.date;
            const isToday = day.date === todayIso;
            return (
              <button
                key={day.date}
                type="button"
                onClick={() => setSelectedDayIso(day.date)}
                className={`min-w-[68px] min-h-[56px] px-2.5 py-2 rounded-xl border flex flex-col items-center justify-center shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-teal-700 border-teal-700 text-white'
                    : isToday
                      ? 'bg-teal-50 dark:bg-teal-950/40 border-teal-300 dark:border-teal-800 text-teal-900 dark:text-teal-100'
                      : 'bg-white dark:bg-[#111827] border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300'
                }`}
              >
                <span className="text-[11px] font-medium">
                  {day.dayLabel === 'Chủ Nhật' ? 'CN' : day.dayLabel.replace('Thứ ', 'T')}
                </span>
                <span className="font-mono tabular-nums text-sm font-bold mt-0.5">
                  {day.shortDate}
                </span>
              </button>
            );
          })}
        </div>

        <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
          {visibleStaff.map((staff) => {
            const dayInfo = weekDays.find((d) => d.date === selectedDayIso) || weekDays[0];
            const sh = shiftLookup.get(`${dayInfo.date}_${staff.id}`);
            const code: ShiftCode = sh ? sh.shiftCode : 'OFF';
            const meta = SHIFT_META[code];

            return (
              <button
                key={staff.id}
                type="button"
                onClick={() =>
                  setInspectCell({
                    dayLabel: dayInfo.dayLabel,
                    shortDate: dayInfo.shortDate,
                    staff,
                    code,
                    note: sh?.note || '',
                  })
                }
                className="w-full min-h-[64px] px-4 py-3 flex items-center justify-between gap-3 text-left hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors cursor-pointer"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {staff.name}
                    </span>
                    {staff.id === currentStaffId && (
                      <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                        · Bạn
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    {code === 'OFF' ? 'Nghỉ cả ngày' : `${meta.timeRangeLabel} · Nghỉ ${meta.breakLabel}`}
                  </p>
                </div>

                <ShiftTag code={code} compact />
              </button>
            );
          })}
        </div>
      </div>

      {/* TABLET & DESKTOP VIEW (>= md): Full 7-day Read-Only Matrix */}
      <div className="hidden md:block rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60">
                <th className="py-3.5 px-4 text-xs font-semibold text-slate-600 dark:text-slate-300 whitespace-nowrap w-44">
                  Nhân sự · Vai trò
                </th>
                {weekDays.map((day) => {
                  const isToday = day.date === todayIso;
                  return (
                    <th
                      key={day.date}
                      className={`py-3.5 px-2.5 text-center border-l border-slate-100 dark:border-slate-800/80 min-w-[106px] ${
                        isToday ? 'bg-teal-50/70 dark:bg-teal-950/30' : ''
                      }`}
                    >
                      <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {day.dayLabel}
                      </div>
                      <div className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400 mt-0.5">
                        {day.shortDate}
                        {isToday ? ' · Hôm nay' : ''}
                      </div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {visibleStaff.map((staff) => (
                <tr
                  key={staff.id}
                  className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30 transition-colors"
                >
                  <td className="py-3 px-4 align-middle">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {staff.name}
                      </span>
                      {staff.id === currentStaffId && (
                        <span className="text-[11px] font-medium text-teal-700 dark:text-teal-400">
                          · Bạn
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      {staff.roleTitle} · {staff.branch}
                    </div>
                  </td>

                  {weekDays.map((day) => {
                    const sh = shiftLookup.get(`${day.date}_${staff.id}`);
                    const code: ShiftCode = sh ? sh.shiftCode : 'OFF';
                    const tone = SHIFT_TONE_CLASSES[code];
                    const meta = SHIFT_META[code];
                    const isToday = day.date === todayIso;

                    return (
                      <td
                        key={day.date}
                        className={`p-2 border-l border-slate-100 dark:border-slate-800/80 align-middle ${
                          isToday ? 'bg-teal-50/30 dark:bg-teal-950/15' : ''
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            setInspectCell({
                              dayLabel: day.dayLabel,
                              shortDate: day.shortDate,
                              staff,
                              code,
                              note: sh?.note || '',
                            })
                          }
                          className={`w-full min-h-[54px] px-2 py-1.5 rounded-xl border text-center transition-all hover:ring-2 hover:ring-teal-600/30 cursor-pointer ${tone.surface} ${tone.border} ${tone.text}`}
                        >
                          <div className="text-xs font-semibold whitespace-nowrap">
                            {meta.shortLabel}
                          </div>
                          {code !== 'OFF' && (
                            <div className="text-[10px] font-mono tabular-nums opacity-80 mt-0.5 whitespace-nowrap">
                              {meta.startTime}–{meta.endTime}
                            </div>
                          )}
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Shift Reference Notes Card */}
      <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Info className="w-4 h-4 text-teal-700 dark:text-teal-400" />
          <h2 className="font-display text-sm font-bold text-slate-900 dark:text-slate-100">
            Ghi chú khung giờ ca làm việc — Sale
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-1">
          <div className="space-y-1">
            <p className="text-xs font-semibold text-amber-800 dark:text-amber-300">Ca Sáng</p>
            <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              09:00 - 18:00
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Nghỉ giữa ca: 12:00 - 15:00
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-sky-800 dark:text-sky-300">Ca Chiều</p>
            <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              13:00 - 22:00
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Nghỉ giữa ca: 16:00 - 18:00
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-teal-800 dark:text-teal-300">Ca cố định</p>
            <p className="text-sm font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100">
              10:00 - 20:00
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
              Nghỉ giữa ca: 14:00 - 15:00
            </p>
          </div>
          <div className="space-y-1">
            <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">Quy định báo cáo</p>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Được xếp lịch làm việc hàng tuần vào <strong>Chủ Nhật</strong> trên Google Sheet.
            </p>
          </div>
        </div>
      </section>

      {/* Read-Only Shift Inspection Popover */}
      {inspectCell && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4">
          <div className="w-full sm:max-w-sm rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4">
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-medium text-teal-700 dark:text-teal-400">
                  {inspectCell.dayLabel}, {inspectCell.shortDate}
                </p>
                <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                  {inspectCell.staff.name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setInspectCell(null)}
                aria-label="Đóng"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex items-center justify-between py-2 border-y border-slate-100 dark:border-slate-800">
              <span className="text-xs text-slate-500 dark:text-slate-400">Ca được xếp</span>
              <ShiftTag code={inspectCell.code} />
            </div>

            {inspectCell.code !== 'OFF' && (
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Clock className="w-3.5 h-3.5" /> Giờ làm
                  </span>
                  <p className="font-mono tabular-nums font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {SHIFT_META[inspectCell.code].timeRangeLabel}
                  </p>
                </div>
                <div className="space-y-1">
                  <span className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400">
                    <Coffee className="w-3.5 h-3.5" /> Nghỉ giữa ca
                  </span>
                  <p className="font-mono tabular-nums font-semibold text-sm text-slate-900 dark:text-slate-100">
                    {SHIFT_META[inspectCell.code].breakLabel}
                  </p>
                </div>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Lịch ca chỉ đọc, tự động cập nhật theo file Google Sheet gốc.</span>
            </p>

            <button
              type="button"
              onClick={() => setInspectCell(null)}
              className="w-full min-h-[44px] rounded-xl bg-slate-100 dark:bg-slate-800 text-sm font-semibold text-slate-800 dark:text-slate-100 cursor-pointer"
            >
              Đóng
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
