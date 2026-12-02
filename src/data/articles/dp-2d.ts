import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'dp-2d',
  tagline: 'When one index is not enough, give the table two and fill it in dependency order.',
  intro:
    'Some problems cannot be summarized by one position. A robot on a grid needs its row and column, a trader needs the day and whether a share is held, and a row of balloons needs both ends of a range. 2-D dynamic programming stores one answer per pair of numbers in a table `dp[a][b]`. The method is the same as in 1-D DP, with one decision that matters much more: the fill order must compute every cell before any cell that reads it. An R by C table where each cell reads a constant number of others costs O(R * C), where listing every path through a grid would take exponential time.',
  whenToUse: [
    'The state needs two numbers: a grid cell `(r, c)`, the two ends of a range `(i, j)`, or a position plus a small extra fact such as holding a share, transactions left or the last jump length.',
    'Moves on a grid only go right and down, or follow any rule that rules out cycles, and the question is a count, a minimum or a maximum over paths.',
    'A sequence of decisions has modes, such as holding, just sold and resting, and the allowed moves depend on the current mode.',
    'The best answer for a range comes from splitting it at some point inside and combining the two sides.',
    'The product of the two dimensions is small enough to loop over, for example a 200 by 200 grid, or n = 300 for an O(n^3) range DP.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Start as in any DP: write what `dp[a][b]` means in words, then the recurrence. Next, list the cells the recurrence reads. That list decides the loops. If `dp[r][c]` reads the cell above and the cell to the left, row-major order (rows top to bottom, each row left to right) has both ready. If `dp[i][j]` for a range reads shorter ranges inside it, fill by increasing length. If it reads cells with larger indexes, run the loops backwards.',
    },
    {
      type: 'callout',
      title: 'Fill-order rule',
      text: 'Draw an arrow from each cell to every cell it reads. Any order that computes the target of every arrow first is valid. Row-major, increasing length and reverse order cover nearly every problem; when no simple loop order exists but the arrows still have no cycle, memoized recursion finds the order for you.',
    },
    {
      type: 'p',
      text: 'Unique Paths is the base case. `dp[r][c]` is the number of ways to reach cell `(r, c)` moving only right or down. The last move into a cell came either from above or from the left, and those two groups of paths never overlap, so `dp[r][c] = dp[r - 1][c] + dp[r][c - 1]`. Every cell in the top row and the left column is reachable in exactly one way.',
    },
    {
      type: 'code',
      code: `def unique_paths(m, n):
    dp = [[1] * n for _ in range(m)]  # edges: 1 way each
    for r in range(1, m):
        for c in range(1, n):
            # paths from above plus paths from the left
            dp[r][c] = dp[r - 1][c] + dp[r][c - 1]
    return dp[m - 1][n - 1]`,
      caption: 'Row-major order: both cells a cell reads are already filled.',
    },
    {
      type: 'steps',
      items: [
        'A grid of 3 rows and 4 columns. Row 0 and column 0 are all 1, since only a straight line reaches them.',
        'Row 1: `dp[1][1] = 1 + 1 = 2`, `dp[1][2] = 1 + 2 = 3`, `dp[1][3] = 1 + 3 = 4`.',
        'Row 2: `dp[2][1] = 2 + 1 = 3`, `dp[2][2] = 3 + 3 = 6`.',
        '`dp[2][3] = dp[1][3] + dp[2][2] = 4 + 6 = 10`. The answer cell is the bottom-right corner: 10 paths.',
      ],
    },
    {
      type: 'p',
      text: 'Row `r` reads only row `r - 1` and cells to its left in row `r`, so one array of length C is enough. When `row[c]` is about to be updated it still holds the value from the row above, while `row[c - 1]` already holds this row\'s value. Space drops from O(R * C) to O(C). The same trick applies to any table whose rows read only the previous row.',
    },
    {
      type: 'code',
      code: `def min_path_sum(grid):
    inf = float("inf")
    row = [inf] * len(grid[0])
    row[0] = 0  # nothing paid before the start
    for r in range(len(grid)):
        for c in range(len(row)):
            left = row[c - 1] if c > 0 else inf
            # row[c] still holds the cell above
            row[c] = min(row[c], left) + grid[r][c]
    return row[-1]`,
      caption: 'Minimum path sum with one rolling row. On `[[1, 3, 1], [1, 5, 1], [4, 2, 1]]` it returns 7.',
    },
    {
      type: 'p',
      text: 'The second dimension does not have to be a position. When trading a stock with a one-day cooldown after each sale, every day ends in one of three modes: **hold** (own a share), **sold** (sold today) or **rest** (no share, free to buy). `dp[day][mode]` is the best profit ending that day in that mode, and the transitions are the arrows of a small state machine. Each day reads only the day before, so three variables replace the table.',
    },
    {
      type: 'code',
      code: `def max_profit_cooldown(prices):
    hold, sold, rest = float("-inf"), 0, 0
    for p in prices:
        hold, sold, rest = (
            max(hold, rest - p),  # keep holding, or buy
            hold + p,  # sell today
            max(rest, sold),  # stay out; a sale cools down
        )
    return max(sold, rest)`,
      caption: 'All three values are computed from the previous day before any is overwritten.',
    },
    {
      type: 'p',
      text: 'Reading the answer depends on the state. Grid paths end at the bottom-right cell, a whole range is `dp[0][n - 1]`, trading ends in a mode without a share on the last day, and a path that may start or end anywhere needs the maximum over every cell.',
    },
    {
      type: 'p',
      text: 'Tables indexed by prefixes of two strings are covered in the Longest Common Subsequence pattern, and range tables over one string in the Palindromes pattern. Item-by-capacity tables belong to the 0/1 Knapsack and Unbounded Knapsack patterns. When one index is enough, see the 1-D Dynamic Programming pattern.',
    },
  ],
  complexity: {
    time: 'O(cells * work per cell)',
    space: 'O(cells), often one row',
    note: 'Grid paths read two cells each, so O(R * C). Trading with k transactions has n * k states of constant work, so O(n * k). Range splitting tries O(n) split points in each of O(n^2) cells, so O(n^3). Rolling one row cuts space whenever each row reads only the previous one.',
  },
  variations: [
    {
      name: 'Grid paths with obstacles, costs and triangles',
      idea: 'An obstacle cell has 0 paths through it; with a rolling row it must be reset to 0, or the count from the row above leaks through. Costs replace `+` with `min` plus the cell value. A triangle is a grid whose rows grow by one: filling from the bottom row up lets each cell read the two below it. Building a row of Pascal\'s triangle in one array works the same way, updating right to left so `row[i - 1]` still holds the old row.',
      code: `def unique_paths_grid(grid):
    row = [0] * len(grid[0])
    row[0] = 1  # one way to stand on the start
    for r in range(len(grid)):
        for c in range(len(row)):
            if grid[r][c] == 1:
                row[c] = 0  # blocked: no path through here
            elif c > 0:
                row[c] += row[c - 1]  # above + left
    return row[-1]`,
      problems: ['unique-paths', 'unique-paths-with-obstacles', 'minimum-path-sum', 'brick-pyramid-row'],
    },
    {
      name: 'Trading with a cooldown, a fee or k transactions',
      idea: 'Add the number of transactions to the state. `buy[t]` is the best balance while holding a share bought in transaction `t`, and `sell[t]` the best after completing `t` sales. Each price updates every `t` from the previous values, giving O(n * k) time and O(k) space. With a cooldown or a fee, the same machine gets one more mode or a subtraction on each sale.',
      code: `def max_profit_k(k, prices):
    buy = [float("-inf")] * (k + 1)
    sell = [0] * (k + 1)  # sell[t]: best after t sales
    for p in prices:
        for t in range(1, k + 1):
            buy[t] = max(buy[t], sell[t - 1] - p)
            sell[t] = max(sell[t], buy[t] + p)
    return sell[k]`,
      problems: ['stock-with-cooldown', 'stock-iv'],
    },
    {
      name: 'Range DP: choose the split, fill by length',
      idea: '`dp[i][j]` is the best answer for the range between `i` and `j`, built by trying every split point `k` inside it. In Burst Balloons the split is the balloon popped **last** between boundaries `i` and `j`: when it pops, its neighbours are exactly `i` and `j`, and the two sides were solved independently. Every cell reads shorter ranges, so loop over the length first. Matrix-chain style problems, such as the cheapest order to multiply matrices or to make cuts in a stick, have the same shape. O(n^2) cells times O(n) splits is O(n^3).',
      code: `def max_pop_coins(nums):
    vals = [1] + nums + [1]  # missing neighbours count as 1
    n = len(vals)
    dp = [[0] * n for _ in range(n)]  # strictly inside (i, j)
    for gap in range(2, n):  # shortest ranges first
        for i in range(n - gap):
            j = i + gap
            for k in range(i + 1, j):  # k is popped last
                coins = vals[i] * vals[k] * vals[j]
                total = dp[i][k] + coins + dp[k][j]
                dp[i][j] = max(dp[i][j], total)
    return dp[0][n - 1]`,
      problems: ['pop-order-payoff'],
    },
    {
      name: 'Memoized DFS when no loop order is obvious',
      idea: 'For the longest strictly increasing path in a grid, a cell depends on its higher neighbours in any of four directions, so no row or column order works. But every step goes strictly up, so no path can return to a cell and the dependencies have no cycle. A cached DFS computes each cell once, in whatever order the recursion reaches it, for O(R * C) total. The answer is the maximum over every starting cell.',
      code: `from functools import cache

def longest_uphill_trail(grid):
    R, C = len(grid), len(grid[0])

    @cache
    def climb(r, c):  # longest rising hike from (r, c)
        best = 1
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if (0 <= nr < R and 0 <= nc < C
                    and grid[nr][nc] > grid[r][c]):
                best = max(best, 1 + climb(nr, nc))
        return best

    return max(climb(r, c)
               for r in range(R) for c in range(C))`,
      problems: ['longest-uphill-trail'],
    },
    {
      name: 'Egg drop: flip the question',
      idea: 'The direct state is `dp[phones][floors]`: try every first floor `x`, take the worse of "breaks" (`dp[p - 1][x - 1]`) and "survives" (`dp[p][f - x]`), and minimize. That is O(p * f^2). Flipping the question is faster: with `m` drops and `e` phones, how many floors can be settled? One drop splits the floors into those below (handled by `e - 1` phones), the floor itself, and those above (handled by `e` phones), so `covered[m][e] = covered[m - 1][e - 1] + 1 + covered[m - 1][e]`. Increase `m` until all floors are covered.',
      code: `def min_drop_trials(phones, floors):
    covered = [0] * (phones + 1)  # floors settled, e phones
    drops = 0
    while covered[phones] < floors:
        drops += 1
        for e in range(phones, 0, -1):  # high to low
            covered[e] = covered[e - 1] + 1 + covered[e]
    return drops`,
      problems: ['prototype-drop-test'],
    },
    {
      name: 'An index plus a value',
      idea: 'Sometimes the second number is not a small range but a value: the common difference of an arithmetic run, or the length of the last jump. Store a dictionary per index, keyed by that value, so only the pairs that actually occur take space. A run with difference `d` ending at `i` extends the best run with difference `d` ending at some `j < i`.',
      code: `def longest_arith_seq_length(nums):
    dp = [{} for _ in nums]  # dp[i][d]: ends at i, step d
    best = min(len(nums), 1)
    for i in range(len(nums)):
        for j in range(i):
            d = nums[i] - nums[j]
            dp[i][d] = dp[j].get(d, 1) + 1
            best = max(best, dp[i][d])
    return best`,
      problems: ['longest-arithmetic-subsequence', 'river-stone-hops'],
    },
  ],
  pitfalls: [
    'Filling a range table row by row. `dp[i][j]` reads `dp[k][j]` for `k > i`, which row-major order has not computed yet; loop over the length first.',
    'Creating the table with `[[0] * n] * m`. Every row is the same list, so one write changes the whole column. Use a list comprehension.',
    'Forgetting to reset blocked cells to 0 in a rolling row. The stale value from the row above flows through the obstacle.',
    'Using row-major loops when moves go in all four directions. Use memoized DFS if the moves cannot form a cycle, and a shortest-path algorithm if they can.',
    'Updating state-machine variables one at a time. If `rest` reads today\'s `sold`, a share can be bought the day right after a sale and the cooldown disappears; compute all new values from the old ones together.',
    'Reading the wrong cell: the bottom-right corner is only right when every path ends there. For a hike that may start anywhere, take the maximum over all cells.',
  ],
};

export default article;
