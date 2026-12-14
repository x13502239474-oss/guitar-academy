import { openDB, type IDBPDatabase } from 'idb';
import type { UserProgress, UserSettings } from '../types';
import { getTodayDateString } from '../utils/music';

const DB_NAME = 'guitar-academy-db';
const DB_VERSION = 1;
const STORE_NAME = 'state';
const STATE_KEY = 'user_progress_v1';
const LS_KEY = 'guitar_academy_progress_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  guitarMode: 'acoustic',
  dailyGoalMinutes: 15,
  masterVolume: 0.85,
  showNoteNamesOnFretboard: true,
  leftHandedView: false,
  defaultTuning: 'standard',
};

export function createDefaultProgress(): UserProgress {
  const today = getTodayDateString();
  return {
    completedLessons: [],
    completedTechniques: [],
    completedTheory: [],
    learnedChords: [],
    chordPracticeCounts: {},
    chordSwitchRecords: {},
    songProgress: {},
    practiceRecords: {},
    tunerHistory: [],
    dailyMinutesByDate: { [today]: 0 },
    streakDays: 1,
    lastActiveDate: today,
    recentActivity: null,
    recentSongs: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function mergeWithDefaults(raw: Partial<UserProgress> | null | undefined): UserProgress {
  const base = createDefaultProgress();
  if (!raw || typeof raw !== 'object') return base;
  return {
    ...base,
    ...raw,
    settings: {
      ...DEFAULT_SETTINGS,
      ...(raw.settings ?? {}),
    },
    dailyMinutesByDate: {
      ...base.dailyMinutesByDate,
      ...(raw.dailyMinutesByDate ?? {}),
    },
    chordPracticeCounts: raw.chordPracticeCounts ?? {},
    chordSwitchRecords: raw.chordSwitchRecords ?? {},
    songProgress: raw.songProgress ?? {},
    practiceRecords: raw.practiceRecords ?? {},
    tunerHistory: Array.isArray(raw.tunerHistory) ? raw.tunerHistory.slice(0, 30) : [],
    recentSongs: Array.isArray(raw.recentSongs) ? raw.recentSongs : [],
  };
}

let dbPromise: Promise<IDBPDatabase> | null = null;

function getDb(): Promise<IDBPDatabase> | null {
  if (typeof indexedDB === 'undefined') return null;
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains(STORE_NAME)) {
          db.createObjectStore(STORE_NAME);
        }
      },
    });
  }
  return dbPromise;
}

export function loadProgressSync(): UserProgress {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      return updateStreakIfNeeded(mergeWithDefaults(JSON.parse(raw)));
    }
  } catch {
    // Ignore storage read errors
  }
  return createDefaultProgress();
}

export async function loadProgressAsync(): Promise<UserProgress> {
  try {
    const db = await getDb();
    if (db) {
      const stored = await db.get(STORE_NAME, STATE_KEY);
      if (stored) {
        const merged = updateStreakIfNeeded(mergeWithDefaults(stored));
        try {
          localStorage.setItem(LS_KEY, JSON.stringify(merged));
        } catch {
          // Ignore quota errors
        }
        return merged;
      }
    }
  } catch {
    // Fallback to localStorage
  }
  return loadProgressSync();
}

export async function saveProgress(progress: UserProgress): Promise<void> {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(progress));
  } catch {
    // Ignore localStorage failures in restricted mode
  }
  try {
    const db = await getDb();
    if (db) {
      await db.put(STORE_NAME, progress, STATE_KEY);
    }
  } catch {
    // Ignore IDB failures
  }
}

export async function resetAllProgress(): Promise<UserProgress> {
  const fresh = createDefaultProgress();
  await saveProgress(fresh);
  return fresh;
}

function updateStreakIfNeeded(p: UserProgress): UserProgress {
  const today = getTodayDateString();
  if (p.lastActiveDate === today) return p;

  const prev = new Date(`${p.lastActiveDate}T00:00:00`);
  const curr = new Date(`${today}T00:00:00`);
  const diffDays = Math.round((curr.getTime() - prev.getTime()) / (1000 * 60 * 60 * 24));

  let streakDays = p.streakDays;
  if (diffDays === 1) {
    streakDays = p.streakDays + 1;
  } else if (diffDays > 1) {
    streakDays = 1;
  }

  return {
    ...p,
    streakDays: Math.max(1, streakDays),
    lastActiveDate: today,
    dailyMinutesByDate: {
      ...p.dailyMinutesByDate,
      [today]: p.dailyMinutesByDate[today] ?? 0,
    },
  };
}
