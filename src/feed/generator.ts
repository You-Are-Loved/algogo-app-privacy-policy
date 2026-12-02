// Builds the endless feed. Nothing here touches the network: every card is
// either lifted from the bundled banks (quiz questions, flashcards, lessons,
// practice problems, pattern articles) or generated on the device from them
// (true/false checks, fill-the-blank code, line ordering, matching, bug
// diagnosis, missing-component puzzles, pattern recognition).
import { Ionicons } from '@expo/vector-icons';
import { ContentType, getCategoriesByType } from '../data/allCategories';
import { Category, Flashcard, QuizQuestion } from '../types';
import { blind75, blind75Topics, Blind75Problem } from '../data/blind75';
import { BugFixProblem, CodeTrack, codeProblemsForTrack, kindOf } from '../data/bugFixes';
import { sqlProblems } from '../data/sqlProblems';
import { reactProblems } from '../data/reactProblems';
import { componentCatalog, ComponentType, systemDesignProblems, SystemDesignProblem } from '../data/systemDesign';
import { patternArticles, articleFor } from '../data/articles';
import { categoryMeta, FREE_LIMIT, PracticeCategoryKey, ProblemRoute } from '../data/practiceIndex';
import { categoryColors, colors } from '../theme';
import { CardRoom, fitScore } from './fit';
import { Role } from './roles';

type Icon = keyof typeof Ionicons.glyphMap;

/** For free accounts, one card in this many invites an upgrade. */
const UPSELL_EVERY = 9;

export type FeedLink =
  | { type: 'study'; slug: string; label: string }
  | { type: 'problem'; route: ProblemRoute; id: string; number: number; label: string };

interface Base {
  /** Unique within the session (a card can come round again later). */
  id: string;
  /** Stable key remembered across sessions so fresh cards come first. */
  key: string;
  /** Accent colour for the card: icon tiles and tinted panels. */
  tint: string;
  /** The darker shade of the tint: icons on a tinted tile and the code block header. */
  dark: string;
  /** Where the material comes from, e.g. "React · Hooks". */
  source: string;
  icon: Icon;
  link?: FeedLink;
}

/** A code snippet as the card shows it, in the study CodeBlock. */
export interface FeedCode {
  text: string;
  /** Small label in the code block header: "Python", "SQL", "Example Code". */
  label: string;
  /** Only real Python gets Python comment rules (`//` is floor division there). */
  python?: boolean;
}

/** A small multiple-choice question asked on a problem card itself. */
export interface InlineQuestion {
  prompt: string;
  options: string[];
  correct: number;
}

export type FeedItem = Base &
  (
    | {
        kind: 'choice';
        /** Small label above the prompt: "Quick quiz", "Fill the blank"… */
        kicker: string;
        prompt: string;
        /** Extra text shown in a quote box under the prompt (true/false claims). */
        claim?: string;
        code?: FeedCode;
        options: string[];
        correct: number;
        /** Options are code tokens and should be set in monospace. */
        monoOptions?: boolean;
        explanation?: string;
      }
    | { kind: 'flip'; front: string; back: string }
    | {
        kind: 'order'; title: string; lines: string[];
        /** The loose lines, by index into `lines`, in the order the chips show them. */
        start: number[];
        codeLabel: string; python: boolean;
        /** One number per line: lines sharing a number may be placed in either order. */
        groups: number[];
        /** How many leading lines start out already in place (a shorter version for small phones). */
        given: number;
      }
    | { kind: 'match'; title: string; left: string[]; right: string[]; /** right[answer[i]] belongs to left[i] */ answer: number[] }
    | {
        kind: 'problem'; title: string; difficulty?: string; number: number; excerpt: string;
        /** A nudge toward the solution, shown once the inline question is answered. */
        approach?: string;
        /** Something to do on the card before opening the editor. */
        quiz?: InlineQuestion;
      }
    | { kind: 'tip'; kicker: string; title: string; text: string; code?: FeedCode }
    | { kind: 'upsell' }
  );
export type FeedKind = FeedItem['kind'];
export type ItemOf<K extends FeedKind> = Extract<FeedItem, { kind: K }>;

// ---------------------------------------------------------------- utilities

export function shuffle<T>(list: readonly T[]): T[] {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const any = <T,>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];
const sample = <T,>(list: readonly T[], count: number): T[] => shuffle(list).slice(0, count);

/** Deals unseen entries first; once everything has been shown it all becomes new again. */
class FreshBag<T> {
  private pile: T[] = [];
  constructor(private items: T[], private keyOf: (item: T) => string, private seen: Set<string>) {}
  get size() { return this.items.length; }
  draw(): T | null {
    if (!this.items.length) return null;
    if (!this.pile.length) {
      const fresh = this.items.filter((i) => !this.seen.has(this.keyOf(i)));
      if (!fresh.length) this.items.forEach((i) => this.seen.delete(this.keyOf(i)));
      this.pile = shuffle(fresh.length ? fresh : this.items);
    }
    return this.pile.pop() ?? null;
  }
}

/**
 * Cuts a shortened text back to before an unclosed `code` span or **bold**
 * run, so RichText never shows a stray backtick or asterisks.
 */
function closeMarks(text: string): string {
  let t = text;
  // An unclosed code span: cut back to before its opening backtick.
  if (t.split('`').length % 2 === 0) t = t.slice(0, t.lastIndexOf('`')).trimEnd();
  // An unclosed bold run, counting only marks outside code spans (`4 ** k` is code).
  const bold = [...t.matchAll(/`[^`]*`|\*\*/g)].filter((m) => m[0] === '**');
  if (bold.length % 2 === 1) t = t.slice(0, bold[bold.length - 1].index ?? t.length).trimEnd();
  return t;
}
/** Ends a text cut mid-sentence with an ellipsis, minus any dangling comma or bracket. */
const trail = (text: string) => `${text.replace(/[\s,;:([\-–—]+$/, '')}…`;

/** First `limit` characters, cut back to the end of a sentence where possible. */
export function excerpt(text: string, limit: number): string {
  const clean = text.replace(/\n{2,}/g, '\n').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'), cut.lastIndexOf('? '));
  const atStop = stop > limit * 0.5;
  const space = cut.lastIndexOf(' ');
  const body = atStop ? cut.slice(0, stop + 1) : cut.slice(0, space > 0 ? space : limit);
  const closed = closeMarks(body);
  return atStop && closed === body ? body : trail(closed);
}

/** Where the first sentence ends: . ! or ? before a space, but not an ellipsis ("'0', '1', ...") or "e.g.". */
function sentenceEnd(text: string): number {
  const end = /[.!?](?=\s|$)/g;
  for (let m = end.exec(text); m; m = end.exec(text)) {
    const before = text.slice(Math.max(0, m.index - 4), m.index);
    if (m[0] === '.' && /(\.|\be\.g|\bi\.e|\bvs)$/.test(before)) continue;
    return m.index;
  }
  return -1;
}

const firstSentence = (text: string, limit = 170): string => {
  const one = text.replace(/\s+/g, ' ').trim();
  const stop = sentenceEnd(one);
  const s = stop > 20 ? one.slice(0, stop + 1) : one;
  if (s.length <= limit && closeMarks(s) === s) return s;
  const space = s.lastIndexOf(' ', limit);
  const cut = s.length > limit ? s.slice(0, space > 0 ? space : limit) : s;
  return trail(closeMarks(cut));
};

/** Adds a full stop unless the text already ends a sentence ("What is a Window Function?"). */
const sentence = (text: string) => (/[.?!…:]$/.test(text.trim()) ? text.trim() : `${text.trim()}.`);

const tintOf = (cat: Category) => categoryColors[cat.id]?.color ?? cat.color;
const darkOf = (cat: Category) => categoryColors[cat.id]?.dark ?? cat.color;
/** Problem topics too broad to stand as an answer ("Basics", "Advanced"). */
const VAGUE_TOPIC = /^(basics|advanced|misc|general|other|fundamentals|web service)$/i;
const codeLines = (code: string) => code.replace(/\s+$/, '').split('\n').filter((l) => l.trim().length > 0);
/** Options that point at the others ("Both", "Neither"): such a set must stay whole. */
const LINKED_OPTION = /^(both|neither|all of|none of|any of)\b/i;

// ---------------------------------------------------------------- trim levels

/**
 * A drawn card, built at a trim level: 0 is the full card, and each level
 * after it is shorter (fewer options, a shorter excerpt, a smaller code
 * window) for phones without the room. Null when there is no such version.
 */
type Build = (level: number) => FeedItem | null;
const LEVELS = 3;
/** A card with only one version. */
const once = (item: FeedItem | null): Build | null => (item ? (level) => (level === 0 ? item : null) : null);
/** The value for a trim level from a list running from the full card to the tightest. */
const at = <T,>(level: number, values: readonly T[]): T => values[Math.min(level, values.length - 1)];

// ---------------------------------------------------------------- fill-the-blank

/** Tokens that can be blanked, grouped with the alternatives offered next to them. */
const PY_GROUPS: string[][] = [
  ['+=', '-='],
  ['while', 'if', 'for'],
  ['max', 'min', 'sum', 'len'],
  ['heappush', 'heappop'],
  ['append', 'pop', 'popleft', 'appendleft'],
  ['left', 'right'],
  ['and', 'or'],
  ['return', 'break', 'continue'],
];
const SQL_GROUPS: string[][] = [
  ['LEFT JOIN', 'JOIN', 'CROSS JOIN'],
  ['WHERE', 'HAVING'],
  ['GROUP BY', 'ORDER BY', 'PARTITION BY'],
  ['COUNT', 'SUM', 'AVG', 'MAX', 'MIN'],
  ['ASC', 'DESC'],
  ['UNION ALL', 'UNION', 'INTERSECT', 'EXCEPT'],
  ['ROW_NUMBER', 'RANK', 'DENSE_RANK'],
  ['IS NULL', 'IS NOT NULL'],
];
const JS_GROUPS: string[][] = [
  ['useState', 'useEffect', 'useRef', 'useMemo', 'useCallback', 'useReducer', 'useContext'],
  ['map', 'filter', 'reduce', 'forEach'],
  ['===', '!=='],
  ['await', 'return'],
  ['push', 'pop', 'shift', 'unshift'],
];

type Lang = 'python' | 'sql' | 'js';
const GROUPS: Record<Lang, string[][]> = { python: PY_GROUPS, sql: SQL_GROUPS, js: JS_GROUPS };
const COMMENT: Record<Lang, RegExp> = { python: /^\s*#/, sql: /^\s*--/, js: /^\s*(\/\/|\/\*|\*)/ };
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const tokenRe = (token: string) =>
  /^\w/.test(token) ? new RegExp(`\\b${escapeRe(token).replace(/ /g, '\\s+')}\\b`) : new RegExp(`(?<=\\s)${escapeRe(token)}(?=\\s)`);

/** Where the blank goes: the line, the token's start in it and the matched text's length. */
interface Blank { line: number; token: string; options: string[]; index: number; length: number }

function findBlank(lines: string[], lang: Lang): Blank | null {
  const found: Blank[] = [];
  lines.forEach((line, i) => {
    if (COMMENT[lang].test(line)) return;
    for (const group of GROUPS[lang]) {
      const hits = group.filter((t) => tokenRe(t).test(line));
      // "JOIN" also matches inside "LEFT JOIN": keep only the longest reading.
      const real = hits.filter((t) => !hits.some((o) => o !== t && o.includes(t)));
      if (real.length !== 1) continue;
      const m = tokenRe(real[0]).exec(line);
      if (m) found.push({ line: i, token: real[0], options: group, index: m.index, length: m[0].length });
    }
  });
  return found.length ? any(found) : null;
}

// ---------------------------------------------------------------- line ordering

/** The lines a learner places: real code, without comment-only lines (nothing fixes where those go). */
const orderLines = (code: string, lang: Lang) => codeLines(code).filter((l) => !COMMENT[lang].test(l));

/** One-line declarations, which can trade places when neither uses the other. */
const DECLARATION: Record<Lang, RegExp | null> = {
  js: /^(?:const|let|var)\s+([\w$]+|\[[^\]]*\]|\{[^}]*\})\s*=(?!=)(.*)$/,
  python: /^([A-Za-z_]\w*(?:\s*,\s*[A-Za-z_]\w*)*)\s*=(?!=)(.*)$/,
  sql: null,
};
/** Calls that change state: two lines making them cannot trade places. */
const SIDE_EFFECT = /\.(pop|popleft|shift|unshift|push|append|appendleft|add|remove|discard|insert|extend|update|clear|splice|sort|reverse|set|delete|next|read\w*|write\w*|send)\s*\(|\b(next|input|print|heappop|heappush|await|yield)\b/;
const balanced = (line: string) => {
  let depth = 0;
  for (const ch of line) {
    if ('([{'.includes(ch)) depth++;
    else if (')]}'.includes(ch) && --depth < 0) return false;
  }
  return depth === 0;
};

/**
 * Which lines may go in either order: a run of complete one-line declarations
 * at the same indent, none of which reads or redeclares a name another in the
 * run declares (two `useCallback`s, `count = 0` beside `best = 0`). Every
 * other line keeps its own place.
 */
function swapGroups(lines: string[], lang: Lang): number[] {
  const groups = lines.map((_, i) => i);
  const re = DECLARATION[lang];
  if (!re) return groups;
  const indent = (l: string) => l.length - l.trimStart().length;
  const uses = (text: string, name: string) => new RegExp(`(^|[^\\w$])${escapeRe(name)}([^\\w$]|$)`).test(text);
  let start = -1;
  let declared: string[] = [];
  let reads: string[] = [];
  lines.forEach((line, i) => {
    const m = re.exec(line.trim());
    if (!m || !balanced(line) || SIDE_EFFECT.test(m[2])) { start = -1; declared = []; reads = []; return; }
    const names: string[] = m[1].match(/[A-Za-z_$][\w$]*/g) ?? [];
    const joins = start >= 0
      && indent(line) === indent(lines[start])
      && !declared.some((n) => uses(m[2], n) || names.includes(n))
      && !names.some((n) => reads.some((r) => uses(r, n)));
    if (joins) groups[i] = groups[start];
    else { start = i; declared = []; reads = []; }
    declared.push(...names);
    reads.push(m[2]);
  });
  return groups;
}

interface Snippet {
  key: string;
  code: string;
  lang: Lang;
  /** Header label for the code block. */
  label: string;
  /** What the code does: shown as the prompt. */
  about: string;
  source: string;
  tint: string;
  dark: string;
  icon: Icon;
  link?: FeedLink;
}

// ---------------------------------------------------------------- generator

type Slot = 'quiz' | 'truth' | 'flip' | 'cloze' | 'pattern' | 'diagnose' | 'design' | 'order' | 'match' | 'problem' | 'tip';
const WEIGHTS: Record<Slot, number> = {
  quiz: 5, truth: 2.4, flip: 2.2, cloze: 2.6, pattern: 1.5, diagnose: 1.6, design: 1.2, order: 1.5, match: 1.2, problem: 1.5, tip: 1.8,
};
/** Cards you only read. The feed never deals more than two of these in a row. */
const READING = new Set<Slot>(['flip', 'tip', 'problem']);

interface StudyEntry<T> { cat: Category; type: ContentType; item: T }
/** A card from a prebuilt list, with its versions for each trim level. */
interface Source { key: string; build: Build }

const UPSELL = (n: number): FeedItem => ({
  kind: 'upsell', id: `u${n}`, key: 'upsell', tint: colors.primary, dark: colors.primaryDark, source: 'Every topic and problem', icon: 'sparkles-outline',
});

const componentLabel = (c: ComponentType) => componentCatalog[c].label;

/**
 * Components to offer as wrong answers in a design question: ones the design
 * does not need, from outside its palette where possible. The palette holds
 * optional pieces a good design might still use (the URL shortener's load
 * balancer), so offering one as wrong would be unfair.
 */
function designDecoys(p: SystemDesignProblem, answer: ComponentType): string[] {
  const unused = (Object.keys(componentCatalog) as ComponentType[]).filter((c) => !p.requiredComponents.includes(c));
  const names = (list: ComponentType[]) => [...new Set(list.map(componentLabel))].filter((l) => l !== componentLabel(answer));
  const far = names(unused.filter((c) => !p.palette.includes(c)));
  return far.length >= 2 ? far : names(unused);
}

/** "Which piece does this design need?": one required component, two it can do without. */
function componentQuestion(p: SystemDesignProblem): InlineQuestion | undefined {
  const needed = p.requiredComponents.filter((c) => c !== 'client');
  if (!needed.length) return undefined;
  const answer = any(needed);
  const decoys = designDecoys(p, answer);
  if (decoys.length < 2) return undefined;
  const options = shuffle([componentLabel(answer), ...sample(decoys, 2)]);
  return { prompt: 'Which piece does this design need?', options, correct: options.indexOf(componentLabel(answer)) };
}

export class FeedGenerator {
  private n = 0;
  private recent: Slot[] = [];
  private dead = new Set<Slot>();
  private sinceUpsell = 0;
  private seen: Set<string>;

  private cats: Category[] = [];
  private typeOf = new Map<string, ContentType>();
  private typeWeights: [ContentType, number][] = [];
  private quizBags = new Map<ContentType, FreshBag<StudyEntry<QuizQuestion>>>();
  private cardBags = new Map<ContentType, FreshBag<StudyEntry<Flashcard>>>();
  private truthBags = new Map<ContentType, FreshBag<StudyEntry<Flashcard>>>();
  private tipBag: FreshBag<Source>;
  private snippetBag: FreshBag<Snippet>;
  private orderBag: FreshBag<Snippet>;
  private patternBag: FreshBag<Blind75Problem>;
  private diagnoseBag: FreshBag<BugFixProblem>;
  private designBag: FreshBag<SystemDesignProblem>;
  private problemBag: FreshBag<Source>;
  private matchCats: Category[] = [];
  private patternPairs: { name: string; tagline: string }[] = [];

  /**
   * @param room The space a card gets on this phone. With it, cards too tall
   *   to show at a readable size are dealt shorter, or passed over.
   */
  constructor(private role: Role, private subscribed: boolean, seenKeys: string[], private room?: CardRoom) {
    this.seen = new Set(seenKeys);
    const open = (number: number) => subscribed || number <= FREE_LIMIT;
    const practice = new Set<PracticeCategoryKey>(role.practice);

    // ---- study tracks
    for (const [type, weight] of Object.entries(role.study) as [ContentType, number][]) {
      const cats = getCategoriesByType(type).filter((c) => subscribed || !c.premium);
      if (!cats.length) continue;
      this.typeWeights.push([type, weight]);
      cats.forEach((c) => { this.cats.push(c); this.typeOf.set(c.id, type); });
      const entries = <T,>(pick: (c: Category) => T[]) => cats.flatMap((cat) => pick(cat).map((item) => ({ cat, type, item })));
      this.quizBags.set(type, new FreshBag(entries((c) => c.quizQuestions), (e) => `quiz:${e.cat.id}:${e.item.id}`, this.seen));
      this.cardBags.set(type, new FreshBag(entries((c) => c.flashcards), (e) => `flip:${e.cat.id}:${e.item.id}`, this.seen));
      this.truthBags.set(type, new FreshBag(
        entries((c) => (c.flashcards.length > 1 ? c.flashcards.filter((f) => f.back.length <= 340) : [])),
        (e) => `truth:${e.cat.id}:${e.item.id}`, this.seen,
      ));
    }
    const hasAlgorithms = this.typeWeights.some(([t]) => t === 'algorithms');
    const openSlugs = new Set(this.cats.map((c) => c.slug));
    const articles = hasAlgorithms ? patternArticles.filter((a) => openSlugs.has(a.slug)) : [];
    const catBySlug = new Map(this.cats.map((c) => [c.slug, c]));

    // ---- reading cards: lessons, pitfalls, rules of thumb
    const tips: Source[] = [];
    const tip = (key: string, cat: Category, kicker: string, title: string, text: string, limit: number, code?: string) =>
      tips.push({
        key,
        build: (level) => {
          // Shorter text first, then the example code goes.
          if (level === 2 && !code) return null;
          return {
            kind: 'tip', id: '', key, tint: tintOf(cat), dark: darkOf(cat), source: cat.name, icon: 'bulb-outline', kicker, title,
            text: excerpt(text, level === 0 ? limit : Math.min(limit, 220)),
            code: code && level < 2 ? { text: code.replace(/\s+$/, ''), label: 'Example Code' } : undefined,
            link: { type: 'study', slug: cat.slug, label: articleFor(cat.slug) ? 'Read the article' : 'Open the topic' },
          };
        },
      });
    for (const a of articles) {
      const cat = catBySlug.get(a.slug)!;
      a.pitfalls.forEach((p, i) => tip(`tip:${a.slug}:pit${i}`, cat, 'Pitfall', cat.name, p, Infinity));
      a.whenToUse.forEach((s, i) => tip(`tip:${a.slug}:when${i}`, cat, 'Spot the pattern', `Reach for ${cat.name} when…`, s, Infinity));
      a.howItWorks.forEach((b, i) => { if (b.type === 'callout') tip(`tip:${a.slug}:call${i}`, cat, 'Rule of thumb', b.title, b.text, Infinity); });
    }
    for (const cat of this.cats) {
      cat.learnContent.forEach((s, i) => {
        const short = s.codeExample && codeLines(s.codeExample).length <= 8 ? s.codeExample : undefined;
        tip(`tip:${cat.id}:learn${s.id ?? i}`, cat, 'Lesson', s.title, s.content, short ? 260 : 400, short);
      });
    }
    this.tipBag = new FreshBag(tips, (t) => t.key, this.seen);

    // ---- code snippets for fill-the-blank and line ordering
    const snippets: Snippet[] = [];
    for (const a of articles) {
      const cat = catBySlug.get(a.slug)!;
      const link: FeedLink = { type: 'study', slug: a.slug, label: 'Read the article' };
      const add = (key: string, code: string, about: string) =>
        snippets.push({ key, code, lang: 'python', label: 'Python', about, source: cat.name, tint: tintOf(cat), dark: darkOf(cat), icon: 'code-slash-outline', link });
      a.howItWorks.forEach((b, i) => { if (b.type === 'code') add(`${a.slug}:code${i}`, b.code, b.caption ?? `${cat.name}: the core loop.`); });
      a.variations.forEach((v, i) => { if (v.code) add(`${a.slug}:var${i}`, v.code, `${cat.name} variation: ${v.name}.`); });
    }
    if (practice.has('sql')) {
      const meta = categoryMeta('sql');
      sqlProblems.filter((p) => open(p.number)).forEach((p) => snippets.push({
        key: `sql:${p.id}`, code: p.solution, lang: 'sql', label: 'SQL', about: excerpt(p.statement, 180), source: `SQL · ${p.topic}`,
        tint: meta.color, dark: meta.color, icon: meta.icon,
        link: { type: 'problem', route: 'SqlProblem', id: p.id, number: p.number, label: 'Write it yourself' },
      }));
    }
    if (practice.has('react')) {
      const meta = categoryMeta('react');
      reactProblems.filter((p) => open(p.number)).forEach((p) => snippets.push({
        key: `react:${p.id}`, code: p.solution, lang: 'js', label: 'React', about: excerpt(p.statement, 180), source: `React · ${p.topic}`,
        tint: meta.color, dark: meta.color, icon: meta.icon,
        link: { type: 'problem', route: 'ReactProblem', id: p.id, number: p.number, label: 'Build it yourself' },
      }));
    }
    for (const cat of this.cats) {
      const type = this.typeOf.get(cat.id)!;
      const lang: Lang | null = type === 'sql' ? 'sql' : type === 'web' || type === 'backend' ? 'js' : null;
      if (!lang) continue;
      cat.learnContent.forEach((s, i) => {
        if (!s.codeExample) return;
        snippets.push({
          key: `learn:${cat.id}:${s.id ?? i}`, code: s.codeExample, lang, label: lang === 'sql' ? 'SQL' : 'Example Code', about: sentence(s.title),
          source: cat.name, tint: tintOf(cat), dark: darkOf(cat), icon: 'code-slash-outline',
          link: { type: 'study', slug: cat.slug, label: 'Open the topic' },
        });
      });
    }
    this.snippetBag = new FreshBag(snippets, (s) => `cloze:${s.key}`, this.seen);
    this.orderBag = new FreshBag(
      snippets.filter((s) => { const lines = orderLines(s.code, s.lang); return lines.length >= 4 && lines.length <= 8 && new Set(lines).size === lines.length; }),
      (s) => `order:${s.key}`, this.seen,
    );

    // ---- practice problems
    const algos = practice.has('algorithms') ? blind75.filter((p) => open(p.number)) : [];
    this.patternBag = new FreshBag(algos.length >= 4 ? algos : [], (p) => `pattern:${p.id}`, this.seen);

    const tracks = (['javascript', 'swift', 'kotlin', 'node', 'python', 'java'] as CodeTrack[]).filter((t) => practice.has(t));
    const debug = tracks.flatMap((t) => codeProblemsForTrack(t).filter((p) => kindOf(p) === 'debug' && open(p.number)));
    this.diagnoseBag = new FreshBag(
      debug.filter((p) => p.explanation && p.buggyCode.replace(/\s+$/, '').split('\n').length <= 10),
      (p) => `diagnose:${p.id}`, this.seen,
    );

    const designs = practice.has('system-design') ? systemDesignProblems.filter((p) => open(p.number) && p.requiredComponents.length >= 3) : [];
    this.designBag = new FreshBag(designs, (p) => `design:${p.id}`, this.seen);

    // Topic names per practice category, from the whole bank (locked problems
    // included): they only serve as answer choices on a problem card.
    const topicsOf = (list: { topic: string }[]) => [...new Set(list.map((p) => p.topic))].filter((t) => !VAGUE_TOPIC.test(t));
    const topicPool = new Map<PracticeCategoryKey, string[]>([
      ['algorithms', blind75Topics],
      ['sql', topicsOf(sqlProblems)],
      ['react', topicsOf(reactProblems)],
      ...tracks.map((t) => [t, topicsOf(codeProblemsForTrack(t))] as [PracticeCategoryKey, string[]]),
    ]);
    const topicQuestion = (category: PracticeCategoryKey, topic: string): InlineQuestion | undefined => {
      const pool = (topicPool.get(category) ?? []).filter((t) => t !== topic);
      if (VAGUE_TOPIC.test(topic) || pool.length < 2) return undefined;
      const options = shuffle([topic, ...sample(pool, 2)]);
      return {
        prompt: category === 'algorithms' ? 'Which approach fits?' : 'What is this one mostly about?',
        options, correct: options.indexOf(topic),
      };
    };

    const problems: Source[] = [];
    const problem = (
      category: PracticeCategoryKey, route: ProblemRoute,
      p: { id: string; number: number; title: string; topic: string; difficulty?: string }, text: string, approach?: string,
      quiz?: InlineQuestion,
    ) => {
      const meta = categoryMeta(category);
      const asksTopic = !quiz;
      const question = quiz ?? topicQuestion(category, p.topic);
      const key = `problem:${route}:${p.id}`;
      problems.push({
        key,
        build: (level) => ({
          kind: 'problem', id: '', key, tint: meta.color, dark: meta.color, icon: meta.icon,
          // When the card asks for the topic, the header must not show it.
          source: asksTopic && question ? meta.label : `${meta.label} · ${p.topic}`,
          title: p.title, difficulty: p.difficulty, number: p.number,
          excerpt: excerpt(text, at(level, [220, 140, 90])),
          approach: approach ? excerpt(approach, at(level, [240, 160, 110])) : undefined,
          quiz: question,
          link: { type: 'problem', route, id: p.id, number: p.number, label: 'Solve it' },
        }),
      });
    };
    algos.forEach((p) => problem('algorithms', 'Problem', p, p.statement, p.explanation));
    tracks.forEach((t) => codeProblemsForTrack(t).filter((p) => open(p.number)).forEach((p) => problem(t, 'BugFix', p, p.statement, p.hint)));
    if (practice.has('sql')) sqlProblems.filter((p) => open(p.number)).forEach((p) => problem('sql', 'SqlProblem', p, p.statement, p.hint));
    if (practice.has('react')) reactProblems.filter((p) => open(p.number)).forEach((p) => problem('react', 'ReactProblem', p, p.statement, p.hint));
    designs.forEach((p) => problem('system-design', 'SystemDesign', p, p.prompt, p.hints[0], componentQuestion(p)));
    this.problemBag = new FreshBag(problems, (p) => p.key, this.seen);

    // ---- matching
    this.patternPairs = articles.length >= 4 ? articles.map((a) => ({ name: catBySlug.get(a.slug)!.name, tagline: a.tagline })) : [];
    this.matchCats = this.cats.filter((c) => this.matchable(c).length >= 4);
  }

  /** The phone's room changed (rotation, a new measurement): later cards are sized for it. */
  setRoom(room: CardRoom | undefined) {
    this.room = room;
  }

  /** Quiz questions short enough to sit in a matching column, one per distinct answer. */
  private matchable(cat: Category): { q: string; a: string }[] {
    const out = new Map<string, string>();
    for (const q of cat.quizQuestions) {
      const a = q.options[q.correctAnswer];
      if (q.question.length <= 95 && a && a.length <= 46 && !out.has(a)) out.set(a, q.question);
    }
    return [...out].map(([a, q]) => ({ q, a }));
  }

  next(count: number): FeedItem[] {
    return Array.from({ length: count }, () => this.one());
  }

  private pickType(has: (t: ContentType) => boolean): ContentType | null {
    const options = this.typeWeights.filter(([t]) => has(t));
    let roll = Math.random() * options.reduce((s, [, w]) => s + w, 0);
    for (const [t, w] of options) { roll -= w; if (roll <= 0) return t; }
    return options[0]?.[0] ?? null;
  }

  /** At least 1 when the card fits this phone without shrinking past a readable size. */
  private fit(item: FeedItem): number {
    return this.room ? fitScore(item, this.room) : 1;
  }

  private deal(made: FeedItem, slot: Slot): FeedItem {
    this.recent = [...this.recent.slice(-3), slot];
    return { ...made, id: `${made.key}#${this.n}` };
  }

  private one(): FeedItem {
    this.n++;
    if (!this.subscribed && ++this.sinceUpsell >= UPSELL_EVERY) {
      this.sinceUpsell = 0;
      return UPSELL(this.n);
    }
    const last = this.recent[this.recent.length - 1];
    const readingRun = this.recent.slice(-2).length === 2 && this.recent.slice(-2).every((s) => READING.has(s));
    // The card that came closest to fitting, in case none does.
    let best: { item: FeedItem; slot: Slot; fit: number } | null = null;
    for (let attempt = 0; attempt < 24; attempt++) {
      const allowed = (Object.keys(WEIGHTS) as Slot[]).filter(
        (s) => !this.dead.has(s) && (attempt > 12 || (s !== last && !(readingRun && READING.has(s)))),
      );
      if (!allowed.length) break;
      let roll = Math.random() * allowed.reduce((sum, s) => sum + WEIGHTS[s], 0);
      let slot = allowed[0];
      for (const s of allowed) { roll -= WEIGHTS[s]; if (roll <= 0) { slot = s; break; } }
      // The full card if it fits, else a shorter version of it. A card with no
      // version that fits goes back unseen and another of the same kind is
      // drawn, a few times, so small phones keep much the same mix.
      for (let draw = 0; draw < 3; draw++) {
        const build = this.make(slot);
        if (!build) { this.dead.add(slot); break; }
        for (let level = 0; level < LEVELS; level++) {
          const made = build(level);
          if (!made) break;
          const fit = this.fit(made);
          if (fit >= 1) return this.deal(made, slot);
          if (!best || fit > best.fit) best = { item: made, slot, fit };
        }
      }
    }
    // Nothing fit at a readable size: deal the closest, which FitBox shrinks a little further.
    if (best) return this.deal(best.item, best.slot);
    // Nothing could be dealt (an empty role): fall back to an invitation to explore.
    return UPSELL(this.n);
  }

  private make(slot: Slot): Build | null {
    switch (slot) {
      case 'quiz': return this.quiz();
      case 'truth': return this.truth();
      case 'flip': return this.flip();
      case 'cloze': return this.cloze();
      case 'pattern': return this.pattern();
      case 'diagnose': return this.diagnose();
      case 'design': return this.design();
      case 'order': return this.order();
      case 'match': return this.match();
      case 'problem': return this.problemBag.draw()?.build ?? null;
      case 'tip': return this.tipBag.draw()?.build ?? null;
    }
  }

  private studyLink(cat: Category): FeedLink {
    return { type: 'study', slug: cat.slug, label: articleFor(cat.slug) ? 'Read the article' : 'Open the topic' };
  }

  private quiz(): Build | null {
    const type = this.pickType((t) => (this.quizBags.get(t)?.size ?? 0) > 0);
    const e = type && this.quizBags.get(type)!.draw();
    if (!e) return null;
    const q = e.item;
    const order = shuffle(q.options.map((_, i) => i));
    // Shorter versions drop one wrong option, unless an option refers to the others.
    const canDrop = q.options.length > 3 && !q.options.some((o) => LINKED_OPTION.test(o));
    const dropped = order.find((i) => i !== q.correctAnswer);
    return (level) => {
      const shown = level > 0 && canDrop ? order.filter((i) => i !== dropped) : order;
      return {
        kind: 'choice', id: '', key: `quiz:${e.cat.id}:${q.id}`, tint: tintOf(e.cat), dark: darkOf(e.cat), source: e.cat.name, icon: 'help-circle-outline',
        kicker: 'Quick quiz', prompt: q.question, options: shown.map((i) => q.options[i]), correct: shown.indexOf(q.correctAnswer),
        explanation: q.explanation ? excerpt(q.explanation, at(level, [240, 150, 100])) : undefined, link: this.studyLink(e.cat),
      };
    };
  }

  private flip(): Build | null {
    const type = this.pickType((t) => (this.cardBags.get(t)?.size ?? 0) > 0);
    const e = type && this.cardBags.get(type)!.draw();
    if (!e) return null;
    return once({
      kind: 'flip', id: '', key: `flip:${e.cat.id}:${e.item.id}`, tint: tintOf(e.cat), dark: darkOf(e.cat), source: e.cat.name, icon: 'copy-outline',
      front: e.item.front, back: e.item.back, link: this.studyLink(e.cat),
    });
  }

  /**
   * A flashcard question paired with either its own answer or one from another
   * topic in the same track. Not from the same topic: cards within one pattern
   * often share an approach, so a "wrong" answer taken from a sibling card can
   * actually fit the question.
   */
  private truth(): Build | null {
    const type = this.pickType((t) => (this.truthBags.get(t)?.size ?? 0) > 0);
    const e = type && this.truthBags.get(type)!.draw();
    if (!e) return null;
    const others = this.cats
      .filter((c) => c.id !== e.cat.id && this.typeOf.get(c.id) === type)
      .flatMap((c) => c.flashcards)
      .filter((f) => f.back !== e.item.back && f.back.length <= 340);
    const honest = Math.random() < 0.5 || !others.length;
    const shown = honest ? e.item.back : any(others).back;
    return (level) => {
      // An honest card has nothing to shorten.
      if (honest && level > 0) return null;
      return {
        kind: 'choice', id: '', key: `truth:${e.cat.id}:${e.item.id}`, tint: tintOf(e.cat), dark: darkOf(e.cat), source: e.cat.name, icon: 'git-compare-outline',
        kicker: 'Right or wrong?', prompt: e.item.front, claim: shown, options: ['That answer fits', 'That is the wrong answer'], correct: honest ? 0 : 1,
        explanation: honest ? undefined : `The real answer: ${excerpt(e.item.back, at(level, [260, 160, 100]))}`, link: this.studyLink(e.cat),
      };
    };
  }

  /** A line of real code with one token blanked out. */
  private cloze(): Build | null {
    for (let tries = 0; tries < 8; tries++) {
      const s = this.snippetBag.draw();
      if (!s) return null;
      const lines = s.code.replace(/\s+$/, '').split('\n');
      const blank = findBlank(lines, s.lang);
      if (!blank) continue;
      const decoys = sample(blank.options.filter((o) => o !== blank.token), 3);
      return (level) => {
        // Fewer lines round the blank and one option fewer on smaller phones.
        const span = at(level, [8, 6, 4]);
        const from = Math.max(0, Math.min(blank.line - Math.floor((span - 1) / 2), lines.length - span));
        const view = lines.slice(from, from + span).map((line, i) =>
          // The length comes from the original match: matching again on a slice
          // would fail for operators, whose pattern looks back for a space.
          from + i === blank.line ? `${line.slice(0, blank.index)}____${line.slice(blank.index + blank.length)}` : line,
        );
        const options = shuffle([blank.token, ...decoys.slice(0, level === 0 ? 3 : 2)]);
        return {
          kind: 'choice', id: '', key: `cloze:${s.key}`, tint: s.tint, dark: s.dark, source: s.source, icon: s.icon,
          kicker: 'Fill the blank', prompt: s.about, code: { text: view.join('\n'), label: s.label, python: s.lang === 'python' }, options, correct: options.indexOf(blank.token), monoOptions: true,
          explanation: `The line reads: \`${lines[blank.line].trim()}\``, link: s.link,
        };
      };
    }
    return null;
  }

  /** Read a problem, name the technique. */
  private pattern(): Build | null {
    const p = this.patternBag.draw();
    if (!p) return null;
    const decoys = sample(blind75Topics.filter((t) => t !== p.topic), 3);
    const meta = categoryMeta('algorithms');
    return (level) => {
      const options = shuffle([p.topic, ...decoys.slice(0, level === 0 ? 3 : 2)]);
      return {
        kind: 'choice', id: '', key: `pattern:${p.id}`, tint: meta.color, dark: meta.color, source: 'Algorithms', icon: 'search-outline',
        kicker: 'Name the technique', prompt: `**${p.title}.** ${excerpt(p.statement, at(level, [220, 150, 100]))}`, options, correct: options.indexOf(p.topic),
        explanation: p.explanation ? excerpt(p.explanation, at(level, [260, 170, 110])) : undefined,
        link: { type: 'problem', route: 'Problem', id: p.id, number: p.number, label: 'Solve it now' },
      };
    };
  }

  /** Broken code plus three diagnoses, two of them borrowed from other bugs. */
  private diagnose(): Build | null {
    const p = this.diagnoseBag.draw();
    if (!p) return null;
    const track = (p.track ?? p.language) as CodeTrack;
    const truth = firstSentence(p.explanation, 120);
    const others = codeProblemsForTrack(track)
      .filter((o) => o.id !== p.id && kindOf(o) === 'debug' && o.explanation && firstSentence(o.explanation, 120) !== truth);
    if (others.length < 3) return null;
    const pool = shuffle(others);
    const meta = categoryMeta(track);
    return (level) => {
      // The code is the puzzle and stays whole; the words around it get shorter.
      const limit = at(level, [120, 90, 70]);
      const right = firstSentence(p.explanation, limit);
      // A diagnosis cut off with "…" next to whole ones (or a whole one among
      // cut ones) would give the answer away, so the wrong ones are drawn
      // from those shortened the same way as the right one.
      const cut = right.endsWith('…');
      const wrong = [...new Set(pool.map((o) => firstSentence(o.explanation, limit)))]
        .filter((text) => text !== right && text.endsWith('…') === cut);
      // The tightest version, for the smallest phones, offers one wrong diagnosis instead of two.
      const count = level < 2 ? 2 : 1;
      if (wrong.length < count) return null;
      const options = shuffle([right, ...wrong.slice(0, count)]);
      // The right option already says the first sentence in full; the panel goes on from there.
      const whole = p.explanation.replace(/\s+/g, ' ').trim();
      const after = right.endsWith('…') ? whole : whole.slice(right.length).trim();
      return {
        kind: 'choice', id: '', key: `diagnose:${p.id}`, tint: meta.color, dark: meta.color, source: `${meta.label} · ${p.topic}`, icon: 'bug-outline',
        kicker: 'Find the bug', prompt: level === 0 ? excerpt(p.statement, 160) : firstSentence(p.statement, at(level, [160, 110, 80])),
        code: { text: p.buggyCode.replace(/\s+$/, ''), label: meta.label, python: p.language === 'python' }, options, correct: options.indexOf(right),
        explanation: after ? excerpt(after, at(level, [220, 150, 110])) : undefined,
        link: { type: 'problem', route: 'BugFix', id: p.id, number: p.number, label: 'Fix it in the editor' },
      };
    };
  }

  /** A system design with one required component taken away. */
  private design(): Build | null {
    const p = this.designBag.draw();
    if (!p) return null;
    const removable = p.requiredComponents.filter((c) => c !== 'client');
    const missing = any(removable.length ? removable : p.requiredComponents);
    const decoys = sample(designDecoys(p, missing), 3);
    if (decoys.length < 2) return null;
    const meta = categoryMeta('system-design');
    return (level) => {
      const options = shuffle([componentLabel(missing), ...decoys.slice(0, level === 0 ? 3 : 2)]);
      return {
        kind: 'choice', id: '', key: `design:${p.id}`, tint: meta.color, dark: meta.color, source: `System Design · ${p.topic}`, icon: 'git-network-outline',
        kicker: 'What is missing?', prompt: `**${p.title}.** ${excerpt(p.prompt, at(level, [180, 110, 70]))}`,
        claim: `On the canvas so far: ${p.requiredComponents.filter((c) => c !== missing).map(componentLabel).join(', ')}.`,
        options, correct: options.indexOf(componentLabel(missing)),
        explanation: p.hints[0] ? excerpt(p.hints[0], at(level, [260, 160, 110])) : undefined,
        link: { type: 'problem', route: 'SystemDesign', id: p.id, number: p.number, label: 'Draw the full design' },
      };
    };
  }

  /** Shuffled lines of a short snippet to tap back into order. */
  private order(): Build | null {
    const s = this.orderBag.draw();
    if (!s) return null;
    const lines = orderLines(s.code, s.lang);
    const groups = swapGroups(lines, s.lang);
    /** The loose lines from `given` on, shuffled so they never start out in order. */
    const loose = (given: number) => {
      const rest = lines.map((_, i) => i).slice(given);
      const start = shuffle(rest);
      return start.every((v, i) => v === rest[i]) ? [...start.slice(1), start[0]] : start;
    };
    const full = loose(0);
    return (level) => {
      // Shorter versions first shorten what the code is for, then put the
      // opening lines in place so only the last four are left to order.
      const title = level === 0 ? s.about : firstSentence(s.about, 90);
      const given = level === 2 ? lines.length - 4 : 0;
      if (level === 1 && title === s.about) return null;
      if (level === 2 && given < 1) return null;
      return {
        kind: 'order', id: '', key: `order:${s.key}`, tint: s.tint, dark: s.dark, source: s.source, icon: 'swap-vertical-outline',
        title, lines, start: given ? loose(given) : full, codeLabel: s.label, python: s.lang === 'python', groups, given, link: s.link,
      };
    };
  }

  /** Pairs to connect: patterns to their one-line summaries, or questions to answers. */
  private match(): Build | null {
    const usePatterns = this.patternPairs.length >= 4 && (Math.random() < 0.4 || !this.matchCats.length);
    let pairs: { q: string; a: string }[];
    let source = 'Patterns';
    let tint = categoryMeta('algorithms').color;
    let dark = tint;
    let title = 'Match each pattern to what it does';
    let link: FeedLink | undefined;
    if (usePatterns) {
      pairs = sample(this.patternPairs, 4).map((p) => ({ q: p.name, a: p.tagline }));
    } else {
      if (!this.matchCats.length) return null;
      const cat = any(this.matchCats);
      pairs = sample(this.matchable(cat), 4);
      source = cat.name;
      tint = tintOf(cat);
      dark = darkOf(cat);
      title = 'Match each question to its answer';
      link = this.studyLink(cat);
    }
    // The shorter version leaves out the wordiest pair.
    const wordiest = pairs.reduce((w, p, i) => (p.q.length + p.a.length > pairs[w].q.length + pairs[w].a.length ? i : w), 0);
    return (level) => {
      if (level > 1) return null;
      const use = level === 0 ? pairs : pairs.filter((_, i) => i !== wordiest);
      const rightOrder = shuffle(use.map((_, i) => i));
      return {
        kind: 'match', id: '', key: `match:${pairs.map((p) => p.q).join('|').slice(0, 80)}`, tint, dark, source, icon: 'link-outline',
        title, left: use.map((p) => p.q), right: rightOrder.map((i) => use[i].a), answer: use.map((_, i) => rightOrder.indexOf(i)), link,
      };
    };
  }
}
