import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';
import type { RoleId } from '../feed/roles';

/** How many shown-card keys are remembered, so the feed opens on fresh material. */
const SEEN_LIMIT = 4000;

interface FeedState {
  /** What the user said they are studying; null until they pick. */
  role: RoleId | null;
  /** Keys of cards already shown, oldest first. */
  seen: string[];
  answered: number;
  correct: number;
  /** Correct answers in a row, and the best run so far. */
  streak: number;
  bestStreak: number;
  /** Cards reached today, and the day that count belongs to. */
  today: number;
  day: string | null;

  setRole: (role: RoleId) => void;
  markSeen: (key: string) => void;
  record: (wasCorrect: boolean) => void;
}

const dayStamp = () => new Date().toDateString();

export const useFeedStore = create<FeedState>()(
  persist(
    (set) => ({
      role: null,
      seen: [],
      answered: 0,
      correct: 0,
      streak: 0,
      bestStreak: 0,
      today: 0,
      day: null,

      setRole: (role) => set({ role }),

      markSeen: (key) =>
        set((s) => {
          const day = dayStamp();
          const today = s.day === day ? s.today + 1 : 1;
          if (s.seen.includes(key)) return { today, day };
          const seen = s.seen.length >= SEEN_LIMIT ? s.seen.slice(s.seen.length - SEEN_LIMIT + 1) : s.seen.slice();
          seen.push(key);
          return { seen, today, day };
        }),

      record: (wasCorrect) =>
        set((s) => {
          const streak = wasCorrect ? s.streak + 1 : 0;
          return {
            answered: s.answered + 1,
            correct: s.correct + (wasCorrect ? 1 : 0),
            streak,
            bestStreak: Math.max(s.bestStreak, streak),
          };
        }),
    }),
    { name: '@algogo_feed', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

/**
 * True once the saved feed state has been read back from storage. Until then
 * `role` is null for everyone, so the screen waits rather than flashing the
 * role picker at someone who already chose.
 */
export function useFeedHydrated(): boolean {
  const [done, setDone] = useState(() => useFeedStore.persist.hasHydrated());
  useEffect(() => {
    const stop = useFeedStore.persist.onFinishHydration(() => setDone(true));
    if (useFeedStore.persist.hasHydrated()) setDone(true);
    return stop;
  }, []);
  return done;
}
