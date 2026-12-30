export type NavSection =
  | 'dashboard'
  | 'library'
  | 'goals'
  | 'tasks'
  | 'settings';

export type TaskPriority = 'low' | 'medium' | 'high';

export type TaskBucket = 'overdue' | 'today' | 'upcoming' | 'completed';

export interface Subtask {
  id: string;
  title: string;
  completed: boolean;
}

export interface Task {
  id: string;
  title: string;
  notes?: string;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  priority: TaskPriority;
  completed: boolean;
  completedAt?: string;
  goalId?: string;
  subtasks: Subtask[];
  createdAt: string;
}

export interface Milestone {
  id: string;
  title: string;
  completed: boolean;
  dueDate?: string; // YYYY-MM-DD
}

export interface Phase {
  id: string;
  title: string;
  description?: string;
  milestones: Milestone[];
}

export interface Goal {
  id: string;
  title: string;
  description: string;
  category: string;
  targetDate?: string; // YYYY-MM-DD
  phases: Phase[];
  createdAt: string;
}

export type DocumentStatus = 'Unread' | 'Reading' | 'Completed' | 'Need Review';

export interface Folder {
  id: string;
  name: string;
  parentId: string | null;
  createdAt: string;
}

export interface DocumentItem {
  id: string;
  title: string;
  url?: string;
  description?: string;
  folderId: string | null;
  tags: string[];
  status: DocumentStatus;
  favorite: boolean;
  createdAt: string;
  updatedAt: string;
  lastOpenedAt?: string;
}

export interface UserSettings {
  displayName: string;
  defaultTaskPriority: TaskPriority;
  defaultDocumentStatus: DocumentStatus;
  showCompletedOnDashboard: boolean;
  compactDensity: boolean;
}

export interface StudyState {
  tasks: Task[];
  goals: Goal[];
  folders: Folder[];
  documents: DocumentItem[];
  settings: UserSettings;
}
