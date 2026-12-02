// BFS from node 0 on a small undirected graph: dequeue a node, look at its
// neighbors, give each new one a distance and enqueue it. Frames come from
// actually running BFS on the fixed graph below.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Line, Circle, Text as SvgText } from 'react-native-svg';

import { colors, spacing, typography } from '../../theme';
import { VizFrame, VizProps, StatBox, useStepper, vizStyles } from './shared';

type NodeState = 'unseen' | 'queued' | 'current' | 'done';

interface Frame {
  state: NodeState[];
  dist: (number | null)[];
  queue: number[];
  /** Edges along which a node was first discovered, as "a-b" with a < b. */
  tree: string[];
  /** Edges being looked at in this frame. */
  scanning: string[];
  current: number | null;
  status: string;
}

const N = 6;
const EDGES: [number, number][] = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [2, 4],
  [3, 5],
  [4, 5],
];
const POS: { x: number; y: number }[] = [
  { x: 28, y: 90 },
  { x: 100, y: 38 },
  { x: 100, y: 142 },
  { x: 180, y: 38 },
  { x: 180, y: 142 },
  { x: 252, y: 90 },
];
const BOX_W = 280;
const BOX_H = 180;
const R = 15;

const edgeKey = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);

function listNodes(nodes: number[]): string {
  if (nodes.length === 1) return `${nodes[0]}`;
  return `${nodes.slice(0, -1).join(', ')} and ${nodes[nodes.length - 1]}`;
}

function buildFrames(): Frame[] {
  const adj: number[][] = Array.from({ length: N }, () => []);
  for (const [a, b] of EDGES) {
    adj[a].push(b);
    adj[b].push(a);
  }
  const state: NodeState[] = new Array(N).fill('unseen');
  const dist: (number | null)[] = new Array(N).fill(null);
  const tree: string[] = [];
  const queue: number[] = [];
  const frames: Frame[] = [];
  const snap = (status: string, current: number | null = null, scanning: string[] = []) =>
    frames.push({ state: [...state], dist: [...dist], queue: [...queue], tree: [...tree], scanning, current, status });

  snap('Press play to run BFS from node 0 and find the fewest hops to every node.');
  dist[0] = 0;
  state[0] = 'queued';
  queue.push(0);
  snap('Mark node 0 with distance 0 and put it in the queue.');

  while (queue.length > 0) {
    const u = queue.shift() as number;
    state[u] = 'current';
    const found: number[] = [];
    const marked: number[] = [];
    for (const v of adj[u]) {
      if (dist[v] === null) {
        dist[v] = (dist[u] as number) + 1;
        state[v] = 'queued';
        queue.push(v);
        tree.push(edgeKey(u, v));
        found.push(v);
      } else {
        marked.push(v);
      }
    }
    const plural = found.length > 1;
    const markedText = marked.length ? `${listNodes(marked)} ${marked.length > 1 ? 'are' : 'is'} already marked` : '';
    const foundText = found.length
      ? `${listNodes(found)} ${plural ? 'are' : 'is'} new, so ${plural ? 'they get' : 'it gets'} distance ${
          (dist[u] as number) + 1
        } and ${plural ? 'join' : 'joins'} the queue.`
      : '';
    let status: string;
    if (found.length && marked.length) status = `Dequeue ${u}. ${markedText}. ${foundText}`;
    else if (found.length) status = `Dequeue ${u}. ${foundText}`;
    else status = `Dequeue ${u}. ${markedText}, so nothing joins the queue.`;
    snap(status, u, adj[u].map((v) => edgeKey(u, v)));
    state[u] = 'done';
  }
  snap('Queue empty. Each label is the fewest hops from node 0, found the first time the node was reached.');
  return frames;
}

export default function GraphTraversalViz({ catColors }: VizProps) {
  const frames = useMemo(buildFrames, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length, 1300);
  const f = frames[step];
  const reached = f.dist.filter((d) => d !== null).length;

  const nodeFill = (s: NodeState) =>
    s === 'current' ? colors.accent : s === 'done' ? catColors.color : s === 'queued' ? `${catColors.color}26` : colors.card;
  const nodeStroke = (s: NodeState) =>
    s === 'current' ? colors.accent : s === 'done' ? catColors.dark : s === 'queued' ? catColors.color : colors.border;
  const nodeText = (s: NodeState) =>
    s === 'current' || s === 'done' ? colors.white : s === 'queued' ? catColors.dark : colors.inkLight;

  return (
    <VizFrame
      title="Breadth-First Search"
      subtitle="Fewest hops from node 0"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Nodes leave the queue in order of distance, so the first time BFS reaches a node it has used the fewest edges. O(V + E)."
    >
      <View style={styles.graphBox}>
        <Svg width={BOX_W} height={BOX_H}>
          {EDGES.map(([a, b]) => {
            const k = edgeKey(a, b);
            const scanning = f.scanning.includes(k);
            const inTree = f.tree.includes(k);
            return (
              <Line
                key={k}
                x1={POS[a].x}
                y1={POS[a].y}
                x2={POS[b].x}
                y2={POS[b].y}
                stroke={scanning ? colors.accent : inTree ? catColors.color : colors.border}
                strokeWidth={scanning || inTree ? 3 : 2}
              />
            );
          })}
          {POS.map((p, i) => {
            const s = f.state[i];
            const d = f.dist[i];
            const labelY = p.y > 120 ? p.y + R + 15 : p.y - R - 7; // below the bottom row, else above
            return (
              <React.Fragment key={i}>
                <Circle cx={p.x} cy={p.y} r={R} fill={nodeFill(s)} stroke={nodeStroke(s)} strokeWidth={2} />
                <SvgText x={p.x} y={p.y + 5} fontSize={14} fontWeight="bold" fill={nodeText(s)} textAnchor="middle">
                  {String(i)}
                </SvgText>
                {d !== null ? (
                  <SvgText x={p.x} y={labelY} fontSize={11} fontWeight="bold" fill={catColors.dark} textAnchor="middle">
                    {`d=${d}`}
                  </SvgText>
                ) : null}
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View style={styles.legend}>
        {(
          [
            ['unseen', colors.card, colors.border],
            ['in queue', `${catColors.color}26`, catColors.color],
            ['current', colors.accent, colors.accent],
            ['done', catColors.color, catColors.dark],
          ] as const
        ).map(([label, fill, stroke]) => (
          <View key={label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: fill, borderColor: stroke }]} />
            <Text style={styles.legendText}>{label}</Text>
          </View>
        ))}
      </View>

      <Text style={vizStyles.label}>Queue (front on the left)</Text>
      <View style={styles.queueRow}>
        {f.queue.length > 0 ? (
          f.queue.map((v, i) => (
            <View key={`${v}-${i}`} style={[vizStyles.chip, { backgroundColor: catColors.color }]}>
              <Text style={vizStyles.chipText}>{v}</Text>
            </View>
          ))
        ) : (
          <Text style={vizStyles.emptyText}>empty</Text>
        )}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="Dequeued" value={f.current === null ? '-' : f.current} color={colors.accent} />
        <StatBox label="Reached" value={`${reached} / ${N}`} color={catColors.color} />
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
  legend: {
    flexDirection: 'row',
    justifyContent: 'center',
    flexWrap: 'wrap',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 2,
  },
  legendText: {
    ...typography.labelSmall,
    color: colors.inkLight,
  },
  queueRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    minHeight: 32,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
});
