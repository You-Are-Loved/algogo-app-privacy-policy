import { useEffect, useState } from 'react';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Work in progress on practice problems, kept on the device so a half-written
// solution is still there after the app is closed. Lives apart from the main
// store because it is written while the user types: a separate key keeps each
// save small and leaves the main progress blob alone.
//
// Keys are problemKey(route, id) from src/data/practiceIndex.ts.

/** A system design canvas. Positions are fractions of the canvas size, so the
 *  layout comes back the same on any screen size or orientation. */
export interface DesignDraft {
  nodes: { type: string; fx: number; fy: number }[];
  /** Pairs of indexes into `nodes`. */
  edges: [number, number][];
}

export interface Draft {
  /** Editor contents, for code problems. */
  code?: string;
  /** Canvas contents, for system design problems. */
  design?: DesignDraft;
  /** When it was last saved (ms since epoch). */
  at: number;
}

/** Oldest drafts are dropped past this many, so storage cannot grow forever. */
const MAX_DRAFTS = 300;

interface DraftState {
  drafts: Record<string, Draft>;
  saveCode: (key: string, code: string) => void;
  saveDesign: (key: string, design: DesignDraft) => void;
  clearDraft: (key: string) => void;
}

const prune = (drafts: Record<string, Draft>): Record<string, Draft> => {
  const keys = Object.keys(drafts);
  if (keys.length <= MAX_DRAFTS) return drafts;
  const keep = keys.sort((a, b) => drafts[b].at - drafts[a].at).slice(0, MAX_DRAFTS);
  return Object.fromEntries(keep.map((k) => [k, drafts[k]]));
};

export const useDraftStore = create<DraftState>()(
  persist(
    (set, get) => ({
      drafts: {},
      saveCode: (key, code) => {
        if (get().drafts[key]?.code === code) return;
        set((s) => ({ drafts: prune({ ...s.drafts, [key]: { code, at: Date.now() } }) }));
      },
      saveDesign: (key, design) =>
        set((s) => ({ drafts: prune({ ...s.drafts, [key]: { design, at: Date.now() } }) })),
      clearDraft: (key) => {
        if (!get().drafts[key]) return;
        set((s) => {
          const next = { ...s.drafts };
          delete next[key];
          return { drafts: next };
        });
      },
    }),
    {
      name: '@algogo_drafts',
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => ({ drafts: s.drafts }),
    },
  ),
);

/** The saved draft for a problem, read once (not subscribed). */
export const getDraft = (key: string): Draft | undefined => useDraftStore.getState().drafts[key];

/**
 * True once saved drafts have been read from the device. Screens wait for this
 * before building their editor so the first thing shown is the saved code,
 * not the starter code followed by a swap.
 */
export function useDraftsHydrated(): boolean {
  const [hydrated, setHydrated] = useState(() => useDraftStore.persist.hasHydrated());
  useEffect(() => {
    if (hydrated) return;
    const unsub = useDraftStore.persist.onFinishHydration(() => setHydrated(true));
    if (useDraftStore.persist.hasHydrated()) setHydrated(true);
    return unsub;
  }, [hydrated]);
  return hydrated;
}
