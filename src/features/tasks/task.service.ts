import { nowIso } from '@/utils/date';
import { generateId } from '@/utils/id';

import type {
  Task,
  TaskFilter,
  TaskInput,
  TaskPriority,
  TaskValidationResult,
} from './task.types';

export const MAX_TASK_TITLE_LENGTH = 100;

export const PRIORITY_METADATA: Record<
  TaskPriority,
  { label: string; shortLabel: string; rank: number }
> = {
  high: { label: 'Alta prioridade', shortLabel: 'Alta', rank: 0 },
  medium: { label: 'Média prioridade', shortLabel: 'Média', rank: 1 },
  low: { label: 'Baixa prioridade', shortLabel: 'Baixa', rank: 2 },
};

export function validateTaskTitle(rawTitle: string): TaskValidationResult {
  const normalizedTitle = rawTitle.trim().replace(/\s+/g, ' ');

  if (!normalizedTitle) {
    return {
      valid: false,
      normalizedTitle: '',
      error: 'Digite um título para a tarefa.',
    };
  }

  if (normalizedTitle.length > MAX_TASK_TITLE_LENGTH) {
    return {
      valid: false,
      normalizedTitle,
      error: `O título deve ter no máximo ${MAX_TASK_TITLE_LENGTH} caracteres.`,
    };
  }

  return {
    valid: true,
    normalizedTitle,
  };
}

export function createTask(input: TaskInput): Task {
  const validation = validateTaskTitle(input.title);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Título inválido.');
  }

  return {
    id: generateId(),
    title: validation.normalizedTitle,
    priority: input.priority,
    createdAt: nowIso(),
  };
}

export function updateTask(task: Task, input: TaskInput): Task {
  const validation = validateTaskTitle(input.title);
  if (!validation.valid) {
    throw new Error(validation.error ?? 'Título inválido.');
  }

  return {
    ...task,
    title: validation.normalizedTitle,
    priority: input.priority,
  };
}

export function toggleTaskCompletion(task: Task, completedAt: string = nowIso()): Task {
  if (task.completedAt) {
    const { completedAt: _removed, ...rest } = task;
    return rest;
  }

  return {
    ...task,
    completedAt,
  };
}

export function sortTasks(tasks: Task[]): Task[] {
  return [...tasks].sort((a, b) => {
    const aDone = Boolean(a.completedAt);
    const bDone = Boolean(b.completedAt);

    if (aDone !== bDone) {
      return aDone ? 1 : -1;
    }

    if (!aDone && !bDone) {
      const rankDiff = PRIORITY_METADATA[a.priority].rank - PRIORITY_METADATA[b.priority].rank;
      if (rankDiff !== 0) {
        return rankDiff;
      }
      return b.createdAt.localeCompare(a.createdAt);
    }

    return (b.completedAt ?? '').localeCompare(a.completedAt ?? '');
  });
}

export function filterTasks(tasks: Task[], filter: TaskFilter): Task[] {
  const sorted = sortTasks(tasks);
  if (filter === 'pending') {
    return sorted.filter((task) => !task.completedAt);
  }
  if (filter === 'completed') {
    return sorted.filter((task) => Boolean(task.completedAt));
  }
  return sorted;
}

export function pickNextPendingTask(tasks: Task[], preferredTaskId?: string): Task | undefined {
  const pending = sortTasks(tasks).filter((task) => !task.completedAt);
  if (preferredTaskId) {
    const match = pending.find((task) => task.id === preferredTaskId);
    if (match) return match;
  }
  return pending[0];
}
