import {
  Check,
  ChevronDown,
  ChevronRight,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { Goal, Task, TaskBucket, TaskPriority } from '../types/study';
import {
  classifyTaskBucket,
  formatRelativeDateVi,
  getTodayISO,
} from '../utils/date';
import { PRIORITY_LABELS, TASK_BUCKET_LABELS } from '../utils/labels';
import { ConfirmDialog } from './ConfirmDialog';

type FilterTab = 'all' | TaskBucket;

interface TasksViewProps {
  tasks: Task[];
  goals: Goal[];
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddSubtask: (taskId: string, title: string) => void;
  onToggleSubtask: (taskId: string, subtaskId: string) => void;
  onDeleteSubtask: (taskId: string, subtaskId: string) => void;
  onOpenNewTask: (defaultDueDate?: string) => void;
  onEditTask: (task: Task) => void;
}

const BUCKET_META: Record<
  TaskBucket,
  { label: string; subtitle: string; accentClass: string }
> = {
  overdue: {
    label: TASK_BUCKET_LABELS.overdue,
    subtitle: 'Các việc đã quá hạn cần xử lý trước',
    accentClass: 'text-[#f87171]',
  },
  today: {
    label: TASK_BUCKET_LABELS.today,
    subtitle: 'Tập trung hoàn thành trong hôm nay',
    accentClass: 'text-[#5b8def]',
  },
  upcoming: {
    label: TASK_BUCKET_LABELS.upcoming,
    subtitle: 'Kế hoạch cho những ngày tiếp theo',
    accentClass: 'text-[#e8edf5]',
  },
  completed: {
    label: TASK_BUCKET_LABELS.completed,
    subtitle: 'Các công việc đã hoàn tất',
    accentClass: 'text-[#34d399]',
  },
};

export function TasksView({
  tasks,
  goals,
  onToggleTask,
  onDeleteTask,
  onAddSubtask,
  onToggleSubtask,
  onDeleteSubtask,
  onOpenNewTask,
  onEditTask,
}: TasksViewProps) {
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [expandedTaskIds, setExpandedTaskIds] = useState<Set<string>>(() => {
    const init = new Set<string>();
    const firstWithSub = tasks.find((t) => !t.completed && t.subtasks.length > 0);
    if (firstWithSub) init.add(firstWithSub.id);
    return init;
  });
  const [subtaskDrafts, setSubtaskDrafts] = useState<Record<string, string>>({});
  const [showCompletedGroup, setShowCompletedGroup] = useState(true);
  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const todayISO = getTodayISO();

  const goalMap = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of goals) map.set(g.id, g.title);
    return map;
  }, [goals]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (q) {
        const matchTitle = t.title.toLowerCase().includes(q);
        const matchNotes = (t.notes ?? '').toLowerCase().includes(q);
        const matchSub = t.subtasks.some((s) => s.title.toLowerCase().includes(q));
        if (!matchTitle && !matchNotes && !matchSub) return false;
      }
      return true;
    });
  }, [tasks, search, priorityFilter]);

  const grouped = useMemo(() => {
    const buckets: Record<TaskBucket, Task[]> = {
      overdue: [],
      today: [],
      upcoming: [],
      completed: [],
    };
    for (const t of filteredTasks) {
      buckets[classifyTaskBucket(t, todayISO)].push(t);
    }
    buckets.overdue.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    buckets.upcoming.sort((a, b) => a.dueDate.localeCompare(b.dueDate));
    buckets.today.sort((a, b) => {
      const order = { high: 0, medium: 1, low: 2 };
      return order[a.priority] - order[b.priority];
    });
    buckets.completed.sort((a, b) =>
      (b.completedAt || b.dueDate).localeCompare(a.completedAt || a.dueDate)
    );
    return buckets;
  }, [filteredTasks, todayISO]);

  const toggleExpand = (taskId: string) => {
    setExpandedTaskIds((prev) => {
      const next = new Set(prev);
      if (next.has(taskId)) next.delete(taskId);
      else next.add(taskId);
      return next;
    });
  };

  const handleSubtaskSubmit = (e: React.FormEvent, taskId: string) => {
    e.preventDefault();
    const draft = (subtaskDrafts[taskId] ?? '').trim();
    if (!draft) return;
    onAddSubtask(taskId, draft);
    setSubtaskDrafts((prev) => ({ ...prev, [taskId]: '' }));
    setExpandedTaskIds((prev) => new Set(prev).add(taskId));
  };

  const tabs: Array<{ id: FilterTab; label: string; count: number }> = [
    { id: 'all', label: 'Tất cả', count: filteredTasks.length },
    { id: 'today', label: TASK_BUCKET_LABELS.today, count: grouped.today.length },
    { id: 'upcoming', label: TASK_BUCKET_LABELS.upcoming, count: grouped.upcoming.length },
    { id: 'overdue', label: TASK_BUCKET_LABELS.overdue, count: grouped.overdue.length },
    { id: 'completed', label: TASK_BUCKET_LABELS.completed, count: grouped.completed.length },
  ];

  const renderTaskRow = (task: Task) => {
    const bucket = classifyTaskBucket(task, todayISO);
    const expanded = expandedTaskIds.has(task.id);
    const subDone = task.subtasks.filter((s) => s.completed).length;
    const subTotal = task.subtasks.length;
    const goalTitle = task.goalId ? goalMap.get(task.goalId) : undefined;

    return (
      <li key={task.id} className="py-3.5 group">
        <div className="flex items-start gap-3">
          <button
            type="button"
            onClick={() => onToggleTask(task.id)}
            aria-label={task.completed ? 'Bỏ hoàn thành' : 'Đánh dấu hoàn thành'}
            className={`mt-0.5 w-[18px] h-[18px] rounded-[5px] border flex items-center justify-center shrink-0 transition-colors ${
              task.completed
                ? 'bg-[#5b8def] border-[#5b8def] text-white'
                : bucket === 'overdue'
                ? 'border-[#f87171]/60 hover:border-[#f87171]'
                : 'border-white/25 hover:border-[#5b8def]'
            }`}
          >
            {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
          </button>

          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p
                  className={`text-[14.5px] font-medium leading-snug ${
                    task.completed ? 'line-through text-[#667085]' : 'text-[#e8edf5]'
                  }`}
                >
                  {task.title}
                </p>
                {task.notes && (
                  <p className="mt-1 text-xs text-[#98a2b3] leading-relaxed">
                    {task.notes}
                  </p>
                )}
              </div>

              <div className="flex items-center gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 focus-within:opacity-100 transition-opacity shrink-0">
                <button
                  type="button"
                  onClick={() => onEditTask(task)}
                  aria-label="Chỉnh sửa công việc"
                  className="p-1.5 rounded-lg text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.06] transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setTaskToDelete(task)}
                  aria-label="Xóa công việc"
                  className="p-1.5 rounded-lg text-[#667085] hover:text-[#f87171] hover:bg-white/[0.06] transition-colors"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Metadata (unboxed, clean typographic separators) */}
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#667085]">
              <span
                className={`font-mono tabular-nums ${
                  bucket === 'overdue' ? 'text-[#f87171]' : ''
                }`}
              >
                {formatRelativeDateVi(task.dueDate)}
                {task.dueTime ? ` · ${task.dueTime}` : ''}
              </span>
              <span aria-hidden="true">·</span>
              <span
                className={
                  task.priority === 'high' && !task.completed ? 'text-[#fbbf24]' : ''
                }
              >
                Ưu tiên {PRIORITY_LABELS[task.priority].toLowerCase()}
              </span>
              {goalTitle && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="truncate max-w-[220px]">{goalTitle}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => toggleExpand(task.id)}
                className="inline-flex items-center gap-1 text-[#98a2b3] hover:text-[#e8edf5] transition-colors"
              >
                {expanded ? (
                  <ChevronDown className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
                <span className="font-mono tabular-nums">
                  {subTotal > 0 ? `${subDone}/${subTotal} việc con` : 'Việc con'}
                </span>
              </button>
            </div>

            {/* Expandable Subtasks */}
            {expanded && (
              <div className="mt-3 pl-3 sm:pl-4 space-y-2 border-l border-white/[0.08]">
                {task.subtasks.length > 0 && (
                  <ul className="space-y-1.5">
                    {task.subtasks.map((sub) => (
                      <li key={sub.id} className="flex items-center gap-2.5 group/sub">
                        <button
                          type="button"
                          onClick={() => onToggleSubtask(task.id, sub.id)}
                          aria-label={sub.completed ? 'Bỏ hoàn thành việc con' : 'Hoàn thành việc con'}
                          className={`w-3.5 h-3.5 rounded-[3px] border flex items-center justify-center shrink-0 transition-colors ${
                            sub.completed
                              ? 'bg-[#5b8def] border-[#5b8def] text-white'
                              : 'border-white/25 hover:border-[#5b8def]'
                          }`}
                        >
                          {sub.completed && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </button>
                        <span
                          className={`flex-1 text-[13px] ${
                            sub.completed
                              ? 'line-through text-[#667085]'
                              : 'text-[#cbd5e1]'
                          }`}
                        >
                          {sub.title}
                        </span>
                        <button
                          type="button"
                          onClick={() => onDeleteSubtask(task.id, sub.id)}
                          aria-label="Xóa việc con"
                          className="p-1 text-[#4b5563] hover:text-[#f87171] opacity-100 sm:opacity-0 sm:group-hover/sub:opacity-100 transition-all"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}

                <form
                  onSubmit={(e) => handleSubtaskSubmit(e, task.id)}
                  className="flex items-center gap-2 max-w-md pt-0.5"
                >
                  <input
                    type="text"
                    value={subtaskDrafts[task.id] ?? ''}
                    onChange={(e) =>
                      setSubtaskDrafts((prev) => ({
                        ...prev,
                        [task.id]: e.target.value,
                      }))
                    }
                    placeholder="Thêm việc con..."
                    className="flex-1 px-2.5 py-1.5 text-xs bg-[#0b0d11] border border-white/[0.08] rounded-md text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
                  />
                  <button
                    type="submit"
                    disabled={!(subtaskDrafts[task.id] ?? '').trim()}
                    className="px-2.5 py-1.5 text-xs font-medium text-[#cbd5e1] bg-white/[0.05] hover:bg-white/[0.1] disabled:opacity-35 rounded-md transition-colors whitespace-nowrap"
                  >
                    Thêm
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </li>
    );
  };

  const renderBucketSection = (bucket: TaskBucket, items: Task[]) => {
    if (activeTab === 'all' && bucket === 'overdue' && items.length === 0) {
      return null;
    }
    const meta = BUCKET_META[bucket];
    const isCompletedCollapsed =
      activeTab === 'all' && bucket === 'completed' && !showCompletedGroup;

    return (
      <section
        key={bucket}
        className="bg-[#12151c] border border-white/[0.07] rounded-xl px-5 sm:px-6 py-4"
      >
        <div className="flex items-center justify-between gap-4 pb-3 border-b border-white/[0.06]">
          <div className="flex items-baseline gap-2.5">
            <h2 className={`text-sm font-semibold ${meta.accentClass}`}>
              {meta.label}
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#667085]">
              {items.length}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {activeTab === 'all' && bucket === 'completed' && items.length > 0 && (
              <button
                type="button"
                onClick={() => setShowCompletedGroup((v) => !v)}
                className="text-xs text-[#98a2b3] hover:text-[#e8edf5] transition-colors whitespace-nowrap"
              >
                {showCompletedGroup ? 'Thu gọn' : 'Hiện tất cả'}
              </button>
            )}
            {bucket === 'today' && (
              <button
                type="button"
                onClick={() => onOpenNewTask(todayISO)}
                className="flex items-center gap-1 text-xs font-medium text-[#98a2b3] hover:text-[#e8edf5] transition-colors whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" />
                Thêm việc hôm nay
              </button>
            )}
          </div>
        </div>

        {isCompletedCollapsed ? (
          <p className="py-3 text-xs text-[#667085]">
            Đã thu gọn {items.length} công việc hoàn thành.
          </p>
        ) : items.length === 0 ? (
          <p className="py-6 text-sm text-[#667085]">{meta.subtitle} — hiện đang trống.</p>
        ) : (
          <ul className="divide-y divide-white/[0.06]">
            {items.map(renderTaskRow)}
          </ul>
        )}
      </section>
    );
  };

  const bucketsToShow: TaskBucket[] =
    activeTab === 'all'
      ? ['overdue', 'today', 'upcoming', 'completed']
      : [activeTab];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f1f5f9]">
            Công việc &amp; Nhắc nhở
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Quản lý việc học theo nhóm Hôm nay, Sắp tới, Quá hạn và Đã xong.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenNewTask(todayISO)}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Thêm công việc
        </button>
      </div>

      {/* Filters & Segmented Tabs */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Lọc nhóm công việc"
          className="inline-flex items-center gap-1 p-1 bg-[#12151c] border border-white/[0.07] rounded-lg overflow-x-auto max-w-full"
        >
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-white/[0.1] text-[#f8fafc]'
                    : 'text-[#98a2b3] hover:text-[#e8edf5]'
                }`}
              >
                <span>{tab.label}</span>
                <span className="font-mono tabular-nums text-[11px] text-[#667085]">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-2.5">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm công việc hoặc việc con..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#12151c] border border-white/[0.08] rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
            />
          </div>
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
            aria-label="Lọc theo mức ưu tiên"
            className="px-3 py-2 text-xs bg-[#12151c] border border-white/[0.08] rounded-lg text-[#e8edf5] focus:border-[#5b8def] whitespace-nowrap"
          >
            <option value="all">Mọi mức ưu tiên</option>
            <option value="high">Ưu tiên cao</option>
            <option value="medium">Ưu tiên trung bình</option>
            <option value="low">Ưu tiên thấp</option>
          </select>
        </div>
      </div>

      {/* Sections */}
      <div className="space-y-4">
        {bucketsToShow.map((bucket) => renderBucketSection(bucket, grouped[bucket]))}
      </div>

      <ConfirmDialog
        open={Boolean(taskToDelete)}
        title="Xóa công việc"
        description={`Bạn có chắc muốn xóa "${taskToDelete?.title ?? ''}" cùng các việc con bên trong?`}
        confirmLabel="Xóa"
        destructive
        onConfirm={() => {
          if (taskToDelete) onDeleteTask(taskToDelete.id);
        }}
        onCancel={() => setTaskToDelete(null)}
      />
    </div>
  );
}
