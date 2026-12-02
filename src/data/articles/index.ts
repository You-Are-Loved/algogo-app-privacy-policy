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
// Added after the original 19
import a_arrays_hashing from './arrays-hashing';
import a_prefix_sums from './prefix-sums';
import a_kadanes from './kadanes';
import a_stack from './stack';
import a_greedy from './greedy';
import a_math_geometry from './math-geometry';
import a_trie from './trie';
import a_segment_tree from './segment-tree';
import a_union_find from './union-find';
import a_graphs from './graphs';
import a_dijkstra from './dijkstra';
import a_prims_mst from './prims-mst';
import a_kruskals_mst from './kruskals-mst';
import a_dp_1d from './dp-1d';
import a_dp_2d from './dp-2d';
import a_unbounded_knapsack from './unbounded-knapsack';
import a_lcs_dp from './lcs-dp';
import a_palindromes_dp from './palindromes-dp';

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
  a_arrays_hashing,
  a_prefix_sums,
  a_kadanes,
  a_stack,
  a_greedy,
  a_math_geometry,
  a_trie,
  a_segment_tree,
  a_union_find,
  a_graphs,
  a_dijkstra,
  a_prims_mst,
  a_kruskals_mst,
  a_dp_1d,
  a_dp_2d,
  a_unbounded_knapsack,
  a_lcs_dp,
  a_palindromes_dp,
];

const bySlug: Record<string, PatternArticle> = Object.fromEntries(all.map((a) => [a.slug, a]));

/** The long-form article for a pattern, if one has been written. */
export const articleFor = (slug: string): PatternArticle | undefined => bySlug[slug];
export const patternArticles = all;
export type { PatternArticle, ArticleBlock, ArticleVariation } from './types';
