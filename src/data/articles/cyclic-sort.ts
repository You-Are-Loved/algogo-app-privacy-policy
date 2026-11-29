import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'cyclic-sort',
  tagline: 'When values name their own index, sort in O(n) with swaps.',
  intro:
    "Cyclic sort applies when an array of length n holds values from a known range such as 1 to n. Each value then has one correct index, so it can be swapped straight to that index with no comparisons against other values. The usual alternatives are a comparison sort at O(n log n) or a hash set with O(n) extra memory. Cyclic sort runs in O(n) time and O(1) space, and once the array is arranged, any index holding the wrong value points directly at a missing or duplicated number.",
  whenToUse: [
    "The values are in a range tied to the length: `1..n`, `0..n-1`, or `0..n` with one value absent.",
    "The question asks for a missing number, a duplicate, or the smallest missing positive.",
    "The statement demands O(n) time and O(1) extra space, which rules out sorting and hash sets.",
    "You are allowed to modify the input array.",
  ],
  howItWorks: [
    {
      type: 'p',
      text: "Assume the values are 1 to n with no repeats. The sorted array is then fully known in advance: value `v` lives at index `v - 1`. So there is nothing to compare. Look at the value at index `i`. If it is not at its home index, swap it there. The swap brings a new value to index `i`, so check index `i` again. Move on only when index `i` holds the right value.",
    },
    {
      type: 'code',
      code: `def cyclic_sort(nums):
    i = 0
    while i < len(nums):
        home = nums[i] - 1            # where nums[i] belongs
        if nums[i] != nums[home]:
            # send nums[i] home, then look at index i again
            nums[i], nums[home] = nums[home], nums[i]
        else:
            i += 1
    return nums`,
      caption: 'Values 1..n: each swap sends one value to its final index.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: "Every swap places at least one value at its home index, and a value at its home index is never moved again. Every index before `i` already holds its correct value.",
    },
    {
      type: 'steps',
      items: [
        "Input `[3, 1, 5, 4, 2]`. At `i = 0` the value is 3 and its home is index 2. Swap: `[5, 1, 3, 4, 2]`.",
        "Still `i = 0`. The value is 5 and its home is index 4. Swap: `[2, 1, 3, 4, 5]`.",
        "Still `i = 0`. The value is 2 and its home is index 1. Swap: `[1, 2, 3, 4, 5]`.",
        "Now index 0 holds 1. Advance. Indexes 1 to 4 already hold the right values, so `i` walks to the end with no more swaps.",
      ],
    },
    {
      type: 'p',
      text: "The loop looks like it could be quadratic because `i` sometimes stays in place. Count the two kinds of iteration separately. A swap fixes one value permanently, so there are at most n - 1 swaps in total. An advance moves `i` forward, so there are at most n advances. That is fewer than 2n iterations no matter how the input is arranged.",
    },
    {
      type: 'p',
      text: "The same placement finds a missing number. With n distinct values from `0..n`, value `v` belongs at index `v`, and the value n has no index at all, so leave it wherever it is. After placement, the first index that does not hold its own number is the answer. If every index matches, the missing number is n.",
    },
    {
      type: 'code',
      code: `def missing_number(nums):
    n, i = len(nums), 0
    while i < n:
        home = nums[i]            # value v lives at index v
        if home < n and nums[i] != nums[home]:
            nums[i], nums[home] = nums[home], nums[i]
        else:
            i += 1                    # placed, or it is n
    for i in range(n):
        if nums[i] != i:
            return i
    return n`,
      caption: 'Place values, then scan for the first index that is wrong.',
    },
    {
      type: 'p',
      text: "Notice the swap test in both functions. It compares the current value with the value sitting at its home, `nums[i] != nums[home]`, not with the index. For distinct values the two tests behave the same. With duplicates they do not: if the home already holds the same value, a swap would change nothing and the loop would never end. Comparing against the home makes the loop skip that value and move on.",
    },
    {
      type: 'code',
      code: `def find_missing(nums):
    i = 0
    while i < len(nums):
        home = nums[i] - 1
        if nums[i] != nums[home]:     # home lacks this value
            nums[i], nums[home] = nums[home], nums[i]
        else:
            i += 1                    # home has it already
    # index j holding something else means j + 1 is missing
    return [j + 1 for j, v in enumerate(nums) if v != j + 1]`,
      caption: 'Values 1..n with duplicates: report every missing number.',
    },
    {
      type: 'steps',
      items: [
        "Input `[4, 3, 2, 7, 8, 2, 3, 1]`. Placement ends with `[1, 2, 3, 4, 3, 2, 7, 8]`.",
        "Indexes 0 to 3 hold 1 to 4, and indexes 6 and 7 hold 7 and 8.",
        "Index 4 holds 3 instead of 5, and index 5 holds 2 instead of 6. The missing numbers are `[5, 6]`.",
        "The values stranded at those indexes, 3 and 2, are the duplicates. One pass answers both questions.",
      ],
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    note: "At most n - 1 swaps plus n advances. The input array is rearranged in place.",
  },
  variations: [
    {
      name: 'One missing value in 0..n',
      idea: "The mapping shifts to value `v` at index `v`, and the value n has no home, so the swap test must skip it. After placement, the first index that does not hold itself is the answer, and n is the answer when all of them match.",
      problems: ['missing-number'],
    },
    {
      name: 'Duplicates and several missing values',
      idea: "Values are in `1..n` but some repeat, so some are absent. Place what can be placed, using the compare-against-home test to avoid an endless swap. Each index left with the wrong value reports two facts: the index plus one is missing, and the value sitting there is a duplicate.",
      problems: [],
    },
    {
      name: 'First missing positive',
      idea: "The values are arbitrary: negatives, zeros, and numbers larger than n. Only values in `1..n` can affect the answer, so place those and leave everything else where it is. The first index `i` that does not hold `i + 1` gives the answer, and it is `n + 1` when all of them match.",
      code: `def first_missing_positive(nums):
    n, i = len(nums), 0
    while i < n:
        home = nums[i] - 1
        if 0 <= home < n and nums[i] != nums[home]:
            nums[i], nums[home] = nums[home], nums[i]
        else:
            i += 1            # out of range or placed
    for i in range(n):
        if nums[i] != i + 1:
            return i + 1
    return n + 1`,
      problems: [],
    },
    {
      name: 'Count the cycles instead of sorting',
      idea: "The positions that values must rotate through form disjoint cycles, which is where the pattern gets its name. A cycle of length L needs exactly L - 1 swaps, so the minimum number of swaps to sort distinct values is n minus the number of cycles. When the values are not `1..n`, sort the indexes by value to get each element's target position.",
      code: `def min_swaps(nums):
    n = len(nums)
    order = sorted(range(n), key=lambda i: nums[i])
    seen = [False] * n
    swaps = 0
    for i in range(n):
        j, size = i, 0
        while not seen[j]:        # walk one cycle
            seen[j] = True
            j = order[j]
            size += 1
        swaps += max(size - 1, 0)
    return swaps`,
      problems: ['fewest-swaps-to-sort'],
    },
    {
      name: 'Mark by sign instead of swapping',
      idea: "When all values are positive and in `1..n`, the sign of `nums[v - 1]` can record that `v` was seen. Reaching a slot that is already negative means the value is a duplicate. Nothing is moved, so the original values can be restored by taking absolute values.",
      code: `def find_duplicates(nums):
    out = []
    for x in nums:
        home = abs(x) - 1         # x may be negated already
        if nums[home] < 0:
            out.append(abs(x))    # seen before
        else:
            nums[home] = -nums[home]
    return out`,
      problems: [],
    },
  ],
  pitfalls: [
    "Testing `nums[i] != i + 1` as the swap condition when duplicates are possible. Two equal values swap with each other forever. Compare against the value at the home index.",
    "Advancing `i` right after a swap. The value that just arrived at index `i` has not been checked and may also be out of place.",
    "Writing the swap in one line with `nums[nums[i] - 1]` on the left side. Python assigns `nums[i]` first, so the second index is computed from the new value.",
    "Mixing up the mapping. For `1..n` the home is `v - 1`. For `0..n-1` it is `v`. An off-by-one here reads or writes outside the array.",
    "Not range-checking values that have no home, such as n in the `0..n` problem or negatives in first missing positive.",
  ],
};

export default article;
