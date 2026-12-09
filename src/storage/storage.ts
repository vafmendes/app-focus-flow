import AsyncStorage from '@react-native-async-storage/async-storage';

export const STORAGE_KEYS = {
  TASKS: 'focusflow:v1:tasks',
  SESSIONS: 'focusflow:v1:sessions',
  SETTINGS: 'focusflow:v1:settings',
  TIMER: 'focusflow:v1:timer',
} as const;

export interface StorageReadResult<T> {
  data: T;
  error?: string;
}

export interface StorageWriteResult {
  ok: boolean;
  error?: string;
}

export async function readJson<T>(key: string, fallback: T): Promise<StorageReadResult<T>> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (raw === null) {
      return { data: fallback };
    }
    const parsed = JSON.parse(raw) as T;
    return { data: parsed };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido ao ler dados locais.';
    return { data: fallback, error: message };
  }
}

export async function writeJson<T>(key: string, value: T): Promise<StorageWriteResult> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido ao salvar dados locais.';
    return { ok: false, error: message };
  }
}

export async function removeKey(key: string): Promise<StorageWriteResult> {
  try {
    await AsyncStorage.removeItem(key);
    return { ok: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erro desconhecido ao remover dados locais.';
    return { ok: false, error: message };
  }
}
