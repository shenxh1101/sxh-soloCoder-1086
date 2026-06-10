const STORAGE_KEY = 'asyncflow_data';

export interface StorageData {
  currentUserId: string;
}

export const loadFromStorage = <T>(key: string, defaultValue: T): T => {
  try {
    const stored = localStorage.getItem(`${STORAGE_KEY}_${key}`);
    if (stored) {
      return JSON.parse(stored);
    }
  } catch (e) {
    console.error('Failed to load from storage:', e);
  }
  return defaultValue;
};

export const saveToStorage = <T>(key: string, value: T): void => {
  try {
    localStorage.setItem(`${STORAGE_KEY}_${key}`, JSON.stringify(value));
  } catch (e) {
    console.error('Failed to save to storage:', e);
  }
};

export const getCurrentUserId = (): string => {
  return loadFromStorage<string>('currentUserId', 'user_1');
};

export const setCurrentUserId = (id: string): void => {
  saveToStorage('currentUserId', id);
};
