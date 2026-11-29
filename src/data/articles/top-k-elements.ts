import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'top-k-elements',
  tagline: 'Keep only the best k in a small heap and drop the rest.',
  intro:
    'Top K problems ask for the k largest, smallest, closest or most frequent items out of n. The brute force sorts all n items and takes the first k, which costs `O(n log n)` and orders items you never needed. A heap that holds only k items does the same job in `O(n log k)`, because every item is compared against the weakest of the current best k and most items are rejected at once.',
  whenToUse: [
    'The statement contains "k largest", "k smallest", "k closest", "k most frequent" or "kth largest".',
    'Values arrive as a stream and you must answer after each one.',
    'k is much smaller than n, or the input is too large to sort in memory.',
    'You repeatedly need the current largest or smallest item while the collection keeps changing.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'To keep the k largest values, the only question to ask of a new value is whether it beats the **weakest** value you are currently keeping. So you need fast access to the smallest of the kept values. A min-heap gives exactly that: its root is the smallest item, readable in `O(1)` and replaceable in `O(log k)`.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'After processing any prefix of the input, the heap holds the k largest values seen so far, and the root is the smallest of them. The root is therefore the kth largest so far. A new value either beats the root and replaces it, or it cannot be in the top k and is ignored.',
    },
    {
      type: 'code',
      code: `import heapq

def kth_largest(nums, k):
    heap = []                      # min-heap of the k largest
    for x in nums:
        if len(heap) < k:
            heapq.heappush(heap, x)
        elif x > heap[0]:
            heapq.heapreplace(heap, x)   # pop root, push x
    return heap[0]`,
      caption: 'The heap never grows past k items.',
    },
    {
      type: 'steps',
      items: [
        'Input `[3, 1, 5, 2, 4]`, `k = 2`. The heap starts empty.',
        'Read `3`, then `1`. The heap is not full, so both go in. Heap: `[1, 3]`, root `1`.',
        'Read `5`. It beats the root `1`, so `1` is replaced. Heap: `[3, 5]`, root `3`.',
        'Read `2`. It does not beat the root `3`, so it is ignored without touching the heap.',
        'Read `4`. It beats the root `3`, so `3` is replaced. Heap: `[4, 5]`, root `4`.',
        'The root `4` is the 2nd largest, and the heap contents `[4, 5]` are the top 2.',
      ],
    },
    {
      type: 'p',
      text: 'For the k **smallest** items the logic flips: keep a max-heap so the root is the largest of the kept items, and evict it when something smaller arrives. Python only has a min-heap, so push the negated key. The largest real key becomes the smallest stored key and sits at the root.',
    },
    {
      type: 'code',
      code: `import heapq

def k_closest(points, k):
    heap = []                  # max-heap by distance, size k
    for x, y in points:
        d = x * x + y * y      # squared distance is enough
        heapq.heappush(heap, (-d, x, y))
        if len(heap) > k:
            heapq.heappop(heap)    # removes the farthest
    return [[x, y] for _, x, y in heap]`,
      caption: 'Push then pop keeps the code short. The heap briefly holds k + 1 items.',
    },
    {
      type: 'p',
      text: 'When the ranking is by frequency, add a counting pass first. Count every value with a dictionary, then run the same size-k heap over the distinct values, keyed by their counts. Heap entries are tuples, and Python compares tuples left to right, so put the ranking key first.',
    },
    {
      type: 'code',
      code: `import heapq
from collections import Counter

def top_k_frequent(nums, k):
    count = Counter(nums)          # value -> frequency
    heap = []                      # (frequency, value)
    for value, freq in count.items():
        heapq.heappush(heap, (freq, value))
        if len(heap) > k:
            heapq.heappop(heap)    # least frequent leaves
    return [value for _, value in heap]`,
    },
    {
      type: 'callout',
      title: 'When sorting is the right answer',
      text: 'If k is close to n, `O(n log k)` is the same as `O(n log n)` and a sort is simpler. The heap wins when k is small, when the data is a stream, or when you cannot hold all n items. Say this trade-off out loud in an interview.',
    },
  ],
  complexity: {
    time: 'O(n log k)',
    space: 'O(k)',
    note: 'Frequency problems add O(n) time and space for the count map.',
  },
  variations: [
    {
      name: 'Kth largest in a stream',
      idea: 'The heap lives across calls instead of inside one function. After each new value, the root is the current kth largest, so every query is `O(1)` after an `O(log k)` update. Until k values have arrived there is no answer yet.',
      code: `import heapq

def kth_after_each(nums, k):
    heap, out = [], []
    for x in nums:
        heapq.heappush(heap, x)
        if len(heap) > k:
            heapq.heappop(heap)
        out.append(heap[0] if len(heap) == k else None)
    return out`,
      problems: ['kth-largest-after-each'],
    },
    {
      name: 'K smallest by a computed key',
      idea: 'Items are ranked by something derived from them, such as distance to a point. Store `(-key, item)` so the worst kept item is at the root of a max-heap. Compare squared distances to avoid floating point.',
      problems: ['k-closest-points'],
    },
    {
      name: 'Bucket by frequency',
      idea: 'A count can never exceed n, so counts can index an array of buckets. Put each value in the bucket for its count, then read buckets from high to low until you have k values. This removes the heap and runs in `O(n)`.',
      code: `from collections import Counter

def top_k_buckets(nums, k):
    buckets = [[] for _ in range(len(nums) + 1)]
    for value, freq in Counter(nums).items():
        buckets[freq].append(value)
    out = []
    for freq in range(len(nums), 0, -1):
        out.extend(buckets[freq])
        if len(out) >= k:
            break
    return out[:k]`,
      problems: ['top-k-frequent'],
    },
    {
      name: 'Quickselect',
      idea: 'When you need only the kth item and not the top k in order, partition around a random pivot and continue into the one part that contains position k. The parts shrink geometrically on average, so the expected time is `O(n)`. The worst case is `O(n^2)`, which a random pivot makes unlikely.',
      code: `import random

def quickselect(nums, k):      # kth largest, k starts at 1
    pivot = random.choice(nums)
    big = [x for x in nums if x > pivot]
    same = [x for x in nums if x == pivot]
    if k <= len(big):
        return quickselect(big, k)
    if k <= len(big) + len(same):
        return pivot
    small = [x for x in nums if x < pivot]
    return quickselect(small, k - len(big) - len(same))`,
      problems: ['kth-largest-element'],
    },
    {
      name: 'Ties and ordered output',
      idea: 'A heap returns its contents in heap order, not sorted order, and ties break by whatever comes next in the tuple. When the statement fixes the tie-break, build it into the key, for example `(-count, word)`, and sort the k survivors by that key before returning.',
      code: `from collections import Counter

def top_k_words(words, k):
    count = Counter(words)
    # most frequent first, then alphabetical
    ranked = sorted(count, key=lambda w: (-count[w], w))
    return ranked[:k]`,
      problems: ['top-k-frequent-words'],
    },
  ],
  pitfalls: [
    'Using a max-heap for the k largest. You then have to push all n items and pop k times, which costs `O(n)` space. The size-k min-heap is the point of the pattern.',
    'Forgetting that `heapq` is a min-heap only. For max-heap behavior negate the key on the way in and again on the way out.',
    'Assuming the heap list is sorted. Only `heap[0]` is guaranteed. Sort the result if the output order matters.',
    'Pushing tuples whose first fields can tie and whose later fields cannot be compared, such as custom objects. Add a unique counter or index as a tie-breaker.',
    'Returning `heap[0]` when fewer than k items were seen. Check the heap size first.',
  ],
};

export default article;
