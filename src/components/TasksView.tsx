import React, { useMemo, useState } from 'react';
import {
  Check,
  CheckSquare,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { formatShortDateVn, getLocalIsoDate } from '../lib/lumioSeed';
import {
  MemberRole,
  SHIFT_META,
  StaffProfile,
  TaskPriority,
  TaskShiftFilter,
  TaskStatus,
  WorkTask,
} from '../types/lumio';

interface TasksViewProps {
  currentUid: string;
  currentStaffId: string;
  effectiveRole: MemberRole;
  staffList: StaffProfile[];
  tasks: WorkTask[];
  onToggleChecklistItem: (task: WorkTask, itemId: string) => Promise<void>;
  onSetTaskStatus: (task: WorkTask, status: TaskStatus) => Promise<void>;
  onDeleteTask: (taskId: string) => Promise<void>;
  onCreateTask: (input: {
    date: string;
    shiftCode: TaskShiftFilter;
    title: string;
    description: string;
    assigneeStaffId: string;
    priority: TaskPriority;
    dueTime: string;
    checklistTexts: string[];
  }) => Promise<void>;
  modalOpen: boolean;
  presetDate: string;
  onOpenModal: (date: string) => void;
  onCloseModal: () => void;
}

const CHECKLIST_TEMPLATES: { label: string; title: string; items: string[] }[] = [
  {
    label: 'Mở ca Sale',
    title: 'Checklist mở ca & chuẩn bị quầy Sale',
    items: [
      'Khởi động máy POS & kiểm tra quỹ tiền lẻ',
      'Lau dọn quầy tư vấn và kiểm tra mẫu trưng bày',
      'Xem lại các đơn hàng cần xử lý trong ca',
    ],
  },
  {
    label: 'Chốt ca cuối ngày',
    title: 'Bàn giao ca & tổng kết doanh thu cuối ngày',
    items: [
      'Đối soát hóa đơn & tiền mặt / chuyển khoản',
      'Cập nhật số lượng tồn kho sản phẩm chủ lực',
      'Ghi chú đầu việc chuyển tiếp cho ca ngày mai',
    ],
  },
  {
    label: 'Xếp lịch Chủ Nhật',
    title: 'Rà soát & công bố lịch xếp ca tuần mới',
    items: [
      'Tổng hợp yêu cầu đổi ca hoặc xin nghỉ phép',
      'Cân đối nhân sự Ca Sáng / Ca Chiều Chi nhánh 3/2',
      'Xuất & gửi thông báo lịch tuần mới cho cả nhóm',
    ],
  },
];

export const TasksView: React.FC<TasksViewProps> = ({
  currentUid,
  currentStaffId,
  effectiveRole,
  staffList,
  tasks,
  onToggleChecklistItem,
  onSetTaskStatus,
  onDeleteTask,
  onCreateTask,
  modalOpen,
  presetDate,
  onOpenModal,
  onCloseModal,
}) => {
  const [statusFilter, setStatusFilter] = useState<'all' | 'open' | 'done'>('open');
  const [assigneeFilter, setAssigneeFilter] = useState<'all' | 'mine'>('all');

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [date, setDate] = useState(presetDate || getLocalIsoDate());
  const [shiftCode, setShiftCode] = useState<TaskShiftFilter>('ALL');
  const [assigneeStaffId, setAssigneeStaffId] = useState('all');
  const [priority, setPriority] = useState<TaskPriority>('medium');
  const [dueTime, setDueTime] = useState('18:00');
  const [checklistInput, setChecklistInput] = useState('');
  const [checklistItems, setChecklistItems] = useState<string[]>([
    'Kiểm tra tình trạng quầy & thiết bị',
  ]);
  const [submitting, setSubmitting] = useState(false);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (statusFilter === 'open' && t.status === 'done') return false;
      if (statusFilter === 'done' && t.status !== 'done') return false;
      if (
        assigneeFilter === 'mine' &&
        t.assigneeStaffId !== 'all' &&
        t.assigneeStaffId !== currentStaffId
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, statusFilter, assigneeFilter, currentStaffId]);

  const openModalWithDate = () => {
    setDate(presetDate || getLocalIsoDate());
    onOpenModal(presetDate || getLocalIsoDate());
  };

  const handleAddChecklistLine = () => {
    const clean = checklistInput.trim();
    if (!clean || checklistItems.length >= 12) return;
    setChecklistItems((prev) => [...prev, clean]);
    setChecklistInput('');
  };

  const applyTemplate = (tpl: (typeof CHECKLIST_TEMPLATES)[number]) => {
    setTitle(tpl.title);
    setChecklistItems([...tpl.items]);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      await onCreateTask({
        date,
        shiftCode,
        title,
        description,
        assigneeStaffId,
        priority,
        dueTime,
        checklistTexts: checklistItems,
      });
      setTitle('');
      setDescription('');
      setChecklistItems(['Kiểm tra tình trạng quầy & thiết bị']);
      onCloseModal();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Checklist & Phân công theo ca · Chi nhánh 3/2
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50 mt-0.5">
            Quản lý công việc
          </h1>
        </div>

        <button
          type="button"
          onClick={openModalWithDate}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-xs font-semibold inline-flex items-center gap-2 transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm công việc</span>
        </button>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
          {(
            [
              { id: 'open', label: 'Đang mở' },
              { id: 'done', label: 'Đã xong' },
              { id: 'all', label: 'Tất cả' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setAssigneeFilter('all')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              assigneeFilter === 'all'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Cả chi nhánh
          </button>
          <button
            type="button"
            onClick={() => setAssigneeFilter('mine')}
            className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
              assigneeFilter === 'mine'
                ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400'
            }`}
          >
            Việc của tôi
          </button>
        </div>
      </div>

      {/* Tasks List */}
      <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 divide-y divide-slate-100 dark:divide-slate-800">
        {filteredTasks.length === 0 ? (
          <div className="p-10 text-center space-y-3">
            <CheckSquare className="w-8 h-8 text-slate-300 dark:text-slate-700 mx-auto" />
            <p className="text-sm text-slate-600 dark:text-slate-400">
              Không có công việc nào trong bộ lọc này.
            </p>
          </div>
        ) : (
          filteredTasks.map((task) => {
            const isDone = task.status === 'done';
            const assigneeName =
              task.assigneeStaffId === 'all'
                ? 'Cả nhóm'
                : staffList.find((s) => s.id === task.assigneeStaffId)?.name ||
                  task.assigneeStaffId;
            const doneCount = task.checklist.filter((c) => c.done).length;

            return (
              <div key={task.id} className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <button
                    type="button"
                    onClick={() => void onSetTaskStatus(task, isDone ? 'todo' : 'done')}
                    className="flex items-start gap-3 text-left flex-1 min-w-0 cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 w-6 h-6 rounded-lg border flex items-center justify-center shrink-0 transition-colors ${
                        isDone
                          ? 'bg-teal-700 border-teal-700 text-white'
                          : 'border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900'
                      }`}
                    >
                      {isDone && <Check className="w-4 h-4" />}
                    </span>
                    <div className="min-w-0">
                      <h3
                        className={`text-sm sm:text-base font-semibold ${
                          isDone
                            ? 'line-through text-slate-400 dark:text-slate-500'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {task.title}
                      </h3>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums mt-1">
                        {formatShortDateVn(task.date)} · {assigneeName} ·{' '}
                        {task.shiftCode === 'ALL'
                          ? 'Mọi ca'
                          : SHIFT_META[task.shiftCode].shortLabel}
                        {task.dueTime ? ` · Hạn ${task.dueTime}` : ''}
                        {task.priority === 'high' ? ' · Ưu tiên cao' : ''}
                      </p>
                    </div>
                  </button>

                  <div className="flex items-center gap-2 shrink-0">
                    {task.checklist.length > 0 && (
                      <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                        {doneCount}/{task.checklist.length}
                      </span>
                    )}
                    {(effectiveRole === 'manager' || task.createdByUid === currentUid) && (
                      <button
                        type="button"
                        onClick={() => void onDeleteTask(task.id)}
                        aria-label="Xóa công việc"
                        className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>

                {task.description && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pl-9">
                    {task.description}
                  </p>
                )}

                {task.checklist.length > 0 && (
                  <div className="pl-9 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {task.checklist.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => void onToggleChecklistItem(task, item.id)}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-100 dark:border-slate-800/80 hover:bg-slate-50 dark:hover:bg-slate-900/70 flex items-center gap-2.5 text-left transition-colors cursor-pointer"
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
          })
        )}
      </div>

      {/* Create Task Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-sm p-0 sm:p-4">
          <form
            onSubmit={handleSubmit}
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-6 space-y-4"
          >
            <div className="w-10 h-1.5 bg-slate-300 dark:bg-slate-700 rounded-full mx-auto sm:hidden" />
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                Giao công việc & Checklist mới
              </h3>
              <button
                type="button"
                onClick={onCloseModal}
                aria-label="Đóng"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Quick smart templates */}
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Mẫu nhanh theo ca Lumio
              </span>
              <div className="flex flex-wrap gap-2">
                {CHECKLIST_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.label}
                    type="button"
                    onClick={() => applyTemplate(tpl)}
                    className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                  >
                    {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-title" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Tiêu đề công việc
              </label>
              <input
                id="task-title"
                type="text"
                required
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ví dụ: Kiểm tra tồn kho & trưng bày đầu ca"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="task-date" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Ngày thực hiện
                </label>
                <input
                  id="task-date"
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="space-y-1.5">
                <label htmlFor="task-due" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Hạn hoàn thành
                </label>
                <input
                  id="task-due"
                  type="time"
                  value={dueTime}
                  onChange={(e) => setDueTime(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="space-y-1.5">
                <label htmlFor="task-assignee" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Người phụ trách
                </label>
                <select
                  id="task-assignee"
                  value={assigneeStaffId}
                  onChange={(e) => setAssigneeStaffId(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="all">Cả nhóm</option>
                  {staffList.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="task-shift" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Gắn theo ca
                </label>
                <select
                  id="task-shift"
                  value={shiftCode}
                  onChange={(e) => setShiftCode(e.target.value as TaskShiftFilter)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="ALL">Mọi ca</option>
                  <option value="MORNING">Ca Sáng</option>
                  <option value="AFTERNOON">Ca Chiều</option>
                  <option value="FIXED_10_20">Ca 10 - 20H</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="task-priority" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                  Mức ưu tiên
                </label>
                <select
                  id="task-priority"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TaskPriority)}
                  className="w-full min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                >
                  <option value="high">Cao</option>
                  <option value="medium">Bình thường</option>
                  <option value="low">Thấp</option>
                </select>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="task-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Mô tả chi tiết (tùy chọn)
              </label>
              <textarea
                id="task-desc"
                rows={2}
                maxLength={400}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Ghi chú thêm cho nhân sự thực hiện..."
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300">
                Đầu việc con (Checklist · tối đa 12 mục)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  maxLength={120}
                  value={checklistInput}
                  onChange={(e) => setChecklistInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddChecklistLine();
                    }
                  }}
                  placeholder="Nhập đầu việc nhỏ rồi bấm Thêm"
                  className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
                <button
                  type="button"
                  onClick={handleAddChecklistLine}
                  className="min-h-[44px] px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Thêm
                </button>
              </div>
              {checklistItems.length > 0 && (
                <ul className="space-y-1.5 max-h-36 overflow-y-auto">
                  {checklistItems.map((item, idx) => (
                    <li
                      key={`${idx}-${item}`}
                      className="px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-900/70 flex items-center justify-between gap-2 text-xs"
                    >
                      <span className="truncate">{item}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setChecklistItems((prev) => prev.filter((_, i) => i !== idx))
                        }
                        aria-label="Xóa mục"
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="button"
                onClick={onCloseModal}
                className="flex-1 min-h-[44px] rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting || !title.trim()}
                className="flex-1 min-h-[44px] rounded-xl bg-teal-700 hover:bg-teal-800 text-white text-sm font-semibold disabled:opacity-50 cursor-pointer"
              >
                {submitting ? 'Đang tạo...' : 'Giao việc & Thông báo'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
