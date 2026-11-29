import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'monotonic-stack',
  tagline: 'Keep a stack in sorted order to find the next greater value.',
  intro:
    'A monotonic stack is a stack whose values stay in increasing or decreasing order from bottom to top. It finds the nearest greater or smaller element for every position in an array. The brute force scans outward from each index, which is O(n^2). With the stack, every index is pushed once and popped at most once, so the whole array is handled in O(n).',
  whenToUse: [
    'The problem asks for the next or previous greater or smaller element, or the distance to it.',
    'You need to know how far a value extends as the minimum or maximum of a range: spans, widest rectangle, subarrays where it is the smallest.',
    'A phrase such as "days until a warmer day" or "first lower price after this one" appears.',
    'You must delete elements to make the smallest or largest sequence while keeping the original order.',
    'A nested loop compares each element with the ones after it and stops at the first that beats it.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'The stack holds indices that are still waiting for an answer. Take the next greater element. An index stays on the stack only while nothing after it has been larger. When a new value arrives, it is the answer for every waiting index with a smaller value. Those indices are all at the top, because anything that was smaller than a later value was already popped by it.',
    },
    {
      type: 'callout',
      title: 'Invariant',
      text: 'The values at the stacked indices never increase from bottom to top, and no index on the stack has seen a larger value to its right yet. Popping everything smaller than the new value before pushing it keeps both statements true.',
    },
    {
      type: 'code',
      code: `def daily_temperatures(temps):
    ans = [0] * len(temps)
    stack = []                    # indices still waiting
    for i, t in enumerate(temps):
        while stack and temps[stack[-1]] < t:
            j = stack.pop()       # t is the first warmer day
            ans[j] = i - j
        stack.append(i)
    return ans                    # leftovers keep 0`,
      caption: 'Next greater element, reported as a distance.',
    },
    {
      type: 'steps',
      items: [
        'Input `[73, 71, 69, 72, 76]`. Indices 0, 1 and 2 are pushed in turn because each value is lower than the one before. Stack values: `73, 71, 69`.',
        'Index 3 (72) pops index 2 (69) and sets `ans[2] = 1`. It pops index 1 (71) and sets `ans[1] = 2`.',
        '73 is not smaller than 72, so popping stops. Push index 3. Stack values: `73, 72`.',
        'Index 4 (76) pops index 3 and sets `ans[3] = 1`, then pops index 0 and sets `ans[0] = 4`.',
        'Push index 4. Nothing ever pops it, so `ans[4]` stays 0.',
        'Result: `[4, 2, 1, 1, 0]`.',
      ],
    },
    {
      type: 'p',
      text: 'The inner `while` loop looks quadratic but is not. Each index is pushed exactly once and can be popped at most once, so the total number of pops across the whole run is at most n. The work is O(n) in total even though a single step may pop many items.',
    },
    {
      type: 'p',
      text: 'A pop reveals two boundaries at once. The incoming element is the first one to the right that beats the popped one. The element now on top of the stack is the nearest one to the left that the popped element could not remove. For an increasing stack that means: when a bar is popped, the bars strictly between the new top and the current index are all at least as tall as it. That is the widest rectangle with the popped bar as its height.',
    },
    {
      type: 'code',
      code: `def largest_rectangle(heights):
    heights = heights + [0]       # sentinel empties the stack
    stack, best = [], 0           # indices, heights rising
    for i, h in enumerate(heights):
        while stack and heights[stack[-1]] >= h:
            top = stack.pop()
            left = stack[-1] if stack else -1
            width = i - left - 1  # bars between the bounds
            best = max(best, heights[top] * width)
        stack.append(i)
    return best`,
      caption: 'On `[2, 1, 5, 6, 2, 3]` the answer is 10, from the bars 5 and 6.',
    },
    {
      type: 'callout',
      title: 'Choosing the direction',
      text: 'Looking for something greater: keep a decreasing stack and pop while the top is smaller than the new value. Looking for something smaller: keep an increasing stack and pop while the top is larger. Using `<` or `<=` in the pop test decides whether an equal value counts as a match.',
    },
    {
      type: 'p',
      text: 'Answers for the **previous** element are read at push time instead of pop time. After the pops, whatever remains on top is the nearest element to the left that survived, which is the nearest one that is smaller (or greater, for the opposite stack). No second pass is needed.',
    },
    {
      type: 'code',
      code: `def previous_smaller(nums):
    ans, stack = [], []
    for i, x in enumerate(nums):
        while stack and nums[stack[-1]] >= x:
            stack.pop()           # not smaller than x: drop
        ans.append(stack[-1] if stack else -1)
        stack.append(i)
    return ans`,
      caption: 'Index of the nearest strictly smaller value to the left, or -1.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(n)',
    note: 'Amortized: each index is pushed once and popped at most once. The stack reaches size n on a fully sorted input.',
  },
  variations: [
    {
      name: 'Next greater or smaller to the right',
      idea: 'The base form. Indices wait on the stack and are resolved when a value that beats them arrives. Whatever is left at the end has no answer and keeps the default.',
      problems: ['daily-temperatures', 'next-greater-element-i', 'final-prices-with-discount'],
    },
    {
      name: 'Previous greater or smaller, read at push time',
      idea: 'Pop everything the new value beats, then look at the top before pushing. The top is the nearest earlier element that blocks the new one. A span is the distance from that blocker to the current index.',
      problems: ['nearest-smaller-to-the-left', 'stock-span-widths'],
    },
    {
      name: 'Circular array',
      idea: 'The search may wrap past the end, so walk the array twice using `i % n`. Push indices only during the first lap. The second lap exists only to resolve what is still waiting.',
      code: `def next_greater_circular(nums):
    n = len(nums)
    ans, stack = [-1] * n, []
    for i in range(2 * n):
        x = nums[i % n]
        while stack and nums[stack[-1]] < x:
            ans[stack.pop()] = x
        if i < n:
            stack.append(i)
    return ans`,
      problems: ['next-greater-element-ii'],
    },
    {
      name: 'Both boundaries: contribution of each element',
      idea: 'At pop time you know the nearest smaller element on each side, so you know every range in which the popped value is the minimum. Multiply the number of left ends by the number of right ends. Use a strict test on one side and a non-strict test on the other, so ranges with equal minimums are counted once.',
      code: `def sum_subarray_mins(arr):
    lo = float("-inf")
    arr = [lo] + arr + [lo]       # sentinels on both ends
    stack, total = [], 0
    for i, x in enumerate(arr):
        while stack and arr[stack[-1]] > x:
            j = stack.pop()
            left = stack[-1]
            total += arr[j] * (j - left) * (i - j)
        stack.append(i)
    return total % 1_000_000_007`,
      problems: ['sum-of-subarray-minimums', 'largest-rectangle-histogram', 'strongest-weak-link'],
    },
    {
      name: 'Greedy removal for the smallest sequence',
      idea: 'The stack is the answer being built. A larger digit followed by a smaller one should be removed, because dropping it puts a smaller digit in a more significant place. Pop while removals remain, and trim from the end if some are left over.',
      code: `def remove_k_digits(num, k):
    stack = []
    for d in num:
        while k and stack and stack[-1] > d:
            stack.pop()
            k -= 1
        stack.append(d)
    if k:
        stack = stack[:-k]        # still increasing: cut tail
    return "".join(stack).lstrip("0") or "0"`,
      problems: ['smallest-after-k-removals'],
    },
  ],
  pitfalls: [
    'Storing values when the answer needs a distance or a width. Store indices, and read the value through the array.',
    'Getting `<` versus `<=` wrong in the pop test. With duplicates this either skips a valid match or counts the same range twice.',
    'Forgetting what is left on the stack at the end. Either the default answer must already be correct, or a sentinel must flush the stack.',
    'Computing the histogram width as `i - top`. The left bound is the new top of the stack after the pop, so the width is `i - left - 1`.',
    'Indexing with `i` instead of `i % n` on the second lap of a circular array, or pushing again during that lap. The first reads past the end and the second is wasted work.',
  ],
};

export default article;
