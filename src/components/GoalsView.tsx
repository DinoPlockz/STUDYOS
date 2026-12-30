import { Check, Pencil, Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { Goal } from '../types/study';
import { formatRelativeDateVi, formatShortDate, getGoalProgress } from '../utils/date';
import { ConfirmDialog } from './ConfirmDialog';

interface GoalsViewProps {
  goals: Goal[];
  selectedGoalId: string | null;
  onSelectGoal: (id: string | null) => void;
  onOpenNewGoal: () => void;
  onEditGoal: (goal: Goal) => void;
  onDeleteGoal: (id: string) => void;
  onAddPhase: (goalId: string, title: string, description?: string) => void;
  onUpdatePhase: (
    goalId: string,
    phaseId: string,
    patch: { title?: string; description?: string }
  ) => void;
  onDeletePhase: (goalId: string, phaseId: string) => void;
  onAddMilestone: (
    goalId: string,
    phaseId: string,
    title: string,
    dueDate?: string
  ) => void;
  onToggleMilestone: (goalId: string, phaseId: string, milestoneId: string) => void;
  onDeleteMilestone: (goalId: string, phaseId: string, milestoneId: string) => void;
}

export function GoalsView({
  goals,
  selectedGoalId,
  onSelectGoal,
  onOpenNewGoal,
  onEditGoal,
  onDeleteGoal,
  onAddPhase,
  onUpdatePhase,
  onDeletePhase,
  onAddMilestone,
  onToggleMilestone,
  onDeleteMilestone,
}: GoalsViewProps) {
  const [newPhaseTitle, setNewPhaseTitle] = useState('');
  const [newPhaseDesc, setNewPhaseDesc] = useState('');
  const [addingPhase, setAddingPhase] = useState(false);

  const [milestoneDrafts, setMilestoneDrafts] = useState<
    Record<string, { title: string; dueDate: string }>
  >({});
  const [editingPhaseId, setEditingPhaseId] = useState<string | null>(null);
  const [editingPhaseTitle, setEditingPhaseTitle] = useState('');

  const [confirmState, setConfirmState] = useState<
    | { type: 'goal'; goal: Goal }
    | { type: 'phase'; goalId: string; phaseId: string; title: string }
    | null
  >(null);

  useEffect(() => {
    if (goals.length === 0) {
      if (selectedGoalId !== null) onSelectGoal(null);
      return;
    }
    const exists = goals.some((g) => g.id === selectedGoalId);
    if (!exists) {
      onSelectGoal(goals[0].id);
    }
  }, [goals, selectedGoalId, onSelectGoal]);

  const activeGoal = goals.find((g) => g.id === selectedGoalId) ?? null;

  const handleAddPhaseSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeGoal || !newPhaseTitle.trim()) return;
    onAddPhase(activeGoal.id, newPhaseTitle.trim(), newPhaseDesc.trim() || undefined);
    setNewPhaseTitle('');
    setNewPhaseDesc('');
    setAddingPhase(false);
  };

  const handleAddMilestoneSubmit = (e: React.FormEvent, phaseId: string) => {
    e.preventDefault();
    if (!activeGoal) return;
    const draft = milestoneDrafts[phaseId];
    if (!draft || !draft.title.trim()) return;
    onAddMilestone(
      activeGoal.id,
      phaseId,
      draft.title.trim(),
      draft.dueDate || undefined
    );
    setMilestoneDrafts((prev) => ({
      ...prev,
      [phaseId]: { title: '', dueDate: '' },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f1f5f9]">
            Mục tiêu &amp; Lộ trình
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Chia nhỏ mục tiêu học tập thành từng giai đoạn và cột mốc có ô đánh dấu hoàn thành.
          </p>
        </div>
        <button
          type="button"
          onClick={onOpenNewGoal}
          className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4" />
          Tạo mục tiêu
        </button>
      </div>

      {goals.length === 0 ? (
        <div className="bg-[#12151c] border border-white/[0.07] rounded-xl px-6 py-16 text-center">
          <p className="text-base font-medium text-[#e8edf5]">
            Chưa có mục tiêu nào trong lộ trình
          </p>
          <p className="mt-1.5 text-sm text-[#98a2b3]">
            Tạo mục tiêu đầu tiên để bắt đầu chia giai đoạn và các cột mốc cụ thể.
          </p>
          <button
            type="button"
            onClick={onOpenNewGoal}
            className="mt-5 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4" />
            Tạo mục tiêu đầu tiên
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Goal selector list (4/12) */}
          <aside className="lg:col-span-4 space-y-2">
            {goals.map((goal) => {
              const isSelected = activeGoal?.id === goal.id;
              const prog = getGoalProgress(goal);
              return (
                <button
                  key={goal.id}
                  type="button"
                  onClick={() => onSelectGoal(goal.id)}
                  className={`w-full text-left p-4 rounded-xl border transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[#161b25] border-[#5b8def]/45'
                      : 'bg-[#12151c] border-white/[0.07] hover:border-white/[0.14] hover:bg-[#161a23]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#f1f5f9] leading-snug">
                      {goal.title}
                    </p>
                    <span className="font-mono text-xs tabular-nums text-[#98a2b3] shrink-0">
                      {prog.percent}%
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-[#667085]">
                    <span className="truncate">{goal.category}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums whitespace-nowrap">
                      {prog.completed}/{prog.total}
                    </span>
                  </div>
                  <div className="mt-3 h-1 w-full bg-white/[0.07] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#5b8def] rounded-full transition-all duration-300"
                      style={{ width: `${prog.percent}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </aside>

          {/* Active Goal roadmap detail (8/12) */}
          {activeGoal && (() => {
            const prog = getGoalProgress(activeGoal);
            return (
              <div className="lg:col-span-8 bg-[#12151c] border border-white/[0.07] rounded-xl p-6 space-y-6">
                {/* Goal Header */}
                <div className="pb-5 border-b border-white/[0.07]">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-xs text-[#98a2b3] mb-1">
                        {activeGoal.category}
                        {activeGoal.targetDate && (
                          <>
                            <span className="mx-1.5" aria-hidden="true">·</span>
                            <span>
                              Hạn {formatShortDate(activeGoal.targetDate)} (
                              {formatRelativeDateVi(activeGoal.targetDate)})
                            </span>
                          </>
                        )}
                      </p>
                      <h2 className="text-xl font-semibold text-[#f1f5f9] tracking-tight">
                        {activeGoal.title}
                      </h2>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onEditGoal(activeGoal)}
                        aria-label="Chỉnh sửa mục tiêu"
                        className="p-2 rounded-lg text-[#98a2b3] hover:text-[#e8edf5] hover:bg-white/[0.06] transition-colors"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmState({ type: 'goal', goal: activeGoal })}
                        aria-label="Xóa mục tiêu"
                        className="p-2 rounded-lg text-[#98a2b3] hover:text-[#f87171] hover:bg-white/[0.06] transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {activeGoal.description && (
                    <p className="mt-2.5 text-sm text-[#98a2b3] leading-relaxed max-w-[68ch]">
                      {activeGoal.description}
                    </p>
                  )}

                  <div className="mt-5">
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className="text-[#98a2b3]">Tiến độ tổng thể</span>
                      <span className="font-mono tabular-nums text-[#e8edf5]">
                        {prog.completed}/{prog.total} cột mốc · {prog.percent}%
                      </span>
                    </div>
                    <div className="h-2 w-full bg-white/[0.06] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#5b8def] rounded-full transition-all duration-300"
                        style={{ width: `${prog.percent}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Phases */}
                <div className="space-y-6">
                  {activeGoal.phases.length === 0 ? (
                    <p className="text-sm text-[#667085] py-4">
                      Chưa có giai đoạn nào. Thêm giai đoạn đầu tiên để chia lộ trình cho mục tiêu này.
                    </p>
                  ) : (
                    activeGoal.phases.map((phase, idx) => {
                      const phaseDone = phase.milestones.filter((m) => m.completed).length;
                      const phaseTotal = phase.milestones.length;
                      const draft = milestoneDrafts[phase.id] ?? { title: '', dueDate: '' };

                      return (
                        <div
                          key={phase.id}
                          className={
                            idx > 0 ? 'pt-6 border-t border-white/[0.07]' : ''
                          }
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1">
                              {editingPhaseId === phase.id ? (
                                <form
                                  onSubmit={(e) => {
                                    e.preventDefault();
                                    if (editingPhaseTitle.trim()) {
                                      onUpdatePhase(activeGoal.id, phase.id, {
                                        title: editingPhaseTitle.trim(),
                                      });
                                    }
                                    setEditingPhaseId(null);
                                  }}
                                  className="flex items-center gap-2"
                                >
                                  <input
                                    type="text"
                                    value={editingPhaseTitle}
                                    onChange={(e) => setEditingPhaseTitle(e.target.value)}
                                    autoFocus
                                    className="flex-1 px-2.5 py-1.5 text-sm bg-[#0b0d11] border border-[#5b8def] rounded-md text-[#e8edf5]"
                                  />
                                  <button
                                    type="submit"
                                    className="px-3 py-1.5 text-xs font-medium text-white bg-[#5b8def] rounded-md"
                                  >
                                    Lưu
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setEditingPhaseId(null)}
                                    className="px-2.5 py-1.5 text-xs text-[#98a2b3]"
                                  >
                                    Hủy
                                  </button>
                                </form>
                              ) : (
                                <>
                                  <div className="flex items-baseline gap-2.5">
                                    <h3 className="text-[15px] font-semibold text-[#e8edf5]">
                                      {phase.title}
                                    </h3>
                                    <span className="font-mono text-xs tabular-nums text-[#667085]">
                                      {phaseDone}/{phaseTotal}
                                    </span>
                                  </div>
                                  {phase.description && (
                                    <p className="mt-1 text-xs text-[#98a2b3]">
                                      {phase.description}
                                    </p>
                                  )}
                                </>
                              )}
                            </div>

                            {editingPhaseId !== phase.id && (
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingPhaseId(phase.id);
                                    setEditingPhaseTitle(phase.title);
                                  }}
                                  aria-label="Đổi tên giai đoạn"
                                  className="p-1.5 rounded-md text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.06] transition-colors"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    setConfirmState({
                                      type: 'phase',
                                      goalId: activeGoal.id,
                                      phaseId: phase.id,
                                      title: phase.title,
                                    })
                                  }
                                  aria-label="Xóa giai đoạn"
                                  className="p-1.5 rounded-md text-[#667085] hover:text-[#f87171] hover:bg-white/[0.06] transition-colors"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            )}
                          </div>

                          {/* Milestones */}
                          <ul className="mt-3 divide-y divide-white/[0.05]">
                            {phase.milestones.map((m) => (
                              <li
                                key={m.id}
                                className="flex items-start gap-3 py-2.5 group"
                              >
                                <button
                                  type="button"
                                  onClick={() =>
                                    onToggleMilestone(activeGoal.id, phase.id, m.id)
                                  }
                                  aria-label={
                                    m.completed
                                      ? 'Bỏ hoàn thành cột mốc'
                                      : 'Đánh dấu hoàn thành cột mốc'
                                  }
                                  className={`mt-0.5 w-4 h-4 rounded-[4px] border flex items-center justify-center shrink-0 transition-colors ${
                                    m.completed
                                      ? 'bg-[#10b981] border-[#10b981] text-[#052e1c]'
                                      : 'border-white/25 hover:border-[#5b8def]'
                                  }`}
                                >
                                  {m.completed && <Check className="w-3 h-3 stroke-[3]" />}
                                </button>
                                <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                                  <span
                                    className={`text-sm ${
                                      m.completed
                                        ? 'line-through text-[#667085]'
                                        : 'text-[#e8edf5]'
                                    }`}
                                  >
                                    {m.title}
                                  </span>
                                  {m.dueDate && (
                                    <span className="font-mono text-[11.5px] tabular-nums text-[#667085] shrink-0">
                                      {formatShortDate(m.dueDate)}
                                    </span>
                                  )}
                                </div>
                                <button
                                  type="button"
                                  onClick={() =>
                                    onDeleteMilestone(activeGoal.id, phase.id, m.id)
                                  }
                                  aria-label="Xóa cột mốc"
                                  className="p-1 text-[#4b5563] hover:text-[#f87171] opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-all shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </li>
                            ))}
                          </ul>

                          {/* Add Milestone inline */}
                          <form
                            onSubmit={(e) => handleAddMilestoneSubmit(e, phase.id)}
                            className="mt-2.5 flex flex-col sm:flex-row items-stretch sm:items-center gap-2"
                          >
                            <input
                              type="text"
                              value={draft.title}
                              onChange={(e) =>
                                setMilestoneDrafts((prev) => ({
                                  ...prev,
                                  [phase.id]: {
                                    ...draft,
                                    title: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Thêm cột mốc mới..."
                              className="flex-1 px-3 py-1.5 text-xs bg-[#0b0d11] border border-white/[0.08] rounded-md text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
                            />
                            <input
                              type="date"
                              value={draft.dueDate}
                              onChange={(e) =>
                                setMilestoneDrafts((prev) => ({
                                  ...prev,
                                  [phase.id]: {
                                    ...draft,
                                    dueDate: e.target.value,
                                  },
                                }))
                              }
                              aria-label="Hạn cột mốc"
                              className="px-2.5 py-1.5 text-xs font-mono bg-[#0b0d11] border border-white/[0.08] rounded-md text-[#98a2b3] focus:border-[#5b8def]"
                            />
                            <button
                              type="submit"
                              disabled={!draft.title.trim()}
                              className="px-3 py-1.5 text-xs font-medium text-[#e8edf5] bg-white/[0.06] hover:bg-white/[0.1] disabled:opacity-35 rounded-md transition-colors whitespace-nowrap"
                            >
                              Thêm
                            </button>
                          </form>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Add Phase */}
                <div className="pt-5 border-t border-white/[0.07]">
                  {addingPhase ? (
                    <form onSubmit={handleAddPhaseSubmit} className="space-y-3">
                      <input
                        type="text"
                        value={newPhaseTitle}
                        onChange={(e) => setNewPhaseTitle(e.target.value)}
                        placeholder="Tên giai đoạn (ví dụ: Giai đoạn 3: Ôn tập tổng hợp)"
                        autoFocus
                        className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
                      />
                      <input
                        type="text"
                        value={newPhaseDesc}
                        onChange={(e) => setNewPhaseDesc(e.target.value)}
                        placeholder="Mô tả ngắn (tùy chọn)"
                        className="w-full px-3.5 py-2 text-xs bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
                      />
                      <div className="flex items-center gap-2">
                        <button
                          type="submit"
                          disabled={!newPhaseTitle.trim()}
                          className="px-4 py-2 text-xs font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] disabled:opacity-40 rounded-lg transition-colors"
                        >
                          Lưu giai đoạn
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setAddingPhase(false);
                            setNewPhaseTitle('');
                            setNewPhaseDesc('');
                          }}
                          className="px-3 py-2 text-xs text-[#98a2b3] hover:text-[#e8edf5]"
                        >
                          Hủy
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAddingPhase(true)}
                      className="inline-flex items-center gap-1.5 text-sm font-medium text-[#98a2b3] hover:text-[#e8edf5] transition-colors"
                    >
                      <Plus className="w-4 h-4" />
                      Thêm giai đoạn mới
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(confirmState)}
        title={
          confirmState?.type === 'goal' ? 'Xóa mục tiêu' : 'Xóa giai đoạn'
        }
        description={
          confirmState?.type === 'goal'
            ? `Bạn có chắc muốn xóa mục tiêu "${confirmState.goal.title}" cùng toàn bộ giai đoạn và cột mốc bên trong?`
            : `Bạn có chắc muốn xóa "${confirmState?.title ?? ''}" cùng các cột mốc bên trong?`
        }
        confirmLabel="Xóa"
        destructive
        onConfirm={() => {
          if (!confirmState) return;
          if (confirmState.type === 'goal') {
            onDeleteGoal(confirmState.goal.id);
          } else {
            onDeletePhase(confirmState.goalId, confirmState.phaseId);
          }
        }}
        onCancel={() => setConfirmState(null)}
      />
    </div>
  );
}
