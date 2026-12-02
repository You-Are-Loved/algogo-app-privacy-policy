import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'dp-1d',
  tagline: 'Give every index one stored answer and build it from the few before it.',
  intro:
    'Dynamic programming solves a problem by writing its answer in terms of answers to smaller versions of the same problem, and storing each of those answers so it is computed only once. In 1-D DP the smaller versions are prefixes of the input, so a single array indexed by position holds them all. Plain recursion asks the same questions over and over: counting the ways up a staircase with steps of 1 or 2 makes an exponential number of calls, because the calls for step `n - 1` and step `n - 2` both recompute step `n - 3`, and so on down. With one stored value per index, each question is answered once and the run is O(n) or O(n * k) for k choices per step.',
  whenToUse: [
    'The question asks for a count of ways, a minimum or maximum, or whether something is possible, not for a list of every solution.',
    'Each decision is local: take or skip this element, climb one step or two, cut the string here or not.',
    'A brute-force recursion would reach the same position with the same remaining question many times (overlapping subproblems).',
    'The best answer for a prefix can be built from the best answers for shorter prefixes (optimal substructure).',
    'The input is one sequence (an array, a string, or the numbers 1 to n) and the limits allow O(n) or O(n^2) work.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Every DP comes from the same five decisions. **State**: what `dp[i]` means, in words. **Recurrence**: how `dp[i]` is built from smaller indexes. **Base cases**: the values known without the recurrence. **Order**: an order of filling that has every cell `dp[i]` reads ready before it. **Answer**: which cell holds the result. The first one is the step people skip, and it decides everything else.',
    },
    {
      type: 'p',
      text: 'House Robber shows all five. Houses hold `nums[i]` cash and no two neighbors may both be robbed. **State**: `dp[i]` is the most cash from houses `0..i`. **Recurrence**: house `i` is either skipped, leaving `dp[i - 1]`, or robbed, which forbids house `i - 1` and leaves `dp[i - 2] + nums[i]`; take the larger. **Base**: with no houses the total is 0. **Order**: left to right. **Answer**: `dp[n - 1]`.',
    },
    {
      type: 'callout',
      title: 'When DP applies',
      text: 'Two conditions: **overlapping subproblems**, so storing answers saves real work, and **optimal substructure**, so the best answer is assembled from best answers to smaller questions. Counting problems combine sub-answers with `+`, optimization problems with `max` or `min`, and yes-or-no problems with `or`.',
    },
    {
      type: 'p',
      text: 'The recurrence can be run two ways. **Top-down** writes it as a recursive function and caches each result, so only the states actually reached are computed. **Bottom-up** fills an array from the base cases upward with a loop, which avoids recursion entirely.',
    },
    {
      type: 'code',
      code: `from functools import cache

def rob(nums):
    @cache
    def best(i):  # most cash from houses 0..i
        if i < 0:
            return 0  # no houses left
        return max(best(i - 1), best(i - 2) + nums[i])
    return best(len(nums) - 1)`,
      caption: 'Top-down: the recurrence as written, with `@cache` storing each `best(i)`.',
    },
    {
      type: 'code',
      code: `def rob(nums):
    if not nums:
        return 0
    dp = [0] * len(nums)
    dp[0] = nums[0]
    for i in range(1, len(nums)):
        two_back = dp[i - 2] if i >= 2 else 0
        dp[i] = max(dp[i - 1], two_back + nums[i])
    return dp[-1]`,
      caption: 'Bottom-up: the same recurrence filled left to right.',
    },
    {
      type: 'steps',
      items: [
        '`nums = [2, 7, 9, 3, 1]`. `dp[0] = 2`, since house 0 is the only choice.',
        '`i = 1`: skip gives 2, rob gives `0 + 7`. `dp[1] = 7`.',
        '`i = 2`: skip gives `dp[1] = 7`, rob gives `dp[0] + 9 = 11`. `dp[2] = 11`.',
        '`i = 3`: skip gives 11, rob gives `dp[1] + 3 = 10`. `dp[3] = 11`.',
        '`i = 4`: skip gives 11, rob gives `dp[2] + 1 = 12`. `dp[4] = 12`, from houses 0, 2 and 4.',
      ],
    },
    {
      type: 'p',
      text: 'Each cell reads only the two cells before it, so two variables can replace the array and space drops from O(n) to O(1). This works whenever the recurrence looks back a fixed number of steps. Keep the array if `dp[i]` may read any earlier cell, or if you need to walk back through the table afterwards to recover which choices were made.',
    },
    {
      type: 'code',
      code: `def rob(nums):
    prev2 = prev1 = 0  # best up to i - 2 and up to i - 1
    for x in nums:
        prev2, prev1 = prev1, max(prev1, prev2 + x)
    return prev1`,
      caption: 'O(1) space: slide two values along instead of keeping the table.',
    },
    {
      type: 'p',
      text: 'Not every state is "best for the prefix". For the longest strictly increasing subsequence, the useful state is `dp[i]` = the longest one that **ends at** index `i`, because extending a subsequence requires knowing its last value. Now `dp[i]` reads every earlier cell, the run is O(n^2), and the answer is the largest cell, not the last one.',
    },
    {
      type: 'code',
      code: `def length_of_lis(nums):
    dp = [1] * len(nums)  # LIS ending at i
    for i in range(len(nums)):
        for j in range(i):
            if nums[j] < nums[i]:
                dp[i] = max(dp[i], dp[j] + 1)
    return max(dp, default=0)`,
      caption: 'On `[10, 9, 2, 5, 3, 7, 101, 18]` this returns 4, for example `2, 3, 7, 18`.',
    },
    {
      type: 'p',
      text: 'When the state needs two numbers, such as a grid cell or a position in each of two strings, see the 2-D Dynamic Programming and Longest Common Subsequence patterns. Item-by-capacity tables are covered in 0/1 Knapsack (Dynamic Programming) and Unbounded Knapsack, and maximum product subarray, which tracks the largest and smallest product ending at `i`, is in Kadane\'s Algorithm.',
    },
  ],
  complexity: {
    time: 'O(n * k)',
    space: 'O(n), often O(1)',
    note: 'k is the number of earlier cells each state reads: 2 for House Robber, up to n for LIS, which makes it O(n^2), or O(n log n) with binary search. Space drops to O(1) when only a fixed number of previous cells is read.',
  },
  variations: [
    {
      name: 'Counting ways',
      idea: 'Replace `max` with `+` and start from one way to do nothing. Ways to climb `n` stairs with steps of 1 or 2 satisfy `ways[i] = ways[i - 1] + ways[i - 2]`, the Fibonacci numbers. Counting ordered sequences of numbers that sum to a target is the same idea with `ways[t]` summing `ways[t - x]` over every allowed `x`, covered in the Unbounded Knapsack pattern.',
      code: `def climb_stairs(n):
    a, b = 1, 1  # ways to reach step 0 and step 1
    for _ in range(n - 1):
        a, b = b, a + b
    return b`,
      problems: ['climbing-stairs'],
    },
    {
      name: 'Cheapest climb with jumps',
      idea: 'Each step charges a fee and you may jump up to `k` steps. `dp[i]` is the cheapest total standing on step `i`, which is its fee plus the cheapest of the `k` cells before it. The top lies just past the last step, so the answer is the minimum over the last `k` steps. Starting on step 0 or 1 is the base case.',
      code: `def min_jump_cost(cost):
    if not cost:
        return 0
    dp = cost[:]  # dp[i]: cheapest total standing on step i
    for i in range(2, len(cost)):
        dp[i] += min(dp[max(0, i - 3):i])  # jump 1, 2 or 3
    return min(dp[-3:])  # the top is one jump past these`,
      problems: ['toll-staircase', 'min-jump-cost-climb'],
    },
    {
      name: 'Take or skip, with a gap',
      idea: 'House Robber and its disguises. In a ring, house 0 and house `n - 1` cannot both be taken, so run the line version twice, once without each end. Delete and Earn becomes House Robber after bucketing: `points[v]` is `v` times the count of `v`, and taking `v` forbids its neighbors `v - 1` and `v + 1`. When the forbidden items are all overlapping jobs instead of one neighbor, sort by end time and binary search the last job that ends before this one starts.',
      code: `def rob_circle(nums):
    if len(nums) == 1:
        return nums[0]
    return max(rob(nums[1:]), rob(nums[:-1]))  # drop one end

def delete_and_earn(nums):
    if not nums:
        return 0
    points = [0] * (max(nums) + 1)
    for x in nums:
        points[x] += x  # all copies of x are taken together
    return rob(points)  # x - 1 and x + 1 are now neighbors`,
      problems: ['house-robber', 'house-robber-ii', 'delete-and-earn-points', 'orchard-points', 'job-scheduling'],
    },
    {
      name: 'Decoding with one- and two-character steps',
      idea: 'Counting decodings of a digit string is the staircase count with conditions on each step. A single digit is a letter unless it is `0`. Two digits are a letter when they read 10 to 26. So `ways[i]` adds `ways[i - 1]` and `ways[i - 2]` only when the matching step is valid, and any zero that cannot pair with a 1 or 2 before it makes the count 0.',
      code: `def num_decodings(s):
    prev, cur = 1, int(s[:1] != "0")  # ways for "" and s[:1]
    for i in range(1, len(s)):
        nxt = cur if s[i] != "0" else 0  # s[i] alone
        if "10" <= s[i - 1:i + 1] <= "26":
            nxt += prev  # the last two digits as one letter
        prev, cur = cur, nxt
    return cur`,
      problems: ['decode-ways'],
    },
    {
      name: 'Splitting a string into words',
      idea: '`ok[i]` says whether the prefix `s[:i]` splits into dictionary words, with `ok[0] = True` for the empty prefix. `ok[i]` is true when some earlier `ok[j]` is true and `s[j:i]` is a word. Limiting `j` to the longest word length keeps the inner loop short; the Trie pattern helps when the dictionary is large.',
      code: `def word_break(s, word_dict):
    words = set(word_dict)
    longest = max(map(len, words), default=0)
    ok = [True] + [False] * len(s)  # ok[i]: s[:i] splits
    for i in range(1, len(s) + 1):
        for j in range(max(0, i - longest), i):
            if ok[j] and s[j:i] in words:
                ok[i] = True
                break
    return ok[-1]`,
      problems: ['word-break'],
    },
    {
      name: 'Longest increasing subsequence and its relatives',
      idea: 'The O(n log n) version keeps `tails[k]`, the smallest last value of any increasing subsequence of length `k + 1`. The list stays sorted, so each value finds its place by binary search and either extends the longest one or lowers a tail. Use `bisect_right` for the non-decreasing version. Nesting envelopes reduces to this after sorting by width ascending and height descending. Chains of pairs use the O(n^2) ending-at-`i` table after sorting by first value.',
      code: `from bisect import bisect_left

def length_of_lis(nums):
    tails = []
    for x in nums:
        k = bisect_left(tails, x)  # first tail >= x
        if k == len(tails):
            tails.append(x)  # x extends the longest one
        else:
            tails[k] = x  # smaller tail for length k + 1
    return len(tails)`,
      problems: ['longest-increasing-subsequence', 'longest-non-decreasing-subseq', 'russian-doll-envelopes', 'max-length-pair-chain'],
    },
  ],
  pitfalls: [
    'Writing a recurrence before the state. If `dp[i]` cannot be described in one sentence, the transitions will be guesses.',
    'Returning the last cell when the state is "best ending at `i`". For LIS the answer is the largest cell.',
    'A wrong base case for counting. There is one way to stand at the start, so `ways[0] = 1`; setting it to 0 makes the counts built on it too small, often all 0.',
    'Solving House Robber II with one pass, or forgetting the single-house ring, where both `nums[1:]` and `nums[:-1]` are empty.',
    'Deep top-down recursion in Python. Past about 1,000 levels it hits the recursion limit, so long inputs need the bottom-up loop.',
    'Treating `0` as a letter in Decode Ways, or accepting `06` as a two-digit code. A zero is only valid as the second digit of 10 or 20.',
  ],
};

export default article;
