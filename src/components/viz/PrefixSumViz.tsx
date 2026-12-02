// Prefix Sums: build prefix[] cell by cell, then answer one range query with
// a single subtraction, prefix[r + 1] - prefix[l].

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, typography } from '../../theme';
import { VizFrame, useStepper, ArrayCell, StatBox, vizStyles, VizProps } from './shared';

const NUMS = [3, -2, 5, 1, -4, 6];
const QUERY = { l: 1, r: 3 };
const CELL = 34; // 7 prefix cells x (34 + 6 gap) = 280 pt, inside VIZ_CONTENT_WIDTH

interface Frame {
  /** prefix[0..filled-1] are known; the rest show as blanks. */
  filled: number;
  /** nums index just added while building, or null. */
  building: number | null;
  /** Range being queried, once the build is done. */
  query: { l: number; r: number } | null;
  /** Show the two prefix cells used by the query. */
  showLookup: boolean;
  answer: number | null;
  status: string;
}

function buildFrames(): Frame[] {
  const frames: Frame[] = [];
  const prefix = [0];
  frames.push({
    filled: 1,
    building: null,
    query: null,
    showLookup: false,
    answer: null,
    status: 'Press play to build prefix sums. prefix[0] = 0 is the sum of no elements.',
  });
  for (let i = 0; i < NUMS.length; i++) {
    prefix.push(prefix[i] + NUMS[i]);
    const x = NUMS[i];
    const term = x < 0 ? `${prefix[i]} - ${-x}` : `${prefix[i]} + ${x}`;
    frames.push({
      filled: i + 2,
      building: i,
      query: null,
      showLookup: false,
      answer: null,
      status: `prefix[${i + 1}] = prefix[${i}] + nums[${i}] = ${term} = ${prefix[i + 1]}.`,
    });
  }
  const { l, r } = QUERY;
  frames.push({
    filled: prefix.length,
    building: null,
    query: QUERY,
    showLookup: false,
    answer: null,
    status: `Query: the sum of nums[${l}..${r}]. No loop over the range is needed.`,
  });
  const answer = prefix[r + 1] - prefix[l];
  frames.push({
    filled: prefix.length,
    building: null,
    query: QUERY,
    showLookup: true,
    answer,
    status: `prefix[${r + 1}] - prefix[${l}] = ${prefix[r + 1]} - ${prefix[l]} = ${answer}: everything through index ${r}, minus everything before index ${l}.`,
  });
  return frames;
}

const FRAMES = buildFrames();
const PREFIX = NUMS.reduce<number[]>((acc, x) => [...acc, acc[acc.length - 1] + x], [0]);

export default function PrefixSumViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length);
  const f = FRAMES[step];
  const q = f.query;

  const numLit = (idx: number) => idx === f.building || (q !== null && idx >= q.l && idx <= q.r);
  const numPointer = (idx: number) => {
    if (f.building === idx) return 'i';
    if (q && idx === q.l) return 'l';
    if (q && idx === q.r) return 'r';
    return null;
  };

  // While building, the cell just written; during the query, the two cells read.
  const prefixPointer = (idx: number) => {
    if (f.building !== null) return idx === f.building + 1 ? 'i+1' : null;
    if (!f.showLookup || q === null) return null;
    if (idx === q.r + 1) return 'r+1';
    if (idx === q.l) return 'l';
    return null;
  };

  return (
    <VizFrame
      title="Prefix Sums"
      subtitle="Build running totals, then answer a range sum with one subtraction"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="O(n) to build once, then every range sum is O(1): sum(l..r) = prefix[r + 1] - prefix[l]."
    >
      <Text style={vizStyles.label}>nums</Text>
      <View style={vizStyles.arrayRow}>
        {NUMS.map((v, idx) => {
          const label = numPointer(idx);
          return (
            <ArrayCell
              key={idx}
              value={v}
              index={idx}
              size={CELL}
              isHighlighted={numLit(idx)}
              highlightColor={colors.secondary}
              isPointer={label !== null}
              pointerLabel={label ?? undefined}
            />
          );
        })}
      </View>

      <Text style={vizStyles.label}>prefix</Text>
      <View style={vizStyles.arrayRow}>
        {PREFIX.map((v, idx) => {
          const label = prefixPointer(idx);
          return (
            <ArrayCell
              key={idx}
              value={idx < f.filled ? v : ''}
              index={idx}
              size={CELL}
              isHighlighted={label !== null}
              highlightColor={catColors.color}
              isPointer={label !== null}
              pointerLabel={label ?? undefined}
            />
          );
        })}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="query" value={q ? `${q.l}..${q.r}` : '-'} color={colors.secondary} />
        <StatBox label="sum" value={f.answer === null ? '-' : f.answer} color={catColors.color} />
      </View>

      <Text style={styles.legend}>prefix[i] = sum of the first i elements</Text>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  legend: {
    ...typography.labelSmall,
    color: colors.inkLight,
    textAlign: 'center',
    marginBottom: spacing.md,
  },
});
