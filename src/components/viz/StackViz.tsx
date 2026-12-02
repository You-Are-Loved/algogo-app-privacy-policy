// Stack: check a bracket string by pushing openers and popping on closers.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius } from '../../theme';
import { ArrayCell, StatBox, VizFrame, VizProps, useStepper, vizStyles } from './shared';

const INPUT = '([]{})';
const OPENER_OF: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
const STACK_SLOTS = 3;

type Frame = {
  /** Index being read, or null before the scan and after it. */
  i: number | null;
  /** Indices of the openers on the stack, bottom first. */
  stack: number[];
  /** Indices already paired with their partner. */
  matched: number[];
  action: string;
  result: string;
  status: string;
};

function buildFrames(): Frame[] {
  const frames: Frame[] = [];
  const stack: number[] = [];
  const matched: number[] = [];
  const snap = (i: number | null, action: string, result: string, status: string) =>
    frames.push({ i, stack: [...stack], matched: [...matched], action, result, status });

  snap(null, 'none', 'scanning', `Press play to check "${INPUT}": push each opener, pop on each closer.`);

  for (let i = 0; i < INPUT.length; i++) {
    const c = INPUT[i];
    if (!(c in OPENER_OF)) {
      stack.push(i);
      snap(i, `push ${c}`, 'scanning', `"${c}" opens a bracket. Push it; it waits for its closer.`);
      continue;
    }
    const top = stack.length ? stack[stack.length - 1] : -1;
    if (top < 0 || INPUT[top] !== OPENER_OF[c]) {
      const why = top < 0 ? 'the stack is empty' : `the top is "${INPUT[top]}"`;
      snap(i, 'mismatch', 'invalid', `"${c}" needs "${OPENER_OF[c]}" but ${why}, so the string is invalid.`);
      return frames;
    }
    stack.pop();
    matched.push(top, i);
    const left = stack.length ? `"${INPUT[stack[stack.length - 1]]}" is on top again.` : 'The stack is empty now.';
    snap(i, `pop ${INPUT[top]}`, 'scanning', `"${c}" closes. The top is "${INPUT[top]}", its opener, so pop it. ${left}`);
  }

  if (stack.length) {
    snap(null, 'done', 'invalid', 'The scan ended with openers still on the stack, so the string is invalid.');
  } else {
    snap(null, 'done', 'valid', 'End of string and the stack is empty: every bracket closed in the right order. Valid.');
  }
  return frames;
}

export default function StackViz({ catColors }: VizProps) {
  const frames = useMemo(buildFrames, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length);
  const f = frames[step];

  const cellColor = (idx: number): string | undefined => {
    if (idx === f.i) return f.result === 'invalid' ? colors.error : catColors.color;
    if (f.matched.includes(idx)) return colors.primary;
    return undefined;
  };

  // Top of the stack is drawn first so the column reads top to bottom.
  const shown = [...f.stack].reverse();

  return (
    <VizFrame
      title="Stack"
      subtitle="Valid parentheses, last in, first out"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="A closer can only match the most recent unclosed opener, which is always on top. Each opener is pushed and popped at most once: O(n)."
    >
      <View style={vizStyles.arrayRow}>
        {INPUT.split('').map((ch, idx) => {
          const fill = cellColor(idx);
          return (
            <ArrayCell
              key={idx}
              value={ch}
              index={idx}
              size={40}
              isHighlighted={fill !== undefined}
              highlightColor={fill}
              isPointer={idx === f.i}
              pointerLabel="i"
            />
          );
        })}
      </View>

      <Text style={[vizStyles.label, styles.centerText]}>Stack (top first)</Text>
      <View style={styles.stackWrap}>
        <View style={styles.cup}>
          {shown.length === 0 ? (
            <Text style={vizStyles.emptyText}>empty</Text>
          ) : (
            shown.map((idx, k) => (
              <View
                key={idx}
                style={[vizStyles.chip, styles.chip, { backgroundColor: k === 0 ? catColors.dark : catColors.color }]}
              >
                <Text style={vizStyles.chipText}>{INPUT[idx]}</Text>
              </View>
            ))
          )}
        </View>
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="action" value={f.action} color={catColors.color} />
        <StatBox label="depth" value={f.stack.length} color={catColors.dark} />
        <StatBox
          label="result"
          value={f.result}
          color={f.result === 'valid' ? colors.primary : f.result === 'invalid' ? colors.error : colors.inkLight}
        />
      </View>
    </VizFrame>
  );
}

const CHIP = 32;

const styles = StyleSheet.create({
  centerText: {
    textAlign: 'center',
  },
  stackWrap: {
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  cup: {
    width: 88,
    height: STACK_SLOTS * (CHIP + spacing.xs) + spacing.sm,
    borderLeftWidth: 2,
    borderRightWidth: 2,
    borderBottomWidth: 2,
    borderColor: colors.border,
    borderBottomLeftRadius: borderRadius.sm,
    borderBottomRightRadius: borderRadius.sm,
    alignItems: 'center',
    justifyContent: 'flex-end',
    paddingBottom: spacing.xs,
  },
  chip: {
    width: 56,
    marginTop: spacing.xs,
  },
});
