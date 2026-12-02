// Kruskal's algorithm on a 5-node weighted graph. Edges are taken in weight
// order; each one is kept when it joins two separate groups (union-find) and
// skipped when its ends are already connected, since it would close a loop.
// The run stops after n - 1 kept edges.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Line, Circle, Rect, Text as SvgText } from 'react-native-svg';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, useStepper, StatBox, vizStyles, VizProps } from './shared';

type EdgeState = 'pending' | 'kept' | 'skipped' | 'unused';

interface KruskalFrame {
  states: EdgeState[];
  /** Index of the edge examined in this frame, or -1. */
  current: number;
  groups: number[][];
  total: number;
  kept: number;
  status: string;
}

const N = 5;
const GRAPH_W = 280;
const GRAPH_H = 165;
const R = 15;
const POS = [
  { x: 30, y: 80 },
  { x: 100, y: 22 },
  { x: 112, y: 140 },
  { x: 190, y: 70 },
  { x: 252, y: 140 },
];
/** [u, v, weight], already sorted by weight. */
const EDGES: [number, number, number][] = [
  [0, 1, 1],
  [1, 2, 2],
  [0, 2, 3],
  [2, 3, 4],
  [1, 3, 5],
  [3, 4, 6],
  [2, 4, 7],
];

function buildFrames(): KruskalFrame[] {
  const parent = Array.from({ length: N }, (_, i) => i);
  const find = (x: number): number => {
    while (parent[x] !== x) {
      parent[x] = parent[parent[x]];
      x = parent[x];
    }
    return x;
  };
  const groups = () => {
    const byRoot = new Map<number, number[]>();
    for (let i = 0; i < N; i++) {
      const r = find(i);
      byRoot.set(r, [...(byRoot.get(r) ?? []), i]);
    }
    return [...byRoot.values()].sort((a, b) => a[0] - b[0]);
  };

  const states: EdgeState[] = EDGES.map(() => 'pending');
  let total = 0;
  let kept = 0;
  const frames: KruskalFrame[] = [
    {
      states: [...states],
      current: -1,
      groups: groups(),
      total,
      kept,
      status: 'Press play to take the edges from cheapest to most expensive.',
    },
  ];

  for (let i = 0; i < EDGES.length && kept < N - 1; i++) {
    const [u, v, w] = EDGES[i];
    const ru = find(u);
    const rv = find(v);
    let status: string;
    if (ru === rv) {
      states[i] = 'skipped';
      status = `Edge ${u}-${v} (${w}): ${u} and ${v} are already in one group, so it would close a loop. Skip it.`;
    } else {
      parent[ru] = rv;
      total += w;
      kept += 1;
      states[i] = 'kept';
      status =
        kept === N - 1
          ? `Edge ${u}-${v} (${w}): keep it. That is ${kept} = n - 1 edges, so the tree is complete.`
          : `Edge ${u}-${v} (${w}): ${u} and ${v} are in different groups. Keep it and merge the groups.`;
    }
    frames.push({ states: [...states], current: i, groups: groups(), total, kept, status });
  }

  const unchecked = EDGES.filter((_, i) => states[i] === 'pending').map(([u, v]) => `${u}-${v}`);
  const finalStates = states.map((s) => (s === 'pending' ? 'unused' : s));
  frames.push({
    states: finalStates,
    current: -1,
    groups: groups(),
    total,
    kept,
    status:
      `Done: ${kept} edges join all ${N} nodes for a total of ${total}.` +
      (unchecked.length ? ` Edge ${unchecked.join(', ')} is never checked.` : ''),
  });
  return frames;
}

const FRAMES = buildFrames();

export default function KruskalViz({ catColors }: VizProps) {
  const frames = useMemo(() => FRAMES, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length, 1300);
  const f = frames[step];

  const inBigGroup = new Set(f.groups.filter((g) => g.length > 1).flat());

  const edgeStroke = (i: number) => {
    const s = f.states[i];
    if (s === 'kept') return { color: catColors.color, width: i === f.current ? 5 : 4, dash: undefined, opacity: 1 };
    if (s === 'skipped')
      return { color: colors.error, width: 2.5, dash: '5,4', opacity: i === f.current ? 1 : 0.55 };
    if (s === 'unused') return { color: colors.border, width: 2, dash: '2,4', opacity: 1 };
    return { color: colors.borderDark, width: 2, dash: undefined, opacity: 1 };
  };

  const verdict = (i: number) => {
    const s = f.states[i];
    if (s === 'kept') return { text: 'kept', color: catColors.color };
    if (s === 'skipped') return { text: 'skipped: loop', color: colors.error };
    if (s === 'unused') return { text: 'not needed', color: colors.inkLighter };
    return { text: '', color: colors.inkLight };
  };

  return (
    <VizFrame
      title="Kruskal's Algorithm"
      subtitle="Cheapest edges first, no loops"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Sort edges by weight and keep each one that joins two separate groups. Stop at n - 1 edges. O(E log E)."
    >
      <View style={styles.graphBox}>
        <Svg width={GRAPH_W} height={GRAPH_H}>
          {EDGES.map(([u, v], i) => {
            const st = edgeStroke(i);
            return (
              <Line
                key={`e${i}`}
                x1={POS[u].x}
                y1={POS[u].y}
                x2={POS[v].x}
                y2={POS[v].y}
                stroke={st.color}
                strokeWidth={st.width}
                strokeDasharray={st.dash}
                strokeOpacity={st.opacity}
                strokeLinecap="round"
              />
            );
          })}
          {EDGES.map(([u, v, w], i) => {
            const mx = (POS[u].x + POS[v].x) / 2;
            const my = (POS[u].y + POS[v].y) / 2;
            const active = i === f.current;
            return (
              <React.Fragment key={`w${i}`}>
                <Rect
                  x={mx - 9}
                  y={my - 8}
                  width={18}
                  height={16}
                  rx={4}
                  fill={active ? colors.ink : colors.card}
                  stroke={colors.border}
                  strokeWidth={1}
                />
                <SvgText
                  x={mx}
                  y={my + 4}
                  fontSize={11}
                  fontWeight="bold"
                  fill={active ? colors.white : colors.ink}
                  textAnchor="middle"
                >
                  {w}
                </SvgText>
              </React.Fragment>
            );
          })}
          {POS.map((p, i) => {
            const filled = inBigGroup.has(i);
            return (
              <React.Fragment key={`n${i}`}>
                <Circle
                  cx={p.x}
                  cy={p.y}
                  r={R}
                  fill={filled ? catColors.color : colors.card}
                  stroke={filled ? catColors.dark : colors.borderDark}
                  strokeWidth={2}
                />
                <SvgText
                  x={p.x}
                  y={p.y + 5}
                  fontSize={14}
                  fontWeight="bold"
                  fill={filled ? colors.white : colors.ink}
                  textAnchor="middle"
                >
                  {i}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <Text style={vizStyles.label}>Groups</Text>
      <View style={styles.groupRow}>
        {f.groups.map((g) => (
          <View
            key={g.join('-')}
            style={[
              styles.groupChip,
              g.length > 1 && { borderColor: catColors.color, backgroundColor: `${catColors.color}15` },
            ]}
          >
            <Text style={[styles.groupText, g.length > 1 && { color: catColors.dark }]}>{`{${g.join(' ')}}`}</Text>
          </View>
        ))}
      </View>

      <Text style={vizStyles.label}>Edges sorted by weight</Text>
      <View style={styles.edgeList}>
        {EDGES.map(([u, v, w], i) => {
          const vd = verdict(i);
          const active = i === f.current;
          return (
            <View
              key={`r${i}`}
              style={[
                styles.edgeRow,
                active && { backgroundColor: `${catColors.color}15`, borderColor: catColors.color },
              ]}
            >
              <View style={[styles.weightBox, active && { backgroundColor: colors.ink, borderColor: colors.ink }]}>
                <Text style={[styles.weightText, active && { color: colors.white }]}>{w}</Text>
              </View>
              <Text style={styles.edgeText}>{`${u} - ${v}`}</Text>
              <Text style={[styles.verdictText, { color: vd.color }]}>{vd.text}</Text>
            </View>
          );
        })}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="edges kept" value={`${f.kept} / ${N - 1}`} color={catColors.color} />
        <StatBox label="total cost" value={f.total} color={catColors.dark} />
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  graphBox: {
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  groupRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    marginBottom: spacing.md,
  },
  groupChip: {
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    backgroundColor: colors.card,
  },
  groupText: {
    ...typography.labelSmall,
    color: colors.ink,
  },
  edgeList: {
    marginBottom: spacing.lg,
    gap: 3,
  },
  edgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 26,
    paddingHorizontal: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.card,
  },
  weightBox: {
    width: 22,
    height: 18,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  weightText: {
    ...typography.labelSmall,
    color: colors.ink,
    fontWeight: '700',
  },
  edgeText: {
    ...typography.labelMedium,
    color: colors.ink,
    width: 56,
  },
  verdictText: {
    ...typography.labelSmall,
    flex: 1,
    textAlign: 'right',
    fontWeight: '600',
  },
});
