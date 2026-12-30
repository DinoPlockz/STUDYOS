import { Plus, Trash2 } from 'lucide-react';
import React, { useEffect, useState } from 'react';
import type { Goal, Subtask, Task, TaskPriority } from '../../types/study';
import { generateId, getTodayISO } from '../../utils/date';
import { Modal } from '../Modal';

interface TaskModalProps {
  open: boolean;
  onClose: () => void;
  goals: Goal[];
  defaultPriority: TaskPriority;
  initialTask?: Task | null;
  initialDueDate?: string;
  onSave: (data: {
    id?: string;
    title: string;
    notes?: string;
    dueDate: string;
    dueTime?: string;
    priority: TaskPriority;
    goalId?: string;
    subtasks: Subtask[];
  }) => void;
}

export function TaskModal({
  open,
  onClose,
  goals,
  defaultPriority,
  initialTask,
  initialDueDate,
  onSave,
}: TaskModalProps) {
  const [title, setTitle] = useState('');
  const [notes, setNotes] = useState('');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [dueTime, setDueTime] = useState('');
  const [priority, setPriority] = useState<TaskPriority>(defaultPriority);
  const [goalId, setGoalId] = useState<string>('');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [newSubtaskTitle, setNewSubtaskTitle] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialTask) {
      setTitle(initialTask.title);
      setNotes(initialTask.notes ?? '');
      setDueDate(initialTask.dueDate);
      setDueTime(initialTask.dueTime ?? '');
      setPriority(initialTask.priority);
      setGoalId(initialTask.goalId ?? '');
      setSubtasks(initialTask.subtasks.map((s) => ({ ...s })));
    } else {
      setTitle('');
      setNotes('');
      setDueDate(initialDueDate || getTodayISO());
      setDueTime('');
      setPriority(defaultPriority);
      setGoalId('');
      setSubtasks([]);
    }
    setNewSubtaskTitle('');
    setError('');
  }, [open, initialTask, initialDueDate, defaultPriority]);

  const handleAddSubtask = () => {
    const trimmed = newSubtaskTitle.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: generateId('sub'), title: trimmed, completed: false },
    ]);
    setNewSubtaskTitle('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên công việc.');
      return;
    }
    if (!dueDate) {
      setError('Vui lòng chọn ngày đến hạn.');
      return;
    }
    onSave({
      id: initialTask?.id,
      title: title.trim(),
      notes: notes.trim() || undefined,
      dueDate,
      dueTime: dueTime.trim() || undefined,
      priority,
      goalId: goalId || undefined,
      subtasks,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialTask ? 'Chỉnh sửa công việc' : 'Thêm công việc mới'}
      subtitle="Quản lý nhiệm vụ học tập, hạn chót và các bước con."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="task-title" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Tên công việc *
          </label>
          <input
            id="task-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ví dụ: Tóm tắt chương Database Replication"
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def] transition-colors"
          />
        </div>

        <div>
          <label htmlFor="task-notes" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Ghi chú
          </label>
          <textarea
            id="task-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="Chi tiết hoặc nhắc nhở ngắn..."
            className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def] transition-colors resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="task-date" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Ngày đến hạn *
            </label>
            <input
              id="task-date"
              type="date"
              value={dueDate}
              onChange={(e) => setDueDate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def] transition-colors"
            />
          </div>
          <div>
            <label htmlFor="task-time" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Giờ nhắc (tùy chọn)
            </label>
            <input
              id="task-time"
              type="time"
              value={dueTime}
              onChange={(e) => setDueTime(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def] transition-colors"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="task-priority" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Mức ưu tiên
            </label>
            <select
              id="task-priority"
              value={priority}
              onChange={(e) => setPriority(e.target.value as TaskPriority)}
              className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def] transition-colors"
            >
              <option value="low">Thấp</option>
              <option value="medium">Trung bình</option>
              <option value="high">Cao</option>
            </select>
          </div>
          <div>
            <label htmlFor="task-goal" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Liên kết mục tiêu
            </label>
            <select
              id="task-goal"
              value={goalId}
              onChange={(e) => setGoalId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def] transition-colors"
            >
              <option value="">Không liên kết</option>
              {goals.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Subtasks */}
        <div className="pt-2 border-t border-white/[0.06]">
          <span className="block text-xs font-medium text-[#98a2b3] mb-2">
            Việc con ({subtasks.length})
          </span>
          {subtasks.length > 0 && (
            <ul className="space-y-1.5 mb-2.5">
              {subtasks.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg bg-[#0b0d11] border border-white/[0.06]"
                >
                  <input
                    type="checkbox"
                    checked={s.completed}
                    onChange={() =>
                      setSubtasks((prev) =>
                        prev.map((item) =>
                          item.id === s.id
                            ? { ...item, completed: !item.completed }
                            : item
                        )
                      )
                    }
                    className="accent-[#5b8def] w-3.5 h-3.5 shrink-0"
                  />
                  <span
                    className={`flex-1 text-sm truncate ${
                      s.completed ? 'line-through text-[#667085]' : 'text-[#e8edf5]'
                    }`}
                  >
                    {s.title}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSubtasks((prev) => prev.filter((item) => item.id !== s.id))
                    }
                    aria-label="Xóa việc con"
                    className="p-1 text-[#667085] hover:text-[#f87171] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center gap-2">
            <input
              type="text"
              value={newSubtaskTitle}
              onChange={(e) => setNewSubtaskTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAddSubtask();
                }
              }}
              placeholder="Thêm việc con rồi nhấn Enter..."
              className="flex-1 px-3 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
            />
            <button
              type="button"
              onClick={handleAddSubtask}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#e8edf5] bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Thêm
            </button>
          </div>
        </div>

        {error && <p className="text-xs text-[#f87171]">{error}</p>}

        <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-white/[0.06]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-[#cbd5e1] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap"
          >
            Hủy
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors whitespace-nowrap"
          >
            {initialTask ? 'Lưu thay đổi' : 'Tạo công việc'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
