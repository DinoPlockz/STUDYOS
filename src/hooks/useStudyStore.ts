import { useCallback, useEffect, useState } from 'react';
import { createSeedData } from '../data/seedData';
import type {
  DocumentItem,
  DocumentStatus,
  Folder,
  Goal,
  Milestone,
  Phase,
  StudyState,
  Task,
  UserSettings,
} from '../types/study';
import { generateId, getTodayISO } from '../utils/date';

const STORAGE_KEY = 'studyos_state_v1';

function isValidState(value: unknown): value is StudyState {
  if (!value || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return (
    Array.isArray(v.tasks) &&
    Array.isArray(v.goals) &&
    Array.isArray(v.folders) &&
    Array.isArray(v.documents) &&
    typeof v.settings === 'object' &&
    v.settings !== null
  );
}

function loadInitialState(): StudyState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return createSeedData();
    }
    const parsed = JSON.parse(raw);
    if (isValidState(parsed)) {
      return parsed;
    }
    return createSeedData();
  } catch {
    return createSeedData();
  }
}

export function getStorageSizeBytes(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return 0;
    return new Blob([raw]).size;
  } catch {
    return 0;
  }
}

export function useStudyStore() {
  const [state, setState] = useState<StudyState>(() => loadInitialState());

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors gracefully
    }
  }, [state]);

  // --- Tasks ---
  const addTask = useCallback(
    (input: Omit<Task, 'id' | 'createdAt' | 'completed' | 'completedAt'>) => {
      const newTask: Task = {
        ...input,
        id: generateId('task'),
        completed: false,
        createdAt: getTodayISO(),
      };
      setState((prev) => ({
        ...prev,
        tasks: [newTask, ...prev.tasks],
      }));
      return newTask;
    },
    []
  );

  const updateTask = useCallback((id: string, patch: Partial<Task>) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...patch } : t)),
    }));
  }, []);

  const toggleTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: !t.completed,
              completedAt: !t.completed ? getTodayISO() : undefined,
            }
          : t
      ),
    }));
  }, []);

  const deleteTask = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  }, []);

  const addSubtask = useCallback((taskId: string, title: string) => {
    const trimmed = title.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: [
                ...t.subtasks,
                { id: generateId('sub'), title: trimmed, completed: false },
              ],
            }
          : t
      ),
    }));
  }, []);

  const toggleSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.map((s) =>
                s.id === subtaskId ? { ...s, completed: !s.completed } : s
              ),
            }
          : t
      ),
    }));
  }, []);

  const deleteSubtask = useCallback((taskId: string, subtaskId: string) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) =>
        t.id === taskId
          ? {
              ...t,
              subtasks: t.subtasks.filter((s) => s.id !== subtaskId),
            }
          : t
      ),
    }));
  }, []);

  // --- Goals, Phases & Milestones ---
  const addGoal = useCallback(
    (input: Omit<Goal, 'id' | 'createdAt' | 'phases'> & { phases?: Phase[] }) => {
      const newGoal: Goal = {
        id: generateId('goal'),
        title: input.title,
        description: input.description,
        category: input.category,
        targetDate: input.targetDate,
        phases: input.phases ?? [],
        createdAt: getTodayISO(),
      };
      setState((prev) => ({
        ...prev,
        goals: [newGoal, ...prev.goals],
      }));
      return newGoal;
    },
    []
  );

  const updateGoal = useCallback((id: string, patch: Partial<Goal>) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) => (g.id === id ? { ...g, ...patch } : g)),
    }));
  }, []);

  const deleteGoal = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.filter((g) => g.id !== id),
      tasks: prev.tasks.map((t) =>
        t.goalId === id ? { ...t, goalId: undefined } : t
      ),
    }));
  }, []);

  const addPhase = useCallback(
    (goalId: string, title: string, description?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newPhase: Phase = {
        id: generateId('phase'),
        title: trimmed,
        description: description?.trim() || undefined,
        milestones: [],
      };
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId ? { ...g, phases: [...g.phases, newPhase] } : g
        ),
      }));
    },
    []
  );

  const updatePhase = useCallback(
    (goalId: string, phaseId: string, patch: Partial<Omit<Phase, 'id' | 'milestones'>>) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                phases: g.phases.map((p) =>
                  p.id === phaseId ? { ...p, ...patch } : p
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  const deletePhase = useCallback((goalId: string, phaseId: string) => {
    setState((prev) => ({
      ...prev,
      goals: prev.goals.map((g) =>
        g.id === goalId
          ? { ...g, phases: g.phases.filter((p) => p.id !== phaseId) }
          : g
      ),
    }));
  }, []);

  const addMilestone = useCallback(
    (goalId: string, phaseId: string, title: string, dueDate?: string) => {
      const trimmed = title.trim();
      if (!trimmed) return;
      const newMilestone: Milestone = {
        id: generateId('ms'),
        title: trimmed,
        completed: false,
        dueDate: dueDate || undefined,
      };
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                phases: g.phases.map((p) =>
                  p.id === phaseId
                    ? { ...p, milestones: [...p.milestones, newMilestone] }
                    : p
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  const toggleMilestone = useCallback(
    (goalId: string, phaseId: string, milestoneId: string) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                phases: g.phases.map((p) =>
                  p.id === phaseId
                    ? {
                        ...p,
                        milestones: p.milestones.map((m) =>
                          m.id === milestoneId
                            ? { ...m, completed: !m.completed }
                            : m
                        ),
                      }
                    : p
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  const updateMilestone = useCallback(
    (
      goalId: string,
      phaseId: string,
      milestoneId: string,
      patch: Partial<Omit<Milestone, 'id'>>
    ) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                phases: g.phases.map((p) =>
                  p.id === phaseId
                    ? {
                        ...p,
                        milestones: p.milestones.map((m) =>
                          m.id === milestoneId ? { ...m, ...patch } : m
                        ),
                      }
                    : p
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  const deleteMilestone = useCallback(
    (goalId: string, phaseId: string, milestoneId: string) => {
      setState((prev) => ({
        ...prev,
        goals: prev.goals.map((g) =>
          g.id === goalId
            ? {
                ...g,
                phases: g.phases.map((p) =>
                  p.id === phaseId
                    ? {
                        ...p,
                        milestones: p.milestones.filter((m) => m.id !== milestoneId),
                      }
                    : p
                ),
              }
            : g
        ),
      }));
    },
    []
  );

  // --- Folders ---
  const addFolder = useCallback((name: string, parentId: string | null) => {
    const trimmed = name.trim();
    if (!trimmed) return null;
    const newFolder: Folder = {
      id: generateId('fld'),
      name: trimmed,
      parentId,
      createdAt: getTodayISO(),
    };
    setState((prev) => ({
      ...prev,
      folders: [...prev.folders, newFolder],
    }));
    return newFolder;
  }, []);

  const renameFolder = useCallback((id: string, name: string) => {
    const trimmed = name.trim();
    if (!trimmed) return;
    setState((prev) => ({
      ...prev,
      folders: prev.folders.map((f) => (f.id === id ? { ...f, name: trimmed } : f)),
    }));
  }, []);

  const deleteFolder = useCallback((id: string) => {
    setState((prev) => {
      // Gather target folder and all descendant folders
      const toDelete = new Set<string>([id]);
      let changed = true;
      while (changed) {
        changed = false;
        for (const f of prev.folders) {
          if (f.parentId && toDelete.has(f.parentId) && !toDelete.has(f.id)) {
            toDelete.add(f.id);
            changed = true;
          }
        }
      }
      return {
        ...prev,
        folders: prev.folders.filter((f) => !toDelete.has(f.id)),
        // Move orphaned documents to root rather than silently destroying them
        documents: prev.documents.map((d) =>
          d.folderId && toDelete.has(d.folderId) ? { ...d, folderId: null } : d
        ),
      };
    });
  }, []);

  // --- Documents ---
  const addDocument = useCallback(
    (input: Omit<DocumentItem, 'id' | 'createdAt' | 'updatedAt'>) => {
      const today = getTodayISO();
      const newDoc: DocumentItem = {
        ...input,
        id: generateId('doc'),
        createdAt: today,
        updatedAt: today,
      };
      setState((prev) => ({
        ...prev,
        documents: [newDoc, ...prev.documents],
      }));
      return newDoc;
    },
    []
  );

  const updateDocument = useCallback((id: string, patch: Partial<DocumentItem>) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === id ? { ...d, ...patch, updatedAt: getTodayISO() } : d
      ),
    }));
  }, []);

  const setDocumentStatus = useCallback((id: string, status: DocumentStatus) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === id ? { ...d, status, updatedAt: getTodayISO() } : d
      ),
    }));
  }, []);

  const toggleDocumentFavorite = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === id ? { ...d, favorite: !d.favorite } : d
      ),
    }));
  }, []);

  const markDocumentOpened = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.map((d) =>
        d.id === id ? { ...d, lastOpenedAt: new Date().toISOString() } : d
      ),
    }));
  }, []);

  const deleteDocument = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      documents: prev.documents.filter((d) => d.id !== id),
    }));
  }, []);

  // --- Settings & Storage ---
  const updateSettings = useCallback((patch: Partial<UserSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const resetToSeed = useCallback(() => {
    setState(createSeedData());
  }, []);

  const clearAllData = useCallback(() => {
    setState((prev) => ({
      tasks: [],
      goals: [],
      folders: [],
      documents: [],
      settings: prev.settings,
    }));
  }, []);

  const importState = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!isValidState(parsed)) {
        return { ok: false, error: 'Định dạng tệp sao lưu không hợp lệ với STUDYOS.' };
      }
      setState(parsed);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Không thể đọc nội dung tệp sao lưu.' };
    }
  }, []);

  const exportState = useCallback(() => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  return {
    state,
    addTask,
    updateTask,
    toggleTask,
    deleteTask,
    addSubtask,
    toggleSubtask,
    deleteSubtask,
    addGoal,
    updateGoal,
    deleteGoal,
    addPhase,
    updatePhase,
    deletePhase,
    addMilestone,
    toggleMilestone,
    updateMilestone,
    deleteMilestone,
    addFolder,
    renameFolder,
    deleteFolder,
    addDocument,
    updateDocument,
    setDocumentStatus,
    toggleDocumentFavorite,
    markDocumentOpened,
    deleteDocument,
    updateSettings,
    resetToSeed,
    clearAllData,
    importState,
    exportState,
  };
}
