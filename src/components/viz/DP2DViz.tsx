// Unique Paths on a 3 x 4 grid as 2-D dynamic programming. dp[r][c] is the
// number of right/down paths from the top-left cell to (r, c). The top row and
// left column are 1; every other cell is filled row by row from the cell above
// and the cell to its left. The bottom-right cell is the answer.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, useStepper, StatBox, vizStyles, VizProps } from './shared';

interface GridFrame {
  dp: (number | null)[][];
  /** Cell being computed, or null. */
  cur: [number, number] | null;
  above: [number, number] | null;
  left: [number, number] | null;
  /** Cells that were just set as base cases. */
  base: boolean;
  done: boolean;
  status: string;
}

const ROWS = 3;
const COLS = 4;
const CELL = 50;

function buildFrames(): GridFrame[] {
  const dp: (number | null)[][] = Array.from({ length: ROWS }, () => new Array<number | null>(COLS).fill(null));
  const snap = () => dp.map((row) => [...row]);
  const frames: GridFrame[] = [
    {
      dp: snap(),
      cur: null,
      above: null,
      left: null,
      base: false,
      done: false,
      status: 'Press play to count the right-or-down paths to every cell, row by row.',
    },
  ];

  for (let c = 0; c < COLS; c++) dp[0][c] = 1;
  for (let r = 0; r < ROWS; r++) dp[r][0] = 1;
  frames.push({
    dp: snap(),
    cur: null,
    above: null,
    left: null,
    base: true,
    done: false,
    status: 'Base cases: each cell in the top row or left column is reached by one straight path, so it holds 1.',
  });

  for (let r = 1; r < ROWS; r++) {
    for (let c = 1; c < COLS; c++) {
      const up = dp[r - 1][c] as number;
      const lf = dp[r][c - 1] as number;
      dp[r][c] = up + lf;
      const sum = `dp[${r}][${c}] = above ${up} + left ${lf} = ${up + lf}.`;
      let note = '';
      if (r === 1 && c === 1) note = ' The last move came from one of these two cells, and row-major order has filled both.';
      else if (c === 1) note = ` Row ${r} starts; the cell above comes from the row just finished.`;
      frames.push({
        dp: snap(),
        cur: [r, c],
        above: [r - 1, c],
        left: [r, c - 1],
        base: false,
        done: false,
        status: sum + note,
      });
    }
  }

  frames.push({
    dp: snap(),
    cur: [ROWS - 1, COLS - 1],
    above: null,
    left: null,
    base: false,
    done: true,
    status: `The answer is the bottom-right cell: ${dp[ROWS - 1][COLS - 1]} paths. Each of the ${ROWS * COLS} cells was computed once.`,
  });
  return frames;
}

const FRAMES = buildFrames();

const same = (a: [number, number] | null, r: number, c: number) => a !== null && a[0] === r && a[1] === c;

export default function DP2DViz({ catColors }: VizProps) {
  const frames = useMemo(() => FRAMES, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length, 1300);
  const f = frames[step];

  const aboveVal = f.above ? f.dp[f.above[0]][f.above[1]] : null;
  const leftVal = f.left ? f.dp[f.left[0]][f.left[1]] : null;

  return (
    <VizFrame
      title="2-D Dynamic Programming"
      subtitle="Unique Paths: move only right or down"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="dp[r][c] = dp[r-1][c] + dp[r][c-1]. Row-major order has both inputs ready. O(rows * cols) time, and one row of space is enough."
    >
      <View style={styles.table}>
        <View style={styles.row}>
          <View style={styles.headCorner} />
          {Array.from({ length: COLS }, (_, c) => (
            <View key={`h${c}`} style={styles.headCell}>
              <Text style={styles.headText}>{`c${c}`}</Text>
            </View>
          ))}
        </View>
        {f.dp.map((row, r) => (
          <View key={`r${r}`} style={styles.row}>
            <View style={styles.headSide}>
              <Text style={styles.headText}>{`r${r}`}</Text>
            </View>
            {row.map((v, c) => {
              const isCur = same(f.cur, r, c);
              const isAbove = same(f.above, r, c);
              const isLeft = same(f.left, r, c);
              const isBase = f.base && (r === 0 || c === 0);
              let bg: string = colors.background;
              let border: string = colors.border;
              let textColor: string = colors.ink;
              if (isCur) {
                bg = catColors.color;
                border = catColors.dark;
                textColor = colors.white;
              } else if (isAbove) {
                bg = `${colors.secondary}25`;
                border = colors.secondary;
              } else if (isLeft) {
                bg = `${colors.accent}25`;
                border = colors.accent;
              } else if (isBase) {
                bg = `${catColors.color}30`;
                border = catColors.color;
              } else if (v !== null) {
                bg = colors.card;
              }
              const corner = r === 0 && c === 0 ? 'start' : r === ROWS - 1 && c === COLS - 1 ? 'goal' : '';
              return (
                <View key={`c${r}-${c}`} style={[styles.cell, { backgroundColor: bg, borderColor: border }]}>
                  <Text style={[styles.cellText, { color: textColor }]}>{v === null ? '' : v}</Text>
                  {corner ? (
                    <Text style={[styles.cornerText, { color: isCur ? colors.white : colors.inkLighter }]}>{corner}</Text>
                  ) : null}
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={styles.legend}>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: `${colors.secondary}25`, borderColor: colors.secondary }]} />
          <Text style={styles.legendText}>above</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: `${colors.accent}25`, borderColor: colors.accent }]} />
          <Text style={styles.legendText}>left</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.swatch, { backgroundColor: catColors.color, borderColor: catColors.dark }]} />
          <Text style={styles.legendText}>{f.done ? 'answer' : 'new'}</Text>
        </View>
      </View>

      <View style={vizStyles.statsRow}>
        {f.done ? (
          <>
            <StatBox label="paths to goal" value={f.dp[ROWS - 1][COLS - 1] ?? 0} color={catColors.color} />
            <StatBox label="cells computed" value={ROWS * COLS} color={catColors.dark} />
          </>
        ) : (
          <>
            <StatBox label="from above" value={aboveVal ?? '-'} color={colors.secondary} />
            <StatBox label="from left" value={leftVal ?? '-'} color={colors.accent} />
          </>
        )}
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  table: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headCorner: {
    width: 28,
    height: 22,
  },
  headCell: {
    width: CELL + 4,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headSide: {
    width: 28,
    height: CELL + 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: {
    ...typography.labelSmall,
    color: colors.inkLight,
  },
  cell: {
    width: CELL,
    height: CELL,
    margin: 2,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    ...typography.labelLarge,
    fontWeight: '700',
  },
  cornerText: {
    position: 'absolute',
    bottom: 2,
    fontSize: 9,
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.lg,
    marginBottom: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  swatch: {
    width: 14,
    height: 14,
    borderRadius: 4,
    borderWidth: 2,
  },
  legendText: {
    ...typography.labelSmall,
    color: colors.inkLight,
  },
});
