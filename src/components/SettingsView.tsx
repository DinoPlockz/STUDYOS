import { Download, RotateCcw, Trash2, Upload } from 'lucide-react';
import React, { useRef, useState } from 'react';
import { getStorageSizeBytes } from '../hooks/useStudyStore';
import type { DocumentStatus, StudyState, TaskPriority, UserSettings } from '../types/study';
import { formatBytes } from '../utils/date';
import { DOCUMENT_STATUS_LABELS, DOCUMENT_STATUS_ORDER } from '../utils/labels';
import { ConfirmDialog } from './ConfirmDialog';

interface SettingsViewProps {
  state: StudyState;
  onUpdateSettings: (patch: Partial<UserSettings>) => void;
  onExportJSON: () => string;
  onImportJSON: (json: string) => { ok: boolean; error?: string };
  onResetSeed: () => void;
  onClearAll: () => void;
}

export function SettingsView({
  state,
  onUpdateSettings,
  onExportJSON,
  onImportJSON,
  onResetSeed,
  onClearAll,
}: SettingsViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(
    null
  );
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);

  const storageSize = getStorageSizeBytes();

  const handleExport = () => {
    const json = onExportJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `studyos-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ kind: 'ok', text: 'Đã xuất tệp sao lưu.' });
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = onImportJSON(content);
      if (result.ok) {
        setFeedback({ kind: 'ok', text: 'Đã nhập dữ liệu từ tệp sao lưu.' });
      } else {
        setFeedback({ kind: 'err', text: result.error ?? 'Nhập dữ liệu thất bại.' });
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 max-w-3xl">
      {/* Header */}
      <div className="pb-6 border-b border-white/[0.07]">
        <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f1f5f9]">
          Cài đặt
        </h1>
        <p className="mt-1 text-sm text-[#98a2b3]">
          Tùy chỉnh hiển thị cá nhân và quản lý dữ liệu lưu trữ trên trình duyệt.
        </p>
      </div>

      {/* Preferences */}
      <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-[#f1f5f9]">Cá nhân &amp; Mặc định</h2>

        <div className="space-y-4">
          <div>
            <label
              htmlFor="settings-name"
              className="block text-xs font-medium text-[#98a2b3] mb-1.5"
            >
              Tên hiển thị trên Tổng quan
            </label>
            <input
              id="settings-name"
              type="text"
              value={state.settings.displayName}
              onChange={(e) => onUpdateSettings({ displayName: e.target.value })}
              placeholder="Ví dụ: Minh"
              className="w-full max-w-xs px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-white/[0.06]">
            <div>
              <label
                htmlFor="settings-priority"
                className="block text-xs font-medium text-[#98a2b3] mb-1.5"
              >
                Mức ưu tiên mặc định khi thêm công việc
              </label>
              <select
                id="settings-priority"
                value={state.settings.defaultTaskPriority}
                onChange={(e) =>
                  onUpdateSettings({
                    defaultTaskPriority: e.target.value as TaskPriority,
                  })
                }
                className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
              >
                <option value="low">Thấp</option>
                <option value="medium">Trung bình</option>
                <option value="high">Cao</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="settings-doc-status"
                className="block text-xs font-medium text-[#98a2b3] mb-1.5"
              >
                Trạng thái mặc định khi thêm tài liệu
              </label>
              <select
                id="settings-doc-status"
                value={state.settings.defaultDocumentStatus}
                onChange={(e) =>
                  onUpdateSettings({
                    defaultDocumentStatus: e.target.value as DocumentStatus,
                  })
                }
                className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
              >
                {DOCUMENT_STATUS_ORDER.map((st) => (
                  <option key={st} value={st}>
                    {DOCUMENT_STATUS_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between gap-4">
            <div>
              <p className="text-sm text-[#e8edf5]">
                Hiển thị việc đã hoàn thành trong Công việc hôm nay
              </p>
              <p className="text-xs text-[#667085] mt-0.5">
                Giữ lại các việc đã xong trong hôm nay trên trang Tổng quan để dễ kiểm tra.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={state.settings.showCompletedOnDashboard}
              onClick={() =>
                onUpdateSettings({
                  showCompletedOnDashboard: !state.settings.showCompletedOnDashboard,
                })
              }
              className={`relative w-10 h-6 rounded-full transition-colors shrink-0 ${
                state.settings.showCompletedOnDashboard
                  ? 'bg-[#5b8def]'
                  : 'bg-white/[0.12]'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform duration-150 ${
                  state.settings.showCompletedOnDashboard
                    ? 'translate-x-5'
                    : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* Storage & Backup */}
      <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-sm font-semibold text-[#f1f5f9]">
            Dữ liệu lưu trên trình duyệt
          </h2>
          <p className="text-xs text-[#98a2b3] mt-1">
            Mọi thay đổi được lưu tự động trên trình duyệt này. Bạn có thể xuất tệp để sao lưu bất cứ lúc nào.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 py-3 border-y border-white/[0.06]">
          <div>
            <p className="text-xs text-[#667085]">Công việc</p>
            <p className="font-mono text-base font-medium tabular-nums text-[#e8edf5] mt-0.5">
              {state.tasks.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#667085]">Mục tiêu</p>
            <p className="font-mono text-base font-medium tabular-nums text-[#e8edf5] mt-0.5">
              {state.goals.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#667085]">Thư mục</p>
            <p className="font-mono text-base font-medium tabular-nums text-[#e8edf5] mt-0.5">
              {state.folders.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#667085]">Tài liệu</p>
            <p className="font-mono text-base font-medium tabular-nums text-[#e8edf5] mt-0.5">
              {state.documents.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#667085]">Dung lượng</p>
            <p className="font-mono text-base font-medium tabular-nums text-[#e8edf5] mt-0.5">
              {formatBytes(storageSize)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExport}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#e8edf5] bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            Xuất tệp sao lưu
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#e8edf5] bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.09] rounded-lg transition-colors whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5" />
            Nhập tệp sao lưu
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleImportFile}
            className="hidden"
          />
        </div>

        {feedback && (
          <p
            className={`text-xs ${
              feedback.kind === 'ok' ? 'text-[#34d399]' : 'text-[#f87171]'
            }`}
          >
            {feedback.text}
          </p>
        )}
      </section>

      {/* Danger / Reset Zone */}
      <section className="bg-[#12151c] border border-white/[0.07] rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-[#f1f5f9]">Đặt lại dữ liệu</h2>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-white/[0.06]">
          <div>
            <p className="text-sm text-[#e8edf5]">Khôi phục dữ liệu mẫu</p>
            <p className="text-xs text-[#667085] mt-0.5">
              Thay thế dữ liệu hiện tại bằng bộ tài liệu, mục tiêu và công việc mẫu ban đầu.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmAction('reset')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#e8edf5] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.09] rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Khôi phục mẫu
          </button>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-sm text-[#e8edf5]">Xóa toàn bộ dữ liệu</p>
            <p className="text-xs text-[#667085] mt-0.5">
              Bắt đầu lại với một không gian STUDYOS hoàn toàn trống.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setConfirmAction('clear')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#f87171] bg-[#dc2626]/10 hover:bg-[#dc2626]/20 border border-[#dc2626]/30 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Xóa hết
          </button>
        </div>
      </section>

      <ConfirmDialog
        open={confirmAction !== null}
        title={
          confirmAction === 'reset'
            ? 'Khôi phục dữ liệu mẫu?'
            : 'Xóa toàn bộ dữ liệu?'
        }
        description={
          confirmAction === 'reset'
            ? 'Toàn bộ thay đổi hiện tại sẽ được thay thế bằng dữ liệu mẫu ban đầu của STUDYOS.'
            : 'Mọi công việc, mục tiêu, thư mục và tài liệu sẽ bị xóa khỏi trình duyệt. Hành động này không thể hoàn tác nếu bạn chưa xuất tệp sao lưu.'
        }
        confirmLabel={confirmAction === 'reset' ? 'Khôi phục' : 'Xóa toàn bộ'}
        destructive={confirmAction === 'clear'}
        onConfirm={() => {
          if (confirmAction === 'reset') {
            onResetSeed();
            setFeedback({ kind: 'ok', text: 'Đã khôi phục dữ liệu mẫu ban đầu.' });
          } else if (confirmAction === 'clear') {
            onClearAll();
            setFeedback({ kind: 'ok', text: 'Đã xóa toàn bộ dữ liệu.' });
          }
        }}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
