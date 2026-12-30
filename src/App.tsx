import { Menu } from 'lucide-react';
import { useMemo, useState } from 'react';
import { DashboardView } from './components/DashboardView';
import { GoalsView } from './components/GoalsView';
import { LibraryView } from './components/LibraryView';
import { SettingsView } from './components/SettingsView';
import { Sidebar } from './components/Sidebar';
import { TasksView } from './components/TasksView';
import { DocumentModal } from './components/modals/DocumentModal';
import { GoalModal } from './components/modals/GoalModal';
import { TaskModal } from './components/modals/TaskModal';
import { useStudyStore } from './hooks/useStudyStore';
import type { DocumentItem, Goal, NavSection, Task } from './types/study';
import { getTodayISO, isSafeUrl } from './utils/date';
import { NAV_LABELS } from './utils/labels';

export default function App() {
  const store = useStudyStore();
  const { state } = store;

  const [activeNav, setActiveNav] = useState<NavSection>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Selection state preserved across navigation
  const [selectedGoalId, setSelectedGoalId] = useState<string | null>(
    state.goals[0]?.id ?? null
  );
  const [selectedLibraryScope, setSelectedLibraryScope] = useState<string>('all');

  // Shared Modals
  const [taskModalState, setTaskModalState] = useState<{
    open: boolean;
    task: Task | null;
    dueDate?: string;
  }>({ open: false, task: null });

  const [goalModalState, setGoalModalState] = useState<{
    open: boolean;
    goal: Goal | null;
  }>({ open: false, goal: null });

  const [docModalState, setDocModalState] = useState<{
    open: boolean;
    doc: DocumentItem | null;
    folderId: string | null;
  }>({ open: false, doc: null, folderId: null });

  const sidebarCounts = useMemo(() => {
    const today = getTodayISO();
    const openTodayAndOverdue = state.tasks.filter(
      (t) => !t.completed && t.dueDate <= today
    ).length;
    return {
      openTodayAndOverdue,
      goals: state.goals.length,
      documents: state.documents.length,
    };
  }, [state.tasks, state.goals.length, state.documents.length]);

  const handleOpenGoal = (goalId: string) => {
    setSelectedGoalId(goalId);
    setActiveNav('goals');
  };

  const handleOpenFolder = (folderId: string | null) => {
    setSelectedLibraryScope(folderId ?? 'all');
    setActiveNav('library');
  };

  const handleOpenDocFromDashboard = (doc: DocumentItem) => {
    store.markDocumentOpened(doc.id);
    if (!isSafeUrl(doc.url)) {
      setDocModalState({ open: true, doc, folderId: doc.folderId });
    }
  };

  return (
    <div className="min-h-screen bg-[#0b0d11] text-[#e8edf5]">
      <Sidebar
        active={activeNav}
        onSelect={setActiveNav}
        counts={sidebarCounts}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      {/* Mobile compact header (hidden on md+) */}
      <header className="md:hidden sticky top-0 z-20 h-14 px-4 flex items-center justify-between bg-[#0e1016]/95 backdrop-blur-sm border-b border-white/[0.07]">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileMenuOpen(true)}
            aria-label="Mở menu điều hướng"
            className="p-2 -ml-2 rounded-lg text-[#cbd5e1] hover:bg-white/[0.06]"
          >
            <Menu className="w-5 h-5" />
          </button>
          <span className="text-sm font-semibold tracking-[0.06em] text-[#f1f5f9] whitespace-nowrap">
            STUDYOS
          </span>
        </div>
        <span className="text-xs text-[#98a2b3] truncate">
          {NAV_LABELS[activeNav]}
        </span>
      </header>

      {/* Main Content Area */}
      <main className="md:pl-[252px] min-h-screen">
        <div className="max-w-[1180px] mx-auto px-5 sm:px-8 lg:px-10 py-8 lg:py-10">
          {activeNav === 'dashboard' && (
            <DashboardView
              displayName={state.settings.displayName}
              showCompletedOnDashboard={state.settings.showCompletedOnDashboard}
              tasks={state.tasks}
              goals={state.goals}
              documents={state.documents}
              folders={state.folders}
              onNavigate={setActiveNav}
              onOpenGoal={handleOpenGoal}
              onOpenFolder={handleOpenFolder}
              onToggleTask={store.toggleTask}
              onQuickAddTask={(title) =>
                store.addTask({
                  title,
                  dueDate: getTodayISO(),
                  priority: state.settings.defaultTaskPriority,
                  subtasks: [],
                })
              }
              onEditTask={(task) =>
                setTaskModalState({ open: true, task, dueDate: task.dueDate })
              }
              onOpenNewTask={() =>
                setTaskModalState({ open: true, task: null, dueDate: getTodayISO() })
              }
              onOpenNewGoal={() => setGoalModalState({ open: true, goal: null })}
              onOpenNewDoc={() =>
                setDocModalState({ open: true, doc: null, folderId: null })
              }
              onOpenDoc={handleOpenDocFromDashboard}
            />
          )}

          {activeNav === 'tasks' && (
            <TasksView
              tasks={state.tasks}
              goals={state.goals}
              onToggleTask={store.toggleTask}
              onDeleteTask={store.deleteTask}
              onAddSubtask={store.addSubtask}
              onToggleSubtask={store.toggleSubtask}
              onDeleteSubtask={store.deleteSubtask}
              onOpenNewTask={(defaultDueDate) =>
                setTaskModalState({
                  open: true,
                  task: null,
                  dueDate: defaultDueDate || getTodayISO(),
                })
              }
              onEditTask={(task) =>
                setTaskModalState({ open: true, task, dueDate: task.dueDate })
              }
            />
          )}

          {activeNav === 'goals' && (
            <GoalsView
              goals={state.goals}
              selectedGoalId={selectedGoalId}
              onSelectGoal={setSelectedGoalId}
              onOpenNewGoal={() => setGoalModalState({ open: true, goal: null })}
              onEditGoal={(goal) => setGoalModalState({ open: true, goal })}
              onDeleteGoal={store.deleteGoal}
              onAddPhase={store.addPhase}
              onUpdatePhase={store.updatePhase}
              onDeletePhase={store.deletePhase}
              onAddMilestone={store.addMilestone}
              onToggleMilestone={store.toggleMilestone}
              onDeleteMilestone={store.deleteMilestone}
            />
          )}

          {activeNav === 'library' && (
            <LibraryView
              folders={state.folders}
              documents={state.documents}
              selectedScope={selectedLibraryScope}
              onSelectScope={setSelectedLibraryScope}
              onAddFolder={store.addFolder}
              onRenameFolder={store.renameFolder}
              onDeleteFolder={store.deleteFolder}
              onOpenNewDoc={(defaultFolderId) =>
                setDocModalState({
                  open: true,
                  doc: null,
                  folderId: defaultFolderId,
                })
              }
              onEditDoc={(doc) =>
                setDocModalState({ open: true, doc, folderId: doc.folderId })
              }
              onDeleteDoc={store.deleteDocument}
              onSetStatus={store.setDocumentStatus}
              onToggleFavorite={store.toggleDocumentFavorite}
              onMarkOpened={store.markDocumentOpened}
            />
          )}

          {activeNav === 'settings' && (
            <SettingsView
              state={state}
              onUpdateSettings={store.updateSettings}
              onExportJSON={store.exportState}
              onImportJSON={store.importState}
              onResetSeed={store.resetToSeed}
              onClearAll={store.clearAllData}
            />
          )}
        </div>
      </main>

      {/* Shared Modals */}
      <TaskModal
        open={taskModalState.open}
        onClose={() => setTaskModalState({ open: false, task: null })}
        goals={state.goals}
        defaultPriority={state.settings.defaultTaskPriority}
        initialTask={taskModalState.task}
        initialDueDate={taskModalState.dueDate}
        onSave={(data) => {
          if (data.id) {
            store.updateTask(data.id, {
              title: data.title,
              notes: data.notes,
              dueDate: data.dueDate,
              dueTime: data.dueTime,
              priority: data.priority,
              goalId: data.goalId,
              subtasks: data.subtasks,
            });
          } else {
            store.addTask({
              title: data.title,
              notes: data.notes,
              dueDate: data.dueDate,
              dueTime: data.dueTime,
              priority: data.priority,
              goalId: data.goalId,
              subtasks: data.subtasks,
            });
          }
        }}
      />

      <GoalModal
        open={goalModalState.open}
        onClose={() => setGoalModalState({ open: false, goal: null })}
        initialGoal={goalModalState.goal}
        onSave={(data) => {
          if (data.id) {
            store.updateGoal(data.id, {
              title: data.title,
              description: data.description,
              category: data.category,
              targetDate: data.targetDate,
            });
          } else {
            const created = store.addGoal({
              title: data.title,
              description: data.description,
              category: data.category,
              targetDate: data.targetDate,
            });
            setSelectedGoalId(created.id);
            setActiveNav('goals');
          }
        }}
      />

      <DocumentModal
        open={docModalState.open}
        onClose={() => setDocModalState({ open: false, doc: null, folderId: null })}
        folders={state.folders}
        defaultStatus={state.settings.defaultDocumentStatus}
        defaultFolderId={docModalState.folderId}
        initialDoc={docModalState.doc}
        onSave={(data) => {
          if (data.id) {
            store.updateDocument(data.id, {
              title: data.title,
              url: data.url,
              description: data.description,
              folderId: data.folderId,
              tags: data.tags,
              status: data.status,
              favorite: data.favorite,
            });
          } else {
            store.addDocument({
              title: data.title,
              url: data.url,
              description: data.description,
              folderId: data.folderId,
              tags: data.tags,
              status: data.status,
              favorite: data.favorite,
            });
          }
        }}
      />
    </div>
  );
}
