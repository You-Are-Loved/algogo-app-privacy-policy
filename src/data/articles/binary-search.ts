import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'binary-search',
  tagline: 'Halve the search range until one candidate is left.',
  intro:
    'Binary search finds a position in an ordered range by testing the middle and throwing away the half that cannot hold the answer. The brute force it replaces is a linear scan that checks every candidate. Each test removes half of what is left, so a million candidates need about 20 tests instead of a million. It works on anything with a yes/no boundary, not only on sorted arrays.',
  whenToUse: [
    'The input is sorted, or sorted and then rotated, and you need an index or a value.',
    'The statement asks for the first or last position where some condition holds.',
    'You must find the minimum value that works or the maximum value that still works, and checking one candidate value is easy.',
    'The required running time is `O(log n)`, or the range of possible answers is too large to scan (up to `10**9` or more).',
    'A condition is false for every candidate up to some point and true for every candidate after it.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Keep two bounds, `lo` and `hi`, and one promise: **if the answer exists, it is inside the bounds**. Each step looks at the middle element and uses the ordering to prove that one half cannot hold the answer. That half is cut off. The promise still holds for the smaller range, so you repeat until the range is empty or has one element.',
    },
    {
      type: 'code',
      code: `def binary_search(nums, target):
    lo, hi = 0, len(nums) - 1      # both ends included
    while lo <= hi:
        mid = (lo + hi) // 2
        if nums[mid] == target:
            return mid
        if nums[mid] < target:
            lo = mid + 1           # target is right of mid
        else:
            hi = mid - 1           # target is left of mid
    return -1`,
      caption: 'Exact match with inclusive bounds.',
    },
    {
      type: 'steps',
      items: [
        'Input `[1, 3, 5, 7, 9, 11]`, target `7`. Start with `lo = 0`, `hi = 5`.',
        '`mid = 2`, value `5`. It is less than `7`, and everything left of it is smaller still, so set `lo = 3`.',
        '`mid = 4`, value `9`. It is greater than `7`, and everything right of it is larger still, so set `hi = 3`.',
        '`mid = 3`, value `7`. Match. Return `3` after three comparisons.',
      ],
    },
    {
      type: 'p',
      text: 'Exact match is the least useful form. Most interview problems ask for a **boundary**: the first index where a condition becomes true. Think of the array as a row of answers to a yes/no question, such as `nums[i] >= target`. Because the array is sorted, the answers look like `F F F T T T`. The task is to find the first `T`. There is no early return, because finding one `T` does not tell you it is the first.',
    },
    {
      type: 'code',
      code: `def lower_bound(nums, target):
    # first index i with nums[i] >= target
    lo, hi = 0, len(nums)      # hi = len means "none"
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < target:
            lo = mid + 1       # mid is F, answer is past it
        else:
            hi = mid           # mid is T, it may be the first
    return lo`,
      caption: 'Boundary search. On `[1, 2, 2, 2, 5]` with target 2 it returns 1.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'Everything left of `lo` is known to be false. Everything from `hi` onward is known to be true. The loop shrinks the unknown gap between them. When `lo == hi` the gap is empty and `lo` is the first true position. Note that `hi = mid` keeps `mid` in play, while `lo = mid + 1` discards it, because a false `mid` can never be the answer.',
    },
    {
      type: 'p',
      text: 'The same loop works when there is no array at all. If a problem asks for the smallest speed, capacity or size that satisfies a limit, the candidates are the integers in some range. Write a function `ok(x)` that checks one candidate. If a larger candidate always works whenever a smaller one does, the answers are again `F F F T T T`, and you can binary search over the values. This is called **binary search on the answer**.',
    },
    {
      type: 'code',
      code: `def min_eating_speed(piles, h):
    def hours(speed):
        # ceil(p / speed) for each pile, without floats
        return sum((p + speed - 1) // speed for p in piles)

    lo, hi = 1, max(piles)     # slowest and fastest useful
    while lo < hi:
        mid = (lo + hi) // 2
        if hours(mid) <= h:
            hi = mid           # fast enough, try slower
        else:
            lo = mid + 1       # too slow
    return lo`,
      caption: 'Piles [3, 6, 7, 11] with 8 hours gives speed 4.',
    },
    {
      type: 'callout',
      title: 'Why the loop always ends',
      text: 'With `mid = (lo + hi) // 2` and `lo < hi`, `mid` is always less than `hi`. So `hi = mid` shrinks the range, and `lo = mid + 1` shrinks it too. If you ever write `lo = mid`, round the midpoint up with `(lo + hi + 1) // 2`, or a two-element range will repeat forever.',
    },
  ],
  complexity: {
    time: 'O(log n)',
    space: 'O(1)',
    note: 'Searching on the answer costs O(log R) checks over a value range R, and each check is usually O(n).',
  },
  variations: [
    {
      name: 'First and last position',
      idea: 'Run two boundary searches instead of one exact search. The first finds the first index with a value `>= target`. The second finds the first index with a value `> target`, and the last occurrence is one before it.',
      code: `from bisect import bisect_left, bisect_right

def search_range(nums, target):
    first = bisect_left(nums, target)
    if first == len(nums) or nums[first] != target:
        return [-1, -1]
    return [first, bisect_right(nums, target) - 1]`,
      problems: ['first-and-last-hit', 'target-first-last-range', 'insertion-point'],
    },
    {
      name: 'Rotated sorted array',
      idea: 'The array is no longer sorted as a whole, but one side of `mid` always is. Compare `nums[mid]` with `nums[hi]` to learn which side holds the rotation point, then discard the other side. With duplicates the comparison can tie, and you can only shrink the range by one.',
      code: `def find_min(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] > nums[hi]:
            lo = mid + 1       # the drop is right of mid
        else:
            hi = mid           # mid may be the minimum
    return nums[lo]`,
      problems: ['find-min-rotated', 'search-rotated', 'rotated-search-with-dupes'],
    },
    {
      name: 'Smallest answer that works',
      idea: 'Search over values instead of indices. Pick bounds that are certain to contain the answer, write a greedy check for one candidate, and find the first candidate that passes. The check must be monotonic: once a value passes, every larger value passes too.',
      problems: ['koko-eating-bananas', 'capacity-ship-packages', 'split-array-min-largest-sum'],
    },
    {
      name: 'Largest answer that still works',
      idea: 'Here the answers look like `T T T F F` and you want the last `T`. A passing `mid` stays in range with `lo = mid`, so the midpoint must round up to guarantee progress. A failing `mid` is discarded with `hi = mid - 1`.',
      code: `def last_true(lo, hi, ok):
    # ok(x) is True up to some point, then False
    while lo < hi:
        mid = (lo + hi + 1) // 2   # round up
        if ok(mid):
            lo = mid               # mid works, keep it
        else:
            hi = mid - 1
    return lo`,
      problems: ['spread-the-antennas', 'keep-n-laptops-running'],
    },
    {
      name: 'Compare with a neighbor',
      idea: 'There is no target value. The decision at `mid` comes from a local property, such as whether the slope is rising or whether a pair starts on an even index. That property still tells you which half must contain the answer.',
      code: `def find_peak(nums):
    lo, hi = 0, len(nums) - 1
    while lo < hi:
        mid = (lo + hi) // 2
        if nums[mid] < nums[mid + 1]:
            lo = mid + 1       # rising, peak is to the right
        else:
            hi = mid           # falling, mid may be the peak
    return lo`,
      problems: ['find-peak-element', 'odd-one-in-sorted-pairs'],
    },
  ],
  pitfalls: [
    'Mixing the two styles. `while lo <= hi` goes with `hi = mid - 1` and an inclusive `hi`. `while lo < hi` goes with `hi = mid`. Using `hi = mid` under `lo <= hi` loops forever.',
    'Writing `lo = mid` with a midpoint that rounds down. When `hi == lo + 1`, `mid` equals `lo` and nothing changes.',
    'Returning as soon as `nums[mid] == target` when the problem asks for the first or last occurrence. Keep searching toward the side you need.',
    'Choosing answer bounds that exclude the true answer. For a capacity problem the low bound is the largest single item, not 1, and the high bound is the total.',
    'Searching on an answer whose check is not monotonic. If a larger candidate can fail after a smaller one passed, halving the range can discard the answer.',
  ],
};

export default article;
