import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'unbounded-knapsack',
  tagline: 'Reuse items freely by filling a table of totals from small to large.',
  intro:
    'Unbounded knapsack covers problems where every item comes in unlimited supply: coin values, rod lengths, perfect squares, travel passes. Brute force tries every multiset of items, and the number of multisets explodes as the target grows. Dynamic programming needs only one cell per total from 0 to the target, because the best way to finish a total does not depend on how you reached it. Each cell tries every item once, so the work is O(n * T) for n item types and a target of T.',
  whenToUse: [
    'Items, coins or piece sizes can be used **any number of times**, and the total must hit or stay under a target.',
    'The question asks for the fewest pieces, the most value, or the number of ways to make an exact total.',
    'A number must be split into parts taken from a fixed menu: squares, lengths with prices, coin values, pass durations.',
    'The target is a modest integer, so an array of `target + 1` cells fits in time and memory.',
    'Taking the biggest piece first looks tempting, but the piece sizes are arbitrary and nothing guarantees greedy works.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Start from 0/1 knapsack, which the 0/1 Knapsack (Dynamic Programming) pattern covers in full. There, `dp[i][c]` is the best value using the first `i` items with capacity `c`, and taking item `i` leads to `dp[i - 1][c - w]`: the item is used up, so only earlier items remain. With unlimited copies, taking an item does not use it up. The take branch stays on the same row.',
    },
    {
      type: 'callout',
      title: 'One index changes',
      text: 'In 0/1 knapsack the take branch reads `dp[i - 1][c - w]`. In unbounded knapsack it reads `dp[i][c - w]`, a cell of the same row that may already contain copies of item `i`. The skip branch `dp[i - 1][c]` is the same in both.',
    },
    {
      type: 'p',
      text: 'With a single array, "the same row" means the current pass over the item. Loop `c` **upward**: when `dp[c]` is computed, `dp[c - w]` has already been updated in this pass, so it may hold one, two or more copies of the item, and adding one more is allowed. The 0/1 version loops downward for the opposite reason, so that `dp[c - w]` still holds the value from before the item.',
    },
    {
      type: 'code',
      code: `def max_value(weights, values, capacity):
    dp = [0] * (capacity + 1)   # best value, weight <= c
    for w, v in zip(weights, values):
        # upward: dp[c - w] may already use this item
        for c in range(w, capacity + 1):
            dp[c] = max(dp[c], dp[c - w] + v)
    return dp[capacity]`,
      caption: 'Weights `[2, 3]`, values `[3, 5]`, capacity 7 gives 11: one item of weight 3 and two of weight 2.',
    },
    {
      type: 'p',
      text: 'Most problems in this family count pieces instead of adding values. For the fewest coins that make an exact amount, let `dp[a]` be the fewest coins summing to exactly `a`. The last coin of an optimal solution is some coin `c`, and the coins before it must be an optimal solution for `a - c`, so `dp[a]` is the minimum of `dp[a - c] + 1` over the coins that fit. Start with `dp[0] = 0` and every other cell at infinity, meaning not reachable yet. Infinity plus one is still infinity, so an unreachable total never looks reachable, and a cell still at infinity at the end becomes -1.',
    },
    {
      type: 'code',
      code: `def coin_change(coins, amount):
    INF = float("inf")
    dp = [0] + [INF] * amount      # dp[a]: fewest coins for a
    for a in range(1, amount + 1):
        for c in coins:
            if c <= a:             # c is the last coin
                dp[a] = min(dp[a], dp[a - c] + 1)
    return dp[amount] if dp[amount] != INF else -1`,
      caption: 'Totals in the outer loop. For a minimum, coins in the outer loop gives the same table.',
    },
    {
      type: 'steps',
      items: [
        'Coins `[1, 3, 4]`, amount 6. Start with `dp = [0, inf, inf, inf, inf, inf, inf]`.',
        '`dp[1] = 1` and `dp[2] = 2`: only coin 1 fits, giving `1` and `1 + 1`.',
        '`dp[3] = 1` through coin 3, since `dp[0] + 1` beats `dp[2] + 1 = 3`. Likewise `dp[4] = 1` through coin 4.',
        '`dp[5]`: coin 1 gives `dp[4] + 1 = 2`, coin 3 gives `dp[2] + 1 = 3`, coin 4 gives `dp[1] + 1 = 2`. So `dp[5] = 2`.',
        '`dp[6]`: coin 1 gives `dp[5] + 1 = 3`, coin 3 gives `dp[3] + 1 = 2`, coin 4 gives `dp[2] + 1 = 3`. So `dp[6] = 2`, from `3 + 3`.',
        'Greedy would take 4, then 1 and 1, for three coins. The table never commits to a coin early, so it finds the two-coin answer.',
      ],
    },
    {
      type: 'callout',
      title: 'Greedy is not enough',
      text: 'Largest coin first is optimal for some coin systems, such as 1, 5, 10 and 25, but not in general. The DP tries every coin as the last one at every total, so it does not depend on the coin values.',
    },
    {
      type: 'p',
      text: 'To count the ways to make a total, replace `min` with `+` and start from `dp[0] = 1`: there is exactly one way to make 0, which is to take nothing. Now the nesting of the two loops changes the answer. With coins in the outer loop, coins enter one at a time in a fixed order, so the multiset `{1, 1, 2}` can only be built as "the 1s, then the 2". With totals in the outer loop, every coin may be the last piece of every total, so `1 + 2` and `2 + 1` are reached by different paths and counted separately.',
    },
    {
      type: 'code',
      code: `def coin_ways(coins, amount):
    dp = [1] + [0] * amount
    for c in coins:                    # coins outside
        for a in range(c, amount + 1):
            dp[a] += dp[a - c]
    return dp[amount]                  # combinations

def combination_sum4(nums, target):
    dp = [1] + [0] * target
    for t in range(1, target + 1):     # totals outside
        for x in nums:
            if x <= t:
                dp[t] += dp[t - x]
    return dp[target]                  # ordered sequences`,
      caption: 'Both add `dp[total - item]`. Only the nesting differs.',
    },
    {
      type: 'steps',
      items: [
        'Coins `[1, 2]`, amount 4, coins outside. Start with `dp = [1, 0, 0, 0, 0]`.',
        'Coin 1: every total has one way, all 1s. `dp = [1, 1, 1, 1, 1]`.',
        'Coin 2: `dp[2] = 1 + dp[0] = 2`, `dp[3] = 1 + dp[1] = 2`, `dp[4] = 1 + dp[2] = 3`. The three combinations are `1+1+1+1`, `1+1+2` and `2+2`.',
        'Totals outside instead: `dp[1] = 1`, `dp[2] = dp[1] + dp[0] = 2`, `dp[3] = dp[2] + dp[1] = 3`, `dp[4] = dp[3] + dp[2] = 5`. The two extra ways are `1+2+1` and `2+1+1`, reorderings of `1+1+2`.',
      ],
    },
    {
      type: 'callout',
      title: 'Which loop goes outside',
      text: 'For a minimum or a maximum, either nesting works, since reordering pieces changes neither their number nor their value. For counting, items outside counts **combinations** and totals outside counts **ordered sequences**.',
    },
  ],
  complexity: {
    time: 'O(n * T)',
    space: 'O(T)',
    note: 'n is the number of item types and T the target. T is a value, not an input length, so this is pseudo-polynomial. When the items are implicit, n depends on T: about sqrt(T) squares for Perfect Squares and T - 1 part sizes for Integer Break.',
  },
  variations: [
    {
      name: 'Fewest pieces to an exact total',
      idea: 'Minimize with an infinity sentinel and convert an unreachable result to the failure value. The items can be implicit: for perfect squares they are 1, 4, 9 and so on up to `n`, about sqrt(n) of them, so the run is O(n * sqrt(n)).',
      code: `import math

def fewest_squares(n):
    squares = [k * k for k in range(1, math.isqrt(n) + 1)]
    dp = [0] + [float("inf")] * n
    for t in range(1, n + 1):
        for s in squares:
            if s > t:
                break
            dp[t] = min(dp[t], dp[t - s] + 1)
    return dp[n]`,
      problems: ['coin-change', 'square-summand-minimum'],
    },
    {
      name: 'Counting combinations',
      idea: 'Coins in the outer loop, `dp[0] = 1`, and `+` in place of `min`. Each multiset is counted once because coins enter in a fixed order. An amount of 0 has exactly one combination, the empty one, which the base case already returns.',
      problems: ['coin-change-ways'],
    },
    {
      name: 'Counting ordered sequences',
      idea: 'Totals in the outer loop, so every item can be the last piece of every total. Building strings from blocks of two fixed sizes is the same count, summed over every allowed length. When the number of pieces is fixed, as with `n` dice, the pieces used so far join the state: `dp[d][t]` adds up `dp[d - 1][t - f]` over every face `f`, one row per die. Climbing Stairs and Word Break, the yes-or-no form over prefix lengths, are covered in the 1-D Dynamic Programming pattern.',
      code: `def num_rolls_to_target(n, k, target):
    MOD = 10**9 + 7
    dp = [1] + [0] * target          # zero dice make only 0
    for _ in range(n):               # add one die at a time
        nxt = [0] * (target + 1)
        for t in range(1, target + 1):
            for f in range(1, min(k, t) + 1):
                nxt[t] = (nxt[t] + dp[t - f]) % MOD
        dp = nxt
    return dp[target]`,
      problems: ['combination-sum-4'],
    },
    {
      name: 'Maximum value: rod cutting and integer break',
      idea: 'Maximize instead of minimize. In rod cutting a piece of length `L` is worth `price[L]`. In integer break the parts multiply, and `dp[i]` must split `i` into at least two parts, so the remainder after the first part may either stay whole or split further.',
      code: `def best_split_product(n):
    dp = [0] * (n + 1)      # dp[i]: i split into 2+ parts
    for i in range(2, n + 1):
        for j in range(1, i):
            rest = max(i - j, dp[i - j])   # whole or split
            dp[i] = max(dp[i], j * rest)
    return dp[n]`,
      problems: ['break-and-multiply'],
    },
    {
      name: 'The calendar as capacity',
      idea: 'Passes of 1, 7 and 30 days can be bought any number of times, and the capacity is the run of days. `dp[d]` is the cheapest way to cover every travel day up to day `d`. A day without travel adds nothing; on a travel day, try each pass as the one that ends today.',
      code: `def mincost_tickets(days, costs):
    travel, last = set(days), days[-1]
    dp = [0] * (last + 1)
    for d in range(1, last + 1):
        if d not in travel:
            dp[d] = dp[d - 1]
            continue
        dp[d] = min(dp[max(0, d - 1)] + costs[0],
                    dp[max(0, d - 7)] + costs[1],
                    dp[max(0, d - 30)] + costs[2])
    return dp[last]`,
      problems: [],
    },
    {
      name: 'Listing every combination',
      idea: 'A count cannot be turned back into a list, and the list can be exponentially long. Backtracking makes the same choice the table makes: at index `i`, take `candidates[i]` again and stay on `i`, or move on to `i + 1`. Never stepping back to a smaller index keeps each multiset unique. The Backtracking pattern covers the search itself.',
      problems: ['combination-sum-reuse'],
    },
  ],
  pitfalls: [
    'Looping capacity downward out of habit from 0/1 knapsack. Each item is then used at most once: Coin Change with coins `[2]` and amount 4 returns -1 instead of 2.',
    'Putting totals in the outer loop when the problem counts combinations. Coins `[1, 2]` and amount 4 then give 5 instead of 3, because `1+1+2`, `1+2+1` and `2+1+1` are all counted.',
    'Returning the sentinel. A cell still at infinity means unreachable, and the problem usually wants -1. With `amount + 1` as the sentinel instead, test `dp[amount] > amount`.',
    'Trusting greedy. Largest-first gives 3 coins for `[1, 3, 4]` and amount 6 when 2 is possible, and for `[3, 5]` and amount 9 it takes 5, gets stuck at 4 and misses `3 + 3 + 3`.',
    'Starting every cell at 0 when the total must be hit exactly. When maximizing over exact totals, start `dp[0] = 0` and every other cell at minus infinity, or a total that no pieces can reach looks free.',
    'In Integer Break, forgetting that the remainder may stay whole. `dp[3] = 2` because it must split, but a remaining 3 kept as one part is worth 3, so the recurrence needs `max(i - j, dp[i - j])`.',
  ],
};

export default article;
