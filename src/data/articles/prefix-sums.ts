import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'prefix-sums',
  tagline: 'Pay O(n) once so every range sum is one subtraction.',
  intro:
    'A prefix sum array stores the running total of a list: `prefix[i]` is the sum of the first `i` elements. Any contiguous range is then the difference of two running totals, so its sum costs O(1) instead of the O(n) it takes to add the range up. The same subtraction drives a family of subarray problems: a subarray sums to `k` exactly when two prefixes differ by `k`, which turns a search over O(n^2) subarrays into one pass with a hash map.',
  whenToUse: [
    'Many queries ask for the sum, or the count of something, over ranges of an array that does not change.',
    'You must count or find subarrays whose sum equals `k`, is divisible by `k`, or is balanced, and values can be negative.',
    'Every index needs the total to its left and to its right: pivot indexes, split points, products of everything else.',
    'Many updates each add a value to a whole range, and the final array is read once at the end.',
    'A grid needs many rectangle sums.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Build an array one longer than the input. `prefix[0] = 0` is the sum of no elements, and each later entry adds one more: `prefix[i + 1] = prefix[i] + nums[i]`. The sum of `nums[l..r]`, both ends included, is everything up to `r` minus everything before `l`.',
    },
    {
      type: 'callout',
      title: 'The convention',
      text: '`prefix[i]` is the sum of the first `i` elements, `nums[0..i-1]`. So `sum(nums[l..r]) = prefix[r + 1] - prefix[l]`. The leading 0 means a range that starts at index 0 needs no special case.',
    },
    {
      type: 'code',
      code: `def build_prefix(nums):
    prefix = [0] * (len(nums) + 1)
    for i, x in enumerate(nums):
        prefix[i + 1] = prefix[i] + x
    return prefix

def range_sum(prefix, l, r):     # nums[l..r] inclusive
    return prefix[r + 1] - prefix[l]`,
      caption: '`list(itertools.accumulate(nums, initial=0))` builds the same list.',
    },
    {
      type: 'steps',
      items: [
        '`nums = [3, -2, 5, 1, -4, 6]`. Start from `prefix = [0]` and add each value: 3, then 3 - 2 = 1, then 1 + 5 = 6.',
        'Continue: 6 + 1 = 7, 7 - 4 = 3, 3 + 6 = 9. The array is `[0, 3, 1, 6, 7, 3, 9]`.',
        'Query `l = 1`, `r = 3`: `prefix[4] - prefix[1] = 7 - 3 = 4`.',
        'Check: `-2 + 5 + 1 = 4`. The subtraction removed exactly the 3 that comes before index 1.',
      ],
    },
    {
      type: 'p',
      text: 'The subtraction also runs the other way. Instead of asking for the sum of a given range, ask which ranges have a given sum. The subarray `nums[j..i]` sums to `k` exactly when `prefix[i + 1] - prefix[j] = k`, that is, when some earlier prefix equals `current - k`. So scan once with a running sum and count how many times each prefix value has appeared.',
    },
    {
      type: 'code',
      code: `def subarray_sum(nums, k):
    seen = {0: 1}                # the empty prefix
    current = count = 0
    for x in nums:
        current += x
        count += seen.get(current - k, 0)   # starts that work
        seen[current] = seen.get(current, 0) + 1
    return count`,
      caption: 'Look up before recording, so a subarray is never empty.',
    },
    {
      type: 'steps',
      items: [
        '`nums = [1, -1, 1, 1]`, `k = 1`, `seen = {0: 1}`. Index 0: the sum is 1 and `1 - k = 0` was seen once. Count 1, for `[1]`.',
        'Index 1: the sum is 0 and -1 was never seen. Now `seen = {0: 2, 1: 1}`.',
        'Index 2: the sum is 1, and 0 was seen twice. Count 3: `[1, -1, 1]` and the `[1]` at index 2.',
        'Index 3: the sum is 2, and 1 was seen twice. Count 5: `[-1, 1, 1]` and the `[1]` at index 3.',
      ],
    },
    {
      type: 'callout',
      title: 'Why not a sliding window',
      text: 'A window shrinks when its sum is too big, which assumes that dropping elements lowers the sum. With negative values that is false, and the window skips valid subarrays. The prefix map makes no assumption about signs.',
    },
    {
      type: 'p',
      text: 'Two changes cover most of the family. For divisibility, two prefixes with the same remainder mod `k` differ by a multiple of `k`, so key the map by `current % k`. For the **longest** subarray instead of a count, store the first index of each prefix value and never overwrite it, since the earliest start gives the longest subarray. The empty prefix then sits at index -1.',
    },
    {
      type: 'code',
      code: `def longest_subarray_with_sum(nums, k):
    first = {0: -1}              # prefix value -> earliest index
    current = best = 0
    for i, x in enumerate(nums):
        current += x
        if current - k in first:
            best = max(best, i - first[current - k])
        first.setdefault(current, i)   # keep the earliest
    return best`,
    },
    {
      type: 'p',
      text: 'Prefix sums also undo a **difference array**. To add `v` to every element of `l..r`, record only the edges: `diff[l] += v` and `diff[r + 1] -= v`. A prefix sum over `diff` at the end carries each `+v` forward until the matching `-v` cancels it. Each update costs O(1), so `u` updates on `n` slots cost O(n + u) instead of O(n * u).',
    },
    {
      type: 'code',
      code: `def seat_totals(bookings, n):
    diff = [0] * (n + 1)
    for first, last, seats in bookings:   # flights 1..n
        diff[first - 1] += seats
        diff[last] -= seats               # just after the range
    totals, running = [], 0
    for i in range(n):
        running += diff[i]
        totals.append(running)
    return totals`,
    },
    {
      type: 'p',
      text: 'In a grid, let `P[r][c]` be the sum of every cell above and to the left of `(r, c)`, exclusive, with an extra zero row and column. Build it by inclusion-exclusion, then answer any rectangle with four lookups: take the big block, subtract the strip above and the strip to the left, and add back the corner block that was subtracted twice.',
    },
    {
      type: 'code',
      code: `def build_2d(grid):
    rows, cols = len(grid), len(grid[0])
    P = [[0] * (cols + 1) for _ in range(rows + 1)]
    for r in range(rows):
        for c in range(cols):
            P[r + 1][c + 1] = (grid[r][c] + P[r][c + 1]
                               + P[r + 1][c] - P[r][c])
    return P

def region(P, r1, c1, r2, c2):   # corners inclusive
    return P[r2 + 1][c2 + 1] - P[r1][c2 + 1] - P[r2 + 1][c1] + P[r1][c1]`,
    },
    {
      type: 'callout',
      title: 'When prefix sums stop working',
      text: 'A prefix array assumes the data does not change. One point update shifts every later prefix, which costs O(n). When updates and queries interleave, use a Fenwick tree or the Segment Tree pattern for O(log n) each.',
    },
  ],
  complexity: {
    time: 'O(n) build, O(1) per query',
    space: 'O(n)',
    note: 'The hash-map versions are one O(n) pass on average with O(n) extra space. A 2-D table costs O(R * C) to build, and each rectangle query is O(1).',
  },
  variations: [
    {
      name: 'Range counts and split points',
      idea: 'The summed value can be an indicator, 1 for a vowel or a book and 0 otherwise, so a range query counts things. At a split point the left total is a prefix and the right total is `total - left - nums[i]`, which answers pivot and balance questions in one pass. The minimum prefix is the lowest a running balance ever falls.',
      problems: ['quick-range-totals', 'vowel-range-counts', 'books-between-bookends', 'find-pivot-index', 'left-right-sum-gap', 'minimum-safe-start'],
    },
    {
      name: 'Counting subarrays with earlier prefixes',
      idea: 'Add `seen[key]` before recording the current key. The key is the prefix itself for an exact sum, the remainder for divisibility, and the parity for odd sums, since a subarray is odd exactly when its two prefixes differ in parity. When the target is a range `[lower, upper]`, a hash map cannot match it; count earlier prefixes in a range with merge sort or a Fenwick tree (see Segment Tree), in O(n log n).',
      code: `def count_divisible_subarrays(nums, k):
    seen = {0: 1}                # remainder -> count
    current = count = 0
    for x in nums:
        current = (current + x) % k    # never negative in Python
        count += seen.get(current, 0)
        seen[current] = seen.get(current, 0) + 1
    return count`,
      problems: ['subarray-sum-k', 'count-subarrays-with-sum', 'subarrays-divisible-by-k', 'odd-sum-subarrays', 'three-way-equal-splits', 'count-range-sums'],
    },
    {
      name: 'Longest subarray with a first-index map',
      idea: 'Keep the earliest index of each prefix value. Equal numbers of 0s and 1s becomes a sum of 0 once each 0 is counted as -1. For a multiple of `k` with length at least 2, key by remainder and check `i - first[r] >= 2`.',
      problems: ['longest-subarray-with-sum', 'longest-balanced-binary-run', 'continuous-subarray-sum'],
    },
    {
      name: 'XOR, products and running bests',
      idea: 'Any operation with an inverse supports range queries the same way: XOR undoes itself, so the XOR of `l..r` is `px[r + 1] ^ px[l]` (see Bitwise XOR). Products have no safe inverse once zeros appear and max has none, so use them only in passes anchored at an end: the product left of `i` times the product right of `i`, or the best window on each side of a split.',
      code: `def product_except_self(nums):
    out = [1] * len(nums)
    left = 1
    for i in range(len(nums)):          # product left of i
        out[i] = left
        left *= nums[i]
    right = 1
    for i in range(len(nums) - 1, -1, -1):
        out[i] *= right                 # times product right of i
        right *= nums[i]
    return out`,
      problems: ['range-xor-queries', 'product-except-self', 'running-product-except-self', 'best-two-windows', 'best-three-windows'],
    },
    {
      name: 'Difference arrays in 1-D and 2-D',
      idea: 'In Car Pooling, passengers board at `start` and leave at `end` before anyone else boards there, so the `-p` goes at `end`, not `end + 1`. In 2-D, adding `v` to a rectangle marks four corners: `+v` at `(r1, c1)` and `(r2 + 1, c2 + 1)`, `-v` at `(r1, c2 + 1)` and `(r2 + 1, c1)`. Prefix sums along each row and then down each column rebuild the grid.',
      problems: ['flight-seat-totals', 'car-pooling', 'paint-rectangles'],
    },
    {
      name: '2-D sums and collapsed rows',
      idea: 'Region queries use the 2-D table directly. To count submatrices with a target sum, fix a top and a bottom row, collapse the columns between them into one array of column sums, and run the 1-D prefix-map count on it. That is O(R^2 * C) instead of checking all O(R^2 * C^2) rectangles.',
      problems: ['matrix-region-sums', 'count-target-submatrices'],
    },
  ],
  pitfalls: [
    'Mixing conventions. With `prefix[i]` as the sum of the first `i` elements, the range `l..r` is `prefix[r + 1] - prefix[l]`; `prefix[r] - prefix[l]` drops `nums[r]`.',
    'Forgetting the empty prefix. Without `{0: 1}`, or `{0: -1}` for first indexes, subarrays that start at index 0 are never found.',
    'Recording the current prefix before looking up `current - k`. With `k = 0` every position then matches itself and counts an empty subarray.',
    'Overwriting the first index in a longest-subarray map. A later index only gives a shorter subarray, so keep the earliest.',
    'Taking `%` of a negative sum in Java, C++ or JavaScript, where `-1 % 5` is `-1`. Normalize with `((x % k) + k) % k`, or equal remainders will not match.',
  ],
};

export default article;
