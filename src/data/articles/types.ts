// Long-form article shown when a pattern card is opened (Study > Patterns).
//
// Inline formatting inside any text field: `code` for inline code and
// **bold** for emphasis. Nothing else is parsed.

export type ArticleBlock =
  /** A paragraph of prose. */
  | { type: 'p'; text: string }
  /** A Python snippet shown inline, with an optional one-line caption under it. */
  | { type: 'code'; code: string; caption?: string }
  /** A numbered walk-through. */
  | { type: 'steps'; items: string[] }
  /** A highlighted aside: a rule of thumb, an invariant, a warning. */
  | { type: 'callout'; title: string; text: string };

export interface ArticleVariation {
  name: string;
  /** What changes compared with the base pattern, in two or three sentences. */
  idea: string;
  /** Optional short Python snippet showing the changed part. */
  code?: string;
  /** Ids of practice problems (src/data/blind75.ts and src/data/more/algos-a*.ts) that use this variation. */
  problems: string[];
}

export interface PatternArticle {
  /** Category slug this article belongs to (src/data/categories.ts). */
  slug: string;
  /** One line under the title. */
  tagline: string;
  /** Opening paragraph: what the pattern is and why it wins. */
  intro: string;
  /** Signals in a problem statement that point at this pattern. */
  whenToUse: string[];
  /** The body: how the pattern works, with Python inline. */
  howItWorks: ArticleBlock[];
  complexity: { time: string; space: string; note?: string };
  variations: ArticleVariation[];
  /** Mistakes people actually make with it. */
  pitfalls: string[];
}
