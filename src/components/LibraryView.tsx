import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  Folder as FolderIcon,
  FolderPlus,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import React, { useMemo, useState } from 'react';
import type { DocumentItem, DocumentStatus, Folder } from '../types/study';
import { formatShortDate, isSafeUrl } from '../utils/date';
import { DOCUMENT_STATUS_LABELS, DOCUMENT_STATUS_ORDER } from '../utils/labels';
import { ConfirmDialog } from './ConfirmDialog';
import { Modal } from './Modal';

type VirtualScope = 'all' | 'favorites' | string; // folderId when specific

interface LibraryViewProps {
  folders: Folder[];
  documents: DocumentItem[];
  selectedScope: VirtualScope;
  onSelectScope: (scope: VirtualScope) => void;
  onAddFolder: (name: string, parentId: string | null) => Folder | null;
  onRenameFolder: (id: string, name: string) => void;
  onDeleteFolder: (id: string) => void;
  onOpenNewDoc: (defaultFolderId: string | null) => void;
  onEditDoc: (doc: DocumentItem) => void;
  onDeleteDoc: (id: string) => void;
  onSetStatus: (id: string, status: DocumentStatus) => void;
  onToggleFavorite: (id: string) => void;
  onMarkOpened: (id: string) => void;
}

const STATUS_COLOR: Record<DocumentStatus, string> = {
  Unread: 'text-[#98a2b3]',
  Reading: 'text-[#5b8def]',
  Completed: 'text-[#34d399]',
  'Need Review': 'text-[#fbbf24]',
};

export function LibraryView({
  folders,
  documents,
  selectedScope,
  onSelectScope,
  onAddFolder,
  onRenameFolder,
  onDeleteFolder,
  onOpenNewDoc,
  onEditDoc,
  onDeleteDoc,
  onSetStatus,
  onToggleFavorite,
  onMarkOpened,
}: LibraryViewProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | DocumentStatus>('all');
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [search, setSearch] = useState('');
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    () => new Set(folders.map((f) => f.id))
  );

  // Folder create/rename modal state
  const [folderModal, setFolderModal] = useState<{
    mode: 'create' | 'rename';
    parentId: string | null;
    folderId?: string;
    name: string;
  } | null>(null);

  const [confirmDelete, setConfirmDelete] = useState<
    | { type: 'folder'; folder: Folder }
    | { type: 'doc'; doc: DocumentItem }
    | null
  >(null);

  const folderMap = useMemo(() => {
    const m = new Map<string, Folder>();
    for (const f of folders) m.set(f.id, f);
    return m;
  }, [folders]);

  const getDescendantIds = useMemo(() => {
    return (rootId: string): Set<string> => {
      const ids = new Set<string>([rootId]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const f of folders) {
          if (f.parentId && ids.has(f.parentId) && !ids.has(f.id)) {
            ids.add(f.id);
            changed = true;
          }
        }
      }
      return ids;
    };
  }, [folders]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const d of documents) {
      for (const t of d.tags) set.add(t);
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [documents]);

  const folderDocCount = useMemo(() => {
    const map = new Map<string, number>();
    for (const f of folders) {
      const scopeIds = getDescendantIds(f.id);
      const count = documents.filter(
        (d) => d.folderId !== null && scopeIds.has(d.folderId)
      ).length;
      map.set(f.id, count);
    }
    return map;
  }, [folders, documents, getDescendantIds]);

  const favoriteCount = useMemo(
    () => documents.filter((d) => d.favorite).length,
    [documents]
  );

  const scopedDocs = useMemo(() => {
    if (selectedScope === 'all') return documents;
    if (selectedScope === 'favorites') return documents.filter((d) => d.favorite);
    const ids = getDescendantIds(selectedScope);
    return documents.filter((d) => d.folderId !== null && ids.has(d.folderId));
  }, [documents, selectedScope, getDescendantIds]);

  const filteredDocs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return scopedDocs
      .filter((d) => {
        if (statusFilter !== 'all' && d.status !== statusFilter) return false;
        if (tagFilter !== 'all' && !d.tags.includes(tagFilter)) return false;
        if (q) {
          const matchTitle = d.title.toLowerCase().includes(q);
          const matchDesc = (d.description ?? '').toLowerCase().includes(q);
          const matchTags = d.tags.some((t) => t.toLowerCase().includes(q));
          const matchUrl = (d.url ?? '').toLowerCase().includes(q);
          if (!matchTitle && !matchDesc && !matchTags && !matchUrl) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (a.favorite !== b.favorite) return Number(b.favorite) - Number(a.favorite);
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [scopedDocs, statusFilter, tagFilter, search]);

  const statusCounts = useMemo(() => {
    const counts: Record<'all' | DocumentStatus, number> = {
      all: scopedDocs.length,
      Unread: 0,
      Reading: 0,
      Completed: 0,
      'Need Review': 0,
    };
    for (const d of scopedDocs) counts[d.status] += 1;
    return counts;
  }, [scopedDocs]);

  const breadcrumbFolders = useMemo(() => {
    if (selectedScope === 'all' || selectedScope === 'favorites') return [];
    const trail: Folder[] = [];
    let current = folderMap.get(selectedScope);
    let guard = 0;
    while (current && guard < 20) {
      trail.unshift(current);
      current = current.parentId ? folderMap.get(current.parentId) : undefined;
      guard += 1;
    }
    return trail;
  }, [selectedScope, folderMap]);

  const activeFolderIdForNew =
    selectedScope === 'all' || selectedScope === 'favorites'
      ? null
      : selectedScope;

  const toggleFolderExpand = (id: string) => {
    setExpandedFolderIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const renderFolderTree = (parentId: string | null = null, depth = 0) => {
    const children = folders
      .filter((f) => f.parentId === parentId)
      .sort((a, b) => a.name.localeCompare(b.name, 'vi'));

    return children.map((folder) => {
      const hasChildren = folders.some((f) => f.parentId === folder.id);
      const isExpanded = expandedFolderIds.has(folder.id);
      const isSelected = selectedScope === folder.id;
      const count = folderDocCount.get(folder.id) ?? 0;

      return (
        <div key={folder.id}>
          <div
            className={`group flex items-center gap-1 pr-1.5 py-1.5 rounded-lg text-[13px] transition-colors ${
              isSelected
                ? 'bg-white/[0.08] text-[#f8fafc] font-medium'
                : 'text-[#98a2b3] hover:text-[#e8edf5] hover:bg-white/[0.04]'
            }`}
            style={{ paddingLeft: `${8 + depth * 14}px` }}
          >
            <button
              type="button"
              onClick={() => toggleFolderExpand(folder.id)}
              aria-label={isExpanded ? 'Thu gọn thư mục' : 'Mở rộng thư mục'}
              className={`p-0.5 text-[#667085] hover:text-[#e8edf5] shrink-0 ${
                hasChildren ? 'visible' : 'invisible'
              }`}
            >
              {isExpanded ? (
                <ChevronDown className="w-3.5 h-3.5" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5" />
              )}
            </button>

            <button
              type="button"
              onClick={() => onSelectScope(folder.id)}
              className="flex-1 min-w-0 flex items-center gap-2 text-left"
            >
              <FolderIcon
                className={`w-3.5 h-3.5 shrink-0 ${
                  isSelected ? 'text-[#5b8def]' : 'text-[#667085]'
                }`}
              />
              <span className="truncate">{folder.name}</span>
            </button>

            <span className="font-mono text-[11px] tabular-nums text-[#667085] group-hover:hidden px-1">
              {count}
            </span>

            <div className="hidden group-hover:flex items-center gap-0.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setExpandedFolderIds((prev) => new Set(prev).add(folder.id));
                  setFolderModal({ mode: 'create', parentId: folder.id, name: '' });
                }}
                title="Thêm thư mục con"
                aria-label={`Thêm thư mục con vào ${folder.name}`}
                className="p-1 rounded text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.08]"
              >
                <FolderPlus className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setFolderModal({
                    mode: 'rename',
                    parentId: folder.parentId,
                    folderId: folder.id,
                    name: folder.name,
                  })
                }
                title="Đổi tên"
                aria-label={`Đổi tên thư mục ${folder.name}`}
                className="p-1 rounded text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.08]"
              >
                <Pencil className="w-3 h-3" />
              </button>
              <button
                type="button"
                onClick={() => setConfirmDelete({ type: 'folder', folder })}
                title="Xóa thư mục"
                aria-label={`Xóa thư mục ${folder.name}`}
                className="p-1 rounded text-[#667085] hover:text-[#f87171] hover:bg-white/[0.08]"
              >
                <Trash2 className="w-3 h-3" />
              </button>
            </div>
          </div>

          {hasChildren && isExpanded && (
            <div className="mt-0.5">{renderFolderTree(folder.id, depth + 1)}</div>
          )}
        </div>
      );
    });
  };

  const handleFolderModalSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!folderModal || !folderModal.name.trim()) return;
    if (folderModal.mode === 'create') {
      const created = onAddFolder(folderModal.name.trim(), folderModal.parentId);
      if (created) {
        if (folderModal.parentId) {
          setExpandedFolderIds((prev) => new Set(prev).add(folderModal.parentId!));
        }
        onSelectScope(created.id);
      }
    } else if (folderModal.folderId) {
      onRenameFolder(folderModal.folderId, folderModal.name.trim());
    }
    setFolderModal(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/[0.07]">
        <div>
          <h1 className="text-2xl sm:text-[26px] font-semibold tracking-tight text-[#f1f5f9]">
            Thư viện tài liệu
          </h1>
          <p className="mt-1 text-sm text-[#98a2b3]">
            Sắp xếp tài liệu theo thư mục đa cấp, gắn thẻ, lọc trạng thái đọc và đánh dấu yêu thích.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() =>
              setFolderModal({
                mode: 'create',
                parentId: activeFolderIdForNew,
                name: '',
              })
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 text-sm font-medium text-[#e8edf5] bg-[#12151c] hover:bg-[#181c26] border border-white/[0.1] rounded-lg transition-colors whitespace-nowrap"
          >
            <FolderPlus className="w-4 h-4 text-[#98a2b3]" />
            {activeFolderIdForNew ? 'Thư mục con' : 'Thư mục mới'}
          </button>
          <button
            type="button"
            onClick={() => onOpenNewDoc(activeFolderIdForNew)}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Thêm tài liệu
          </button>
        </div>
      </div>

      {/* Main 2-pane library layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Folder tree pane */}
        <aside className="lg:col-span-3 bg-[#12151c] border border-white/[0.07] rounded-xl p-3 space-y-3">
          <div className="space-y-0.5">
            <button
              type="button"
              onClick={() => onSelectScope('all')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                selectedScope === 'all'
                  ? 'bg-white/[0.08] text-[#f8fafc] font-medium'
                  : 'text-[#98a2b3] hover:text-[#e8edf5] hover:bg-white/[0.04]'
              }`}
            >
              <span>Tất cả tài liệu</span>
              <span className="font-mono text-[11px] tabular-nums text-[#667085]">
                {documents.length}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onSelectScope('favorites')}
              className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-[13px] transition-colors ${
                selectedScope === 'favorites'
                  ? 'bg-white/[0.08] text-[#f8fafc] font-medium'
                  : 'text-[#98a2b3] hover:text-[#e8edf5] hover:bg-white/[0.04]'
              }`}
            >
              <span className="flex items-center gap-2">
                <Star className="w-3.5 h-3.5 text-[#fbbf24]" />
                Yêu thích
              </span>
              <span className="font-mono text-[11px] tabular-nums text-[#667085]">
                {favoriteCount}
              </span>
            </button>
          </div>

          <div className="pt-3 border-t border-white/[0.06]">
            <div className="flex items-center justify-between px-2 mb-1.5">
              <span className="text-[11.5px] font-medium text-[#667085]">Thư mục</span>
              <button
                type="button"
                onClick={() =>
                  setFolderModal({ mode: 'create', parentId: null, name: '' })
                }
                aria-label="Tạo thư mục gốc mới"
                className="p-1 rounded text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.06]"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            {folders.length === 0 ? (
              <p className="px-2 py-3 text-xs text-[#667085]">Chưa có thư mục nào.</p>
            ) : (
              <div className="space-y-0.5">{renderFolderTree(null, 0)}</div>
            )}
          </div>
        </aside>

        {/* Document list pane */}
        <section className="lg:col-span-9 space-y-4">
          {/* Breadcrumbs */}
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-[#98a2b3]">
            <button
              type="button"
              onClick={() => onSelectScope('all')}
              className="hover:text-[#e8edf5] transition-colors"
            >
              Thư viện
            </button>
            {selectedScope === 'favorites' && (
              <>
                <span aria-hidden="true">/</span>
                <span className="text-[#e8edf5] font-medium">Yêu thích</span>
              </>
            )}
            {breadcrumbFolders.map((f, idx) => (
              <React.Fragment key={f.id}>
                <span aria-hidden="true">/</span>
                <button
                  type="button"
                  onClick={() => onSelectScope(f.id)}
                  className={
                    idx === breadcrumbFolders.length - 1
                      ? 'text-[#e8edf5] font-medium'
                      : 'hover:text-[#e8edf5] transition-colors'
                  }
                >
                  {f.name}
                </button>
              </React.Fragment>
            ))}
          </div>

          {/* Filter bar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Lọc theo trạng thái đọc"
              className="inline-flex items-center gap-1 p-1 bg-[#12151c] border border-white/[0.07] rounded-lg overflow-x-auto max-w-full"
            >
              {(['all', ...DOCUMENT_STATUS_ORDER] as const).map((st) => {
                const isActive = statusFilter === st;
                return (
                  <button
                    key={st}
                    role="tab"
                    type="button"
                    aria-selected={isActive}
                    onClick={() => setStatusFilter(st)}
                    className={`flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                      isActive
                        ? 'bg-white/[0.1] text-[#f8fafc]'
                        : 'text-[#98a2b3] hover:text-[#e8edf5]'
                    }`}
                  >
                    <span>{st === 'all' ? 'Tất cả' : DOCUMENT_STATUS_LABELS[st]}</span>
                    <span className="font-mono text-[11px] tabular-nums text-[#667085]">
                      {statusCounts[st]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap sm:flex-nowrap items-center gap-2">
              <div className="relative flex-1 sm:w-56">
                <Search className="w-3.5 h-3.5 text-[#667085] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Tìm tên, mô tả, thẻ..."
                  className="w-full pl-9 pr-3 py-2 text-xs bg-[#12151c] border border-white/[0.08] rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
                />
              </div>

              {allTags.length > 0 && (
                <select
                  value={tagFilter}
                  onChange={(e) => setTagFilter(e.target.value)}
                  aria-label="Lọc theo thẻ"
                  className="px-3 py-2 text-xs bg-[#12151c] border border-white/[0.08] rounded-lg text-[#e8edf5] focus:border-[#5b8def]"
                >
                  <option value="all">Mọi thẻ</option>
                  {allTags.map((tag) => (
                    <option key={tag} value={tag}>
                      #{tag}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>

          {/* Document list */}
          <div className="bg-[#12151c] border border-white/[0.07] rounded-xl px-5 sm:px-6">
            {filteredDocs.length === 0 ? (
              <div className="py-14 text-center">
                <p className="text-sm font-medium text-[#e8edf5]">
                  Không tìm thấy tài liệu phù hợp
                </p>
                <p className="mt-1 text-xs text-[#667085]">
                  Thử đổi bộ lọc trạng thái/thẻ hoặc thêm tài liệu mới vào thư mục này.
                </p>
                <button
                  type="button"
                  onClick={() => onOpenNewDoc(activeFolderIdForNew)}
                  className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] rounded-lg transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Thêm tài liệu
                </button>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.06]">
                {filteredDocs.map((doc) => {
                  const hasSafeLink = isSafeUrl(doc.url);
                  const folderName = doc.folderId
                    ? folderMap.get(doc.folderId)?.name
                    : 'Chưa phân loại';

                  return (
                    <li key={doc.id} className="py-4 group">
                      <div className="flex items-start gap-3">
                        <button
                          type="button"
                          onClick={() => onToggleFavorite(doc.id)}
                          aria-label={
                            doc.favorite ? 'Bỏ yêu thích' : 'Đánh dấu yêu thích'
                          }
                          className={`mt-0.5 p-1 -ml-1 rounded transition-colors shrink-0 ${
                            doc.favorite
                              ? 'text-[#fbbf24]'
                              : 'text-[#4b5563] hover:text-[#fbbf24]'
                          }`}
                        >
                          <Star
                            className={`w-4 h-4 ${doc.favorite ? 'fill-[#fbbf24]' : ''}`}
                          />
                        </button>

                        <div className="flex-1 min-w-0">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 min-w-0">
                                {hasSafeLink ? (
                                  <a
                                    href={doc.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={() => onMarkOpened(doc.id)}
                                    className="text-[14.5px] font-medium text-[#e8edf5] hover:text-[#5b8def] transition-colors truncate inline-flex items-center gap-1.5"
                                  >
                                    <span className="truncate">{doc.title}</span>
                                    <ExternalLink className="w-3.5 h-3.5 shrink-0 text-[#667085]" />
                                  </a>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onMarkOpened(doc.id);
                                      onEditDoc(doc);
                                    }}
                                    className="text-[14.5px] font-medium text-[#e8edf5] hover:text-[#5b8def] transition-colors truncate text-left"
                                  >
                                    {doc.title}
                                  </button>
                                )}
                              </div>
                              {doc.description && (
                                <p className="mt-1 text-xs text-[#98a2b3] leading-relaxed line-clamp-2 max-w-[70ch]">
                                  {doc.description}
                                </p>
                              )}
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <select
                                value={doc.status}
                                onChange={(e) =>
                                  onSetStatus(doc.id, e.target.value as DocumentStatus)
                                }
                                aria-label={`Trạng thái của ${doc.title}`}
                                className={`px-2.5 py-1 text-xs font-medium bg-[#0b0d11] border border-white/[0.09] rounded-md focus:border-[#5b8def] ${
                                  STATUS_COLOR[doc.status]
                                }`}
                              >
                                {DOCUMENT_STATUS_ORDER.map((st) => (
                                  <option
                                    key={st}
                                    value={st}
                                    className="text-[#e8edf5] bg-[#12151c]"
                                  >
                                    {DOCUMENT_STATUS_LABELS[st]}
                                  </option>
                                ))}
                              </select>
                              <button
                                type="button"
                                onClick={() => onEditDoc(doc)}
                                aria-label="Chỉnh sửa tài liệu"
                                className="p-1.5 rounded-md text-[#667085] hover:text-[#e8edf5] hover:bg-white/[0.06] transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDelete({ type: 'doc', doc })}
                                aria-label="Xóa tài liệu"
                                className="p-1.5 rounded-md text-[#667085] hover:text-[#f87171] hover:bg-white/[0.06] transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {/* Quiet unboxed metadata line */}
                          <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#667085]">
                            <span>{folderName}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono tabular-nums">
                              Cập nhật {formatShortDate(doc.updatedAt)}
                            </span>
                            {doc.tags.length > 0 && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="text-[#8a96ab]">
                                  {doc.tags.map((t) => `#${t}`).join('  ')}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Create / Rename Folder Modal */}
      <Modal
        open={Boolean(folderModal)}
        onClose={() => setFolderModal(null)}
        title={
          folderModal?.mode === 'rename'
            ? 'Đổi tên thư mục'
            : folderModal?.parentId
            ? 'Tạo thư mục con'
            : 'Tạo thư mục mới'
        }
        subtitle={
          folderModal?.mode === 'create' && folderModal.parentId
            ? `Nằm trong "${folderMap.get(folderModal.parentId)?.name ?? ''}"`
            : undefined
        }
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleFolderModalSubmit} className="space-y-4">
          <div>
            <label htmlFor="folder-name" className="block text-xs font-medium text-[#98a2b3] mb-1.5">
              Tên thư mục
            </label>
            <input
              id="folder-name"
              type="text"
              value={folderModal?.name ?? ''}
              onChange={(e) =>
                setFolderModal((prev) =>
                  prev ? { ...prev, name: e.target.value } : null
                )
              }
              placeholder="Ví dụ: Hệ thống phân tán"
              autoFocus
              className="w-full px-3.5 py-2.5 text-sm bg-[#0b0d11] border border-white/10 rounded-lg text-[#e8edf5] placeholder:text-[#4b5563] focus:border-[#5b8def]"
            />
          </div>
          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setFolderModal(null)}
              className="px-4 py-2 text-sm font-medium text-[#cbd5e1] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-lg transition-colors"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={!folderModal?.name.trim()}
              className="px-4 py-2 text-sm font-medium text-white bg-[#5b8def] hover:bg-[#4a7de0] disabled:opacity-40 rounded-lg transition-colors"
            >
              {folderModal?.mode === 'rename' ? 'Lưu tên' : 'Tạo thư mục'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(confirmDelete)}
        title={
          confirmDelete?.type === 'folder' ? 'Xóa thư mục' : 'Xóa tài liệu'
        }
        description={
          confirmDelete?.type === 'folder'
            ? `Xóa thư mục "${confirmDelete.folder.name}" và các thư mục con bên trong? Tài liệu thuộc thư mục này sẽ được chuyển về "Chưa phân loại" và không bị mất.`
            : `Bạn có chắc muốn xóa tài liệu "${confirmDelete?.doc.title ?? ''}"?`
        }
        confirmLabel="Xóa"
        destructive
        onConfirm={() => {
          if (!confirmDelete) return;
          if (confirmDelete.type === 'folder') {
            if (selectedScope === confirmDelete.folder.id) onSelectScope('all');
            onDeleteFolder(confirmDelete.folder.id);
          } else {
            onDeleteDoc(confirmDelete.doc.id);
          }
        }}
        onCancel={() => setConfirmDelete(null)}
      />
    </div>
  );
}
