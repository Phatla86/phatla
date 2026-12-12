export type ShiftCode = 'MORNING' | 'AFTERNOON' | 'FIXED_10_20' | 'OFF';
export type TaskShiftFilter = ShiftCode | 'ALL';
export type MemberRole = 'manager' | 'employee';
export type TaskPriority = 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in_progress' | 'done';
export type SwapStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';
export type NotificationType =
  | 'shift_updated'
  | 'task_assigned'
  | 'swap_requested'
  | 'swap_resolved'
  | 'sunday_schedule'
  | 'task_completed';

export const DEFAULT_WORKSPACE_ID = 'lumio-cn-32';
export const DEFAULT_JOIN_CODE = 'LUMIO32';
export const BOOTSTRAPPED_ADMIN_EMAIL = 'phatla1456@gmail.com';
export const DEFAULT_BRANCH = 'Chi nhánh 3/2';
export const DEFAULT_WEEK_START = '2026-12-07';

export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export interface ShiftMeta {
  code: ShiftCode;
  label: string;
  shortLabel: string;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  timeRangeLabel: string;
  breakLabel: string;
}

export const SHIFT_META: Record<ShiftCode, ShiftMeta> = {
  MORNING: {
    code: 'MORNING',
    label: 'Ca Sáng',
    shortLabel: 'Sáng',
    startTime: '09:00',
    endTime: '18:00',
    breakStart: '12:00',
    breakEnd: '15:00',
    timeRangeLabel: '09:00 - 18:00',
    breakLabel: '12:00 - 15:00',
  },
  AFTERNOON: {
    code: 'AFTERNOON',
    label: 'Ca Chiều',
    shortLabel: 'Chiều',
    startTime: '13:00',
    endTime: '22:00',
    breakStart: '16:00',
    breakEnd: '18:00',
    timeRangeLabel: '13:00 - 22:00',
    breakLabel: '16:00 - 18:00',
  },
  FIXED_10_20: {
    code: 'FIXED_10_20',
    label: 'Ca 10 - 20H',
    shortLabel: '10 - 20H',
    startTime: '10:00',
    endTime: '20:00',
    breakStart: '14:00',
    breakEnd: '15:00',
    timeRangeLabel: '10:00 - 20:00',
    breakLabel: '14:00 - 15:00',
  },
  OFF: {
    code: 'OFF',
    label: 'Nghỉ (OFF)',
    shortLabel: 'OFF',
    startTime: '',
    endTime: '',
    breakStart: '',
    breakEnd: '',
    timeRangeLabel: 'Nghỉ cả ngày',
    breakLabel: '—',
  },
};

export interface Workspace {
  id: string;
  name: string;
  branch: string;
  joinCode: string;
  ownerUid: string;
  seeded: boolean;
  sheetUrl: string;
  lastSyncSummary: string;
  lastSyncedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export function isValidGoogleSheetUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > 500) return false;
  return /^https:\/\/docs\.google\.com\/spreadsheets\/d\/[a-zA-Z0-9_-]{10,120}/.test(trimmed);
}

export interface WorkspaceMember {
  uid: string;
  workspaceId: string;
  staffId: string;
  staffName: string;
  role: MemberRole;
  branch: string;
  notificationsEnabled: boolean;
  lastReadNotifAt: Date;
  joinedAt: Date;
  updatedAt: Date;
}

export interface StaffProfile {
  id: string;
  workspaceId: string;
  name: string;
  roleTitle: string;
  branch: string;
  defaultShiftCode: ShiftCode;
  linkedUid: string;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface ShiftEntry {
  id: string;
  workspaceId: string;
  weekStart: string;
  date: string;
  dayLabel: string;
  staffId: string;
  staffName: string;
  branch: string;
  shiftCode: ShiftCode;
  startTime: string;
  endTime: string;
  breakStart: string;
  breakEnd: string;
  note: string;
  updatedByUid: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface ChecklistItem {
  id: string;
  text: string;
  done: boolean;
}

export interface WorkTask {
  id: string;
  workspaceId: string;
  date: string;
  shiftCode: TaskShiftFilter;
  title: string;
  description: string;
  assigneeStaffId: string;
  priority: TaskPriority;
  dueTime: string;
  status: TaskStatus;
  checklist: ChecklistItem[];
  createdByUid: string;
  completedByUid: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface SwapRequest {
  id: string;
  workspaceId: string;
  requesterUid: string;
  requesterStaffId: string;
  requesterStaffName: string;
  targetStaffId: string;
  targetStaffName: string;
  date: string;
  fromShiftCode: ShiftCode;
  toShiftCode: ShiftCode;
  reason: string;
  status: SwapStatus;
  reviewedByUid: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface PushNotificationEvent {
  id: string;
  workspaceId: string;
  targetStaffId: string;
  type: NotificationType;
  title: string;
  body: string;
  actorUid: string;
  actorName: string;
  createdAt: Date;
}

export function clampText(value: string, maxLen: number): string {
  return value.trim().slice(0, maxLen);
}

export function sanitizeId(raw: string, fallback = 'item'): string {
  const cleaned = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 64);
  return cleaned || fallback;
}
