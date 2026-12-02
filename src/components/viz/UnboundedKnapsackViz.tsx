// Unbounded knapsack: Coin Change (fewest coins) with coins [1, 3, 4] and
// amount 6. The table dp[0..6] fills left to right; each frame tries every
// coin as the last one and keeps the best, ending at dp[6] = 2 (3 + 3) where
// greedy would pay 4 + 1 + 1.

import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, VizProps, useStepper, ArrayCell, StatBox, vizStyles } from './shared';

const COINS = [1, 3, 4];
const AMOUNT = 6;

/** One line of the candidates box: a coin tried this frame, or the final comparison. */
type Line = { key: string; text: string; tone: 'best' | 'plain' | 'muted' | 'bad' };

type Frame = {
  dp: number[];
  /** Amount being filled this frame. */
  cur: number | null;
  /** Cell the best coin reads from: cur - bestCoin. */
  src: number | null;
  bestCoin: number | null;
  lines: Line[];
  /** Coins of the best solution for cur, largest first. */
  combo: string;
  final: boolean;
  status: string;
};

const show = (x: number) => (x === Infinity ? '∞' : String(x));

function comboFor(a: number, choice: number[]): string {
  const parts: number[] = [];
  let x = a;
  while (x > 0 && choice[x] > 0) {
    parts.push(choice[x]);
    x -= choice[x];
  }
  return parts.sort((p, q) => q - p).join(' + ');
}

function greedy(amount: number): number[] {
  const sorted = [...COINS].sort((p, q) => q - p);
  const used: number[] = [];
  let left = amount;
  for (const c of sorted) {
    while (c <= left) {
      used.push(c);
      left -= c;
    }
  }
  return used;
}

function buildFrames(): Frame[] {
  const dp: number[] = [0, ...Array(AMOUNT).fill(Infinity)];
  const choice: number[] = Array(AMOUNT + 1).fill(0);
  const frames: Frame[] = [
    {
      dp: [...dp],
      cur: null,
      src: null,
      bestCoin: null,
      lines: [],
      combo: '',
      final: false,
      status: 'Press play to fill dp[a], the fewest coins that make a, for every a from 0 up to 6.',
    },
  ];

  for (let a = 1; a <= AMOUNT; a++) {
    const tried: { coin: number; val: number | null }[] = [];
    for (const c of COINS) {
      if (c > a) {
        tried.push({ coin: c, val: null });
        continue;
      }
      const val = dp[a - c] + 1;
      tried.push({ coin: c, val });
      if (val < dp[a]) {
        dp[a] = val;
        choice[a] = c;
      }
    }
    const best = choice[a];
    const lines: Line[] = tried.map(({ coin, val }) => ({
      key: `c${coin}`,
      tone: val === null ? 'muted' : val === dp[a] ? 'best' : 'plain',
      text: val === null ? `coin ${coin}: too big` : `coin ${coin}: dp[${a - coin}] + 1 = ${show(val)}`,
    }));
    const fits = tried.filter((t) => t.val !== null).length;
    const ties = tried.filter((t) => t.val === dp[a]).map((t) => t.coin);
    const why =
      fits === 1
        ? `Only coin ${best} fits`
        : ties.length > 1
          ? `Coins ${ties.join(' and ')} tie as the last coin`
          : `Of ${fits} coins that fit, coin ${best} is best as the last one`;
    frames.push({
      dp: [...dp],
      cur: a,
      src: a - best,
      bestCoin: best,
      lines,
      combo: comboFor(a, choice),
      final: false,
      status: `${why}: dp[${a}] = dp[${a - best}] + 1 = ${dp[a]}.`,
    });
  }

  const g = greedy(AMOUNT);
  frames.push({
    dp: [...dp],
    cur: AMOUNT,
    src: null,
    bestCoin: null,
    lines: [
      { key: 'dp', tone: 'best', text: `DP: ${comboFor(AMOUNT, choice)}, ${dp[AMOUNT]} coins` },
      { key: 'greedy', tone: 'bad', text: `Greedy: ${g.join(' + ')}, ${g.length} coins` },
    ],
    combo: comboFor(AMOUNT, choice),
    final: true,
    status: `Done: dp[6] = ${dp[AMOUNT]} using ${comboFor(AMOUNT, choice)}. Greedy grabs 4 first and needs ${g.join(' + ')}, ${g.length} coins.`,
  });
  return frames;
}

const FRAMES = buildFrames();

export default function UnboundedKnapsackViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length, 1100);
  const f = FRAMES[step];

  return (
    <VizFrame
      title="Coin Change"
      subtitle="Fewest coins for 6 with coins 1, 3, 4"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="dp[a] = min over coins c of dp[a - c] + 1. Filling upward lets a coin be reused."
    >
      <Text style={vizStyles.label}>Coins (unlimited)</Text>
      <View style={styles.coinRow}>
        {COINS.map((c) => {
          const on = f.bestCoin === c;
          return (
            <View
              key={c}
              style={[
                styles.coin,
                { borderColor: on ? catColors.color : colors.border },
                on && { backgroundColor: catColors.color },
              ]}
            >
              <Text style={[styles.coinText, on && { color: colors.white }]}>{c}</Text>
            </View>
          );
        })}
      </View>

      <Text style={vizStyles.label}>dp[a] = fewest coins for a</Text>
      <View style={vizStyles.arrayRow}>
        {f.dp.map((v, i) => {
          const isCur = f.cur === i;
          const isSrc = f.src === i;
          return (
            <ArrayCell
              key={i}
              value={show(v)}
              index={i}
              size={34}
              isHighlighted={isCur || isSrc}
              highlightColor={isCur ? catColors.color : colors.secondary}
              isPointer={isCur || isSrc}
              pointerLabel={isCur ? 'a' : `a-${f.bestCoin}`}
            />
          );
        })}
      </View>

      <View style={styles.candBox}>
        {f.lines.length === 0 ? (
          <Text style={vizStyles.emptyText}>dp[0] = 0, every other cell starts at ∞</Text>
        ) : (
          f.lines.map((l) => (
            <Text
              key={l.key}
              style={[
                styles.candText,
                l.tone === 'best' && { color: catColors.dark, fontWeight: '700' },
                l.tone === 'muted' && { color: colors.inkLighter },
                l.tone === 'bad' && { color: colors.error, fontWeight: '700' },
              ]}
            >
              {l.text}
            </Text>
          ))
        )}
      </View>
      <View style={vizStyles.statsRow}>
        <StatBox label={f.final ? 'Best for 6' : 'Best for a'} value={f.cur === null ? '-' : f.combo} color={catColors.color} />
        <StatBox label="dp[6]" value={show(f.dp[AMOUNT])} color={colors.secondary} />
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  coinRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  coin: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  coinText: {
    ...typography.labelMedium,
    color: colors.ink,
    fontWeight: '700',
  },
  candBox: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    backgroundColor: colors.background,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.md,
    minHeight: 72,
    justifyContent: 'center',
  },
  candText: {
    ...typography.bodySmall,
    color: colors.ink,
    textAlign: 'center',
  },
});
