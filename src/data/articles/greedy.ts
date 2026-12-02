import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'greedy',
  tagline: 'Make the best move now, and prove it never needs taking back.',
  intro:
    'A greedy algorithm builds its answer one decision at a time, takes whatever looks best at that moment, and never reconsiders. Trying every combination of decisions is exponential, and dynamic programming still pays for every state it stores. Greedy pays for one decision per step, so a solution is usually a sort plus a single pass. The price is a proof: a greedy rule is only correct when the best-looking move is always part of some optimal answer, and many plausible rules are not.',
  whenToUse: [
    'The answer is a sequence of decisions and an obvious best next step exists: the farthest jump, the earliest deadline, the most value per unit.',
    'Sorting by one key seems to settle the order of all decisions: end time, cost difference, ratio, height.',
    'A small search for counterexamples finds no case where the locally best step loses.',
    'The input is large (around 10^5 items or more) and a DP table over it would be too big.',
    'You must reach, cover or schedule something with the fewest steps, stops or resources.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Two properties make greedy correct. The **greedy-choice property**: some optimal answer begins with the greedy choice. **Optimal substructure**: after that choice, what remains is a smaller instance of the same problem. When both hold, applying the same rule to what remains is optimal too, and by induction so is the whole answer.',
    },
    {
      type: 'callout',
      title: 'The exchange argument',
      text: 'Take any optimal answer. Find the first decision where it differs from the greedy one and swap in the greedy decision. If the result is still valid and no worse, an optimal answer agrees with greedy one step further. Repeat until they agree everywhere.',
    },
    {
      type: 'p',
      text: 'Here is one proof in full. `2n` people fly to office A or B, `n` to each, and person `i` costs `a_i` or `b_i`. Sort by `d_i = a_i - b_i` and send the first half to A. Suppose an optimal plan sends some person `p` to B while a person `q` with a larger difference goes to A. Swapping the two changes the cost by `d_p - d_q`, which is zero or negative. The swap never hurts, so repeating it reaches the sorted split.',
    },
    {
      type: 'code',
      code: `def two_city_cost(costs):
    costs = sorted(costs, key=lambda c: c[0] - c[1])
    n = len(costs) // 2
    return sum(a for a, _ in costs[:n]) + sum(b for _, b in costs[n:])`,
      caption: 'Sort by how much choosing A saves, then split down the middle.',
    },
    {
      type: 'p',
      text: 'Many greedy solutions keep one running value instead of sorting. In Jump Game each value is the longest jump from its index, and shorter jumps are allowed. So every index up to the farthest point reached so far is reachable, and the single number `farthest` stands for every path at once.',
    },
    {
      type: 'code',
      code: `def can_jump(nums):
    farthest = 0
    for i, step in enumerate(nums):
        if i > farthest:
            return False              # nothing reaches i
        farthest = max(farthest, i + step)
    return True`,
    },
    {
      type: 'steps',
      items: [
        '`[2, 3, 1, 1, 4]`: at `i = 0`, `farthest = 0 + 2 = 2`.',
        'At `i = 1`, `1 + 3 = 4` reaches the last index. Every later index is within reach, so the answer is `True`.',
        '`[3, 2, 1, 0, 4]`: indices 0 to 3 each give `i + nums[i] = 3`, so `farthest` stays 3.',
        'At `i = 4` the index is beyond `farthest = 3`. No jump passes the 0 at index 3, so the answer is `False`.',
      ],
    },
    {
      type: 'p',
      text: 'Jump Game II asks for the fewest jumps. Think of BFS where level `k` holds every index whose fewest jumps is `k`. Those indices form a contiguous window, so no queue is needed: scan the current window while recording the farthest reach, and when the scan hits the window\'s end, take one jump and let the next window end at that reach.',
    },
    {
      type: 'code',
      code: `def jump(nums):
    jumps, end, farthest = 0, 0, 0
    for i in range(len(nums) - 1):    # never jump from the last index
        farthest = max(farthest, i + nums[i])
        if i == end:                  # this level is used up
            jumps += 1
            end = farthest
    return jumps`,
      caption: '`[2, 3, 1, 1, 4]` takes 2 jumps: index 0 to 1, then 1 to 4.',
    },
    {
      type: 'p',
      text: 'Gas Station uses a reset. If total gas is below total cost, no start works. Otherwise drive from a candidate start and track the tank. If it goes negative on the way to station `i + 1`, the start fails, and so does every station between it and `i`: the start reached each of them with a tank of zero or more, so beginning there with an empty tank cannot get further. The next candidate is `i + 1`, and the start that survives is also the smallest valid one.',
    },
    {
      type: 'code',
      code: `def can_complete_circuit(gas, cost):
    if sum(gas) < sum(cost):
        return -1
    start, tank = 0, 0
    for i in range(len(gas)):
        tank += gas[i] - cost[i]
        if tank < 0:                  # cannot reach i + 1
            start, tank = i + 1, 0
    return start`,
    },
    {
      type: 'p',
      text: 'Partition Labels uses last occurrences. A part that contains a letter must reach at least that letter\'s last index. Scan while stretching the current end to the last index of each letter seen. When the scan reaches the end, nothing inside the part appears later, so cutting there is safe, and cutting as early as possible gives the most parts.',
    },
    {
      type: 'code',
      code: `def partition_labels(s):
    last = {c: i for i, c in enumerate(s)}
    sizes, start, end = [], 0, 0
    for i, c in enumerate(s):
        end = max(end, last[c])
        if i == end:                  # nothing here appears later
            sizes.append(end - start + 1)
            start = i + 1
    return sizes`,
    },
    {
      type: 'callout',
      title: 'When greedy fails',
      text: 'Coins `[1, 7, 10]` and amount 14: largest-first takes `10 + 1 + 1 + 1 + 1`, five coins, while `7 + 7` needs two. The 10 looked best and blocked the better pair. Test a greedy rule against brute force on small inputs before trusting it. If a counterexample appears, the problem needs dynamic programming.',
    },
    {
      type: 'p',
      text: 'Keeping the most non-overlapping intervals, or bursting balloons with the fewest arrows, is the textbook exchange argument with end times; Merge Intervals covers it. Maximum Subarray is often filed under greedy as well and is covered by Kadane\'s Algorithm.',
    },
  ],
  complexity: {
    time: 'O(n log n)',
    space: 'O(1) to O(n)',
    note: 'The sort dominates. Scans that keep one running value, such as the farthest reach or the gas tank, are O(n) with O(1) extra space. Heap-based variants are O(n log n).',
  },
  variations: [
    {
      name: 'Farthest reach',
      idea: 'One running maximum summarizes every path. It answers whether the end is reachable, how far you can get, and, with levels, the fewest jumps. Patching coins uses the same idea: if every amount up to `reach` is payable and the next coin is at most `reach + 1`, the reach grows by that coin; otherwise add a coin worth `reach + 1`, which more than doubles it.',
      problems: ['jump-game', 'max-reachable-index', 'jump-game-ii', 'fill-the-coin-gaps'],
    },
    {
      name: 'Running total with a reset',
      idea: 'A prefix sum that must stay non-negative. When it drops below zero, no start inside the failed stretch can work, so restart after it. A separate total decides whether any answer exists at all.',
      problems: ['gas-station', 'can-finish-circuit'],
    },
    {
      name: 'Sort by the right key, then sweep',
      idea: 'Once sorted, each item is decided in one look. Split people between two cities by cost difference, load boxes by units per box, match workers and tasks smallest first with two pointers. Queue reconstruction sorts by height descending and inserts each person at index `k`. For unique letter counts, lower each count until it is unused.',
      problems: ['two-office-offsites', 'load-the-delivery-van', 'max-tasks-assigned', 'queue-reconstruction-by-height', 'one-of-a-kind-letter-counts'],
    },
    {
      name: 'Counters and last occurrences',
      idea: 'A count or a last index per value lets each step be decided locally. Partition labels stretches each part to the last occurrence of its letters. In hand of straights, the smallest card left must start a group. When making change, spend a $10 before three $5 bills, because a $5 is useful in more situations.',
      problems: ['partition-labels', 'hand-of-straights', 'snack-stand-change'],
    },
    {
      name: 'Neighbour rules and two passes',
      idea: 'Each decision depends only on adjacent values. With unlimited trades, collect every daily rise. For the longest zigzag, count changes of direction. When a rule involves both neighbours, as in Candy, a left-to-right pass fixes the left side, a right-to-left pass fixes the right side, and taking the max keeps both.',
      code: `def candy(ratings):
    n = len(ratings)
    c = [1] * n
    for i in range(1, n):             # beat a lower left neighbour
        if ratings[i] > ratings[i - 1]:
            c[i] = c[i - 1] + 1
    for i in range(n - 2, -1, -1):    # beat a lower right neighbour
        if ratings[i] > ratings[i + 1]:
            c[i] = max(c[i], c[i + 1] + 1)
    return sum(c)`,
      problems: ['candy-distribution', 'best-time-stock-ii', 'longest-zigzag-pick'],
    },
    {
      name: 'Defer the choice with a heap',
      idea: 'Keep every option you have passed in a heap and commit to the best one only when forced. For refueling, the car burns one unit per mile from mile 0, so the total fuel taken in so far is exactly the farthest mile it can reach; the code keeps that total in `fuel`. Events go in a min-heap by end day, and crews in a max-heap by quality. Courses sorted by last day keep their durations in a max-heap, and the longest is dropped whenever the schedule runs late.',
      code: `import heapq

def min_refuel_stops(target, fuel, stations):
    passed, stops, i = [], 0, 0       # max-heap via negated fuel
    while fuel < target:
        while i < len(stations) and stations[i][0] <= fuel:
            heapq.heappush(passed, -stations[i][1])
            i += 1
        if not passed:
            return -1                 # stuck, nothing left to take
        fuel -= heapq.heappop(passed)  # best station passed so far
        stops += 1
    return stops`,
      problems: ['minimum-refueling-stops', 'max-events-attended', 'cheapest-crew'],
    },
  ],
  pitfalls: [
    'Trusting a rule because it passes the examples. Largest-coin-first works for `[1, 5, 10, 25]` and fails for `[1, 7, 10]`. Compare with brute force on small inputs.',
    'In Jump Game, updating `farthest` from an index that is already unreachable. Check `i > farthest` before using `nums[i]`.',
    'In Jump Game II, looping `i` up to `n - 1`. Arriving at the last index can trigger `i == end` and count a jump that is never taken.',
    'In Gas Station, trying every start in O(n^2), or skipping the total check and returning a start when no loop is possible.',
    'Sorting by the wrong key: cost to A instead of the difference between A and B, or start time instead of end time when keeping the most non-overlapping intervals.',
    'Doing Candy in one pass. A child who beats its right neighbour is only fixed by the right-to-left pass.',
  ],
};

export default article;
