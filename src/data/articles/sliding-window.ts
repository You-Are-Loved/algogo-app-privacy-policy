import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'sliding-window',
  tagline: 'Carry the answer for a contiguous range as the range moves.',
  intro:
    "A sliding window is a contiguous range `nums[left..right]` plus a small piece of state that summarizes it, such as a sum or a character count. The brute force checks every subarray and recomputes that summary from scratch, which costs O(n^2) or O(n * k). The window is faster because neighboring ranges share almost all of their elements, so the summary can be updated in O(1) when one element enters or leaves. Each index enters once and leaves at most once, which gives O(n) overall.",
  whenToUse: [
    "The answer is a **contiguous** subarray or substring, not a subsequence.",
    "The statement asks for the longest, shortest, best, or number of ranges that satisfy a condition.",
    "A window size `k` is given, or a budget is given: at most `k` zeros, at most `k` distinct values, sum at least `target`.",
    "The condition is monotone: growing the range can only push it one way (more sum, more distinct values) and shrinking can only push it back.",
    "The summary of a range can be updated from one added or removed element, without rescanning the range.",
  ],
  howItWorks: [
    {
      type: 'p',
      text: "A window is two indexes and some state. The indexes say which elements are inside. The state answers the question about those elements: their sum, how many of each character there are, how many zeros. The whole pattern rests on one rule about that state.",
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: "After every step, the state describes exactly the elements in `nums[left..right]`. When `right` moves, add the new element to the state. When `left` moves, remove the old element from the state. Never move an index without the matching update.",
    },
    {
      type: 'p',
      text: "Start with the fixed-size case. The window always holds `k` elements, so every step adds one element on the right and removes one on the left. The element that leaves is `k` positions behind the one that enters, which is why the code reads `nums[right - k]`.",
    },
    {
      type: 'code',
      code: `def max_sum_k(nums, k):
    window = sum(nums[:k])      # first full window
    best = window
    for right in range(k, len(nums)):
        window += nums[right]       # element entering
        window -= nums[right - k]   # element leaving
        best = max(best, window)
    return best`,
      caption: 'Fixed window: one add and one remove per step.',
    },
    {
      type: 'steps',
      items: [
        "Input `nums = [2, 1, 5, 1, 3, 2]`, `k = 3`. The first window is `[2, 1, 5]` with sum 8, so `best = 8`.",
        "`right = 3`: add 1, remove 2. The window is `[1, 5, 1]` with sum 7. `best` stays 8.",
        "`right = 4`: add 3, remove 1. The window is `[5, 1, 3]` with sum 9. `best = 9`.",
        "`right = 5`: add 2, remove 5. The window is `[1, 3, 2]` with sum 6. The answer is 9.",
      ],
    },
    {
      type: 'p',
      text: "When the size is not given, the window grows and shrinks. `right` moves one step every iteration. `left` moves only when the window breaks the rule. This is safe because of monotonicity: if `s[left..right]` is invalid, every longer range that starts at `left` is also invalid, so `left` will never be useful as a start again and can be dropped for good. That is why `left` never moves backward. It is also why the inner `while` in the code below does not make the run quadratic: `left` only increases and never passes `right`, so the inner loop body executes at most n times in total.",
    },
    {
      type: 'code',
      code: `def longest_unique(s):
    count = {}
    left = best = 0
    for right, ch in enumerate(s):
        count[ch] = count.get(ch, 0) + 1   # grow
        while count[ch] > 1:               # rule broken
            count[s[left]] -= 1            # shrink
            left += 1
        best = max(best, right - left + 1)
    return best`,
      caption: 'Longest substring with no repeated character.',
    },
    {
      type: 'steps',
      items: [
        "Input `s = 'pwwkew'`. `right = 0` and `right = 1` add `p` and `w`. The window is `pw`, `best = 2`.",
        "`right = 2` adds a second `w`, so `count['w']` is 2. Shrink: remove `p`, still broken. Remove `w`, now the count is 1. The window is `w` with `left = 2`.",
        "`right = 3` and `right = 4` add `k` and `e`. The window is `wke`, `best = 3`.",
        "`right = 5` adds `w` again. Shrink once to remove the old `w`. The window is `kew`, length 3. The answer is 3.",
      ],
    },
    {
      type: 'p',
      text: "For the shortest valid window the roles flip. A window that is too small is invalid, and growing fixes it. Grow until the window becomes valid, then shrink **while it stays valid**, recording the length before each removal. Every recorded window is the shortest valid one that ends at `right`. The example below finds the shortest subarray of positive numbers with a sum of at least `target`. Note where the answer is recorded. For a shortest window it is **inside** the shrink loop, while the window is still valid. For a longest window it is **after** the shrink loop, once the window is valid again.",
    },
    {
      type: 'code',
      code: `def min_len_sum(nums, target):
    left = total = 0
    best = len(nums) + 1          # means "not found"
    for right, x in enumerate(nums):
        total += x
        while total >= target:    # valid: try smaller
            best = min(best, right - left + 1)
            total -= nums[left]
            left += 1
    return best if best <= len(nums) else 0`,
      caption: 'Shortest window: grow until valid, shrink while still valid.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1) to O(k)',
    note: "Space is O(1) for a sum or counter and O(k) for a frequency map with k distinct keys.",
  },
  variations: [
    {
      name: 'Fixed-size window',
      idea: "The size `k` is given, so there is no shrink loop. Each step adds the entering element and removes the one `k` positions back. Sometimes the size is hidden: to group all the ones with swaps, the window size is the total number of ones.",
      code: `def max_vowels(s, k):
    vowels = set('aeiou')
    cur = sum(ch in vowels for ch in s[:k])
    best = cur
    for right in range(k, len(s)):
        cur += s[right] in vowels
        cur -= s[right - k] in vowels
        best = max(best, cur)
    return best`,
      problems: ['max-average-subarray', 'max-vowels-in-window', 'min-swaps-group-ones-2'],
    },
    {
      name: 'Longest window under a budget',
      idea: "The rule is at most `k` of something: zeros, distinct values, characters that differ from the majority. Grow every step, and shrink while the budget is exceeded. The state is a counter of whatever the budget limits.",
      code: `def longest_ones(nums, k):
    left = zeros = best = 0
    for right, x in enumerate(nums):
        zeros += x == 0
        while zeros > k:            # over budget
            zeros -= nums[left] == 0
            left += 1
        best = max(best, right - left + 1)
    return best`,
      problems: ['longest-run-with-k-flips', 'longest-repeating-char-replacement', 'fruit-into-baskets'],
    },
    {
      name: 'Shortest window that covers a requirement',
      idea: "The window is valid once it contains enough: a sum of at least `target`, or every character of a pattern with the right counts. Grow until valid, then shrink while still valid and record inside the loop. For character coverage, keep a `missing` counter so the validity check is O(1) instead of comparing two maps.",
      problems: ['min-size-subarray-sum', 'minimum-window-substring'],
    },
    {
      name: 'Fixed window with a frequency match',
      idea: "To find a permutation or anagram of `p` inside `s`, slide a window of length `len(p)` and compare character counts. Keep one map of counts still needed and a number tracking how many characters are unmatched, so each step is O(1) rather than a full map comparison.",
      code: `from collections import Counter
def has_permutation(p, s):
    need = Counter(p)
    missing = len(p)             # chars still unmatched
    for right, ch in enumerate(s):
        missing -= need[ch] > 0
        need[ch] -= 1
        if right >= len(p):      # drop the old char
            old = s[right - len(p)]
            need[old] += 1
            missing += need[old] > 0
        if missing == 0:
            return True
    return False`,
      problems: ['permutation-in-string', 'find-all-anagrams'],
    },
    {
      name: 'Counting windows',
      idea: "To count valid subarrays, use the fact that if `nums[left..right]` is valid under an at-most rule, every subarray ending at `right` that starts at or after `left` is also valid. That adds `right - left + 1` per step. An exactly-k count is at-most-k minus at-most-(k - 1).",
      code: `def count_product_below(nums, k):
    if k <= 1:
        return 0
    left = count = 0
    product = 1
    for right, x in enumerate(nums):
        product *= x
        while product >= k:
            product //= nums[left]
            left += 1
        count += right - left + 1   # all ending at right
    return count`,
      problems: ['windows-under-the-product-cap', 'subarrays-k-distinct'],
    },
  ],
  pitfalls: [
    "Using a window on sums when the array has negative numbers. Growing no longer only increases the sum, so shrinking can skip valid answers. Use prefix sums with a hash map for those problems.",
    "Recording the answer in the wrong place: before the shrink loop for a longest-window problem, or after it for a shortest-window problem.",
    "Moving `left` without updating the state, or updating the state for the wrong index. Remove `nums[left]` first, then increment `left`.",
    "Computing the length as `right - left`. Both ends are inclusive, so the length is `right - left + 1`.",
    "Using `len(count)` as the number of distinct values without deleting keys whose count dropped to zero.",
  ],
};

export default article;
