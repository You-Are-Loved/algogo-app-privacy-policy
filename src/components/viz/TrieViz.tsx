// Trie: insert "cat", "car" and "dog" one letter per frame, then search the
// prefix "ca" and collect the words stored below it.

import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Line, Circle, Text as SvgText } from 'react-native-svg';

import { colors } from '../../theme';
import { VizFrame, VizProps, useStepper, ArrayCell, StatBox, vizStyles } from './shared';

const WORDS = ['cat', 'car', 'dog'];
const QUERY = 'ca';

const BOX_W = 280;
const BOX_H = 212;
const R = 15;

// Fixed drawing position for every prefix the input creates ('' is the root).
const POS: Record<string, { x: number; y: number }> = {
  '': { x: 140, y: 22 },
  c: { x: 80, y: 78 },
  ca: { x: 80, y: 134 },
  cat: { x: 48, y: 190 },
  car: { x: 112, y: 190 },
  d: { x: 200, y: 78 },
  do: { x: 200, y: 134 },
  dog: { x: 200, y: 190 },
};

type Frame = {
  /** Prefixes that exist as nodes, root included. */
  nodes: string[];
  /** Prefixes whose node has the end-of-word flag. */
  ends: string[];
  /** Node reached in this step. */
  active: string | null;
  /** Nodes on the current walk from the root. */
  path: string[];
  /** Words collected below the searched prefix. */
  found: string[];
  /** Word being inserted or prefix being searched, and the letter in use. */
  word: string;
  letter: number;
  mode: 'idle' | 'insert' | 'search';
  status: string;
};

function buildFrames(): Frame[] {
  const kids = new Map<string, Map<string, string>>([['', new Map()]]);
  const nodes: string[] = [''];
  const ends: string[] = [];
  const frames: Frame[] = [];
  const push = (f: Partial<Frame> & { status: string }) =>
    frames.push({
      nodes: [...nodes],
      ends: [...ends],
      active: null,
      path: [],
      found: [],
      word: '',
      letter: -1,
      mode: 'idle',
      ...f,
    });
  const Name = (p: string) => (p ? `Node "${p}"` : 'The root');

  push({ status: 'Press play to insert "cat", "car" and "dog" one letter at a time, then search for the prefix "ca".' });

  for (const word of WORDS) {
    let node = '';
    const path = [''];
    for (let i = 0; i < word.length; i++) {
      const ch = word[i];
      const table = kids.get(node)!;
      let next = table.get(ch);
      let status: string;
      if (next === undefined) {
        next = node + ch;
        table.set(ch, next);
        kids.set(next, new Map());
        nodes.push(next);
        status = `${Name(node)} has no child "${ch}", so create node "${next}".`;
      } else {
        status = `${Name(node)} already has child "${ch}". Walk down: "${next}" is shared.`;
      }
      node = next;
      path.push(node);
      if (i === word.length - 1) {
        ends.push(node);
        status += ` Set its end flag (the ring): "${word}" ends here.`;
      }
      push({ active: node, path: [...path], word, letter: i, mode: 'insert', status });
    }
  }

  let node: string | undefined = '';
  const path = [''];
  for (let i = 0; i < QUERY.length && node !== undefined; i++) {
    const ch = QUERY[i];
    const next: string | undefined = kids.get(node)!.get(ch);
    if (next === undefined) {
      push({ path: [...path], word: QUERY, letter: i, mode: 'search', status: `No child "${ch}": no word starts with "${QUERY}".` });
    } else {
      path.push(next);
      push({
        active: next,
        path: [...path],
        word: QUERY,
        letter: i,
        mode: 'search',
        status: `Searching for "${QUERY}": follow child "${ch}" to node "${next}".`,
      });
    }
    node = next;
  }

  if (node !== undefined) {
    // Collect the words below the prefix node, children in alphabetical order.
    const below: string[] = [];
    const found: string[] = [];
    const dfs = (p: string) => {
      below.push(p);
      if (ends.includes(p)) found.push(p);
      const table = kids.get(p)!;
      [...table.keys()].sort().forEach((ch) => dfs(table.get(ch)!));
    };
    dfs(node);
    push({
      active: node,
      path: [...path, ...below.slice(1)],
      found,
      word: QUERY,
      letter: QUERY.length - 1,
      mode: 'search',
      status: `"${QUERY}" is a prefix but not a word itself. A walk below it finds ${found.map((w) => `"${w}"`).join(' and ')}.`,
    });
  }
  return frames;
}

const FRAMES = buildFrames();

export default function TrieViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length, 1100);
  const f = FRAMES[step];
  const words = f.ends.length;

  const fillFor = (p: string) => {
    if (f.found.includes(p)) return colors.accent;
    if (p === f.active) return catColors.color;
    if (f.path.includes(p)) return `${catColors.color}26`;
    return colors.card;
  };
  const textFor = (p: string) => (f.found.includes(p) || p === f.active ? colors.white : colors.ink);

  return (
    <VizFrame
      title="Trie"
      subtitle="Insert words letter by letter, then search a prefix"
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Each node is one prefix. Shared beginnings are stored once, and every insert or lookup costs one step per letter."
    >
      <View style={{ alignItems: 'center', marginBottom: 8 }}>
        <Svg width={BOX_W} height={BOX_H}>
          {f.nodes
            .filter((p) => p !== '')
            .map((p) => {
              const parent = p.slice(0, -1);
              const a = POS[parent];
              const b = POS[p];
              const on = f.path.includes(p) && f.path.includes(parent);
              return (
                <Line
                  key={`e-${p}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={on ? catColors.color : colors.border}
                  strokeWidth={on ? 3 : 2}
                />
              );
            })}
          {f.nodes.map((p) => {
            const { x, y } = POS[p];
            const isEnd = f.ends.includes(p);
            const onPath = f.path.includes(p);
            return (
              <React.Fragment key={`n-${p}`}>
                {isEnd ? (
                  <Circle cx={x} cy={y} r={R + 4} fill="none" stroke={catColors.dark} strokeWidth={2} />
                ) : null}
                <Circle
                  cx={x}
                  cy={y}
                  r={R}
                  fill={fillFor(p)}
                  stroke={onPath || p === f.active ? catColors.color : colors.borderDark}
                  strokeWidth={2}
                />
                <SvgText
                  x={x}
                  y={y + (p === '' ? 3 : 5)}
                  fontSize={p === '' ? 9 : 14}
                  fontWeight="bold"
                  fill={textFor(p)}
                  textAnchor="middle"
                >
                  {p === '' ? 'root' : p[p.length - 1]}
                </SvgText>
              </React.Fragment>
            );
          })}
        </Svg>
      </View>

      <View style={{ minHeight: 84 }}>
        {f.mode !== 'idle' ? (
          <>
            <Text style={[vizStyles.label, { textAlign: 'center' }]}>
              {f.mode === 'insert' ? `Inserting "${f.word}"` : `Searching for "${f.word}"`}
            </Text>
            <View style={[vizStyles.arrayRow, { marginBottom: 0 }]}>
              {f.word.split('').map((ch, i) => (
                <ArrayCell
                  key={`${f.word}-${i}`}
                  value={ch}
                  size={34}
                  showIndex={false}
                  isHighlighted={i <= f.letter}
                  highlightColor={i === f.letter ? catColors.color : catColors.dark}
                  isPointer={i === f.letter}
                  pointerLabel="ch"
                />
              ))}
            </View>
          </>
        ) : null}
      </View>

      <View style={[vizStyles.statsRow, { marginTop: 8 }]}>
        <StatBox label="nodes" value={f.nodes.length - 1} color={catColors.color} />
        <StatBox label="words" value={words} color={catColors.dark} />
        <StatBox label="found" value={f.found.length ? f.found.join(', ') : '-'} color={colors.accent} />
      </View>
    </VizFrame>
  );
}
