import { Category } from '../../types';

const category: Category = {
  id: 'unbounded-knapsack',
  name: 'Unbounded Knapsack',
  slug: 'unbounded-knapsack',
  description: 'Pick from items you may reuse any number of times: coin change, rod cutting and their counting cousins.',
  icon: 'infinite-outline',
  color: '#F0932B',
  colorDark: '#D97F1C',
  premium: true,
  learnContent: [
    {
      id: 'uk-intro',
      title: 'What is Unbounded Knapsack?',
      content:
        'Unbounded knapsack is knapsack where every item comes in unlimited supply. You still choose items to reach, or stay under, a capacity, but after taking an item you may take it again.\n\nCoin change is the best-known example: each coin value can be used as many times as you like. Rod cutting, perfect squares and splitting a number into parts are the same problem under other names.\n\nThe table has one cell per total from 0 to the target T. Each cell is built from smaller totals by trying every item as the last piece, so the work is O(n × T) for n item types.',
    },
    {
      id: 'uk-reuse',
      title: 'Reuse Changes One Index',
      content:
        'In 0/1 knapsack, covered in the 0/1 Knapsack (Dynamic Programming) pattern, taking item i sends you to the previous row because the item is used up. With unlimited copies, the take branch stays on the same row:\n• 0/1: dp[i][c] = max(dp[i-1][c], dp[i-1][c-w] + v)\n• Unbounded: dp[i][c] = max(dp[i-1][c], dp[i][c-w] + v)\n\nWith a single array this means looping capacity upward. When dp[c] is computed, dp[c - w] has already been updated for this item, so it may already contain copies of it. The 0/1 version loops downward for the opposite reason.',
      codeExample: `function unboundedKnapsack(weights, values, capacity) {
  // dp[c] = best value with total weight at most c
  const dp = new Array(capacity + 1).fill(0);
  for (let i = 0; i < weights.length; i++) {
    const w = weights[i];
    // Upward: dp[c - w] may already include item i
    for (let c = w; c <= capacity; c++) {
      dp[c] = Math.max(dp[c], dp[c - w] + values[i]);
    }
  }
  return dp[capacity];
}
// weights [2, 3], values [3, 5], capacity 7
// → 11 (one item of weight 3, two of weight 2)`,
    },
    {
      id: 'uk-min',
      title: 'Fewest Coins and the Infinity Sentinel',
      content:
        'For "fewest coins that make an amount", dp[a] is the fewest coins summing to exactly a. The last coin of any solution is some coin c, and the coins before it form an optimal solution for a - c.\n\n• Base: dp[0] = 0 (no coins make 0)\n• Every other cell starts at Infinity, meaning "not reachable yet"\n• dp[a] = min over coins c ≤ a of dp[a - c] + 1\n• Still Infinity at the end means impossible: return -1\n\nInfinity + 1 is still Infinity, so an unreachable total never looks reachable.\n\nGreedy (largest coin first) is not safe for arbitrary coins. With [1, 3, 4] and amount 6, greedy pays 4 + 1 + 1, but 3 + 3 needs only two coins.',
      codeExample: `function coinChange(coins, amount) {
  // dp[a] = fewest coins that sum to exactly a
  const dp = new Array(amount + 1).fill(Infinity);
  dp[0] = 0;
  for (let a = 1; a <= amount; a++) {
    for (const c of coins) {
      // c is the last coin: best for the rest, plus one
      if (c <= a) dp[a] = Math.min(dp[a], dp[a - c] + 1);
    }
  }
  return dp[amount] === Infinity ? -1 : dp[amount];
}
// coinChange([1, 3, 4], 6) → 2  (3 + 3)
// coinChange([2], 3)       → -1`,
    },
    {
      id: 'uk-count',
      title: 'Counting: Combinations vs Sequences',
      content:
        'To count ways, replace min with + and start from dp[0] = 1: there is exactly one way to make 0, which is to take nothing.\n\nNow the order of the two loops changes the answer:\n• Coins outside, amounts inside: counts combinations. Coins enter one at a time in a fixed order, so each multiset is built exactly one way.\n• Amounts outside, coins inside: counts ordered sequences. Any coin may be the last piece at any total, so 1 + 2 and 2 + 1 are different paths.\n\nCoins [1, 2] and amount 4:\n• Combinations: 1+1+1+1, 1+1+2, 2+2 → 3\n• Sequences: 1+1+1+1, 1+1+2, 1+2+1, 2+1+1, 2+2 → 5\n\nFor a minimum or maximum the loop order does not matter, because reordering pieces does not change their count or value.',
      codeExample: `function countCombinations(coins, amount) {
  const dp = new Array(amount + 1).fill(0);
  dp[0] = 1; // one way to make 0: take nothing
  for (const c of coins) {               // coins outside
    for (let a = c; a <= amount; a++) dp[a] += dp[a - c];
  }
  return dp[amount];
}

function countSequences(nums, target) {
  const dp = new Array(target + 1).fill(0);
  dp[0] = 1;
  for (let t = 1; t <= target; t++) {    // totals outside
    for (const x of nums) if (x <= t) dp[t] += dp[t - x];
  }
  return dp[target];
}
// countCombinations([1, 2], 4) → 3
// countSequences([1, 2], 4)    → 5`,
    },
    {
      id: 'uk-hidden',
      title: 'Items Hidden in the Statement',
      content:
        'Many problems never mention coins. Look for a menu of piece sizes that may repeat:\n• Perfect Squares: the items are 1, 4, 9, ... up to n; minimize the count\n• Rod Cutting: a piece of length L sells for price[L]; maximize the revenue\n• Integer Break: split n into at least two parts and maximize the product\n• Minimum Cost For Tickets: 1-, 7- and 30-day passes can be bought again and again; the capacity is the calendar\n\nThe recurrence is always "try every item as the last piece": dp[x] = best over items of dp[x - size] combined with that item.\n\nIn Integer Break, dp[i] must split i into at least two parts, so dp[3] = 2. A remaining 3 can also stay whole and is worth 3, which is why the code compares i - j with dp[i - j].',
      codeExample: `function integerBreak(n) {
  // dp[i] = best product of i split into 2+ parts
  const dp = new Array(n + 1).fill(0);
  for (let i = 2; i <= n; i++) {
    for (let j = 1; j < i; j++) {
      // First part j; the rest stays whole or splits
      const rest = Math.max(i - j, dp[i - j]);
      dp[i] = Math.max(dp[i], j * rest);
    }
  }
  return dp[n];
}
// integerBreak(10) → 36  (3 + 3 + 4)
// integerBreak(2)  → 1   (1 + 1)`,
    },
    {
      id: 'uk-tips',
      title: 'Tips & Applications',
      content:
        'Recognizing it:\n• "Unlimited supply", "any number of times", "reuse allowed"\n• Fewest pieces, most value, or number of ways to reach an exact total\n• A number split into parts taken from a fixed menu\n\nCommon problems:\n• Coin Change (fewest coins), Coin Change II (combinations)\n• Combination Sum IV, Count Ways to Build Good Strings, Number of Dice Rolls With Target Sum (ordered sequences)\n• Perfect Squares, Integer Break, Rod Cutting\n• Minimum Cost For Tickets\n\nClimbing Stairs and Word Break count or check ordered pieces too; they are covered in 1-D Dynamic Programming.\n\nBase cases:\n• Fewest pieces: dp[0] = 0, the rest Infinity\n• Count ways: dp[0] = 1, the rest 0\n• Most value within a capacity: all 0\n\nTime: O(n × T) for n item types and target T. This is pseudo-polynomial: it grows with the value of T, not its number of digits.\nSpace: O(T) with one array.',
    },
  ],
  flashcards: [
    { id: 'uk-1', front: 'What makes a knapsack "unbounded"?', back: 'Every item can be taken any number of times.\n\ndp[c] = max(dp[c], dp[c - w] + v), with capacity looped upward.\n\nTime: O(n × T), Space: O(T)' },
    { id: 'uk-2', front: 'Why loop capacity upward for unbounded items?', back: 'dp[c - w] was already updated for this item in the same pass, so it may contain copies of it. Reading it reuses the item.\n\nLooping downward (0/1) reads only values from before the item.' },
    { id: 'uk-3', front: '0/1 vs unbounded recurrence', back: '0/1: take reads dp[i-1][c - w] (item used up)\nUnbounded: take reads dp[i][c - w] (item still available)\n\nThat one row index is the whole difference.' },
    { id: 'uk-4', front: 'The Infinity sentinel in Coin Change', back: 'dp[0] = 0, every other cell Infinity ("not reachable yet"). Infinity + 1 stays Infinity.\n\nIf dp[amount] is still Infinity at the end, return -1.' },
    { id: 'uk-5', front: 'Counting combinations: which loop goes outside?', back: 'Coins outside, amounts inside.\n\nCoins enter one at a time in a fixed order, so each multiset is counted once.' },
    { id: 'uk-6', front: 'Counting ordered sequences: which loop goes outside?', back: 'Totals outside, items inside.\n\nAny item may be the last piece at any total, so 1 + 2 and 2 + 1 are counted separately.' },
    { id: 'uk-7', front: 'Coins [1, 2], amount 4: combinations vs sequences', back: 'Combinations: {1,1,1,1}, {1,1,2}, {2,2} → 3\nSequences: 1111, 112, 121, 211, 22 → 5' },
    { id: 'uk-8', front: 'Does loop order matter for the minimum number of coins?', back: 'No. A multiset has the same size in any order, so min (and max) give the same result either way.\n\nOrder only matters when counting ways.' },
    { id: 'uk-9', front: 'Why greedy fails for Coin Change', back: 'Largest-coin-first is optimal only for some coin systems, such as 1, 5, 10, 25.\n\nCoins [1, 3, 4], amount 6: greedy 4 + 1 + 1 = 3 coins, optimal 3 + 3 = 2 coins.' },
    { id: 'uk-10', front: 'Pseudo-polynomial time', back: 'O(n × T) grows with the value T, not with its number of digits. One more digit in T makes the table ten times longer.' },
    { id: 'uk-11', front: 'Base cases by question type', back: 'Fewest pieces: dp[0] = 0, rest Infinity\nCount ways: dp[0] = 1, rest 0\nCan the total be made: dp[0] = true, rest false\nMost value within capacity: all 0' },
    { id: 'uk-12', front: 'Why dp[0] = 1 when counting', back: 'There is exactly one way to make 0: take nothing.\n\nEvery way to make a is a way to make a - c followed by c, so every count traces back to that single empty way.' },
    { id: 'uk-13', front: 'Exactly full vs at most the capacity', back: 'An exactly-full table (dp[0] = 0, the rest -Infinity) scores a total only when real items fill it.\n\nThe best within capacity C is then max(dp[0..C]). Starting every cell at 0 gives that directly, because a 0 lets the spare capacity stay empty.' },
    { id: 'uk-14', front: 'Recovering which coins were used', back: 'Store choice[a] = the coin that set dp[a]. Walk back: a → a - choice[a] until 0.\n\nO(amount) extra space.' },
    { id: 'uk-15', front: 'Bounded knapsack (k copies of an item)', back: 'Neither 0/1 nor unbounded. Split the k copies into bundles of 1, 2, 4, ... plus a remainder, then run 0/1 knapsack on the bundles.' },
    { id: 'uk-16', front: 'Spotting unbounded vs 0/1 in a statement', back: '"Unlimited", "any number of times", "reuse allowed", "infinite supply" → unbounded.\n\n"Each at most once", "choose a subset" → 0/1.' },
    { id: 'uk-17', front: 'Coin Change\n\nGiven coin values and an amount, find the fewest coins that add up to the amount, or -1 if it cannot be made.', back: 'dp[a] = min(dp[a - c] + 1) over coins c ≤ a. dp[0] = 0, rest Infinity.\n\nTime: O(n × amount), Space: O(amount)' },
    { id: 'uk-18', front: 'Coin Change II\n\nCount the different multisets of coins that add up to the amount; order does not matter.', back: 'Coins outside, amounts inside: dp[a] += dp[a - c], dp[0] = 1.\n\nTime: O(n × amount), Space: O(amount)' },
    { id: 'uk-19', front: 'Combination Sum IV\n\nCount the ordered sequences of numbers from a list, reuse allowed, that add up to a target.', back: 'Totals outside, numbers inside: dp[t] += dp[t - x], dp[0] = 1.\n\nTime: O(n × target), Space: O(target)' },
    { id: 'uk-20', front: 'Perfect Squares\n\nFind the fewest perfect squares that add up to n.', back: 'Items are 1, 4, 9, ... ≤ n. dp[i] = min(dp[i - s] + 1).\n\nTime: O(n√n), Space: O(n)' },
    { id: 'uk-21', front: 'Integer Break\n\nSplit n into at least two positive parts and maximize their product.', back: 'dp[i] = max over j of j × max(i - j, dp[i - j]).\n\nTime: O(n²). Shortcut: use as many 3s as possible, and a 4 instead of 3 + 1.' },
    { id: 'uk-22', front: 'Integer Break: why max(i - j, dp[i - j])?', back: 'dp[i] forces at least two parts, so dp[3] = 2. A remaining 3 may also stay whole and is worth 3. Compare both.' },
    { id: 'uk-23', front: 'Rod Cutting\n\nA piece of length L sells for price[L]. Cut a rod of length n to maximize the revenue.', back: 'Item = piece length L with value price[L], unlimited copies.\n\ndp[i] = max over L ≤ i of price[L] + dp[i - L]\n\nTime: O(n²), Space: O(n)' },
    { id: 'uk-24', front: 'Minimum Cost For Tickets\n\nGiven travel days and prices of 1-day, 7-day and 30-day passes, find the cheapest way to cover every travel day.', back: 'dp[d] = cheapest cover of days 1..d.\nNo travel: dp[d] = dp[d - 1]\nTravel: min(dp[d-1] + c1, dp[d-7] + c7, dp[d-30] + c30), indexes clamped at 0.\n\nTime: O(last day)' },
    { id: 'uk-25', front: 'Count Ways to Build Good Strings\n\nStarting from an empty string, each move appends a block of zero "0"s or a block of one "1"s; count the strings whose length is between low and high.', back: 'Different move orders give different strings, so count ordered sequences of the two block sizes: dp[L] = dp[L - zero] + dp[L - one], dp[0] = 1. Sum dp[low..high], mod 10^9 + 7.\n\nTime: O(high), Space: O(high)' },
    { id: 'uk-26', front: 'Number of Dice Rolls With Target Sum\n\nRoll n dice with faces 1 to k and count the ordered outcomes whose faces add up to target.', back: 'Ordered pieces, but exactly n of them, so the dice used join the state: dp[d][t] = sum of dp[d - 1][t - f] for f = 1..k, dp[0][0] = 1. Keep two rows.\n\nTime: O(n × target × k), Space: O(target)' },
    { id: 'uk-27', front: 'Combination Sum\n\nList every combination of candidates, reuse allowed, that sums to a target.', back: 'Backtracking: at index i, take candidates[i] again (stay on i) or move to i + 1.\n\nSame choice as unbounded knapsack, but listing needs a search; the output can be exponential.' },
    { id: 'uk-28', front: 'Maximum Ribbon Pieces\n\nCut a ribbon of length n into pieces of allowed lengths, using all of it, and maximize the number of pieces.', back: 'Exactly full: dp[0] = 0, rest -Infinity.\ndp[i] = max(dp[i - len] + 1) over allowed lengths.\n\n-Infinity at the end means it cannot be done. Time: O(n × lengths)' },
    { id: 'uk-29', front: 'Largest Number From Painted Digits\n\nDigit d costs cost[d] to paint. Using exactly the budget, write the largest possible number.', back: 'Exactly-full unbounded DP: dp[t] = most digits costing exactly t.\n\nThen fill positions left to right, each with the largest d where dp[t - cost[d]] == dp[t] - 1.\n\nTime: O(9 × budget)' },
    { id: 'uk-30', front: 'Coin Change on coins [3, 5], amount 9: what goes wrong with greedy?', back: 'Greedy takes 5, leaves 4, takes 3, leaves 1 and gets stuck.\n\nThe DP finds 3 + 3 + 3. Greedy can miss a solution entirely, not just the best one.' },
  ],
  quizQuestions: [
    {
      id: 'uk-q1',
      question: 'Each coin value may be used any number of times. In the one-array table for fewest coins, with coins in the outer loop, which way should the amount loop run?',
      options: [
        'From the amount down to the coin, like 0/1 knapsack',
        'From the coin up to the amount',
        'Either way, the result is the same',
        'Down for small coins and up for large coins',
      ],
      correctAnswer: 1,
      explanation: 'Going upward lets dp[a - c] already include copies of coin c from this same pass, which is exactly what reuse means. Going downward reads only values from before the coin, so each coin could be used at most once.',
    },
    {
      id: 'uk-q2',
      question: 'Coin Change with coins [1, 3, 4] and amount 6. What is the fewest number of coins?',
      options: ['3', '-1', '1', '2'],
      correctAnswer: 3,
      explanation: '3 + 3 uses two coins. dp[6] = min(dp[5] + 1, dp[3] + 1, dp[2] + 1) = min(3, 2, 3) = 2.',
    },
    {
      id: 'uk-q3',
      question: 'Coins [1, 2] and amount 4. How many combinations are there if order does not matter?',
      options: ['5', '4', '3', '2'],
      correctAnswer: 2,
      explanation: '{1,1,1,1}, {1,1,2} and {2,2}. With coins in the outer loop the table ends as [1, 1, 2, 2, 3].',
    },
    {
      id: 'uk-q4',
      question: 'Coins [1, 2] and amount 4 again, but now 1+1+2, 1+2+1 and 2+1+1 count as different. How many ways?',
      options: ['5', '3', '4', '8'],
      correctAnswer: 0,
      explanation: 'With totals in the outer loop, dp = [1, 1, 2, 3, 5]: 1111, 112, 121, 211, 22.',
    },
    {
      id: 'uk-q5',
      question: 'A Coin Change II solution (count combinations) puts amounts in the outer loop and coins in the inner loop. What happens?',
      options: [
        'It returns the same count, just more slowly',
        'It misses combinations that reuse a coin',
        'It counts each combination exactly twice',
        'It counts ordered sequences instead',
      ],
      correctAnswer: 3,
      explanation: 'Amounts outside lets any coin be the last piece at every total, so it counts ordered sequences. For coins [1, 2] and amount 4 it returns 5 instead of 3. The overcount is not a fixed factor.',
    },
    {
      id: 'uk-q6',
      question: 'What is the time complexity of Coin Change with n coin values and amount A?',
      options: ['O(n × A)', 'O(A log n)', 'O(n^A)', 'O(n + A)'],
      correctAnswer: 0,
      explanation: 'There are A + 1 cells and each one tries all n coins.',
    },
    {
      id: 'uk-q7',
      question: 'Why is O(n × A) for Coin Change called pseudo-polynomial?',
      options: [
        'The table needs O(A) memory as well as time',
        'The inner loop often stops early in practice',
        'It is exponential in the digit count of A',
        'n can be larger than A for some inputs',
      ],
      correctAnswer: 2,
      explanation: 'The input stores A in about log A digits. A table with A cells is exponential in that length, even though the formula looks polynomial.',
    },
    {
      id: 'uk-q8',
      question: 'Fewest coins with coins [2] and amount 3. dp starts as [0, Infinity, Infinity, Infinity]. What should the function return?',
      options: ['Infinity', '-1', '0', '2'],
      correctAnswer: 1,
      explanation: 'dp[3] stays Infinity because 3 cannot be made from 2s. Infinity must be converted to the failure value -1 before returning.',
    },
    {
      id: 'uk-q9',
      question: 'Coins [1, 3, 4] and amount 6. How many coins does "always take the largest coin that fits" use?',
      options: ['2', '4', '6', '3'],
      correctAnswer: 3,
      explanation: 'Greedy takes 4, then 1 and 1: three coins. The optimum is 3 + 3, which is why Coin Change needs the DP.',
    },
    {
      id: 'uk-q10',
      question: 'Which of these is NOT an unbounded knapsack problem?',
      options: ['Perfect Squares', 'Coin Change Combinations', 'Partition Equal Subset Sum', 'Rod Cutting for Max Revenue'],
      correctAnswer: 2,
      explanation: 'Partition Equal Subset Sum uses each number at most once, so it is 0/1 knapsack with the capacity loop running downward. The others allow unlimited copies.',
    },
    {
      id: 'uk-q11',
      question: 'Integer Break uses dp[i] = max over j of j × max(i - j, dp[i - j]). What is dp[10]?',
      options: ['36', '30', '32', '81'],
      correctAnswer: 0,
      explanation: '10 = 3 + 3 + 4 gives 36. Splitting into 5 + 5 gives 25 and 2 + 2 + 3 + 3 gives 36 as well, but nothing beats 36.',
    },
    {
      id: 'uk-q12',
      question: 'In Integer Break, why does the recurrence use max(i - j, dp[i - j]) instead of dp[i - j] alone?',
      options: [
        'dp[i - j] is not computed yet when i is processed',
        'dp[i - j] forces a split; the rest may stay whole',
        'i - j is always larger than dp[i - j]',
        'It stops the same split from being counted twice',
      ],
      correctAnswer: 1,
      explanation: 'dp[x] is defined with at least two parts, so dp[3] = 2. But the part after j only needs to be one part, and 3 left whole is worth 3. The max covers both cases.',
    },
    {
      id: 'uk-q13',
      question: 'What is the fewest number of perfect squares that sum to 12?',
      options: ['4', '2', '1', '3'],
      correctAnswer: 3,
      explanation: '4 + 4 + 4. Greedy would take 9 first and need 9 + 1 + 1 + 1, four squares. No two squares sum to 12.',
    },
    {
      id: 'uk-q14',
      question: 'Cut a ribbon into allowed lengths, using all of it, to maximize the number of pieces. How should the dp array start?',
      options: [
        'Every cell at 0, including dp[0]',
        'dp[0] = 1 and every other cell at 0',
        'dp[0] = 0 and every other cell at -Infinity',
        'dp[0] = 0 and every other cell at Infinity',
      ],
      correctAnswer: 2,
      explanation: 'The total must be hit exactly and we maximize, so unreachable lengths must lose every max: -Infinity. Starting at 0 would treat leftover ribbon as free.',
    },
    {
      id: 'uk-q15',
      question: 'This code loops downward: for each coin c, for a from amount down to c, dp[a] = min(dp[a], dp[a - c] + 1). With coins [2] and amount 4, what does it return after converting Infinity to -1?',
      options: ['-1', '2', '1', '4'],
      correctAnswer: 0,
      explanation: 'Downward, dp[4] reads dp[2] before coin 2 has updated it, so it stays Infinity. Each coin is used at most once, and a single 2 cannot make 4. The upward loop returns 2.',
    },
    {
      id: 'uk-q16',
      question: 'Combination Sum IV with nums [1, 2, 3] and target 4 counts ordered sequences. What does it return?',
      options: ['4', '7', '6', '8'],
      correctAnswer: 1,
      explanation: '1111, 112, 121, 211, 22, 13, 31. The table is dp = [1, 1, 2, 4, 7]. Ignoring order would give 4.',
    },
    {
      id: 'uk-q17',
      question: 'Minimum Cost For Tickets with dp over calendar days. On a day with no travel, what is dp[d]?',
      options: ['0', 'dp[d - 1] + the 1-day price', 'min(dp[d - 7], dp[d - 30])', 'dp[d - 1]'],
      correctAnswer: 3,
      explanation: 'Nothing needs covering that day, so the cheapest cover up to d is the cheapest cover up to d - 1. Passes are only bought on travel days.',
    },
    {
      id: 'uk-q18',
      question: 'How can you report which coins an optimal Coin Change answer uses, with O(amount) extra space?',
      options: [
        'Record the coin that set each dp[a] and walk back',
        'Re-run the DP with the two loops swapped',
        'Read the coins directly out of dp[amount]',
        'Sort the coins and subtract the largest that fits',
      ],
      correctAnswer: 0,
      explanation: 'choice[a] records the last coin of the best solution for a. Following a → a - choice[a] until 0 lists the coins.',
    },
    {
      id: 'uk-q19',
      question: 'What is the space complexity of the one-array unbounded knapsack for n items and target T?',
      options: ['O(n × T)', 'O(T)', 'O(n)', 'O(1)'],
      correctAnswer: 1,
      explanation: 'Only one row of T + 1 cells is kept. The 2-D table would be O(n × T), but each row only reads itself and the row above, so one array is enough.',
    },
    {
      id: 'uk-q20',
      question: 'You must list every combination of candidates (reuse allowed) that sums to a target. What fits best?',
      options: [
        'The counting DP, read out from dp[target]',
        'Sort the candidates and use two pointers',
        'Backtracking that may stay on the same index',
        'Greedy from the largest candidate down',
      ],
      correctAnswer: 2,
      explanation: 'A count cannot be turned into the list. Backtracking with the same take-again-or-move-on choice generates each multiset exactly once.',
    },
  ],
};

export default category;
