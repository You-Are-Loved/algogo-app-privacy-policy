// Palindromes: expand around every center of "abacca". Each letter is the
// center of the odd-length palindromes and each gap between two letters is
// the center of the even-length ones (2n - 1 centers). From a center the two
// pointers move outward while the letters match; the longest window found
// so far is tracked in a StatBox.

import React from 'react';
import { View } from 'react-native';

import { colors } from '../../theme';
import { VizFrame, VizProps, useStepper, ArrayCell, StatBox, vizStyles } from './shared';

const S = 'abacca';
const N = S.length;

type Frame = {
  /** Palindrome proven at this center so far, inclusive; null when empty. */
  win: [number, number] | null;
  /** Pair just compared; null when the next pair would leave the string. */
  pair: [number, number] | null;
  pairOk: boolean;
  /** Center cell for a letter center with nothing compared. */
  center: number | null;
  centerLabel: string;
  centerKind: 'odd' | 'even' | '';
  tried: number;
  best: [number, number] | null;
  status: string;
};

const word = (w: [number, number] | null) => (w ? S.slice(w[0], w[1] + 1) : '');

function buildFrames(): Frame[] {
  const frames: Frame[] = [
    {
      win: null,
      pair: null,
      pairOk: false,
      center: null,
      centerLabel: '-',
      centerKind: '',
      tried: 0,
      best: null,
      status: `Press play to try all ${2 * N - 1} centers of "${S}": every letter (odd length) and every gap between letters (even length).`,
    },
  ];
  let best: [number, number] | null = null;
  let tried = 0;

  for (let c = 0; c < 2 * N - 1; c++) {
    tried++;
    const odd = c % 2 === 0;
    const i = Math.floor(c / 2);
    const label = odd ? S[i] : `${S[i]}|${S[i + 1]}`;
    const kind = odd ? 'odd' : 'even';
    const where = odd ? `Center at ${S[i]} (index ${i})` : `Gap between ${i} and ${i + 1}`;

    let l = odd ? i - 1 : i;
    let r = odd ? i + 1 : i + 1;
    let win: [number, number] | null = odd ? [i, i] : null;
    const isBetter = (w: [number, number] | null) =>
      !!w && (!best || w[1] - w[0] > best[1] - best[0]);
    const startBetter = isBetter(win);
    if (startBetter) best = win;

    let grew = false;
    while (l >= 0 && r < N && S[l] === S[r]) {
      win = [l, r];
      const newBest = isBetter(win);
      if (newBest) best = win;
      const nl = l - 1;
      const nr = r + 1;
      let next: string;
      if (nl < 0 || nr >= N) next = ' The next step leaves the string.';
      else if (S[nl] !== S[nr]) next = ` Next, ${S[nl]} ≠ ${S[nr]} stops it.`;
      else next = '';
      frames.push({
        win,
        pair: [l, r],
        pairOk: true,
        center: null,
        centerLabel: label,
        centerKind: kind,
        tried,
        best,
        status: `${where}: ${S[l]} = ${S[r]}, so it grows to "${word(win)}".${next}${newBest ? ' New longest.' : ''}`,
      });
      grew = true;
      l = nl;
      r = nr;
    }
    if (grew) continue;

    const inside = l >= 0 && r < N;
    let status: string;
    if (!inside) status = `${where}: the next pair leaves the string, so the palindrome is just "${word(win)}".`;
    else if (odd) status = `${where}: ${S[l]} ≠ ${S[r]}, so only "${word(win)}" itself.`;
    else status = `${where}: ${S[l]} ≠ ${S[r]}, so no even palindrome here.`;
    if (startBetter) status += ' Longest so far.';
    frames.push({
      win,
      pair: inside ? [l, r] : null,
      pairOk: false,
      center: inside ? null : i,
      centerLabel: label,
      centerKind: kind,
      tried,
      best,
      status,
    });
  }

  frames.push({
    win: best,
    pair: null,
    pairOk: false,
    center: null,
    centerLabel: '-',
    centerKind: '',
    tried,
    best,
    status: `Done: all ${tried} centers tried. The longest palindrome is "${word(best)}", found at the gap between the two c's. O(n²) time, O(1) space.`,
  });
  return frames;
}

const FRAMES = buildFrames();

export default function PalindromeViz({ catColors }: VizProps) {
  const { step, isPlaying, toggle, reset } = useStepper(FRAMES.length, 1100);
  const f = FRAMES[step];

  return (
    <VizFrame
      title="Expand Around Center"
      subtitle={`Longest palindromic substring of "${S}"`}
      catColors={catColors}
      isPlaying={isPlaying}
      onToggle={toggle}
      onReset={reset}
      status={f.status}
      explanation="Every palindrome grows from a letter or a gap. Stop at the first mismatch: 2n - 1 centers, O(1) space."
    >
      <View style={vizStyles.arrayRow}>
        {S.split('').map((ch, i) => {
          const inWin = !!f.win && i >= f.win[0] && i <= f.win[1];
          const inPair = !!f.pair && (f.pair[0] === i || f.pair[1] === i);
          const bad = inPair && !f.pairOk;
          let label = '';
          if (f.center === i) label = 'C';
          else if (f.pair && f.pair[0] === i) label = 'L';
          else if (f.pair && f.pair[1] === i) label = 'R';
          return (
            <ArrayCell
              key={i}
              value={ch}
              index={i}
              size={34}
              isHighlighted={inWin || bad}
              highlightColor={bad ? colors.error : catColors.color}
              isPointer={label !== ''}
              pointerLabel={label}
            />
          );
        })}
      </View>

      <View style={vizStyles.statsRow}>
        <StatBox
          label={f.centerKind ? `Center (${f.centerKind})` : 'Center'}
          value={f.centerLabel}
          color={catColors.color}
        />
        <StatBox label="Tried" value={`${f.tried} / ${2 * N - 1}`} color={colors.secondary} />
        <StatBox label="Longest" value={f.best ? `"${word(f.best)}"` : '-'} color={catColors.dark} />
      </View>
    </VizFrame>
  );
}
