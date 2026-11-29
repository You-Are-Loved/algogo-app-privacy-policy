import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'backtracking',
  tagline: 'Build an answer one choice at a time and undo what fails.',
  intro:
    'Backtracking is a depth-first search over partial answers. You make one choice, recurse on what is left, then undo the choice and try the next one. The brute force it replaces builds every complete candidate and checks each at the end. Backtracking checks while it builds, so a bad prefix is rejected once and every candidate that would have extended it is never generated.',
  whenToUse: [
    'The problem asks for **all** subsets, permutations, combinations or ways to split something.',
    'Input limits are small (around 20 items or fewer), which hints that an exponential search is expected.',
    'A rule can be checked on a partial answer: the running sum is already too large, two queens already attack.',
    'Items must be placed into slots, cells or groups under constraints.',
    'A path through a grid may not visit the same cell twice.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Picture a decision tree. The root is the empty answer. Each edge is one choice, each node is the partial answer made by the choices above it, and the leaves are complete answers. The tree is never stored. The recursion walks it, and the only thing in memory is the path from the root to the current node.',
    },
    {
      type: 'callout',
      title: 'Invariant',
      text: 'When a recursive call returns, the shared state (`path`, `used`, the board) is exactly what it was when the call started. Every change made on the way down is reversed on the way up. This is what lets one list serve the whole search.',
    },
    {
      type: 'code',
      code: `def subsets(nums):
    res, path = [], []
    def dfs(i):
        if i == len(nums):
            res.append(path[:])   # copy: path keeps changing
            return
        path.append(nums[i])      # choose nums[i]
        dfs(i + 1)
        path.pop()                # undo the choice
        dfs(i + 1)                # skip nums[i]
    dfs(0)
    return res`,
      caption: 'Two branches per element: take it or leave it.',
    },
    {
      type: 'steps',
      items: [
        'Input `[1, 2]`. `dfs(0)` appends 1, so `path = [1]`.',
        '`dfs(1)` appends 2, `path = [1, 2]`. `dfs(2)` is a leaf and records `[1, 2]`.',
        'Back in `dfs(1)`: pop 2, `path = [1]`. The skip branch reaches a leaf and records `[1]`.',
        'Back in `dfs(0)`: pop 1, `path = []`. The state matches what `dfs(0)` started with.',
        'The skip branch calls `dfs(1)`, which records `[2]` and then `[]` the same way.',
        'Result: `[[1, 2], [1], [2], []]`. Four leaves for two binary choices.',
      ],
    },
    {
      type: 'p',
      text: 'The second common shape has a loop inside the recursion. Each level fills one position, and the loop tries every candidate that is still legal for it. For permutations a candidate is legal if it is not already on the path, which a `used` array answers in O(1).',
    },
    {
      type: 'code',
      code: `def permutations(nums):
    res, path = [], []
    used = [False] * len(nums)
    def dfs():
        if len(path) == len(nums):
            res.append(path[:])
            return
        for i, x in enumerate(nums):
            if used[i]:
                continue          # already on the path
            used[i] = True
            path.append(x)
            dfs()
            path.pop()            # undo both changes
            used[i] = False
    dfs()
    return res`,
      caption: 'Choose, recurse, undo. The three lines always appear together.',
    },
    {
      type: 'p',
      text: 'Pruning is where the speed comes from. Check the constraint before recursing, and skip the branch if no completion can succeed. In the code below the candidates are sorted, so once one candidate exceeds the remaining target, every later one does too and the loop can stop. The `start` index does a different job: it forbids going back to earlier candidates, so `[2, 3]` is generated but `[3, 2]` is not.',
    },
    {
      type: 'code',
      code: `def combination_sum(cands, target):
    cands = sorted(cands)
    res, path = [], []
    def dfs(start, remain):
        if remain == 0:
            res.append(path[:])
            return
        for i in range(start, len(cands)):
            if cands[i] > remain:
                break             # sorted: the rest fail too
            path.append(cands[i])
            dfs(i, remain - cands[i])   # i, not i + 1: reuse
            path.pop()
    dfs(0, target)
    return res`,
      caption: 'On `[2, 3, 6, 7]` with target 7 this returns `[[2, 2, 3], [7]]`.',
    },
    {
      type: 'callout',
      title: 'Three questions before writing code',
      text: 'What is the state (the path plus whatever describes what is left)? What are the legal choices at this node? When does the search stop, either because the answer is complete or because it can no longer succeed?',
    },
    {
      type: 'p',
      text: 'The cost is the number of nodes visited times the work per node. Without pruning that is 2^n leaves for subsets and n! for permutations, and each recorded answer costs O(n) to copy. Pruning does not change the worst case, but on real inputs it removes most of the tree.',
    },
  ],
  complexity: {
    time: 'O(n * 2^n)',
    space: 'O(n)',
    note: 'This is for subsets. Permutations cost O(n * n!). Space counts the recursion stack and path, not the output.',
  },
  variations: [
    {
      name: 'Combinations with a start index',
      idea: 'Order does not matter, so each level may only pick from positions at or after `start`. Pass `i + 1` when an item can be used once and `i` when it can be reused. Stop early when the path cannot reach the required size or the sum is already too large.',
      problems: ['combinations', 'combination-sum-reuse', 'digit-combos-for-total'],
    },
    {
      name: 'Skip duplicates at the same depth',
      idea: 'When the input has repeated values, two branches that pick equal values at the same level produce the same answers. Sort first, then skip a value if it equals the previous one tried in this loop. The check is `i > start`, not `i > 0`, so the same value can still be used deeper in the path.',
      code: `def subsets_with_dup(nums):
    nums = sorted(nums)
    res, path = [], []
    def dfs(start):
        res.append(path[:])
        for i in range(start, len(nums)):
            if i > start and nums[i] == nums[i - 1]:
                continue      # same value, same depth
            path.append(nums[i])
            dfs(i + 1)
            path.pop()
    dfs(0)
    return res`,
      problems: ['distinct-subsets', 'single-use-combinations', 'unique-permutations'],
    },
    {
      name: 'Cutting a string into pieces',
      idea: 'The state is the index where the next piece starts. The choices are the possible end positions for that piece, and a piece is accepted only if it passes the rule (a palindrome, a valid IP octet, not used before). Reaching the end of the string means every piece was valid.',
      code: `def palindrome_partitions(s):
    res, path = [], []
    def dfs(start):
        if start == len(s):
            res.append(path[:])
            return
        for end in range(start + 1, len(s) + 1):
            piece = s[start:end]
            if piece == piece[::-1]:
                path.append(piece)
                dfs(end)
                path.pop()
    dfs(0)
    return res`,
      problems: ['palindrome-partitioning', 'restore-ip-addresses', 'most-distinct-pieces'],
    },
    {
      name: 'Board placement with constraint sets',
      idea: 'Place one piece per row and keep sets that describe what is already attacked. For queens, a column is `c`, one diagonal is `r - c` and the other is `r + c`. The legality check becomes three set lookups, and undoing a placement is three removals.',
      code: `def total_n_queens(n):
    cols, d1, d2 = set(), set(), set()
    def place(r):
        if r == n:
            return 1
        count = 0
        for c in range(n):
            if c in cols or r - c in d1 or r + c in d2:
                continue
            cols.add(c); d1.add(r - c); d2.add(r + c)
            count += place(r + 1)
            cols.remove(c); d1.remove(r - c); d2.remove(r + c)
        return count
    return place(0)`,
      problems: ['n-queens-ii'],
    },
    {
      name: 'Grid path with mark and unmark',
      idea: 'The path is a walk through cells, and the visited marks are the shared state. Mark the cell before exploring its neighbours and unmark it after, so other paths can use it later. This differs from flood fill, where a cell stays marked for good.',
      problems: ['word-search', 'gem-mine-haul'],
    },
  ],
  pitfalls: [
    'Appending `path` instead of `path[:]`. Every stored answer is then the same list object, and it is empty by the end.',
    'Forgetting to undo one of the changes. If you set `used[i]` and append to `path`, both must be reversed.',
    'Passing `i + 1` when items may be reused, or `i` when they may not. The first loses answers and the second repeats items.',
    'Writing the duplicate check as `i > 0` instead of `i > start`. That also blocks using equal values at different depths and drops valid answers.',
    'Checking the constraint only at the leaves. The result is correct, but it is the brute force with extra steps.',
  ],
};

export default article;
