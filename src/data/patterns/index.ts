// Algorithm patterns added after the original 19: the ones NeetCode teaches (its Advanced
// Algorithms course and the NeetCode 150 topics) that the original 19 did
// not cover. One file per pattern; src/data/categories.ts merges them into
// the Study list in display order.
import { Category } from '../../types';
import arraysHashing from './arrays-hashing';
import prefixSums from './prefix-sums';
import kadanes from './kadanes';
import stack from './stack';
import greedy from './greedy';
import mathGeometry from './math-geometry';
import trie from './trie';
import segmentTree from './segment-tree';
import unionFind from './union-find';
import graphs from './graphs';
import dijkstra from './dijkstra';
import primsMst from './prims-mst';
import kruskalsMst from './kruskals-mst';
import dp1d from './dp-1d';
import dp2d from './dp-2d';
import unboundedKnapsack from './unbounded-knapsack';
import lcsDp from './lcs-dp';
import palindromesDp from './palindromes-dp';

export const addedPatterns: Category[] = [
  arraysHashing,
  prefixSums,
  kadanes,
  stack,
  greedy,
  mathGeometry,
  trie,
  segmentTree,
  unionFind,
  graphs,
  dijkstra,
  primsMst,
  kruskalsMst,
  dp1d,
  dp2d,
  unboundedKnapsack,
  lcsDp,
  palindromesDp,
];
