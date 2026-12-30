import {
  ArrowRight,
  Check,
  ExternalLink,
  FileText,
  FolderOpen,
  Plus,
  Star,
  Target,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { DocumentItem, Folder, Goal, NavSection, Task } from '../types/study';
import {
  classifyTaskBucket,
  diffDaysFromToday,
  formatHeaderDateVi,
  formatRelativeDateVi,
  getGoalProgress,
  getTodayISO,
  isSafeUrl,
} from '../utils/date';
import { DOCUMENT_STATUS_LABELS } from '../utils/labels';

interface DashboardViewProps {
  displayName: string;
  showCompletedOnDashboard: boolean;
  tasks: Task[];
  goals: Goal[];
  documents: DocumentItem[];
  folders: Folder[];
  onNavigate: (section: NavSection) => void;
  onOpenGoal: (goalId: string) => void;
  onOpenFolder: (folderId: string | null) => void;
  onToggleTask: (id: string) => void;
  onQuickAddTask: (title: string) => void;
  onEditTask: (task: Task) => void;
  onOpenNewTask: () => void;
  onOpenNewGoal: () => void;
  onOpenNewDoc: () => void;
  onOpenDoc: (doc: DocumentItem) => void;
}

const PRIORITY_LABEL: Record<Task['priority'], string> = {
  high: 'Ưu tiên cao',
  medium: 'Trung bình',
  low: 'Thấp',
};

export function DashboardView({
  displayName,
  showCompletedOnDashboard,
  tasks,
  goals,
  documents,
  folders,
  onNavigate,
  onOpenGoal,
  onOpenFolder,
  onToggleTask,
  onQuickAddTask,
  onEditTask,
  onOpenNewTask,
  onOpenNewGoal,
  onOpenNewDoc,
  onOpenDoc,
}: DashboardViewProps) {
  const [quickTitle, setQuickTitle] = useState('');
  const todayISO = getTodayISO();

  const todayTasks = useMemo(() => {
    const list = tasks.filter((t) => {
      if (t.dueDate === todayISO) {
        return showCompletedOnDashboard ? true : !t.completed;
      }
      return false;
    });
    return list.sort((a, b) => Number(a.completed) - Number(b.completed));
  }, [tasks, todayISO, showCompletedOnDashboard]);

  const upcomingDeadlines = useMemo(() => {
    type DeadlineItem = {
      id: string;
      title: string;
      date: string;
      kind: 'task' | 'goal';
      overdue: boolean;
      goalId?: string;
      task?: Task;
    };

    const items: DeadlineItem[] = [];

    for (const t of tasks) {
      if (t.completed) continue;
      const bucket = classifyTaskBucket(t, todayISO);
      const diff = diffDaysFromToday(t.dueDate, todayISO);
      if (bucket === 'overdue' || (bucket === 'upcoming' && diff <= 10)) {
        items.push({
          id: `t_${t.id}`,
          title: t.title,
          date: t.dueDate,
          kind: 'task',
          overdue: bucket === 'overdue',
          task: t,
        });
      }
    }

    for (const g of goals) {
      if (!g.targetDate) continue;
      const diff = diffDaysFromToday(g.targetDate, todayISO);
      const prog = getGoalProgress(g);
      if (prog.total > 0 && prog.completed === prog.total) continue;
      if (diff <= 30) {
        items.push({
          id: `g_${g.id}`,
          title: g.title,
          date: g.targetDate,
          kind: 'goal',
          overdue: diff < 0,
          goalId: g.id,
        });
      }
    }

    return items.sort((a, b) => a.date.localeCompare(b.date)).slice(0, 6);
  }, [tasks, goals, todayISO]);

  const quickAccessDocs = useMemo(() => {
    const sorted = [...documents].sort((a, b) => {
      if (a.favorite !== b.favorite) return Number(b.favorite) - Number(a.favorite);
      const aTime = a.lastOpenedAt || a.updatedAt;
      const bTime = b.lastOpenedAt || b.updatedAt;
      return bTime.localeCompare(aTime);
    });
    return sorted.slice(0, 5);
  }, [documents]);

  const topFolders = useMemo(() => {
    return folders.filter((f) => f.parentId === null).slice(0, 3);
  }, [folders]);

  const goalNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const g of goals) map.set(g.id, g.title);
    return map;
  }, [goals]);

  const folderNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const f of folders) map.set(f.id, f.name);
    return map;
  }, [folders]);

  const openTodayCount = todayTasks.filter((t) => !t.completed).length;
  const overdueCount = tasks.filter(
    (t) => !t.completed && t.dueDate < todayISO
  ).length;

  const handleQuickSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    onQuickAddTask(trimmed);
    setQuickTitle('');
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div>
          <p className="text-xs text-[#98a2b3] mb-1.5">{formatHeaderDateVi()}</p>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[#f1f5f9]">
            Xin chào{displayName ? `, ${displayName}` : ''}
          </h1>
          <p className="mt-1.5 text-sm text-[#98a2b3] tabular-nums">
            {openTodayCount} việc hôm nay
            <span className="mx-2 text-[#475569]">·</span>
            <span className={overdueCount > 0 ? 'text-[#f87171]' : ''}>
              {overdueCount} việc trễ hạn
            </span>
            <span className="mx-2 text-[#475569]">·</span>
            {goals.length} mục tiêu đang theo dõi
          </p>
        </div>
      </div>

      {/* Quick Actions */}
      <section aria-label="Thao tác nhanh">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-xs font-medium text-[#98a2b3]">Thao tác nhanh</h2>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={onOpenNewTask}
            className="flex items-center gap-3 px-4 py-3 text-left bg-[#12151c] hover:bg-[#181c26] border border-white/[0.07] hover:border-white/[0.14] rounded-xl transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-lg bg-[#5b8def]/12 text-[#5b8def] flex items-center justify-center shrink-0">
              <Plus className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#e8edf5] truncate">Thêm công việc</p>
              <p className="text-xs text-[#667085] truncate">Ghi việc cần làm</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenNewDoc}
            className="flex items-center gap-3 px-4 py-3 text-left bg-[#12151c] hover:bg-[#181c26] border border-white/[0.07] hover:border-white/[0.14] rounded-xl transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-[#cbd5e1] flex items-center justify-center shrink-0">
              <FileText className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#e8edf5] truncate">Lưu tài liệu</p>
              <p className="text-xs text-[#667085] truncate">Liên kết &amp; ghi chú mới</p>
            </div>
          </button>

          <button
            type="button"
            onClick={onOpenNewGoal}
            className="flex items-center gap-3 px-4 py-3 text-left bg-[#12151c] hover:bg-[#181c26] border border-white/[0.07] hover:border-white/[0.14] rounded-xl transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-[#cbd5e1] flex items-center justify-center shrink-0">
              <Target className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#e8edf5] truncate">Tạo mục tiêu</p>
              <p className="text-xs text-[#667085] truncate">Lập lộ trình mới</p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('library')}
            className="flex items-center gap-3 px-4 py-3 text-left bg-[#12151c] hover:bg-[#181c26] border border-white/[0.07] hover:border-white/[0.14] rounded-xl transition-colors duration-150"
          >
            <span className="w-8 h-8 rounded-lg bg-white/[0.06] text-[#cbd5e1] flex items-center justify-center shrink-0">
              <FolderOpen className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#e8edf5] truncate">Mở thư viện</p>
              <p className="text-xs text-[#667085] truncate tabular-nums">
                {documents.length} tài liệu
              </p>
            </div>
          </button>
        </div>
      </section>

      {/* Main 2-column grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left column (7/12) */}
        <div className="xl:col-span-7 space-y-6">
          {/* Today's Tasks */}
          <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#f1f5f9]">Công việc hôm nay</h2>
                <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                  {openTodayCount} việc chưa hoàn thành trong hôm nay
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="flex items-center gap-1 text-xs font-medium text-[#98a2b3] hover:text-[#e8edf5] transition-colors whitespace-nowrap shrink-0"
              >
                Xem tất cả
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {todayTasks.length === 0 ? (
              <div className="py-8 text-center border-t border-white/[0.06]">
                <p className="text-sm text-[#98a2b3]">
                  Không có công việc nào đến hạn hôm nay.
                </p>
                <p className="text-xs text-[#667085] mt-1">
                  Thêm nhanh bên dưới hoặc kiểm tra mục Sắp tới.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {todayTasks.map((task) => {
                  const subDone = task.subtasks.filter((s) => s.completed).length;
                  const subTotal = task.subtasks.length;
                  const goalName = task.goalId ? goalNameById.get(task.goalId) : undefined;
                  return (
                    <li
                      key={task.id}
                      className="flex items-start gap-3 py-3 group"
                    >
                      <button
                        type="button"
                        onClick={() => onToggleTask(task.id)}
                        aria-label={task.completed ? 'Bỏ đánh dấu hoàn thành' : 'Đánh dấu hoàn thành'}
                        className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                          task.completed
                            ? 'bg-[#5b8def] border-[#5b8def] text-white'
                            : 'border-white/25 hover:border-[#5b8def]'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3 stroke-[2.5]" />}
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditTask(task)}
                        className="flex-1 min-w-0 text-left"
                      >
                        <p
                          className={`text-sm font-medium leading-snug transition-colors ${
                            task.completed
                              ? 'line-through text-[#667085]'
                              : 'text-[#e8edf5] group-hover:text-white'
                          }`}
                        >
                          {task.title}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#667085]">
                          {task.dueTime && (
                            <span className="font-mono tabular-nums">{task.dueTime}</span>
                          )}
                          {task.dueTime && <span aria-hidden="true">·</span>}
                          <span
                            className={
                              task.priority === 'high' && !task.completed
                                ? 'text-[#fbbf24]'
                                : ''
                            }
                          >
                            {PRIORITY_LABEL[task.priority]}
                          </span>
                          {subTotal > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums">
                                {subDone}/{subTotal} việc con
                              </span>
                            </>
                          )}
                          {goalName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="truncate max-w-[200px]">{goalName}</span>
                            </>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}

            {/* Quick inline add */}
            <form
              onSubmit={handleQuickSubmit}
              className="mt-3 pt-3 border-t border-white/[0.06] flex items-center gap-2"
            >
              <input
                type="text"
                value={quickTitle}
                onChange={(e) => setQuickTitle(e.target.value)}
                placeholder="Thêm nhanh công việc cho hôm nay..."
                className="flex-1 px-3 py-2 text-sm bg-[#0b0d11] border border-white/[0.08] rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
              />
              <button
                type="submit"
                disabled={!quickTitle.trim()}
                className="px-3.5 py-2 text-xs font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] disabled:opacity-40 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap shrink-0"
              >
                Thêm
              </button>
            </form>
          </section>

          {/* My Goals */}
          <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#f1f5f9]">Mục tiêu của tôi</h2>
                <p className="text-xs text-[#667085] mt-0.5 tabular-nums">
                  Tiến độ theo các cột mốc đã hoàn thành
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('goals')}
                className="flex items-center gap-1 text-xs font-medium text-[#98a2b3] hover:text-[#e8edf5] transition-colors whitespace-nowrap shrink-0"
              >
                Mở lộ trình
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {goals.length === 0 ? (
              <div className="py-8 text-center border-t border-white/[0.06]">
                <p className="text-sm text-[#98a2b3]">Chưa có mục tiêu nào.</p>
                <button
                  type="button"
                  onClick={onOpenNewGoal}
                  className="mt-3 px-4 py-2 text-xs font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors"
                >
                  Tạo mục tiêu đầu tiên
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {goals.map((goal) => {
                  const prog = getGoalProgress(goal);
                  return (
                    <li key={goal.id}>
                      <button
                        type="button"
                        onClick={() => onOpenGoal(goal.id)}
                        className="w-full py-4 text-left group"
                      >
                        <div className="flex items-baseline justify-between gap-4">
                          <p className="text-sm font-medium text-[#e8edf5] group-hover:text-white transition-colors truncate">
                            {goal.title}
                          </p>
                          <span className="font-mono text-xs tabular-nums text-[#98a2b3] shrink-0">
                            {prog.percent}%
                          </span>
                        </div>
                        <div className="mt-1.5 flex items-center gap-2 text-xs text-[#667085]">
                          <span>{goal.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {prog.completed}/{prog.total} cột mốc
                          </span>
                          {goal.targetDate && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>Hạn {formatRelativeDateVi(goal.targetDate)}</span>
                            </>
                          )}
                        </div>
                        <div className="mt-2.5 h-1.5 w-full bg-white/[0.06] rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#5b8def] rounded-full transition-all duration-300"
                            style={{ width: `${prog.percent}%` }}
                          />
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>

        {/* Right column (5/12) */}
        <div className="xl:col-span-5 space-y-6">
          {/* Upcoming Deadlines */}
          <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#f1f5f9]">
                  Hạn sắp tới
                </h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  Các hạn trễ và sắp đến gần
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('tasks')}
                className="flex items-center gap-1 text-xs font-medium text-[#98a2b3] hover:text-[#e8edf5] transition-colors whitespace-nowrap shrink-0"
              >
                Xem công việc
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {upcomingDeadlines.length === 0 ? (
              <div className="py-8 text-center border-t border-white/[0.06]">
                <p className="text-sm text-[#98a2b3]">Không có hạn chót sắp tới.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {upcomingDeadlines.map((item) => (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.kind === 'goal' && item.goalId) {
                          onOpenGoal(item.goalId);
                        } else if (item.task) {
                          onEditTask(item.task);
                        }
                      }}
                      className="w-full py-3 flex items-start justify-between gap-3 text-left group"
                    >
                      <div className="min-w-0">
                        <p className="text-sm text-[#e8edf5] group-hover:text-white transition-colors truncate">
                          {item.title}
                        </p>
                        <p className="mt-0.5 text-xs text-[#667085]">
                          {item.kind === 'goal' ? 'Mục tiêu' : 'Công việc'}
                          {item.overdue && (
                            <>
                              <span className="mx-1.5" aria-hidden="true">·</span>
                              <span className="text-[#f87171]">Quá hạn</span>
                            </>
                          )}
                        </p>
                      </div>
                      <span
                        className={`text-xs font-mono tabular-nums whitespace-nowrap shrink-0 pt-0.5 ${
                          item.overdue ? 'text-[#f87171]' : 'text-[#98a2b3]'
                        }`}
                      >
                        {formatRelativeDateVi(item.date)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Quick Access */}
          <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-5 sm:p-6">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-base font-semibold text-[#f1f5f9]">Truy cập nhanh</h2>
                <p className="text-xs text-[#667085] mt-0.5">
                  Tài liệu yêu thích và mở gần đây
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('library')}
                className="flex items-center gap-1 text-xs font-medium text-[#98a2b3] hover:text-[#e8edf5] transition-colors whitespace-nowrap shrink-0"
              >
                Thư viện
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {quickAccessDocs.length === 0 ? (
              <div className="py-8 text-center border-t border-white/[0.06]">
                <p className="text-sm text-[#98a2b3]">Chưa có tài liệu nào được lưu.</p>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {quickAccessDocs.map((doc) => {
                  const hasSafeLink = isSafeUrl(doc.url);
                  const folderName = doc.folderId
                    ? folderNameById.get(doc.folderId)
                    : 'Chưa phân loại';
                  return (
                    <li
                      key={doc.id}
                      className="py-3 flex items-start justify-between gap-3"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenDoc(doc)}
                        className="min-w-0 flex-1 text-left group"
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          {doc.favorite && (
                            <Star className="w-3.5 h-3.5 text-[#fbbf24] fill-[#fbbf24] shrink-0" />
                          )}
                          <p className="text-sm font-medium text-[#e8edf5] group-hover:text-white truncate">
                            {doc.title}
                          </p>
                        </div>
                        <p className="mt-0.5 text-xs text-[#667085] truncate">
                          {folderName}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{DOCUMENT_STATUS_LABELS[doc.status]}</span>
                        </p>
                      </button>
                      {hasSafeLink && (
                        <a
                          href={doc.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => onOpenDoc(doc)}
                          aria-label={`Mở liên kết ${doc.title}`}
                          className="p-1.5 rounded-lg text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.06] transition-colors shrink-0"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}

            {topFolders.length > 0 && (
              <div className="mt-4 pt-3.5 border-t border-white/[0.06]">
                <p className="text-[11.5px] text-[#667085] mb-2">Thư mục chính</p>
                <div className="flex flex-wrap gap-2">
                  {topFolders.map((folder) => (
                    <button
                      key={folder.id}
                      type="button"
                      onClick={() => onOpenFolder(folder.id)}
                      className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#cbd5e1] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.07] rounded-lg transition-colors whitespace-nowrap"
                    >
                      <FolderOpen className="w-3.5 h-3.5 text-[#667085]" />
                      {folder.name}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
