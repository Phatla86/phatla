import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FileSpreadsheet,
  History,
  Link2,
  RefreshCw,
  Shield,
  Smartphone,
  Users,
} from 'lucide-react';
import { SheetSyncOutcome } from '../hooks/useLumioWorkspace';
import { BrowserNotifPermission } from '../hooks/usePushNotifications';
import { ParsedLumioCsvResult } from '../lib/lumioSeed';
import {
  DEFAULT_JOIN_CODE,
  MemberRole,
  PushNotificationEvent,
  SHIFT_META,
  Workspace,
  WorkspaceMember,
  isValidGoogleSheetUrl,
} from '../types/lumio';
import { PWAInstallButton } from './PWAInstallButton';
import { ShiftTag } from './ShiftBadge';

interface SheetSyncViewProps {
  currentUid: string;
  actualRole: MemberRole;
  workspace: Workspace | null;
  membersList: WorkspaceMember[];
  notifications: PushNotificationEvent[];
  syncingSheet: boolean;
  lastSyncError: string;
  notificationsEnabled: boolean;
  browserPermission: BrowserNotifPermission;
  onPreviewSheetUrl: (
    url: string
  ) => Promise<{ ok: true; parsed: ParsedLumioCsvResult } | { ok: false; error: string }>;
  onSyncSheetUrl: (url?: string) => Promise<SheetSyncOutcome>;
  onRequestBrowserPermission: () => Promise<unknown>;
  onToggleNotificationsEnabled: (enabled: boolean) => Promise<void>;
  onUpdateMemberRole: (uid: string, role: MemberRole) => Promise<void>;
}

function formatDateTimeVn(date?: Date): string {
  if (!date) return 'Chưa có';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  const d = date.getDate();
  const m = date.getMonth() + 1;
  return `${hh}:${mm} · ${d}/${m}`;
}

export const SheetSyncView: React.FC<SheetSyncViewProps> = ({
  currentUid,
  actualRole,
  workspace,
  membersList,
  notifications,
  syncingSheet,
  lastSyncError,
  notificationsEnabled,
  browserPermission,
  onPreviewSheetUrl,
  onSyncSheetUrl,
  onRequestBrowserPermission,
  onToggleNotificationsEnabled,
  onUpdateMemberRole,
}) => {
  const [urlInput, setUrlInput] = useState(workspace?.sheetUrl || '');
  const [previewing, setPreviewing] = useState(false);
  const [previewResult, setPreviewResult] = useState<ParsedLumioCsvResult | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: 'success' | 'info' | 'error';
    text: string;
  } | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  useEffect(() => {
    if (workspace?.sheetUrl && !urlInput) {
      setUrlInput(workspace.sheetUrl);
    }
  }, [workspace?.sheetUrl, urlInput]);

  const shiftChanges = useMemo(
    () => notifications.filter((n) => n.type === 'shift_updated').slice(0, 10),
    [notifications]
  );

  const handlePreview = async () => {
    setFeedback(null);
    setPreviewResult(null);
    const trimmed = urlInput.trim();
    if (!isValidGoogleSheetUrl(trimmed)) {
      setFeedback({
        tone: 'error',
        text: 'Link phải bắt đầu bằng https://docs.google.com/spreadsheets/d/...',
      });
      return;
    }

    setPreviewing(true);
    try {
      const res = await onPreviewSheetUrl(trimmed);
      if (res.ok) {
        setPreviewResult(res.parsed);
        setFeedback({
          tone: 'info',
          text: `Đọc thành công ${res.parsed.rows.length} nhân sự (${res.parsed.weekDays[0].shortDate} – ${res.parsed.weekDays[6].shortDate}). Bấm "Lưu link & Đồng bộ ngay" để áp dụng.`,
        });
      } else {
        setFeedback({ tone: 'error', text: res.error });
      }
    } finally {
      setPreviewing(false);
    }
  };

  const handleSaveAndSync = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    const trimmed = urlInput.trim();
    if (!isValidGoogleSheetUrl(trimmed)) {
      setFeedback({
        tone: 'error',
        text: 'Vui lòng dán đường link Google Sheet hợp lệ.',
      });
      return;
    }
    const outcome = await onSyncSheetUrl(trimmed);
    setPreviewResult(null);
    setFeedback({
      tone: outcome.ok ? (outcome.status === 'updated' ? 'success' : 'info') : 'error',
      text: outcome.message,
    });
  };

  const handleCopyCode = async () => {
    const code = workspace?.joinCode || DEFAULT_JOIN_CODE;
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore clipboard restrictions
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
          Liên kết nguồn chỉ đọc · Thông báo đổi ca & Thiết bị
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
          Đồng bộ Google Sheet
        </h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Google Sheet Link & Preview */}
        <section className="lg:col-span-6 rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileSpreadsheet className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Đường link Google Sheet lịch làm việc
              </h2>
            </div>

            {workspace?.sheetUrl && (
              <a
                href={workspace.sheetUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[34px] px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Mở Sheet</span>
              </a>
            )}
          </div>

          <div className="rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200/80 dark:border-slate-800 p-3.5 space-y-1.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <p className="font-semibold text-slate-800 dark:text-slate-200">
              Hướng dẫn kết nối file chỉ xem:
            </p>
            <p>
              1. Mở Google Sheet lịch làm việc Lumio (có thể chỉ có quyền <strong>Người xem</strong>).
            </p>
            <p>
              2. Đảm bảo file được bật chia sẻ <strong>Bất kỳ ai có đường liên kết</strong> (hoặc xuất bản lên web), rồi dán URL vào ô bên dưới.
            </p>
            <p>
              3. App tự động đồng bộ mỗi khi mở và phát thông báo đẩy ngay khi phát hiện ca thay đổi.
            </p>
          </div>

          <form onSubmit={handleSaveAndSync} className="space-y-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="lumio-sheet-url"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                URL Google Sheet
              </label>
              <div className="relative">
                <Link2 className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="lumio-sheet-url"
                  type="url"
                  required
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  placeholder="https://docs.google.com/spreadsheets/d/..."
                  className="w-full min-h-[46px] pl-10 pr-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                disabled={previewing || syncingSheet || !urlInput.trim()}
                onClick={() => void handlePreview()}
                className="min-h-[44px] px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer"
              >
                {previewing ? 'Đang đọc Sheet...' : 'Kiểm tra & Xem trước'}
              </button>

              <button
                type="submit"
                disabled={syncingSheet || previewing || !urlInput.trim()}
                className="flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50 transition-colors cursor-pointer"
              >
                <RefreshCw className={`w-4 h-4 ${syncingSheet ? 'animate-spin' : ''}`} />
                <span>{syncingSheet ? 'Đang đồng bộ...' : 'Lưu link & Đồng bộ ngay'}</span>
              </button>
            </div>
          </form>

          {(feedback || lastSyncError) && (
            <div
              className={`rounded-xl border p-3.5 flex items-start gap-2.5 text-xs ${
                feedback?.tone === 'error' || (!feedback && lastSyncError)
                  ? 'border-rose-200 dark:border-rose-900/70 bg-rose-50 dark:bg-rose-950/30 text-rose-800 dark:text-rose-200'
                  : feedback?.tone === 'success'
                    ? 'border-emerald-200 dark:border-emerald-900/70 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200'
                    : 'border-teal-200 dark:border-teal-900/70 bg-teal-50 dark:bg-teal-950/30 text-teal-900 dark:text-teal-200'
              }`}
            >
              {feedback?.tone === 'error' || (!feedback && lastSyncError) ? (
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="leading-relaxed">{feedback?.text || lastSyncError}</span>
            </div>
          )}

          {/* Synced timestamp strip */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-xs text-slate-500 dark:text-slate-400">
            <span>Đồng bộ gần nhất:</span>
            <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300">
              {workspace?.sheetUrl
                ? `${formatDateTimeVn(workspace.lastSyncedAt)} · ${workspace.lastSyncSummary || 'Đã cập nhật'}`
                : 'Chưa gắn link Google Sheet'}
            </span>
          </div>

          {/* Preview Parsed Table */}
          {previewResult && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden">
              <div className="px-3.5 py-2.5 bg-slate-50 dark:bg-slate-900/70 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Xem trước dữ liệu đọc được ({previewResult.rows.length} nhân sự)
                </span>
                <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
                  {previewResult.weekDays[0].shortDate} – {previewResult.weekDays[6].shortDate}
                </span>
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-64 overflow-y-auto">
                {previewResult.rows.map((row) => (
                  <div
                    key={row.staffId}
                    className="px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      {row.staffName}
                    </span>
                    <div className="flex flex-wrap items-center gap-1">
                      {row.shifts.slice(0, 7).map((code, idx) => (
                        <span
                          key={`${row.staffId}-${idx}`}
                          title={`${previewResult.weekDays[idx]?.dayLabel}: ${SHIFT_META[code].label}`}
                        >
                          <ShiftTag code={code} compact />
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Column: Sync Change History, Push Notifications, Team */}
        <div className="lg:col-span-6 space-y-6">
          {/* Shift Change History */}
          <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <History className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Biến động ca đồng bộ gần đây
                </h2>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {shiftChanges.length} lần
              </span>
            </div>

            {shiftChanges.length === 0 ? (
              <p className="text-sm text-slate-500 dark:text-slate-400 py-4 text-center">
                Chưa phát hiện thay đổi ca nào từ Google Sheet.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                {shiftChanges.map((item) => (
                  <div key={item.id} className="py-3 first:pt-1 last:pb-1 space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {item.title}
                      </p>
                      <span className="text-[11px] font-mono tabular-nums text-slate-400 shrink-0">
                        {formatDateTimeVn(item.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {item.body}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Real-time Push & PWA Install */}
          <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <BellRing className="w-4 h-4 text-teal-700 dark:text-teal-400" />
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                Thông báo đẩy & Cài đặt thiết bị
              </h2>
            </div>

            <div className="space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    Nhắc giờ ca, nghỉ giữa ca & đổi ca
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Báo trước 30 phút vào ca, trước 10 phút nghỉ và ngay khi Sheet cập nhật.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={notificationsEnabled}
                  onClick={() => void onToggleNotificationsEnabled(!notificationsEnabled)}
                  className={`w-12 h-7 rounded-full p-1 transition-colors shrink-0 cursor-pointer ${
                    notificationsEnabled ? 'bg-teal-700' : 'bg-slate-300 dark:bg-slate-700'
                  }`}
                >
                  <span
                    className={`block w-5 h-5 rounded-full bg-white transition-transform ${
                      notificationsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
                <div className="text-xs text-slate-600 dark:text-slate-400">
                  Quyền trình duyệt:{' '}
                  <strong className="text-slate-900 dark:text-slate-200">
                    {browserPermission === 'granted'
                      ? 'Đã cho phép'
                      : browserPermission === 'denied'
                        ? 'Đã chặn'
                        : browserPermission === 'unsupported'
                          ? 'Không hỗ trợ'
                          : 'Chưa bật'}
                  </strong>
                </div>

                {browserPermission === 'default' && (
                  <button
                    type="button"
                    onClick={() => void onRequestBrowserPermission()}
                    className="min-h-[40px] px-3.5 py-1.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold cursor-pointer"
                  >
                    Cấp quyền thông báo
                  </button>
                )}
              </div>

              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                  <Smartphone className="w-4 h-4 shrink-0" />
                  <span>Cài đặt lên điện thoại / iPad như app gốc</span>
                </div>
                <PWAInstallButton compact />
              </div>
            </div>
          </section>

          {/* Team & Join Code Card */}
          <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users className="w-4 h-4 text-teal-700 dark:text-teal-400" />
                <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Thành viên đã kết nối
                </h2>
              </div>

              {actualRole === 'manager' && (
                <button
                  type="button"
                  onClick={() => void handleCopyCode()}
                  className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-xs font-mono font-semibold text-slate-800 dark:text-slate-200 inline-flex items-center gap-2 hover:bg-slate-100 dark:hover:bg-slate-800 self-start cursor-pointer"
                >
                  <span>Mã mời: {workspace?.joinCode || DEFAULT_JOIN_CODE}</span>
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                  ) : (
                    <Copy className="w-3.5 h-3.5 text-slate-400" />
                  )}
                </button>
              )}
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {membersList.map((m) => (
                <div
                  key={m.uid}
                  className="py-3 first:pt-1 last:pb-1 flex items-center justify-between gap-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {m.staffName}
                      {m.uid === currentUid ? ' (Bạn)' : ''}
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {m.role === 'manager' ? 'Quản lý chi nhánh' : 'Nhân viên Sale'} · {m.branch}
                    </p>
                  </div>

                  {actualRole === 'manager' && m.uid !== currentUid ? (
                    <button
                      type="button"
                      onClick={() =>
                        void onUpdateMemberRole(
                          m.uid,
                          m.role === 'manager' ? 'employee' : 'manager'
                        )
                      }
                      className="min-h-[38px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Shield className="w-3.5 h-3.5" />
                      <span>{m.role === 'manager' ? 'Chuyển Nhân viên' : 'Cấp Quản lý'}</span>
                    </button>
                  ) : (
                    <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                      {m.role === 'manager' ? 'Quản lý' : 'Nhân viên'}
                    </span>
                  )}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
