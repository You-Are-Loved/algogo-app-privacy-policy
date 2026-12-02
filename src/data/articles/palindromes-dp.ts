import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'palindromes-dp',
  tagline: 'Grow palindromes from their centers or fill a table of ranges.',
  intro:
    'A palindrome reads the same in both directions, so it is symmetric around its center, and removing its two end letters leaves a smaller palindrome. Both facts lead to fast algorithms. Checking every substring on its own costs O(n^3): O(n^2) substrings at O(n) each. Growing palindromes outward from each of the 2n - 1 centers reuses every inner check for the next outer one, so all palindromic substrings are found in O(n^2) time and O(1) space. When the same ranges are asked about again and again, an interval table answers each question in O(1).',
  whenToUse: [
    'The task asks for the longest palindromic substring, or how many substrings are palindromes.',
    'A string must be cut into palindromic pieces: list every way, or use the fewest cuts.',
    'The palindrome may **skip letters**: the longest palindromic subsequence, or the fewest deletions or insertions to make one.',
    'You may delete one letter, rearrange the letters, or join two words, and must decide whether a palindrome can result.',
    'Two ends of a range are compared and the inside is a smaller copy of the same question.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Checking a single string is the two-pointer walk from the Two Pointers pattern: compare the two ends and move inward while they match. That costs O(n) and settles one string. The harder problems ask about many substrings at once, and calling this check on each of them is what makes brute force O(n^3).',
    },
    {
      type: 'code',
      code: `def is_palindrome(s, lo, hi):
    while lo < hi:
        if s[lo] != s[hi]:
            return False
        lo, hi = lo + 1, hi - 1
    return True`,
    },
    {
      type: 'p',
      text: 'Turn the check inside out. Every palindrome has a center: a letter for odd lengths, a gap between two letters for even lengths. A string of length n has n letters and n - 1 gaps, so **2n - 1 centers**. Start at a center with `l` and `r` on it, and move them outward while `s[l] == s[r]`. Each matching step proves a palindrome two letters longer, using the previous step as its inside, so nothing is checked twice.',
    },
    {
      type: 'callout',
      title: 'Why stopping is safe',
      text: 'If `s[l..r]` is a palindrome and `s[l - 1] != s[r + 1]`, then no longer palindrome has this center, because every longer one would contain that unequal pair at mirror positions. One mismatch ends the center for good.',
    },
    {
      type: 'code',
      code: `def longest_palindrome(s):
    def expand(l, r):
        while l >= 0 and r < len(s) and s[l] == s[r]:
            l, r = l - 1, r + 1
        return l + 1, r            # s[l + 1:r] matched
    best = (0, 0)
    for i in range(len(s)):
        for lo, hi in (expand(i, i), expand(i, i + 1)):
            if hi - lo > best[1] - best[0]:
                best = (lo, hi)
    return s[best[0]:best[1]]`,
      caption: 'The loop stops one step past the palindrome, so the match is `s[l + 1:r]`.',
    },
    {
      type: 'steps',
      items: [
        '`s = "abacca"`. Center at the first `a`: the left side leaves the string at once, so the palindrome is just `"a"`.',
        'Center at `b` (index 1): `s[0]` and `s[2]` are both `a`, so it grows to `"aba"`, and the next step leaves the string. Best: `"aba"`.',
        'Index 2 (`b` vs `c`), index 3 (`a` vs `c`) and the gaps a|b, b|a and a|c all stop at their first pair, because the two letters differ.',
        'Gap between the two `c`s (indexes 3 and 4): `c == c` gives `"cc"`, then `s[2] == s[5]`, both `a`, gives `"acca"`. Next, `s[1]` would pair with index 6, past the end, so stop. Best: `"acca"`.',
        'Index 4 (`c` vs `a`), the gap c|a and the last letter find nothing longer. After all 11 centers the answer is `"acca"`.',
      ],
    },
    {
      type: 'p',
      text: 'Expansion answers "longest" and "how many" directly, but some problems need to ask "is `s[i..j]` a palindrome?" for many different ranges, in an order the expansion does not follow. Then build an **interval table**: `pal[i][j]` is true when the end letters match and the inside `pal[i + 1][j - 1]` is true. Ranges of length 1 and 2 have no real inside, so only their end letters matter.',
    },
    {
      type: 'code',
      code: `def palindrome_table(s):
    n = len(s)
    pal = [[False] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):      # row i + 1 first
        for j in range(i, n):
            inside = j - i < 2 or pal[i + 1][j - 1]
            pal[i][j] = s[i] == s[j] and inside
    return pal

def min_cut(s):
    pal = palindrome_table(s)
    cuts = []                  # cuts[j]: fewest for s[:j + 1]
    for j in range(len(s)):
        best = 0 if pal[0][j] else j   # whole, or all letters
        for i in range(1, j + 1):
            if pal[i][j]:              # last piece s[i..j]
                best = min(best, cuts[i - 1] + 1)
        cuts.append(best)
    return cuts[-1] if s else 0`,
      caption: '`min_cut("aab")` is 1: `"aa" | "b"`. The last piece `s[i..j]` is tried for every start `i`.',
    },
    {
      type: 'callout',
      title: 'Fill order',
      text: '`pal[i][j]` reads `pal[i + 1][j - 1]`, which sits in the next row. Looping `i` from `n - 1` down to 0 fills that row first. Filling by increasing length works too. Looping `i` upward reads cells that are still False and silently misses palindromes.',
    },
    {
      type: 'p',
      text: 'A palindromic **subsequence** may skip letters, so it has no fixed center and expansion does not apply. The interval idea still does. Let `dp[i][j]` be the longest palindromic subsequence inside `s[i..j]`. If the end letters match, wrap them around the best inside: `dp[i + 1][j - 1] + 2`. If not, one of them is unused, so take the better of dropping either end. This is the same value as the longest common subsequence of `s` and its reverse (see the Longest Common Subsequence pattern).',
    },
    {
      type: 'code',
      code: `def longest_palindrome_subseq(s):
    n = len(s)
    dp = [[0] * n for _ in range(n)]
    for i in range(n - 1, -1, -1):
        dp[i][i] = 1
        for j in range(i + 1, n):
            if s[i] == s[j]:
                dp[i][j] = dp[i + 1][j - 1] + 2
            else:
                dp[i][j] = max(dp[i + 1][j], dp[i][j - 1])
    return dp[0][n - 1] if n else 0`,
      caption: '`"bbbab"` gives 4, from `"bbbb"`. For `j = i + 1`, `dp[i + 1][j - 1]` is an empty range and holds 0.',
    },
  ],
  complexity: {
    time: 'O(n^2)',
    space: 'O(1) to O(n^2)',
    note: 'Center expansion needs O(1) extra space; the interval table and the subsequence DP need O(n^2). Manacher\'s algorithm finds the longest palindrome at every center in O(n), an advanced option that interviews rarely require.',
  },
  variations: [
    {
      name: 'Every center: longest or count',
      idea: 'The same 2n - 1 expansions answer two questions. For the longest palindrome, keep the widest window. For the number of palindromic substrings, count every matching step, since each one is a different palindrome.',
      code: `def count_substrings(s):
    count = 0
    for c in range(2 * len(s) - 1):
        l = c // 2              # even c: letter, odd c: gap
        r = l + c % 2
        while l >= 0 and r < len(s) and s[l] == s[r]:
            count += 1
            l, r = l - 1, r + 1
    return count`,
      problems: ['longest-palindromic-substring', 'palindromic-substrings'],
    },
    {
      name: 'Two pointers from both ends',
      idea: 'The plain check, with twists. Skip characters that do not count. On a linked list, find the middle with fast and slow pointers and reverse the second half first. When one deletion is allowed, try both sides at the first mismatch: in `"abbab"`, skipping the left letter fails and only deleting the last `b` works.',
      code: `def near_palindrome(s):
    lo, hi = 0, len(s) - 1
    while lo < hi:
        if s[lo] != s[hi]:          # delete one side
            return (is_palindrome(s, lo + 1, hi)
                    or is_palindrome(s, lo, hi - 1))
        lo, hi = lo + 1, hi - 1
    return True`,
      problems: ['valid-palindrome', 'one-deletion-palindrome', 'palindrome-linked-list'],
    },
    {
      name: 'Partitioning on top of the table',
      idea: 'To list every split into palindromic pieces, backtrack over the end of the next piece (see the Backtracking pattern). Different branches ask about the same ranges, so the table turns each check into O(1). Trying ends from short to long lists the partitions in a fixed order.',
      code: `def partition_palindrome(s):
    pal, out, path = palindrome_table(s), [], []
    def go(start):
        if start == len(s):
            out.append(path[:])
            return
        for end in range(start, len(s)):
            if pal[start][end]:
                path.append(s[start:end + 1])
                go(end + 1)
                path.pop()
    go(0)
    return out`,
      problems: ['palindrome-partitioning'],
    },
    {
      name: 'Subsequences: letters may be skipped',
      idea: 'Use the interval DP with `max` on a mismatch, or the LCS of `s` and its reverse. Derived questions follow from the result: the fewest deletions or insertions that make `s` a palindrome are both `n - LPS`.',
      problems: ['longest-mirror-subsequence'],
    },
    {
      name: 'Rearranging the letters',
      idea: 'Order no longer matters, only counts. A palindrome pairs every letter with a mirror copy, except possibly one letter in the middle, so at most one letter may have an odd count. Counting adjacent swaps to reach a palindrome starts with the same test, then fixes pairs from the outside in.',
      code: `from collections import Counter

def can_form_palindrome(s):
    odd = sum(c % 2 for c in Counter(s).values())
    return odd <= 1`,
      problems: ['palindrome-permutation', 'adjacent-swaps-to-palindrome'],
    },
    {
      name: 'Palindromic prefixes and suffixes',
      idea: 'Some problems only care about palindromes touching one end. A prefix of `s` is a palindrome exactly when it equals a suffix of the reversed string, so the KMP failure function of `s + "#" + reversed s` gives the longest one in O(n). Palindrome pairs splits each word into a left and a right part: when one part is a palindrome, the reverse of the other must be another word in a hash map.',
      code: `def longest_palindrome_prefix(s):
    t = s + "#" + s[::-1]
    fail = [0] * len(t)         # KMP failure function
    for i in range(1, len(t)):
        k = fail[i - 1]
        while k and t[i] != t[k]:
            k = fail[k - 1]
        fail[i] = k + (t[i] == t[k])
    return fail[-1]`,
      problems: ['longest-palindromic-prefix', 'palindrome-pairs'],
    },
  ],
  pitfalls: [
    'Expanding only around letters. Even-length palindromes such as `"abba"` are centered on a gap, so both kinds of center are needed.',
    'Slicing the wrong window after expansion. The loop exits one step past the palindrome, so the match is `s[l + 1:r]`, not `s[l:r + 1]`.',
    'Filling the interval table with `i` going upward. `pal[i + 1][j - 1]` is still False, so palindromes longer than 2 are missed without any error.',
    'Running a fresh two-pointer check for every substring. That is O(n^3); use expansion or the table instead.',
    'Mixing up substrings and subsequences. The LCS with the reversed string gives the longest palindromic subsequence; for substrings it can return a block that is not a palindrome, such as `"abacd"` in `"abacdfgdcaba"`.',
    'Picking one side at the first mismatch in the one-deletion check instead of trying both.',
  ],
};

export default article;
