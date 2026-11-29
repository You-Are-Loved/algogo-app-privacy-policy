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
import { categoryMeta, PracticeCategoryKey, ProblemRoute } from '../data/practiceIndex';
import { categoryColors } from '../theme';
import { Role } from './roles';

type Icon = keyof typeof Ionicons.glyphMap;

/** Free accounts get the first problems of each practice category (matches PracticeScreen). */
const FREE_PROBLEMS = 2;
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
  /** Accent colour for the card. */
  tint: string;
  /** Where the material comes from, e.g. "React · Hooks". */
  source: string;
  icon: Icon;
  link?: FeedLink;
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
        code?: string;
        options: string[];
        correct: number;
        /** Options are code tokens and should be set in monospace. */
        monoOptions?: boolean;
        explanation?: string;
      }
    | { kind: 'flip'; front: string; back: string }
    | { kind: 'order'; title: string; lines: string[]; start: number[] }
    | { kind: 'match'; title: string; left: string[]; right: string[]; /** right[answer[i]] belongs to left[i] */ answer: number[] }
    | { kind: 'problem'; title: string; difficulty?: string; number: number; excerpt: string; approach?: string }
    | { kind: 'tip'; kicker: string; title: string; text: string; code?: string }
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

/** First `limit` characters, cut back to the end of a sentence where possible. */
export function excerpt(text: string, limit: number): string {
  const clean = text.replace(/\n{2,}/g, '\n').trim();
  if (clean.length <= limit) return clean;
  const cut = clean.slice(0, limit);
  const stop = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('.\n'), cut.lastIndexOf('? '));
  return stop > limit * 0.5 ? cut.slice(0, stop + 1) : `${cut.slice(0, cut.lastIndexOf(' '))}…`;
}

const firstSentence = (text: string, limit = 170): string => {
  const one = text.replace(/\s+/g, ' ').trim();
  const stop = one.search(/[.!?](\s|$)/);
  const s = stop > 20 ? one.slice(0, stop + 1) : one;
  return s.length > limit ? `${s.slice(0, s.lastIndexOf(' ', limit))}…` : s;
};

const tintOf = (cat: Category) => categoryColors[cat.id]?.color ?? cat.color;
const codeLines = (code: string) => code.replace(/\s+$/, '').split('\n').filter((l) => l.trim().length > 0);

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

interface Blank { line: number; token: string; options: string[]; index: number }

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
      if (m) found.push({ line: i, token: real[0], options: group, index: m.index });
    }
  });
  return found.length ? any(found) : null;
}

interface Snippet {
  key: string;
  code: string;
  lang: Lang;
  /** What the code does: shown as the prompt. */
  about: string;
  source: string;
  tint: string;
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
  private tipBag: FreshBag<ItemOf<'tip'>>;
  private snippetBag: FreshBag<Snippet>;
  private orderBag: FreshBag<Snippet>;
  private patternBag: FreshBag<Blind75Problem>;
  private diagnoseBag: FreshBag<BugFixProblem>;
  private designBag: FreshBag<SystemDesignProblem>;
  private problemBag: FreshBag<ItemOf<'problem'>>;
  private matchCats: Category[] = [];
  private patternPairs: { name: string; tagline: string }[] = [];

  constructor(private role: Role, private subscribed: boolean, seenKeys: string[]) {
    this.seen = new Set(seenKeys);
    const open = (number: number) => subscribed || number <= FREE_PROBLEMS;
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
    const tips: ItemOf<'tip'>[] = [];
    const tip = (key: string, cat: Category, kicker: string, title: string, text: string, code?: string) =>
      tips.push({
        kind: 'tip', id: '', key, tint: tintOf(cat), source: cat.name, icon: 'bulb-outline', kicker, title, text, code,
        link: { type: 'study', slug: cat.slug, label: articleFor(cat.slug) ? 'Read the article' : 'Open the topic' },
      });
    for (const a of articles) {
      const cat = catBySlug.get(a.slug)!;
      a.pitfalls.forEach((p, i) => tip(`tip:${a.slug}:pit${i}`, cat, 'Pitfall', cat.name, p));
      a.whenToUse.forEach((s, i) => tip(`tip:${a.slug}:when${i}`, cat, 'Spot the pattern', `Reach for ${cat.name} when…`, s));
      a.howItWorks.forEach((b, i) => { if (b.type === 'callout') tip(`tip:${a.slug}:call${i}`, cat, 'Rule of thumb', b.title, b.text); });
    }
    for (const cat of this.cats) {
      cat.learnContent.forEach((s, i) => {
        const short = s.codeExample && codeLines(s.codeExample).length <= 9 ? s.codeExample : undefined;
        tip(`tip:${cat.id}:learn${s.id ?? i}`, cat, 'Lesson', s.title, excerpt(s.content, short ? 300 : 460), short);
      });
    }
    this.tipBag = new FreshBag(tips, (t) => t.key, this.seen);

    // ---- code snippets for fill-the-blank and line ordering
    const snippets: Snippet[] = [];
    for (const a of articles) {
      const cat = catBySlug.get(a.slug)!;
      const link: FeedLink = { type: 'study', slug: a.slug, label: 'Read the article' };
      const add = (key: string, code: string, about: string) =>
        snippets.push({ key, code, lang: 'python', about, source: cat.name, tint: tintOf(cat), icon: 'code-slash-outline', link });
      a.howItWorks.forEach((b, i) => { if (b.type === 'code') add(`${a.slug}:code${i}`, b.code, b.caption ?? `${cat.name}: the core loop.`); });
      a.variations.forEach((v, i) => { if (v.code) add(`${a.slug}:var${i}`, v.code, `${cat.name} variation: ${v.name}.`); });
    }
    if (practice.has('sql')) {
      const meta = categoryMeta('sql');
      sqlProblems.filter((p) => open(p.number)).forEach((p) => snippets.push({
        key: `sql:${p.id}`, code: p.solution, lang: 'sql', about: excerpt(p.statement, 260), source: `SQL · ${p.topic}`, tint: meta.color, icon: meta.icon,
        link: { type: 'problem', route: 'SqlProblem', id: p.id, number: p.number, label: 'Write it yourself' },
      }));
    }
    if (practice.has('react')) {
      const meta = categoryMeta('react');
      reactProblems.filter((p) => open(p.number)).forEach((p) => snippets.push({
        key: `react:${p.id}`, code: p.solution, lang: 'js', about: excerpt(p.statement, 240), source: `React · ${p.topic}`, tint: meta.color, icon: meta.icon,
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
          key: `learn:${cat.id}:${s.id ?? i}`, code: s.codeExample, lang, about: `${s.title}.`, source: cat.name, tint: tintOf(cat), icon: 'code-slash-outline',
          link: { type: 'study', slug: cat.slug, label: 'Open the topic' },
        });
      });
    }
    this.snippetBag = new FreshBag(snippets, (s) => `cloze:${s.key}`, this.seen);
    this.orderBag = new FreshBag(
      snippets.filter((s) => { const n = codeLines(s.code).length; return n >= 4 && n <= 8 && new Set(codeLines(s.code)).size === n; }),
      (s) => `order:${s.key}`, this.seen,
    );

    // ---- practice problems
    const algos = practice.has('algorithms') ? blind75.filter((p) => open(p.number)) : [];
    this.patternBag = new FreshBag(algos.length >= 4 ? algos : [], (p) => `pattern:${p.id}`, this.seen);

    const tracks = (['javascript', 'swift', 'kotlin', 'node', 'python', 'java'] as CodeTrack[]).filter((t) => practice.has(t));
    const debug = tracks.flatMap((t) => codeProblemsForTrack(t).filter((p) => kindOf(p) === 'debug' && open(p.number)));
    this.diagnoseBag = new FreshBag(
      debug.filter((p) => p.explanation && p.buggyCode.replace(/\s+$/, '').split('\n').length <= 12),
      (p) => `diagnose:${p.id}`, this.seen,
    );

    const designs = practice.has('system-design') ? systemDesignProblems.filter((p) => open(p.number) && p.requiredComponents.length >= 3) : [];
    this.designBag = new FreshBag(designs, (p) => `design:${p.id}`, this.seen);

    const problems: ItemOf<'problem'>[] = [];
    const problem = (
      category: PracticeCategoryKey, route: ProblemRoute,
      p: { id: string; number: number; title: string; topic: string; difficulty?: string }, text: string, approach?: string,
    ) => {
      const meta = categoryMeta(category);
      problems.push({
        kind: 'problem', id: '', key: `problem:${route}:${p.id}`, tint: meta.color, source: `${meta.label} · ${p.topic}`, icon: meta.icon,
        title: p.title, difficulty: p.difficulty, number: p.number, excerpt: excerpt(text, 330), approach: approach ? excerpt(approach, 420) : undefined,
        link: { type: 'problem', route, id: p.id, number: p.number, label: 'Solve it now' },
      });
    };
    algos.forEach((p) => problem('algorithms', 'Problem', p, p.statement, p.explanation));
    tracks.forEach((t) => codeProblemsForTrack(t).filter((p) => open(p.number)).forEach((p) => problem(t, 'BugFix', p, p.statement, p.hint)));
    if (practice.has('sql')) sqlProblems.filter((p) => open(p.number)).forEach((p) => problem('sql', 'SqlProblem', p, p.statement, p.hint));
    if (practice.has('react')) reactProblems.filter((p) => open(p.number)).forEach((p) => problem('react', 'ReactProblem', p, p.statement, p.hint));
    designs.forEach((p) => problem('system-design', 'SystemDesign', p, p.prompt, p.hints[0]));
    this.problemBag = new FreshBag(problems, (p) => p.key, this.seen);

    // ---- matching
    this.patternPairs = articles.length >= 4 ? articles.map((a) => ({ name: catBySlug.get(a.slug)!.name, tagline: a.tagline })) : [];
    this.matchCats = this.cats.filter((c) => this.matchable(c).length >= 4);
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

  private one(): FeedItem {
    this.n++;
    if (!this.subscribed && ++this.sinceUpsell >= UPSELL_EVERY) {
      this.sinceUpsell = 0;
      return { kind: 'upsell', id: `u${this.n}`, key: 'upsell', tint: '#58CC02', source: 'Algogo', icon: 'sparkles-outline' };
    }
    const last = this.recent[this.recent.length - 1];
    const readingRun = this.recent.slice(-2).length === 2 && this.recent.slice(-2).every((s) => READING.has(s));
    for (let attempt = 0; attempt < 24; attempt++) {
      const allowed = (Object.keys(WEIGHTS) as Slot[]).filter(
        (s) => !this.dead.has(s) && (attempt > 12 || (s !== last && !(readingRun && READING.has(s)))),
      );
      if (!allowed.length) break;
      let roll = Math.random() * allowed.reduce((sum, s) => sum + WEIGHTS[s], 0);
      let slot = allowed[0];
      for (const s of allowed) { roll -= WEIGHTS[s]; if (roll <= 0) { slot = s; break; } }
      const made = this.make(slot);
      if (!made) { this.dead.add(slot); continue; }
      this.recent = [...this.recent.slice(-3), slot];
      return { ...made, id: `${made.key}#${this.n}` };
    }
    // Nothing could be dealt (an empty role): fall back to an invitation to explore.
    return { kind: 'upsell', id: `u${this.n}`, key: 'upsell', tint: '#58CC02', source: 'Algogo', icon: 'sparkles-outline' };
  }

  private make(slot: Slot): FeedItem | null {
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
      case 'problem': return this.problemBag.draw();
      case 'tip': return this.tipBag.draw();
    }
  }

  private studyLink(cat: Category): FeedLink {
    return { type: 'study', slug: cat.slug, label: articleFor(cat.slug) ? 'Read the article' : 'Open the topic' };
  }

  private quiz(): FeedItem | null {
    const type = this.pickType((t) => (this.quizBags.get(t)?.size ?? 0) > 0);
    const e = type && this.quizBags.get(type)!.draw();
    if (!e) return null;
    const order = shuffle(e.item.options.map((_, i) => i));
    return {
      kind: 'choice', id: '', key: `quiz:${e.cat.id}:${e.item.id}`, tint: tintOf(e.cat), source: e.cat.name, icon: 'help-circle-outline',
      kicker: 'Quick quiz', prompt: e.item.question, options: order.map((i) => e.item.options[i]), correct: order.indexOf(e.item.correctAnswer),
      explanation: e.item.explanation, link: this.studyLink(e.cat),
    };
  }

  private flip(): FeedItem | null {
    const type = this.pickType((t) => (this.cardBags.get(t)?.size ?? 0) > 0);
    const e = type && this.cardBags.get(type)!.draw();
    if (!e) return null;
    return {
      kind: 'flip', id: '', key: `flip:${e.cat.id}:${e.item.id}`, tint: tintOf(e.cat), source: e.cat.name, icon: 'copy-outline',
      front: e.item.front, back: e.item.back, link: this.studyLink(e.cat),
    };
  }

  /** A flashcard question paired with either its own answer or a neighbour's. */
  private truth(): FeedItem | null {
    const type = this.pickType((t) => (this.truthBags.get(t)?.size ?? 0) > 0);
    const e = type && this.truthBags.get(type)!.draw();
    if (!e) return null;
    const others = e.cat.flashcards.filter((f) => f.id !== e.item.id && f.back !== e.item.back && f.back.length <= 340);
    const honest = Math.random() < 0.5 || !others.length;
    const shown = honest ? e.item.back : any(others).back;
    return {
      kind: 'choice', id: '', key: `truth:${e.cat.id}:${e.item.id}`, tint: tintOf(e.cat), source: e.cat.name, icon: 'git-compare-outline',
      kicker: 'Right or wrong?', prompt: e.item.front, claim: shown, options: ['That answer fits', 'That is the wrong answer'], correct: honest ? 0 : 1,
      explanation: honest ? undefined : `The real answer: ${e.item.back}`, link: this.studyLink(e.cat),
    };
  }

  /** A line of real code with one token blanked out. */
  private cloze(): FeedItem | null {
    for (let tries = 0; tries < 8; tries++) {
      const s = this.snippetBag.draw();
      if (!s) return null;
      const lines = s.code.replace(/\s+$/, '').split('\n');
      const blank = findBlank(lines, s.lang);
      if (!blank) continue;
      const from = Math.max(0, Math.min(blank.line - 4, lines.length - 9));
      const view = lines.slice(from, from + 9).map((line, i) =>
        from + i === blank.line ? `${line.slice(0, blank.index)}____${line.slice(blank.index + line.slice(blank.index).match(tokenRe(blank.token))![0].length)}` : line,
      );
      const options = shuffle([blank.token, ...sample(blank.options.filter((o) => o !== blank.token), 3)]);
      return {
        kind: 'choice', id: '', key: `cloze:${s.key}`, tint: s.tint, source: s.source, icon: s.icon,
        kicker: 'Fill the blank', prompt: s.about, code: view.join('\n'), options, correct: options.indexOf(blank.token), monoOptions: true,
        explanation: `The line reads: \`${lines[blank.line].trim()}\``, link: s.link,
      };
    }
    return null;
  }

  /** Read a problem, name the technique. */
  private pattern(): FeedItem | null {
    const p = this.patternBag.draw();
    if (!p) return null;
    const options = shuffle([p.topic, ...sample(blind75Topics.filter((t) => t !== p.topic), 3)]);
    const meta = categoryMeta('algorithms');
    return {
      kind: 'choice', id: '', key: `pattern:${p.id}`, tint: meta.color, source: 'Algorithms', icon: 'search-outline',
      kicker: 'Name the technique', prompt: `**${p.title}.** ${excerpt(p.statement, 300)}`, options, correct: options.indexOf(p.topic),
      explanation: p.explanation ? excerpt(p.explanation, 260) : undefined,
      link: { type: 'problem', route: 'Problem', id: p.id, number: p.number, label: 'Solve it now' },
    };
  }

  /** Broken code plus four diagnoses, three of them borrowed from other bugs. */
  private diagnose(): FeedItem | null {
    const p = this.diagnoseBag.draw();
    if (!p) return null;
    const track = (p.track ?? p.language) as CodeTrack;
    const truth = firstSentence(p.explanation);
    const others = codeProblemsForTrack(track)
      .filter((o) => o.id !== p.id && kindOf(o) === 'debug' && o.explanation)
      .map((o) => firstSentence(o.explanation))
      .filter((t) => t !== truth);
    if (others.length < 3) return null;
    const options = shuffle([truth, ...sample(others, 2)]);
    const meta = categoryMeta(track);
    return {
      kind: 'choice', id: '', key: `diagnose:${p.id}`, tint: meta.color, source: `${meta.label} · ${p.topic}`, icon: 'bug-outline',
      kicker: 'Find the bug', prompt: excerpt(p.statement, 220), code: p.buggyCode.replace(/\s+$/, ''), options, correct: options.indexOf(truth),
      explanation: p.explanation, link: { type: 'problem', route: 'BugFix', id: p.id, number: p.number, label: 'Fix it in the editor' },
    };
  }

  /** A system design with one required component taken away. */
  private design(): FeedItem | null {
    const p = this.designBag.draw();
    if (!p) return null;
    const label = (c: ComponentType) => componentCatalog[c].label;
    const removable = p.requiredComponents.filter((c) => c !== 'client');
    const missing = any(removable.length ? removable : p.requiredComponents);
    const decoys = (Object.keys(componentCatalog) as ComponentType[]).filter(
      (c) => !p.requiredComponents.includes(c) && label(c) !== label(missing),
    );
    const prefer = decoys.filter((c) => p.palette.includes(c));
    const wrong = [...sample(prefer, 3), ...sample(decoys.filter((c) => !prefer.includes(c)), 3)].slice(0, 3).map(label);
    const options = shuffle([label(missing), ...new Set(wrong)]);
    const meta = categoryMeta('system-design');
    return {
      kind: 'choice', id: '', key: `design:${p.id}`, tint: meta.color, source: `System Design · ${p.topic}`, icon: 'git-network-outline',
      kicker: 'What is missing?', prompt: `**${p.title}.** ${excerpt(p.prompt, 230)}`,
      claim: `On the canvas so far: ${p.requiredComponents.filter((c) => c !== missing).map(label).join(', ')}.`,
      options, correct: options.indexOf(label(missing)), explanation: p.hints[0],
      link: { type: 'problem', route: 'SystemDesign', id: p.id, number: p.number, label: 'Draw the full design' },
    };
  }

  /** Shuffled lines of a short snippet to tap back into order. */
  private order(): FeedItem | null {
    const s = this.orderBag.draw();
    if (!s) return null;
    const lines = codeLines(s.code);
    let start = shuffle(lines.map((_, i) => i));
    if (start.every((v, i) => v === i)) start = [...start.slice(1), start[0]];
    return {
      kind: 'order', id: '', key: `order:${s.key}`, tint: s.tint, source: s.source, icon: 'swap-vertical-outline',
      title: s.about, lines, start, link: s.link,
    };
  }

  /** Four pairs to connect: patterns to their one-line summaries, or questions to answers. */
  private match(): FeedItem | null {
    const usePatterns = this.patternPairs.length >= 4 && (Math.random() < 0.4 || !this.matchCats.length);
    let pairs: { q: string; a: string }[];
    let source = 'Patterns';
    let tint = '#8B5CF6';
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
      title = 'Match each question to its answer';
      link = this.studyLink(cat);
    }
    const rightOrder = shuffle(pairs.map((_, i) => i));
    return {
      kind: 'match', id: '', key: `match:${pairs.map((p) => p.q).join('|').slice(0, 80)}`, tint, source, icon: 'link-outline',
      title, left: pairs.map((p) => p.q), right: rightOrder.map((i) => pairs[i].a), answer: pairs.map((_, i) => rightOrder.indexOf(i)), link,
    };
  }
}
