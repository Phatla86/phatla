import React, { useState } from 'react';
import { User } from 'firebase/auth';
import {
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  KeyRound,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
  Users,
} from 'lucide-react';
import { LUMIO_INITIAL_STAFF } from '../lib/lumioSeed';
import { DEFAULT_BRANCH, DEFAULT_JOIN_CODE, SHIFT_META } from '../types/lumio';
import { ThemeMode } from '../hooks/useTheme';

interface AuthGateProps {
  user: User | null;
  isBootstrappedAdmin: boolean;
  busyAction: boolean;
  theme: ThemeMode;
  onToggleTheme: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onInitWorkspace: (staffId: string) => Promise<void>;
  onJoinWorkspace: (joinCode: string, staff: { id: string; name: string }) => Promise<void>;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  user,
  isBootstrappedAdmin,
  busyAction,
  theme,
  onToggleTheme,
  onSignIn,
  onSignOut,
  onInitWorkspace,
  onJoinWorkspace,
}) => {
  const [selectedStaffId, setSelectedStaffId] = useState<string>('phat');
  const [joinCode, setJoinCode] = useState<string>(DEFAULT_JOIN_CODE);
  const [authError, setAuthError] = useState<string>('');
  const [signingIn, setSigningIn] = useState(false);

  const handleGoogleLogin = async () => {
    setAuthError('');
    setSigningIn(true);
    try {
      await onSignIn();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Đăng nhập không thành công.';
      setAuthError(
        msg.includes('popup-closed')
          ? 'Bạn đã đóng cửa sổ đăng nhập Google. Vui lòng thử lại.'
          : 'Không thể kết nối đăng nhập Google. Vui lòng thử lại.'
      );
    } finally {
      setSigningIn(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    const chosen = LUMIO_INITIAL_STAFF.find((s) => s.id === selectedStaffId) || LUMIO_INITIAL_STAFF[0];
    try {
      await onJoinWorkspace(joinCode, { id: chosen.id, name: chosen.name });
    } catch {
      setAuthError('Mã chi nhánh chưa chính xác hoặc không gian làm việc chưa được Quản lý khởi tạo.');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#090D16] text-slate-900 dark:text-slate-100 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2.5 whitespace-nowrap shrink-0">
          <div className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center font-display font-bold text-base">
            L
          </div>
          <span className="font-display font-bold text-base tracking-tight">Lumio WorkSync</span>
        </div>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label="Đổi giao diện sáng tối"
          className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
        >
          {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
        </button>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-6 py-6 sm:py-10 flex items-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-6 flex flex-col justify-center space-y-5">
            <p className="text-xs font-medium text-teal-700 dark:text-teal-400 tracking-wide">
              Lumio · {DEFAULT_BRANCH} · Đồng bộ thời gian thực
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-slate-50 text-balance">
              Xem nhanh ca làm hôm nay, quản lý việc mượt trên mọi thiết bị
            </h1>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400 leading-relaxed max-w-lg">
              Thiết kế tối ưu cho thao tác một tay trên điện thoại và bảng ma trận đầy đủ trên máy tính bảng. Tự động nhắc giờ vào ca, nghỉ giữa ca, hỗ trợ xin đổi ca và đồng bộ tức thì.
            </p>

            <div className="pt-2 space-y-3 border-t border-slate-200 dark:border-slate-800">
              <div className="flex items-start gap-3">
                <CalendarClock className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Bám sát khung ca thực tế Lumio
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 font-mono tabular-nums mt-0.5">
                    Sáng 09:00–18:00 · Chiều 13:00–22:00 · Cố định 10:00–20:00
                  </p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <Users className="w-5 h-5 text-teal-700 dark:text-teal-400 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    Đội ngũ Chi nhánh 3/2 sẵn sàng
                  </p>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    Vân · V.Khang · Nga · Trúc · Phát — cập nhật đổi ca & checklist theo ca
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6 flex">
            <div className="w-full rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              {!user ? (
                <>
                  <div className="space-y-2">
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                      Đăng nhập để đồng bộ lịch làm
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                      Sử dụng tài khoản Google để nhận diện vai trò Quản lý hoặc Nhân viên và đồng bộ thông báo đẩy trên thiết bị của bạn.
                    </p>
                  </div>

                  {authError && (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300">
                      {authError}
                    </div>
                  )}

                  <div className="space-y-3">
                    <button
                      type="button"
                      disabled={signingIn}
                      onClick={handleGoogleLogin}
                      className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2.5 transition-all disabled:opacity-60 cursor-pointer"
                    >
                      <span>{signingIn ? 'Đang kết nối Google...' : 'Tiếp tục với Google'}</span>
                      <ArrowRight className="w-4 h-4" />
                    </button>
                    <p className="text-xs text-slate-500 dark:text-slate-400 text-center">
                      Dữ liệu được bảo mật và phân quyền theo chi nhánh Lumio.
                    </p>
                  </div>
                </>
              ) : isBootstrappedAdmin ? (
                <>
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 dark:text-teal-400">
                        <ShieldCheck className="w-4 h-4" />
                        Tài khoản Quản lý
                      </span>
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="min-h-[36px] px-2.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Đổi tài khoản
                      </button>
                    </div>
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                      Khởi tạo không gian {DEFAULT_BRANCH}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Chọn tên nhân sự của bạn trong bảng xếp ca Lumio để đồng bộ sẵn 5 nhân sự, lịch tuần 7/12 – 13/12 và checklist theo ca.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Hồ sơ gắn với tài khoản Quản lý
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {LUMIO_INITIAL_STAFF.map((s) => {
                        const active = selectedStaffId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedStaffId(s.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 dark:border-teal-500 text-teal-900 dark:text-teal-100'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="text-sm font-semibold">{s.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {SHIFT_META[s.defaultShiftCode].shortLabel}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {authError && (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300">
                      {authError}
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={busyAction}
                    onClick={() => onInitWorkspace(selectedStaffId)}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {busyAction
                        ? 'Đang đồng bộ dữ liệu Lumio...'
                        : 'Khởi tạo & Nạp lịch Lumio'}
                    </span>
                  </button>
                </>
              ) : (
                <form onSubmit={handleJoinSubmit} className="space-y-5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
                      {user.email}
                    </span>
                    <button
                      type="button"
                      onClick={onSignOut}
                      className="min-h-[36px] px-2.5 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 inline-flex items-center gap-1 shrink-0"
                    >
                      <LogOut className="w-3.5 h-3.5" />
                      Đăng xuất
                    </button>
                  </div>

                  <div className="space-y-1.5">
                    <h2 className="font-display text-xl font-bold text-slate-900 dark:text-slate-50">
                      Tham gia nhóm {DEFAULT_BRANCH}
                    </h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      Nhập mã chi nhánh từ Quản lý và chọn tên của bạn trong danh sách Sale.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label
                      htmlFor="lumio-join-code"
                      className="block text-xs font-medium text-slate-700 dark:text-slate-300"
                    >
                      Mã tham gia chi nhánh
                    </label>
                    <div className="relative">
                      <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="lumio-join-code"
                        type="text"
                        required
                        value={joinCode}
                        onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                        placeholder="Ví dụ: LUMIO32"
                        className="w-full min-h-[44px] pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono uppercase tracking-wider focus:outline-none focus:ring-2 focus:ring-teal-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                      Bạn là nhân sự nào?
                    </label>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {LUMIO_INITIAL_STAFF.map((s) => {
                        const active = selectedStaffId === s.id;
                        return (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setSelectedStaffId(s.id)}
                            className={`min-h-[44px] px-3 py-2 rounded-xl border text-left transition-colors cursor-pointer ${
                              active
                                ? 'border-teal-700 bg-teal-50 dark:bg-teal-950/50 dark:border-teal-500 text-teal-900 dark:text-teal-100'
                                : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                          >
                            <div className="text-sm font-semibold">{s.name}</div>
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {s.roleTitle}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {authError && (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-900 p-3 text-xs text-rose-700 dark:text-rose-300">
                      {authError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={busyAction}
                    className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-60 cursor-pointer"
                  >
                    <span>{busyAction ? 'Đang tham gia...' : 'Vào lịch làm việc'}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};
