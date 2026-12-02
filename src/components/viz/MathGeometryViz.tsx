// Math & Geometry: rotate a 3x3 matrix 90 degrees clockwise in place
// (transpose across the main diagonal, then reverse each row).

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { StatBox, VizFrame, VizProps, useStepper, vizStyles } from './shared';

const START: number[][] = [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];
const N = START.length;
/** The rotated matrix, from the rule (i, j) -> (j, N - 1 - i). */
const GOAL: number[][] = START.map((_, r) => START.map((__, c) => START[N - 1 - c][r]));

type Mark = 'swap' | 'diag' | 'row' | 'done';
type Frame = {
  grid: number[][];
  /** Highlighted cells as [row, col, kind]. */
  marks: [number, number, Mark][];
  phase: string;
  swaps: number;
  status: string;
};

function buildFrames(): Frame[] {
  const g = START.map((row) => [...row]);
  const frames: Frame[] = [];
  let swaps = 0;
  const snap = (marks: [number, number, Mark][], phase: string, status: string) =>
    frames.push({ grid: g.map((row) => [...row]), marks, phase, swaps, status });

  snap([], 'start', 'Press play to rotate 90 degrees clockwise: transpose, then reverse each row.');

  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const a = g[i][j];
      const b = g[j][i];
      g[i][j] = b;
      g[j][i] = a;
      swaps++;
      snap(
        [
          [i, j, 'swap'],
          [j, i, 'swap'],
        ],
        'transpose',
        `Swap (${i}, ${j}) with (${j}, ${i}): ${a} and ${b} trade places across the diagonal.`,
      );
    }
  }

  const diag: [number, number, Mark][] = START.map((_, k) => [k, k, 'diag']);
  snap(
    diag,
    'transpose',
    `Transpose done after ${swaps} swaps. The diagonal ${diag.map(([r]) => g[r][r]).join(', ')} never moved; row k now holds old column k.`,
  );

  for (let r = 0; r < N; r++) {
    const before = g[r].join(', ');
    g[r].reverse();
    snap(
      START[r].map((_, c) => [r, c, 'row'] as [number, number, Mark]),
      'reverse rows',
      `Reverse row ${r}: [${before}] becomes [${g[r].join(', ')}].`,
    );
  }

  snap(
    START.flatMap((row, r) => row.map((_, c) => [r, c, 'done'] as [number, number, Mark])),
    'done',
    `Rotated in place. The old top row ${START[0].join(', ')} is now the right column, top to bottom.`,
  );
  return frames;
}

const CELL = 44;
const GOAL_CELL = 26;

export default function MathGeometryViz({ catColors }: VizProps) {
  const frames = useMemo(buildFrames, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length);
  const f = frames[step];

  const markAt = (r: number, c: number): Mark | undefined => f.marks.find(([mr, mc]) => mr === r && mc === c)?.[2];

  const cellStyle = (mark: Mark | undefined) => {
    switch (mark) {
      case 'swap':
        return { backgroundColor: catColors.color, borderColor: catColors.color };
      case 'row':
        return { backgroundColor: colors.accent, borderColor: colors.accent };
      case 'diag':
        return { backgroundColor: `${catColors.color}25`, borderColor: catColors.color };
      case 'done':
        return { backgroundColor: `${catColors.color}25`, borderColor: catColors.dark };
      default:
        return null;
    }
  };
  const textOn = (mark: Mark | undefined) => mark === 'swap' || mark === 'row';

  return (
    <VizFrame
      title="Math & Geometry"
      subtitle="Rotate a matrix 90 degrees clockwise in place"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Cell (i, j) must end at (j, n - 1 - i). A transpose plus a row reversal gets it there using only swaps: O(n^2) time, O(1) extra space."
    >
      <View style={styles.boards}>
        <View>
          <Text style={vizStyles.label}>matrix</Text>
          {f.grid.map((row, r) => (
            <View key={r} style={styles.row}>
              {row.map((v, c) => {
                const mark = markAt(r, c);
                return (
                  <View key={c} style={[styles.cell, cellStyle(mark)]}>
                    <Text style={[styles.cellText, textOn(mark) && styles.cellTextOn]}>{v}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>

        <View>
          <Text style={vizStyles.label}>goal</Text>
          {GOAL.map((row, r) => (
            <View key={r} style={styles.goalRow}>
              {row.map((v, c) => {
                const hit = f.grid[r][c] === v;
                return (
                  <View key={c} style={[styles.goalCell, hit && { borderColor: catColors.color }]}>
                    <Text style={[styles.goalText, hit && { color: catColors.dark }]}>{v}</Text>
                  </View>
                );
              })}
            </View>
          ))}
        </View>
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="phase" value={f.phase} color={catColors.dark} />
        <StatBox label="transpose swaps" value={f.swaps} color={catColors.color} />
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  boards: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'flex-start',
    gap: spacing['2xl'],
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  cell: {
    width: CELL,
    height: CELL,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    ...typography.labelLarge,
    color: colors.ink,
  },
  cellTextOn: {
    color: colors.white,
  },
  goalRow: {
    flexDirection: 'row',
    gap: 3,
    marginBottom: 3,
  },
  goalCell: {
    width: GOAL_CELL,
    height: GOAL_CELL,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  goalText: {
    ...typography.labelSmall,
    color: colors.inkLight,
  },
});
