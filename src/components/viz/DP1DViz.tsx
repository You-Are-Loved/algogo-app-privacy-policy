// House Robber as 1-D dynamic programming. dp[i] is the most cash from
// houses 0..i, filled left to right with dp[i] = max(dp[i-1], dp[i-2] +
// nums[i]). Each frame shows the two cells the new value reads and which
// choice won; the last frame walks back to the houses that were robbed.

import React, { useMemo } from 'react';
import { View, Text } from 'react-native';

import { colors } from '../../theme';
import { VizFrame, useStepper, ArrayCell, StatBox, vizStyles, VizProps } from './shared';

interface DPFrame {
  dp: (number | null)[];
  /** Index being filled, or -1. */
  i: number;
  skip: number | null;
  robBase: number | null;
  rob: number | null;
  winner: 'skip' | 'rob' | null;
  /** Houses in the best plan; only set on the final frame. */
  chosen: number[] | null;
  status: string;
}

const NUMS = [2, 7, 9, 3, 1];

function buildFrames(): DPFrame[] {
  const n = NUMS.length;
  const dp: (number | null)[] = NUMS.map(() => null);
  const at = (k: number) => (k >= 0 ? (dp[k] as number) : 0);
  const frames: DPFrame[] = [
    {
      dp: [...dp],
      i: -1,
      skip: null,
      robBase: null,
      rob: null,
      winner: null,
      chosen: null,
      status: 'Press play to fill dp[i], the most cash from houses 0..i, from left to right.',
    },
  ];

  for (let i = 0; i < n; i++) {
    const skip = at(i - 1);
    const robBase = at(i - 2);
    const rob = robBase + NUMS[i];
    const winner = rob > skip ? 'rob' : 'skip';
    dp[i] = Math.max(skip, rob);
    const skipText = i >= 1 ? `skip keeps dp[${i - 1}] = ${skip}` : 'skip leaves 0';
    const robText = i >= 2 ? `rob gives dp[${i - 2}] + ${NUMS[i]} = ${rob}` : `rob gives 0 + ${NUMS[i]} = ${rob}`;
    frames.push({
      dp: [...dp],
      i,
      skip,
      robBase,
      rob,
      winner,
      chosen: null,
      status: `House ${i}: ${skipText}, ${robText}. ${winner === 'rob' ? 'Rob' : 'Skip'} wins, so dp[${i}] = ${dp[i]}.`,
    });
  }

  // Walk back through the table to recover which houses were robbed.
  const chosen: number[] = [];
  for (let k = n - 1; k >= 0; ) {
    if (dp[k] === at(k - 1)) {
      k -= 1;
    } else {
      chosen.push(k);
      k -= 2;
    }
  }
  chosen.reverse();
  frames.push({
    dp: [...dp],
    i: -1,
    skip: null,
    robBase: null,
    rob: null,
    winner: null,
    chosen,
    status: `The answer is the last cell, dp[${n - 1}] = ${dp[n - 1]}. Walking back through the table gives houses ${chosen.join(', ')}.`,
  });
  return frames;
}

const FRAMES = buildFrames();

export default function DP1DViz({ catColors }: VizProps) {
  const frames = useMemo(() => FRAMES, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length, 1400);
  const f = frames[step];
  const last = NUMS.length - 1;
  const done = f.chosen !== null;

  return (
    <VizFrame
      title="1-D Dynamic Programming"
      subtitle="House Robber: never two neighbors"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="dp[i] = max(dp[i-1], dp[i-2] + nums[i]). Each cell is computed once from two earlier cells: O(n) time, O(1) space with two variables."
    >
      <Text style={vizStyles.label}>Houses (cash)</Text>
      <View style={vizStyles.arrayRow}>
        {NUMS.map((v, k) => {
          const isCurrent = k === f.i;
          const isChosen = done && f.chosen!.includes(k);
          return (
            <ArrayCell
              key={`h${k}`}
              value={v}
              index={k}
              isHighlighted={isCurrent || isChosen}
              highlightColor={isCurrent ? colors.accent : catColors.color}
              isPointer={isCurrent || isChosen}
              pointerLabel={isCurrent ? 'i' : 'rob'}
            />
          );
        })}
      </View>

      <Text style={vizStyles.label}>dp[i]: most cash from houses 0..i</Text>
      <View style={vizStyles.arrayRow}>
        {f.dp.map((v, k) => {
          // The cell being filled and the source that won are filled in;
          // the losing source only gets a grey pointer.
          let color: string | undefined;
          let filled = false;
          let pointer: string | undefined;
          if (done && k === last) {
            color = catColors.color;
            filled = true;
            pointer = 'answer';
          } else if (k === f.i) {
            color = catColors.color;
            filled = true;
            pointer = 'new';
          } else if (f.i >= 1 && k === f.i - 1) {
            filled = f.winner === 'skip';
            color = filled ? colors.secondary : colors.inkLighter;
            pointer = 'skip';
          } else if (f.i >= 2 && k === f.i - 2) {
            filled = f.winner === 'rob';
            color = filled ? catColors.dark : colors.inkLighter;
            pointer = 'rob';
          }
          return (
            <ArrayCell
              key={`d${k}`}
              value={v === null ? '' : v}
              index={k}
              isHighlighted={filled}
              highlightColor={color}
              isPointer={pointer !== undefined}
              pointerLabel={pointer}
            />
          );
        })}
      </View>

      <View style={vizStyles.statsRow}>
        {done ? (
          <>
            <StatBox label="best total" value={f.dp[last] ?? 0} color={catColors.color} />
            <StatBox label="houses robbed" value={f.chosen!.join(', ')} color={catColors.dark} />
          </>
        ) : (
          <>
            <StatBox
              label="skip"
              value={f.skip === null ? '-' : f.skip}
              color={f.winner === 'skip' ? colors.secondary : colors.inkLighter}
            />
            <StatBox
              label="rob"
              value={f.rob === null || f.i < 0 ? '-' : `${f.robBase} + ${NUMS[f.i]} = ${f.rob}`}
              color={f.winner === 'rob' ? catColors.color : colors.inkLighter}
            />
          </>
        )}
      </View>
    </VizFrame>
  );
}
