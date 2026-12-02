// Arrays & Hashing: one-pass Two Sum with a value -> index map.
//
// Each element first asks the map for its partner (target - x), and only then
// is stored, so the map always holds the elements to its left.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, useStepper, ArrayCell, StatBox, vizStyles, VizProps } from './shared';

const NUMS = [6, 1, 9, 4, 3, 5];
const TARGET = 8;
const CELL = 40; // 6 cells x (40 + 6 gap) = 276 pt, inside VIZ_CONTENT_WIDTH

type Phase = 'idle' | 'lookup' | 'store' | 'found';

interface Frame {
  /** Index being processed, or null before the scan. */
  i: number | null;
  /** Map entries [value, index] in insertion order. */
  entries: [number, number][];
  need: number | null;
  phase: Phase;
  /** Value whose map entry was just stored or matched. */
  touched: number | null;
  answer: [number, number] | null;
  status: string;
}

function buildFrames(): Frame[] {
  const frames: Frame[] = [];
  const seen = new Map<number, number>();
  const snapshot = (): [number, number][] => Array.from(seen.entries());

  frames.push({
    i: null,
    entries: [],
    need: null,
    phase: 'idle',
    touched: null,
    answer: null,
    status: `Press play to find two values that add up to ${TARGET}.`,
  });

  for (let i = 0; i < NUMS.length; i++) {
    const x = NUMS[i];
    const need = TARGET - x;
    const j = seen.get(need);
    if (j !== undefined) {
      frames.push({
        i,
        entries: snapshot(),
        need,
        phase: 'found',
        touched: need,
        answer: [j, i],
        status: `${x} needs ${need}, and ${need} is in the map at index ${j}. Answer: [${j}, ${i}].`,
      });
      return frames;
    }
    frames.push({
      i,
      entries: snapshot(),
      need,
      phase: 'lookup',
      touched: null,
      answer: null,
      status:
        need === x
          ? `${x} needs ${TARGET} - ${x} = ${need}. No ${need} in the map yet: this one is stored only after the check.`
          : `${x} needs ${TARGET} - ${x} = ${need}. ${need} is not in the map.`,
    });
    seen.set(x, i);
    frames.push({
      i,
      entries: snapshot(),
      need,
      phase: 'store',
      touched: x,
      answer: null,
      status: `Store ${x} → ${i} so a later value can find it.`,
    });
  }
  return frames;
}

const FRAMES = buildFrames();

export default function HashingViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length);
  const f = FRAMES[step];

  const cellColor = (idx: number) => {
    if (f.answer && f.answer.includes(idx)) return catColors.color;
    return colors.accent;
  };
  const isLit = (idx: number) => idx === f.i || (f.answer !== null && f.answer.includes(idx));

  return (
    <VizFrame
      title="Two Sum with a Hash Map"
      subtitle={`nums = [${NUMS.join(', ')}], target = ${TARGET}`}
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Each value asks the map for its partner in O(1), so one pass finds the pair: O(n) time, O(n) space."
    >
      <View style={vizStyles.arrayRow}>
        {NUMS.map((v, idx) => {
          const isPair = f.phase === 'found' && f.answer !== null && f.answer[0] === idx;
          return (
            <ArrayCell
              key={idx}
              value={v}
              index={idx}
              size={CELL}
              isHighlighted={isLit(idx)}
              highlightColor={cellColor(idx)}
              isPointer={idx === f.i || isPair}
              pointerLabel={isPair ? 'pair' : 'i'}
            />
          );
        })}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="x" value={f.i === null ? '-' : NUMS[f.i]} color={colors.accent} />
        <StatBox label="need" value={f.need === null ? '-' : f.need} color={catColors.color} />
        <StatBox
          label="answer"
          value={f.answer ? `[${f.answer[0]}, ${f.answer[1]}]` : '-'}
          color={colors.primary}
        />
      </View>

      <View style={styles.mapBox}>
        <Text style={vizStyles.label}>Map (value → index)</Text>
        <View style={styles.mapRow}>
          {f.entries.length === 0 ? (
            <Text style={vizStyles.emptyText}>empty</Text>
          ) : (
            f.entries.map(([value, index]) => {
              const on = value === f.touched;
              return (
                <View
                  key={value}
                  style={[
                    styles.entry,
                    on && { backgroundColor: catColors.color, borderColor: catColors.color },
                  ]}
                >
                  <Text style={[styles.entryText, on && styles.entryTextOn]}>
                    {value} → {index}
                  </Text>
                </View>
              );
            })
          )}
        </View>
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  mapBox: {
    marginBottom: spacing.lg,
  },
  mapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    minHeight: 32,
    alignItems: 'center',
  },
  entry: {
    height: 32,
    paddingHorizontal: spacing.sm,
    borderRadius: borderRadius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  entryText: {
    ...typography.labelMedium,
    color: colors.ink,
  },
  entryTextOn: {
    color: colors.white,
  },
});
