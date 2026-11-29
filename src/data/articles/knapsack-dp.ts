import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'knapsack-dp',
  tagline: 'Choose items under a budget by filling a table of capacities.',
  intro:
    'Knapsack problems ask for the best selection of items that fits a capacity. Brute force tries all 2^n subsets. Dynamic programming works because the only thing later decisions need to know about earlier ones is how much capacity they used. That leaves n * W distinct states instead of 2^n subsets, and each state is computed once.',
  whenToUse: [
    'Each item is either taken or left, and there is a cap on total weight, cost or sum.',
    'The question is whether some subset sums to exactly a target, or whether a list splits into equal halves.',
    'You must count the ways to reach a total using coins or numbers.',
    'You want the fewest items that reach a total, with unlimited copies of each.',
    'The limits make n * target small enough to loop over, for example 200 items and a target of 10,000.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Define `dp[i][w]` as the best value using only the first `i` items with capacity `w`. Item `i` has two options. Skip it and the answer is `dp[i-1][w]`. Take it, if it fits, and the answer is its value plus `dp[i-1][w - wt]`, the best you can do with the remaining capacity and the earlier items. The cell is the larger of the two.',
    },
    {
      type: 'p',
      text: 'Row `i` reads only row `i - 1`, so one row is enough. The catch is the order of `w`. When updating `dp[w]` in place, `dp[w - wt]` must still hold the value from before this item. Looping `w` from high to low guarantees that, because smaller capacities have not been touched yet in this pass.',
    },
    {
      type: 'callout',
      title: 'Invariant',
      text: 'Before an item is processed, `dp[w]` is the best value for capacity `w` using only the items before it. After the pass, the same is true with that item included as an option.',
    },
    {
      type: 'code',
      code: `def knapsack(weights, values, capacity):
    dp = [0] * (capacity + 1)
    for wt, val in zip(weights, values):
        # high to low: dp[w - wt] is still the old row
        for w in range(capacity, wt - 1, -1):
            dp[w] = max(dp[w], dp[w - wt] + val)
    return dp[capacity]`,
      caption: '0/1 knapsack in one row.',
    },
    {
      type: 'steps',
      items: [
        'Weights `[1, 3, 4]`, values `[15, 20, 30]`, capacity 4. Start with `dp = [0, 0, 0, 0, 0]`.',
        'Item (1, 15): every capacity from 4 down to 1 can hold it. `dp = [0, 15, 15, 15, 15]`.',
        'Item (3, 20) at `w = 4`: take gives `dp[1] + 20 = 35`, skip gives 15. Keep 35.',
        'Item (3, 20) at `w = 3`: take gives `dp[0] + 20 = 20`, skip gives 15. Now `dp = [0, 15, 15, 20, 35]`.',
        'Item (4, 30) at `w = 4`: take gives `dp[0] + 30 = 30`, skip gives 35. Keep 35.',
        'Answer: `dp[4] = 35`, from the items of weight 1 and 3.',
      ],
    },
    {
      type: 'p',
      text: 'Run the first item with `w` going upward to see the bug. `dp[1]` becomes 15, then `dp[2] = dp[1] + 15 = 30`, which uses the same item twice. That is wrong for 0/1 knapsack, but it is exactly right when each item may be reused. The unbounded version is the same code with the inner loop reversed.',
    },
    {
      type: 'code',
      code: `def coin_change(coins, amount):
    INF = float("inf")
    dp = [0] + [INF] * amount     # dp[a] = fewest coins for a
    for coin in coins:
        # low to high: dp[a - coin] may already use coin
        for a in range(coin, amount + 1):
            dp[a] = min(dp[a], dp[a - coin] + 1)
    return dp[amount] if dp[amount] != INF else -1`,
      caption: 'Unbounded knapsack: minimize a count instead of maximizing a value.',
    },
    {
      type: 'callout',
      title: 'Loop direction',
      text: 'Capacity high to low means each item is used at most once. Capacity low to high means unlimited copies. Nothing else in the code changes.',
    },
    {
      type: 'p',
      text: 'The table does not have to hold a value. For subset sum, `dp[s]` is a boolean: can some subset of the items seen so far add up to exactly `s`. The transition becomes `dp[s] or dp[s - x]`, and the base case is `dp[0] = True` for the empty subset. Splitting a list into two equal halves is this question with a target of half the total.',
    },
    {
      type: 'code',
      code: `def can_partition(nums):
    total = sum(nums)
    if total % 2:
        return False              # odd total cannot split
    half = total // 2
    dp = [True] + [False] * half  # dp[s]: s is reachable
    for x in nums:
        for s in range(half, x - 1, -1):
            dp[s] = dp[s] or dp[s - x]
    return dp[half]`,
      caption: 'On `[1, 5, 11, 5]` this finds `11 = 1 + 5 + 5`.',
    },
  ],
  complexity: {
    time: 'O(n * W)',
    space: 'O(W)',
    note: 'W is the capacity or target as a number, not the input length, so a huge target makes this approach too slow.',
  },
  variations: [
    {
      name: 'Classic 0/1 with weights and values',
      idea: 'The base form: maximize value under a weight cap, each item once, capacity looped downward. Keep the full 2D table only if you must report which items were chosen, since the one-row version overwrites the history needed to walk back.',
      problems: ['knapsack-max-value'],
    },
    {
      name: 'Subset sum as a yes or no',
      idea: 'Drop the values and store booleans. `dp[s]` says whether sum `s` is reachable, and each number ORs in `dp[s - x]`. Many problems reduce to this after a small algebra step such as halving the total.',
      problems: ['partition-equal-subset'],
    },
    {
      name: 'Count subsets that reach a sum',
      idea: 'Replace `max` with `+` and start from `dp[0] = 1`. For signed sums, let P be the numbers given a plus sign. Then `P - (total - P) = target`, so P must sum to `(total + target) / 2`, and the task is counting subsets with that sum.',
      code: `def target_sum_ways(nums, target):
    total = sum(nums)
    if abs(target) > total or (total + target) % 2:
        return 0
    need = (total + target) // 2
    dp = [1] + [0] * need
    for x in nums:
        for s in range(need, x - 1, -1):
            dp[s] += dp[s - x]
    return dp[need]`,
      problems: ['target-sum'],
    },
    {
      name: 'Unbounded: fewest items to hit a total',
      idea: 'Items can be reused, so the capacity loop runs upward and `dp[a - item]` may already include the same item. Unreachable totals stay at infinity, which must be converted to the failure value at the end. The item list can be implicit, such as all perfect squares up to n.',
      problems: ['coin-change', 'square-summand-minimum'],
    },
    {
      name: 'Counting: combinations versus ordered sequences',
      idea: 'Loop order decides what is counted. Items in the outer loop fixes the order in which items are introduced, so `[1, 2]` and `[2, 1]` are counted once. Totals in the outer loop lets any item come last at every total, so different orders are counted separately.',
      code: `def count_combinations(coins, amount):
    dp = [1] + [0] * amount
    for coin in coins:                 # items outside
        for a in range(coin, amount + 1):
            dp[a] += dp[a - coin]
    return dp[amount]

def count_sequences(nums, target):
    dp = [1] + [0] * target
    for t in range(1, target + 1):     # totals outside
        for x in nums:
            if x <= t:
                dp[t] += dp[t - x]
    return dp[target]`,
      problems: ['coin-change-ways', 'combination-sum-4'],
    },
  ],
  pitfalls: [
    'Looping capacity upward in a 0/1 problem. The item gets reused and the answer is too large.',
    'Setting the base case wrong. Counting needs `dp[0] = 1`, minimizing needs `dp[0] = 0` with every other cell at infinity, and subset sum needs `dp[0] = True`.',
    'Returning infinity or a huge sentinel when the target is unreachable instead of the value the problem asks for, usually -1.',
    'Swapping the two loops in a counting problem. Combinations and ordered sequences give different numbers on the same input.',
    'Skipping the parity or range check before dividing, as in `(total + target) // 2`. Integer division hides an impossible case and returns a wrong count.',
  ],
};

export default article;
