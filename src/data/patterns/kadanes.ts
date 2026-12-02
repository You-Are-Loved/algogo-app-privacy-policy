import { Category } from '../../types';

const category: Category = {
  id: 'kadanes',
  name: "Kadane's Algorithm",
  slug: 'kadanes',
  description: 'Find the best contiguous subarray in one pass by choosing to extend or restart at every element.',
  icon: 'trending-up-outline',
  color: '#D63031',
  colorDark: '#B92828',
  premium: true,
  learnContent: [
    {
      id: 'kad-intro',
      title: "What is Kadane's Algorithm?",
      content:
        "Kadane's algorithm finds the contiguous subarray with the largest sum in one pass, using O(1) extra space.\n\nAt each element, the best subarray that ends there has only two options: extend the best subarray that ended at the previous element, or start fresh at this element. Keep whichever is larger:\ncurrent = max(x, current + x)\n\nThe answer is the largest current seen anywhere. Checking every start and end pair takes O(n²); Kadane takes O(n).",
    },
    {
      id: 'kad-when',
      title: 'When to Use',
      content:
        'Use Kadane when:\n• The answer is the largest (or smallest) sum or product of a contiguous subarray\n• There is no target value and no length limit, just "the best run"\n• Values can be negative, so taking everything is not always best\n• The problem can be rephrased as a best run of gains: daily price changes, points won and lost\n\nIf the subarray must hit an exact sum, use Prefix Sums. If it must satisfy a budget such as "at most k zeros", use Sliding Window.',
    },
    {
      id: 'kad-core',
      title: 'Extend or Restart',
      content:
        'Let current be the best sum of a subarray that ends at the current index. If current is negative before adding x, any subarray that keeps it is worse than x alone, so restart at x. Otherwise extend.\n\nStart current and best at nums[0], not 0. If every value is negative, the answer is the largest single value; starting best at 0 would return 0, the sum of an empty subarray.',
      codeExample: `function maxSubArray(nums) {
  let current = nums[0]; // Best sum ending here
  let best = nums[0];    // Best sum anywhere so far
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    // Extend the previous run, or restart at x
    current = Math.max(x, current + x);
    best = Math.max(best, current);
  }
  return best;
}
// maxSubArray([-2, 1, -3, 4, -1, 2, 1]) → 6  ([4, -1, 2, 1])
// maxSubArray([-3, -1, -2])             → -1`,
    },
    {
      id: 'kad-product',
      title: 'Maximum Product Subarray',
      content:
        'Products break the simple rule because a negative number flips signs: the most negative product ending here becomes the largest one after multiplying by another negative.\n\nSo track both the largest (hi) and the smallest (lo) product ending at each index. The new values come from three candidates: x alone, hi × x and lo × x. A zero makes both 0, and the next element restarts from itself.',
      codeExample: `function maxProduct(nums) {
  let hi = nums[0], lo = nums[0], best = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    // A negative x swaps the roles of hi and lo
    const candidates = [x, hi * x, lo * x];
    hi = Math.max(...candidates); // Largest product ending here
    lo = Math.min(...candidates); // Smallest product ending here
    best = Math.max(best, hi);
  }
  return best;
}
// maxProduct([2, 3, -2, 4]) → 6
// maxProduct([-2, 3, -4])   → 24`,
    },
    {
      id: 'kad-circular',
      title: 'Circular Maximum Subarray',
      content:
        'In a circular array, the best subarray either does not wrap, which plain Kadane finds, or wraps around the end. A wrapping subarray leaves out one contiguous middle part, so its best sum is total - (minimum subarray sum).\n\nAnswer = max(maxSubarray, total - minSubarray)\n\nSpecial case: if every value is negative, the minimum subarray is the whole array, and total - min = 0 would mean an empty subarray. Return maxSubarray instead.',
      codeExample: `function maxCircular(nums) {
  let curMax = nums[0], bestMax = nums[0];
  let curMin = nums[0], bestMin = nums[0];
  let total = nums[0];
  for (let i = 1; i < nums.length; i++) {
    const x = nums[i];
    curMax = Math.max(x, curMax + x); // Kadane for the max
    bestMax = Math.max(bestMax, curMax);
    curMin = Math.min(x, curMin + x); // Kadane for the min
    bestMin = Math.min(bestMin, curMin);
    total += x;
  }
  // All negative: total - bestMin would be an empty subarray
  if (bestMax < 0) return bestMax;
  return Math.max(bestMax, total - bestMin);
}
// maxCircular([5, -3, 5])   → 10 (wraps: 5 + 5)
// maxCircular([-3, -2, -3]) → -2`,
    },
    {
      id: 'kad-tips',
      title: 'Tips & Applications',
      content:
        'Where it shows up:\n• Maximum Subarray: the base problem\n• Best Time to Buy and Sell Stock: Kadane over daily price changes, or track the lowest price so far\n• Maximum Product Subarray: track the max and the min\n• Circular Maximum Subarray: total minus the minimum subarray\n• Max sum with one deletion: two states, with and without a deletion used\n• Max sum rectangle in a matrix: fix two columns, collapse each row to one number, run Kadane down the rows\n\nThe same answer comes from prefix sums: for each end j, take prefix[j + 1] minus the smallest earlier prefix.\n\nTime: O(n)\nSpace: O(1)',
    },
  ],
  flashcards: [
    { id: 'kad-1', front: "Kadane's Algorithm", back: 'Largest subarray sum in one pass.\n\ncurrent = max(x, current + x)\nbest = max(best, current)\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-2', front: 'What does current hold in Kadane?', back: 'The best sum of a subarray that ends exactly at the current index, so it must include nums[i].\n\nbest is the largest current seen anywhere.' },
    { id: 'kad-3', front: 'Why is restarting safe?', back: 'If the best sum ending at i - 1 is negative, every subarray that keeps it would be larger without it. Starting fresh at nums[i] loses nothing.' },
    { id: 'kad-4', front: 'All-Negative Arrays', back: 'Start current and best at nums[0]. The answer is then the largest single value.\n\nStarting best at 0 returns 0, an empty subarray, unless the problem allows empty.' },
    { id: 'kad-5', front: 'Kadane as a DP recurrence', back: 'dp[i] = max(nums[i], dp[i - 1] + nums[i])\nanswer = max over all dp[i]\n\ndp[i] only reads dp[i - 1], so one variable replaces the table.' },
    { id: 'kad-6', front: 'Recovering the start and end indexes', back: 'Keep start of the current run. On a restart, start = i. When best improves, save (start, i).\n\nStill O(n) time, O(1) space.' },
    { id: 'kad-7', front: 'Prefix-sum view of maximum subarray', back: 'sum(i..j) = P[j + 1] - P[i]. The best subarray ending at j is P[j + 1] minus the smallest P[0..j].\n\nKadane computes the same value without storing P.' },
    { id: 'kad-8', front: 'Kadane vs Sliding Window', back: 'Kadane is like a window whose left edge jumps to i whenever the running sum before i is negative.\n\nIt only works for the unconstrained best sum. With a target, a budget or a length limit, use Prefix Sums or Sliding Window instead.' },
    { id: 'kad-9', front: 'Minimum Subarray Sum', back: 'The same algorithm with min:\ncurrent = min(x, current + x)\nbest = min(best, current)\n\nUsed by the circular maximum.' },
    { id: 'kad-10', front: 'Max product: why track the minimum too?', back: 'A negative x turns the most negative product ending at i - 1 into the largest product ending at i.\n\nKeep hi and lo; each comes from x, hi × x or lo × x.' },
    { id: 'kad-11', front: 'What does a 0 do to the hi and lo products?', back: 'x = 0 makes hi = lo = 0, ending every run through it.\n\nThe next element restarts from itself, since x alone is always a candidate. best keeps 0 if nothing positive exists.' },
    { id: 'kad-12', front: 'Circular maximum: the two cases', back: 'No wrap: plain Kadane.\n\nWrap: the part left out is a contiguous middle block, so the sum is total - (minimum subarray).\n\nAnswer: the larger of the two.' },
    { id: 'kad-13', front: 'Circular maximum: all values negative', back: 'The minimum subarray is the whole array, so total - min = 0, which is an empty subarray.\n\nIf the plain maximum is negative, return it directly.' },
    { id: 'kad-14', front: 'Max sum with one deletion: the two states', back: 'keep = best sum ending here, nothing deleted.\ndropped = best sum ending here, one element deleted = max(dropped + x, old keep).\n\nAnswer: the largest keep or dropped.' },
    { id: 'kad-15', front: 'Brute force vs Kadane', back: 'All pairs with a fresh sum: O(n³).\nAll pairs with a running sum: O(n²).\nKadane: O(n), because the best run ending at i is built from the one ending at i - 1.' },
    { id: 'kad-16', front: 'Restart test: current < 0', back: 'max(x, current + x) picks x exactly when current + x < x, that is, when current < 0.\n\nSo "restart when the running sum is negative" is the same rule.' },
    { id: 'kad-17', front: 'Turning a problem into Kadane', back: 'Map each element to a gain, then find the best contiguous run of gains:\n• Stock: price changes between days\n• Flip a segment: +1 for a 0, -1 for a 1\n• Rectangle: row sums of a band of columns' },
    { id: 'kad-18', front: 'Maximum Subarray\n\nFind the largest sum of a non-empty contiguous subarray.', back: "Kadane: current = max(x, current + x), best = max(best, current), both starting at nums[0].\n\nTime: O(n), Space: O(1)" },
    { id: 'kad-19', front: 'Maximum Product Subarray\n\nFind the largest product of a non-empty contiguous subarray.', back: 'Track hi and lo products ending here. New values come from x, hi × x and lo × x.\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-20', front: 'Maximum Sum Circular Subarray\n\nFind the largest subarray sum when the array wraps around, using each element at most once.', back: 'max(Kadane max, total - Kadane min), except when every value is negative: then return the Kadane max.\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-21', front: 'Best Time to Buy and Sell Stock\n\nPick one day to buy and a later day to sell to maximize profit.', back: 'Track the lowest price so far; profit today = price - lowest. Same as Kadane over daily changes, floored at 0.\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-22', front: 'Maximum Subarray Sum with One Deletion\n\nFind the best subarray sum when you may delete at most one element, leaving the subarray non-empty.', back: 'Two states per index: keep (no deletion) and dropped (one deletion used). dropped = max(dropped + x, old keep).\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-23', front: 'Maximum Sum Rectangle\n\nFind the submatrix of a grid with the largest sum.', back: 'Fix a left and a right column. Sum each row between them into one array and run Kadane on it.\n\nTime: O(C² · R) for C columns and R rows' },
    { id: 'kad-24', front: 'Best Sightseeing Pair\n\nMaximize ratings[i] + ratings[j] - (j - i) over pairs i < j.', back: 'Split the score: (ratings[i] + i) + (ratings[j] - j). Keep the best ratings[i] + i seen so far, like the lowest price in the stock problem.\n\nTime: O(n)' },
    { id: 'kad-25', front: 'Binary Tree Maximum Path Sum\n\nFind the largest sum of any path between two nodes of a binary tree.', back: 'DFS returns the best downward path from each node. Clamp each child gain at 0: a negative branch is dropped, as Kadane drops a negative prefix.\n\nTime: O(n)' },
    { id: 'kad-26', front: 'Maximum Absolute Sum\n\nFind the largest absolute value of any subarray sum.', back: 'Run Kadane for the max and for the min. Answer = max(best max, -best min).\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-27', front: 'Flip One Segment\n\nIn a binary array, flip at most one contiguous segment (every 0 becomes 1 and every 1 becomes 0) to maximize the number of 1s.', back: 'Gain +1 for each 0 and -1 for each 1 in the segment. Answer = ones + max(0, best run of gains).\n\nTime: O(n)' },
    { id: 'kad-28', front: 'Two Non-Overlapping Subarrays\n\nPick two disjoint subarrays of any length with the largest total.', back: 'Kadane left to right gives the best subarray inside nums[0..i]; right to left gives the best inside nums[i..n-1]. Try every split: left[i] + right[i + 1].\n\nTime: O(n)' },
    { id: 'kad-29', front: 'Square One Element\n\nSquare exactly one element, then find the largest subarray sum.', back: 'plain = max(x, plain + x)\nsquared = max(x², old plain + x², squared + x)\nAnswer: the largest squared.\n\nTime: O(n), Space: O(1)' },
    { id: 'kad-30', front: 'K-Concatenation Maximum Sum\n\nThe array is repeated k times; find the best subarray sum, where an empty subarray (0) is allowed.', back: 'Floor the answer at 0. k = 1: plain Kadane. k ≥ 2: Kadane on two copies, plus (k - 2) × total when total > 0, since the best run then spans every middle copy.\n\nTime: O(n)' },
  ],
  quizQuestions: [
    {
      id: 'kad-q1',
      question: 'In Kadane, what does current hold after processing index i?',
      options: [
        'The best sum of any subarray in nums[0..i]',
        'The best sum of a subarray that ends at index i',
        'The sum of all the elements up to index i',
        'The largest single element up to index i',
      ],
      correctAnswer: 1,
      explanation: 'current must include nums[i]; that is what lets the next step extend it. The best subarray anywhere in nums[0..i] is tracked separately in best.',
    },
    {
      id: 'kad-q2',
      question: 'What does Kadane return for [-2, 1, -3, 4, -1, 2, 1]?',
      options: ['4', '5', '6', '7'],
      correctAnswer: 2,
      explanation: 'current goes -2, 1, -2, 4, 3, 5, 6. The run restarts at 4 because the running sum before it, -2, is negative, and [4, -1, 2, 1] sums to 6.',
    },
    {
      id: 'kad-q3',
      question: 'A Kadane version starts current and best at 0 instead of nums[0]. What does it return for [-3, -1, -2]?',
      options: ['0', '-1', '-3', '-6'],
      correctAnswer: 0,
      explanation: 'best never drops below its starting 0, so it returns 0, the sum of an empty subarray. The correct answer is -1, the largest single value.',
    },
    {
      id: 'kad-q4',
      question: "What are the time and extra space of Kadane's algorithm?",
      options: ['O(n) time, O(n) space', 'O(n log n) time, O(1) space', 'O(n²) time, O(1) space', 'O(n) time, O(1) space'],
      correctAnswer: 3,
      explanation: 'One pass, and each step reads only the previous current, so two variables are enough. The DP table dp[i] is never stored.',
    },
    {
      id: 'kad-q5',
      question: 'Why does Maximum Product Subarray track the minimum product as well?',
      options: [
        'To skip over zeros without restarting',
        'To handle an array with one element',
        'To keep the products from overflowing',
        'A negative x turns the min into the max',
      ],
      correctAnswer: 3,
      explanation: 'The most negative product ending at i - 1, times a negative x, can be the largest product ending at i. Without lo, [-2, 3, -4] would miss its answer of 24.',
    },
    {
      id: 'kad-q6',
      question: 'What is the maximum product subarray of [-2, 3, -4]?',
      options: ['3', '12', '24', '-24'],
      correctAnswer: 2,
      explanation: 'The whole array multiplies to (-2) × 3 × (-4) = 24. At x = -4, lo is -6 (from -2 × 3), and -6 × -4 = 24 becomes hi.',
    },
    {
      id: 'kad-q7',
      question: 'In a circular array, the best subarray that wraps around the end has which sum?',
      options: [
        'total - (minimum subarray sum)',
        'total - (maximum subarray sum)',
        'twice the maximum subarray sum',
        'total + (minimum subarray sum)',
      ],
      correctAnswer: 0,
      explanation: 'A wrapping subarray is everything except one contiguous middle block. Its sum is largest when the block left out has the smallest sum.',
    },
    {
      id: 'kad-q8',
      question: 'What is the circular maximum subarray sum of [5, -3, 5]?',
      options: ['5', '7', '8', '10'],
      correctAnswer: 3,
      explanation: 'The total is 7 and the minimum subarray is [-3], so the wrapping subarray [5, 5] sums to 7 - (-3) = 10. Without wrapping the best is 7.',
    },
    {
      id: 'kad-q9',
      question: 'For [-3, -2, -3], what does max(maxSub, total - minSub) return if the all-negative check is left out?',
      options: ['0', '-2', '-3', '-8'],
      correctAnswer: 0,
      explanation: 'The minimum subarray is the whole array, -8, and total - minSub = -8 - (-8) = 0, an empty subarray. The correct answer is -2.',
    },
    {
      id: 'kad-q10',
      question: 'To solve Best Time to Buy and Sell Stock with Kadane, which array do you run it on?',
      options: [
        'The prices exactly as given',
        "Each day's change from the day before",
        'The prices sorted from low to high',
        'The running maximum of the prices',
      ],
      correctAnswer: 1,
      explanation: 'Selling on day j after buying on day i earns the sum of the daily changes from i + 1 to j, a contiguous run. The best run, floored at 0, is the best profit.',
    },
    {
      id: 'kad-q11',
      question: 'prices = [7, 1, 5, 3, 6, 4]. What is the best profit from one buy and a later sell?',
      options: ['2', '3', '4', '5'],
      correctAnswer: 3,
      explanation: 'Buy at 1 and sell at 6. Tracking the lowest price so far, the profits are 0, 0, 4, 2, 5, 3, and the largest is 5.',
    },
    {
      id: 'kad-q12',
      question: 'Max subarray sum with at most one deletion: besides "best sum ending here", what state is needed?',
      options: [
        'The smallest element seen so far',
        'The total sum of the array',
        'Best sum ending here with one deletion',
        'The index of the last negative number',
      ],
      correctAnswer: 2,
      explanation: 'dropped = max(dropped + x, keep), where keep is the best sum ending at the previous index: either a deletion happened earlier, or x itself is deleted. A smallest-element trick fails because the deleted element must sit inside the chosen run.',
    },
    {
      id: 'kad-q13',
      question: 'Max sum rectangle in an R × C matrix: for each left column, move the right column out one step at a time, add it into R running row sums, and run Kadane on them. What is the time?',
      options: ['O(R · C)', 'O(C² · R)', 'O(R² · C²)', 'O(C³ · R)'],
      correctAnswer: 1,
      explanation: 'There are O(C²) column pairs. Extending the right column updates R row sums in O(R), and Kadane over them is O(R).',
    },
    {
      id: 'kad-q14',
      question: 'Why does restarting when the running sum is negative never lose the best answer?',
      options: [
        'Dropping a negative prefix raises any sum',
        'The best subarray never contains a negative',
        'The best subarray always starts at index 0',
        'Every subarray sum is checked along the way',
      ],
      correctAnswer: 0,
      explanation: 'Any subarray that kept the negative prefix has a larger sum without it. Negative values can still be inside the best subarray, as the -1 in [4, -1, 2, 1] shows.',
    },
    {
      id: 'kad-q15',
      question: 'Which problem is a direct fit for Kadane?',
      options: [
        'Count subarrays with sum exactly k',
        'Longest substring without repeats',
        'Largest sum of any k elements',
        'Largest total of a run of daily gains',
      ],
      correctAnswer: 3,
      explanation: 'A best contiguous run with no target and no length limit is the Kadane shape. Exact sums need prefix sums, repeats need a sliding window, and any k elements is not contiguous.',
    },
    {
      id: 'kad-q16',
      question: 'To report where the best subarray starts, when should the tentative start move to i?',
      options: ['When best improves', 'When x is negative', 'When current restarts at x', 'When current + x is positive'],
      correctAnswer: 2,
      explanation: 'A restart begins a new run at i, so its start is i. When best improves, save that start together with i as the current best range.',
    },
    {
      id: 'kad-q17',
      question: 'With prefix sums P, the best subarray that ends at index j has which sum?',
      options: ['P[j + 1] - min(P[0..j])', 'P[j + 1] - max(P[0..j])', 'P[j + 1] - P[0]', 'max(P) - min(P)'],
      correctAnswer: 0,
      explanation: 'sum(i..j) = P[j + 1] - P[i], which is largest when P[i] is the smallest earlier prefix. max(P) - min(P) ignores order: the minimum must come first.',
    },
    {
      id: 'kad-q18',
      question: 'Binary Tree Maximum Path Sum clamps each child result with max(0, gain). Which Kadane idea is that?',
      options: [
        'Tracking the minimum as well',
        'Dropping a negative prefix',
        'Subtracting the minimum subarray',
        'Running Kadane on differences',
      ],
      correctAnswer: 1,
      explanation: 'A branch with a negative best gain only lowers the path, so it is left out, just as Kadane restarts instead of keeping a negative running sum.',
    },
    {
      id: 'kad-q19',
      question: 'For [-2, 1, -3, 4, -1, 2, 1], which indexes does the best subarray span?',
      options: ['1 to 6', '3 to 5', '3 to 6', '0 to 6'],
      correctAnswer: 2,
      explanation: 'The run restarts at index 3 (value 4) and keeps extending to the end: 4 - 1 + 2 + 1 = 6. Stopping at index 5 gives only 5.',
    },
    {
      id: 'kad-q20',
      question: 'How do you find the largest absolute value of any subarray sum?',
      options: [
        'Kadane run on the absolute values',
        'The larger of max sum and -(min sum)',
        'Kadane run on the squared values',
        'The absolute value of the total sum',
      ],
      correctAnswer: 1,
      explanation: 'The largest absolute sum is either the largest sum or the most negative sum. Run Kadane for both. Taking absolute values first would treat [3, -3] as 6 instead of 3.',
    },
  ],
};

export default category;
