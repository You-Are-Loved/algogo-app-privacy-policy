import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'merge-intervals',
  tagline: 'Sort by start, then one sweep settles every overlap.',
  intro:
    "Interval problems give you ranges like `[start, end]` and ask what happens where they overlap: merge them, count them, or find the gaps. The brute force compares every pair in O(n^2), and merging can create new overlaps that need another round. Sorting by start removes that problem. After sorting, a new interval can only overlap the most recent block, so a single pass with one comparison per interval is enough.",
  whenToUse: [
    "The input is a list of ranges: meetings, bookings, shifts, segments on a line.",
    "The statement mentions overlap, conflict, merge, cover, free time, or gaps.",
    "You must count how many ranges are active at the same moment, such as rooms or platforms needed.",
    "You must pick or remove the fewest ranges so that the rest do not overlap.",
    "A new range is inserted into a list that is already sorted and disjoint.",
  ],
  howItWorks: [
    {
      type: 'p',
      text: "Start with the overlap test. Take two intervals where `a` starts first, so `a[0] <= b[0]`. They overlap exactly when `b` starts before `a` ends: `b[0] <= a[1]`. That single comparison is enough because the other half of the general test, `a[0] <= b[1]`, is already guaranteed by the order. Sorting by start puts every pair in this order.",
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: "While sweeping the sorted list, `merged` holds disjoint blocks in increasing order, and only the **last** block can overlap anything still to come. Every later interval starts at or after the last block's start, so it cannot reach back into an earlier block.",
    },
    {
      type: 'code',
      code: `def merge(intervals):
    merged = []
    for start, end in sorted(intervals):
        if merged and start <= merged[-1][1]:
            # overlaps the last block: extend it
            merged[-1][1] = max(merged[-1][1], end)
        else:
            merged.append([start, end])   # new block
    return merged`,
      caption: 'Sort by start, then extend or append.',
    },
    {
      type: 'steps',
      items: [
        "Input `[[8, 10], [1, 3], [15, 18], [2, 6], [9, 12]]`. Sorted by start: `[1, 3], [2, 6], [8, 10], [9, 12], [15, 18]`.",
        "`[1, 3]`: nothing merged yet. Append it. `merged = [[1, 3]]`.",
        "`[2, 6]`: 2 <= 3, so it overlaps. Extend the end to max(3, 6) = 6. `merged = [[1, 6]]`.",
        "`[8, 10]`: 8 > 6, so there is a gap. Append it.",
        "`[9, 12]`: 9 <= 10. Extend to 12. `[15, 18]`: 15 > 12. Append. Result: `[[1, 6], [8, 12], [15, 18]]`.",
      ],
    },
    {
      type: 'p',
      text: "The `max` matters. Sorting orders the starts, not the ends, so a later interval can sit entirely inside the current block. With `[1, 10]` followed by `[2, 3]`, assigning the end to 3 would shrink the block and make `[5, 6]` look like a separate interval. The end of a block is the furthest end seen so far, never the end of the previous interval.",
    },
    {
      type: 'p',
      text: "If the list is already sorted and disjoint, inserting one interval does not need a sort. The existing intervals fall into three groups in order: those that end before the new one starts, those that overlap it, and those that start after it ends. Copy the first group, fold the second group into the new interval, then copy the third group.",
    },
    {
      type: 'code',
      code: `def insert(intervals, new):
    out = []
    start, end = new
    i, n = 0, len(intervals)
    while i < n and intervals[i][1] < start:
        out.append(intervals[i])          # fully before
        i += 1
    while i < n and intervals[i][0] <= end:
        start = min(start, intervals[i][0])   # absorb
        end = max(end, intervals[i][1])
        i += 1
    out.append([start, end])
    return out + intervals[i:]            # fully after`,
      caption: 'Insert into a sorted, disjoint list in O(n).',
    },
    {
      type: 'p',
      text: "Counting how many intervals are active at once uses a different sweep. Which meeting ends is irrelevant, only how many have ended. So sort the starts and the ends separately and walk the starts in order. If the earliest unfinished meeting has ended by the time this one starts, its room is reused. Otherwise a new room is needed. For `[[0, 30], [5, 10], [15, 20]]` the starts 0 and 5 both come before the first end, 10, so two rooms open. Start 15 comes after that end, so its room is reused and the answer is 2.",
    },
    {
      type: 'code',
      code: `def min_rooms(intervals):
    starts = sorted(s for s, _ in intervals)
    ends = sorted(e for _, e in intervals)
    rooms = 0
    j = 0                     # earliest meeting still running
    for s in starts:
        if s >= ends[j]:
            j += 1            # that room is free: reuse it
        else:
            rooms += 1        # everyone is busy: open a room
    return rooms`,
      caption: 'Peak overlap with two sorted arrays.',
    },
    {
      type: 'callout',
      title: 'Decide what touching means',
      text: "`[1, 5]` and `[5, 8]` share one point. For merging closed intervals they overlap, so the test is `<=`. For meeting rooms a meeting that ends at 5 frees the room for one that starts at 5, so the test for a conflict is `<`. Read the statement for this before writing the comparison.",
    },
  ],
  complexity: {
    time: 'O(n log n)',
    space: 'O(n)',
    note: "The sort dominates. The sweep is O(n), and inserting into an already sorted list is O(n) with no sort.",
  },
  variations: [
    {
      name: 'Insert into a sorted list',
      idea: "The input is already sorted and disjoint, so sorting again wastes time. Split the list into before, overlapping, and after. Only the middle group changes: it collapses into one interval with the smallest start and largest end.",
      problems: ['insert-interval'],
    },
    {
      name: 'Measure coverage or gaps',
      idea: "Instead of building the merged list, track `reach`, the furthest end seen so far. When the next interval starts after `reach`, the space between is a gap. The same sweep gives total covered length, free slots, or the longest idle stretch.",
      code: `def longest_gap(intervals):
    best = 0
    reach = None
    for start, end in sorted(intervals):
        if reach is not None and start > reach:
            best = max(best, start - reach)
        reach = end if reach is None else max(reach, end)
    return best`,
      problems: ['total-covered-length', 'longest-quiet-spell', 'bookable-gaps'],
    },
    {
      name: 'Peak concurrency',
      idea: "The question is the largest number of intervals active at one time, not the merged shape. Sort starts and ends separately and sweep, or push end times on a min-heap. Whether a start equal to an end counts as overlap changes `>=` to `>`.",
      problems: ['meeting-rooms-ii', 'max-simultaneous-events'],
    },
    {
      name: 'Greedy by earliest end',
      idea: "To keep the most non-overlapping intervals, sort by **end** instead of start and keep each interval that starts at or after the last kept end. The interval that ends first leaves the most room for the rest. The number removed is the total minus the number kept.",
      code: `def min_removals(intervals):
    kept = 0
    last_end = float('-inf')
    for start, end in sorted(intervals, key=lambda x: x[1]):
        if start >= last_end:     # no overlap: keep it
            kept += 1
            last_end = end
    return len(intervals) - kept`,
      problems: ['non-overlapping-intervals', 'balloon-line-darts'],
    },
    {
      name: 'Intersect two sorted lists',
      idea: "Each list is sorted and disjoint, so use one pointer per list. The overlap of the two current intervals is `[max of starts, min of ends]` when that range is not empty. Then advance the pointer whose interval ends first, because it cannot overlap anything later in the other list.",
      code: `def intersect(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        lo = max(a[i][0], b[j][0])
        hi = min(a[i][1], b[j][1])
        if lo <= hi:
            out.append([lo, hi])
        if a[i][1] < b[j][1]:
            i += 1            # a[i] ends first: done
        else:
            j += 1
    return out`,
      problems: ['interval-intersections'],
    },
  ],
  pitfalls: [
    "Forgetting to sort. Comparing only with the last block is correct only when starts are in order.",
    "Setting the block end to the current end instead of `max(last_end, end)`. An interval nested inside the block then shrinks it.",
    "Using `<` where the problem wants `<=`, or the reverse, so touching intervals are handled wrong.",
    "Sorting by end when merging, or by start for the greedy selection. Merging needs start order. Keeping the most intervals needs end order.",
    "Appending the input's inner lists to the result and then editing them, which changes the caller's data. Append a new `[start, end]` list.",
  ],
};

export default article;
