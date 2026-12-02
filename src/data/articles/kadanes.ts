import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'kadanes',
  tagline: 'At every element, extend the best run or start a new one.',
  intro:
    "Kadane's algorithm finds the contiguous subarray with the largest sum in one pass. The brute force tries all O(n^2) pairs of start and end. Kadane notices that the best subarray ending at index `i` is built from the best subarray ending at `i - 1`: either extend it by `nums[i]` or drop it and start fresh at `nums[i]`. Keeping that one number, plus the best seen so far, gives O(n) time and O(1) space. The same extend-or-restart choice handles products, circular arrays and stock profits.",
  whenToUse: [
    'The answer is the largest (or smallest) sum or product of a **contiguous** subarray.',
    'There is no target value and no length limit, only the best run.',
    'Values can be negative, so taking every element is not always best.',
    'The problem rephrases as a best run of gains: daily price changes, +1 and -1 for flipping a segment, row sums of a band of columns.',
    'O(n) time and O(1) extra space are expected.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Define `best_ending[i]` as the largest sum of a subarray that ends exactly at index `i`. Such a subarray is either `[nums[i]]` alone or a subarray ending at `i - 1` with `nums[i]` added, and the best of the second kind uses `best_ending[i - 1]`. So `best_ending[i] = max(nums[i], best_ending[i - 1] + nums[i])`, and the answer is the largest `best_ending[i]` over all `i`. Each step reads only the previous value, so one variable replaces the table.',
    },
    {
      type: 'callout',
      title: 'Why restarting is safe',
      text: 'The two options differ only by `best_ending[i - 1]`. When it is negative, every subarray that keeps that prefix would be larger without it, so starting over at `nums[i]` loses nothing. When it is zero or positive, extending can only help. Negative values can still sit inside the best subarray; only a negative running sum is dropped.',
    },
    {
      type: 'code',
      code: `def max_sub_array(nums):
    current = best = nums[0]     # not 0: all values may be negative
    for x in nums[1:]:
        current = max(x, current + x)   # extend or restart
        best = max(best, current)
    return best`,
    },
    {
      type: 'steps',
      items: [
        '`nums = [-2, 1, -3, 4, -1, 2, 1]`. Start with `current = best = -2`.',
        '`x = 1`: extending gives -1, which is less than 1, so restart. `current = 1`, `best = 1`.',
        '`x = -3`: extending gives -2, which beats -3. `current = -2`, `best` stays 1.',
        '`x = 4`: extending gives 2, less than 4, so restart. `current = 4`, `best = 4`.',
        '`x = -1, 2, 1`: extend each time to 3, 5 and 6. The answer is 6, from `[4, -1, 2, 1]` at indexes 3 to 6.',
      ],
    },
    {
      type: 'p',
      text: 'Starting from `nums[0]` matters. If every value is negative, the answer is the largest single value. Starting `best` at 0 would return 0, the sum of an empty subarray, which the problem does not allow. Only when the statement says an empty subarray counts is 0 the right start.',
    },
    {
      type: 'p',
      text: 'To report where the best subarray is, remember where the current run began. A restart moves the start to `i`. Whenever `best` improves, save that start and `i`. Restarting exactly when `current < 0` is the same rule as `max(x, current + x)`, because `current + x < x` means `current < 0`.',
    },
    {
      type: 'code',
      code: `def max_sub_array_bounds(nums):
    current = best = nums[0]
    start = best_l = best_r = 0
    for i in range(1, len(nums)):
        if current < 0:              # restart at i
            current, start = nums[i], i
        else:                        # extend
            current += nums[i]
        if current > best:
            best, best_l, best_r = current, start, i
    return best, best_l, best_r`,
      caption: 'Returns `(6, 3, 6)` for the example above.',
    },
    {
      type: 'p',
      text: 'The same answer comes from prefix sums. The sum of `nums[i..j]` is `P[j + 1] - P[i]`, so the best subarray ending at `j` subtracts the smallest prefix before it, and Kadane\'s `current` equals `P[j + 1] - min(P[0..j])` without storing `P`. Seen this way, Kadane is a sliding window whose left edge jumps to `i` whenever the running sum before `i` is negative. That shortcut only works because nothing else constrains the window: with an exact target sum use Prefix Sums, and with a budget such as at most `k` zeros use Sliding Window.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'After processing index `i`, `current` is the best sum of a subarray ending at `i`, and `best` is the best sum of any subarray inside `nums[0..i]`.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    note: 'Two variables per tracked quantity. The matrix extension runs Kadane once per pair of columns, O(C^2 * R) in total.',
  },
  variations: [
    {
      name: 'Prefix minimum: buy low, sell high',
      idea: 'Prices are prefix sums of the daily changes, so the best single trade is Kadane over those changes, or more directly, today\'s price minus the lowest earlier price. On the prefix sums of any array, the same idea solves Maximum Subarray, provided the sale comes strictly after the purchase so the subarray is never empty. The running-best trick also handles any score that splits into a left part and a right part, such as `(ratings[i] + i) + (ratings[j] - j)`.',
      code: `def max_profit(prices):
    lowest, best = float('inf'), 0
    for p in prices:
        lowest = min(lowest, p)          # cheapest buy so far
        best = max(best, p - lowest)     # sell today
    return best`,
      problems: ['best-time-stock', 'scenic-stop-pair', 'max-subarray'],
    },
    {
      name: 'Maximum product: track max and min',
      idea: 'A negative value turns the most negative product into the most positive, so keep both the largest and the smallest product ending at each index. Each new pair comes from three candidates: `x` alone, `hi * x` and `lo * x`. A zero makes both 0, and the next element restarts from itself.',
      code: `def max_product(nums):
    hi = lo = best = nums[0]
    for x in nums[1:]:
        candidates = (x, hi * x, lo * x)
        hi, lo = max(candidates), min(candidates)
        best = max(best, hi)
    return best`,
      problems: ['max-product-subarray'],
    },
    {
      name: 'Circular arrays',
      idea: 'A subarray that wraps around the end leaves out one contiguous middle block, so the best wrapping sum is `total - min_subarray`. Run Kadane for the maximum and the minimum in the same pass. If every value is negative, the minimum subarray is the whole array and `total - min` is the empty sum 0, so return the plain maximum.',
      code: `def max_circular_subarray(nums):
    cur_max = cur_min = best_max = best_min = total = nums[0]
    for x in nums[1:]:
        cur_max = max(x, cur_max + x)
        best_max = max(best_max, cur_max)
        cur_min = min(x, cur_min + x)
        best_min = min(best_min, cur_min)
        total += x
    if best_max < 0:                     # all values negative
        return best_max
    return max(best_max, total - best_min)`,
      problems: ['circular-maximum-subarray'],
    },
    {
      name: 'At most one deletion',
      idea: 'Keep two states per index: `keep`, the best sum ending here with nothing deleted, and `dropped`, the best sum ending here with one element deleted. A deletion either happened earlier, `dropped + x`, or removes `x` itself, which leaves the previous `keep`. Update `dropped` before `keep` so it reads the old value.',
      code: `def max_sum_one_deletion(arr):
    keep = best = arr[0]
    dropped = float('-inf')              # no deletion possible yet
    for x in arr[1:]:
        dropped = max(dropped + x, keep)  # old keep: x deleted
        keep = max(x, keep + x)
        best = max(best, keep, dropped)
    return best`,
      problems: [],
    },
    {
      name: 'Best rectangle in a matrix',
      idea: 'Fix a left and a right column. Summing each row between them collapses the band into one array, and the best rectangle inside that band is the best subarray of that array. Growing the right column updates the row sums in O(R), so the whole search is O(C^2 * R).',
      code: `def max_sum_rectangle(grid):
    rows, cols = len(grid), len(grid[0])
    best = grid[0][0]
    for left in range(cols):
        sums = [0] * rows                # row sums over left..right
        for right in range(left, cols):
            for r in range(rows):
                sums[r] += grid[r][right]
            best = max(best, max_sub_array(sums))
    return best`,
      problems: [],
    },
    {
      name: 'Drop a negative branch in a tree',
      idea: 'The best path through a tree node takes the node plus the best downward gain from each child, where a negative gain is replaced by 0. That clamp is the restart rule applied to branches. The Tree DFS pattern covers the traversal.',
      problems: ['binary-tree-max-path-sum'],
    },
  ],
  pitfalls: [
    'Starting `best` at 0. An all-negative input then returns 0, the sum of an empty subarray, instead of its largest value.',
    'Updating `best` only when restarting, or before updating `current`. The comparison must run after every step, with the new `current`.',
    'Tracking only the maximum in a product problem. `[-2, 3, -4]` needs the minimum -6 at index 1 to reach 24.',
    'Forgetting the all-negative case in the circular version. `total - min_subarray` is then 0, which uses no elements.',
    'Using Kadane when the subarray must hit an exact sum or stay under a length or budget limit. Those constraints need prefix sums or a sliding window.',
  ],
};

export default article;
