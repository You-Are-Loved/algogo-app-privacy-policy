// Union-Find on six items: union by size, find with path halving, and a
// union that is rejected because both items already share a root.

import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Line, Circle, Text as SvgText } from 'react-native-svg';

import { colors } from '../../theme';
import { VizFrame, VizProps, useStepper, ArrayCell, StatBox, vizStyles } from './shared';

const N = 6;
type Op = { kind: 'union'; a: number; b: number; split?: boolean } | { kind: 'find'; x: number };
const OPS: Op[] = [
  { kind: 'union', a: 0, b: 1 },
  { kind: 'union', a: 2, b: 3 },
  { kind: 'union', a: 1, b: 3, split: true },
  { kind: 'find', x: 3 },
  { kind: 'union', a: 4, b: 3 },
  { kind: 'union', a: 1, b: 2 },
];

const BOX_W = 280;
const BOX_H = 146;
const R = 15;
const TOP = 22;
const LEVEL = 52;

type Frame = {
  parent: number[];
  sets: number;
  op: string;
  /** Items walked by a find in this frame. */
  path: number[];
  /** Item whose parent pointer changed in this frame. */
  changed: number | null;
  /** Pair asked to be joined although it already shares a root. */
  rejected: [number, number] | null;
  status: string;
};

/** Items from x up to its root, without changing anything. */
function walk(parent: number[], x: number): number[] {
  const path = [x];
  while (parent[x] !== x) {
    x = parent[x];
    path.push(x);
  }
  return path;
}

/** find with path halving, as in the article: each step points x at its grandparent. */
function findHalving(parent: number[], x: number): number {
  while (parent[x] !== x) {
    parent[x] = parent[parent[x]];
    x = parent[x];
  }
  return x;
}

function buildFrames(): Frame[] {
  const parent = Array.from({ length: N }, (_, i) => i);
  const size = new Array(N).fill(1);
  let sets = N;
  const frames: Frame[] = [];
  const push = (f: Partial<Frame> & { op: string; status: string }) =>
    frames.push({ parent: [...parent], sets, path: [], changed: null, rejected: null, ...f });

  push({ op: '-', status: 'Press play: every item starts as its own root, so parent[i] = i and there are 6 sets.' });

  for (const o of OPS) {
    if (o.kind === 'find') {
      const path = walk(parent, o.x);
      const op = `find(${o.x})`;
      push({ op, path, status: `find(${o.x}) walks ${path.join(' → ')} to reach the root.` });
      const before = [...parent];
      const root = findHalving(parent, o.x);
      const moved = before.findIndex((p, i) => p !== parent[i]);
      push({
        op,
        path: [o.x, root],
        changed: moved >= 0 ? moved : null,
        status:
          moved >= 0
            ? `Path halving points ${moved} at its grandparent ${parent[moved]}. The next find(${o.x}) takes one step.`
            : `find(${o.x}) = ${root}. The path was already short.`,
      });
      continue;
    }

    const { a, b } = o;
    const op = `union(${a}, ${b})`;
    const path = [...walk(parent, a), ...walk(parent, b)];
    const ra = findHalving(parent, a);
    const rb = findHalving(parent, b);
    if (ra === rb) {
      push({
        op,
        path,
        rejected: [a, b],
        status: `${op}: both reach root ${ra}, so nothing changes. In a graph, edge ${a}-${b} would close a cycle.`,
      });
      continue;
    }
    if (o.split) {
      push({ op, path, status: `${op}: find(${a}) = ${ra} and find(${b}) = ${rb}. Set sizes: ${size[ra]} and ${size[rb]}.` });
    }
    const big = size[ra] >= size[rb] ? ra : rb;
    const small = big === ra ? rb : ra;
    const why =
      size[ra] === size[rb]
        ? `equal sizes, so root ${small} goes under root ${big}.`
        : `root ${small} has the smaller set (${size[small]} vs ${size[big]}), so it goes under ${big}${
            small === ra ? ` even though ${a} was named first` : ''
          }.`;
    parent[small] = big;
    size[big] += size[small];
    sets--;
    const deep = walk(parent, b).length - 1;
    push({
      op,
      path: o.split ? [] : path,
      changed: small,
      status: `${o.split ? why[0].toUpperCase() + why.slice(1) : `${op}: ${why}`}${
        deep > 1 ? ` Item ${b} is now ${deep} levels below the root.` : ''
      }`,
    });
  }

  const groups = new Map<number, number[]>();
  parent.forEach((_, i) => {
    const r = walk(parent, i).pop()!;
    groups.set(r, [...(groups.get(r) ?? []), i]);
  });
  const listed = [...groups.values()].map((g) => `{${g.join(', ')}}`).join(' and ');
  push({ op: 'done', status: `${sets} sets remain: ${listed}.` });
  return frames;
}

/** Places each root's tree side by side, every node centred over its children. */
function layout(parent: number[]): { x: number; y: number }[] {
  const kids: number[][] = parent.map(() => []);
  const roots: number[] = [];
  parent.forEach((p, i) => (p === i ? roots.push(i) : kids[p].push(i)));
  const width = (x: number): number => (kids[x].length ? kids[x].reduce((s, c) => s + width(c), 0) : 1);
  const unit = BOX_W / roots.reduce((s, r) => s + width(r), 0);
  const pos: { x: number; y: number }[] = parent.map(() => ({ x: 0, y: 0 }));
  let cursor = 0;
  const place = (x: number, depth: number) => {
    const start = cursor;
    if (kids[x].length) kids[x].forEach((c) => place(c, depth + 1));
    else cursor += 1;
    pos[x] = { x: ((start + cursor) / 2) * unit, y: TOP + depth * LEVEL };
  };
  roots.forEach((r) => place(r, 0));
  return pos;
}

const FRAMES = buildFrames();
const LAYOUTS = FRAMES.map((f) => layout(f.parent));

export default function UnionFindViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length, 1300);
  const f = FRAMES[step];
  const pos = LAYOUTS[step];

  const onPath = (i: number) => f.path.includes(i);
  const isRejected = (i: number) => !!f.rejected && f.rejected.includes(i);

  return (
    <VizFrame
      title="Union-Find"
      subtitle="Merge sets by size, compress paths on find"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Each set is a tree and its root names the set. Linking smaller under larger and shortening paths keeps every find nearly constant time."
    >
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <Svg width={BOX_W} height={BOX_H}>
          {f.parent.map((p, i) =>
            p === i ? null : (
              <Line
                key={`e-${i}`}
                x1={pos[i].x}
                y1={pos[i].y}
                x2={pos[p].x}
                y2={pos[p].y}
                stroke={i === f.changed ? catColors.dark : onPath(i) && onPath(p) ? colors.accent : colors.borderDark}
                strokeWidth={i === f.changed || (onPath(i) && onPath(p)) ? 3 : 2}
              />
            ),
          )}
          {f.rejected ? (
            <Line
              x1={pos[f.rejected[0]].x}
              y1={pos[f.rejected[0]].y}
              x2={pos[f.rejected[1]].x}
              y2={pos[f.rejected[1]].y}
              stroke={colors.error}
              strokeWidth={2}
              strokeDasharray="5,4"
            />
          ) : null}
          {f.parent.map((p, i) => {
            const root = p === i;
            const stroke = isRejected(i)
              ? colors.error
              : onPath(i)
                ? colors.accent
                : root
                  ? catColors.dark
                  : colors.borderDark;
            return (
              <React.Fragment key={`n-${i}`}>
                <Circle
                  cx={pos[i].x}
                  cy={pos[i].y}
                  r={R}
                  fill={root ? catColors.color : colors.card}
                  stroke={stroke}
                  strokeWidth={onPath(i) || isRejected(i) || i === f.changed ? 3 : 2}
                />
                <SvgText
                  x={pos[i].x}
                  y={pos[i].y + 5}
                  fontSize={14}
                  fontWeight="bold"
                  fill={root ? colors.white : colors.ink}
                  textAnchor="middle"
                >
                  {String(i)}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <Text style={[vizStyles.label, { textAlign: 'center' }]}>parent[ ]</Text>
      <View style={[vizStyles.arrayRow, { marginBottom: 12 }]}>
        {f.parent.map((p, i) => (
          <ArrayCell
            key={i}
            value={p}
            index={i}
            size={40}
            isHighlighted={i === f.changed || onPath(i) || isRejected(i)}
            highlightColor={i === f.changed ? catColors.color : isRejected(i) ? colors.error : colors.accent}
          />
        ))}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox label="operation" value={f.op} color={catColors.color} />
        <StatBox label="sets" value={f.sets} color={catColors.dark} />
      </View>
    </VizFrame>
  );
}
