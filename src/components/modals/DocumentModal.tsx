import { Star } from 'lucide-react';
import React, { useEffect, useMemo, useState } from 'react';
import type { DocumentItem, DocumentStatus, Folder } from '../../types/study';
import { normalizeUrlInput } from '../../utils/date';
import { DOCUMENT_STATUS_LABELS, DOCUMENT_STATUS_ORDER } from '../../utils/labels';
import { Modal } from '../Modal';

interface DocumentModalProps {
  open: boolean;
  onClose: () => void;
  folders: Folder[];
  defaultStatus: DocumentStatus;
  defaultFolderId?: string | null;
  initialDoc?: DocumentItem | null;
  onSave: (data: {
    id?: string;
    title: string;
    url?: string;
    description?: string;
    folderId: string | null;
    tags: string[];
    status: DocumentStatus;
    favorite: boolean;
  }) => void;
}

function buildIndentedFolders(
  folders: Folder[],
  parentId: string | null = null,
  depth = 0
): Array<{ folder: Folder; depth: number }> {
  const result: Array<{ folder: Folder; depth: number }> = [];
  const children = folders
    .filter((f) => f.parentId === parentId)
    .sort((a, b) => a.name.localeCompare(b.name, 'vi'));
  for (const child of children) {
    result.push({ folder: child, depth });
    result.push(...buildIndentedFolders(folders, child.id, depth + 1));
  }
  return result;
}

export function DocumentModal({
  open,
  onClose,
  folders,
  defaultStatus,
  defaultFolderId = null,
  initialDoc,
  onSave,
}: DocumentModalProps) {
  const [title, setTitle] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [folderId, setFolderId] = useState<string>('');
  const [tagsInput, setTagsInput] = useState('');
  const [status, setStatus] = useState<DocumentStatus>(defaultStatus);
  const [favorite, setFavorite] = useState(false);
  const [error, setError] = useState('');

  const flatFolders = useMemo(() => buildIndentedFolders(folders), [folders]);

  useEffect(() => {
    if (!open) return;
    if (initialDoc) {
      setTitle(initialDoc.title);
      setUrl(initialDoc.url ?? '');
      setDescription(initialDoc.description ?? '');
      setFolderId(initialDoc.folderId ?? '');
      setTagsInput(initialDoc.tags.join(', '));
      setStatus(initialDoc.status);
      setFavorite(initialDoc.favorite);
    } else {
      setTitle('');
      setUrl('');
      setDescription('');
      setFolderId(defaultFolderId ?? '');
      setTagsInput('');
      setStatus(defaultStatus);
      setFavorite(false);
    }
    setError('');
  }, [open, initialDoc, defaultFolderId, defaultStatus]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Vui lòng nhập tên tài liệu.');
      return;
    }

    const parsedTags = Array.from(
      new Set(
        tagsInput
          .split(',')
          .map((t) => t.trim().toLowerCase().replace(/^#+/, ''))
          .filter(Boolean)
      )
    );

    const normalizedUrl = url.trim() ? normalizeUrlInput(url) : undefined;

    onSave({
      id: initialDoc?.id,
      title: title.trim(),
      url: normalizedUrl,
      description: description.trim() || undefined,
      folderId: folderId || null,
      tags: parsedTags,
      status,
      favorite,
    });
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={initialDoc ? 'Chỉnh sửa tài liệu' : 'Thêm tài liệu mới'}
      subtitle="Lưu đường dẫn, mô tả, gắn thẻ và phân loại vào thư mục."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="doc-title" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Tên tài liệu *
          </label>
          <input
            id="doc-title"
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
              if (error) setError('');
            }}
            placeholder="Ví dụ: Designing Data-Intensive Applications — Chương 5"
            autoFocus
            className="w-full px-3.5 py-2.5 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
          />
        </div>

        <div>
          <label htmlFor="doc-url" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Đường dẫn liên kết
          </label>
          <input
            id="doc-url"
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Nhập đường dẫn trang web..."
            className="w-full px-3.5 py-2 text-sm font-mono bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
          />
        </div>

        <div>
          <label htmlFor="doc-desc" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Mô tả / Tóm tắt nội dung
          </label>
          <textarea
            id="doc-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
            placeholder="Ghi chú nhanh về tài liệu hoặc điểm cần xem lại..."
            className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def] resize-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div>
            <label htmlFor="doc-folder" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Thư mục
            </label>
            <select
              id="doc-folder"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
            >
              <option value="">Thư mục gốc (Chưa phân loại)</option>
              {flatFolders.map(({ folder, depth }) => (
                <option key={folder.id} value={folder.id}>
                  {'\u00A0'.repeat(depth * 3)}
                  {depth > 0 ? '└ ' : ''}
                  {folder.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="doc-status" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Trạng thái đọc
            </label>
            <select
              id="doc-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as DocumentStatus)}
              className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
            >
              {DOCUMENT_STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {DOCUMENT_STATUS_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label htmlFor="doc-tags" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
            Thẻ phân loại (phân tách bằng dấu phẩy)
          </label>
          <input
            id="doc-tags"
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="thiet-ke-he-thong, co-so-du-lieu, ghi-chu"
            className="w-full px-3.5 py-2 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
          />
        </div>

        <button
          type="button"
          onClick={() => setFavorite((v) => !v)}
          className={`flex items-center gap-2 px-3 py-2 text-xs font-medium rounded-lg border transition-colors ${
            favorite
              ? 'bg-[#fbbf24]/10 border-[#fbbf24]/30 text-[#fbbf24]'
              : 'bg-[#0b0d11] border-white/10 text-[#98a2b3] hover:text-[#e8edf5]'
          }`}
        >
          <Star className={`w-3.5 h-3.5 ${favorite ? 'fill-[#fbbf24]' : ''}`} />
          <span>{favorite ? 'Đã đánh dấu yêu thích' : 'Đánh dấu yêu thích'}</span>
        </button>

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
            {initialDoc ? 'Lưu thay đổi' : 'Thêm tài liệu'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
