import {
  CheckSquare,
  FolderOpen,
  LayoutGrid,
  Settings,
  Target,
  X,
} from 'lucide-react';
import type { NavSection } from '../types/study';
import { NAV_LABELS } from '../utils/labels';

interface SidebarProps {
  active: NavSection;
  onSelect: (section: NavSection) => void;
  counts: {
    openTodayAndOverdue: number;
    goals: number;
    documents: number;
  };
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  icon: typeof LayoutGrid;
}> = [
  { id: 'dashboard', label: NAV_LABELS.dashboard, icon: LayoutGrid },
  { id: 'library', label: NAV_LABELS.library, icon: FolderOpen },
  { id: 'goals', label: 'Mục tiêu', icon: Target },
  { id: 'tasks', label: 'Công việc', icon: CheckSquare },
  { id: 'settings', label: NAV_LABELS.settings, icon: Settings },
];

export function Sidebar({
  active,
  onSelect,
  counts,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const getCount = (id: NavSection): number | null => {
    if (id === 'tasks' && counts.openTodayAndOverdue > 0) {
      return counts.openTodayAndOverdue;
    }
    if (id === 'goals' && counts.goals > 0) return counts.goals;
    if (id === 'library' && counts.documents > 0) return counts.documents;
    return null;
  };

  const navContent = (
    <div className="flex flex-col h-full bg-[#0e1016] border-r border-white/[0.07]">
      {/* Brand */}
      <div className="flex items-center justify-between h-16 px-5 border-b border-white/[0.06] shrink-0">
        <button
          type="button"
          onClick={() => {
            onSelect('dashboard');
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
        >
          <span className="w-7 h-7 rounded-lg bg-[#5b8def]/15 border border-[#5b8def]/30 flex items-center justify-center">
            <span className="w-2.5 h-2.5 rounded-[2px] bg-[#5b8def]" />
          </span>
          <span className="text-[15px] font-semibold tracking-[0.08em] text-[#f1f5f9]">
            STUDYOS
          </span>
        </button>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Đóng thanh điều hướng"
          className="md:hidden p-1.5 rounded-lg text-[#98a2b3] hover:text-white hover:bg-white/[0.06]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation */}
      <nav aria-label="Điều hướng chính" className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = active === item.id;
          const count = getCount(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelect(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-lg text-[13.5px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 ${
                isActive
                  ? 'bg-white/[0.08] text-[#f8fafc]'
                  : 'text-[#98a2b3] hover:text-[#e8edf5] hover:bg-white/[0.04]'
              }`}
              aria-current={isActive ? 'page' : undefined}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    isActive ? 'text-[#5b8def]' : 'text-[#667085]'
                  }`}
                />
                <span
                  className={
                    item.id === 'goals'
                      ? 'truncate font-normal font-sans'
                      : 'truncate'
                  }
                >
                  {item.label}
                </span>
              </span>
              {count !== null && (
                <span className="font-mono text-[11px] tabular-nums text-[#667085]">
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Quiet Footer Info */}
      <div className="px-5 py-4 border-t border-white/[0.06] shrink-0">
        <p className="text-[11.5px] text-[#667085] leading-relaxed">
          Lưu cục bộ trên trình duyệt
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Fixed desktop sidebar */}
      <aside className="hidden md:block fixed inset-y-0 left-0 w-[252px] z-30">
        {navContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div
          className="md:hidden fixed inset-0 z-40 flex animate-fade-in"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-black/65 backdrop-blur-[2px]"
            onClick={onCloseMobile}
          />
          <aside className="relative w-[264px] max-w-[82vw] h-full z-10">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
