import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'bitwise-xor',
  tagline: 'Pairs cancel to zero, so one pass finds what is left over.',
  intro:
    'XOR compares two numbers bit by bit and keeps a 1 wherever the bits differ. Any value XORed with itself is 0, so XORing a whole list wipes out everything that appears an even number of times. The brute force is a hash map of counts or a sort, which costs O(n) extra memory or O(n log n) time. XOR does the same job in one pass with a single integer of state.',
  whenToUse: [
    'Every value appears twice (or an even number of times) except one or two values.',
    'One value is missing from, or duplicated in, a known range such as `0..n`.',
    'The statement demands O(1) extra space where a hash set would be the obvious answer.',
    'You need the XOR of many index ranges, or the number of positions where two numbers differ.',
    'You are asked to maximize an XOR value over pairs or subsets.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Treat XOR as addition without carry. Each bit column is handled on its own, and the result bit is 1 when that column has seen an odd number of 1s. Parity does not care about order, which is why `a ^ b ^ a` equals `b` no matter how the values are arranged. It also means a value seen twice adds two 1s to each of its columns and changes nothing.',
    },
    {
      type: 'callout',
      title: 'Invariant',
      text: 'After any prefix of the input, bit `k` of the accumulator is 1 exactly when an odd number of the values seen so far have bit `k` set. Values that have appeared an even number of times contribute nothing.',
    },
    {
      type: 'code',
      code: `def single_number(nums):
    acc = 0
    for x in nums:
        acc ^= x      # a second copy of x undoes the first
    return acc`,
      caption: 'Every value appears twice except one.',
    },
    {
      type: 'steps',
      items: [
        'Input `[4, 1, 2, 1, 2]`. Start with `acc = 000`.',
        'XOR 4 (`100`): `acc = 100`.',
        'XOR 1 (`001`): `acc = 101`.',
        'XOR 2 (`010`): `acc = 111`.',
        'XOR 1 again: the low bit flips back, `acc = 110`.',
        'XOR 2 again: the middle bit flips back, `acc = 100`, which is 4.',
      ],
    },
    {
      type: 'p',
      text: 'With **two** unpaired values `a` and `b`, the full XOR gives `a ^ b`, which is not either answer. It is still useful. Because `a != b`, the result is not zero, and every 1 bit in it marks a position where `a` and `b` disagree. Pick one such bit and split the list by it. `a` and `b` land in different groups, and both copies of every paired value land in the same group because equal values have equal bits. Each group is now the one-unpaired-value problem.',
    },
    {
      type: 'code',
      code: `def two_singles(nums):
    x = 0
    for v in nums:
        x ^= v            # x == a ^ b
    low = x & -x          # lowest bit where a and b differ
    a = b = 0
    for v in nums:
        if v & low:
            a ^= v        # group with that bit set
        else:
            b ^= v        # group with that bit clear
    return sorted([a, b])`,
      caption: '`x & -x` isolates the lowest set bit.',
    },
    {
      type: 'p',
      text: 'Trace it on `[1, 2, 1, 3, 2, 5]`. The full XOR is `3 ^ 5 = 6`, binary `110`, so `low` is `010`. The values with that bit set are 2, 3, 2, which XOR to 3. The rest are 1, 1, 5, which XOR to 5.',
    },
    {
      type: 'p',
      text: 'The same cancelling works when the pairs are not in the input at all. To find the number missing from `0..n`, XOR every index together with every value. Each number that is present meets its matching index and cancels. The missing number has an index but no value, so it is the only thing left.',
    },
    {
      type: 'code',
      code: `def missing_number(nums):
    acc = len(nums)       # index n has no slot in the loop
    for i, x in enumerate(nums):
        acc ^= i ^ x
    return acc`,
      caption: 'Unlike the sum formula, this cannot overflow in fixed-width languages.',
    },
    {
      type: 'callout',
      title: 'Where XOR stops working',
      text: 'XOR only tracks odd versus even. If the repeats come in threes, an XOR of everything mixes the answer with the triples. Count the 1s in each bit column and take the count modulo 3 instead.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    note: 'Per-bit techniques multiply the time by the word size, usually 32, which is still linear.',
  },
  variations: [
    {
      name: 'Two unpaired values',
      idea: 'XOR everything to get `a ^ b`, then use any set bit of that result to split the input into two groups. Each group has exactly one unpaired value, so a second pass of XOR per group returns both answers.',
      problems: ['the-two-loners'],
    },
    {
      name: 'Missing value in a range',
      idea: 'The pairs are made from indices and values instead of two copies in the list. XOR every index `0..n` with every element. Whatever does not find a partner is the missing value.',
      problems: ['missing-number'],
    },
    {
      name: 'Repeats in threes: count bits',
      idea: 'Parity is no longer enough, so keep a count per bit column and reduce it modulo 3. A column whose count is not a multiple of 3 belongs to the single value. In Python the sign bit must be restored by hand because integers are unbounded.',
      code: `def single_in_triples(nums):
    ans = 0
    for k in range(32):
        ones = sum((x >> k) & 1 for x in nums)
        if ones % 3:
            ans |= 1 << k
    if ans >= 1 << 31:    # restore the sign
        ans -= 1 << 32
    return ans`,
      problems: ['single-number-iii'],
    },
    {
      name: 'Prefix XOR for range queries',
      idea: 'XOR is its own inverse, so a prefix array works the same way as prefix sums. `pre[r + 1] ^ pre[l]` cancels everything before `l` and leaves the XOR of `nums[l..r]`. Each query becomes O(1) after an O(n) build.',
      code: `def range_xor(nums, queries):
    pre = [0]
    for x in nums:
        pre.append(pre[-1] ^ x)
    return [pre[r + 1] ^ pre[l] for l, r in queries]`,
      problems: ['range-xor-queries'],
    },
    {
      name: 'Maximize XOR from the top bit down',
      idea: 'A higher bit outweighs all lower bits combined, so decide bits greedily from the most significant end. For each bit, assume it can be 1 and test whether two prefixes exist whose XOR equals the candidate. The test uses the rule that `a ^ b == c` implies `a ^ c == b`, which turns it into a set lookup.',
      code: `def max_xor(nums):
    best = 0
    for k in range(31, -1, -1):
        want = (best >> k) | 1      # try to set bit k
        seen = {x >> k for x in nums}
        if any(p ^ want in seen for p in seen):
            best |= 1 << k
    return best`,
      problems: ['max-xor-pair'],
    },
  ],
  pitfalls: [
    'Using XOR when the repeat count is odd. Three copies of a value do not cancel, they leave one copy behind.',
    'Starting the accumulator at the first element and then XORing that element again in the loop, which cancels it.',
    'Returning `a ^ b` for the two-unpaired problem. You still have to split on a differing bit to separate them.',
    'Writing `v & low == 0` in Python. `==` binds tighter than `&`, so this evaluates `low == 0` first. Use parentheses or rely on truthiness.',
    'Forgetting that Python integers have no fixed width. Bit-counting code that rebuilds a negative answer from 32 bits must subtract `1 << 32` when bit 31 is set.',
  ],
};

export default article;
