import React, { useEffect, useState } from 'react';
import type { Goal } from '../../types/study';
import { Modal } from '../Modal';

interface GoalModalProps {
  open: boolean;
  onClose: () => void;
  initialGoal?: Goal | null;
  onSave: (data: {
    id?: string;
    title: string;
    description: string;
    category: string;
    targetDate?: string;
  }) => void;
}

export function GoalModal({ open, onClose, initialGoal, onSave }: GoalModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('Học tập chung');
  const [targetDate, setTargetDate] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    if (initialGoal) {
      setTitle(initialGoal.title);
      setDescription(initialGoal.description);
      setCategory(initialGoal.category);
      setTargetDate(initialGoal.targetDate ?? '');
    } else {
      setTitle('');
      setDescription('');
      setCategory('Kỹ thuật phần mềm');
      setTargetDate('');
    }
    setError('');
  }, [open, initialGoal]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên mục tiêu.');
      return;
    }
    onSave({
      id: initialGoal?.id,
      title: title.trim(),
      description: description.trim(),
      category: category.trim() || 'Học tập chung',
      targetDate: targetDate || undefined,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialGoal ? 'Chỉnh sửa mục tiêu' : 'Tạo mục tiêu mới'}
      subtitle="Sau khi tạo, bạn có thể thêm các giai đoạn và cột mốc bên trong."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="goal-title" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Tên mục tiêu *
          </label>
          <input
            id="goal-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ví dụ: Hoàn thành khóa học TypeScript nâng cao"
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
          />
        </div>

        <div>
          <label htmlFor="goal-desc" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Mô tả ngắn
          </label>
          <textarea
            id="goal-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Bạn muốn đạt được điều gì từ mục tiêu này?"
            className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="goal-category" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Chủ đề / Lĩnh vực
            </label>
            <input
              id="goal-category"
              type="text"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="Ví dụ: Ngoại ngữ, Kỹ thuật..."
              className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
            />
          </div>
          <div>
            <label htmlFor="goal-target" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Hạn mục tiêu (tùy chọn)
            </label>
            <input
              id="goal-target"
              type="date"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
              className="w-full px-3.5 py-2 text-sm font-mono bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
            />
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
            {initialGoal ? 'Lưu thay đổi' : 'Tạo mục tiêu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
