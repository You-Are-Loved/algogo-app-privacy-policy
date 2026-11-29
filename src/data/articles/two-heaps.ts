import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'two-heaps',
  tagline: 'Split the data in half and keep both middle values on top.',
  intro:
    'The two heaps pattern keeps a changing set of numbers split into a low half and a high half, with a max-heap on the low half and a min-heap on the high half. The brute force re-sorts the data after every insert, or keeps a sorted list and pays O(n) to shift elements on each insert. A heap only guarantees its top element, and that is enough here: the median is always at one or both tops. Each insert costs O(log n) and reading the median costs O(1).',
  whenToUse: [
    'Numbers arrive one at a time and the median, or another fixed rank near the middle, is asked for after each one.',
    'The problem needs the largest of the small values and the smallest of the large values at the same time.',
    'A sliding window asks for its median, so values must be removed as well as added.',
    'Items become available when a threshold is reached, and the best available item must be chosen repeatedly.',
    'Candidates are taken from two groups, and each round needs the cheapest one in either group.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'The median of a sorted list sits at the cut between its lower half and its upper half. Nothing else about the order matters. So there is no need to keep everything sorted. It is enough to know the largest value of the lower half and the smallest value of the upper half, and those are exactly what a max-heap and a min-heap keep on top.',
    },
    {
      type: 'callout',
      title: 'The two invariants',
      text: '**Order**: every value in `lo` is less than or equal to every value in `hi`. **Balance**: `lo` has the same number of values as `hi`, or exactly one more. When both hold, the median is the top of `lo` for an odd count and the average of the two tops for an even count.',
    },
    {
      type: 'p',
      text: 'An insert has to keep both rules. Order is kept by choosing the side: a value larger than the top of `lo` belongs in `hi`, anything else belongs in `lo`. That choice can break balance by one, so the second step moves a single top across. Moving the top of `lo` into `hi` keeps the order rule, because that value is the largest of the low half and so not larger than anything in `hi`. The mirror move is safe for the same reason.',
    },
    {
      type: 'code',
      code: `import heapq

class MedianFinder:
    def __init__(self):
        self.lo = []   # max-heap of the low half (negated)
        self.hi = []   # min-heap of the high half

    def add(self, x):
        if self.lo and x > -self.lo[0]:
            heapq.heappush(self.hi, x)
        else:
            heapq.heappush(self.lo, -x)
        if len(self.lo) > len(self.hi) + 1:    # lo too big
            heapq.heappush(self.hi, -heapq.heappop(self.lo))
        elif len(self.hi) > len(self.lo):      # hi too big
            heapq.heappush(self.lo, -heapq.heappop(self.hi))

    def median(self):
        if len(self.lo) > len(self.hi):
            return -self.lo[0]
        return (-self.lo[0] + self.hi[0]) / 2`,
      caption: 'Python has only a min-heap, so `lo` stores negated values. Negate again whenever a value leaves `lo`.',
    },
    {
      type: 'steps',
      items: [
        'Add `5`: `lo` is empty, so it goes to `lo`. `lo = [5]`, `hi = []`. Median `5`.',
        'Add `2`: `2` is not larger than `5`, so it goes to `lo`. Now `lo` has two more than `hi`, so its top `5` moves over. `lo = [2]`, `hi = [5]`. Median `3.5`.',
        'Add `8`: larger than `2`, goes to `hi`. Now `hi` is bigger, so its top `5` moves back. `lo = [5, 2]`, `hi = [8]`. Median `5`.',
        'Add `1`: goes to `lo`, which then has three against one. Its top `5` moves over. `lo = [2, 1]`, `hi = [5, 8]`. Median `3.5`.',
      ],
    },
    {
      type: 'p',
      text: 'A sliding window adds a second problem: the value leaving the window must be removed, and a heap cannot remove an arbitrary element quickly. The answer is **lazy deletion**. Record the value in a counter of pending removals and leave it in the heap. It does no harm while it is buried, because only the tops are ever read. When a pending value reaches the top of a heap, pop it then.',
    },
    {
      type: 'code',
      code: `import heapq
from collections import Counter

def prune(heap, gone, sign):
    # pop tops that were removed earlier; sign is -1 for lo
    while heap and gone[sign * heap[0]] > 0:
        gone[sign * heap[0]] -= 1
        heapq.heappop(heap)`,
      caption: 'Called after every change, so both tops are always live values.',
    },
    {
      type: 'p',
      text: 'With stale values sitting inside the heaps, `len()` no longer gives the real sizes. Track the balance yourself: `bal` is the number of live values in `lo` minus the number in `hi`. Adding or removing a value changes it by one, and moving a top across changes it by two. The side a leaving value is on follows from the order rule: it is in `lo` exactly when it is not larger than the top of `lo`.',
    },
    {
      type: 'code',
      code: `def sliding_median(nums, k):
    lo, hi, gone, out = [], [], Counter(), []
    bal = 0                      # live sizes: lo minus hi
    for i, x in enumerate(nums):
        if lo and x <= -lo[0]:
            heapq.heappush(lo, -x); bal += 1
        else:
            heapq.heappush(hi, x); bal -= 1
        if i >= k:               # nums[i - k] leaves
            old = nums[i - k]
            gone[old] += 1
            bal += -1 if old <= -lo[0] else 1
        if bal > 1:
            heapq.heappush(hi, -heapq.heappop(lo)); bal -= 2
        elif bal < 0:
            heapq.heappush(lo, -heapq.heappop(hi)); bal += 2
        prune(lo, gone, -1); prune(hi, gone, 1)
        if i >= k - 1:
            mid = -lo[0]
            out.append(mid if k % 2 else (mid + hi[0]) / 2)
    return out`,
      caption: 'Add, mark the leaving value, rebalance on live counts, clean the tops, then read the median.',
    },
    {
      type: 'callout',
      title: 'Why stale values are safe',
      text: 'Equal values are interchangeable, so the counter only needs to know how many copies of a value are waiting to be removed, not which copy. A stale value below the top never affects an answer, and it is discarded the first time it would.',
    },
  ],
  complexity: {
    time: 'O(log n) per insert',
    space: 'O(n)',
    note: 'Reading the median is O(1); a window of size k over n values costs O(n log n) in total with lazy deletion.',
  },
  variations: [
    {
      name: 'Insert by passing through the other heap',
      idea: 'A second way to insert that needs no comparison. Push the new value into `lo`, move the top of `lo` to `hi`, and move one back if `hi` is now larger. Passing through `lo` first guarantees that the value sent to `hi` is the largest of the low side, so the order rule holds without checking.',
      code: `def add(lo, hi, x):
    # lo is negated; every value passes through lo first
    heapq.heappush(lo, -x)
    heapq.heappush(hi, -heapq.heappop(lo))
    if len(hi) > len(lo):
        heapq.heappush(lo, -heapq.heappop(hi))`,
      problems: ['find-median-data-stream'],
    },
    {
      name: 'Sliding window median',
      idea: 'Values leave as well as arrive. Removal is lazy: count the leaving value in a hash map and pop it only when it shows up on top. Balance is tracked with a live counter because the heap lengths include stale values.',
      problems: ['sliding-median-trail'],
    },
    {
      name: 'Keep only one side',
      idea: 'When the question is the k-th largest and not the median, the low side is never read, so drop it. Keep a min-heap capped at `k` values. Its top is the smallest of the `k` largest, which is the k-th largest overall.',
      code: `def kth_largest_stream(nums, k):
    top, out = [], []            # min-heap of the k largest
    for x in nums:
        heapq.heappush(top, x)
        if len(top) > k:
            heapq.heappop(top)   # drop the smallest
        out.append(top[0] if len(top) == k else None)
    return out`,
      problems: ['kth-largest-after-each'],
    },
    {
      name: 'A waiting heap feeds a choosing heap',
      idea: 'The heaps are ordered by different keys. One holds items that are not available yet, ordered by when they unlock, such as the capital a project needs or the time a seat is released. Before each decision, move everything that has unlocked into the second heap, which is ordered by what you want to pick.',
      code: `def max_capital(k, capital, profits, required):
    locked = list(zip(required, profits))
    heapq.heapify(locked)        # cheapest to start on top
    ready = []                   # max-heap of profits
    for _ in range(k):
        while locked and locked[0][0] <= capital:
            heapq.heappush(ready, -heapq.heappop(locked)[1])
        if not ready:
            break                # nothing affordable
        capital -= heapq.heappop(ready)  # stored negated
    return capital`,
      problems: ['bootstrapped-ventures', 'lowest-free-chair'],
    },
    {
      name: 'One heap per end',
      idea: 'Two min-heaps cover the front group and the back group of a line, with two pointers marking what has not entered either heap yet. Each round compares the two tops, takes the cheaper one, and refills that heap from its own side. Stop refilling when the pointers cross so no item is added twice.',
      problems: ['hiring-from-both-ends'],
    },
  ],
  pitfalls: [
    'Forgetting to negate when a value moves between heaps. In Python `lo` holds negatives and `hi` holds the real values, so every move flips the sign.',
    'Checking balance before deciding the side, or skipping the comparison with the top of `lo`. The sizes can look right while a large value sits in the low half and the median is wrong.',
    'Using integer division for an even count. The median of `2` and `5` is `3.5`.',
    'Using `len(heap)` for balance in the sliding window version. Lazily deleted values are still inside and are counted.',
    'Not cleaning the tops after a rebalance. A move can expose a stale value on either heap, and the next median would read it.',
  ],
};

export default article;
