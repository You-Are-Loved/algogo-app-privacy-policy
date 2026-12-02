import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'arrays-hashing',
  tagline: 'Remember what you have seen so every later question costs O(1).',
  intro:
    'Many array and string problems ask about pairs or groups of elements: is there a duplicate, which two values add up to a target, which words are anagrams of each other. The brute force compares every element with every other one, which is O(n^2). A hash map or hash set removes the inner loop. Instead of searching the earlier elements again, you store a summary of them as you scan and look the answer up in O(1) average time. One pass then costs O(n), paid for with O(n) extra memory.',
  whenToUse: [
    'You need to know whether a value, or a partner for it, appeared earlier: a duplicate, two values with a given sum.',
    'The answer depends on how many times things occur: anagrams, the first unique character, the most frequent values.',
    'Items must be grouped by something they share, such as the same letters or the same shape.',
    'The input is unsorted and the expected time is O(n), so sorting is too slow or loses the original positions.',
    'Only membership or counts matter, not the order of the elements.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A hash table turns each key into a slot number with a hash function, so insert, lookup and delete take O(1) time on average. When many keys collide in one slot, a lookup can degrade to O(n), but with built-in types that is rare. Keys must be **hashable**, which in Python means immutable: numbers, strings, and tuples of those. Convert a list with `tuple(...)` before using it as a key.',
    },
    {
      type: 'callout',
      title: 'The question to ask',
      text: 'Before writing a loop inside a loop, ask what the inner loop is searching for among the earlier elements. Store exactly that in a map, keyed by what you will look up later. The inner loop becomes one lookup.',
    },
    {
      type: 'p',
      text: 'Two Sum is the model. For each value `x`, the brute force searches the other elements for `target - x`. So store each value with its index as you go, and ask the map instead.',
    },
    {
      type: 'code',
      code: `def two_sum(nums, target):
    seen = {}                    # value -> index
    for i, x in enumerate(nums):
        need = target - x
        if need in seen:         # partner came earlier
            return [seen[need], i]
        seen[x] = i              # store after the check
    return []`,
      caption: 'Checking before storing means `x` is only paired with earlier values, never with itself.',
    },
    {
      type: 'steps',
      items: [
        '`nums = [6, 1, 9, 4, 3, 5]`, `target = 8`. `i = 0`: need 2, not in the map. Store `6 -> 0`.',
        '`i = 1`: need 7, missing. Store `1 -> 1`. `i = 2`: need -1, missing. Store `9 -> 2`.',
        '`i = 3`: need 4. The map has no 4 yet, because the current 4 is stored only after the check. Store `4 -> 3`.',
        '`i = 4`: need 5, missing. Store `3 -> 4`.',
        '`i = 5`: need 3, found at index 4. Return `[4, 5]`.',
      ],
    },
    {
      type: 'p',
      text: 'When the question is how many times something occurs, store counts instead of indexes. Two strings are anagrams exactly when every character has the same count in both. The first unique character is the first index whose count is 1, which needs a full counting pass before the scan.',
    },
    {
      type: 'code',
      code: `from collections import Counter

def is_anagram(s, t):
    if len(s) != len(t):
        return False
    count = Counter(s)
    for ch in t:
        count[ch] -= 1
        if count[ch] < 0:        # t has more of ch than s
            return False
    return True`,
      caption: 'Equal lengths and no count below zero mean every count ends at exactly zero.',
    },
    {
      type: 'p',
      text: 'To group items, map each one to a **canonical key**: a value that is equal for two items exactly when they belong in the same group. For anagrams the sorted word works, at O(k log k) for a word of length k. A tuple of 26 letter counts works in O(k). A map from key to list then builds every group in one pass.',
    },
    {
      type: 'code',
      code: `from collections import defaultdict

def group_anagrams(strs):
    groups = defaultdict(list)
    for word in strs:
        counts = [0] * 26
        for ch in word:
            counts[ord(ch) - ord('a')] += 1
        groups[tuple(counts)].append(word)  # tuple: hashable
    return list(groups.values())`,
    },
    {
      type: 'p',
      text: 'A set can also replace sorting. Longest Consecutive Sequence asks for the longest run of consecutive integers in an unsorted list in O(n), so sorting is too slow. Put every value in a set. A value `x` starts a run only if `x - 1` is missing, so count upward only from those starts.',
    },
    {
      type: 'code',
      code: `def longest_consecutive(nums):
    values = set(nums)
    best = 0
    for x in values:
        if x - 1 in values:      # not a run start: skip
            continue
        length = 1
        while x + length in values:
            length += 1
        best = max(best, length)
    return best`,
      caption: 'On `[100, 4, 200, 1, 3, 2]` only 100, 200 and 1 start runs, and the answer is 4.',
    },
    {
      type: 'callout',
      title: 'Why the nested loop is still O(n)',
      text: 'The `while` loop runs only from run starts, and every value belongs to exactly one run, so all the `while` steps together visit each value at most once. Without the start check, one long run would be walked from each of its values: O(n^2).',
    },
    {
      type: 'p',
      text: 'Two classic problems here need no hash map. **Product of Array Except Self** multiplies the product of everything left of `i` by the product of everything right of `i`, a technique covered in Prefix Sums. **Encode and Decode Strings** packs a list of strings into one string. A delimiter alone fails because it can appear inside a string, so write each length first and let the decoder count characters.',
    },
    {
      type: 'code',
      code: `def encode(strs):
    return ''.join(f'{len(s)}#{s}' for s in strs)

def decode(data):
    out, i = [], 0
    while i < len(data):
        j = data.index('#', i)       # end of the length
        n = int(data[i:j])
        out.append(data[j + 1:j + 1 + n])
        i = j + 1 + n                # jump past the string
    return out`,
      caption: '`["a#b", ""]` encodes to `3#a#b0#` and decodes back exactly.',
    },
  ],
  complexity: {
    time: 'O(n) average',
    space: 'O(n)',
    note: 'Each lookup is O(1) on average and O(n) in the worst case when keys collide. Grouping n strings of length k costs O(n * k) with count keys and O(n * k log k) with sorted keys.',
  },
  variations: [
    {
      name: 'Seen set and last-seen index',
      idea: 'A set answers whether a value appeared before, which is all Contains Duplicate and order-keeping dedup need, and it gives the O(1) membership tests behind Longest Consecutive Sequence. When distance matters, store the last index of each value instead: the nearest earlier copy is the last one, so a repeat within `k` positions exists exactly when `i - last[x] <= k`.',
      problems: ['contains-duplicate', 'dedup-keep-order', 'repeat-within-reach', 'longest-consecutive'],
    },
    {
      name: 'Complements and pair counts',
      idea: 'To count pairs, keep a count per key and add the number of earlier partners before recording the current value. The partner can be the same value, `target - x`, or a remainder: `x` pairs with earlier values whose remainder is `(-x) % k`. For four lists, count every `a + b`, then look up `-(c + d)`: O(n^2) instead of O(n^4).',
      code: `def count_pairs_divisible_sum(nums, k):
    count = {}                   # remainder -> how many so far
    pairs = 0
    for x in nums:
        pairs += count.get((-x) % k, 0)  # earlier partners
        r = x % k
        count[r] = count.get(r, 0) + 1
    return pairs`,
      problems: ['two-sum', 'count-matching-pairs', 'pairs-summing-to-a-multiple', 'four-list-zero-sum-tuples'],
    },
    {
      name: 'Frequency maps and buckets',
      idea: 'Count first, then answer from the counts: enough letters for a ransom note, cows as the sum of `min(secret count, guess count)` per digit, the first index whose count is 1. For the `k` most frequent values, every count is at most `n`, so values can go into buckets indexed by count and be read from the top. The Top K Elements pattern shows that bucket pass and the heap alternative.',
      problems: ['valid-anagram', 'ransom-note', 'first-non-repeating-character', 'bulls-and-cows', 'top-k-frequent'],
    },
    {
      name: 'Grouping by a canonical key',
      idea: 'Pick a key that ignores exactly what the grouping ignores. Shifted strings ignore the starting letter, so the key is the tuple of gaps between neighbors, taken mod 26 so that `az` and `ba` match. Words with the same letter set ignore counts and order, so the key is the sorted distinct letters. Counting groups is just counting distinct keys.',
      code: `def group_shifted_strings(strings):
    groups = {}
    for s in strings:
        # gaps between neighbors survive a shift of every letter
        key = tuple((ord(b) - ord(a)) % 26 for a, b in zip(s, s[1:]))
        groups.setdefault(key, []).append(s)
    return list(groups.values())`,
      problems: ['group-anagrams', 'anagram-group-count', 'group-shifted-strings', 'group-by-letter-set'],
    },
    {
      name: 'One-to-one mapping with two maps',
      idea: 'Word Pattern and same-shape strings ask for a one-to-one mapping: each letter maps to one word, and no two letters share a word. A single letter-to-word map catches a letter with two words but not two letters with one word, so keep the reverse map too and check both at every position.',
      problems: ['pattern-of-words', 'consistent-letter-swap'],
    },
    {
      name: 'Hash map plus recency order',
      idea: 'An LRU cache needs O(1) lookup by key and O(1) access to the least recently used key. A hash map gives the first, and a doubly linked list ordered by use gives the second, with the map pointing at list nodes. Python\'s `OrderedDict` is that pair in one object.',
      code: `from collections import OrderedDict

class LRUCache:
    def __init__(self, capacity):
        self.cap, self.data = capacity, OrderedDict()

    def get(self, key):
        if key not in self.data:
            return -1
        self.data.move_to_end(key)          # most recent now
        return self.data[key]

    def put(self, key, value):
        self.data[key] = value
        self.data.move_to_end(key)
        if len(self.data) > self.cap:
            self.data.popitem(last=False)   # least recent out`,
      problems: ['lru-cache'],
    },
  ],
  pitfalls: [
    'Storing the current value before looking up its partner. In Two Sum with `target = 2 * x`, `x` finds itself and the answer uses one index twice.',
    'Using a mutable value as a key. Python raises `TypeError: unhashable type` for a list, so convert it to a tuple. In JavaScript a `Map` compares arrays by identity, so build a string key instead.',
    'Joining counts into a string key without a separator. The counts `[1, 11]` and `[11, 1]` both become `111`, and two different groups merge.',
    'Counting runs from every value in Longest Consecutive Sequence. Without the `x - 1 not in values` check, a long run is walked again from each of its values and the time becomes O(n^2).',
    'Checking a one-to-one mapping with one map. `abba` against `dog dog dog dog` passes a letter-to-word check because two letters may share a word.',
  ],
};

export default article;
