import type { Blind75Problem } from '../blind75';

const STARTER_HEADER = '# Write your solution below. Do not rename the function.\n';

export const problems: Blind75Problem[] = [
  {
    id: "range-sum-with-updates",
    number: 551,
    title: "Range Sums With Updates",
    difficulty: "Medium",
    topic: "Segment Tree",
    statement:
      "A scoreboard keeps a list of integers `nums`. Process the operations in `ops` one by one, in order. Each operation is one of:\n- `['set', i, value]`: change `nums[i]` to `value`.\n- `['sum', left, right]`: report `nums[left] + nums[left + 1] + ... + nums[right]` using the current values (both ends included).\n\nReturn the answers to the `'sum'` operations in the order they were asked, or an empty list if there are none. `nums` has at least one element, every index is valid, `left <= right`, and values may be negative.",
    explanation:
      "Looping over the range for every `'sum'` costs O(n) per query. A prefix-sum array answers a query in O(1), but then every `'set'` costs O(n) to rebuild it. When both kinds of operation are common you want both to cost O(log n).\n\n**Fenwick tree (binary indexed tree).** Store partial sums so that any prefix total `nums[0] + ... + nums[i]` is the sum of O(log n) stored cells, and changing one value touches only O(log n) cells. A range sum is then `prefix(right) - prefix(left - 1)`.\n\n**Segment tree.** Every node stores the sum of its segment and every leaf one value. A `'set'` rewrites a leaf and recomputes its ancestors; a `'sum'` adds up the O(log n) nodes that exactly cover `[left, right]`.\n\nThe classic Fenwick slip: its update ADDS a difference, so a `'set'` must add `value - current[i]` and then remember the new value. Adding `value` itself keeps the old value in the total, and a second `'set'` on the same index makes it worse. Also keep `right` inclusive.\n\nBuilding takes O(n) to O(n log n), each operation O(log n), and the space is O(n).",
    functionName: "range_sum_queries",
    functionSignature: "def range_sum_queries(nums: list[int], ops: list[list]) -> list[int]:",
    starter:
      STARTER_HEADER +
      "def range_sum_queries(nums: list[int], ops: list[list]) -> list[int]:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[1, 3, 5], [["sum", 0, 2], ["set", 1, 2], ["sum", 0, 2]]], expected: [9, 8] },
      { input: [[2, -1, 4, 0, 7], [["sum", 1, 3], ["set", 3, 5], ["sum", 2, 4], ["sum", 0, 0]]], expected: [3, 16, 2] },
      { input: [[5], [["sum", 0, 0], ["set", 0, -3], ["sum", 0, 0]]], expected: [5, -3] },
    ],
    hiddenTests: [
      { input: [[4, 4, 4], []], expected: [] },
      { input: [[1, 2, 3], [["set", 0, 9], ["set", 2, 0]]], expected: [] },
      { input: [[1, 1, 1, 1], [["set", 2, 10], ["set", 2, 4], ["sum", 0, 3], ["sum", 2, 2]]], expected: [7, 4] },
      { input: [[-5, -2, -8, 3], [["sum", 0, 3], ["sum", 1, 2], ["set", 0, 5], ["sum", 0, 1], ["sum", 3, 3]]], expected: [-12, -10, 3, 3] },
      { input: [[0, 0, 0, 0, 0, 0, 0], [["set", 6, 7], ["sum", 0, 6], ["sum", 0, 5], ["set", 0, 1], ["sum", 0, 0], ["sum", 6, 6]]], expected: [7, 0, 1, 7] },
      { input: [[3, 1, 4, 1, 5, 9, 2, 6], [["set", 4, 5], ["sum", 3, 5], ["set", 7, -6], ["sum", 0, 7], ["sum", 5, 7]]], expected: [15, 19, 5] },
      { input: [[10, 20, 30], [["sum", 1, 1], ["set", 1, 25], ["set", 1, 20], ["sum", 0, 2], ["set", 0, -10], ["sum", 0, 1]]], expected: [20, 60, 10] },
      { input: [[-19, 41, 4, -38, -36, 0, -2, -50, -2, -50, -41, -1, -17, 35, 39, 26, -3, 2, 26, -29, 50, 50, -13, -1, 25, -30, -31, -41, 11, -4, -34, 3, 0, 1, 49, -31, -17, -11, 23, 36], [["sum", 36, 38], ["sum", 28, 30], ["sum", 36, 38], ["set", 22, 9], ["sum", 3, 27], ["sum", 25, 39], ["set", 35, 29], ["sum", 19, 20], ["sum", 4, 30], ["sum", 0, 6], ["sum", 25, 32], ["set", 30, 16], ["set", 17, -25], ["sum", 18, 23], ["set", 19, 28], ["sum", 17, 20], ["sum", 39, 39], ["sum", 15, 18], ["set", 24, 30], ["set", 5, -31], ["set", 26, -25], ["sum", 29, 38], ["sum", 32, 34], ["set", 4, 16], ["sum", 23, 35], ["sum", 26, 27], ["sum", 6, 13], ["set", 20, -48], ["set", 33, 21], ["set", 29, -26], ["sum", 19, 36], ["sum", 3, 29], ["sum", 29, 31], ["set", 14, -45], ["set", 33, 48], ["set", 16, -50], ["sum", 21, 32], ["sum", 13, 33], ["set", 10, -31], ["sum", 27, 33], ["set", 29, 39], ["sum", 11, 36], ["sum", 7, 19], ["sum", 26, 33], ["sum", 39, 39], ["set", 7, 16], ["sum", 37, 39], ["sum", 32, 32], ["sum", 28, 29], ["set", 16, 12]]], expected: [-5, -27, -5, -110, -76, 21, -99, -50, -126, 105, 79, 36, 24, 89, 50, 38, -66, -128, 58, -161, -7, -4, -9, 11, 99, -156, 51, 36, 48, 0, 50] },
    ],
  },
  {
    id: "range-min-with-updates",
    number: 552,
    title: "Range Minimum With Updates",
    difficulty: "Medium",
    topic: "Segment Tree",
    statement:
      "A row of sensors reports the readings `nums`. Process the operations in `ops` in order:\n- `['set', i, value]`: the reading at position `i` becomes `value`.\n- `['min', left, right]`: report the smallest current reading among positions `left` to `right` (both ends included).\n\nReturn the answers to the `'min'` operations in order, or an empty list if there are none. `nums` has at least one element, every index is valid, `left <= right`, and readings may be negative.",
    explanation:
      "Minimums cannot be 'subtracted out' the way sums can, so prefix tricks (and the usual Fenwick tree) do not give the minimum of an arbitrary range. A segment tree does.\n\nEach node stores the minimum of its segment: leaves hold single readings and a parent holds `min(left child, right child)`. A compact layout is an array of size `2 * size` (with `size` a power of two at least `n`), leaves at `size + i`, and node `p` covering children `2p` and `2p + 1`.\n\n- **set:** write the leaf, then walk up to the root recomputing each parent from its two children.\n- **min:** combine the O(log n) nodes that exactly cover `[left, right]`. Recursively: a node fully inside the range answers with its stored minimum, a node outside it is ignored, and a node that partly overlaps asks both children.\n\nPitfalls: keeping a single global minimum breaks as soon as the smallest reading is raised by a `'set'`; and starting a query's answer at 0 instead of infinity reports 0 for ranges whose readings are all positive.\n\nBuilding is O(n), each operation O(log n), space O(n).",
    functionName: "range_min_queries",
    functionSignature: "def range_min_queries(nums: list[int], ops: list[list]) -> list[int]:",
    starter:
      STARTER_HEADER +
      "def range_min_queries(nums: list[int], ops: list[list]) -> list[int]:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[5, 2, 8, 6, 3], [["min", 0, 4], ["min", 2, 3], ["set", 1, 9], ["min", 0, 2]]], expected: [2, 6, 5] },
      { input: [[4, -1, 7], [["set", 2, -5], ["min", 1, 2], ["min", 0, 0]]], expected: [-5, 4] },
    ],
    hiddenTests: [
      { input: [[1, 2, 3], [["min", 0, 2], ["set", 0, 10], ["min", 0, 2], ["min", 0, 0]]], expected: [1, 2, 10] },
      { input: [[7], [["min", 0, 0], ["set", 0, 3], ["min", 0, 0]]], expected: [7, 3] },
      { input: [[2, 2, 2], []], expected: [] },
      { input: [[9, 8, 7], [["set", 0, 1], ["set", 2, 0]]], expected: [] },
      { input: [[5, 6, 7], [["min", 1, 2], ["min", 2, 2]]], expected: [6, 7] },
      { input: [[3, 1, 3, 1, 3, 1], [["min", 0, 0], ["min", 2, 4], ["set", 1, 5], ["set", 3, 5], ["min", 0, 4], ["min", 1, 3]]], expected: [3, 1, 3, 3] },
      { input: [[-3, 10, -7, 4, 4, -7, 12], [["min", 0, 6], ["set", 2, 0], ["min", 0, 6], ["min", 0, 4], ["set", 5, 20], ["min", 1, 6], ["min", 3, 4]]], expected: [-7, -7, -3, 0, 4] },
      { input: [[0, 0, 0, 0, 0], [["min", 4, 4], ["set", 4, -1], ["min", 0, 3], ["min", 3, 4], ["set", 4, 1], ["min", 0, 4]]], expected: [0, 0, -1, 0] },
      { input: [[-27, 16, 13, 27, -8, -3, -16, 18, -3, -25, 7, -9, 2, -8, 17, 5, -27, -3, -28, -27, 12, 15, 9, 19, -23, -24, 2, -27, -8, 20, -4, -22, -6, -10, 24, -25, -30, 0, 7, -5], [["min", 15, 18], ["min", 30, 32], ["min", 8, 33], ["set", 36, -4], ["set", 36, 15], ["set", 3, 18], ["min", 23, 36], ["min", 3, 15], ["set", 21, 27], ["min", 31, 39], ["set", 37, 7], ["min", 25, 36], ["set", 29, 3], ["set", 9, -27], ["min", 17, 25], ["min", 36, 38], ["set", 1, 26], ["min", 8, 29], ["min", 36, 37], ["min", 25, 30], ["set", 33, 19], ["min", 20, 38], ["min", 36, 37], ["min", 36, 39], ["min", 8, 37], ["min", 17, 25], ["min", 5, 37], ["set", 25, 20], ["min", 8, 8], ["set", 15, -27], ["set", 22, 27], ["min", 5, 10], ["set", 3, 22], ["min", 35, 39], ["min", 29, 36], ["min", 10, 34], ["set", 7, -21], ["min", 29, 32], ["set", 19, 23], ["min", 29, 30], ["min", 16, 20], ["set", 0, -5], ["set", 8, -19], ["min", 5, 22], ["min", 20, 27], ["set", 36, -22], ["set", 6, -7], ["set", 0, 15], ["min", 2, 20], ["min", 36, 39]]], expected: [-28, -22, -28, -27, -25, -25, -27, -28, 7, -28, 7, -27, -27, 7, -5, -28, -28, -28, -3, -27, -25, -25, -28, -22, -4, -28, -28, -27, -28, -22] },
    ],
  },
  {
    id: "count-smaller-within-k",
    number: 553,
    title: "Count Smaller Within the Next K",
    difficulty: "Hard",
    topic: "Segment Tree",
    statement:
      "Given a list of integers `nums` and an integer `k >= 0`, return a list `counts` of the same length where `counts[i]` is the number of positions `j` with `i < j <= i + k` and `nums[j] < nums[i]`. In words: look at the next `k` elements after position `i` (fewer near the end of the list) and count the ones that are strictly smaller.\n\nAn equal value is not counted. Values may be negative or repeated. With `k = 0` every count is 0, an empty list gives an empty list, and once `k >= len(nums) - 1` every element looks at the whole rest of the list.",
    explanation:
      "Checking the next `k` elements of every position costs O(n * k), which is O(n^2) when `k` is close to `n`.\n\nWalk from right to left and keep a Fenwick tree (or segment tree) that holds exactly the values in reach of the current position, `nums[i + 1]` to `nums[i + k]`. Index it by the **rank** of a value: sort the distinct values and number them 1, 2, 3, ... (coordinate compression), so even values like `-10**9` become small indices. The tree stores how many values of each rank are in reach.\n\nAt each position `i`, from the last one down to 0:\n1. If `i + k + 1 < len(nums)`, the value at `i + k + 1` has just fallen out of reach: add -1 at its rank.\n2. `counts[i]` is the prefix count up to `rank(nums[i]) - 1`, which skips equal values.\n3. Add +1 at `rank(nums[i])`, because it is in reach of the positions to its left.\n\nThe tree stores counts, so taking a value out is just adding -1. That removal step is the only change from Smaller Numbers Behind, which counts against the whole rest of the list. A sorted list of the window with `bisect` gives the same answers, but every insert and removal shifts up to `k` items, which is O(n * k) again in the worst case.\n\nPitfalls: removing the wrong element (the one at `i + k + 1` must go before answering `i`, otherwise the window holds `k + 1` values), counting equal values (the query must stop at `rank - 1`), and indexing the tree by raw values, which breaks on negatives and wastes memory on large ones.\n\nTime O(n log n), space O(n).",
    functionName: "count_smaller_within",
    functionSignature: "def count_smaller_within(nums: list[int], k: int) -> list[int]:",
    starter:
      STARTER_HEADER +
      "def count_smaller_within(nums: list[int], k: int) -> list[int]:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[5, 2, 6, 1], 2], expected: [1, 1, 1, 0] },
      { input: [[3, 1, 2, 0, 4], 1], expected: [1, 0, 1, 0, 0] },
      { input: [[4, 4, 1, 4], 3], expected: [1, 1, 0, 0] },
    ],
    hiddenTests: [
      { input: [[], 3], expected: [] },
      { input: [[7], 0], expected: [0] },
      { input: [[5, 4, 3], 0], expected: [0, 0, 0] },
      { input: [[1, 2, 3, 4], 2], expected: [0, 0, 0, 0] },
      { input: [[4, 3, 2, 1], 2], expected: [2, 2, 1, 0] },
      { input: [[-1, -2, -3], 5], expected: [2, 1, 0] },
      { input: [[1000000000, -1000000000, 0, 999999999, -1000000000], 2], expected: [2, 0, 1, 1, 0] },
      { input: [[5, 1, 5, 1, 5, 1], 3], expected: [2, 0, 2, 0, 1, 0] },
      { input: [[9, 1, 1, 1, 0], 1], expected: [1, 0, 0, 1, 0] },
      { input: [[2, 9, 9, 1, 9, 9, 0], 2], expected: [0, 1, 1, 0, 1, 1, 0] },
      { input: [[-9, 13, 10, 9, 8, 12, -12, -3, 15, -15, 8, 11, 2, 8, 3, -13, 3, -5, 9, 10, 1, 7, 1, -14, -3, 10, -5, -1, 9, 0, 6, 8, 14, -6, -13, -11, -12, 1, -4, 14], 6], expected: [1, 6, 4, 4, 3, 5, 1, 1, 6, 0, 4, 6, 2, 4, 3, 0, 3, 1, 5, 5, 3, 5, 4, 0, 1, 6, 0, 1, 5, 3, 4, 5, 6, 3, 0, 1, 0, 1, 0, 0] },
    ],
  },
  {
    id: "range-add-range-max",
    number: 554,
    title: "Range Add, Range Max",
    difficulty: "Hard",
    topic: "Segment Tree",
    statement:
      "A list of `n` counters starts with every value equal to `0`. Process the operations in `ops` in order:\n- `['add', left, right, value]`: add `value` to every counter with an index from `left` to `right` (both ends included). `value` may be negative.\n- `['max', left, right]`: report the largest current value among the counters from `left` to `right`.\n\nReturn the answers to the `'max'` operations in order, or an empty list if there are none. `n >= 1`, every index is valid, and `left <= right`.",
    explanation:
      "A plain loop costs O(n) per operation. A segment tree answers range maximums quickly, but a range add would still have to touch every leaf in the range, so add **lazy propagation**.\n\nEach node stores `best`, the maximum of its segment, and `lazy`, an amount added to the whole segment that its children have not been told about yet. Adding a constant to every value in a segment raises its maximum by exactly that constant, which is why one pending number per node is enough.\n\n- **add:** a node whose segment lies fully inside `[left, right]` adds `value` to its `best` and its `lazy` and stops. A node that only partly overlaps first pushes its pending `lazy` down to both children, recurses into them, then sets `best = max(best of left child, best of right child)`.\n- **max:** a fully covered node answers with its `best`; a partly covered one pushes its lazy down (or adds it to the answer on the way back up) and takes the larger of its children's answers.\n\nPitfalls: descending without pushing the pending adds, starting a query's answer at 0 (after negative adds every counter can be below 0, so start from negative infinity or from the first real value), and reaching for a difference array, which handles range adds but cannot answer a range maximum.\n\nTime O(log n) per operation after O(n) setup, space O(n).",
    functionName: "range_add_max",
    functionSignature: "def range_add_max(n: int, ops: list[list]) -> list[int]:",
    starter:
      STARTER_HEADER +
      "def range_add_max(n: int, ops: list[list]) -> list[int]:\n    # Your code here\n    pass\n",
    examples: [
      { input: [5, [["add", 0, 2, 3], ["add", 1, 4, 2], ["max", 0, 4], ["max", 3, 4]]], expected: [5, 2] },
      { input: [3, [["add", 0, 2, -4], ["max", 0, 2], ["add", 1, 1, 6], ["max", 0, 1], ["max", 2, 2]]], expected: [-4, 2, -4] },
    ],
    hiddenTests: [
      { input: [1, [["max", 0, 0]]], expected: [0] },
      { input: [4, []], expected: [] },
      { input: [4, [["add", 0, 3, 5], ["add", 1, 2, -1]]], expected: [] },
      { input: [6, [["add", 0, 5, -3], ["add", 2, 4, -2], ["max", 2, 4], ["max", 0, 5], ["add", 0, 1, -10], ["max", 0, 1]]], expected: [-5, -3, -13] },
      { input: [8, [["add", 0, 7, 1], ["add", 2, 5, 1], ["add", 3, 4, 1], ["add", 4, 4, 1], ["max", 0, 7], ["max", 0, 3], ["max", 5, 7], ["add", 4, 4, -3], ["max", 2, 5]]], expected: [4, 3, 2, 3] },
      { input: [5, [["add", 1, 3, 4], ["add", 1, 3, -4], ["max", 0, 4], ["max", 2, 2]]], expected: [0, 0] },
      { input: [7, [["add", 3, 3, 9], ["max", 0, 2], ["max", 4, 6], ["max", 2, 4], ["add", 0, 6, -9], ["max", 3, 3], ["max", 0, 6]]], expected: [0, 0, 9, 0, 0] },
      { input: [40, [["max", 17, 30], ["max", 9, 32], ["max", 10, 38], ["max", 8, 39], ["max", 32, 38], ["add", 0, 36, -8], ["max", 32, 38], ["add", 36, 38, -9], ["add", 5, 8, -8], ["add", 4, 9, 6], ["add", 25, 26, 0], ["add", 22, 37, -8], ["max", 37, 39], ["max", 23, 26], ["max", 3, 3], ["max", 22, 36], ["max", 39, 39], ["max", 34, 37], ["max", 6, 9], ["max", 11, 22], ["max", 11, 14], ["add", 17, 19, 0], ["add", 39, 39, -5], ["max", 11, 17], ["max", 38, 38], ["max", 23, 35], ["max", 0, 21], ["max", 7, 23], ["add", 39, 39, 6], ["max", 26, 36], ["max", 15, 25], ["add", 26, 30, -2], ["max", 9, 36], ["add", 23, 32, 7], ["add", 28, 33, -6], ["add", 20, 22, 2], ["max", 23, 34], ["max", 33, 34], ["add", 10, 35, 0], ["max", 17, 31], ["add", 8, 9, -2], ["max", 17, 37], ["add", 16, 33, -9], ["max", 37, 37], ["max", 5, 11], ["add", 0, 13, -5], ["add", 22, 23, 0], ["max", 38, 39], ["add", 34, 36, -9], ["add", 22, 39, 0]]], expected: [0, 0, 0, 0, 0, 0, 0, -16, -8, -16, 0, -16, -2, -8, -8, -8, -9, -16, -2, -2, -16, -8, -2, -9, -16, -6, -6, -17, -4, 1] },
    ],
  },
  {
    id: "least-effort-trail",
    number: 555,
    title: "Least Effort Trail",
    difficulty: "Medium",
    topic: "Shortest Path",
    statement:
      "A hiker crosses a map given as a grid `heights`, where `heights[r][c]` is the height of that cell (a non-negative integer; the grid has at least one cell). They start in the top-left cell and must reach the bottom-right cell, moving one cell up, down, left or right at a time and never leaving the grid.\n\nThe **effort** of a route is the largest absolute height difference between two consecutive cells on it (the biggest single step, not the total). Return the smallest effort of any route. A 1 x 1 grid needs effort 0.",
    explanation:
      "This is a shortest path problem where a route's 'length' is its largest step instead of the sum of its steps. Dijkstra's algorithm still works, because extending a route can never make its largest step smaller.\n\nKeep `best[r][c]`, the smallest effort found so far for reaching each cell, and a min-heap of `(effort, r, c)` starting with `(0, 0, 0)`. Pop the cell with the least effort; if it is the bottom-right cell, return its effort. Otherwise, for each neighbour the new effort is `max(effort, abs(height difference))`; if that beats the neighbour's `best`, record it and push it. Skip popped entries that are out of date.\n\nTwo other methods give the same answer. **Binary search** on the effort `e`, using BFS to check whether the corner is reachable with every step at most `e`. **Union-find**: sort all neighbouring pairs by their difference and join them in that order until the two corners are connected; the last difference used is the answer.\n\nPitfalls: plain BFS finds the fewest steps, not the gentlest route; a DP that only moves right and down misses routes that must go up or left around a cliff; and adding up the differences solves a different problem.\n\nTime O(R * C * log(R * C)), space O(R * C).",
    functionName: "min_effort",
    functionSignature: "def min_effort(heights: list[list[int]]) -> int:",
    starter:
      STARTER_HEADER +
      "def min_effort(heights: list[list[int]]) -> int:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[[1, 2, 2], [3, 8, 2], [5, 3, 5]]], expected: 2 },
      { input: [[[1, 2, 3], [3, 8, 4], [5, 3, 5]]], expected: 1 },
      { input: [[[1, 10, 6, 7, 9, 10, 4, 9]]], expected: 9 },
    ],
    hiddenTests: [
      { input: [[[5]]], expected: 0 },
      { input: [[[3], [8], [1], [4]]], expected: 7 },
      { input: [[[7, 7], [7, 7]]], expected: 0 },
      { input: [[[10, 8], [1, 10]]], expected: 2 },
      { input: [[[1, 50, 1, 1, 1], [1, 50, 1, 50, 1], [1, 1, 1, 50, 1], [50, 50, 50, 50, 1]]], expected: 0 },
      { input: [[[1, 2, 1, 1, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 2, 1, 2, 1], [1, 1, 1, 2, 1]]], expected: 0 },
      { input: [[[0, 1000000], [1000000, 0]]], expected: 1000000 },
      { input: [[[4, 3, 9, 12], [2, 30, 30, 15], [6, 30, 18, 20], [7, 9, 13, 22]]], expected: 5 },
      { input: [[[12, 36, 1, 33, 25, 29, 32], [37, 22, 14, 6, 8, 31, 13], [20, 40, 33, 7, 32, 13, 27], [21, 3, 9, 25, 18, 21, 17], [17, 27, 14, 16, 8, 32, 22], [20, 12, 27, 15, 30, 1, 2]]], expected: 24 },
    ],
  },
  {
    id: "swim-in-rising-water",
    number: 556,
    title: "Swim Through Rising Water",
    difficulty: "Hard",
    topic: "Shortest Path",
    statement:
      "An `n` x `n` grid gives the elevation of every square of a field (non-negative integers, repeats allowed). Rain raises the water over time: at time `t` the water level is `t` everywhere, and a square is under water when its elevation is at most `t`.\n\nYou start on the top-left square and want to reach the bottom-right square. At time `t` you may swim between two squares that share a side if both are under water, and swimming any distance takes no time. You may wait as long as you like.\n\nReturn the smallest `t` at which you can get from the top-left square to the bottom-right square. The start and end squares must be under water too, so the answer is never below either of their elevations; for a 1 x 1 grid it is that square's elevation.",
    explanation:
      "A route becomes swimmable at the moment the water covers its highest square (start and end included), and from then on the whole route takes no time. So the answer is the smallest possible 'highest square' over all routes: a minimax path.\n\n**Best-first search (Dijkstra).** Push the start with key `grid[0][0]` into a min-heap and mark it seen. Repeatedly pop the square with the lowest key; when you pop the bottom-right square, its key is the answer. For each unseen neighbour, mark it and push it with key `max(key, its elevation)`. Because squares come out in order of key, the water never rises further than it must, and the first key recorded for a square is already its best.\n\n**Binary search** on `t` with a flood fill that only enters squares of elevation `<= t` also works, as does **union-find** that switches squares on in order of elevation until the two corners join.\n\nPitfalls: forgetting the start square's own elevation (the answer for `[[7, 1], [2, 3]]` is 7, not 3), adding elevations instead of taking the maximum, and assuming the elevations are all different.\n\nTime O(n^2 log n), space O(n^2).",
    functionName: "swim_time",
    functionSignature: "def swim_time(grid: list[list[int]]) -> int:",
    starter:
      STARTER_HEADER +
      "def swim_time(grid: list[list[int]]) -> int:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[[0, 2], [1, 3]]], expected: 3 },
      { input: [[[0, 6, 5], [1, 8, 2], [7, 3, 1]]], expected: 6 },
      { input: [[[7, 1], [2, 3]]], expected: 7 },
    ],
    hiddenTests: [
      { input: [[[5]]], expected: 5 },
      { input: [[[0]]], expected: 0 },
      { input: [[[0, 1], [1, 9]]], expected: 9 },
      { input: [[[2, 0], [0, 2]]], expected: 2 },
      { input: [[[3, 3, 3], [3, 3, 3], [3, 3, 3]]], expected: 3 },
      { input: [[[0, 4, 4], [1, 4, 4], [2, 3, 1]]], expected: 3 },
      { input: [[[0, 1, 2, 3, 4], [20, 21, 22, 23, 5], [10, 9, 8, 7, 6], [11, 24, 24, 24, 24], [12, 13, 14, 15, 16]]], expected: 16 },
      { input: [[[3, 19, 21, 23, 13, 6], [6, 21, 21, 17, 10, 14], [14, 13, 17, 11, 1, 17], [19, 15, 12, 23, 2, 15], [8, 13, 4, 3, 0, 4], [20, 19, 18, 16, 23, 22]]], expected: 22 },
    ],
  },
  {
    id: "cheapest-route-with-coupon",
    number: 557,
    title: "Cheapest Route With One Coupon",
    difficulty: "Hard",
    topic: "Shortest Path",
    statement:
      "A region has `n` towns numbered `0` to `n - 1`. Each `[a, b, cost]` in `roads` is a two-way toll road between towns `a` and `b` (`a != b`) with a positive integer toll. Two towns may be joined by more than one road.\n\nYou hold one coupon. You may use it on at most one road of your trip, and for that road you pay only `cost // 2` (half the toll, rounded down).\n\nReturn the smallest total toll for travelling from `src` to `dst` (both valid town numbers), or `-1` if `dst` cannot be reached. If `src == dst` the answer is 0.",
    explanation:
      "Running Dijkstra once and then halving the most expensive road of that route is a trap. A route that is dearer without the coupon can be cheaper with it because it contains one huge toll worth halving.\n\nMake the coupon part of the state instead. Every town appears twice: `(town, 0)` means the coupon is still in your pocket and `(town, 1)` means it has been spent. From `(u, used)` a road `u - v` with toll `c` leads to `(v, used)` for `c`, and, when `used == 0`, also to `(v, 1)` for `c // 2`. Run Dijkstra from `(src, 0)`; the answer is the smaller of the distances to `(dst, 0)` and `(dst, 1)`.\n\nAn equivalent approach runs Dijkstra twice, from `src` and from `dst`, and then tries every road as the discounted one: `from_src[a] + c // 2 + to_dst[b]`, in both directions.\n\nPitfalls: keeping just one best distance per town (a cheap arrival that already spent the coupon can block a slightly dearer arrival that still holds it), and forgetting that every road works in both directions.\n\nTime O((n + m) log n) for m roads, space O(n + m).",
    functionName: "cheapest_with_coupon",
    functionSignature: "def cheapest_with_coupon(n: int, roads: list[list[int]], src: int, dst: int) -> int:",
    starter:
      STARTER_HEADER +
      "def cheapest_with_coupon(n: int, roads: list[list[int]], src: int, dst: int) -> int:\n    # Your code here\n    pass\n",
    examples: [
      { input: [4, [[0, 1, 3], [1, 2, 3], [2, 3, 3], [0, 3, 12]], 0, 3], expected: 6 },
      { input: [2, [[0, 1, 7]], 1, 0], expected: 3 },
      { input: [3, [[0, 1, 5]], 0, 2], expected: -1 },
    ],
    hiddenTests: [
      { input: [3, [[0, 1, 4], [1, 2, 4]], 1, 1], expected: 0 },
      { input: [2, [[0, 1, 1]], 0, 1], expected: 0 },
      { input: [4, [[0, 1, 10], [1, 3, 10], [0, 2, 1], [2, 3, 26]], 0, 3], expected: 14 },
      { input: [3, [[0, 1, 4], [1, 2, 20]], 0, 2], expected: 14 },
      { input: [3, [[0, 1, 9], [0, 1, 4], [1, 2, 5]], 0, 2], expected: 6 },
      { input: [5, [[0, 1, 2], [1, 2, 2], [2, 3, 2], [3, 4, 2], [0, 4, 9]], 0, 4], expected: 4 },
      { input: [6, [[0, 1, 3], [1, 2, 3], [3, 4, 1], [4, 5, 1]], 0, 5], expected: -1 },
      { input: [6, [[5, 0, 8], [0, 1, 6], [1, 2, 7], [2, 3, 30], [3, 4, 2], [5, 4, 40], [1, 4, 33]], 4, 1], expected: 16 },
      { input: [10, [[2, 4, 16], [6, 8, 16], [5, 3, 14], [1, 9, 29], [2, 5, 27], [5, 4, 26], [0, 8, 25], [2, 4, 18], [6, 7, 10], [3, 2, 25], [8, 9, 3], [4, 9, 11], [2, 4, 21], [9, 8, 11], [1, 7, 13], [4, 8, 19], [5, 4, 15], [5, 0, 14]], 3, 8], expected: 35 },
    ],
  },
  {
    id: "connect-all-points",
    number: 558,
    title: "Connect All Points",
    difficulty: "Medium",
    topic: "Minimum Spanning Tree",
    statement:
      "You are given distinct points on a grid, `points[i] = [x, y]`. Laying a cable between two points costs their Manhattan distance, `|x1 - x2| + |y1 - y2|`.\n\nReturn the minimum total cost of cables so that every point is connected to every other point, directly or through other points. There is at least one point, and a single point costs 0.",
    explanation:
      "Any two points can be joined, so this is a complete graph and the answer is the weight of its minimum spanning tree (MST).\n\n**Prim's algorithm (best fit here).** Keep `dist[i]`, the cheapest cable from the tree built so far to point `i`; start with point 0 at cost 0. Repeat `n` times: pick the point outside the tree with the smallest `dist`, add that cost, put the point in the tree, and lower `dist` for every remaining point using its distance to the new one. Scanning a plain array instead of using a heap gives O(n^2) time and O(n) space, ideal for a dense graph.\n\n**Kruskal's algorithm** works too: list all `n * (n - 1) / 2` pairs, sort them by cost, and join a pair with union-find whenever it links two different groups. That costs O(n^2 log n) time and O(n^2) memory for the pair list.\n\nPitfalls: linking each point only to its own nearest neighbour can leave separate clusters, and straight-line distance gives different (and non-integer) answers.\n\nTime O(n^2), space O(n) with array-based Prim.",
    functionName: "min_cost_connect_points",
    functionSignature: "def min_cost_connect_points(points: list[list[int]]) -> int:",
    starter:
      STARTER_HEADER +
      "def min_cost_connect_points(points: list[list[int]]) -> int:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[[0, 0], [2, 2], [3, 10], [5, 2], [7, 0]]], expected: 20 },
      { input: [[[3, 12], [-2, 5], [-4, 1]]], expected: 18 },
      { input: [[[0, 0]]], expected: 0 },
    ],
    hiddenTests: [
      { input: [[[1, 1], [3, 3]]], expected: 4 },
      { input: [[[0, 0], [1, 1], [1, 0], [-1, 1]]], expected: 4 },
      { input: [[[0, 0], [0, 5], [0, 2], [0, 9]]], expected: 9 },
      { input: [[[-1000000, -1000000], [1000000, 1000000]]], expected: 4000000 },
      { input: [[[2, -3], [-17, -8], [13, 8], [-17, -15]]], expected: 53 },
      { input: [[[0, 0], [1, 0], [0, 1], [10, 10], [11, 10], [10, 11]]], expected: 23 },
      { input: [[[1, -10], [8, 7], [6, 10], [6, 5], [5, 3], [-8, 2], [-7, -4]]], expected: 47 },
      { input: [[[22, -13], [25, 42], [-32, -38], [-47, -24], [-19, 29], [16, -19], [36, 11], [-24, 19], [19, -35], [-35, -43], [-47, -2], [16, 9], [32, -28], [-44, -17], [26, 40], [17, -47], [39, -16], [-26, -42], [1, -9], [-18, -12], [36, 5], [-19, -4], [0, -47], [45, -37], [0, -49], [-33, 20], [44, 38], [-43, 28], [37, -31], [6, -18]]], expected: 465 },
    ],
  },
  {
    id: "power-every-house",
    number: 559,
    title: "Power Every House",
    difficulty: "Hard",
    topic: "Minimum Spanning Tree",
    statement:
      "A village has `n` houses numbered `0` to `n - 1`. You can build a generator at house `i` for `generator_cost[i]`, and you can lay any of the wires listed in `wires`: `[a, b, cost]` joins houses `a` and `b` (two-way, `a != b`) for `cost`. The same two houses may have several possible wires.\n\nA house has power if it has a generator, or if it is connected through laid wires to a house that has one.\n\nReturn the minimum total cost to give every house power. `n >= 1` and all costs are positive integers.",
    explanation:
      "Choosing where to build generators and which wires to lay look like two separate decisions. One trick merges them: add a **virtual power station**, node `n`, with an edge to every house `i` of weight `generator_cost[i]`. Building a generator at a house is the same as wiring that house to the station.\n\nNow every house has power exactly when every house is connected to the station, so the answer is the weight of the minimum spanning tree of all `n + 1` nodes. Run Kruskal on the generator edges and the wires together: sort them by cost and keep each one that joins two different union-find groups. Prim starting from the station works equally well.\n\nThe station touches every house, so a spanning tree always exists, even when the wires alone leave the village in pieces.\n\nPitfalls: building exactly one generator at the cheapest house and then taking the MST of the wires (two cheap generators can beat a long chain of wires, and the wires may not reach everyone), and handling each wire-connected group separately without ever weighing a generator against a wire.\n\nTime O((n + m) log(n + m)) for m wires, space O(n + m).",
    functionName: "min_power_cost",
    functionSignature: "def min_power_cost(n: int, generator_cost: list[int], wires: list[list[int]]) -> int:",
    starter:
      STARTER_HEADER +
      "def min_power_cost(n: int, generator_cost: list[int], wires: list[list[int]]) -> int:\n    # Your code here\n    pass\n",
    examples: [
      { input: [3, [1, 2, 2], [[0, 1, 1], [1, 2, 1]]], expected: 3 },
      { input: [2, [1, 1], [[0, 1, 5]]], expected: 2 },
      { input: [4, [10, 10, 10, 1], [[0, 1, 2], [1, 2, 2], [0, 2, 9]]], expected: 15 },
    ],
    hiddenTests: [
      { input: [1, [7], []], expected: 7 },
      { input: [3, [4, 5, 6], []], expected: 15 },
      { input: [4, [9, 9, 9, 9], [[0, 1, 1], [1, 2, 1], [2, 3, 1]]], expected: 12 },
      { input: [3, [5, 5, 5], [[0, 1, 8], [0, 1, 2], [1, 2, 3]]], expected: 10 },
      { input: [5, [3, 100, 100, 100, 3], [[0, 1, 1], [1, 2, 1], [2, 3, 1], [3, 4, 1]]], expected: 7 },
      { input: [6, [2, 50, 50, 50, 50, 2], [[0, 1, 5], [1, 2, 5], [2, 3, 5], [3, 4, 5], [4, 5, 5]]], expected: 24 },
      { input: [4, [6, 1, 6, 6], [[0, 1, 2], [2, 3, 2], [1, 2, 7]]], expected: 11 },
      { input: [8, [4, 7, 3, 11, 13, 19, 17, 10], [[1, 4, 6], [2, 7, 12], [0, 1, 10], [1, 7, 4], [0, 3, 12], [7, 2, 1], [5, 7, 2], [7, 2, 6], [7, 6, 6], [6, 5, 5]]], expected: 36 },
    ],
  },
  {
    id: "critical-cables",
    number: 560,
    title: "Critical Cables",
    difficulty: "Hard",
    topic: "Minimum Spanning Tree",
    statement:
      "A server room has `n` machines numbered `0` to `n - 1`. `edges[i] = [a, b, weight]` is a two-way cable of cost `weight` between machines `a` and `b` (`a != b`), and the cables connect all the machines. Two machines may be joined by several cables.\n\nA minimum spanning tree is a choice of cables that connects all machines with the smallest possible total weight. Cable `i` is **critical** if, once it is deleted, the cheapest way to connect all machines costs strictly more than before, or the machines can no longer all be connected.\n\nReturn the indices of all critical cables in increasing order (an empty list if there are none). Two parallel cables of equal weight can stand in for each other, so neither of them is critical.",
    explanation:
      "Run Kruskal once to get the minimum total weight `best`.\n\nThen test each cable `i`: run Kruskal again on every cable except `i`. If the remaining cables cannot connect all `n` machines, or their tree weighs more than `best`, cable `i` is critical. Deleting a cable can never make the tree cheaper, so 'strictly more' is the only change to look for.\n\nSort the cable indices by weight once and reuse that order in every run, so each test is a single union-find sweep. For m cables that is O(m log m + m^2 * alpha(n)), comfortably fast for networks of moderate size.\n\nA faster idea, for the curious: a cable is critical exactly when it lies in EVERY minimum spanning tree. Process cables in groups of equal weight; within a group, shrink the components built so far to single nodes, and a cable of the group is critical exactly when it is a bridge of that shrunken graph.\n\nPitfalls: calling a cable critical just because it appears in the one tree your Kruskal run happened to pick (with ties another tree may avoid it), and forgetting that deleting a bridge disconnects the network, which also makes it critical.\n\nTime O(m^2 * alpha(n)) after sorting, space O(n + m).",
    functionName: "critical_edges",
    functionSignature: "def critical_edges(n: int, edges: list[list[int]]) -> list[int]:",
    starter:
      STARTER_HEADER +
      "def critical_edges(n: int, edges: list[list[int]]) -> list[int]:\n    # Your code here\n    pass\n",
    examples: [
      { input: [5, [[0, 1, 1], [1, 2, 1], [2, 3, 2], [0, 3, 2], [0, 4, 3], [3, 4, 3], [1, 4, 6]]], expected: [0, 1] },
      { input: [4, [[0, 1, 1], [1, 2, 1], [2, 3, 1], [0, 3, 1]]], expected: [] },
      { input: [3, [[0, 1, 2], [1, 2, 3]]], expected: [0, 1] },
    ],
    hiddenTests: [
      { input: [1, []], expected: [] },
      { input: [2, [[0, 1, 5]]], expected: [0] },
      { input: [2, [[0, 1, 4], [1, 0, 4]]], expected: [] },
      { input: [2, [[0, 1, 4], [0, 1, 2]]], expected: [1] },
      { input: [3, [[0, 1, 1], [1, 2, 1], [0, 2, 5]]], expected: [0, 1] },
      { input: [3, [[0, 1, 1], [1, 2, 2], [0, 2, 2]]], expected: [0] },
      { input: [6, [[0, 1, 1], [1, 2, 2], [2, 0, 3], [2, 3, 9], [3, 4, 1], [4, 5, 1], [5, 3, 1]]], expected: [0, 1, 3] },
      { input: [7, [[2, 3, 1], [4, 5, 3], [6, 4, 2], [4, 2, 1], [6, 1, 2], [3, 5, 1], [4, 6, 3], [1, 0, 3], [2, 3, 3], [2, 0, 2], [0, 2, 1], [3, 5, 3]]], expected: [0, 2, 3, 4, 5, 10] },
      { input: [6, [[4, 1, 1], [2, 0, 2], [0, 4, 2], [5, 3, 2], [3, 1, 2], [2, 3, 1], [3, 2, 1], [1, 2, 2], [0, 1, 2], [3, 0, 2], [5, 4, 1], [0, 1, 2]]], expected: [0, 10] },
    ],
  },
  {
    id: "finish-the-network",
    number: 561,
    title: "Finish the Network",
    difficulty: "Medium",
    topic: "Minimum Spanning Tree",
    statement:
      "An office has `n` computers numbered `0` to `n - 1`. Some links are already built: each `[a, b]` in `existing` is a two-way link that costs nothing to use. Each `[a, b, cost]` in `offers` is a two-way link you may buy for `cost`.\n\nTwo computers can talk if a path of links joins them. Return the minimum total cost of offers to buy so that every pair of computers can talk, or `-1` if that is impossible even after buying every offer. If the existing links already connect everything, the answer is 0.",
    explanation:
      "Existing links are edges of weight 0, so this is a minimum spanning tree in which part of the forest is handed to you for free.\n\nWith union-find:\n1. Union the two ends of every existing link. Each resulting group is already connected at no cost.\n2. Sort the offers by cost and walk through them (Kruskal). Buy an offer only when its two computers are in different groups; union them and add the cost.\n3. Track the number of groups, starting at `n` and dropping by one per successful union. When it reaches 1 the office is connected. If the offers run out first, return -1.\n\nAlways buying the cheapest offer that joins two different groups is exactly Kruskal's rule, so the total is minimal.\n\nPitfalls: paying for offers between computers that existing links already join, assuming existing links form a tree (they may contain loops or repeats, which union-find simply ignores), and counting only computers that appear in some link, which misses isolated ones.\n\nTime O(e + m log m) for e existing links and m offers, space O(n + m).",
    functionName: "finish_network",
    functionSignature: "def finish_network(n: int, existing: list[list[int]], offers: list[list[int]]) -> int:",
    starter:
      STARTER_HEADER +
      "def finish_network(n: int, existing: list[list[int]], offers: list[list[int]]) -> int:\n    # Your code here\n    pass\n",
    examples: [
      { input: [4, [[0, 1]], [[1, 2, 5], [2, 3, 1], [0, 3, 4]]], expected: 5 },
      { input: [3, [[0, 1], [1, 2]], [[0, 2, 7]]], expected: 0 },
      { input: [4, [], [[0, 1, 3], [1, 2, 2]]], expected: -1 },
    ],
    hiddenTests: [
      { input: [1, [], []], expected: 0 },
      { input: [3, [], [[0, 1, 4], [1, 2, 6], [0, 2, 5]]], expected: 9 },
      { input: [5, [[0, 1], [1, 0], [2, 3]], [[0, 1, 1], [1, 2, 8], [3, 4, 2], [0, 3, 6]]], expected: 8 },
      { input: [4, [[0, 1], [1, 2], [2, 0]], []], expected: -1 },
      { input: [4, [[0, 1], [2, 3]], [[1, 2, 10], [0, 3, 3], [0, 1, 1]]], expected: 3 },
      { input: [2, [], [[0, 1, 5], [1, 0, 2]]], expected: 2 },
      { input: [6, [[0, 5], [1, 4]], [[0, 1, 7], [2, 3, 1], [3, 4, 2], [5, 2, 9], [1, 5, 3]]], expected: 6 },
      { input: [5, [[3, 4]], [[0, 1, 2], [1, 2, 2], [0, 2, 1]]], expected: -1 },
      { input: [10, [[5, 9], [7, 2], [7, 4]], [[7, 1, 15], [3, 9, 13], [0, 6, 8], [8, 2, 10], [6, 7, 4], [4, 8, 13], [6, 1, 8], [4, 0, 11], [7, 4, 10], [2, 7, 14], [4, 3, 13], [7, 3, 10]]], expected: 53 },
    ],
  },
  {
    id: "reconstruct-itinerary",
    number: 562,
    title: "Reconstruct the Itinerary",
    difficulty: "Hard",
    topic: "Graph",
    statement:
      "A traveller mixed up the order of their flights. Each `[from, to]` in `tickets` is a one-way flight, and every airport is named by three uppercase letters. The same flight may appear on several tickets.\n\nRebuild a trip that starts at the airport `start` and uses every ticket exactly once, and return the airports in the order they are visited (so the list has `len(tickets) + 1` entries). At least one such trip exists. If there are several, return the smallest one when the trips are compared airport by airport: at the first position where two trips differ, the one with the alphabetically earlier airport is smaller.\n\nWith no tickets the trip is just `[start]`.",
    explanation:
      "Using every ticket exactly once means walking every edge of a directed graph exactly once: an **Eulerian path**. Hierholzer's algorithm builds one in near-linear time.\n\nFor each airport keep its destinations sorted (a min-heap, or a list sorted in reverse so `pop()` returns the smallest). Run a DFS from `start`: at an airport, while it still has unused tickets, take the smallest destination and continue from there. When an airport has no tickets left, append it to the route. The route comes out backwards, so reverse it at the end.\n\nWhy this copes with dead ends: flying greedily to the alphabetically smallest airport can strand you with tickets left over. The stranded airport is appended first, so after reversing it sits at the very end, and the leftover tickets are explored and placed before it. Appending on the way back out is what makes that splice automatic.\n\nBacktracking (try destinations in sorted order and undo a choice when you get stuck) is also correct, but it can take exponential time on unlucky inputs.\n\nPitfalls: storing tickets in a set (duplicates must all be used), appending airports on the way in instead of on the way out, and forgetting the final reverse. An explicit stack avoids the recursion limit on long trips.\n\nTime O(E log E) for E tickets, space O(E).",
    functionName: "find_itinerary",
    functionSignature: "def find_itinerary(tickets: list[list[str]], start: str) -> list[str]:",
    starter:
      STARTER_HEADER +
      "def find_itinerary(tickets: list[list[str]], start: str) -> list[str]:\n    # Your code here\n    pass\n",
    examples: [
      { input: [[["BOS", "ATL"], ["DEN", "BOS"], ["ATL", "MIA"], ["SEA", "DEN"]], "SEA"], expected: ["SEA", "DEN", "BOS", "ATL", "MIA"] },
      { input: [[["AAA", "BBB"], ["AAA", "CCC"], ["CCC", "AAA"]], "AAA"], expected: ["AAA", "CCC", "AAA", "BBB"] },
      { input: [[["SEA", "DEN"], ["DEN", "SEA"], ["SEA", "DEN"], ["DEN", "SEA"]], "SEA"], expected: ["SEA", "DEN", "SEA", "DEN", "SEA"] },
    ],
    hiddenTests: [
      { input: [[], "ORD"], expected: ["ORD"] },
      { input: [[["LAX", "SFO"]], "LAX"], expected: ["LAX", "SFO"] },
      { input: [[["XYZ", "ABC"], ["ABC", "XYZ"], ["XYZ", "DEF"], ["DEF", "XYZ"]], "XYZ"], expected: ["XYZ", "ABC", "XYZ", "DEF", "XYZ"] },
      { input: [[["HUB", "AAA"], ["AAA", "HUB"], ["HUB", "BBB"], ["HUB", "CCC"], ["CCC", "HUB"]], "HUB"], expected: ["HUB", "AAA", "HUB", "CCC", "HUB", "BBB"] },
      { input: [[["MMM", "ZZZ"], ["ZZZ", "AAA"], ["AAA", "MMM"], ["MMM", "AAA"]], "MMM"], expected: ["MMM", "AAA", "MMM", "ZZZ", "AAA"] },
      { input: [[["PDX", "ANC"], ["ANC", "PDX"], ["PDX", "ANC"], ["ANC", "HNL"], ["HNL", "ANC"]], "PDX"], expected: ["PDX", "ANC", "HNL", "ANC", "PDX", "ANC"] },
      { input: [[["ZRH", "GVA"], ["GVA", "BSL"], ["BSL", "GVA"], ["GVA", "ZRH"], ["ZRH", "BSL"]], "ZRH"], expected: ["ZRH", "BSL", "GVA", "ZRH", "GVA", "BSL"] },
      { input: [[["AMS", "MAD"], ["AMS", "CDG"], ["MAD", "AMS"], ["LIS", "MAD"], ["AMS", "LIS"], ["CDG", "FRA"], ["LIS", "MAD"], ["FRA", "AMS"], ["MAD", "LIS"], ["CDG", "AMS"]], "CDG"], expected: ["CDG", "AMS", "CDG", "FRA", "AMS", "LIS", "MAD", "AMS", "MAD", "LIS", "MAD"] },
      { input: [[["SEA", "LAX"], ["ORD", "BOS"], ["ORD", "DEN"], ["BOS", "SEA"], ["BOS", "SEA"], ["DEN", "ATL"], ["SEA", "BOS"], ["BOS", "DEN"], ["BOS", "DEN"], ["ORD", "BOS"], ["ATL", "SEA"], ["SEA", "LAX"], ["DEN", "SEA"], ["SEA", "BOS"], ["DEN", "LAX"], ["LAX", "DEN"], ["LAX", "ORD"], ["DEN", "ORD"], ["LAX", "ATL"], ["LAX", "ORD"], ["BOS", "ORD"], ["ATL", "LAX"]], "BOS"], expected: ["BOS", "DEN", "ATL", "LAX", "ATL", "SEA", "BOS", "DEN", "LAX", "DEN", "ORD", "BOS", "ORD", "BOS", "SEA", "BOS", "SEA", "LAX", "ORD", "DEN", "SEA", "LAX", "ORD"] },
    ],
  },
];
