import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'lcs-dp',
  tagline: 'Compare two sequences one pair of prefixes at a time.',
  intro:
    'Many problems hand you two strings and ask how well they line up: the longest subsequence they share, the fewest edits between them, how many ways one hides inside the other. Brute force tries every subsequence of one string, 2^m of them. The table approach asks the question for every pair of prefixes instead. Each answer for `a[:i]` and `b[:j]` is built from the answers for prefixes one character shorter, so there are only `(m + 1) * (n + 1)` distinct questions, each answered in O(1).',
  whenToUse: [
    'Two strings or arrays are compared, and characters may be **skipped but not reordered**.',
    'The question asks for the longest shared subsequence, or the fewest inserts, deletes or replacements between two strings.',
    'You must count how many ways one sequence appears as a subsequence of another.',
    'A pattern with wildcards, or a merge of two strings, must account for a whole target string.',
    'Both inputs are up to a few thousand long, so an m by n table fits in time and memory.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Stop thinking about whole strings and think about **prefixes**. Let `dp[i][j]` be the answer for the first `i` characters of `a` and the first `j` characters of `b`. Any question about the last characters of two prefixes reduces to the same question on shorter prefixes, so one table covers every case, and the answer for the full strings sits in the corner `dp[m][n]`. The 2-D Dynamic Programming pattern covers tables in general; in this family both axes are prefixes.',
    },
    {
      type: 'p',
      text: 'For the longest common subsequence, compare the last characters `a[i - 1]` and `b[j - 1]`. If they are equal, some longest common subsequence ends with that character in both prefixes, so take it and solve the rest: `dp[i - 1][j - 1] + 1`. If they differ, they cannot both be the final character of a common subsequence, so at least one of them is unused. Drop the last character of `a` (the cell above) or of `b` (the cell to the left) and keep the better result. Row 0 and column 0 compare against an empty prefix and stay 0.',
    },
    {
      type: 'callout',
      title: 'The recurrence',
      text: 'Match: **diagonal + 1**. Mismatch: **max(top, left)**. Every cell reads only cells above it, to its left or diagonally up-left, so filling row by row, left to right, always has them ready.',
    },
    {
      type: 'code',
      code: `def longest_common_subsequence(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1     # match
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    return dp[m][n]`,
      caption: 'Row 0 and column 0 are never written, so they keep their 0.',
    },
    {
      type: 'steps',
      items: [
        '`a = "ACE"` down the side, `b = "ABCE"` across the top. Row 0 and column 0 are 0.',
        'Row A: `A` matches `A` at `j = 1`, so `dp[1][1] = 0 + 1 = 1`. B, C and E do not match A, and `max(top, left)` carries the 1 across: `[0, 1, 1, 1, 1]`.',
        'Row C: against A and B the best is still 1. `C` matches `C` at `j = 3`: `dp[2][3] = dp[1][2] + 1 = 2`. Against E, `max(top 1, left 2) = 2`. Row: `[0, 1, 1, 2, 2]`.',
        'Row E: 1, 1, then `max(top 2, left 1) = 2` under C. `E` matches `E`: `dp[3][4] = dp[2][3] + 1 = 3`.',
        'The corner holds 3: all of `ACE` appears in `ABCE` in order.',
      ],
    },
    {
      type: 'p',
      text: 'The table stores lengths, but it also records how each length was reached, so the subsequence itself can be read back. Start at the corner. When the two characters match, that character is in the answer: record it and step diagonally. Otherwise step toward the neighbor that holds the same value, the larger of top and left. The walk ends when either index reaches 0, and the recorded characters come out in reverse.',
    },
    {
      type: 'code',
      code: `def lcs_string(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1] + 1
            else:
                dp[i][j] = max(dp[i - 1][j], dp[i][j - 1])
    out, i, j = [], m, n
    while i and j:
        if a[i - 1] == b[j - 1]:
            out.append(a[i - 1])      # in the answer
            i, j = i - 1, j - 1
        elif dp[i - 1][j] >= dp[i][j - 1]:
            i -= 1                    # came from above
        else:
            j -= 1                    # came from the left
    return "".join(reversed(out))`,
      caption: '`lcs_string("ACE", "ABCE")` returns `"ACE"`. On a tie either direction leads to a valid answer.',
    },
    {
      type: 'p',
      text: 'When only the length is needed, row `i` reads nothing but row `i - 1` and itself. Keep two rows and put the shorter string along the columns, and the space drops to O(min(m, n)). The price is the walk back: two rows do not remember enough to rebuild the subsequence.',
    },
    {
      type: 'code',
      code: `def lcs_length(a, b):
    if len(b) > len(a):
        a, b = b, a            # columns: the shorter one
    prev = [0] * (len(b) + 1)
    for ch in a:
        cur = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            if ch == b[j - 1]:
                cur[j] = prev[j - 1] + 1
            else:
                cur[j] = max(prev[j], cur[j - 1])
        prev = cur
    return prev[-1]`,
    },
    {
      type: 'p',
      text: 'The same table answers a whole family of questions. The state stays "the answer for two prefixes"; only the cell rule and the base row and column change. Edit distance is the standard example: `dp[i][j]` is the fewest edits that turn `a[:i]` into `b[:j]`. Equal last characters cost nothing, so take the diagonal. Otherwise pay one edit and take the cheapest of three neighbors: the diagonal (replace `a[i - 1]` by `b[j - 1]`), the top (delete `a[i - 1]`) or the left (insert `b[j - 1]`). The base row and column are no longer zero, because turning `i` characters into an empty string takes `i` deletions.',
    },
    {
      type: 'code',
      code: `def min_distance(a, b):
    m, n = len(a), len(b)
    dp = [[0] * (n + 1) for _ in range(m + 1)]
    for i in range(m + 1):
        dp[i][0] = i                  # delete everything
    for j in range(n + 1):
        dp[0][j] = j                  # insert everything
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if a[i - 1] == b[j - 1]:
                dp[i][j] = dp[i - 1][j - 1]
            else:
                dp[i][j] = 1 + min(
                    dp[i - 1][j - 1],     # replace
                    dp[i - 1][j],         # delete a[i - 1]
                    dp[i][j - 1])         # insert b[j - 1]
    return dp[m][n]`,
      caption: '`min_distance("horse", "ros")` is 3: replace h with r, delete r, delete e.',
    },
    {
      type: 'callout',
      title: 'Four questions before coding',
      text: 'What does `dp[i][j]` mean in words? What are row 0 and column 0, the empty-prefix cases? What is the rule for a match and for a mismatch? Which cell holds the answer? Most two-string problems differ only in these four answers.',
    },
  ],
  complexity: {
    time: 'O(m * n)',
    space: 'O(m * n)',
    note: 'Two rows bring the space to O(min(m, n)) when only the number is needed. Rebuilding the subsequence or the list of edits needs the full table.',
  },
  variations: [
    {
      name: 'Longest common substring',
      idea: 'The shared part must be contiguous, so a cell means "longest common block ending exactly at `a[i - 1]` and `b[j - 1]`". A match extends the diagonal; a mismatch resets the cell to 0. The answer is the largest cell anywhere, not the corner.',
      code: `def longest_common_substring(a, b):
    best = 0
    prev = [0] * (len(b) + 1)
    for i in range(1, len(a) + 1):
        cur = [0] * (len(b) + 1)
        for j in range(1, len(b) + 1):
            if a[i - 1] == b[j - 1]:
                cur[j] = prev[j - 1] + 1
                best = max(best, cur[j])
        prev = cur
    return best`,
      problems: ['longest-common-substring'],
    },
    {
      name: 'The LCS itself, and what follows from it',
      idea: 'The plain length is the base problem. Several others are the LCS in disguise. To make two strings equal by deleting characters, keep the LCS and delete the rest: `m + n - 2 * lcs`. The shortest string containing both as subsequences writes the shared characters once: length `m + n - lcs`, built by walking back through the same table.',
      problems: ['longest-common-subsequence', 'min-deletions-to-equal'],
    },
    {
      name: 'Edit distance',
      idea: 'Three neighbors instead of two, a cost of 1 per edit, and a base row and column of `j` and `i`. Weighted versions keep the shape: to minimize the total character codes deleted, a mismatch takes the cheaper of deleting `a[i - 1]` or `b[j - 1]`, and the base row and column hold running sums.',
      problems: ['edit-distance'],
    },
    {
      name: 'Counting: distinct subsequences',
      idea: 'Count the ways `t` appears inside `s`. A matching character can be used for `t[j - 1]` or skipped, so the two counts add. A mismatch can only be skipped. The empty `t` appears exactly once in any prefix, so column 0 is all 1s.',
      code: `def num_distinct(s, t):
    dp = [[0] * (len(t) + 1) for _ in range(len(s) + 1)]
    for i in range(len(s) + 1):
        dp[i][0] = 1                  # empty t: one way
    for i in range(1, len(s) + 1):
        for j in range(1, len(t) + 1):
            dp[i][j] = dp[i - 1][j]   # skip s[i - 1]
            if s[i - 1] == t[j - 1]:
                dp[i][j] += dp[i - 1][j - 1]
    return dp[len(s)][len(t)]`,
      problems: ['distinct-subsequences'],
    },
    {
      name: 'Matching a pattern or a merge',
      idea: 'The cells become booleans: does `p[:j]` match `s[:i]`? A `?` or equal character takes the diagonal. A `*` either matches nothing (`dp[i][j - 1]`) or swallows one more character and stays available (`dp[i - 1][j]`). Regular-expression matching and interleaving strings use the same two-index table with their own rules.',
      code: `def is_match(s, p):
    m, n = len(s), len(p)
    dp = [[False] * (n + 1) for _ in range(m + 1)]
    dp[0][0] = True
    for j in range(1, n + 1):         # stars match empty s
        dp[0][j] = dp[0][j - 1] and p[j - 1] == "*"
    for i in range(1, m + 1):
        for j in range(1, n + 1):
            if p[j - 1] == "*":
                dp[i][j] = dp[i][j - 1] or dp[i - 1][j]
            elif p[j - 1] in ("?", s[i - 1]):
                dp[i][j] = dp[i - 1][j - 1]
    return dp[m][n]`,
      problems: ['wildcard-matching'],
    },
    {
      name: 'A string against its own reverse',
      idea: 'A palindromic subsequence reads the same both ways, so it is a common subsequence of `s` and `s[::-1]`, and the longest one is their LCS. The Palindromes pattern solves the same problem with an interval table over `s[i..j]`. The trick does not carry over to substrings.',
      problems: ['longest-mirror-subsequence'],
    },
  ],
  pitfalls: [
    'Mixing up indexes. The table has `m + 1` rows, and cell `(i, j)` compares `a[i - 1]` with `b[j - 1]`, not `a[i]` with `b[j]`.',
    'Using `max(top, left) + 1` on a match. The top or left cell may already have used one of the two matched characters, so a character is counted twice. Only the diagonal excludes both.',
    'Returning the corner for longest common substring. Cells reset to 0 on mismatches, so the answer is the largest cell seen.',
    'Starting edit distance with a row and column of zeros. Turning `i` characters into nothing costs `i` deletions, and zeros make every answer too small.',
    'Overwriting the diagonal when shrinking to one row. With a single array, save the old `dp[j - 1]` in a variable before writing over it, or keep a separate `prev` row.',
    'Using the two-row version and then trying to rebuild the subsequence. The walk back needs every row.',
  ],
};

export default article;
