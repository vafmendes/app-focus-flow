import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  MAX_TASK_TITLE_LENGTH,
  createTask,
  filterTasks,
  pickNextPendingTask,
  validateTaskTitle,
} from '@/features/tasks/task.service';
import { useTaskStore } from '@/features/tasks/task.store';
import { STORAGE_KEYS } from '@/storage/storage';

const mockMemoryStorage = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn((key: string) =>
      Promise.resolve(mockMemoryStorage.get(key) ?? null),
    ),
    setItem: jest.fn((key: string, value: string) => {
      mockMemoryStorage.set(key, value);
      return Promise.resolve();
    }),
    removeItem: jest.fn((key: string) => {
      mockMemoryStorage.delete(key);
      return Promise.resolve();
    }),
  },
}));

function resetTaskStore() {
  useTaskStore.setState({
    tasks: [],
    selectedTaskId: undefined,
    isHydrated: false,
    isLoading: false,
    storageError: null,
  });
}

describe('Tasks domain and store', () => {
  beforeEach(() => {
    mockMemoryStorage.clear();
    jest.clearAllMocks();
    resetTaskStore();
  });

  it('validates task title and rejects empty or excessively long titles', () => {
    expect(validateTaskTitle('').valid).toBe(false);
    expect(validateTaskTitle('   ').valid).toBe(false);

    const tooLong = 'a'.repeat(MAX_TASK_TITLE_LENGTH + 1);
    expect(validateTaskTitle(tooLong).valid).toBe(false);

    const valid = validateTaskTitle('  Estudar React Native  ');
    expect(valid.valid).toBe(true);
    expect(valid.normalizedTitle).toBe('Estudar React Native');
  });

  it('creates task with valid title and rejects empty title via store', async () => {
    const emptyResult = await useTaskStore.getState().addTask({
      title: '   ',
      priority: 'high',
    });
    expect(emptyResult.ok).toBe(false);
    expect(emptyResult.error).toBeTruthy();
    expect(useTaskStore.getState().tasks).toHaveLength(0);

    const createdResult = await useTaskStore.getState().addTask({
      title: 'Revisar documentação',
      priority: 'high',
    });
    expect(createdResult.ok).toBe(true);
    expect(createdResult.task?.title).toBe('Revisar documentação');
    expect(createdResult.task?.priority).toBe('high');
    expect(createdResult.task?.id).toBeTruthy();
    expect(useTaskStore.getState().tasks).toHaveLength(1);
  });

  it('completes, edits, filters, and deletes tasks', async () => {
    const first = await useTaskStore.getState().addTask({
      title: 'Tarefa A',
      priority: 'low',
    });
    const second = await useTaskStore.getState().addTask({
      title: 'Tarefa B',
      priority: 'high',
    });

    const firstId = first.task!.id;
    const secondId = second.task!.id;

    await useTaskStore.getState().editTask(firstId, {
      title: 'Tarefa A editada',
      priority: 'medium',
    });

    let tasks = useTaskStore.getState().tasks;
    expect(tasks.find((t) => t.id === firstId)?.title).toBe('Tarefa A editada');
    expect(tasks.find((t) => t.id === firstId)?.priority).toBe('medium');

    await useTaskStore.getState().toggleTask(secondId);
    tasks = useTaskStore.getState().tasks;
    expect(tasks.find((t) => t.id === secondId)?.completedAt).toBeTruthy();
    expect(filterTasks(tasks, 'pending')).toHaveLength(1);
    expect(filterTasks(tasks, 'completed')).toHaveLength(1);

    await useTaskStore.getState().deleteTask(firstId);
    tasks = useTaskStore.getState().tasks;
    expect(tasks).toHaveLength(1);
    expect(tasks[0].id).toBe(secondId);
  });

  it('restores persisted tasks after simulated app restart', async () => {
    await useTaskStore.getState().addTask({
      title: 'Persistir tarefa',
      priority: 'medium',
    });

    expect(AsyncStorage.setItem).toHaveBeenCalledWith(
      STORAGE_KEYS.TASKS,
      expect.any(String),
    );

    resetTaskStore();
    expect(useTaskStore.getState().tasks).toHaveLength(0);

    await useTaskStore.getState().hydrate();
    const restored = useTaskStore.getState().tasks;
    expect(restored).toHaveLength(1);
    expect(restored[0].title).toBe('Persistir tarefa');
  });

  it('picks next pending task prioritizing preferred task or highest priority', () => {
    const low = createTask({ title: 'Baixa', priority: 'low' });
    const high = createTask({ title: 'Alta', priority: 'high' });

    expect(pickNextPendingTask([low, high])?.id).toBe(high.id);
    expect(pickNextPendingTask([low, high], low.id)?.id).toBe(low.id);
  });
});
