import { Category } from '../../types';

const category: Category = {
  id: 'palindromes-dp',
  name: 'Palindromes',
  slug: 'palindromes-dp',
  description: 'Expand around centers or fill an interval table to find palindromic substrings and subsequences.',
  icon: 'repeat-outline',
  color: '#E056FD',
  colorDark: '#C945E4',
  premium: true,
  learnContent: [
    {
      id: 'pal-intro',
      title: 'Checking a Palindrome',
      content:
        'A palindrome reads the same in both directions. Two facts drive every technique in this pattern:\n• It is symmetric around its center, which is a letter (odd length) or a gap between two letters (even length)\n• Remove its two end letters and the inside is still a palindrome\n\nChecking one string is the two-pointer walk from the Two Pointers pattern: start at both ends and move inward while the letters match. O(n) time, O(1) space.\n\nA common twist allows one deletion. At the first mismatch, delete the left letter or the right one, and check the rest of the range both ways. Guessing one side from the next letter is wrong: "abbab" becomes "abba" only by deleting the last b.',
      codeExample: `function isPal(s, l, r) {
  // Walk inward while the two ends match
  while (l < r) {
    if (s[l] !== s[r]) return false;
    l++; r--;
  }
  return true;
}

function validAfterOneDeletion(s) {
  let l = 0, r = s.length - 1;
  while (l < r) {
    if (s[l] !== s[r]) {
      // Delete s[l] or s[r]: try both, never guess
      return isPal(s, l + 1, r) || isPal(s, l, r - 1);
    }
    l++; r--;
  }
  return true;
}
// validAfterOneDeletion("abca") → true (delete b or c)
// validAfterOneDeletion("abc")  → false`,
    },
    {
      id: 'pal-expand',
      title: 'Expand Around Center',
      content:
        'Every palindrome has a center, and a string of length n has 2n - 1 of them: n letters and n - 1 gaps.\n\nFrom each center, move l left and r right while s[l] == s[r]. Each step that matches gives a palindrome two letters longer. At the first mismatch or the string edge, stop: a longer palindrome with this center would need that pair to match.\n\n• Longest palindromic substring: keep the widest window\n• Time: O(n²) in the worst case ("aaaa..."), Space: O(1)\n\nTrying only letter centers misses even palindromes such as "abba".',
      codeExample: `function longestPalindrome(s) {
  let start = 0, best = 0;
  // Grow s[l..r] while both ends match
  const expand = (l, r) => {
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      l--; r++;
    }
    return [l + 1, r - l - 1]; // start and length
  };
  for (let i = 0; i < s.length; i++) {
    // Odd center (letter i), then even center (gap i|i+1)
    for (const [lo, len] of [expand(i, i), expand(i, i + 1)]) {
      if (len > best) { start = lo; best = len; }
    }
  }
  return s.slice(start, start + best);
}
// longestPalindrome("abacca") → "acca"`,
    },
    {
      id: 'pal-count',
      title: 'Counting Palindromic Substrings',
      content:
        'The same expansion counts palindromes. Every successful step at a center is a different palindromic substring, because it has a different center or a different length.\n\nSo the count is the total number of matching steps over all 2n - 1 centers. No table, O(1) space, O(n²) time.\n\nOne loop can walk all centers: center c covers letter c / 2 when c is even and the gap after letter (c - 1) / 2 when c is odd.',
      codeExample: `function countSubstrings(s) {
  let count = 0;
  // 2n - 1 centers: even c = letter, odd c = gap
  for (let c = 0; c < 2 * s.length - 1; c++) {
    let l = Math.floor(c / 2);
    let r = l + (c % 2);
    // Each matching step is one more palindrome
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      count++;
      l--; r++;
    }
  }
  return count;
}
// countSubstrings("aaa") → 6  (a, a, a, aa, aa, aaa)
// countSubstrings("abc") → 3`,
    },
    {
      id: 'pal-table',
      title: 'The Interval Table',
      content:
        'When later steps ask "is s[i..j] a palindrome?" over and over, precompute the answer for every range:\n• pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i+1][j-1])\n\nThe inside range is shorter, so fill by increasing length, or with i going from n - 1 down to 0. That costs O(n²) time and space, and every later check is O(1).\n\nUses:\n• Palindrome partitioning: backtracking tries every end for the next piece, checking pal[start][end] in O(1)\n• Fewest cuts: cuts[j] is the fewest cuts for s[0..j]. If s[0..j] is a palindrome it is 0, else the best cuts[i - 1] + 1 over i with pal[i][j]',
      codeExample: `function minCut(s) {
  const n = s.length;
  if (n === 0) return 0;
  // i goes down, so pal[i + 1][j - 1] is ready
  const pal = Array.from({ length: n },
    () => new Array(n).fill(false));
  for (let i = n - 1; i >= 0; i--)
    for (let j = i; j < n; j++)
      pal[i][j] = s[i] === s[j] && (j - i < 2 || pal[i + 1][j - 1]);
  // cuts[j] = fewest cuts so s[0..j] splits into palindromes
  const cuts = new Array(n).fill(0);
  for (let j = 0; j < n; j++) {
    if (pal[0][j]) continue;      // one piece, no cut
    cuts[j] = j;                  // every letter alone
    for (let i = 1; i <= j; i++)  // last piece is s[i..j]
      if (pal[i][j]) cuts[j] = Math.min(cuts[j], cuts[i - 1] + 1);
  }
  return cuts[n - 1];
}
// minCut("aab") → 1  ("aa" | "b")`,
    },
    {
      id: 'pal-subseq',
      title: 'Palindromic Subsequences',
      content:
        'A subsequence may skip letters, so centers no longer work. Use an interval DP instead:\n• dp[i][j] = longest palindromic subsequence inside s[i..j]\n• Ends equal: dp[i][j] = dp[i+1][j-1] + 2 (wrap the ends around the inside)\n• Ends differ: dp[i][j] = max(dp[i+1][j], dp[i][j-1]) (one end is unused)\n• Base: dp[i][i] = 1\n\nFill with i going down so the rows below are ready. O(n²) time and space.\n\nThe same value is the LCS of s and reversed s (see the Longest Common Subsequence pattern). The fewest deletions that leave a palindrome is n - LPS.',
      codeExample: `function longestPalindromeSubseq(s) {
  const n = s.length;
  if (n === 0) return 0;
  // dp[i][j] = longest palindromic subsequence in s[i..j]
  const dp = Array.from({ length: n },
    () => new Array(n).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    dp[i][i] = 1; // a single letter
    for (let j = i + 1; j < n; j++) {
      if (s[i] === s[j]) {
        dp[i][j] = dp[i + 1][j - 1] + 2; // wrap both ends
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j - 1]);
      }
    }
  }
  return dp[0][n - 1];
}
// longestPalindromeSubseq("bbbab") → 4  ("bbbb")`,
    },
    {
      id: 'pal-tips',
      title: 'Tips & Applications',
      content:
        'Pick the tool by what the question asks:\n• One string, yes or no: two pointers, O(n)\n• Longest or count of palindromic substrings: expand around 2n - 1 centers, O(n²) time, O(1) space\n• Many range checks (partitioning, fewest cuts): interval table, O(n²) time and space\n• Subsequence (letters may be skipped): interval DP with max on a mismatch, O(n²)\n• Rearranging letters: a palindrome exists if at most one letter has an odd count, O(n)\n\nCommon problems:\n• Valid Palindrome, Valid Palindrome II, Palindrome Linked List\n• Longest Palindromic Substring, Palindromic Substrings\n• Palindrome Partitioning I and II\n• Longest Palindromic Subsequence\n• Palindrome Permutation, Palindrome Pairs, Shortest Palindrome\n\nManacher\'s algorithm finds the longest palindrome around every center in O(n). It is an advanced option; O(n²) expansion is almost always enough.',
    },
  ],
  flashcards: [
    { id: 'pal-1', front: 'Two facts every palindrome satisfies', back: 'It is symmetric around its center (a letter or a gap).\n\nRemoving its two end letters leaves a palindrome.' },
    { id: 'pal-2', front: 'How many centers does a string of length n have?', back: '2n - 1: n letters (odd lengths) and n - 1 gaps between letters (even lengths).' },
    { id: 'pal-3', front: 'Expand around center: when do you stop?', back: 'At the first mismatch or the edge of the string. Any longer palindrome with the same center would need that pair to match.' },
    { id: 'pal-4', front: 'Cost of expand around center', back: 'Time: O(n²) in the worst case, e.g. "aaaa...".\nSpace: O(1).' },
    { id: 'pal-5', front: 'Interval table rule for pal[i][j]', back: 'pal[i][j] = s[i] == s[j] and (j - i < 2 or pal[i+1][j-1])\n\nRanges of length 1 and 2 only need the end letters to match.' },
    { id: 'pal-6', front: 'Fill order for the interval table', back: 'pal[i][j] reads pal[i+1][j-1], a shorter range. Fill by increasing length, or loop i from n - 1 down to 0 with j going up.' },
    { id: 'pal-7', front: 'Center expansion vs interval table', back: 'Expansion: O(1) space, ideal for the longest or the count.\nTable: O(n²) space, but any "is s[i..j] a palindrome?" in O(1). Needed for partitioning and fewest cuts.' },
    { id: 'pal-8', front: 'When can letters be rearranged into a palindrome?', back: 'When at most one letter has an odd count. That letter, if any, goes in the middle.' },
    { id: 'pal-9', front: 'Counting palindromes with expansion', back: 'Every matching step at a center is a new palindromic substring. Sum the steps over all 2n - 1 centers.' },
    { id: 'pal-10', front: 'Interval DP rule for palindromic subsequences', back: 'Ends equal: dp[i+1][j-1] + 2\nElse: max(dp[i+1][j], dp[i][j-1])\nBase: dp[i][i] = 1' },
    { id: 'pal-11', front: 'Palindromic subsequence via LCS', back: 'LPS(s) = LCS(s, reversed s). This works for subsequences only, not for substrings.' },
    { id: 'pal-12', front: 'Fewest deletions that leave a palindrome', back: 'n - LPS(s): keep the longest palindromic subsequence and delete everything else.' },
    { id: 'pal-13', front: 'Manacher\'s algorithm', back: 'Finds the longest palindrome around every center in O(n) by reusing mirror information inside the rightmost palindrome found so far.\n\nAdvanced; O(n²) expansion is usually enough.' },
    { id: 'pal-14', front: 'Why "longest common substring with the reverse" fails', back: 'A block shared with the reversed string need not be a palindrome in place. For "abacdfgdcaba" it can return "abacd", which is not a palindrome.' },
    { id: 'pal-15', front: 'Substring vs subsequence palindromes', back: 'Substring: contiguous. Expand around centers or use the pal table.\nSubsequence: letters may be skipped. Interval DP with max on a mismatch.' },
    { id: 'pal-16', front: 'Palindrome Partitioning III\n\nChange the fewest letters so that a string can be cut into exactly k palindromic pieces.', back: 'cost[i][j] = cost[i+1][j-1] + (s[i] != s[j]): the changes that make s[i..j] a palindrome. Then best[1][j] = cost[0][j] and best[p][j] = min over i of best[p-1][i-1] + cost[i][j].\n\nTime: O(k × n²), Space: O(n²)' },
    { id: 'pal-17', front: 'Valid Palindrome II\n\nDecide whether a string can become a palindrome by deleting at most one character.', back: 'Two pointers. At the first mismatch, try both: s[l+1..r] or s[l..r-1] must be a palindrome.\n\nTime: O(n), Space: O(1)' },
    { id: 'pal-18', front: 'Longest Palindromic Substring\n\nReturn the longest contiguous palindrome in a string.', back: 'Expand around all 2n - 1 centers and keep the widest window.\n\nTime: O(n²), Space: O(1)' },
    { id: 'pal-19', front: 'Palindromic Substrings\n\nCount the substrings that are palindromes, counting each position separately.', back: 'Expand around each center; every matching step adds 1.\n\nTime: O(n²), Space: O(1)' },
    { id: 'pal-20', front: 'Palindrome Partitioning\n\nList every way to cut a string into pieces that are all palindromes.', back: 'Build pal[i][j], then backtrack from start, trying every end with pal[start][end].\n\nTime: O(n × 2^n) in the worst case' },
    { id: 'pal-21', front: 'Palindrome Partitioning II\n\nFind the fewest cuts so that every piece is a palindrome.', back: 'cuts[j] = 0 if s[0..j] is a palindrome, else min(cuts[i-1] + 1) over i with pal[i][j].\n\nTime: O(n²), Space: O(n²)' },
    { id: 'pal-22', front: 'Longest Palindromic Subsequence\n\nFind the length of the longest subsequence that reads the same in both directions.', back: 'Interval DP over s[i..j], filled with i going down.\n\nTime: O(n²), Space: O(n²), or O(n) keeping two rows' },
    { id: 'pal-23', front: 'Palindrome Permutation\n\nDecide whether the letters of a string can be rearranged into a palindrome.', back: 'Count the letters. At most one odd count.\n\nTime: O(n), Space: O(alphabet)' },
    { id: 'pal-24', front: 'Fewest Insertions to Make a Palindrome\n\nInsert the fewest letters anywhere in a string so that it reads the same both ways.', back: 'ins[i][j] = ins[i+1][j-1] if the ends match, else 1 + min(ins[i+1][j], ins[i][j-1]). The result equals n - LPS(s).\n\nTime: O(n²), Space: O(n²), or O(n) with two rows' },
    { id: 'pal-25', front: 'Palindrome Pairs\n\nFind every ordered pair of different words whose concatenation is a palindrome.', back: 'Map word → index. For each split w = left + right: if right is a palindrome, look up reversed left; if left is a palindrome, look up reversed right.\n\nTime: O(n × L²)' },
    { id: 'pal-26', front: 'Shortest Palindrome\n\nAdd the fewest characters in front of a string to make it a palindrome.', back: 'Find the longest palindromic prefix (KMP failure function of s + "#" + reversed s), then prepend the reverse of the rest.\n\nTime: O(n)' },
    { id: 'pal-27', front: 'Fewest Adjacent Swaps to a Palindrome\n\nCount the fewest swaps of neighboring letters that turn a string into a palindrome.', back: 'First check at most one odd count. Then fix pairs from the outside in, bubbling the nearest matching letter to the right end. A letter with no partner moves toward the middle.\n\nTime: O(n²)' },
    { id: 'pal-28', front: 'Longest Palindrome From Letters\n\nUsing the letters of a string in any order, how long can a palindrome be?', back: 'For each count c add c - c % 2 (the pairs), then add 1 if any count is odd (a middle letter).\n\nTime: O(n)' },
    { id: 'pal-29', front: 'Palindrome Number\n\nDecide whether an integer reads the same both ways without turning it into a string.', back: 'Negative, or ending in 0 but not 0 → false. Reverse the last half of the digits and compare with the first half.\n\nTime: O(digits)' },
    { id: 'pal-30', front: 'Longest Palindromic Prefix\n\nReturn the length of the longest prefix of a string that is a palindrome.', back: 'It is the longest prefix of s that equals a suffix of reversed s: the last KMP failure value of s + "#" + reversed s.\n\nTime: O(n). Checking prefixes from longest down is O(n²).' },
  ],
  quizQuestions: [
    {
      id: 'pal-q1',
      question: 'How many centers does expand around center try for a string of length n?',
      options: ['n', '2n - 1', 'n / 2', 'n²'],
      correctAnswer: 1,
      explanation: 'Each of the n letters is the center of the odd-length palindromes, and each of the n - 1 gaps is the center of the even-length ones.',
    },
    {
      id: 'pal-q2',
      question: 'A solution expands only around single letters. Which input does it get wrong?',
      options: ['"aba"', '"racecar"', '"abba"', '"a"'],
      correctAnswer: 2,
      explanation: '"abba" has even length, so its center is the gap between the two b\'s. Letter centers alone find only single letters, length 1.',
    },
    {
      id: 'pal-q3',
      question: 'Time and extra space of expand around center for the longest palindromic substring?',
      options: ['O(n²) time, O(1) space', 'O(n) time, O(1) space', 'O(n²) time, O(n²) space', 'O(n³) time, O(1) space'],
      correctAnswer: 0,
      explanation: '2n - 1 centers, each expanding up to O(n) steps, with only a few index variables. The interval table also takes O(n²) time but needs O(n²) space.',
    },
    {
      id: 'pal-q4',
      question: 'How many palindromic substrings does "aaa" have, counting each position separately?',
      options: ['3', '4', '7', '6'],
      correctAnswer: 3,
      explanation: 'Three single letters, two "aa" and one "aaa". The middle letter center expands twice (a, aaa), each gap center once (aa).',
    },
    {
      id: 'pal-q5',
      question: 'What is the longest palindromic substring of "abacca"?',
      options: ['"aba"', '"acca"', '"abacca"', '"cc"'],
      correctAnswer: 1,
      explanation: 'The gap between the two c\'s expands to "cc", then "acca", then stops because the next step would run past the end of the string. "aba" is only length 3.',
    },
    {
      id: 'pal-q6',
      question: 'Which rule fills the interval table pal[i][j]?',
      options: [
        's[i] == s[j] and (j - i < 2 or pal[i+1][j-1])',
        's[i] == s[j] and (j - i < 2 or pal[i][j-1])',
        's[i] == s[j] or (j - i < 2 and pal[i+1][j-1])',
        'j - i < 2 or (pal[i+1][j] and pal[i][j-1])',
      ],
      correctAnswer: 0,
      explanation: 'A range is a palindrome when its end letters match and its inside is a palindrome. Ranges of length 1 or 2 have an empty or single-letter inside.',
    },
    {
      id: 'pal-q7',
      question: 'In which order can you fill pal[i][j] so every cell it reads is ready?',
      options: [
        'i from 0 up, j from n - 1 down to i',
        'i from 0 up to n - 1, j from i up to n - 1',
        'i from n - 1 down to 0, j from i up to n - 1',
        'Any order, since each cell reads only its own letters',
      ],
      correctAnswer: 2,
      explanation: 'pal[i][j] reads pal[i+1][j-1], which is in row i + 1. Going down from i = n - 1 fills that row first. Filling by increasing length also works.',
    },
    {
      id: 'pal-q8',
      question: 'What is the length of the longest palindromic subsequence of "bbbab"?',
      options: ['3', '4', '5', '2'],
      correctAnswer: 1,
      explanation: 'Skip the a and keep "bbbb". The whole string is not a palindrome, so 5 is impossible.',
    },
    {
      id: 'pal-q9',
      question: 'The longest palindromic subsequence of s always equals which of these?',
      options: [
        'The longest common substring of s and reversed s',
        'n minus the number of distinct letters',
        'The longest palindromic substring of s',
        'The LCS of s and reversed s',
      ],
      correctAnswer: 3,
      explanation: 'A palindromic subsequence of s is also a subsequence of reversed s, and the LCS length is always reached by some palindrome, so the two values are equal. The substring version of this trick fails.',
    },
    {
      id: 'pal-q10',
      question: 'Which string can be rearranged into a palindrome?',
      options: ['"aabbcd"', '"abc"', '"aabbc"', '"aabcd"'],
      correctAnswer: 2,
      explanation: 'Only c has an odd count in "aabbc", so "abcba" works. The others have two or three letters with odd counts.',
    },
    {
      id: 'pal-q11',
      question: 'Can "abca" become a palindrome by deleting at most one character?',
      options: [
        'No, it needs two deletions',
        'Yes, delete the b or the c',
        'Yes, but only by deleting the first a',
        'No, because its length is even',
      ],
      correctAnswer: 1,
      explanation: 'The ends match, then b and c differ. Deleting b leaves "aca" and deleting c leaves "aba", both palindromes.',
    },
    {
      id: 'pal-q12',
      question: 'In the one-deletion check, what must happen at the first mismatch s[l] != s[r]?',
      options: [
        'Skip s[l] and keep going',
        'Return false right away',
        'Skip whichever side matches the next letter',
        'Check both s[l+1..r] and s[l..r-1]',
      ],
      correctAnswer: 3,
      explanation: 'Looking only at the next letter can choose the wrong side: in "abbab", s[1] matches s[4], but skipping the a fails while deleting the last b gives "abba".',
    },
    {
      id: 'pal-q13',
      question: 'What is the fewest number of cuts for "aab" so that every piece is a palindrome?',
      options: ['1', '0', '2', '3'],
      correctAnswer: 0,
      explanation: '"aa" | "b" needs one cut. "aab" itself is not a palindrome, so 0 is impossible.',
    },
    {
      id: 'pal-q14',
      question: 'How many ways are there to cut "aab" into palindromic pieces?',
      options: ['1', '3', '2', '4'],
      correctAnswer: 2,
      explanation: '["a", "a", "b"] and ["aa", "b"]. "ab" and "aab" are not palindromes, so no other cut works.',
    },
    {
      id: 'pal-q15',
      question: 'Why build the O(n²) table for palindrome partitioning instead of checking each piece with two pointers?',
      options: [
        'The search checks the same ranges many times',
        'Two pointers cannot check even-length pieces',
        'The table lists the partitions by itself',
        'Backtracking cannot stop without the table',
      ],
      correctAnswer: 0,
      explanation: 'Different branches of the search ask about the same substring again and again. The table answers each question in O(1) instead of O(n).',
    },
    {
      id: 'pal-q16',
      question: 'What does Manacher\'s algorithm improve?',
      options: [
        'Palindrome partitioning in O(n log n)',
        'Longest palindromic subsequence in O(n)',
        'Space of the interval table down to O(n)',
        'Longest palindromic substring in O(n)',
      ],
      correctAnswer: 3,
      explanation: 'It finds the longest palindrome around every center in linear time by reusing mirror information. Subsequence problems still need the O(n²) DP.',
    },
    {
      id: 'pal-q17',
      question: 'Longest palindromic subsequence, and s[i] != s[j]. What is dp[i][j]?',
      options: ['dp[i+1][j-1] + 1', 'min(dp[i+1][j], dp[i][j-1])', 'max(dp[i+1][j], dp[i][j-1])', 'dp[i+1][j] + dp[i][j-1]'],
      correctAnswer: 2,
      explanation: 'The two ends cannot both be used, so drop one of them and keep the better answer. Adding the two neighbors would count the shared inside twice.',
    },
    {
      id: 'pal-q18',
      question: 'What is the fewest number of letters to delete from "character" so that the rest reads the same both ways?',
      options: ['5', '4', '3', '6'],
      correctAnswer: 1,
      explanation: 'The longest palindromic subsequence is "carac", length 5. Keep it and delete the other 9 - 5 = 4 letters: h, t, e and the last r.',
    },
    {
      id: 'pal-q19',
      question: 'Which problem needs the interval DP with max(dp[i+1][j], dp[i][j-1]) rather than center expansion?',
      options: [
        'Longest palindromic subsequence',
        'Longest palindromic substring',
        'Count palindromic substrings',
        'Valid palindrome',
      ],
      correctAnswer: 0,
      explanation: 'Subsequences may skip letters, so a palindrome need not be contiguous around one center. The other three deal with contiguous ranges.',
    },
    {
      id: 'pal-q20',
      question: 'Palindrome Pairs: a word splits as left + right and right is a palindrome. Which word must exist to come right after it?',
      options: ['reverse(right)', 'left itself', 'right + left', 'reverse(left)'],
      correctAnswer: 3,
      explanation: 'word + reverse(left) = left + right + reverse(left), which is a palindrome because right is one and the outer parts mirror each other.',
    },
  ],
};

export default category;
