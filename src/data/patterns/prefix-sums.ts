import { Category } from '../../types';

const category: Category = {
  id: 'prefix-sums',
  name: 'Prefix Sums',
  slug: 'prefix-sums',
  description: 'Precompute running totals so any range sum is a single subtraction.',
  icon: 'stats-chart-outline',
  color: '#E67E22',
  colorDark: '#CF6D17',
  premium: true,
  learnContent: [
    {
      id: 'pfx-intro',
      title: 'What are Prefix Sums?',
      content:
        'A prefix sum array stores running totals: prefix[i] is the sum of the first i elements. So prefix[0] = 0 and prefix[i + 1] = prefix[i] + nums[i].\n\nAny range sum is then the difference of two running totals:\nsum(nums[l..r]) = prefix[r + 1] - prefix[l]\n\nBuilding the array is O(n). After that each range sum is O(1) instead of O(n) for adding the range up again. With q queries that is O(n + q) instead of O(n × q).',
    },
    {
      id: 'pfx-when',
      title: 'When to Use',
      content:
        'Use prefix sums when:\n• Many range-sum or range-count queries hit an array that does not change\n• You must count or find subarrays whose sum equals k or is divisible by k, and values can be negative\n• Every index needs the total to its left and to its right\n• Many updates each add a value to a whole range (difference array)\n• A grid needs many rectangle sums (2-D prefix sums)\n\nIf values change between queries, a prefix array must be rebuilt in O(n) after each change. Use a Fenwick tree or a Segment Tree instead.',
    },
    {
      id: 'pfx-range',
      title: 'Range Sum Queries',
      content:
        'Give the prefix array one extra slot at the front. Because prefix[0] = 0, a range that starts at index 0 needs no special case: sum(0..r) = prefix[r + 1] - prefix[0].\n\nThe convention to remember: prefix[i] covers nums[0..i-1], the first i elements. The range l..r, both ends included, is prefix[r + 1] - prefix[l]. Most off-by-one bugs come from mixing this up with an inclusive prefix.',
      codeExample: `function buildPrefix(nums) {
  // prefix[i] = sum of the first i elements
  const prefix = new Array(nums.length + 1).fill(0);
  for (let i = 0; i < nums.length; i++) {
    prefix[i + 1] = prefix[i] + nums[i];
  }
  return prefix;
}

function rangeSum(prefix, l, r) {
  // Sum of nums[l..r], both ends included
  return prefix[r + 1] - prefix[l];
}
// nums = [3, -2, 5, 1, -4, 6]
// prefix = [0, 3, 1, 6, 7, 3, 9]
// rangeSum(prefix, 1, 3) → 7 - 3 = 4`,
    },
    {
      id: 'pfx-hash',
      title: 'Prefix Sums + Hash Map',
      content:
        'The subarray nums[j..i] sums to k exactly when prefix[i + 1] - prefix[j] = k, that is, when an earlier prefix equals current - k.\n\nSo scan once with a running sum and a map from each prefix value to how many times it has appeared. At each index, add count[current - k] to the answer, then record current. Start the map with {0: 1} for the empty prefix, so subarrays that begin at index 0 are counted.\n\nThis works with negative numbers, where a sliding window fails: with negatives, a longer window can have a smaller sum, so there is no rule for when to shrink.',
      codeExample: `function subarraySum(nums, k) {
  const count = new Map([[0, 1]]); // Empty prefix, seen once
  let current = 0, total = 0;
  for (const x of nums) {
    current += x; // Prefix sum through this element
    // Each earlier prefix equal to current - k starts a match
    total += count.get(current - k) || 0;
    count.set(current, (count.get(current) || 0) + 1);
  }
  return total;
}
// subarraySum([1, 2, 3], 3)     → 2 ([1, 2] and [3])
// subarraySum([1, -1, 1, 1], 1) → 5`,
    },
    {
      id: 'pfx-diff',
      title: 'Difference Arrays',
      content:
        'Prefix sums also work in reverse. To add v to every element of l..r, many times over, record only the edges: diff[l] += v and diff[r + 1] -= v. After all updates, one prefix-sum pass over diff carries each +v forward until its -v cancels it.\n\nEach update is O(1) instead of O(r - l + 1), so u updates on n slots cost O(n + u).\n\nCar Pooling is this pattern: p passengers get in at start (+p) and out at end (-p), and the running sum is the load at each point. They leave at end, so the -p goes at end, not end + 1.',
      codeExample: `function carPooling(trips, capacity) {
  const last = Math.max(0, ...trips.map((t) => t[2]));
  const diff = new Array(last + 1).fill(0);
  for (const [p, start, end] of trips) {
    diff[start] += p; // p people get in at start
    diff[end] -= p;   // and get out at end
  }
  let load = 0;
  for (const change of diff) {
    load += change; // Running sum = people in the car
    if (load > capacity) return false;
  }
  return true;
}
// carPooling([[2, 1, 5], [3, 3, 7]], 4) → false
// carPooling([[2, 1, 5], [3, 5, 7]], 4) → true`,
    },
    {
      id: 'pfx-tips',
      title: 'Tips & Applications',
      content:
        'Where it shows up:\n• Range counts: vowels or books in s[l..r] (sum 1s and 0s)\n• Pivot index: left sum = prefix, right sum = total - prefix - nums[i]\n• Subarray sum equals k, divisible by k: map of earlier prefixes or remainders\n• Longest subarray with sum k: map each prefix to its first index\n• Prefix XOR: XOR(l..r) = px[r + 1] ^ px[l]\n• Product of Array Except Self: prefix and suffix products\n• 2-D grids: with P[r][c] = sum of the cells above and left of (r, c), a region is P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]\n\nIn JavaScript, x % k is negative for negative x. Use ((x % k) + k) % k.\n\nTime: O(n) to build, O(1) per query\nSpace: O(n) for the prefix array',
    },
  ],
  flashcards: [
    { id: 'pfx-1', front: 'Prefix Sum Array', back: 'prefix[i] = sum of the first i elements, so prefix has n + 1 entries and prefix[0] = 0.\n\nBuilt in one O(n) pass: prefix[i + 1] = prefix[i] + nums[i].' },
    { id: 'pfx-2', front: 'Range Sum Formula', back: 'sum(nums[l..r]) = prefix[r + 1] - prefix[l]\n\nEverything up to r, minus everything before l. O(1) per query.' },
    { id: 'pfx-3', front: 'Why the leading 0 in prefix?', back: 'prefix[0] = 0 is the sum of no elements. A range starting at index 0 is then prefix[r + 1] - prefix[0], with no special case.\n\nIt also stands for the empty prefix in the hash-map problems.' },
    { id: 'pfx-4', front: 'Prefix Map or Sliding Window?', back: 'Sliding window: only when growing the window moves the sum one way, e.g. all values non-negative.\n\nPrefix sum + hash map: works with negatives too.' },
    { id: 'pfx-5', front: 'The prefix + hash map invariant', back: 'Before index i is recorded, the map holds the counts of all earlier prefixes, starting with {0: 1}.\n\nLook up current - k first, then record current.' },
    { id: 'pfx-6', front: 'Count Map vs First-Index Map', back: 'Counting subarrays: map prefix → how many times seen.\n\nLongest subarray: map prefix → first index seen, never overwritten. Start with {0: -1}.' },
    { id: 'pfx-7', front: 'Remainder Trick', back: 'sum(nums[j..i]) is divisible by k exactly when prefix[i + 1] and prefix[j] have the same remainder mod k.\n\nKey the map by prefix % k.' },
    { id: 'pfx-8', front: 'Negative Remainders', back: 'Python: -1 % 5 = 4. Java, C++, JavaScript: -1 % 5 = -1.\n\nNormalize with ((x % k) + k) % k, or equal remainders will not match.' },
    { id: 'pfx-9', front: 'Difference Array', back: 'Add v to nums[l..r]: diff[l] += v, diff[r + 1] -= v.\n\nAfter all updates, a prefix sum over diff gives the final values. u updates on n slots: O(n + u).' },
    { id: 'pfx-10', front: '2-D Prefix Sum: build', back: 'P has an extra zero row and column.\n\nP[r+1][c+1] = grid[r][c] + P[r][c+1] + P[r+1][c] - P[r][c]\n\nThe last term was added twice.' },
    { id: 'pfx-11', front: '2-D Prefix Sum: region query', back: 'Rows r1..r2, columns c1..c2:\n\nP[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]\n\nThe top-left block was subtracted twice, so add it back.' },
    { id: 'pfx-12', front: '2-D Difference Array', back: 'Add v to a rectangle: +v at (r1, c1) and (r2+1, c2+1), -v at (r1, c2+1) and (r2+1, c1).\n\nThen take prefix sums along rows and down columns.' },
    { id: 'pfx-13', front: 'Prefix XOR', back: 'px[i + 1] = px[i] ^ nums[i]\n\nXOR(nums[l..r]) = px[r + 1] ^ px[l], because XOR undoes itself: the shared part cancels.' },
    { id: 'pfx-14', front: 'When do prefix sums stop working?', back: 'When values change between queries. One update shifts every later prefix: O(n).\n\nUse a Fenwick tree or segment tree for O(log n) updates and queries.' },
    { id: 'pfx-15', front: 'Which operations allow range queries by "subtracting" prefixes?', back: 'Ones with an inverse: sum (minus) and XOR (XOR again).\n\nMax and min have no inverse, so prefix and suffix arrays of them only answer ranges that touch an end.' },
    { id: 'pfx-16', front: 'Quick Range Totals\n\nAnswer many queries for the sum of nums[l..r] on an array that never changes.', back: 'Build prefix once in O(n). Each query is prefix[r + 1] - prefix[l] in O(1).\n\nSpace: O(n)' },
    { id: 'pfx-17', front: 'Subarray Sum Equals K\n\nCount the contiguous subarrays whose sum is exactly k; values may be negative.', back: 'Running sum + map of prefix counts, starting {0: 1}. Add count[current - k], then record current.\n\nTime: O(n), Space: O(n)' },
    { id: 'pfx-18', front: 'Continuous Subarray Sum\n\nDecide whether some subarray of length at least 2 has a sum that is a multiple of k.', back: 'Map remainder → first index, starting {0: -1}. A repeated remainder at i means a multiple of k; it counts if i - first[r] >= 2.\n\nTime: O(n)' },
    { id: 'pfx-19', front: 'Subarrays Divisible by K\n\nCount the subarrays whose sum is divisible by k; values may be negative.', back: 'Map remainder → count, starting {0: 1}. At each index add count[r], then record r. Normalize negative remainders.\n\nTime: O(n), Space: O(k)' },
    { id: 'pfx-20', front: 'Longest Balanced Binary Run\n\nFind the longest subarray of a binary array with as many 0s as 1s.', back: 'Treat 0 as -1. Equal counts means sum 0, so find two equal prefixes far apart: map prefix → first index, starting {0: -1}.\n\nTime: O(n)' },
    { id: 'pfx-21', front: 'Find Pivot Index\n\nReturn the first index where the sum to its left equals the sum to its right.', back: 'Keep left as a running sum. Right = total - left - nums[i]. Return i when they match.\n\nTime: O(n), Space: O(1)' },
    { id: 'pfx-22', front: 'Product of Array Except Self\n\nFor each index, return the product of all other elements, without division.', back: 'Pass 1: out[i] = product of everything left of i. Pass 2, right to left: multiply by a running product of everything right of i.\n\nTime: O(n), Space: O(1) besides the output' },
    { id: 'pfx-23', front: 'Car Pooling\n\nGiven trips (passengers, start, end), decide whether a car with fixed capacity can serve them all.', back: 'Difference array over positions: +p at start, -p at end (they leave before others board). Running sum = load; fail if it exceeds capacity.\n\nTime: O(trips + max position)' },
    { id: 'pfx-24', front: 'Flight Seat Totals\n\nEach booking reserves seats on every flight in a range; return the total seats per flight.', back: 'Difference array: +seats at the first flight, -seats just after the last. One prefix-sum pass gives the totals.\n\nTime: O(n + bookings)' },
    { id: 'pfx-25', front: 'Matrix Region Sums\n\nAnswer many rectangle-sum queries on a fixed grid.', back: 'Build P with inclusion-exclusion in O(R · C). Each query uses four corners of P in O(1).\n\nSpace: O(R · C)' },
    { id: 'pfx-26', front: 'Longest Subarray With Target Sum\n\nFind the length of the longest subarray summing to k; values may be negative.', back: 'Map prefix → first index, starting {0: -1}. At i, if current - k was seen, the length is i - first[current - k]. Never overwrite a first index.\n\nTime: O(n)' },
    { id: 'pfx-27', front: 'Odd-Sum Subarrays\n\nCount the subarrays whose sum is odd.', back: 'A subarray is odd when its two prefixes have different parity. Keep counts of even and odd prefixes, starting with even = 1.\n\nTime: O(n), Space: O(1)' },
    { id: 'pfx-28', front: 'Count Target Submatrices\n\nCount the submatrices of a grid whose sum equals a target.', back: 'Fix a top and a bottom row, collapse the columns between them into one array of sums, then run Subarray Sum Equals K on it.\n\nTime: O(R² · C)' },
    { id: 'pfx-29', front: 'Minimum Safe Start\n\nFind the smallest positive starting balance that keeps a running balance at least 1 while the values of a list are added in order.', back: 'The balance after i values is start + prefix[i]. Track the lowest prefix m, counting the empty prefix as 0; the answer is 1 - m, which is always at least 1.\n\nTime: O(n), Space: O(1)' },
    { id: 'pfx-30', front: 'Three-Way Equal Splits\n\nCount the ways to cut an array into three non-empty contiguous parts with equal sums.', back: 'Total must be divisible by 3. Scan the second cut j; add how many first cuts i < j had prefix = total / 3 whenever prefix at j = 2 × total / 3.\n\nTime: O(n)' },
  ],
  quizQuestions: [
    {
      id: 'pfx-q1',
      question: 'With prefix[0] = 0 and prefix[i + 1] = prefix[i] + nums[i], what is the sum of nums[l..r], both ends included?',
      options: ['prefix[r] - prefix[l]', 'prefix[r + 1] - prefix[l]', 'prefix[r + 1] - prefix[l + 1]', 'prefix[r] - prefix[l - 1]'],
      correctAnswer: 1,
      explanation: 'prefix[r + 1] covers nums[0..r] and prefix[l] covers nums[0..l-1]. Their difference is exactly nums[l..r]. prefix[r] - prefix[l] would leave out nums[r].',
    },
    {
      id: 'pfx-q2',
      question: 'An array of n numbers never changes and must answer q range-sum queries. What is the total time with prefix sums?',
      options: ['O(n · q)', 'O(q log n)', 'O(n log n + q)', 'O(n + q)'],
      correctAnswer: 3,
      explanation: 'Building the prefix array is one O(n) pass, and each query is one subtraction. Summing each range directly would cost up to O(n) per query, O(n · q) in total.',
    },
    {
      id: 'pfx-q3',
      question: 'What is the prefix array (with the leading 0) for nums = [3, -2, 5, 1, -4, 6]?',
      options: ['[0, 3, 1, 6, 7, 3, 9]', '[3, 1, 6, 7, 3, 9, 0]', '[0, 3, 5, 10, 11, 15, 21]', '[0, 3, 1, 6, 7, 11, 17]'],
      correctAnswer: 0,
      explanation: 'The running totals are 3, 3 - 2 = 1, 1 + 5 = 6, 6 + 1 = 7, 7 - 4 = 3 and 3 + 6 = 9, after the leading 0.',
    },
    {
      id: 'pfx-q4',
      question: 'Why does Subarray Sum Equals K start its map with {0: 1}?',
      options: [
        'So a sum of 0 is never divided',
        'So k = 0 is handled as a special case',
        'So subarrays that start at index 0 count',
        'So the first lookup cannot fail on a key',
      ],
      correctAnswer: 2,
      explanation: 'A subarray nums[0..i] sums to k when the prefix through i equals k, so the earlier prefix it needs is the empty one, 0. Without {0: 1}, those subarrays are never counted.',
    },
    {
      id: 'pfx-q5',
      question: 'How many contiguous subarrays of [1, -1, 1, -1] sum to 0?',
      options: ['1', '2', '3', '4'],
      correctAnswer: 3,
      explanation: 'The prefixes are 0, 1, 0, 1, 0. The value 0 appears three times (3 pairs) and 1 appears twice (1 pair), so there are 4: three subarrays of length 2 and the whole array.',
    },
    {
      id: 'pfx-q6',
      question: 'Why does a sliding window fail to count subarrays with sum k when values can be negative?',
      options: [
        'Windows cannot hold negative numbers',
        'A longer window may have a smaller sum',
        'The window needs O(n) extra space',
        'Negative sums overflow the counter',
      ],
      correctAnswer: 1,
      explanation: 'A window shrinks when the sum is too big, assuming that removing elements lowers the sum. With negatives that is false, so the window can skip valid subarrays. The prefix map makes no assumption about signs.',
    },
    {
      id: 'pfx-q7',
      question: 'Longest subarray with sum k: what should the map store for each prefix value?',
      options: ['How often it appeared', 'The last index it appeared at', 'The first index it appeared at', 'Its remainder mod k'],
      correctAnswer: 2,
      explanation: 'The length is i - j for an earlier prefix at j, so the earliest j gives the longest subarray. Store the first index and never overwrite it.',
    },
    {
      id: 'pfx-q8',
      question: 'Counting subarrays divisible by k: earlier prefix P[i] and later prefix P[j] give a valid subarray when...',
      options: [
        'P[i] mod k equals P[j] mod k',
        'P[j] - P[i] equals exactly k',
        'P[j] by itself is divisible by k',
        'P[i] + P[j] is divisible by k',
      ],
      correctAnswer: 0,
      explanation: 'The subarray sum is P[j] - P[i], which is a multiple of k exactly when both prefixes leave the same remainder. Requiring exactly k misses 2k, 3k and 0.',
    },
    {
      id: 'pfx-q9',
      question: 'In JavaScript, (-7) % 5 is -2. Which expression gives the remainder in the range 0 to 4?',
      options: ['Math.abs(-7 % 5)', '-7 % -5', 'Math.floor(-7 / 5)', '((-7 % 5) + 5) % 5'],
      correctAnswer: 3,
      explanation: '(-2 + 5) % 5 = 3, and -7 = 5 × (-2) + 3. Math.abs gives 2, which is the wrong remainder. -7 % -5 is still -2, and Math.floor(-7 / 5) is the quotient, -2, not a remainder.',
    },
    {
      id: 'pfx-q10',
      question: 'To add v to every element of nums[l..r] with a difference array, which updates are made?',
      options: [
        'diff[l] += v, diff[r + 1] -= v',
        'diff[l] += v, diff[r] -= v',
        'diff[l - 1] += v, diff[r] -= v',
        'diff[l] -= v, diff[r + 1] += v',
      ],
      correctAnswer: 0,
      explanation: 'The prefix sum carries +v from index l onward, and -v at r + 1 cancels it right after the range ends. Cancelling at r would leave nums[r] without the addition.',
    },
    {
      id: 'pfx-q11',
      question: 'u range additions on an array of length n, then the final array is read once. What does a difference array cost?',
      options: ['O(n · u)', 'O(u log n)', 'O(n + u)', 'O(n²)'],
      correctAnswer: 2,
      explanation: 'Each update touches two cells in O(1), and one prefix-sum pass of O(n) rebuilds the array. Applying each range directly could cost O(n) per update.',
    },
    {
      id: 'pfx-q12',
      question: 'With P[r][c] = the sum of all cells above and left of (r, c), exclusive, which gives the sum of rows r1..r2 and columns c1..c2?',
      options: [
        'P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] - P[r1][c1]',
        'P[r2][c2] - P[r1][c2] - P[r2][c1] + P[r1][c1]',
        'P[r2+1][c2+1] - P[r1][c1]',
        'P[r2+1][c2+1] - P[r1][c2+1] - P[r2+1][c1] + P[r1][c1]',
      ],
      correctAnswer: 3,
      explanation: 'Take the block up to the bottom-right corner, remove the strip above and the strip to the left, then add back the top-left block, which both strips removed.',
    },
    {
      id: 'pfx-q13',
      question: 'Which situation makes a plain prefix-sum array a poor fit?',
      options: [
        'Queries ask for many different ranges',
        'Values are updated between queries',
        'The array contains negative numbers',
        'The array contains many zeros',
      ],
      correctAnswer: 1,
      explanation: 'One update changes every later prefix, so each change costs O(n). Interleaved updates and queries call for a Fenwick tree or segment tree, both O(log n) per operation.',
    },
    {
      id: 'pfx-q14',
      question: 'With px[i] = XOR of the first i values, what is the XOR of nums[l..r]?',
      options: ['px[r + 1] ^ px[l]', 'px[r + 1] - px[l]', 'px[r] ^ px[l]', 'px[r + 1] & px[l]'],
      correctAnswer: 0,
      explanation: 'px[r + 1] and px[l] share the XOR of nums[0..l-1], and XORing a value twice cancels it. What remains is the XOR of nums[l..r].',
    },
    {
      id: 'pfx-q15',
      question: 'Product of Array Except Self, filling the output left to right and then right to left with one running product. What extra space is used besides the output?',
      options: ['O(n²)', 'O(n)', 'O(1)', 'O(log n)'],
      correctAnswer: 2,
      explanation: 'The first pass stores left products in the output itself. The second pass multiplies in a single running product of the elements to the right, so only a constant number of variables is added.',
    },
    {
      id: 'pfx-q16',
      question: 'Continuous Subarray Sum needs length at least 2. Why map each remainder to its first index, starting with {0: -1}?',
      options: [
        'To keep the map smaller than k entries',
        'To check that i - first is at least 2',
        'To skip remainders that are negative',
        'To ignore zeros at the start of nums',
      ],
      correctAnswer: 1,
      explanation: 'A repeated remainder at i means the subarray after the first occurrence sums to a multiple of k, and its length is i - first[r]. The earliest index gives the best chance of length 2 or more, and -1 stands for the empty prefix.',
    },
    {
      id: 'pfx-q17',
      question: 'Which problem is solved with a difference array?',
      options: [
        'Count subarrays that sum to k',
        'Longest run with equal 0s and 1s',
        'Seats on each flight after range bookings',
        'Sum of one rectangle in a fixed grid',
      ],
      correctAnswer: 2,
      explanation: 'Each booking adds seats to a whole range of flights. Recording +seats at the start and -seats after the end makes each booking O(1), and one prefix pass gives every total.',
    },
    {
      id: 'pfx-q18',
      question: 'Treating each 0 as -1, what is the length of the longest subarray of [0, 1, 1, 0, 1, 1] with equal 0s and 1s?',
      options: ['2', '4', '5', '6'],
      correctAnswer: 1,
      explanation: 'The prefixes are 0, -1, 0, 1, 0, 1, 2. The value 0 first appears before index 0 and last after index 3, so [0, 1, 1, 0] has length 4. The whole array has four 1s and two 0s.',
    },
    {
      id: 'pfx-q19',
      question: 'Counting submatrices with a target sum by fixing every pair of rows and running the 1-D prefix map on column sums. What is the time for an R × C grid?',
      options: ['O(R² · C)', 'O(R · C)', 'O(R² · C²)', 'O(R · C² log C)'],
      correctAnswer: 0,
      explanation: 'There are O(R²) row pairs, and for each one the column sums are updated and scanned in O(C). Trying every rectangle with a 2-D prefix table would be O(R² · C²).',
    },
    {
      id: 'pfx-q20',
      question: 'Car Pooling: p passengers get in at start and get out at end, freeing seats before anyone boards there. Which difference updates are right?',
      options: [
        'diff[start] += p, diff[end + 1] -= p',
        'diff[start + 1] += p, diff[end] -= p',
        'diff[start] -= p, diff[end] += p',
        'diff[start] += p, diff[end] -= p',
      ],
      correctAnswer: 3,
      explanation: 'The passengers occupy seats on [start, end), so the load drops at end itself. Using end + 1 would count them as still on board when new passengers get in at end.',
    },
  ],
};

export default category;
