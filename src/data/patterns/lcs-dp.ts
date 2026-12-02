import { Category } from '../../types';

const category: Category = {
  id: 'lcs-dp',
  name: 'Longest Common Subsequence',
  slug: 'lcs-dp',
  description: 'Compare two sequences with a table where each cell answers the question for two prefixes.',
  icon: 'swap-horizontal-outline',
  color: '#686DE0',
  colorDark: '#575BC9',
  premium: true,
  learnContent: [
    {
      id: 'lcs-intro',
      title: 'What is the LCS Pattern?',
      content:
        'A subsequence keeps the order of characters but may skip some: "ace" is a subsequence of "abcde". The longest common subsequence (LCS) of two strings is the longest string that is a subsequence of both.\n\nBrute force lists all 2^m subsequences of one string and checks each against the other. The DP instead answers the question for every pair of prefixes:\n• dp[i][j] = LCS length of a[:i] (first i characters) and b[:j] (first j characters)\n• The answer is dp[m][n]\n\nThere are (m + 1) × (n + 1) cells and each takes O(1), so the whole table costs O(m × n).\n\nThe same two-prefix table solves edit distance, common substrings, counting subsequences and wildcard matching.',
    },
    {
      id: 'lcs-recurrence',
      title: 'The Recurrence',
      content:
        'Compare the last characters of the two prefixes, a[i-1] and b[j-1]:\n• Equal: some LCS ends with this character in both, so take it: dp[i][j] = dp[i-1][j-1] + 1 (diagonal + 1)\n• Different: they cannot both end the subsequence, so drop one: dp[i][j] = max(dp[i-1][j], dp[i][j-1]) (max of top and left)\n\nBase cases: row 0 and column 0 are 0, because an empty prefix shares nothing.\n\nEvery cell reads only the cells above, to the left and up-left, so filling row by row, left to right, always has them ready.',
      codeExample: `function longestCommonSubsequence(a, b) {
  const m = a.length, n = b.length;
  // dp[i][j] = LCS of a[0..i) and b[0..j)
  // Row 0 and column 0 stay 0 (empty prefix)
  const dp = Array.from({ length: m + 1 },
    () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        // Match: extend the diagonal
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        // Mismatch: drop the last char of a or of b
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[m][n];
}
// longestCommonSubsequence("ACE", "ABCE") → 3`,
    },
    {
      id: 'lcs-rebuild',
      title: 'Rebuilding the Subsequence',
      content:
        'The table stores lengths, but it also records how each length was reached. Walk back from dp[m][n]:\n• If a[i-1] == b[j-1], that character is in the LCS: record it and move diagonally\n• Otherwise move to the larger of top and left (either one on a tie)\n• Stop when i or j reaches 0, then reverse what you recorded\n\nThe walk takes O(m + n) steps, but it needs the full table, not just two rows.',
      codeExample: `function lcsString(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({ length: m + 1 },
    () => new Array(n + 1).fill(0));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i - 1] === b[j - 1]
        ? dp[i - 1][j - 1] + 1
        : Math.max(dp[i - 1][j], dp[i][j - 1]);
  // Walk back from the bottom-right corner
  const out = [];
  let i = m, j = n;
  while (i > 0 && j > 0) {
    if (a[i - 1] === b[j - 1]) {
      out.push(a[i - 1]); // part of the LCS
      i--; j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) i--; // top
    else j--;                                     // left
  }
  return out.reverse().join('');
}
// lcsString("ACE", "ABCE") → "ACE"`,
    },
    {
      id: 'lcs-space',
      title: 'Two Rows Are Enough',
      content:
        'For the length alone, row i reads only row i - 1 and itself. Keep two rows and swap them after each row.\n\nPut the shorter string along the columns and the space drops to O(min(m, n)), while time stays O(m × n).\n\nThe trade-off: with only two rows you cannot walk back to rebuild the subsequence.',
      codeExample: `function lcsLength(a, b) {
  if (b.length > a.length) [a, b] = [b, a]; // b is the shorter
  let prev = new Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    const cur = new Array(b.length + 1).fill(0);
    for (let j = 1; j <= b.length; j++) {
      cur[j] = a[i - 1] === b[j - 1]
        ? prev[j - 1] + 1                 // diagonal from last row
        : Math.max(prev[j], cur[j - 1]);  // top or left
    }
    prev = cur; // this row becomes the previous one
  }
  return prev[b.length];
}
// lcsLength("ABCBDAB", "BDCABA") → 4`,
    },
    {
      id: 'lcs-family',
      title: 'Same Table, Different Rule',
      content:
        'Keep the state "answer for two prefixes" and change only the cell rule and the base row and column:\n• Edit distance: fewest inserts, deletes and replaces. Match: diagonal. Else 1 + min(diagonal, top, left). Base: dp[i][0] = i, dp[0][j] = j\n• Longest common substring: match: diagonal + 1, mismatch: 0. Answer is the largest cell\n• Minimum deletions to make two strings equal: m + n - 2 × LCS\n• Shortest common supersequence: length m + n - LCS\n• Distinct subsequences (count): match: dp[i-1][j-1] + dp[i-1][j], else dp[i-1][j]\n• Interleaving string, wildcard and regular-expression matching: boolean cells over the same two indexes\n\nIn edit distance the three neighbors mean: diagonal = replace a[i-1] by b[j-1], top = delete a[i-1], left = insert b[j-1].',
      codeExample: `function minDistance(a, b) {
  const m = a.length, n = b.length;
  // dp[i][j] = fewest edits turning a[0..i) into b[0..j)
  // Base: dp[i][0] = i deletes, dp[0][j] = j inserts
  const dp = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i ? (j ? 0 : i) : j)));
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) dp[i][j] = dp[i - 1][j - 1];
      else dp[i][j] = 1 + Math.min(
        dp[i - 1][j - 1], // replace
        dp[i - 1][j],     // delete a[i - 1]
        dp[i][j - 1],     // insert b[j - 1]
      );
    }
  }
  return dp[m][n];
}
// minDistance("horse", "ros") → 3`,
    },
    {
      id: 'lcs-tips',
      title: 'Tips & Applications',
      content:
        'Recognizing it:\n• Two strings or arrays, where order matters but characters may be skipped\n• Longest shared part, fewest edits or deletions, or the number of ways one fits inside the other\n• A pattern with wildcards must match a whole string\n\nBefore coding, write down four things: what dp[i][j] means in words, the base row and column, the match and mismatch rules, and which cell holds the answer.\n\nCommon problems:\n• Longest Common Subsequence, Edit Distance\n• Longest Common Substring, Delete Operation for Two Strings\n• Distinct Subsequences, Shortest Common Supersequence\n• Interleaving String, Wildcard Matching, Regular Expression Matching\n• Longest Palindromic Subsequence (LCS of s and its reverse)\n\nTime: O(m × n)\nSpace: O(m × n), or O(min(m, n)) with two rows when only the number is needed',
    },
  ],
  flashcards: [
    { id: 'lcs-1', front: 'What does dp[i][j] mean in LCS?', back: 'The LCS length of the prefixes a[:i] and b[:j] (first i characters of a, first j of b).\n\nThe answer is dp[m][n].' },
    { id: 'lcs-2', front: 'LCS recurrence', back: 'a[i-1] == b[j-1]: dp[i-1][j-1] + 1\nelse: max(dp[i-1][j], dp[i][j-1])\n\nBase: row 0 and column 0 are 0.' },
    { id: 'lcs-3', front: 'Why is diagonal + 1 right on a match?', back: 'When the last characters are equal, some LCS ends with that character in both prefixes. Removing it leaves an LCS of the two shorter prefixes.' },
    { id: 'lcs-4', front: 'Why max(top, left) on a mismatch?', back: 'The two last characters cannot both end a common subsequence, so one is unused. Drop the last of a (top) or the last of b (left) and keep the better.' },
    { id: 'lcs-5', front: 'Subsequence vs substring', back: 'Subsequence: same order, characters may be skipped (LCS).\nSubstring: contiguous (longest common substring resets to 0 on a mismatch).' },
    { id: 'lcs-6', front: 'Rebuilding the LCS from the table', back: 'Start at dp[m][n]. Equal chars: record it and go diagonal. Otherwise move to the larger of top and left. Reverse at the end.\n\nNeeds the full table.' },
    { id: 'lcs-7', front: 'Two-row space optimization', back: 'Row i reads only row i-1 and itself. Two rows of length min(m, n) + 1 give O(min(m, n)) space.\n\nYou lose the ability to walk back for the actual subsequence.' },
    { id: 'lcs-8', front: 'Fill order of a two-string table', back: 'Row by row, left to right. Each cell needs top, left and top-left, which are all filled earlier.' },
    { id: 'lcs-9', front: 'Brute force vs the table', back: 'Brute force: check all 2^m subsequences of a against b, O(n × 2^m).\nTable: (m + 1)(n + 1) cells at O(1) each, O(m × n).' },
    { id: 'lcs-10', front: 'Edit distance: what does each neighbor mean?', back: 'Diagonal: replace a[i-1] with b[j-1] (free if equal)\nTop: delete a[i-1]\nLeft: insert b[j-1]' },
    { id: 'lcs-11', front: 'Edit distance base row and column', back: 'dp[i][0] = i (delete all i characters)\ndp[0][j] = j (insert all j characters)\n\nNot zeros, unlike LCS.' },
    { id: 'lcs-12', front: 'Reading the answer cell', back: 'LCS, edit distance, distinct subsequences, matching: dp[m][n].\n\nLongest common substring: the largest value anywhere in the table.' },
    { id: 'lcs-13', front: 'When is a table overkill?', back: 'Is s a subsequence of t? Two pointers, O(m + n).\n\nOne edit apart? Two pointers with one allowed skip, O(n).\n\nUse the table when every alignment must be compared.' },
    { id: 'lcs-14', front: 'Longest repeating subsequence', back: 'The longest subsequence that appears twice in s at different positions. Run LCS on s against itself, but count a match only when i != j, so no character pairs with itself.\n\nTime: O(n²)' },
    { id: 'lcs-15', front: 'Longest Increasing Subsequence as an LCS', back: 'Strictly increasing LIS of nums = LCS(nums, sorted distinct nums). O(n²); patience sorting does it in O(n log n).' },
    { id: 'lcs-16', front: 'LCS of three strings', back: '3-D table dp[i][j][k]. All three last chars equal: diagonal + 1. Else max of the three cells that drop one char.\n\nTime: O(m × n × p)' },
    { id: 'lcs-17', front: 'Longest Common Subsequence\n\nReturn the length of the longest sequence of characters that appears in both strings in the same order.', back: 'Match: diagonal + 1, else max(top, left).\n\nTime: O(m × n), Space: O(min(m, n)) with two rows' },
    { id: 'lcs-18', front: 'Edit Distance\n\nFind the fewest single-character inserts, deletes and replacements that turn one word into another.', back: 'dp[i][j] = edits turning a[:i] into b[:j]. Match: diagonal. Else 1 + min(diagonal, top, left).\n\nTime: O(m × n)' },
    { id: 'lcs-19', front: 'Distinct Subsequences\n\nCount the ways t appears as a subsequence of s, where different positions count separately.', back: 'dp[i][j] = ways t[:j] appears in s[:i].\nMatch: dp[i-1][j-1] + dp[i-1][j]\nElse: dp[i-1][j]\nBase: dp[i][0] = 1' },
    { id: 'lcs-20', front: 'Longest Common Substring\n\nFind the length of the longest contiguous string found in both inputs.', back: 'Match: diagonal + 1, mismatch: 0. Track the largest cell.\n\nTime: O(m × n), Space: O(n) with two rows' },
    { id: 'lcs-21', front: 'Minimum Deletions to Make Strings Equal\n\nDelete characters from either string until both are identical, with as few deletions as possible.', back: 'Keep the LCS and delete everything else:\nm + n - 2 × LCS(a, b)' },
    { id: 'lcs-22', front: 'Shortest Common Supersequence\n\nBuild the shortest string that has both inputs as subsequences.', back: 'Length: m + n - LCS. To build it, walk back through the LCS table: shared characters once, the others from their own string in order.' },
    { id: 'lcs-23', front: 'Wildcard Matching\n\nDecide whether a pattern with ? (any one char) and * (any run, even empty) matches the whole string.', back: 'dp[i][j] = p[:j] matches s[:i].\n? or equal: diagonal\n*: dp[i][j-1] (empty) or dp[i-1][j] (one more char)\nBase: dp[0][j] true while p[:j] is all *' },
    { id: 'lcs-24', front: 'Regular Expression Matching\n\nDecide whether a pattern with . (any char) and x* (zero or more of x) matches the whole string.', back: 'If p[j-1] is *: dp[i][j-2] (zero copies) or (x matches s[i-1] and dp[i-1][j]) (one more copy).\nElse: chars match and dp[i-1][j-1].' },
    { id: 'lcs-25', front: 'Interleaving String\n\nDecide whether s3 is s1 and s2 merged, keeping the order of characters within each.', back: 'dp[i][j] = s1[:i] and s2[:j] can form s3[:i+j].\nTrue if (dp[i-1][j] and s1[i-1] == s3[i+j-1]) or (dp[i][j-1] and s2[j-1] == s3[i+j-1]).\n\nO(m × n)' },
    { id: 'lcs-26', front: 'Longest Palindromic Subsequence\n\nFind the longest subsequence of a string that reads the same in both directions.', back: 'LCS(s, reversed s), O(n²). The Palindromes pattern solves it directly with an interval table over s[i..j].' },
    { id: 'lcs-27', front: 'Uncrossed Lines\n\nConnect equal numbers in two arrays with straight lines that never cross; maximize the number of lines.', back: 'Lines that do not cross keep the order on both sides, so the answer is the LCS of the two arrays.' },
    { id: 'lcs-28', front: 'Minimum ASCII Delete Sum\n\nMake two strings equal by deleting characters, minimizing the total character codes deleted.', back: 'Match: diagonal. Else min(top + code(a[i-1]), left + code(b[j-1])).\nBase row and column: running sums of codes.' },
    { id: 'lcs-29', front: 'One Edit Distance\n\nDecide whether two strings are exactly one insert, delete or replace apart.', back: 'No table needed. Lengths 2 or more apart: false. Walk both to the first mismatch, then compare the rest with one character skipped from the longer string (or replaced if the lengths match). No mismatch: true only if the lengths differ by 1.\n\nTime: O(n)' },
    { id: 'lcs-30', front: 'Hirschberg\'s algorithm', back: 'Rebuilds the LCS itself in linear space: split a in half, find where the best path crosses the middle row with two linear-space passes, then recurse on both halves. Time stays O(m × n).' },
  ],
  quizQuestions: [
    {
      id: 'lcs-q1',
      question: 'What is the LCS length of "ABCBDAB" and "BDCABA"?',
      options: ['3', '4', '5', '2'],
      correctAnswer: 1,
      explanation: '"BCBA" is one longest common subsequence (others are "BDAB" and "BCAB"). No common subsequence of length 5 exists.',
    },
    {
      id: 'lcs-q2',
      question: 'In the LCS table for "ACE" (rows) and "ABCE" (columns), what is dp[2][3], the LCS of "AC" and "ABC"?',
      options: ['1', '3', '0', '2'],
      correctAnswer: 3,
      explanation: 'C matches C, so dp[2][3] = dp[1][2] + 1 = 1 + 1 = 2. The common subsequence is "AC".',
    },
    {
      id: 'lcs-q3',
      question: 'In the LCS table, a[i-1] == b[j-1]. What is dp[i][j]?',
      options: [
        'max(dp[i-1][j], dp[i][j-1]) + 1',
        'dp[i-1][j] + dp[i][j-1]',
        'dp[i-1][j-1] + 1',
        'max(dp[i-1][j], dp[i][j-1])',
      ],
      correctAnswer: 2,
      explanation: 'Equal last characters can end the common subsequence together, so take the diagonal (both prefixes one shorter) and add 1.',
    },
    {
      id: 'lcs-q4',
      question: 'Why is max(top, left) + 1 wrong when the last characters match?',
      options: [
        'It can use one character twice',
        'It reads cells that are not filled yet',
        'It ignores the base row and column',
        'It only fails when the strings have equal length',
      ],
      correctAnswer: 0,
      explanation: 'For "ABB" and "B", the top cell dp[2][1] = 1 already used the only B of the second string. Adding 1 gives 2, but the LCS is 1. The diagonal excludes both matched characters.',
    },
    {
      id: 'lcs-q5',
      question: 'What is the time complexity of the LCS table for strings of lengths m and n?',
      options: ['O(m + n)', 'O(m × n)', 'O((m + n) log n)', 'O(2^m × n)'],
      correctAnswer: 1,
      explanation: 'There are (m + 1)(n + 1) cells and each is computed in O(1) from three neighbors.',
    },
    {
      id: 'lcs-q6',
      question: 'You only need the LCS length. With the two-row trick, how much extra space is needed?',
      options: ['O(m × n)', 'O(m + n)', 'O(1)', 'O(min(m, n))'],
      correctAnswer: 3,
      explanation: 'Each row reads only the row above, so two rows suffice. Make the shorter string the columns to get O(min(m, n)).',
    },
    {
      id: 'lcs-q7',
      question: 'What is the edit distance between "horse" and "ros"?',
      options: ['3', '2', '4', '5'],
      correctAnswer: 0,
      explanation: 'Replace h with r (rorse), delete r (rose), delete e (ros). Three edits, and no two edits suffice.',
    },
    {
      id: 'lcs-q8',
      question: 'In edit distance, what is dp[i][0], turning a[:i] into the empty string?',
      options: ['0', '1', 'i', 'Infinity'],
      correctAnswer: 2,
      explanation: 'Every one of the i characters must be deleted. Using 0 here, as in LCS, lets characters of a disappear for free, so answers come out too small.',
    },
    {
      id: 'lcs-q9',
      question: 'In edit distance, reaching dp[i][j] from the left cell dp[i][j-1] stands for which edit?',
      options: ['Replacing a[i-1] with b[j-1]', 'Inserting b[j-1]', 'Deleting a[i-1]', 'Keeping a matching character'],
      correctAnswer: 1,
      explanation: 'dp[i][j-1] already turned a[:i] into b[:j-1]. Appending b[j-1] finishes b[:j], which is an insert.',
    },
    {
      id: 'lcs-q10',
      question: 'Longest common substring (contiguous) of "abcde" and "abfcde": what is its length?',
      options: ['5', '2', '4', '3'],
      correctAnswer: 3,
      explanation: '"cde" is shared as a block. The LCS is 5 ("abcde"), but the f breaks "ab" from "cde" in the second string, so no contiguous block longer than 3 exists.',
    },
    {
      id: 'lcs-q11',
      question: 'In the longest common substring table, what does a cell get when the two characters differ?',
      options: ['max(top, left)', 'The diagonal value', '0', 'The diagonal value minus 1'],
      correctAnswer: 2,
      explanation: 'A cell means "longest common block ending exactly here". A mismatch ends every block, so it resets to 0 and the answer is the largest cell anywhere.',
    },
    {
      id: 'lcs-q12',
      question: '"sea" and "eat": how many deletions in total make them identical?',
      options: ['2', '1', '3', '4'],
      correctAnswer: 0,
      explanation: 'LCS is "ea" (length 2). Deletions = 3 + 3 - 2 × 2 = 2: delete s from "sea" and t from "eat".',
    },
    {
      id: 'lcs-q13',
      question: 'What is the length of the shortest common supersequence of "abac" and "cab"?',
      options: ['7', '4', '5', '6'],
      correctAnswer: 2,
      explanation: 'LCS is "ab" (length 2), so the length is 4 + 3 - 2 = 5, for example "cabac".',
    },
    {
      id: 'lcs-q14',
      question: 'How many times does "rabbit" appear as a subsequence of "rabbbit"?',
      options: ['3', '1', '2', '6'],
      correctAnswer: 0,
      explanation: 'Choose which two of the three b\'s to keep: 3 ways. The distinct subsequences table gives dp[7][6] = 3.',
    },
    {
      id: 'lcs-q15',
      question: 'Distinct Subsequences counts ways t[:j] appears in s[:i]. What should dp[i][0] be?',
      options: ['0', 'i', 'j', '1'],
      correctAnswer: 3,
      explanation: 'The empty string appears exactly once in any prefix: choose nothing. With 0 here every count would stay 0.',
    },
    {
      id: 'lcs-q16',
      question: 'Wildcard matching, and p[j-1] is "*". Which cells can make dp[i][j] true?',
      options: [
        'dp[i-1][j-1] only',
        'dp[i][j-1] or dp[i-1][j]',
        'dp[i][j-2] or dp[i-1][j]',
        'dp[i-1][j] only',
      ],
      correctAnswer: 1,
      explanation: 'The star matches nothing (drop it: dp[i][j-1]) or swallows s[i-1] and stays available (dp[i-1][j]). dp[i][j-2] is the regular-expression rule, where * belongs to the previous character.',
    },
    {
      id: 'lcs-q17',
      question: 'Uncrossed Lines joins equal numbers in two arrays with straight lines that may not cross, maximizing the number of lines. Which problem is it in disguise?',
      options: [
        'Longest increasing subsequence',
        'Longest common substring',
        'Edit distance',
        'Longest common subsequence',
      ],
      correctAnswer: 3,
      explanation: 'Lines that do not cross pair up equal values in the same order in both arrays, which is a common subsequence. The paired values need not be adjacent, so it is not a substring problem.',
    },
    {
      id: 'lcs-q18',
      question: 'Walking back through the LCS table, a[i-1] != b[j-1] and dp[i-1][j] > dp[i][j-1]. Where do you go?',
      options: ['Up, to dp[i-1][j]', 'Left, to dp[i][j-1]', 'Diagonally, to dp[i-1][j-1]', 'Stop: the walk is finished'],
      correctAnswer: 0,
      explanation: 'The value came from the larger neighbor, the top. Moving diagonally on a mismatch would skip a character that may belong to the answer.',
    },
    {
      id: 'lcs-q19',
      question: 'Which of these needs a two-index table rather than two pointers?',
      options: [
        'Is s a subsequence of t?',
        'Merge two sorted arrays',
        'Edit distance between two words',
        'Are two strings one edit apart?',
      ],
      correctAnswer: 2,
      explanation: 'Edit distance must compare every alignment of the two words. The other three can commit greedily at each step, so a single pass with two pointers is enough.',
    },
    {
      id: 'lcs-q20',
      question: 'In Interleaving String, what does dp[i][j] mean?',
      options: [
        'The LCS length of s1[:i] and s2[:j]',
        'Whether s1[:i] and s2[:j] can form s3[:i+j]',
        'The number of ways to form s3[:i+j]',
        'Whether s1[:i] + s2[:j] equals s3[:i+j]',
      ],
      correctAnswer: 1,
      explanation: 'The last character of s3[:i+j] comes from s1 (check dp[i-1][j]) or from s2 (check dp[i][j-1]). The answer is dp[m][n] with i + j covering all of s3.',
    },
  ],
};

export default category;
