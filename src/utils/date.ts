import type { Goal, Task, TaskBucket } from '../types/study';

export function generateId(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function offsetDateISO(offsetDays: number): string {
  const d = new Date();
  d.setHours(12, 0, 0, 0);
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function classifyTaskBucket(task: Task, todayISO = getTodayISO()): TaskBucket {
  if (task.completed) return 'completed';
  if (task.dueDate < todayISO) return 'overdue';
  if (task.dueDate === todayISO) return 'today';
  return 'upcoming';
}

export function diffDaysFromToday(dateISO: string, todayISO = getTodayISO()): number {
  const [y1, m1, d1] = todayISO.split('-').map(Number);
  const [y2, m2, d2] = dateISO.split('-').map(Number);
  const a = new Date(y1, m1 - 1, d1).getTime();
  const b = new Date(y2, m2 - 1, d2).getTime();
  return Math.round((b - a) / (1000 * 60 * 60 * 24));
}

export function formatRelativeDateVi(dateISO?: string): string {
  if (!dateISO) return '';
  const diff = diffDaysFromToday(dateISO);
  if (diff === 0) return 'Hôm nay';
  if (diff === 1) return 'Ngày mai';
  if (diff === -1) return 'Hôm qua';
  if (diff < -1) return `Trễ ${Math.abs(diff)} ngày`;
  if (diff <= 7) return `Còn ${diff} ngày`;

  const [y, m, d] = dateISO.split('-');
  const currentYear = new Date().getFullYear().toString();
  return y === currentYear ? `${d}/${m}` : `${d}/${m}/${y}`;
}

export function formatShortDate(dateISO?: string): string {
  if (!dateISO) return '—';
  const [y, m, d] = dateISO.split('-');
  if (!y || !m || !d) return dateISO;
  return `${d}/${m}/${y}`;
}

export function formatHeaderDateVi(): string {
  const now = new Date();
  const weekdays = [
    'Chủ Nhật',
    'Thứ Hai',
    'Thứ Ba',
    'Thứ Tư',
    'Thứ Năm',
    'Thứ Sáu',
    'Thứ Bảy',
  ];
  const day = now.getDate();
  const month = now.getMonth() + 1;
  const year = now.getFullYear();
  return `${weekdays[now.getDay()]}, ${day} tháng ${month}, ${year}`;
}

export function getGoalProgress(goal: Goal): {
  completed: number;
  total: number;
  percent: number;
} {
  let completed = 0;
  let total = 0;
  for (const phase of goal.phases) {
    for (const m of phase.milestones) {
      total += 1;
      if (m.completed) completed += 1;
    }
  }
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);
  return { completed, total, percent };
}

export function isSafeUrl(url?: string): boolean {
  if (!url) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function normalizeUrlInput(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  return `${(kb / 1024).toFixed(2)} MB`;
}
