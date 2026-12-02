// Dijkstra from node 0 on a small undirected weighted graph. Each frame pops
// the smallest (distance, node) pair from the heap, skips it if it is stale,
// otherwise settles the node and relaxes its edges. Frames come from actually
// running the algorithm on the fixed graph below.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Line, Circle, Rect, Text as SvgText } from 'react-native-svg';

import { colors, spacing, borderRadius, typography } from '../../theme';
import { VizFrame, VizProps, StatBox, useStepper, vizStyles } from './shared';

type Entry = [number, number]; // [distance, node]

interface Frame {
  dist: number[];
  settled: boolean[];
  parent: (number | null)[];
  heap: Entry[];
  popped: Entry | null;
  stale: boolean;
  /** Nodes whose distance changed in this frame. */
  improved: number[];
  /** Edges relaxed in this frame, as "a-b" with a < b. */
  relaxing: string[];
  status: string;
}

const N = 5;
const EDGES: [number, number, number][] = [
  [0, 1, 4],
  [0, 2, 1],
  [1, 2, 2],
  [1, 3, 1],
  [2, 3, 5],
  [3, 4, 3],
];
const POS: { x: number; y: number }[] = [
  { x: 28, y: 86 },
  { x: 118, y: 30 },
  { x: 118, y: 142 },
  { x: 206, y: 30 },
  { x: 252, y: 142 },
];
const BOX_W = 280;
const BOX_H = 172;
const R = 15;
const CELL_W = 44;
const LABEL_W = 40;

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
const fmt = (d: number) => (d === Infinity ? '∞' : String(d));
const byDistance = (a: Entry, b: Entry) => a[0] - b[0] || a[1] - b[1];

function buildFrames(): Frame[] {
  const adj: [number, number][][] = Array.from({ length: N }, () => []);
  for (const [a, b, w] of EDGES) {
    adj[a].push([b, w]);
    adj[b].push([a, w]);
  }
  const dist: number[] = new Array(N).fill(Infinity);
  const settled: boolean[] = new Array(N).fill(false);
  const parent: (number | null)[] = new Array(N).fill(null);
  let heap: Entry[] = [];
  const frames: Frame[] = [];
  const snap = (
    status: string,
    popped: Entry | null = null,
    stale = false,
    improved: number[] = [],
    relaxing: string[] = [],
  ) =>
    frames.push({
      dist: [...dist],
      settled: [...settled],
      parent: [...parent],
      heap: heap.map((e) => [e[0], e[1]] as Entry),
      popped,
      stale,
      improved,
      relaxing,
      status,
    });

  snap('Press play to find the cheapest distance from node 0 to every node.');
  dist[0] = 0;
  heap.push([0, 0]);
  snap('Set dist[0] = 0 and push (0, 0). Every other distance starts at ∞.', null, false, [0]);

  while (heap.length > 0) {
    heap.sort(byDistance);
    const [d, u] = heap[0];
    heap = heap.slice(1);
    if (d > dist[u]) {
      snap(`Pop (${d}, ${u}). Node ${u} is already settled at ${dist[u]}, so this old entry is skipped.`, [d, u], true);
      continue;
    }
    settled[u] = true;
    const improved: number[] = [];
    const parts: string[] = [];
    const relaxing: string[] = [];
    for (const [v, w] of adj[u]) {
      if (settled[v]) continue;
      relaxing.push(edgeKey(u, v));
      const nd = d + w;
      if (nd < dist[v]) {
        parts.push(dist[v] === Infinity ? `dist[${v}] = ${nd}` : `dist[${v}] drops from ${dist[v]} to ${nd}`);
        dist[v] = nd;
        parent[v] = u;
        heap.push([nd, v]);
        improved.push(v);
      }
    }
    heap.sort(byDistance);
    const tail = parts.length ? ` Relax: ${parts.join(', ')}.` : ' No neighbor gets cheaper.';
    snap(`Pop (${d}, ${u}) and settle ${u}.${tail}`, [d, u], false, improved, relaxing);
  }
  snap(`Heap empty. dist = [${dist.map(fmt).join(', ')}] are the cheapest costs from node 0.`);
  return frames;
}

export default function DijkstraViz({ catColors }: VizProps) {
  const frames = useMemo(buildFrames, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length, 1500);
  const f = frames[step];
  const current = f.popped && !f.stale ? f.popped[1] : null;
  const settledCount = f.settled.filter(Boolean).length;

  const treeEdges = new Set<string>();
  f.parent.forEach((p, v) => {
    if (p !== null && f.settled[v]) treeEdges.add(edgeKey(p, v));
  });

  const nodeFill = (i: number) => {
    if (i === current) return colors.accent;
    if (f.settled[i]) return catColors.color;
    if (f.dist[i] !== Infinity) return `${catColors.color}26`;
    return colors.card;
  };
  const nodeStroke = (i: number) => {
    if (i === current) return colors.accent;
    if (f.settled[i]) return catColors.dark;
    if (f.dist[i] !== Infinity) return catColors.color;
    return colors.border;
  };
  const nodeText = (i: number) =>
    i === current || f.settled[i] ? colors.white : f.dist[i] !== Infinity ? catColors.dark : colors.inkLight;

  return (
    <VizFrame
      title="Dijkstra's Algorithm"
      subtitle="Cheapest distance from node 0"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Always settle the closest unfinished node. With non-negative weights nothing found later can beat it. Stale heap entries are skipped."
    >
      <View style={styles.graphBox}>
        <Svg width={BOX_W} height={BOX_H}>
          {EDGES.map(([a, b]) => {
            const k = edgeKey(a, b);
            const relaxing = f.relaxing.includes(k);
            const inTree = treeEdges.has(k);
            return (
              <Line
                key={k}
                x1={POS[a].x}
                y1={POS[a].y}
                x2={POS[b].x}
                y2={POS[b].y}
                stroke={relaxing ? colors.accent : inTree ? catColors.color : colors.border}
                strokeWidth={relaxing || inTree ? 3 : 2}
              />
            );
          })}
          {EDGES.map(([a, b, w]) => {
            const mx = (POS[a].x + POS[b].x) / 2;
            const my = (POS[a].y + POS[b].y) / 2;
            return (
              <React.Fragment key={`w${a}-${b}`}>
                <Rect x={mx - 9} y={my - 9} width={18} height={18} rx={5} fill={colors.card} stroke={colors.border} />
                <SvgText x={mx} y={my + 4} fontSize={11} fontWeight="bold" fill={colors.ink} textAnchor="middle">
                  {String(w)}
                </SvgText>
              </React.Fragment>
            );
          })}
          {POS.map((p, i) => (
            <React.Fragment key={i}>
              <Circle cx={p.x} cy={p.y} r={R} fill={nodeFill(i)} stroke={nodeStroke(i)} strokeWidth={2} />
              <SvgText x={p.x} y={p.y + 5} fontSize={14} fontWeight="bold" fill={nodeText(i)} textAnchor="middle">
                {String(i)}
              </SvgText>
            </React.Fragment>
          ))}
        </Svg>
      </View>

      <View style={styles.table}>
        <View style={styles.tableRow}>
          <Text style={[styles.rowLabel, { width: LABEL_W }]}>node</Text>
          {f.dist.map((_, i) => (
            <Text key={i} style={styles.headerCell}>
              {i}
            </Text>
          ))}
        </View>
        <View style={styles.tableRow}>
          <Text style={[styles.rowLabel, { width: LABEL_W }]}>dist</Text>
          {f.dist.map((d, i) => {
            const isSettled = f.settled[i];
            const isNew = f.improved.includes(i);
            return (
              <View
                key={i}
                style={[
                  styles.distCell,
                  isSettled && { backgroundColor: catColors.color, borderColor: catColors.dark },
                  !isSettled && isNew && { borderColor: colors.accent, backgroundColor: `${colors.accent}1A` },
                ]}
              >
                <Text
                  style={[
                    styles.distText,
                    isSettled && { color: colors.white },
                    !isSettled && isNew && { color: colors.accentDark },
                  ]}
                >
                  {fmt(d)}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      <Text style={vizStyles.label}>Heap (smallest first, grey = stale)</Text>
      <View style={styles.heapRow}>
        {f.heap.length > 0 ? (
          f.heap.map(([d, v], i) => {
            const stale = d > f.dist[v];
            return (
              <View
                key={`${d}-${v}-${i}`}
                style={[vizStyles.chip, { backgroundColor: stale ? colors.inkLighter : catColors.color }]}
              >
                <Text style={vizStyles.chipText}>{`(${d}, ${v})`}</Text>
              </View>
            );
          })
        ) : (
          <Text style={vizStyles.emptyText}>empty</Text>
        )}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox
          label={f.stale ? 'Skipped' : 'Popped'}
          value={f.popped ? `(${f.popped[0]}, ${f.popped[1]})` : '-'}
          color={f.stale ? colors.inkLight : colors.accent}
        />
        <StatBox label="Settled" value={`${settledCount} / ${N}`} color={catColors.color} />
      </View>
    </VizFrame>
  );
}

const styles = StyleSheet.create({
  graphBox: {
    alignSelf: 'center',
    width: BOX_W,
    height: BOX_H,
    marginBottom: spacing.md,
  },
  table: {
    alignSelf: 'center',
    marginBottom: spacing.lg,
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginBottom: 4,
  },
  rowLabel: {
    ...typography.labelSmall,
    color: colors.inkLight,
  },
  headerCell: {
    ...typography.labelSmall,
    width: CELL_W,
    textAlign: 'center',
    color: colors.inkLighter,
  },
  distCell: {
    width: CELL_W,
    height: 34,
    borderRadius: borderRadius.sm,
    borderWidth: 2,
    borderColor: colors.border,
    backgroundColor: colors.card,
    alignItems: 'center',
    justifyContent: 'center',
  },
  distText: {
    ...typography.labelMedium,
    color: colors.ink,
    fontWeight: '700',
  },
  heapRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    minHeight: 32,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
});
