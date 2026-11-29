import { PatternArticle } from './types';
import a_backtracking from './backtracking';
import a_binary_search from './binary-search';
import a_bitwise_xor from './bitwise-xor';
import a_cyclic_sort from './cyclic-sort';
import a_fast_slow_pointers from './fast-slow-pointers';
import a_island_matrix from './island-matrix';
import a_k_way_merge from './k-way-merge';
import a_knapsack_dp from './knapsack-dp';
import a_linked_list_reversal from './linked-list-reversal';
import a_merge_intervals from './merge-intervals';
import a_monotonic_stack from './monotonic-stack';
import a_sliding_window from './sliding-window';
import a_subsets from './subsets';
import a_top_k_elements from './top-k-elements';
import a_topological_sort from './topological-sort';
import a_tree_bfs from './tree-bfs';
import a_tree_dfs from './tree-dfs';
import a_two_heaps from './two-heaps';
import a_two_pointers from './two-pointers';

const all: PatternArticle[] = [
  a_backtracking,
  a_binary_search,
  a_bitwise_xor,
  a_cyclic_sort,
  a_fast_slow_pointers,
  a_island_matrix,
  a_k_way_merge,
  a_knapsack_dp,
  a_linked_list_reversal,
  a_merge_intervals,
  a_monotonic_stack,
  a_sliding_window,
  a_subsets,
  a_top_k_elements,
  a_topological_sort,
  a_tree_bfs,
  a_tree_dfs,
  a_two_heaps,
  a_two_pointers,
];

const bySlug: Record<string, PatternArticle> = Object.fromEntries(all.map((a) => [a.slug, a]));

/** The long-form article for a pattern, if one has been written. */
export const articleFor = (slug: string): PatternArticle | undefined => bySlug[slug];
export const patternArticles = all;
export type { PatternArticle, ArticleBlock, ArticleVariation } from './types';
