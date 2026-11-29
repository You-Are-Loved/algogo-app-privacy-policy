import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'two-pointers',
  tagline: 'Two indexes, one pass, and every move rules out many candidates.',
  intro:
    "Two pointers walks two indexes through a sequence and uses the data's structure, usually sorted order, to decide which index to move. The brute force tries every pair in O(n^2). Two pointers gets to O(n) because one comparison proves that a whole group of pairs cannot be the answer, so they are skipped without being checked. It also uses O(1) extra space, which is why it is the expected answer when the input is already sorted.",
  whenToUse: [
    "The input is sorted, or sorting it first does not lose anything the answer needs.",
    "The question is about a pair or triple that hits a target, stays under a limit, or gets closest to a value.",
    "The array must be rearranged or filtered **in place** with O(1) extra space.",
    "A string or array is compared from both ends, as in palindrome checks and reversals.",
    "Two sorted sequences must be merged, intersected, or matched in order.",
  ],
  howItWorks: [
    {
      type: 'p',
      text: "Take the basic problem: in a sorted array, find two values that add up to `target`. Put `left` at the smallest value and `right` at the largest. Their sum is either the target, too small, or too large, and in the last two cases sorted order says exactly which pointer is useless.",
    },
    {
      type: 'code',
      code: `def pair_with_sum(nums, target):
    left, right = 0, len(nums) - 1
    while left < right:
        total = nums[left] + nums[right]
        if total == target:
            return [left, right]
        if total < target:
            left += 1       # nums[left] is too small
        else:
            right -= 1      # nums[right] is too large
    return []`,
      caption: 'Pair with a target sum in a sorted array.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: "If an answer exists, both of its indexes are inside `left..right`. A move is only allowed when it keeps this true, which means the index being dropped cannot be part of any answer.",
    },
    {
      type: 'p',
      text: "Here is why each move keeps the invariant. If the sum is too small, `nums[left]` was just paired with `nums[right]`, the largest value still in range. Every other partner is smaller, so every other pair using `left` is also too small. `left` can be dropped. The argument for a sum that is too large is the mirror image. One comparison removes a whole row of pairs from the O(n^2) table, so the loop runs at most n - 1 times.",
    },
    {
      type: 'steps',
      items: [
        "Input `nums = [1, 3, 4, 6, 8, 11]`, `target = 10`. Start with `left = 0`, `right = 5`: 1 + 11 = 12, too large. Drop 11.",
        "`left = 0`, `right = 4`: 1 + 8 = 9, too small. Drop 1.",
        "`left = 1`, `right = 4`: 3 + 8 = 11, too large. Drop 8.",
        "`left = 1`, `right = 3`: 3 + 6 = 9, too small. Drop 3.",
        "`left = 2`, `right = 3`: 4 + 6 = 10. Return `[2, 3]` after 5 comparisons instead of 15.",
      ],
    },
    {
      type: 'p',
      text: "The second form moves both pointers in the same direction. `read` visits every element. `write` marks the end of the output built so far. The invariant is that `nums[:write]` is always the correct result for everything `read` has already passed. Since `write` never gets ahead of `read`, writing never destroys an element that has not been read yet.",
    },
    {
      type: 'code',
      code: `def dedup_sorted(nums):
    if not nums:
        return 0
    write = 1                   # nums[:write] is final
    for read in range(1, len(nums)):
        if nums[read] != nums[write - 1]:
            nums[write] = nums[read]
            write += 1
    return write`,
      caption: 'Remove duplicates from a sorted array in place.',
    },
    {
      type: 'steps',
      items: [
        "Input `nums = [1, 1, 2, 2, 2, 3]`. `write = 1`, so the output so far is `[1]`.",
        "`read = 1`: value 1 equals the last kept value. Skip it.",
        "`read = 2`: value 2 is new. Write it at index 1. `write = 2`.",
        "`read = 3` and `read = 4`: both are 2, equal to the last kept value. Skip them.",
        "`read = 5`: value 3 is new. Write it at index 2. `write = 3` and the array starts with `[1, 2, 3]`.",
      ],
    },
    {
      type: 'p',
      text: "Sorted order is not the only thing that can justify a move. In the container problem the array is unsorted, but a different argument works. The area is the width times the **shorter** line. Moving the taller pointer inward makes the width smaller while the height stays capped by the same shorter line, so the area can only drop. The shorter line has already produced its best container and can be dropped. This is the test for any two pointer solution: for each move, name the candidates it discards and the reason none of them can be the answer.",
    },
    {
      type: 'code',
      code: `def max_area(height):
    left, right = 0, len(height) - 1
    best = 0
    while left < right:
        h = min(height[left], height[right])
        best = max(best, h * (right - left))
        if height[left] < height[right]:
            left += 1       # shorter side is used up
        else:
            right -= 1
    return best`,
      caption: 'Largest container: move the shorter side.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    note: "If the input must be sorted first, the sort dominates at O(n log n).",
  },
  variations: [
    {
      name: 'Sort, fix one, sweep the rest',
      idea: "For triples, sort the array, fix one element with an outer loop, and run the converging pair on the remaining range. This turns O(n^3) into O(n^2). When counting, one comparison can add many triples at once: if the smallest and largest remaining values fit, so does everything between them.",
      code: `def triples_below(nums, target):
    nums = sorted(nums)
    count = 0
    for i in range(len(nums) - 2):
        lo, hi = i + 1, len(nums) - 1
        while lo < hi:
            if nums[i] + nums[lo] + nums[hi] < target:
                count += hi - lo    # lo with lo+1..hi
                lo += 1
            else:
                hi -= 1
    return count`,
      problems: ['3sum', 'three-sum-smaller-count', 'triangles-from-sticks'],
    },
    {
      name: 'Read and write in place',
      idea: "Both pointers move forward. `read` scans, `write` marks where the next kept element goes. Changing the keep test gives different problems: not zero, different from the last kept value, different from the value two slots back.",
      code: `def move_zeroes(nums):
    write = 0
    for read in range(len(nums)):
        if nums[read] != 0:
            nums[write], nums[read] = nums[read], nums[write]
            write += 1
    return nums`,
      problems: ['move-zeroes', 'remove-duplicates-sorted', 'dedup-keep-at-most-two'],
    },
    {
      name: 'Three-way partition',
      idea: "Three pointers split the array into four regions: zeros, ones, unknown, twos. `mid` scans the unknown region and swaps each value into its side. After a swap with `high`, `mid` does not advance, because the value that arrived from the right has not been examined yet.",
      code: `def sort_three(nums):
    low, mid, high = 0, 0, len(nums) - 1
    while mid <= high:
        if nums[mid] == 0:
            nums[low], nums[mid] = nums[mid], nums[low]
            low += 1
            mid += 1
        elif nums[mid] == 1:
            mid += 1
        else:
            nums[mid], nums[high] = nums[high], nums[mid]
            high -= 1           # do not advance mid
    return nums`,
      problems: ['sort-colors', 'sort-three-way-flag'],
    },
    {
      name: 'One pointer per sequence',
      idea: "With two sorted lists, or a pattern and a text, each sequence gets its own pointer. Compare the two front elements and advance the pointer whose element is finished: the smaller one when merging, both on a match when intersecting. The loop is O(n + m).",
      code: `def common_values(a, b):
    i = j = 0
    out = []
    while i < len(a) and j < len(b):
        if a[i] == b[j]:
            out.append(a[i])
            i += 1
            j += 1
        elif a[i] < b[j]:
            i += 1          # a[i] cannot appear later in b
        else:
            j += 1
    return out`,
      problems: ['sorted-common-values', 'merge-two-sorted-arrays', 'letters-in-order'],
    },
    {
      name: 'Converge with a greedy argument',
      idea: "The pointers start at both ends and the move is justified by a dominance argument instead of a target comparison. In the boat problem the heaviest person pairs with the lightest or rides alone. In rain water the side with the lower wall is settled first, because its water level is already known.",
      code: `def boats_needed(weights, limit):
    weights = sorted(weights)
    i, j = 0, len(weights) - 1
    boats = 0
    while i <= j:
        if weights[i] + weights[j] <= limit:
            i += 1          # lightest shares the boat
        j -= 1              # heaviest always leaves
        boats += 1
    return boats`,
      problems: ['container-most-water', 'trapping-rain-water', 'rescue-boat-count'],
    },
  ],
  pitfalls: [
    "Running the converging version on unsorted data. The reason for dropping a pointer depends on sorted order.",
    "Sorting when the answer must be original indexes. Sorting loses them, so either sort index and value pairs or use a hash map.",
    "Using `left <= right` when a pair needs two different elements, or `left < right` when the middle element must still be processed, as in the boat problem.",
    "Not skipping equal values in 3Sum, which returns the same triple more than once.",
    "Advancing `mid` after swapping with `high` in the three-way partition. The value that arrived is unexamined and can end up in the wrong region.",
  ],
};

export default article;
