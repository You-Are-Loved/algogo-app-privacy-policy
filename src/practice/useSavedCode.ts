import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Alert, AppState } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';

import { useDraftStore, getDraft, useDraftsHydrated } from '../store/useDraftStore';

// Keeps the code a user writes on a practice problem, so it is still there
// after they leave the problem or close the app. Shared by every code editor
// screen (algorithms, SQL, React, bug fix).
//
// The editor page posts { type: 'change', code } on every edit, so this side
// always holds the latest text. Writing to storage is what costs, so saves
// wait for a short pause in typing, and anything still waiting is written at
// once when the problem changes, the screen closes or the app leaves the
// foreground. Nothing typed is lost, and leaving a screen is never held up.

/** Saved drafts normally load in a few ms; past this the editor opens anyway. */
const DRAFTS_WAIT_MS = 1500;
/** Pause in typing before the latest code is written to storage. */
const SAVE_DELAY_MS = 400;

const sameCode = (a: string, b: string) => a.trim() === b.trim();

interface Options {
  /** problemKey(route, id) from src/data/practiceIndex.ts. */
  key: string;
  /** What the problem starts with; also what Reset goes back to. */
  starter: string;
  /** False inside a test session: drafts are neither loaded nor saved there. */
  enabled: boolean;
  /**
   * Replaces the text in the editor page (the page's 'reset' message). Used
   * when the screen comes back into view and the saved code has moved on.
   */
  applyCode: (code: string) => void;
}

export function useSavedCode({ key, starter, enabled, applyCode }: Options) {
  // Wait for the saved drafts to load, so the editor opens on the saved code
  // rather than the starter followed by a swap. If loading fails the store
  // never reports finished, so stop waiting after a moment.
  const hydrated = useDraftsHydrated();
  const [gaveUp, setGaveUp] = useState(false);
  useEffect(() => {
    if (!enabled || hydrated) return;
    const t = setTimeout(() => setGaveUp(true), DRAFTS_WAIT_MS);
    return () => clearTimeout(t);
  }, [enabled, hydrated]);
  const ready = !enabled || hydrated || gaveUp;

  /**
   * The code the editor opens with, or null while drafts are still loading.
   * Read once per problem and deliberately not subscribed to the store:
   * saving while typing must never rebuild the editor page, which would
   * reload its runtime and throw away the cursor.
   */
  const initialCode = useMemo(
    () => (ready ? (enabled ? getDraft(key)?.code : undefined) ?? starter : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key, ready],
  );

  // The editor text as of the last 'change' from the page.
  const latest = useRef<string | null>(null);
  useEffect(() => {
    latest.current = initialCode;
  }, [key, initialCode]);

  const pending = useRef<{ key: string; starter: string; code: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const flush = useCallback(() => {
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    const p = pending.current;
    pending.current = null;
    // Saving before the drafts loaded (only possible once the wait gave up)
    // would write this one draft over every other problem's saved work.
    if (!p || !useDraftStore.persist.hasHydrated()) return;
    const drafts = useDraftStore.getState();
    // Code back at the starter is not worth keeping.
    if (sameCode(p.code, p.starter)) drafts.clearDraft(p.key);
    else drafts.saveCode(p.key, p.code);
  }, []);

  // Write what is waiting when the problem changes or the screen closes...
  useEffect(() => flush, [key, flush]);
  // ...and when the app goes to the background, where it may be closed.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') flush();
    });
    return () => sub.remove();
  }, [flush]);

  // The same problem can be open twice: from a pattern article in the Study
  // tab and from the Practice tab, and tabs stay mounted. Save on the way out
  // of view, and on the way back in pick up whatever the other copy saved,
  // so neither can write stale text over the other.
  const applyRef = useRef(applyCode);
  applyRef.current = applyCode;
  useFocusEffect(
    useCallback(() => {
      if (enabled && latest.current !== null && useDraftStore.persist.hasHydrated()) {
        const stored = getDraft(key)?.code ?? starter;
        if (!sameCode(stored, latest.current)) {
          latest.current = stored;
          applyRef.current(stored);
        }
      }
      return flush;
    }, [enabled, key, starter, flush]),
  );

  /** Call with the code from every 'change' message the editor page sends. */
  const onCodeChange = useCallback(
    (code: string) => {
      latest.current = code;
      if (!enabled) return;
      pending.current = { key, starter, code };
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, SAVE_DELAY_MS);
    },
    [enabled, key, starter, flush],
  );

  /** True when the editor holds nothing but the starter code. */
  const isUntouched = useCallback(() => sameCode(latest.current ?? starter, starter), [starter]);

  /** Forget the saved work; call alongside resetting the editor. */
  const discard = useCallback(() => {
    latest.current = starter;
    pending.current = null;
    if (timer.current) {
      clearTimeout(timer.current);
      timer.current = null;
    }
    if (enabled) useDraftStore.getState().clearDraft(key);
  }, [enabled, key, starter]);

  return { initialCode, onCodeChange, isUntouched, discard };
}

/**
 * Reset with a confirmation when there is work to lose. The header's reset
 * button calls this; an untouched editor resets straight away.
 */
export function confirmStartOver(untouched: boolean, reset: () => void) {
  if (untouched) {
    reset();
    return;
  }
  Alert.alert('Start over?', "Your code for this problem goes back to the starter code. This can't be undone.", [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Reset', style: 'destructive', onPress: reset },
  ]);
}
