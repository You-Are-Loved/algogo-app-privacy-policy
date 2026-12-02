// Longest common subsequence: fill the table for "ACE" (rows) and "ABCE"
// (columns) one cell at a time. A match takes the diagonal + 1; a mismatch
// takes max(top, left). The last frame walks back from the corner and reads
// off the subsequence.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, VizProps, useStepper, StatBox, vizStyles } from './shared';

const A = 'ACE';
const B = 'ABCE';
const CELL = 32;
const HEAD = 26;

type Cell = [number, number];

type Frame = {
  /** (m + 1) x (n + 1); null = not filled yet. */
  table: (number | null)[][];
  cur: Cell | null;
  /** Cells the current one was computed from. */
  reads: Cell[];
  match: boolean | null;
  /** Walk-back cells, shown on the last frame. */
  path: Cell[];
  compare: string;
  lcs: string;
  status: string;
};

function buildFrames(): Frame[] {
  const m = A.length;
  const n = B.length;
  const dp: number[][] = Array.from({ length: m + 1 }, () => Array(n + 1).fill(0));
  const shown: (number | null)[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 || j === 0 ? 0 : null)),
  );
  const snap = () => shown.map((r) => [...r]);

  const frames: Frame[] = [
    {
      table: snap(),
      cur: null,
      reads: [],
      match: null,
      path: [],
      compare: '-',
      lcs: '-',
      status: `Press play to fill dp[i][j], the LCS length of the first i letters of ${A} and the first j of ${B}.`,
    },
  ];

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      const x = A[i - 1];
      const y = B[j - 1];
      let status: string;
      let reads: Cell[];
      if (x === y) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
        reads = [[i - 1, j - 1]];
        status = `${x} = ${y}: take the diagonal ${dp[i - 1][j - 1]} + 1 = ${dp[i][j]}.`;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        reads = [
          [i - 1, j],
          [i, j - 1],
        ];
        status = `${x} ≠ ${y}: max(top ${dp[i - 1][j]}, left ${dp[i][j - 1]}) = ${dp[i][j]}.`;
      }
      shown[i][j] = dp[i][j];
      frames.push({
        table: snap(),
        cur: [i, j],
        reads,
        match: x === y,
        path: [],
        compare: `${x} ${x === y ? '=' : '≠'} ${y}`,
        lcs: String(dp[i][j]),
        status,
      });
    }
  }

  // Walk back from the corner, as in the article's lcs_string.
  const path: Cell[] = [];
  const out: string[] = [];
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    path.push([i, j]);
    if (A[i - 1] === B[j - 1]) {
      out.push(A[i - 1]);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  path.push([i, j]);
  const word = out.reverse().join('');
  frames.push({
    table: snap(),
    cur: null,
    reads: [],
    match: null,
    path,
    compare: '-',
    lcs: `"${word}"`,
    status: `Walk back from the corner: a match steps diagonally, otherwise step to the larger neighbor. The matches spell "${word}", length ${dp[m][n]}.`,
  });
  return frames;
}

const FRAMES = buildFrames();

const has = (list: Cell[], i: number, j: number) => list.some(([r, c]) => r === i && c === j);

export default function LCSViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length, 1000);
  const f = FRAMES[step];
  const done = f.path.length > 0;

  const cellStyle = (i: number, j: number, v: number | null) => {
    const isCur = !!f.cur && f.cur[0] === i && f.cur[1] === j;
    const onPath = has(f.path, i, j);
    const isMatchCell = i > 0 && j > 0 && A[i - 1] === B[j - 1] && v !== null;
    if (isCur) return { bg: catColors.color, fg: colors.white, border: catColors.color };
    if (onPath && isMatchCell) return { bg: catColors.color, fg: colors.white, border: catColors.color };
    if (onPath) return { bg: `${catColors.color}30`, fg: colors.ink, border: catColors.color };
    if (has(f.reads, i, j)) {
      const c = f.match ? colors.primary : colors.secondary;
      return { bg: `${c}30`, fg: colors.ink, border: c };
    }
    if (isMatchCell && !done) return { bg: `${catColors.color}18`, fg: catColors.dark, border: colors.border };
    return { bg: v === null ? colors.card : colors.background, fg: colors.ink, border: colors.border };
  };

  const headColor = (isRow: boolean, idx: number) => {
    if (!f.cur) return colors.inkLight;
    const on = isRow ? f.cur[0] === idx : f.cur[1] === idx;
    if (!on) return colors.inkLight;
    return f.match ? colors.primary : catColors.dark;
  };

  return (
    <VizFrame
      title="Longest Common Subsequence"
      subtitle={`"${A}" (rows) vs "${B}" (columns)`}
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Match: diagonal + 1. Mismatch: max(top, left). The corner holds the answer."
    >
      <View style={styles.table}>
        <View style={styles.row}>
          <View style={styles.corner} />
          {['', ...B.split('')].map((ch, j) => (
            <View key={j} style={styles.colHead}>
              <Text style={[styles.headText, { color: headColor(false, j) }]}>{ch || '∅'}</Text>
            </View>
          ))}
        </View>
        {f.table.map((row, i) => (
          <View key={i} style={styles.row}>
            <View style={styles.rowHead}>
              <Text style={[styles.headText, { color: headColor(true, i) }]}>{i === 0 ? '∅' : A[i - 1]}</Text>
            </View>
            {row.map((v, j) => {
              const s = cellStyle(i, j, v);
              return (
                <View key={j} style={[styles.cell, { backgroundColor: s.bg, borderColor: s.border }]}>
                  <Text style={[styles.cellText, { color: s.fg }]}>{v === null ? '' : v}</Text>
                </View>
              );
            })}
          </View>
        ))}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="Compare" value={f.compare} color={f.match ? colors.primary : catColors.color} />
        <StatBox label={done ? 'LCS' : 'Cell value'} value={f.lcs} color={catColors.color} />
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  table: {
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  corner: {
    width: HEAD,
    height: HEAD,
  },
  colHead: {
    width: CELL + 2,
    height: HEAD,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowHead: {
    width: HEAD,
    height: CELL + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headText: {
    ...typography.labelMedium,
    fontWeight: '700',
  },
  cell: {
    width: CELL,
    height: CELL,
    margin: 1,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cellText: {
    ...typography.labelMedium,
    fontWeight: '600',
  },
});
