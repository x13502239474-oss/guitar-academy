import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import type {
  PracticeDrillType,
  RecentActivity,
  TuningId,
  UserProgress,
  UserSettings,
} from '../types';
import {
  loadProgressAsync,
  loadProgressSync,
  resetAllProgress,
  saveProgress,
} from '../storage/progressStore';
import { getTodayDateString } from '../utils/music';
import { guitarEngine } from '../audio/guitarEngine';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

interface ProgressContextValue {
  progress: UserProgress;
  isOnline: boolean;
  canInstallPwa: boolean;
  isStandalone: boolean;
  triggerInstallPwa: () => Promise<'accepted' | 'dismissed' | 'unavailable'>;
  audioReady: boolean;
  unlockAudio: () => Promise<void>;
  todayMinutes: number;
  toggleLessonComplete: (lessonId: string) => void;
  toggleTechniqueComplete: (techId: string) => void;
  toggleTheoryComplete: (theoryId: string) => void;
  toggleChordLearned: (chordId: string) => void;
  recordChordPractice: (chordId: string) => void;
  recordChordSwitchSession: (progressionId: string, switches: number, durationSec: number) => void;
  updateSongProgress: (songId: string, sectionId?: string, percent?: number) => void;
  recordPracticeDrill: (drillId: PracticeDrillType, scorePercent: number) => void;
  recordTunerSession: (tuningId: TuningId, stringsTuned: number) => void;
  updateSettings: (partial: Partial<UserSettings>) => void;
  setRecentActivity: (activity: RecentActivity) => void;
  addPracticeMinutes: (minutes: number) => void;
  resetProgress: () => Promise<void>;
}

const ProgressContext = createContext<ProgressContextValue | null>(null);

export const ProgressProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [progress, setProgress] = useState<UserProgress>(() => loadProgressSync());
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );
  const [installEvent, setInstallEvent] = useState<BeforeInstallPromptEvent | null>(null);
  const [audioReady, setAudioReady] = useState<boolean>(false);
  const hydratedRef = useRef(false);

  const isStandalone =
    typeof window !== 'undefined' &&
    (window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true);

  // Hydrate from IndexedDB on mount
  useEffect(() => {
    let active = true;
    loadProgressAsync().then((loaded) => {
      if (active) {
        setProgress(loaded);
        guitarEngine.setVolume(loaded.settings.masterVolume);
        hydratedRef.current = true;
      }
    });
    return () => {
      active = false;
    };
  }, []);

  // Persist on changes
  useEffect(() => {
    if (!hydratedRef.current) return;
    void saveProgress(progress);
  }, [progress]);

  // Network & PWA install prompt listeners
  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    const onBeforeInstall = (e: Event) => {
      e.preventDefault();
      setInstallEvent(e as BeforeInstallPromptEvent);
    };

    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    window.addEventListener('beforeinstallprompt', onBeforeInstall);

    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
      window.removeEventListener('beforeinstallprompt', onBeforeInstall);
    };
  }, []);

  // Global first-gesture iOS Safari audio unlock
  const unlockAudio = useCallback(async () => {
    try {
      await guitarEngine.ensureReady();
      setAudioReady(true);
      void guitarEngine.preloadMode(progress.settings.guitarMode);
    } catch {
      // Wait for explicit interaction
    }
  }, [progress.settings.guitarMode]);

  useEffect(() => {
    const handleGesture = () => {
      if (!guitarEngine.isUnlocked()) {
        void unlockAudio();
      } else {
        setAudioReady(true);
      }
    };
    window.addEventListener('pointerdown', handleGesture, { passive: true });
    window.addEventListener('keydown', handleGesture, { passive: true });
    return () => {
      window.removeEventListener('pointerdown', handleGesture);
      window.removeEventListener('keydown', handleGesture);
    };
  }, [unlockAudio]);

  // Track active learning time every 60 seconds while page is visible
  useEffect(() => {
    const interval = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        const today = getTodayDateString();
        setProgress((prev) => ({
          ...prev,
          lastActiveDate: today,
          dailyMinutesByDate: {
            ...prev.dailyMinutesByDate,
            [today]: (prev.dailyMinutesByDate[today] ?? 0) + 1,
          },
        }));
      }
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  const triggerInstallPwa = useCallback(async (): Promise<'accepted' | 'dismissed' | 'unavailable'> => {
    if (!installEvent) return 'unavailable';
    await installEvent.prompt();
    const { outcome } = await installEvent.userChoice;
    if (outcome === 'accepted') {
      setInstallEvent(null);
    }
    return outcome;
  }, [installEvent]);

  const mutate = useCallback((updater: (prev: UserProgress) => UserProgress) => {
    hydratedRef.current = true;
    setProgress((prev) => {
      const next = updater(prev);
      void saveProgress(next);
      return next;
    });
  }, []);

  const toggleLessonComplete = useCallback(
    (lessonId: string) => {
      mutate((prev) => {
        const exists = prev.completedLessons.includes(lessonId);
        return {
          ...prev,
          completedLessons: exists
            ? prev.completedLessons.filter((id) => id !== lessonId)
            : [...prev.completedLessons, lessonId],
        };
      });
    },
    [mutate]
  );

  const toggleTechniqueComplete = useCallback(
    (techId: string) => {
      mutate((prev) => {
        const exists = prev.completedTechniques.includes(techId);
        return {
          ...prev,
          completedTechniques: exists
            ? prev.completedTechniques.filter((id) => id !== techId)
            : [...prev.completedTechniques, techId],
        };
      });
    },
    [mutate]
  );

  const toggleTheoryComplete = useCallback(
    (theoryId: string) => {
      mutate((prev) => {
        const exists = prev.completedTheory.includes(theoryId);
        return {
          ...prev,
          completedTheory: exists
            ? prev.completedTheory.filter((id) => id !== theoryId)
            : [...prev.completedTheory, theoryId],
        };
      });
    },
    [mutate]
  );

  const toggleChordLearned = useCallback(
    (chordId: string) => {
      mutate((prev) => {
        const exists = prev.learnedChords.includes(chordId);
        return {
          ...prev,
          learnedChords: exists
            ? prev.learnedChords.filter((id) => id !== chordId)
            : [...prev.learnedChords, chordId],
        };
      });
    },
    [mutate]
  );

  const recordChordPractice = useCallback(
    (chordId: string) => {
      mutate((prev) => ({
        ...prev,
        chordPracticeCounts: {
          ...prev.chordPracticeCounts,
          [chordId]: (prev.chordPracticeCounts[chordId] ?? 0) + 1,
        },
      }));
    },
    [mutate]
  );

  const recordChordSwitchSession = useCallback(
    (progressionId: string, switches: number, durationSec: number) => {
      if (switches <= 0 || durationSec <= 0) return;
      const spm = Math.round((switches / durationSec) * 60);
      mutate((prev) => {
        const existing = prev.chordSwitchRecords[progressionId];
        return {
          ...prev,
          chordSwitchRecords: {
            ...prev.chordSwitchRecords,
            [progressionId]: {
              progressionId,
              bestSwitchesPerMin: Math.max(existing?.bestSwitchesPerMin ?? 0, spm),
              totalSwitches: (existing?.totalSwitches ?? 0) + switches,
              sessions: (existing?.sessions ?? 0) + 1,
              lastPracticedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [mutate]
  );

  const updateSongProgress = useCallback(
    (songId: string, sectionId?: string, percent?: number) => {
      mutate((prev) => {
        const existing = prev.songProgress[songId] ?? {
          percent: 0,
          lastPlayedAt: new Date().toISOString(),
          practicedSections: [],
        };
        const practicedSections =
          sectionId && !existing.practicedSections.includes(sectionId)
            ? [...existing.practicedSections, sectionId]
            : existing.practicedSections;

        const nextPercent =
          percent !== undefined
            ? Math.max(existing.percent, Math.min(100, percent))
            : Math.min(100, Math.max(existing.percent, practicedSections.length * 40));

        const recentSongs = [songId, ...prev.recentSongs.filter((id) => id !== songId)].slice(0, 6);

        return {
          ...prev,
          recentSongs,
          songProgress: {
            ...prev.songProgress,
            [songId]: {
              percent: nextPercent,
              lastPlayedAt: new Date().toISOString(),
              practicedSections,
            },
          },
        };
      });
    },
    [mutate]
  );

  const recordPracticeDrill = useCallback(
    (drillId: PracticeDrillType, scorePercent: number) => {
      mutate((prev) => {
        const existing = prev.practiceRecords[drillId];
        return {
          ...prev,
          practiceRecords: {
            ...prev.practiceRecords,
            [drillId]: {
              drillId,
              bestScore: Math.max(existing?.bestScore ?? 0, Math.round(scorePercent)),
              attempts: (existing?.attempts ?? 0) + 1,
              lastPracticedAt: new Date().toISOString(),
            },
          },
        };
      });
    },
    [mutate]
  );

  const recordTunerSession = useCallback(
    (tuningId: TuningId, stringsTuned: number) => {
      mutate((prev) => ({
        ...prev,
        tunerHistory: [
          {
            timestamp: new Date().toISOString(),
            tuningId,
            stringsTuned,
          },
          ...prev.tunerHistory,
        ].slice(0, 30),
      }));
    },
    [mutate]
  );

  const updateSettings = useCallback(
    (partial: Partial<UserSettings>) => {
      if (partial.masterVolume !== undefined) {
        guitarEngine.setVolume(partial.masterVolume);
      }
      mutate((prev) => ({
        ...prev,
        settings: {
          ...prev.settings,
          ...partial,
        },
      }));
    },
    [mutate]
  );

  const setRecentActivity = useCallback(
    (activity: RecentActivity) => {
      mutate((prev) => ({
        ...prev,
        recentActivity: activity,
      }));
    },
    [mutate]
  );

  const addPracticeMinutes = useCallback(
    (minutes: number) => {
      const today = getTodayDateString();
      mutate((prev) => ({
        ...prev,
        dailyMinutesByDate: {
          ...prev.dailyMinutesByDate,
          [today]: (prev.dailyMinutesByDate[today] ?? 0) + minutes,
        },
      }));
    },
    [mutate]
  );

  const resetProgress = useCallback(async () => {
    const fresh = await resetAllProgress();
    setProgress(fresh);
    guitarEngine.setVolume(fresh.settings.masterVolume);
  }, []);

  const today = getTodayDateString();
  const todayMinutes = progress.dailyMinutesByDate[today] ?? 0;

  return (
    <ProgressContext.Provider
      value={{
        progress,
        isOnline,
        canInstallPwa: Boolean(installEvent),
        isStandalone,
        triggerInstallPwa,
        audioReady,
        unlockAudio,
        todayMinutes,
        toggleLessonComplete,
        toggleTechniqueComplete,
        toggleTheoryComplete,
        toggleChordLearned,
        recordChordPractice,
        recordChordSwitchSession,
        updateSongProgress,
        recordPracticeDrill,
        recordTunerSession,
        updateSettings,
        setRecentActivity,
        addPracticeMinutes,
        resetProgress,
      }}
    >
      {children}
    </ProgressContext.Provider>
  );
};

export function useProgress(): ProgressContextValue {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress must be used within ProgressProvider');
  return ctx;
}
