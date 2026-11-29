import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'k-way-merge',
  tagline: 'Merge k sorted lists by always taking the smallest head.',
  intro:
    'K-way merge combines k sorted lists into one sorted output, or reads the first few items of that output. The brute force concatenates everything and sorts it in `O(N log N)`, which ignores the order the lists already have. Because each list is sorted, the next output item is always the head of some list, so a min-heap of k heads finds it in `O(log k)` and the whole merge costs `O(N log k)`.',
  whenToUse: [
    'The input is several lists, arrays or rows that are each already sorted.',
    'You need the kth smallest item across sorted lists or in a matrix with sorted rows.',
    'You need the first k items of a large set of combinations that can be laid out as sorted rows, such as pair sums of two sorted arrays.',
    'A sequence is defined by taking the smallest of several growing streams, such as numbers built from a fixed set of factors.',
    'The total data is large but k is small, so you want to hold only one item per list in memory.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Give every list a cursor that points at its first unused item, called its head. Everything behind a cursor has been output already. The smallest unused item overall must be one of the k heads, because inside each list the head is the smallest unused item. So you never need to look deeper than the heads.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'The heap holds exactly one entry for every list that still has unused items: that list\'s head. Popping the root outputs the global minimum. Pushing the next item from the **same** list restores the invariant, because that list has a new head and no other list changed.',
    },
    {
      type: 'code',
      code: `import heapq

def merge_k(lists):
    heap = []
    for i, lst in enumerate(lists):
        if lst:                    # skip empty lists
            heapq.heappush(heap, (lst[0], i, 0))
    out = []
    while heap:
        val, i, j = heapq.heappop(heap)   # smallest head
        out.append(val)
        if j + 1 < len(lists[i]):
            nxt = lists[i][j + 1]  # new head of list i
            heapq.heappush(heap, (nxt, i, j + 1))
    return out`,
      caption: 'Each entry is (value, list index, position in that list).',
    },
    {
      type: 'steps',
      items: [
        'Input `[[1, 4, 7], [2, 5], [3, 6, 9]]`. Push the three heads. Heap values: `1, 2, 3`.',
        'Pop `1` from list 0. Output `[1]`. Push the next item of list 0, which is `4`. Heap values: `2, 3, 4`.',
        'Pop `2` from list 1. Output `[1, 2]`. Push `5`. Heap values: `3, 4, 5`.',
        'Pop `3` from list 2. Output `[1, 2, 3]`. Push `6`. Heap values: `4, 5, 6`.',
        'Pop `4`, push `7`. Pop `5`, and list 1 is now empty, so nothing is pushed. The heap shrinks to two entries.',
        'Pop `6`, push `9`. Pop `7`, pop `9`. The heap is empty and the output is `[1, 2, 3, 4, 5, 6, 7, 9]`.',
      ],
    },
    {
      type: 'p',
      text: 'With linked lists the node itself is the cursor, so the entry holds the node instead of a position. Keep the list index in the middle of the tuple. When two values tie, Python compares the next field. Without the index it would try to compare two nodes and raise a `TypeError`.',
    },
    {
      type: 'code',
      code: `import heapq

class ListNode:
    def __init__(self, val=0, next=None):
        self.val, self.next = val, next

def merge_k_lists(lists):
    heap = []
    for i, node in enumerate(lists):
        if node:
            heapq.heappush(heap, (node.val, i, node))
    dummy = tail = ListNode()
    while heap:
        _, i, node = heapq.heappop(heap)
        tail.next = node           # reuse the node
        tail = node
        nxt = node.next
        if nxt:
            heapq.heappush(heap, (nxt.val, i, nxt))
    return dummy.next`,
      caption: 'The dummy node removes the special case for the first output node.',
    },
    {
      type: 'p',
      text: 'The merge is lazy: it produces items in sorted order one at a time. If you only need the kth smallest, stop after k pops and skip the rest of the work. A matrix whose rows are sorted is just a set of sorted lists, so the same loop finds its kth smallest value.',
    },
    {
      type: 'code',
      code: `import heapq

def kth_smallest(matrix, k):
    n = len(matrix)
    # one head per row; rows past k can never be reached
    heap = [(matrix[r][0], r, 0) for r in range(min(n, k))]
    heapq.heapify(heap)
    for _ in range(k - 1):         # discard k - 1 smallest
        _, r, c = heapq.heappop(heap)
        if c + 1 < len(matrix[r]):
            nxt = matrix[r][c + 1]
            heapq.heappush(heap, (nxt, r, c + 1))
    return heap[0][0]`,
      caption: 'Stops early: about k pops instead of n * n.',
    },
    {
      type: 'callout',
      title: 'Where O(N log k) comes from',
      text: 'Every one of the N items is pushed once and popped once. The heap never holds more than k entries, so each push or pop costs `O(log k)`. When k is 2 the heap is overkill and two pointers do the same thing with one comparison per item.',
    },
  ],
  complexity: {
    time: 'O(N log k)',
    space: 'O(k)',
    note: 'N is the total number of items across all k lists. The output itself is not counted in the space.',
  },
  variations: [
    {
      name: 'Two lists with two pointers',
      idea: 'With only two lists there are only two heads, so compare them directly. Take the smaller, advance that pointer, and append whatever is left when one list runs out. This is the merge step of merge sort and runs in `O(n + m)`.',
      code: `def merge_two(a, b):
    out, i, j = [], 0, 0
    while i < len(a) and j < len(b):
        if a[i] <= b[j]:           # <= keeps the merge stable
            out.append(a[i])
            i += 1
        else:
            out.append(b[j])
            j += 1
    return out + a[i:] + b[j:]`,
      problems: ['merge-two-sorted-lists', 'merge-sorted-arrays', 'merge-two-sorted-arrays'],
    },
    {
      name: 'Pairwise divide and conquer',
      idea: 'Merge the lists in pairs, then merge the results in pairs, until one list is left. There are `log k` rounds and each round touches all N items once, so the cost is also `O(N log k)`, with no heap. It is a common follow-up when the interviewer asks for a second approach.',
      code: `import heapq

def merge_all(lists):
    if not lists:
        return []
    while len(lists) > 1:
        paired = []
        for i in range(0, len(lists), 2):
            b = lists[i + 1] if i + 1 < len(lists) else []
            # heapq.merge here is a plain two-list merge
            paired.append(list(heapq.merge(lists[i], b)))
        lists = paired
    return lists[0]`,
      problems: ['merge-k-sorted-lists', 'k-way-merge-sorted-lists'],
    },
    {
      name: 'Rows that are never built',
      idea: 'The lists do not have to exist in memory. For pair sums of two sorted arrays, row `i` is `a[i] + b[0], a[i] + b[1], ...`, which is sorted because `b` is. Push only the first cell of each row and compute the next cell when its row is popped.',
      code: `import heapq

def k_smallest_sums(a, b, k):
    # a sorted list of tuples is already a valid heap
    rows = min(len(a), k)
    heap = [(a[i] + b[0], i, 0) for i in range(rows)]
    out = []
    while heap and len(out) < k:
        total, i, j = heapq.heappop(heap)
        out.append(total)
        if j + 1 < len(b):
            nxt = a[i] + b[j + 1]
            heapq.heappush(heap, (nxt, i, j + 1))
    return out`,
      problems: ['cheapest-combo-totals'],
    },
    {
      name: 'Streams built from the output',
      idea: 'Sometimes each list is the output sequence itself multiplied by a constant. Keep one pointer per multiplier into the output, take the minimum of the candidates, and advance every pointer that produced it. Advancing all matching pointers is what removes duplicates such as `2 * 3` and `3 * 2`.',
      code: `def nth_regular(n):
    seq = [1]
    i2 = i3 = i5 = 0           # one cursor per stream
    while len(seq) < n:
        nxt = min(seq[i2] * 2, seq[i3] * 3, seq[i5] * 5)
        seq.append(nxt)
        if nxt == seq[i2] * 2:
            i2 += 1
        if nxt == seq[i3] * 3:
            i3 += 1
        if nxt == seq[i5] * 5:
            i5 += 1
    return seq[-1]`,
      problems: ['nth-regular-number'],
    },
  ],
  pitfalls: [
    'Pushing `(value, node)` for linked lists. On equal values Python compares the nodes and fails. Put a unique index between the value and the node.',
    'Pushing the next item from the wrong list. The replacement must come from the list whose head was just popped, which is why the entry carries the list index.',
    'Pushing a head for an empty list, which raises an `IndexError` or pushes `None`. Check before the first push and before every later push.',
    'Loading every item into the heap up front. That is a heap sort in `O(N log N)` time and `O(N)` space, and it throws away the advantage of the sorted input.',
    'Running the full merge when only the kth item is needed. Stop after k pops.',
  ],
};

export default article;
