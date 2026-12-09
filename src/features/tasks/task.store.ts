import { create } from 'zustand';

import { STORAGE_KEYS, readJson, writeJson } from '@/storage/storage';
import {
  createTask,
  toggleTaskCompletion,
  updateTask,
} from '@/features/tasks/task.service';
import type { Task, TaskInput } from '@/features/tasks/task.types';

interface TaskStoreState {
  tasks: Task[];
  selectedTaskId?: string;
  isHydrated: boolean;
  isLoading: boolean;
  storageError: string | null;
  hydrate: () => Promise<void>;
  addTask: (input: TaskInput) => Promise<{ ok: boolean; error?: string; task?: Task }>;
  editTask: (taskId: string, input: TaskInput) => Promise<{ ok: boolean; error?: string }>;
  toggleTask: (taskId: string) => Promise<void>;
  deleteTask: (taskId: string) => Promise<void>;
  selectTask: (taskId?: string) => void;
  clearStorageError: () => void;
}

async function persistTasks(
  tasks: Task[],
  setError: (error: string | null) => void,
): Promise<void> {
  const result = await writeJson(STORAGE_KEYS.TASKS, tasks);
  if (!result.ok) {
    setError('Não foi possível salvar suas tarefas localmente.');
  } else {
    setError(null);
  }
}

export const useTaskStore = create<TaskStoreState>((set, get) => ({
  tasks: [],
  selectedTaskId: undefined,
  isHydrated: false,
  isLoading: false,
  storageError: null,

  hydrate: async () => {
    if (get().isLoading) return;
    set({ isLoading: true });

    const { data, error } = await readJson<Task[]>(STORAGE_KEYS.TASKS, []);
    const safeTasks = Array.isArray(data) ? data : [];

    set((state) => {
      const selectedStillExists =
        state.selectedTaskId &&
        safeTasks.some((task) => task.id === state.selectedTaskId && !task.completedAt);

      return {
        tasks: safeTasks,
        selectedTaskId: selectedStillExists ? state.selectedTaskId : undefined,
        isHydrated: true,
        isLoading: false,
        storageError: error ? 'Não foi possível carregar as tarefas salvas.' : null,
      };
    });
  },

  addTask: async (input) => {
    try {
      const newTask = createTask(input);
      const nextTasks = [newTask, ...get().tasks];
      set((state) => ({
        tasks: nextTasks,
        selectedTaskId: state.selectedTaskId ?? newTask.id,
      }));
      await persistTasks(nextTasks, (err) => set({ storageError: err }));
      return { ok: true, task: newTask };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao criar tarefa.';
      return { ok: false, error: message };
    }
  },

  editTask: async (taskId, input) => {
    const existing = get().tasks.find((task) => task.id === taskId);
    if (!existing) {
      return { ok: false, error: 'Tarefa não encontrada.' };
    }

    try {
      const updated = updateTask(existing, input);
      const nextTasks = get().tasks.map((task) => (task.id === taskId ? updated : task));
      set({ tasks: nextTasks });
      await persistTasks(nextTasks, (err) => set({ storageError: err }));
      return { ok: true };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao atualizar tarefa.';
      return { ok: false, error: message };
    }
  },

  toggleTask: async (taskId) => {
    const nextTasks = get().tasks.map((task) =>
      task.id === taskId ? toggleTaskCompletion(task) : task,
    );
    const toggledTask = nextTasks.find((task) => task.id === taskId);

    set((state) => ({
      tasks: nextTasks,
      selectedTaskId:
        state.selectedTaskId === taskId && toggledTask?.completedAt
          ? undefined
          : state.selectedTaskId,
    }));

    await persistTasks(nextTasks, (err) => set({ storageError: err }));
  },

  deleteTask: async (taskId) => {
    const nextTasks = get().tasks.filter((task) => task.id !== taskId);
    set((state) => ({
      tasks: nextTasks,
      selectedTaskId: state.selectedTaskId === taskId ? undefined : state.selectedTaskId,
    }));
    await persistTasks(nextTasks, (err) => set({ storageError: err }));
  },

  selectTask: (taskId) => {
    set({ selectedTaskId: taskId });
  },

  clearStorageError: () => set({ storageError: null }),
}));
