// Segment tree: build a sum tree over [5, 8, 6, 3] bottom up, answer
// sum(1..3) by combining stored nodes, then set index 2 to 10 and refresh
// the path back to the root.

import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Line, Rect, Text as SvgText } from 'react-native-svg';

import { colors } from '../../theme';
import { VizFrame, VizProps, useStepper, ArrayCell, StatBox, vizStyles } from './shared';

const NUMS = [5, 8, 6, 3];
const QUERY: [number, number] = [1, 3];
const UPDATE = { index: 2, value: 10 };

const BOX_W = 280;
const BOX_H = 156;
const NODE_W = 58;
const NODE_H = 38;

type Visit = 'idle' | 'partial' | 'full' | 'none' | 'changed';

type TreeNode = { id: number; l: number; r: number; depth: number; x: number; y: number };

// Node ids follow the usual layout: root 1, children of i at 2i and 2i + 1.
function layout(): TreeNode[] {
  const out: TreeNode[] = [];
  const go = (id: number, l: number, r: number, depth: number, x: number, span: number) => {
    out.push({ id, l, r, depth, x, y: 2 + depth * 56 });
    if (l === r) return;
    const m = Math.floor((l + r) / 2);
    go(2 * id, l, m, depth + 1, x - span / 2, span / 2);
    go(2 * id + 1, m + 1, r, depth + 1, x + span / 2, span / 2);
  };
  go(1, 0, NUMS.length - 1, 0, BOX_W / 2, BOX_W / 2);
  return out;
}

const NODES = layout();

type Frame = {
  arr: number[];
  vals: Record<number, number | null>;
  visit: Record<number, Visit>;
  active: number | null;
  /** Array indices to highlight: copied leaves, the query range or the updated index. */
  cells: number[];
  phase: 'start' | 'build' | 'query' | 'update';
  answer: number | null;
  touched: number;
  status: string;
};

function buildFrames(): Frame[] {
  const arr = [...NUMS];
  const vals: Record<number, number | null> = {};
  NODES.forEach((n) => (vals[n.id] = null));
  let visit: Record<number, Visit> = {};
  const frames: Frame[] = [];
  const push = (f: Omit<Frame, 'arr' | 'vals' | 'visit'>) =>
    frames.push({ arr: [...arr], vals: { ...vals }, visit: { ...visit }, ...f });
  const label = (n: TreeNode) => (n.l === n.r ? `[${n.l}]` : `[${n.l}..${n.r}]`);
  const byId = (id: number) => NODES.find((n) => n.id === id)!;

  push({
    active: null,
    cells: [],
    phase: 'start',
    answer: null,
    touched: 0,
    status: 'Press play to build a sum tree over [5, 8, 6, 3], query sum(1..3), then set index 2 to 10.',
  });

  // Build bottom up: leaves first, then each level above from its children.
  const maxDepth = Math.max(...NODES.map((n) => n.depth));
  NODES.filter((n) => n.l === n.r).forEach((n) => (vals[n.id] = arr[n.l]));
  push({
    active: null,
    cells: arr.map((_, i) => i),
    phase: 'build',
    answer: null,
    touched: 0,
    status: 'Build: each leaf copies one array value.',
  });
  for (let d = maxDepth - 1; d >= 0; d--) {
    NODES.filter((n) => n.depth === d && n.l !== n.r).forEach((n) => {
      const a = vals[2 * n.id]!;
      const b = vals[2 * n.id + 1]!;
      vals[n.id] = a + b;
      push({
        active: n.id,
        cells: [],
        phase: 'build',
        answer: null,
        touched: 0,
        status: `${label(n)} = ${a} + ${b} = ${a + b}, the sum of its two children.`,
      });
    });
  }

  // Query: the three cases, recorded at every node the recursion visits.
  const [ql, qr] = QUERY;
  const range: number[] = [];
  for (let i = ql; i <= qr; i++) range.push(i);
  let answer = 0;
  let touched = 0;
  const query = (id: number) => {
    const n = byId(id);
    touched++;
    if (qr < n.l || n.r < ql) {
      visit = { ...visit, [id]: 'none' };
      push({ active: id, cells: range, phase: 'query', answer, touched, status: `${label(n)} lies outside 1..3: no overlap, it adds 0.` });
      return;
    }
    if (ql <= n.l && n.r <= qr) {
      answer += vals[id]!;
      visit = { ...visit, [id]: 'full' };
      push({
        active: id,
        cells: range,
        phase: 'query',
        answer,
        touched,
        status:
          n.l === n.r
            ? `${label(n)} lies inside 1..3: take its stored ${vals[id]}.`
            : `${label(n)} lies inside 1..3: take its stored ${vals[id]} without going deeper.`,
      });
      return;
    }
    visit = { ...visit, [id]: 'partial' };
    push({ active: id, cells: range, phase: 'query', answer, touched, status: `${label(n)} only partly overlaps 1..3, so ask both children.` });
    query(2 * id);
    query(2 * id + 1);
  };
  query(1);
  push({
    active: null,
    cells: range,
    phase: 'query',
    answer,
    touched,
    status: `sum(1..3) = ${answer}, combined from ${Object.values(visit).filter((v) => v === 'full').length} stored nodes.`,
  });

  // Point update: set the leaf, then recompute each ancestor on the way up.
  visit = {};
  touched = 0;
  const update = (id: number) => {
    const n = byId(id);
    touched++;
    if (n.l === n.r) {
      arr[n.l] = UPDATE.value;
      vals[id] = UPDATE.value;
      visit = { ...visit, [id]: 'changed' };
      push({
        active: id,
        cells: [n.l],
        phase: 'update',
        answer: null,
        touched,
        status: `Set index ${n.l} to ${UPDATE.value}: rewrite its leaf.`,
      });
      return;
    }
    const m = Math.floor((n.l + n.r) / 2);
    update(UPDATE.index <= m ? 2 * id : 2 * id + 1);
    const a = vals[2 * id]!;
    const b = vals[2 * id + 1]!;
    vals[id] = a + b;
    visit = { ...visit, [id]: 'changed' };
    push({
      active: id,
      cells: [UPDATE.index],
      phase: 'update',
      answer: null,
      touched,
      status:
        id === 1
          ? `Root = ${a} + ${b} = ${a + b}. Only ${touched} nodes changed, one per level.`
          : `${label(n)} = ${a} + ${b} = ${a + b}. Recompute each ancestor on the way up.`,
    });
  };
  update(1);
  return frames;
}

const FRAMES = buildFrames();

export default function SegmentTreeViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length, 1200);
  const f = FRAMES[step];
  const [ql, qr] = QUERY;

  const style = (id: number) => {
    const v = f.visit[id] ?? 'idle';
    if (f.vals[id] === null) return { fill: colors.background, stroke: colors.border, text: colors.inkLighter };
    if (v === 'full') return { fill: catColors.color, stroke: catColors.dark, text: colors.white };
    if (v === 'partial') return { fill: `${colors.accent}22`, stroke: colors.accent, text: colors.ink };
    if (v === 'none') return { fill: colors.background, stroke: colors.border, text: colors.inkLighter };
    if (v === 'changed') return { fill: colors.secondary, stroke: colors.secondaryDark, text: colors.white };
    return { fill: colors.card, stroke: colors.borderDark, text: colors.ink };
  };

  const cellColor = f.phase === 'update' ? colors.secondary : catColors.color;

  return (
    <VizFrame
      title="Segment Tree"
      subtitle="Range sums with updates, both in O(log n)"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="A query adds up a few stored ranges instead of every value, and an update only touches the path from one leaf to the root."
    >
      <Text style={[vizStyles.label, { textAlign: 'center' }]}>Array</Text>
      <View style={[vizStyles.arrayRow, { marginBottom: 8 }]}>
        {f.arr.map((v, i) => (
          <ArrayCell
            key={i}
            value={v}
            index={i}
            isHighlighted={f.cells.includes(i)}
            highlightColor={cellColor}
          />
        ))}
      </View>

      <View style={{ alignItems: 'center', marginBottom: 12 }}>
        <Svg width={BOX_W} height={BOX_H}>
          {NODES.filter((n) => n.id > 1).map((n) => {
            const p = NODES.find((q) => q.id === Math.floor(n.id / 2))!;
            return (
              <Line
                key={`e-${n.id}`}
                x1={p.x}
                y1={p.y + NODE_H}
                x2={n.x}
                y2={n.y}
                stroke={colors.border}
                strokeWidth={2}
              />
            );
          })}
          {NODES.map((n) => {
            const s = style(n.id);
            const isActive = f.active === n.id;
            const val = f.vals[n.id];
            return (
              <React.Fragment key={`n-${n.id}`}>
                <Rect
                  x={n.x - NODE_W / 2}
                  y={n.y}
                  width={NODE_W}
                  height={NODE_H}
                  rx={8}
                  fill={s.fill}
                  stroke={isActive ? catColors.dark : s.stroke}
                  strokeWidth={isActive ? 3 : 1.5}
                />
                <SvgText x={n.x} y={n.y + 14} fontSize={10} fill={s.text} textAnchor="middle">
                  {n.l === n.r ? `[${n.l}]` : `[${n.l}..${n.r}]`}
                </SvgText>
                <SvgText x={n.x} y={n.y + 31} fontSize={15} fontWeight="bold" fill={s.text} textAnchor="middle">
                  {val === null ? '-' : String(val)}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox
          label={f.phase === 'update' ? 'operation' : 'query'}
          value={f.phase === 'update' ? `a[${UPDATE.index}] = ${UPDATE.value}` : `sum(${ql}..${qr})`}
          color={f.phase === 'update' ? colors.secondary : catColors.color}
        />
        <StatBox label="sum so far" value={f.answer === null ? '-' : f.answer} color={colors.accent} />
        <StatBox label="visited" value={f.touched} color={catColors.dark} />
      </View>
    </VizFrame>
  );
}
