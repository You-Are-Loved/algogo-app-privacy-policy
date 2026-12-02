// A rough layout model of a feed card, so the generator can deal cards that
// fit the phone at (nearly) full size. FitBox in cards.tsx still scales down a
// card that runs long, but past a point the text gets too small to read and
// the answer buttons too small to tap, so on short screens the dense kinds
// (code plus long answer options) are dealt shorter, or passed over.
//
// The numbers mirror the styles in cards.tsx (and CodeBlock, Badge,
// PrimaryButton, SecondaryButton). Change them together. The text measure is
// an estimate from average glyph widths, leaning slightly long so a card it
// calls a fit does fit.
import type { FeedItem } from './generator';

/**
 * Below this card height the card uses its tighter spacing (Frame in
 * cards.tsx): every phone but the largest, where a card has room to breathe.
 */
export const TIGHT_BELOW = 640;
export const isTight = (maxHeight: number) => maxHeight < TIGHT_BELOW;
/** Widest a card gets (pageInner in cards.tsx), and the page's side gutter. */
export const CARD_MAX_WIDTH = 560;
const PAGE_GUTTER = 16;
/** Option rows and line chips (cards.tsx), sized so that at the scales below they stay 44pt or more. */
export const OPTION_HEIGHT = 52;
export const CHIP_HEIGHT = 52;

/** The space a card gets: the page width and the card's tallest height. */
export interface CardRoom { width: number; maxHeight: number }

/** The card's spacing (Frame, FitBox and the footers in cards.tsx), roomy or tight. */
export function frameMetrics(maxHeight: number) {
  const tight = isTight(maxHeight);
  return {
    tight,
    /** Card padding on every side. */
    pad: tight ? 16 : 20,
    /** Icon tile in the card's header row. */
    tile: tight ? 36 : 40,
    /** Under the header row. */
    headGap: tight ? 8 : 16,
    /** Between the pieces of a card's body. */
    gap: tight ? 12 : 16,
    /** Above the footer (link row or button). */
    footGap: tight ? 8 : 16,
    /** The link row's rule-to-content padding and height. */
    linkPad: tight ? 4 : 12,
    linkHeight: tight ? 44 : 48,
  };
}

// ---------------------------------------------------------------- text

interface Font {
  size: number;
  line: number;
  weight?: 600 | 700 | 800;
  mono?: boolean;
  /** Size of `inline code` inside RichText. */
  codeSize?: number;
}

/** Average advance per character, as a share of the font size (SF Pro; Menlo is exact). */
const EM: Record<600 | 700 | 800, number> = { 600: 0.52, 700: 0.54, 800: 0.56 };
const MONO_EM = 0.602;

/** Lines a text wraps to: greedy word wrap, `code spans` kept whole as RichText does. */
export function lineCount(text: string, width: number, f: Font): number {
  const charW = f.size * (f.mono ? MONO_EM : EM[f.weight ?? 600]);
  const space = f.mono ? charW : f.size * 0.27;
  const codeW = (f.codeSize ?? 13) * MONO_EM;
  let lines = 0;
  for (const para of text.split('\n')) {
    const words = para.split(/(`[^`]+`)/).flatMap((part) =>
      /^`[^`]+`$/.test(part)
        ? [(part.length - 2) * codeW]
        : part.replace(/\*\*/g, '').split(/\s+/).filter(Boolean).map((w) => w.length * charW),
    );
    let used = 0;
    let n = 1;
    for (const w of words) {
      const add = used ? space + w : w;
      if (used && used + add > width) { n++; used = w; } else used += add;
      // A word wider than the line breaks across lines.
      while (used > width) { n++; used -= width; }
    }
    lines += n;
  }
  return lines;
}
const textH = (text: string, width: number, f: Font) => lineCount(text, width, f) * f.line;

const F = {
  prompt: { size: 20, line: 28.13, weight: 700, codeSize: 17 },
  promptSmall: { size: 16, line: 23.13, weight: 700, codeSize: 14 },
  subPrompt: { size: 16, line: 22, weight: 700 },
  title: { size: 24, line: 30.13, weight: 800 },
  body: { size: 14, line: 22.13, weight: 600 },
  tipBody: { size: 14, line: 22.13, weight: 600, codeSize: 14 },
  reading: { size: 17, line: 26.13, weight: 600, codeSize: 14 },
  answer: { size: 16, line: 25.13, weight: 600 },
  option: { size: 14, line: 20.13, weight: 600 },
  optionMono: { size: 14, line: 20.13, mono: true },
  resultTitle: { size: 14, line: 20.13, weight: 700 },
  resultText: { size: 14, line: 21.13, weight: 600 },
  claim: { size: 14, line: 22.13, weight: 600 },
  chip: { size: 12.5, line: 18.13, mono: true },
  match: { size: 13, line: 18.13, weight: 700 },
  hint: { size: 12, line: 18.13, weight: 600 },
} satisfies Record<string, Font>;

// ---------------------------------------------------------------- pieces

/** CodeBlock: a 42pt header, 12pt padding round the code, 20pt lines that never wrap. */
const codeH = (code: string) => 42 + 24 + code.replace(/\s+$/, '').split('\n').length * 20.13;

/** Options in cards.tsx: letter tile, 2pt border with a 4pt lip, 10pt apart. */
function optionsH(options: string[], width: number, opts: { mono?: boolean; answered?: boolean } = {}) {
  // Text sits beside the 30pt letter tile; once answered a 20pt mark joins it.
  const textW = width - 6 - 24 - 30 - 12 - (opts.answered ? 32 : 0);
  const font = opts.mono ? F.optionMono : F.option;
  return options.reduce((s, o) => s + Math.max(OPTION_HEIGHT, 26 + Math.max(30, textH(o, textW, font))), 0)
    + 10 * Math.max(0, options.length - 1);
}

/** ResultPanel: 12pt padding, 2pt border, an icon and title row, then the text. */
function resultH(title: string, text: string | undefined, width: number) {
  const inner = width - 28;
  const head = Math.max(20, textH(title, inner - 28, F.resultTitle));
  return 28 + head + (text ? 8 + textH(text, inner, F.resultText) : 0);
}

const longest = (list: string[]) => list.reduce((a, b) => (b.length > a.length ? b : a), '');

// ---------------------------------------------------------------- cards

/**
 * Natural height of the part of a card that FitBox holds, at content width
 * `w`: while it waits for an answer, and once answered (when nothing on it
 * needs tapping any more).
 */
function contentH(item: FeedItem, w: number, gap: number): { ask: number; done: number } {
  const stack = (...parts: number[]) => {
    const shown = parts.filter((p) => p > 0);
    return shown.reduce((s, p) => s + p, 0) + gap * Math.max(0, shown.length - 1);
  };
  switch (item.kind) {
    case 'choice': {
      const small = item.prompt.length > 110 || !!item.code || !!item.claim;
      const prompt = textH(item.prompt, w, small ? F.promptSmall : F.prompt);
      const claim = item.claim ? 27 + textH(item.claim, w - 27, F.claim) : 0;
      const code = item.code ? codeH(item.code.text) : 0;
      const ask = stack(prompt, claim, code, optionsH(item.options, w, { mono: item.monoOptions }));
      // Answered wrong: the right option and the one picked stay, with the explanation under them.
      const wrong = item.options.filter((_, i) => i !== item.correct);
      const done = stack(
        prompt, claim, code,
        optionsH([item.options[item.correct], longest(wrong)], w, { mono: item.monoOptions, answered: true }),
        resultH('Not quite', item.explanation, w),
      );
      return { ask, done };
    }
    case 'flip': {
      // Each face: 16pt padding, 2pt border with a 5pt lip, a badge, then text.
      const faceW = w - 36;
      const [title, ...rest] = item.front.split('\n\n');
      const front = 39 + 22 + 12 + textH(title, faceW, item.front.length > 150 ? F.promptSmall : F.prompt)
        + (rest.length ? 12 + textH(rest.join('\n\n'), faceW, F.body) : 0) + 12 + 16;
      const back = 39 + 22 + 12 + textH(item.back, faceW, item.back.length > 260 ? F.body : F.answer);
      const face = Math.max(front, back, 160);
      return { ask: face, done: face };
    }
    case 'order': {
      const title = textH(item.title, w, F.promptSmall);
      const loose = item.lines.slice(item.given);
      const chips = loose.reduce((s, l) => s + Math.max(CHIP_HEIGHT, 20.5 + textH(l.trim(), w - 27, F.chip)), 0)
        + 8 * (loose.length - 1);
      // Tallest at the start (every chip still loose) or at the end (all the code and the result).
      return {
        ask: stack(title, codeH(item.given ? item.lines.slice(0, item.given).join('\n') : '-'), chips),
        done: stack(title, codeH(item.lines.join('\n')), resultH('In order, with 2 wrong taps', undefined, w)),
      };
    }
    case 'match': {
      const cellW = (w - 8) / 2 - 28;
      const rows = item.left.reduce(
        (s, l, i) => s + Math.max(56, 22 + Math.max(textH(l, cellW, F.match), textH(item.right[i], cellW, F.match))),
        0,
      ) + 8 * (item.left.length - 1);
      const title = textH(item.title, w, F.promptSmall);
      return {
        ask: stack(title, rows, textH('Tap an item on the left, then its partner on the right.', w, F.hint)),
        done: stack(title, rows, resultH('All four, with 2 misses', undefined, w)),
      };
    }
    case 'problem': {
      // The badge row pulls the title 8pt closer; the question 4pt closer to its options.
      const head = [22, textH(item.title, w, F.title), textH(item.excerpt, w, F.body)];
      if (item.quiz) {
        const q = item.quiz;
        const wrong = q.options.filter((_, i) => i !== q.correct);
        const sub = textH(q.prompt, w, F.subPrompt);
        return {
          ask: stack(...head, sub, optionsH(q.options, w)) - 12,
          done: stack(
            ...head, sub,
            optionsH([q.options[q.correct], longest(wrong)], w, { answered: true }),
            resultH(`Not quite: it is ${q.options[q.correct]}`, item.approach, w),
          ) - 12,
        };
      }
      if (item.approach) {
        return { ask: stack(...head, 50) - 8, done: stack(...head, resultH('A nudge', item.approach, w)) - 8 };
      }
      return { ask: stack(...head) - 8, done: stack(...head) - 8 };
    }
    case 'tip': {
      const h = stack(
        textH(item.title, w, F.title),
        textH(item.text, w, item.text.length < 200 && !item.code ? F.reading : F.tipBody),
        item.code ? codeH(item.code.text) : 0,
      );
      return { ask: h, done: h };
    }
    case 'upsell':
      return { ask: 0, done: 0 };
  }
}

/**
 * The least a card may be scaled while it waits for a tap: tap targets stay
 * at 44pt or more (answer options and line chips are 52pt, matching cells
 * 56pt) and body text stays above 11pt.
 */
function askScale(item: FeedItem): number {
  switch (item.kind) {
    case 'choice':
    case 'problem':
    case 'order': return 0.85;
    default: return 0.8;
  }
}
/** Once answered nothing on the card needs tapping, so only the text size counts. */
const READ_SCALE = 0.78;

/** How far FitBox would shrink this card while it waits for an answer, and once answered (1 is full size). */
export function fitScales(item: FeedItem, room: CardRoom): { ask: number; done: number } {
  if (item.kind === 'upsell') return { ask: 1, done: 1 };
  const m = frameMetrics(room.maxHeight);
  const cardW = Math.min(room.width - 2 * PAGE_GUTTER, CARD_MAX_WIDTH);
  const w = cardW - 2 * m.pad - 3;
  // Header row: the tile, or the two lines of text beside it if taller.
  const head = Math.max(m.tile, 37) + m.headGap;
  // The link row, or the problem card's Solve button, under the content.
  const footer = !item.link ? 0 : m.footGap + (item.kind === 'problem' ? 52 : m.linkHeight);
  const space = room.maxHeight - (2 * m.pad + 5.5) - head - footer;
  const need = contentH(item, w, m.gap);
  const scale = (h: number) => (h <= 0 ? 1 : Math.max(0, Math.min(1, space / h)));
  return { ask: scale(need.ask), done: scale(need.done) };
}

/** At least 1 when the card fits this phone without shrinking past a usable size, in either state. */
export function fitScore(item: FeedItem, room: CardRoom): number {
  const s = fitScales(item, room);
  return Math.min(s.ask / askScale(item), s.done / READ_SCALE);
}
