// Greedy: Jump Game with a single running value, the farthest reachable index.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors } from '../../theme';
import { ArrayCell, StatBox, VizFrame, VizProps, useStepper, vizStyles } from './shared';

const RUNS: number[][] = [
  [1, 2, 0, 3, 0, 2],
  [3, 2, 1, 0, 4, 1],
];

type Frame = {
  run: number;
  /** Index being scanned, or null before the scan starts. */
  i: number | null;
  farthest: number;
  reach: number | null;
  outcome: 'scanning' | 'reachable' | 'stuck';
  status: string;
};

function buildFrames(): Frame[] {
  const frames: Frame[] = [];
  RUNS.forEach((nums, run) => {
    const last = nums.length - 1;
    const intro =
      run === 0
        ? 'Press play. Index 0 is where we start, so farthest begins at 0.'
        : `New array [${nums.join(', ')}]. Start over with farthest = 0.`;
    frames.push({ run, i: null, farthest: 0, reach: null, outcome: 'scanning', status: intro });

    let farthest = 0;
    for (let i = 0; i < nums.length; i++) {
      if (i > farthest) {
        frames.push({
          run,
          i,
          farthest,
          reach: null,
          outcome: 'stuck',
          status: `i = ${i} is past farthest = ${farthest}. No jump lands here, so the last index is unreachable: false.`,
        });
        return;
      }
      const reach = i + nums[i];
      const before = farthest;
      farthest = Math.max(farthest, reach);
      let status =
        reach > before
          ? `i = ${i}: ${i} + ${nums[i]} = ${reach}, so farthest grows to ${farthest}.`
          : `i = ${i}: ${i} + ${nums[i]} = ${reach} does not beat farthest = ${farthest}.`;
      if (farthest >= last) {
        status += ` That covers the last index ${last}: true.`;
        frames.push({ run, i, farthest, reach, outcome: 'reachable', status });
        return;
      }
      frames.push({ run, i, farthest, reach, outcome: 'scanning', status });
    }
  });
  return frames;
}

export default function GreedyViz({ catColors }: VizProps) {
  const frames = useMemo(buildFrames, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length);
  const f = frames[step];
  const nums = RUNS[f.run];

  const fillFor = (idx: number): string | undefined => {
    if (idx === f.i) return f.outcome === 'stuck' ? colors.error : colors.accent;
    if (idx <= f.farthest) return catColors.color;
    return undefined;
  };

  const resultText = f.outcome === 'reachable' ? 'true' : f.outcome === 'stuck' ? 'false' : '...';
  const resultColor =
    f.outcome === 'reachable' ? colors.primary : f.outcome === 'stuck' ? colors.error : colors.inkLight;

  return (
    <VizFrame
      title="Greedy"
      subtitle="Jump Game: can you reach the last index?"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Every index up to farthest is reachable, so one number stands for every path. One pass, O(n) time, O(1) space."
    >
      <Text style={[vizStyles.label, styles.center]}>
        Array {f.run + 1} of {RUNS.length}: shaded cells are reachable
      </Text>
      <View style={vizStyles.arrayRow}>
        {nums.map((v, idx) => {
          const fill = fillFor(idx);
          return (
            <ArrayCell
              key={`${f.run}-${idx}`}
              value={v}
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

      <View style={vizStyles.statsRow}>
        <StatBox label="i + nums[i]" value={f.reach ?? '-'} color={colors.accent} />
        <StatBox label="farthest" value={f.farthest} color={catColors.dark} />
        <StatBox label="result" value={resultText} color={resultColor} />
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  center: {
    textAlign: 'center',
  },
});
