import {
  DEFAULT_BRANCH,
  DEFAULT_WEEK_START,
  DEFAULT_WORKSPACE_ID,
  SHIFT_META,
  ShiftCode,
  ShiftEntry,
  StaffProfile,
  clampText,
  sanitizeId,
} from '../types/lumio';

export interface SeedStaffDef {
  id: string;
  name: string;
  roleTitle: string;
  branch: string;
  defaultShiftCode: ShiftCode;
  order: number;
}

export const LUMIO_INITIAL_STAFF: SeedStaffDef[] = [
  { id: 'van', name: 'Vân', roleTitle: 'Sale', branch: DEFAULT_BRANCH, defaultShiftCode: 'FIXED_10_20', order: 1 },
  { id: 'vkhang', name: 'V.Khang', roleTitle: 'Sale', branch: DEFAULT_BRANCH, defaultShiftCode: 'MORNING', order: 2 },
  { id: 'nga', name: 'Nga', roleTitle: 'Sale', branch: DEFAULT_BRANCH, defaultShiftCode: 'AFTERNOON', order: 3 },
  { id: 'truc', name: 'Trúc', roleTitle: 'Sale', branch: DEFAULT_BRANCH, defaultShiftCode: 'AFTERNOON', order: 4 },
  { id: 'phat', name: 'Phát', roleTitle: 'Sale', branch: DEFAULT_BRANCH, defaultShiftCode: 'MORNING', order: 5 },
];

export const LUMIO_WEEK_DATES: { date: string; dayLabel: string; shortDate: string }[] = [
  { date: '2026-12-07', dayLabel: 'Thứ 2', shortDate: '7/12' },
  { date: '2026-12-08', dayLabel: 'Thứ 3', shortDate: '8/12' },
  { date: '2026-12-09', dayLabel: 'Thứ 4', shortDate: '9/12' },
  { date: '2026-12-10', dayLabel: 'Thứ 5', shortDate: '10/12' },
  { date: '2026-12-11', dayLabel: 'Thứ 6', shortDate: '11/12' },
  { date: '2026-12-12', dayLabel: 'Thứ 7', shortDate: '12/12' },
  { date: '2026-12-13', dayLabel: 'Chủ Nhật', shortDate: '13/12' },
];

export const LUMIO_INITIAL_MATRIX: Record<string, ShiftCode[]> = {
  van: ['FIXED_10_20', 'FIXED_10_20', 'FIXED_10_20', 'FIXED_10_20', 'FIXED_10_20', 'OFF', 'FIXED_10_20'],
  vkhang: ['OFF', 'MORNING', 'AFTERNOON', 'AFTERNOON', 'MORNING', 'MORNING', 'AFTERNOON'],
  nga: ['MORNING', 'AFTERNOON', 'AFTERNOON', 'MORNING', 'OFF', 'AFTERNOON', 'AFTERNOON'],
  truc: ['AFTERNOON', 'AFTERNOON', 'OFF', 'AFTERNOON', 'AFTERNOON', 'AFTERNOON', 'MORNING'],
  phat: ['AFTERNOON', 'MORNING', 'MORNING', 'OFF', 'AFTERNOON', 'MORNING', 'MORNING'],
};

export interface SeedTaskBlueprint {
  id: string;
  date: string;
  shiftCode: ShiftCode | 'ALL';
  title: string;
  description: string;
  assigneeStaffId: string;
  priority: 'high' | 'medium' | 'low';
  dueTime: string;
  checklist: { id: string; text: string; done: boolean }[];
}

export const LUMIO_INITIAL_TASKS: SeedTaskBlueprint[] = [
  {
    id: 'task_20261211_open_morning',
    date: '2026-12-11',
    shiftCode: 'MORNING',
    title: 'Mở quầy Sale & kiểm tra trưng bày đầu ca',
    description: 'Kiểm tra vệ sinh quầy, bảng giá khuyến mãi và máy POS trước khi đón khách.',
    assigneeStaffId: 'vkhang',
    priority: 'high',
    dueTime: '09:30',
    checklist: [
      { id: 'c1', text: 'Mở hệ thống POS & kiểm tra tiền lẻ đầu ca', done: true },
      { id: 'c2', text: 'Kiểm tra bảng giá & sản phẩm trưng bày khu A', done: true },
      { id: 'c3', text: 'Báo cáo tình trạng hàng thiếu trên nhóm', done: false },
    ],
  },
  {
    id: 'task_20261211_mid_consultation',
    date: '2026-12-11',
    shiftCode: 'FIXED_10_20',
    title: 'Theo dõi khách hẹn & chốt đơn khung giờ trưa',
    description: 'Ưu tiên gọi lại khách đã inbox hôm qua và cập nhật trạng thái đơn hàng.',
    assigneeStaffId: 'van',
    priority: 'high',
    dueTime: '14:00',
    checklist: [
      { id: 'c1', text: 'Gọi xác nhận 5 lịch hẹn tư vấn trong ngày', done: true },
      { id: 'c2', text: 'Cập nhật ghi chú chăm sóc khách hàng trên CRM', done: false },
    ],
  },
  {
    id: 'task_20261211_afternoon_handover',
    date: '2026-12-11',
    shiftCode: 'AFTERNOON',
    title: 'Bàn giao ca Chiều & chốt doanh thu cuối ngày',
    description: 'Nhận bàn giao từ ca Sáng lúc 13:00, kiểm đếm tồn kho và tổng kết ca tối.',
    assigneeStaffId: 'phat',
    priority: 'high',
    dueTime: '21:30',
    checklist: [
      { id: 'c1', text: 'Đối soát tồn kho nhóm sản phẩm bán chạy', done: false },
      { id: 'c2', text: 'Kiểm tra đơn giao nhanh cuối giờ chiều', done: false },
      { id: 'c3', text: 'Chốt doanh thu & tắt thiết bị khu vực Sale', done: false },
    ],
  },
  {
    id: 'task_20261211_truc_stock',
    date: '2026-12-11',
    shiftCode: 'AFTERNOON',
    title: 'Sắp xếp khu trải nghiệm & hỗ trợ khách giờ cao điểm',
    description: 'Bổ sung hàng mẫu trên kệ trước 17:00 để chuẩn bị khung giờ đông khách.',
    assigneeStaffId: 'truc',
    priority: 'medium',
    dueTime: '17:00',
    checklist: [
      { id: 'c1', text: 'Bổ sung đủ mẫu thử tại 3 kệ chính', done: true },
      { id: 'c2', text: 'Chuẩn bị túi đóng gói & hóa đơn dự phòng', done: false },
    ],
  },
  {
    id: 'task_20261213_sunday_schedule',
    date: '2026-12-13',
    shiftCode: 'ALL',
    title: 'Xếp lịch làm việc tuần mới (Quy định Chủ Nhật)',
    description: 'Tổng hợp nguyện vọng nghỉ phép/đổi ca của đội Sale và công bố bảng ca tuần kế tiếp.',
    assigneeStaffId: 'all',
    priority: 'high',
    dueTime: '18:00',
    checklist: [
      { id: 'c1', text: 'Rà soát đơn xin đổi ca hoặc đăng ký OFF tuần tới', done: false },
      { id: 'c2', text: 'Nhập hoặc chỉnh sửa bảng ca tuần mới cho Chi nhánh 3/2', done: false },
      { id: 'c3', text: 'Gửi thông báo đẩy lịch mới cho toàn bộ nhân sự', done: false },
    ],
  },
];

export function getLocalIsoDate(dateObj: Date = new Date()): string {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, '0');
  const d = String(dateObj.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  dt.setDate(dt.getDate() + days);
  return getLocalIsoDate(dt);
}

export function getMondayOfIsoDate(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=Sun..6=Sat
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return getLocalIsoDate(dt);
}

export function getVietnameseDayLabel(isoDate: string): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay();
  const labels = ['Chủ Nhật', 'Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7'];
  return labels[day] || 'Thứ 2';
}

export function formatShortDateVn(isoDate: string): string {
  const [, m, d] = isoDate.split('-').map(Number);
  return `${d}/${m}`;
}

export function getWeekDaysForStart(weekStart: string): { date: string; dayLabel: string; shortDate: string }[] {
  return Array.from({ length: 7 }, (_, idx) => {
    const date = addDaysIso(weekStart, idx);
    return {
      date,
      dayLabel: getVietnameseDayLabel(date),
      shortDate: formatShortDateVn(date),
    };
  });
}

export function parseTimeToMinutes(hhmm: string): number {
  if (!hhmm || !hhmm.includes(':')) return -1;
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return -1;
  return h * 60 + m;
}

export interface ShiftTimingState {
  phase: 'off' | 'upcoming' | 'working' | 'break' | 'ended';
  label: string;
  detail: string;
  minutesRemaining: number | null;
}

export function getShiftLiveStatus(shift: ShiftEntry | undefined, now: Date): ShiftTimingState {
  if (!shift || shift.shiftCode === 'OFF') {
    return {
      phase: 'off',
      label: 'Hôm nay nghỉ (OFF)',
      detail: 'Không có ca trực trong ngày',
      minutesRemaining: null,
    };
  }

  const nowIso = getLocalIsoDate(now);
  const nowMinutes = now.getHours() * 60 + now.getMinutes();
  const startMin = parseTimeToMinutes(shift.startTime);
  const endMin = parseTimeToMinutes(shift.endTime);
  const breakStartMin = parseTimeToMinutes(shift.breakStart);
  const breakEndMin = parseTimeToMinutes(shift.breakEnd);

  if (shift.date > nowIso) {
    return {
      phase: 'upcoming',
      label: `Sắp tới · ${SHIFT_META[shift.shiftCode].label}`,
      detail: `${shift.startTime} - ${shift.endTime}`,
      minutesRemaining: null,
    };
  }
  if (shift.date < nowIso) {
    return {
      phase: 'ended',
      label: 'Đã hoàn thành ca',
      detail: `${shift.startTime} - ${shift.endTime}`,
      minutesRemaining: 0,
    };
  }

  if (nowMinutes < startMin) {
    const diff = startMin - nowMinutes;
    return {
      phase: 'upcoming',
      label: `Vào ca sau ${formatDurationMinutes(diff)}`,
      detail: `Bắt đầu lúc ${shift.startTime}`,
      minutesRemaining: diff,
    };
  }

  if (breakStartMin > 0 && breakEndMin > 0 && nowMinutes >= breakStartMin && nowMinutes < breakEndMin) {
    const diff = breakEndMin - nowMinutes;
    return {
      phase: 'break',
      label: `Đang nghỉ giữa ca · còn ${formatDurationMinutes(diff)}`,
      detail: `Quay lại làm việc lúc ${shift.breakEnd}`,
      minutesRemaining: diff,
    };
  }

  if (nowMinutes >= startMin && nowMinutes < endMin) {
    const diff = endMin - nowMinutes;
    const beforeBreak =
      breakStartMin > 0 && nowMinutes < breakStartMin
        ? `Nghỉ giữa ca lúc ${shift.breakStart} (sau ${formatDurationMinutes(breakStartMin - nowMinutes)})`
        : `Kết thúc ca lúc ${shift.endTime}`;
    return {
      phase: 'working',
      label: `Đang trong ca · còn ${formatDurationMinutes(diff)}`,
      detail: beforeBreak,
      minutesRemaining: diff,
    };
  }

  return {
    phase: 'ended',
    label: 'Đã tan ca hôm nay',
    detail: `Hoàn tất khung giờ ${shift.startTime} - ${shift.endTime}`,
    minutesRemaining: 0,
  };
}

export function formatDurationMinutes(mins: number): string {
  if (mins <= 0) return '0 phút';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h === 0) return `${m} phút`;
  if (m === 0) return `${h} giờ`;
  return `${h}g ${m}p`;
}

export function normalizeCsvShiftCell(rawCell: string): ShiftCode {
  const val = rawCell.trim().toUpperCase();
  if (!val || val === 'OFF' || val === 'NGHỈ' || val === 'NGHI') return 'OFF';
  if (val.includes('10') && val.includes('20')) return 'FIXED_10_20';
  if (val.includes('SÁNG') || val.includes('SANG')) return 'MORNING';
  if (val.includes('CHIỀU') || val.includes('CHIEU')) return 'AFTERNOON';
  return 'OFF';
}

export interface ParsedLumioCsvResult {
  weekStart: string;
  weekDays: { date: string; dayLabel: string; shortDate: string }[];
  rows: {
    staffId: string;
    staffName: string;
    roleTitle: string;
    branch: string;
    shifts: ShiftCode[];
  }[];
  errors: string[];
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseLumioCsv(csvText: string, fallbackWeekStart = DEFAULT_WEEK_START): ParsedLumioCsvResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => splitCsvLine(line));

  const errors: string[] = [];
  let dateRowIdx = -1;
  let headerRowIdx = -1;

  for (let i = 0; i < lines.length; i++) {
    const row = lines[i];
    const joined = row.join(' ').toLowerCase();
    if (joined.includes('nhân sự') || joined.includes('nhan su')) {
      headerRowIdx = i;
    }
    if (row.filter((c) => /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(c)).length >= 5) {
      dateRowIdx = i;
      break;
    }
  }

  let weekStart = fallbackWeekStart;
  const fallbackYear = Number(fallbackWeekStart.slice(0, 4)) || 2026;

  if (dateRowIdx >= 0) {
    const dateCells = lines[dateRowIdx];
    const firstDateIdx = dateCells.findIndex((c) => /^\d{1,2}\/\d{1,2}(\/\d{2,4})?$/.test(c));
    if (firstDateIdx >= 0) {
      const parts = dateCells[firstDateIdx].split('/').map(Number);
      const d = parts[0];
      const m = parts[1];
      const y = parts[2] ? (parts[2] < 100 ? 2000 + parts[2] : parts[2]) : fallbackYear;
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12) {
        weekStart = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      }
    }
  }

  // Detect column offset of "Vai trò" / "Nhân Sự" / "Chi Nhánh"
  let roleCol = 0;
  let nameCol = 1;
  let branchCol = 2;
  let daysStartCol = 3;

  if (headerRowIdx >= 0) {
    const headerRow = lines[headerRowIdx].map((c) => c.toLowerCase());
    const foundName = headerRow.findIndex((c) => c.includes('nhân sự') || c.includes('nhan su'));
    if (foundName >= 0) {
      nameCol = foundName;
      roleCol = Math.max(0, foundName - 1);
      branchCol = foundName + 1;
      daysStartCol = foundName + 2;
    }
  }

  const weekDays = getWeekDaysForStart(weekStart);
  const startRow = Math.max(dateRowIdx + 1, headerRowIdx + 1, 0);
  const rows: ParsedLumioCsvResult['rows'] = [];

  for (let i = startRow; i < lines.length; i++) {
    const row = lines[i];
    const roleTitle = row[roleCol] || '';
    const staffName = row[nameCol] || '';
    const branch = row[branchCol] || DEFAULT_BRANCH;

    if (!staffName && !roleTitle) continue;
    const rowJoinedUpper = row.join(' ').toUpperCase();
    if (
      rowJoinedUpper.includes('GHI CHÚ CA LÀM VIỆC') ||
      roleTitle.toUpperCase().includes('GHI CHÚ') ||
      roleTitle.toUpperCase().includes('NGHỈ') ||
      roleTitle.toUpperCase().includes('BÁO CÁO')
    ) {
      break;
    }
    if (!staffName || row.length < daysStartCol + 4) continue;

    const known = LUMIO_INITIAL_STAFF.find(
      (s) => s.name.toLowerCase() === staffName.toLowerCase()
    );
    const staffId = known ? known.id : sanitizeId(staffName.toLowerCase(), `staff_${rows.length + 1}`);
    const shifts = Array.from({ length: 7 }, (_, dayIdx) =>
      normalizeCsvShiftCell(row[daysStartCol + dayIdx] || 'OFF')
    );

    rows.push({
      staffId,
      staffName: clampText(staffName, 60),
      roleTitle: clampText(roleTitle || 'Sale', 40),
      branch: clampText(branch || DEFAULT_BRANCH, 80),
      shifts,
    });
  }

  if (rows.length === 0) {
    errors.push(
      'Không tìm thấy dòng nhân sự hợp lệ trong Google Sheet. Kiểm tra cấu trúc cột Vai trò, Nhân Sự, Chi Nhánh và 7 ngày trong tuần.'
    );
  }

  return { weekStart, weekDays, rows, errors };
}

export interface ShiftDiffDetail {
  shiftId: string;
  date: string;
  shortDate: string;
  staffId: string;
  staffName: string;
  oldCode: ShiftCode | null;
  newCode: ShiftCode;
}

export function diffScheduleShifts(
  existingShifts: ShiftEntry[],
  parsed: ParsedLumioCsvResult
): {
  changedCells: ShiftDiffDetail[];
  summaryText: string;
} {
  const existingMap = new Map<string, ShiftEntry>();
  existingShifts.forEach((s) => existingMap.set(s.id, s));

  const changedCells: ShiftDiffDetail[] = [];

  parsed.rows.forEach((row) => {
    parsed.weekDays.forEach((day, idx) => {
      const shiftId = `${day.date.replace(/-/g, '')}_${row.staffId}`;
      const prev = existingMap.get(shiftId);
      const newCode = row.shifts[idx] || 'OFF';

      if (!prev || prev.shiftCode !== newCode || prev.staffName !== row.staffName) {
        changedCells.push({
          shiftId,
          date: day.date,
          shortDate: day.shortDate,
          staffId: row.staffId,
          staffName: row.staffName,
          oldCode: prev ? prev.shiftCode : null,
          newCode,
        });
      }
    });
  });

  if (changedCells.length === 0) {
    return {
      changedCells,
      summaryText: 'Lịch trên Google Sheet khớp với dữ liệu hiện tại',
    };
  }

  const previewParts = changedCells.slice(0, 3).map((c) => {
    const newLabel = SHIFT_META[c.newCode].shortLabel;
    if (!c.oldCode) return `${c.staffName} (${c.shortDate}: ${newLabel})`;
    return `${c.staffName} (${c.shortDate}: ${SHIFT_META[c.oldCode].shortLabel} → ${newLabel})`;
  });
  const extra = changedCells.length > 3 ? ` và ${changedCells.length - 3} ca khác` : '';

  return {
    changedCells,
    summaryText: clampText(`${previewParts.join(', ')}${extra}`, 200),
  };
}

export interface SwapCandidate {
  staff: StaffProfile;
  theirShiftCode: ShiftCode;
  compatibilityScore: number;
  reasonLabel: string;
}

export function getSwapRecommendations(
  myStaffId: string,
  myShiftCode: ShiftCode,
  date: string,
  staffList: StaffProfile[],
  shifts: ShiftEntry[]
): SwapCandidate[] {
  return staffList
    .filter((s) => s.id !== myStaffId)
    .map((staff) => {
      const theirShift = shifts.find((sh) => sh.date === date && sh.staffId === staff.id);
      const theirCode: ShiftCode = theirShift ? theirShift.shiftCode : 'OFF';

      let score = 1;
      let reasonLabel = 'Cùng ca · không cần đổi';
      if (theirCode === 'OFF' && myShiftCode !== 'OFF') {
        score = 3;
        reasonLabel = 'Đang OFF ngày này · Sẵn sàng nhận ca';
      } else if (theirCode !== myShiftCode) {
        score = 2;
        reasonLabel = `Đang trực ${SHIFT_META[theirCode].label} · Có thể hoán đổi chéo`;
      }

      return {
        staff,
        theirShiftCode: theirCode,
        compatibilityScore: score,
        reasonLabel,
      };
    })
    .filter((c) => c.compatibilityScore >= 2)
    .sort((a, b) => b.compatibilityScore - a.compatibilityScore);
}

export const LUMIO_DEFAULT_SHIFT_ENTRIES_TEMPLATE = {
  workspaceId: DEFAULT_WORKSPACE_ID,
  weekStart: DEFAULT_WEEK_START,
};
