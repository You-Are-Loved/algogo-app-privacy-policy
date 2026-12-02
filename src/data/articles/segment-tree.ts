import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'segment-tree',
  tagline: 'Keep a summary for every half, quarter and eighth of the array.',
  intro:
    'A segment tree answers range questions, such as the sum or the minimum of `nums[l..r]`, while the array keeps changing. Prefix sums answer a range sum in O(1) but must rewrite O(n) entries after a single change. A plain array changes a value in O(1) but needs O(n) to add up a range. With q operations of both kinds, each approach costs O(n * q). A segment tree stores a summary for each half, quarter and so on of the array, so a query combines O(log n) stored pieces and an update refreshes O(log n) of them.',
  whenToUse: [
    'Range queries such as sum, min, max or gcd are mixed with updates to single elements.',
    'Whole ranges are updated at once, such as adding `v` to `nums[l..r]`, with range queries in between.',
    'For each element you need how many elements before or after it are smaller or larger.',
    'You count pairs `i < j` whose values satisfy a condition, such as inversions.',
    'The limits allow O((n + q) log n) but not O(n * q), for example 10^5 values and 10^5 operations.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'The root covers the whole array `[0, n - 1]`. A node covering `[l, r]` with `l < r` splits at `m = (l + r) // 2`: its left child covers `[l, m]` and its right child covers `[m + 1, r]`. Leaves cover one index each. Every node stores the sum of its range, which is the sum of its two children. The nodes live in a flat list with the root at index 1 and the children of node `i` at `2i` and `2i + 1`. A list of `4n` slots is always large enough.',
    },
    {
      type: 'callout',
      title: 'The three query cases',
      text: 'A node whose range misses the query contributes nothing. A node whose range lies inside the query contributes its stored value without looking deeper. Only a node that partly overlaps the query asks its two children.',
    },
    {
      type: 'code',
      code: `def build(t, nums, node, l, r):
    if l == r:
        t[node] = nums[l]            # a leaf holds one value
        return
    m = (l + r) // 2
    build(t, nums, 2 * node, l, m)
    build(t, nums, 2 * node + 1, m + 1, r)
    t[node] = t[2 * node] + t[2 * node + 1]

def query(t, node, l, r, ql, qr):
    if qr < l or r < ql:
        return 0                     # no overlap
    if ql <= l and r <= qr:
        return t[node]               # fully covered
    m = (l + r) // 2                 # partial overlap
    return (query(t, 2 * node, l, m, ql, qr) +
            query(t, 2 * node + 1, m + 1, r, ql, qr))`,
      caption: 'Call with `t = [0] * (4 * n)`, then `build(t, nums, 1, 0, n - 1)` and `query(t, 1, 0, n - 1, ql, qr)`.',
    },
    {
      type: 'steps',
      items: [
        'Build on `[5, 8, 6, 3]`: the leaves hold `5, 8, 6, 3`. Their parents hold `[0..1] = 13` and `[2..3] = 9`, and the root holds `[0..3] = 22`.',
        'Query `sum(1..3)`: the root `[0..3]` only partly overlaps, so it asks both children.',
        '`[0..1]` also partly overlaps. Its left child `[0..0]` misses the range and returns 0. Its right child `[1..1]` is inside and returns 8.',
        '`[2..3]` lies inside the range, so it returns 9 without visiting its leaves.',
        'The answer is `8 + 9 = 17`, read from two stored nodes.',
      ],
    },
    {
      type: 'p',
      text: 'A point update changes one leaf and then every node above it, because those are the only ranges that contain the index. That is one node per level, O(log n) in total.',
    },
    {
      type: 'code',
      code: `def update(t, node, l, r, i, val):
    if l == r:
        t[node] = val
        return
    m = (l + r) // 2
    if i <= m:
        update(t, 2 * node, l, m, i, val)
    else:
        update(t, 2 * node + 1, m + 1, r, i, val)
    t[node] = t[2 * node] + t[2 * node + 1]  # refresh`,
      caption: 'Setting `nums[2] = 10` in the example rewrites the leaf, then `[2..3]` becomes 13 and the root 26.',
    },
    {
      type: 'callout',
      title: 'Why a query is O(log n)',
      text: 'On each level, only the nodes that contain the left end or the right end of the query can partly overlap it, so at most two nodes per level ask their children. Every other node visited returns at once. That caps a query at about four nodes per level, and there are O(log n) levels.',
    },
    {
      type: 'p',
      text: 'The same tree fits in `2n` slots without recursion. Put the leaves at indices `n` to `2n - 1` and fill each parent `i` from `2i` and `2i + 1`, going down from `n - 1`. An update walks up with `i //= 2`. A query moves two pointers up from both ends of the range. When the left pointer sits on a right child, its parent also covers a value left of the range, so the pointer takes this node alone and steps right. The right end mirrors this.',
    },
    {
      type: 'code',
      code: `class SumTree:
    def __init__(self, nums):
        n = self.n = len(nums)
        self.t = [0] * n + list(nums)  # leaves at n..2n-1
        for i in range(n - 1, 0, -1):
            self.t[i] = self.t[2 * i] + self.t[2 * i + 1]
    def set(self, i, val):
        i += self.n
        self.t[i] = val
        while i > 1:                 # refresh the ancestors
            i //= 2
            self.t[i] = self.t[2 * i] + self.t[2 * i + 1]
    def sum(self, l, r):             # inclusive l..r
        res, l, r = 0, l + self.n, r + self.n + 1
        while l < r:
            if l & 1:                # l is a right child
                res += self.t[l]; l += 1
            if r & 1:                # r - 1 is a left child
                r -= 1; res += self.t[r]
            l, r = l // 2, r // 2
        return res`,
      caption: 'Works for any n, not only powers of two, as long as the merge does not depend on order.',
    },
    {
      type: 'p',
      text: 'Nothing above depends on addition except the merge line and the value returned for no overlap. Any associative merge works: min, max, gcd, xor. The no-overlap value must be the identity of the merge, the value that changes nothing: 0 for sum, xor and gcd, infinity for min, minus infinity for max. Range minimum also shows why prefix sums are not always an option, even without updates: a minimum cannot be subtracted back out.',
    },
    {
      type: 'callout',
      title: 'Check for a lighter tool first',
      text: 'With no updates, prefix sums answer range sums in O(1) (see Prefix Sums). If every update comes before every query, a difference array applies each range add in O(1). If the queries can be answered offline in a convenient order, sorting plus a sweep is often enough. A segment tree earns its code when updates and queries interleave.',
    },
  ],
  complexity: {
    time: 'O(log n) per query or update',
    space: 'O(n)',
    note: 'Building takes O(n). The recursive layout uses 4n slots, the bottom-up layout 2n, and a Fenwick tree n + 1.',
  },
  variations: [
    {
      name: 'Min, max, gcd and other merges',
      idea: 'Change the merge line and the no-overlap value, and the same tree answers range minimum, maximum, gcd or xor. A node can also store a small record, such as the maximum and how often it occurs, as long as two records combine into the record of the joined range.',
      problems: ['range-min-with-updates'],
    },
    {
      name: 'Lazy propagation for range updates',
      idea: 'Adding `v` to every index in `[l, r]` would touch O(n) leaves. Instead, stop at fully covered nodes as a query does: raise the node by `v` and record `v` as a tag its children still owe. Before any later operation goes inside that node, push the tag down one level. For range assignment the tag holds the assigned value, and a newer assignment replaces an older tag.',
      code: `def push(t, lz, node):
    for c in (2 * node, 2 * node + 1):  # hand the tag down
        t[c] += lz[node]
        lz[c] += lz[node]
    lz[node] = 0

def add(t, lz, node, l, r, ql, qr, v):
    if qr < l or r < ql:
        return
    if ql <= l and r <= qr:
        t[node] += v             # its max rises by v
        lz[node] += v            # children still owe v
        return
    push(t, lz, node)
    m = (l + r) // 2
    add(t, lz, 2 * node, l, m, ql, qr, v)
    add(t, lz, 2 * node + 1, m + 1, r, ql, qr, v)
    t[node] = max(t[2 * node], t[2 * node + 1])`,
      problems: ['range-add-range-max'],
    },
    {
      name: 'Fenwick tree for prefix sums',
      idea: 'A Fenwick tree, or binary indexed tree, keeps in slot `i` (1-indexed) the sum of the `i & -i` values that end at `i`. Adding to an index climbs by adding the lowest set bit; a prefix sum descends by removing it. Both are O(log n) on one array of n + 1 numbers, and a range sum is `prefix(r) - prefix(l - 1)`. It relies on subtraction, so it suits sums and counts but not range minimum.',
      code: `class Fenwick:
    def __init__(self, n):
        self.t = [0] * (n + 1)   # 1-indexed inside
    def add(self, i, delta):     # nums[i] += delta
        i += 1
        while i < len(self.t):
            self.t[i] += delta
            i += i & -i          # next slot covering i
    def prefix(self, i):         # nums[0] + ... + nums[i]
        i, s = i + 1, 0
        while i > 0:
            s += self.t[i]
            i -= i & -i          # drop the lowest set bit
        return s`,
      problems: ['range-sum-with-updates', 'count-smaller-within-k'],
    },
    {
      name: 'Count with a tree over values',
      idea: 'To count, for each element, the smaller elements after it, index the tree by value instead of position. Replace each value by its rank in sorted order (coordinate compression), scan from the right, count the ranks below the current one, then add the current rank. When only the next `k` elements count, the tree must hold just those: before answering position `i`, add -1 at the rank of `nums[i + k + 1]`, the element that has just left the window. Conditions such as `nums[i] > 2 * nums[j]`, or a prefix sum falling in `[S - upper, S - lower]`, become the same count over ranks.',
      code: `def count_smaller(nums):
    rank = {v: i for i, v in enumerate(sorted(set(nums)))}
    fw, out = Fenwick(len(rank)), []
    for x in reversed(nums):
        out.append(fw.prefix(rank[x] - 1))  # ranks below x
        fw.add(rank[x], 1)
    return out[::-1]`,
      problems: ['smaller-numbers-behind', 'count-smaller-within-k', 'reverse-pairs', 'count-range-sums'],
    },
  ],
  pitfalls: [
    'Sizing the recursive tree as `2n`. With the root at 1 and children at `2i` and `2i + 1`, an n that is not a power of two can use indices up to almost `4n`.',
    'Returning the wrong identity for no overlap, such as 0 in a min tree. Any query whose recursion meets a missed node mixes that 0 into its answer.',
    'Recomputing the parent before the recursive update calls, or not at all. The leaf changes but the nodes above keep the old sum.',
    'Skipping the push-down before going into a lazy node. Its children still hold values from before the pending update, and the parent is rebuilt from stale data.',
    'Calling a Fenwick tree with index 0 without shifting. `0 & -0` is 0, so the update loop never moves and runs forever.',
    'Building a segment tree when nothing is updated. Prefix sums answer the same range sums in O(1) with a few lines of code.',
  ],
};

export default article;
