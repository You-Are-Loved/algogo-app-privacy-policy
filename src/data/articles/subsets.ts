import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'subsets',
  tagline: 'Build every combination by choosing, recursing, and undoing.',
  intro:
    'The subsets pattern generates every way of picking elements from a collection: all subsets, all combinations of a given size, or all orderings. The output is exponential, so no method avoids that cost. What the pattern replaces is an unstructured approach, such as nested loops written for one fixed size, or generating candidates blindly and removing duplicates with a set afterwards. A systematic decision order produces each answer exactly once, and it lets a branch be abandoned as soon as it cannot lead to a valid answer.',
  whenToUse: [
    'The problem asks for **all** subsets, combinations, permutations or arrangements, not just a count or a best value.',
    'The input is small, typically 20 elements or fewer, which signals that exponential work is expected.',
    'Each element is either in or out, or each position has a small fixed set of choices.',
    'The statement adds a rule that can be checked on a partial answer, such as a target sum, a size limit or "no two adjacent".',
    'The input may contain repeated values and the answer must not contain repeated results.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A set of `n` elements has `2^n` subsets because each element is an independent yes or no. The simplest way to see this is to add the elements one at a time. If all subsets of the first few elements are known, a new element `x` doubles them: every old subset stays as it is, and every old subset also appears once more with `x` added.',
    },
    {
      type: 'code',
      code: `def subsets_iter(nums):
    out = [[]]                    # the empty subset
    for x in nums:
        # every old subset, once more with x added
        out += [s + [x] for s in out]
    return out`,
      caption: 'For [1, 2, 3] the list grows 1, 2, 4, 8.',
    },
    {
      type: 'steps',
      items: [
        'Start: `[[]]`.',
        'Add `1`: keep `[]`, add `[1]`. Now `[[], [1]]`.',
        'Add `2`: keep both, add `[2]` and `[1, 2]`. Now `[[], [1], [2], [1, 2]]`.',
        'Add `3`: keep all four, add `[3]`, `[1, 3]`, `[2, 3]`, `[1, 2, 3]`. Eight subsets.',
      ],
    },
    {
      type: 'p',
      text: 'The doubling method builds everything and cannot stop early, which matters once a problem adds constraints. Backtracking builds one subset at a time in a single shared list `cur`. At each call it picks which element to add next, recurses, then removes that element and tries the next one. The `start` index is what prevents duplicates: after picking index `i`, only indices after `i` may be picked. Every subset is therefore built in increasing index order, and there is exactly one way to do that.',
    },
    {
      type: 'code',
      code: `def subsets_bt(nums):
    out, cur = [], []
    def walk(start):
        out.append(cur[:])        # every node is a subset
        for i in range(start, len(nums)):
            cur.append(nums[i])   # choose
            walk(i + 1)           # only later elements
            cur.pop()             # undo
    walk(0)
    return out`,
      caption: 'Choose, explore, undo. The copy `cur[:]` is needed because `cur` keeps changing.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'When `walk(start)` is entered, `cur` holds a valid partial answer made only of elements before index `start`. When it returns, `cur` is exactly what it was on entry. Every append is matched by one pop, so sibling branches never see leftovers from each other.',
    },
    {
      type: 'steps',
      items: [
        'Input `[1, 2, 3]`. `walk(0)` records `[]`, then picks `1`.',
        '`walk(1)` records `[1]`, picks `2`. `walk(2)` records `[1, 2]`, picks `3`. `walk(3)` records `[1, 2, 3]` and has nothing left to pick.',
        'Back in `walk(2)`: pop `3`, loop ends. Back in `walk(1)`: pop `2`, pick `3`, record `[1, 3]`.',
        'Back in `walk(0)`: pop `1`, pick `2`. Record `[2]`, then `[2, 3]`.',
        'Back in `walk(0)`: pop `2`, pick `3`. Record `[3]`. Order of output: `[]`, `[1]`, `[1, 2]`, `[1, 2, 3]`, `[1, 3]`, `[2]`, `[2, 3]`, `[3]`.',
      ],
    },
    {
      type: 'p',
      text: 'The calls form a tree. Each node is a partial answer and each edge is one choice. For plain subsets every node is recorded. Most variations of this pattern change only three things: **when** a node is recorded, **which** choices the loop offers, and **when** a branch is cut off early. Cutting a branch is called pruning, and it is the reason backtracking beats generating everything and filtering.',
    },
    {
      type: 'p',
      text: 'A third way uses the yes or no view directly. The numbers `0` to `2^n - 1` written in binary are all possible patterns of `n` bits. Read bit `i` as "element `i` is included" and each number is one subset. This needs no recursion and is handy when a subset must be stored or compared as a single integer, but it cannot prune.',
    },
    {
      type: 'code',
      code: `def subsets_bits(nums):
    n = len(nums)
    out = []
    for mask in range(1 << n):    # 0 .. 2^n - 1
        out.append([nums[i] for i in range(n)
                    if mask >> i & 1])
    return out`,
      caption: 'For n = 3, mask 5 is binary 101, which selects elements 0 and 2.',
    },
  ],
  complexity: {
    time: 'O(n * 2^n)',
    space: 'O(n)',
    note: 'Space excludes the output; there are 2^n subsets and copying each costs up to n. Permutations cost O(n * n!).',
  },
  variations: [
    {
      name: 'Duplicates in the input',
      idea: 'With repeated values, different index choices can produce the same subset. Sort first so equal values are adjacent. Inside one loop, skip a value equal to the one just tried: `i > start` means the previous copy was already offered for this same slot, so offering it again would repeat a branch. Using a second copy deeper in the recursion is still allowed.',
      code: `def subsets_dedup(nums):
    nums = sorted(nums)           # equal values adjacent
    out, cur = [], []
    def walk(start):
        out.append(cur[:])
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue          # same value, same slot
            cur.append(nums[i])
            walk(i + 1)
            cur.pop()
    walk(0)
    return out`,
      problems: ['distinct-subsets', 'single-use-combinations'],
    },
    {
      name: 'Fixed size',
      idea: 'Record only when `cur` reaches size `k`, then return, since going deeper would only make it too long. The loop can also stop early: if fewer elements remain than are still needed, no choice from here can finish.',
      code: `def combine(nums, k):
    out, cur = [], []
    def walk(start):
        if len(cur) == k:
            out.append(cur[:])    # record only full picks
            return
        need = k - len(cur)       # stop if too few remain
        for i in range(start, len(nums) - need + 1):
            cur.append(nums[i])
            walk(i + 1)
            cur.pop()
    walk(0)
    return out`,
      problems: ['combinations', 'subsets-of-size-k', 'digit-combos-for-total'],
    },
    {
      name: 'Target sum with reuse',
      idea: 'Pass the remaining amount down and record when it reaches zero. If an element may be used again, recurse with `i` and not `i + 1`, which keeps the same element available while still blocking earlier ones. Sorting lets the loop break at the first value that is too large.',
      code: `def combination_sum(nums, target):
    nums = sorted(nums)
    out, cur = [], []
    def walk(start, rest):
        if rest == 0:
            out.append(cur[:])
        for i in range(start, len(nums)):
            if nums[i] > rest:
                break             # sorted: rest are bigger
            cur.append(nums[i])
            walk(i, rest - nums[i])   # i, not i + 1
            cur.pop()
    walk(0, target)
    return out`,
      problems: ['combination-sum-reuse'],
    },
    {
      name: 'Permutations',
      idea: 'Order matters, so there is no `start` index: every call may pick any element that is not already in `cur`. A `used` set replaces the index rule, and results are recorded only at full length. With repeated values, sort and skip a value whose equal left neighbour is currently unused.',
      code: `def permutations(nums):
    out, cur, used = [], [], set()
    def walk():
        if len(cur) == len(nums):
            out.append(cur[:])
        for i in range(len(nums)):    # start from 0 again
            if i not in used:
                used.add(i)
                cur.append(nums[i])
                walk()
                cur.pop()
                used.remove(i)
    walk()
    return out`,
      problems: ['permutations', 'unique-permutations'],
    },
    {
      name: 'One choice per position',
      idea: 'The answer has a fixed length and each position has its own small set of options, such as lower or upper case, or `0` or `1`. Recurse on the position, try each option, and record at the end. A rule on neighbours is checked before making the choice, so invalid strings are never built.',
      problems: ['letter-case-variants', 'no-adjacent-ones'],
    },
  ],
  pitfalls: [
    'Appending `cur` and not a copy. Every entry in the output is then the same list, which is empty once the recursion has unwound.',
    'Recursing with `start + 1` when the loop variable is `i`. This allows earlier elements to be picked again and produces repeated and out-of-order results; the call should be `walk(i + 1)`.',
    'Writing the duplicate check as `i > 0`. That also blocks using a second equal value deeper in the recursion, so answers like `[2, 2]` go missing. The check is `i > start`.',
    'Forgetting to sort before skipping duplicates or before breaking on a value that is too large. Both rely on equal values being adjacent and later values being bigger.',
    'Returning from inside the loop after the first result, or missing a pop on some path. The shared list then carries a stale element into every later branch.',
  ],
};

export default article;
