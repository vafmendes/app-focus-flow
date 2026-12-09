export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
  id: string;
  title: string;
  priority: TaskPriority;
  createdAt: string;
  completedAt?: string;
}

export type TaskFilter = 'all' | 'pending' | 'completed';

export interface TaskInput {
  title: string;
  priority: TaskPriority;
}

export interface TaskValidationResult {
  valid: boolean;
  normalizedTitle: string;
  error?: string;
}
