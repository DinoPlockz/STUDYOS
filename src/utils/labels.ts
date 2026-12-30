import type {
  DocumentStatus,
  NavSection,
  TaskBucket,
  TaskPriority,
} from '../types/study';

export const NAV_LABELS: Record<NavSection, string> = {
  dashboard: 'Tổng quan',
  library: 'Thư viện tài liệu',
  goals: 'Mục tiêu & Lộ trình',
  tasks: 'Công việc & Nhắc nhở',
  settings: 'Cài đặt',
};

export const DOCUMENT_STATUS_LABELS: Record<DocumentStatus, string> = {
  Unread: 'Chưa đọc',
  Reading: 'Đang đọc',
  Completed: 'Đã đọc xong',
  'Need Review': 'Cần ôn lại',
};

export const DOCUMENT_STATUS_ORDER: DocumentStatus[] = [
  'Unread',
  'Reading',
  'Completed',
  'Need Review',
];

export const TASK_BUCKET_LABELS: Record<TaskBucket, string> = {
  overdue: 'Quá hạn',
  today: 'Hôm nay',
  upcoming: 'Sắp tới',
  completed: 'Đã xong',
};

export const PRIORITY_LABELS: Record<TaskPriority, string> = {
  low: 'Thấp',
  medium: 'Trung bình',
  high: 'Cao',
};
