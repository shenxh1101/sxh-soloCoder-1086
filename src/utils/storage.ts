const STORAGE_KEY = 'asyncflow_data';
const SCHEMA_VERSION_KEY = 'asyncflow_schema_version';
const CURRENT_SCHEMA_VERSION = 3;

import type { MigrationResult, Notification, Decision } from '../shared/types';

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

export const getSchemaVersion = (): number => {
  return loadFromStorage<number>(SCHEMA_VERSION_KEY, 0);
};

export const setSchemaVersion = (version: number): void => {
  saveToStorage(SCHEMA_VERSION_KEY, version);
};

export const runMigrations = (): MigrationResult => {
  const currentVersion = getSchemaVersion();
  const result: MigrationResult = {
    topicsNeedProject: [],
    decisionsNeedProject: [],
    decisionsNeedReminder: [],
  };

  if (currentVersion < 1) {
    const storedTopics = loadFromStorage<any[]>('topics', null);
    if (storedTopics) {
      const topicsNeedProject: { id: string; title: string }[] = [];
      const migratedTopics = storedTopics.map(topic => {
        if (!topic.project) {
          topicsNeedProject.push({ id: topic.id, title: topic.title });
          return { ...topic, project: '产品规划' };
        }
        return topic;
      });
      saveToStorage('topics', migratedTopics);
      result.topicsNeedProject = topicsNeedProject;
    }

    const storedDecisions = loadFromStorage<any[]>('decisions', null);
    if (storedDecisions) {
      const decisionsNeedProject: { id: string; title: string }[] = [];
      const decisionsNeedReminder: { id: string; title: string }[] = [];
      const migratedDecisions = storedDecisions.map(decision => {
        let migrated = { ...decision };
        if (!decision.project) {
          decisionsNeedProject.push({ id: decision.id, title: decision.title });
          migrated.project = '产品规划';
        }
        if (!decision.reminderTime) {
          decisionsNeedReminder.push({ id: decision.id, title: decision.title });
          migrated.reminderTime = '';
        }
        if (!decision.ownerHistory) {
          migrated.ownerHistory = [{
            ownerId: decision.ownerId,
            changedAt: decision.createdAt,
            changedBy: decision.ownerId,
          }];
        }
        return migrated;
      });
      saveToStorage('decisions', migratedDecisions);
      result.decisionsNeedProject = decisionsNeedProject;
      result.decisionsNeedReminder = decisionsNeedReminder;
    }
  }

  if (currentVersion < 2) {
    const storedSettings = loadFromStorage<any>('notificationSettings', null);
    if (storedSettings && typeof storedSettings.deadline === 'boolean') {
      const deadlineEnabled = storedSettings.deadline;
      const migratedSettings = {
        mention: storedSettings.mention ?? true,
        'topic-update': storedSettings['topic-update'] ?? true,
        decision: storedSettings.decision ?? true,
        'deadline-advance': deadlineEnabled,
        'deadline-today': deadlineEnabled,
        'deadline-overdue': deadlineEnabled,
        stagnant: storedSettings.stagnant ?? true,
      };
      saveToStorage('notificationSettings', migratedSettings);
    }
  }

  if (currentVersion < 3) {
    const storedNotifications = loadFromStorage<any[]>('notifications', null);
    const storedDecisions = loadFromStorage<any[]>('decisions', null);
    if (storedNotifications) {
      const decisionsMap = new Map<string, Decision>();
      if (storedDecisions) {
        storedDecisions.forEach((d: Decision) => decisionsMap.set(d.id, d));
      }
      const migratedNotifications: Notification[] = storedNotifications.map(n => {
        if (n.type !== 'deadline' || n.subtype) return n;
        const decision = decisionsMap.get(n.relatedId);
        if (decision) {
          const now = new Date();
          const deadline = new Date(decision.deadline);
          const diffDays = Math.ceil((deadline.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
          let subtype: 'advance' | 'today' | 'overdue' = 'today';
          if (diffDays < 0) subtype = 'overdue';
          else if (diffDays === 0) subtype = 'today';
          else if (diffDays <= 3) subtype = 'advance';
          else subtype = 'advance';
          return { ...n, subtype };
        }
        return { ...n, subtype: 'today' };
      });
      saveToStorage('notifications', migratedNotifications);
    }
  }

  if (currentVersion < CURRENT_SCHEMA_VERSION) {
    setSchemaVersion(CURRENT_SCHEMA_VERSION);
  }

  return result;
};

