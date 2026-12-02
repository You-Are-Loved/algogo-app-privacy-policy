// Prim's algorithm from node 0 on a small undirected weighted graph. Frames
// alternate between showing the candidate edges (every edge with exactly one
// end in the tree) with the cheapest one picked, and adding that edge and its
// new node. Frames come from actually running the algorithm on the graph below.

import React, { useMemo } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Line, Circle, Rect, Text as SvgText } from 'react-native-svg';

import { colors, spacing } from '../../theme';
import { VizFrame, VizProps, StatBox, useStepper, vizStyles } from './shared';

interface Edge {
  key: string;
  a: number;
  b: number;
  w: number;
}

interface Frame {
  inTree: boolean[];
  justAdded: number | null;
  treeEdges: string[];
  /** Edges crossing from the tree to outside nodes, cheapest first. */
  candidates: Edge[];
  /** Edges with both ends in the tree that were not chosen. */
  inside: string[];
  pick: string | null;
  total: number;
  done: boolean;
  status: string;
}

const N = 5;
const EDGES: Edge[] = (
  [
    [0, 1, 4],
    [0, 2, 3],
    [1, 2, 1],
    [1, 3, 2],
    [2, 3, 4],
    [2, 4, 5],
    [3, 4, 2],
  ] as [number, number, number][]
).map(([a, b, w]) => ({ key: `${a}-${b}`, a, b, w }));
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

const label = (e: Edge) => `${e.key} (${e.w})`;

function buildFrames(): Frame[] {
  const inTree: boolean[] = new Array(N).fill(false);
  const treeEdges: string[] = [];
  let total = 0;
  const frames: Frame[] = [];
  const insideNow = () =>
    EDGES.filter((e) => inTree[e.a] && inTree[e.b] && !treeEdges.includes(e.key)).map((e) => e.key);
  const snap = (status: string, candidates: Edge[] = [], pick: string | null = null, justAdded: number | null = null, done = false) =>
    frames.push({
      inTree: [...inTree],
      justAdded,
      treeEdges: [...treeEdges],
      candidates,
      inside: insideNow(),
      pick,
      total,
      done,
      status,
    });

  snap('Press play to grow a minimum spanning tree from node 0.');
  inTree[0] = true;
  let count = 1;
  let insideBefore: string[] = [];
  while (count < N) {
    const candidates = EDGES.filter((e) => inTree[e.a] !== inTree[e.b]).sort(
      (x, y) => x.w - y.w || x.key.localeCompare(y.key),
    );
    const pick = candidates[0];
    const dropped = insideNow().filter((k) => !insideBefore.includes(k));
    insideBefore = insideNow();
    const list = candidates.map(label).join(', ');
    let status: string;
    if (count === 1) {
      status = `Start with node 0. Candidate edges: ${list}. Cheapest: ${label(pick)}.`;
    } else if (dropped.length) {
      status = `${dropped.join(' and ')} now ${dropped.length > 1 ? 'join' : 'joins'} two tree nodes, so ${
        dropped.length > 1 ? 'they drop' : 'it drops'
      } out. Candidates: ${list}. Cheapest: ${label(pick)}.`;
    } else {
      status = `Candidates: ${list}. Cheapest: ${label(pick)}.`;
    }
    snap(status, candidates, pick.key);

    const node = inTree[pick.a] ? pick.b : pick.a;
    inTree[node] = true;
    treeEdges.push(pick.key);
    total += pick.w;
    count++;
    snap(`Add ${label(pick)}: node ${node} joins the tree. Total = ${total}.`, [], null, node);
  }
  snap(`All ${N} nodes are in, using n - 1 = ${N - 1} edges. Minimum total weight: ${total}.`, [], null, null, true);
  return frames;
}

export default function PrimViz({ catColors }: VizProps) {
  const frames = useMemo(buildFrames, []);
  const { step, isPlaying, toggle, reset } = useStepper(frames.length, 1400);
  const f = frames[step];
  const candidateKeys = f.candidates.map((e) => e.key);
  const treeCount = f.inTree.filter(Boolean).length;

  const edgeStyle = (e: Edge): { stroke: string; width: number; dash?: string } => {
    if (f.treeEdges.includes(e.key)) return { stroke: catColors.color, width: 4 };
    if (e.key === f.pick) return { stroke: colors.accent, width: 4 };
    if (candidateKeys.includes(e.key)) return { stroke: colors.accent, width: 2, dash: '6,4' };
    if (f.inside.includes(e.key)) return { stroke: colors.border, width: 2, dash: '3,4' };
    return { stroke: colors.border, width: 2 };
  };

  const chips = f.done ? EDGES.filter((e) => f.treeEdges.includes(e.key)) : f.candidates;

  return (
    <VizFrame
      title="Prim's Algorithm"
      subtitle="Minimum spanning tree from node 0"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Among the edges leaving the tree, the cheapest is always safe to add (the cut property). Heap version: O(E log V)."
    >
      <View style={styles.graphBox}>
        <Svg width={BOX_W} height={BOX_H}>
          {EDGES.map((e) => {
            const s = edgeStyle(e);
            return (
              <Line
                key={e.key}
                x1={POS[e.a].x}
                y1={POS[e.a].y}
                x2={POS[e.b].x}
                y2={POS[e.b].y}
                stroke={s.stroke}
                strokeWidth={s.width}
                strokeDasharray={s.dash}
              />
            );
          })}
          {EDGES.map((e) => {
            const mx = (POS[e.a].x + POS[e.b].x) / 2;
            const my = (POS[e.a].y + POS[e.b].y) / 2;
            const hot = e.key === f.pick;
            return (
              <React.Fragment key={`w${e.key}`}>
                <Rect
                  x={mx - 9}
                  y={my - 9}
                  width={18}
                  height={18}
                  rx={5}
                  fill={hot ? colors.accent : colors.card}
                  stroke={hot ? colors.accent : colors.border}
                />
                <SvgText
                  x={mx}
                  y={my + 4}
                  fontSize={11}
                  fontWeight="bold"
                  fill={hot ? colors.white : colors.ink}
                  textAnchor="middle"
                >
                  {String(e.w)}
                </SvgText>
              </React.Fragment>
            );
          })}
          {POS.map((p, i) => {
            const added = i === f.justAdded;
            const inside = f.inTree[i];
            const fill = added ? colors.accent : inside ? catColors.color : colors.card;
            const stroke = added ? colors.accent : inside ? catColors.dark : colors.border;
            return (
              <React.Fragment key={i}>
                <Circle cx={p.x} cy={p.y} r={R} fill={fill} stroke={stroke} strokeWidth={2} />
                <SvgText
                  x={p.x}
                  y={p.y + 5}
                  fontSize={14}
                  fontWeight="bold"
                  fill={inside ? colors.white : colors.inkLight}
                  textAnchor="middle"
                >
                  {String(i)}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <Text style={vizStyles.label}>{f.done ? 'MST edges' : 'Candidate edges (cheapest first)'}</Text>
      <View style={styles.chipRow}>
        {chips.length > 0 ? (
          chips.map((e) => {
            const hot = e.key === f.pick;
            const bg = f.done ? catColors.color : hot ? colors.accent : `${colors.accent}33`;
            return (
              <View key={e.key} style={[vizStyles.chip, { backgroundColor: bg }]}>
                <Text style={[vizStyles.chipText, !f.done && !hot && { color: colors.accentDark }]}>
                  {`${e.key}: ${e.w}`}
                </Text>
              </View>
            );
          })
        ) : (
          <Text style={vizStyles.emptyText}>{step === 0 ? 'none yet' : 'recomputing with the new node'}</Text>
        )}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="In tree" value={`${treeCount} / ${N}`} color={catColors.color} />
        <StatBox label="Total cost" value={f.total} color={colors.accentDark} />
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
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs,
    minHeight: 32,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
});
