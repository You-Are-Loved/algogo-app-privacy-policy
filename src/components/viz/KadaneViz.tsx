// Kadane's algorithm: at each element, current = max(x, current + x).
// The highlighted cells are the run that current describes; the run restarts
// whenever the running sum before x is negative.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, useStepper, ArrayCell, StatBox, vizStyles, VizProps } from './shared';

const NUMS = [-2, 1, -3, 4, -1, 2, 1];
const CELL = 34; // 7 cells x (34 + 6 gap) = 280 pt, inside VIZ_CONTENT_WIDTH

type Action = 'idle' | 'start' | 'extend' | 'restart' | 'done';

interface Frame {
  i: number | null;
  /** First index of the run that current describes. */
  runStart: number;
  current: number | null;
  best: number | null;
  bestL: number;
  bestR: number;
  action: Action;
  /** The comparison made at this step, e.g. "max(4, -2 + 4) = 4". */
  formula: string;
  status: string;
}

const show = (v: number) => (v < 0 ? `(${v})` : `${v}`);

function buildFrames(): Frame[] {
  const frames: Frame[] = [];
  frames.push({
    i: null,
    runStart: 0,
    current: null,
    best: null,
    bestL: 0,
    bestR: 0,
    action: 'idle',
    formula: 'current = max(x, current + x)',
    status: 'Press play to find the largest sum of a contiguous subarray.',
  });

  let current = NUMS[0];
  let best = NUMS[0];
  let runStart = 0;
  let bestL = 0;
  let bestR = 0;
  frames.push({
    i: 0,
    runStart,
    current,
    best,
    bestL,
    bestR,
    action: 'start',
    formula: `current = best = ${NUMS[0]}`,
    status: `Start with the first element: current = best = ${NUMS[0]}. Not 0, in case every value is negative.`,
  });

  for (let i = 1; i < NUMS.length; i++) {
    const x = NUMS[i];
    const prev = current;
    const extended = prev + x;
    const restart = x > extended; // same as prev < 0
    current = restart ? x : extended;
    if (restart) runStart = i;
    const improved = current > best;
    if (improved) {
      best = current;
      bestL = runStart;
      bestR = i;
    }
    const formula = `max(${x}, ${prev} + ${show(x)}) = ${current}`;
    const tail = improved ? ` New best: ${best}.` : ` The best stays ${best}.`;
    const status = restart
      ? `The sum before ${x} is ${prev}, which is negative, so restart the run at index ${i}.${tail}`
      : `Extend: ${prev} + ${show(x)} = ${current} beats ${x} alone.${tail}`;
    frames.push({
      i,
      runStart,
      current,
      best,
      bestL,
      bestR,
      action: restart ? 'restart' : 'extend',
      formula,
      status,
    });
  }

  frames.push({
    i: null,
    runStart: bestL,
    current,
    best,
    bestL,
    bestR,
    action: 'done',
    formula: `best = ${best}`,
    status: `Done. The best subarray is indexes ${bestL} to ${bestR}: [${NUMS.slice(bestL, bestR + 1).join(', ')}] with sum ${best}.`,
  });
  return frames;
}

const FRAMES = buildFrames();

export default function KadaneViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length);
  const f = FRAMES[step];
  const done = f.action === 'done';

  const inRun = (idx: number) => {
    if (done) return idx >= f.bestL && idx <= f.bestR;
    return f.i !== null && idx >= f.runStart && idx <= f.i;
  };
  const restartColor = f.action === 'restart' ? colors.accent : catColors.color;

  return (
    <VizFrame
      title="Kadane's Algorithm"
      subtitle="Largest sum of a contiguous subarray"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="A negative running sum can only hurt what follows, so drop it and restart. One pass: O(n) time, O(1) space."
    >
      <View style={vizStyles.arrayRow}>
        {NUMS.map((v, idx) => (
          <ArrayCell
            key={idx}
            value={v}
            index={idx}
            size={CELL}
            isHighlighted={inRun(idx)}
            highlightColor={done ? colors.primary : idx === f.i ? restartColor : catColors.color}
            isPointer={idx === f.i}
            pointerLabel="i"
          />
        ))}
      </View>

      <View style={[styles.formulaBox, { borderColor: `${catColors.color}40` }]}>
        <Text style={styles.formulaText}>{f.formula}</Text>
        {f.action === 'restart' || f.action === 'extend' ? (
          <Text
            style={[
              styles.actionText,
              { color: f.action === 'restart' ? colors.accent : catColors.color },
            ]}
          >
            {f.action === 'restart' ? 'restart' : 'extend'}
          </Text>
        ) : null}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="x" value={f.i === null ? '-' : NUMS[f.i]} color={colors.secondary} />
        <StatBox label="current" value={f.current === null ? '-' : f.current} color={catColors.color} />
        <StatBox label="best" value={f.best === null ? '-' : f.best} color={colors.primary} />
      </View>

      <Text style={styles.bestRun}>
        {f.best === null
          ? 'best run: none yet'
          : `best run: indexes ${f.bestL} to ${f.bestR}`}
      </Text>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  formulaBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    borderWidth: 1,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.lg,
    backgroundColor: colors.background,
  },
  formulaText: {
    ...typography.labelLarge,
    color: colors.ink,
  },
  actionText: {
    ...typography.labelSmall,
    textTransform: 'uppercase',
  },
  bestRun: {
    ...typography.labelSmall,
    color: colors.inkLight,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
});
