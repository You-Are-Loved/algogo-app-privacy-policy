import { Category } from '../../types';

const category: Category = {
  id: 'arrays-hashing',
  name: 'Arrays & Hashing',
  slug: 'arrays-hashing',
  description: 'Trade memory for speed with hash maps and sets: counting, grouping and instant lookups.',
  icon: 'grid-outline',
  color: '#0984E3',
  colorDark: '#0870C4',
  premium: true,
  learnContent: [
    {
      id: 'hash-intro',
      title: 'What is Arrays & Hashing?',
      content:
        'Many array and string problems get fast once you remember what you have already seen. A hash map (or hash set) stores keys so that insert, lookup and delete take O(1) time on average.\n\nThe brute force for "find a pair", "find a duplicate" or "group equal items" compares every element with every other one: O(n²). With a hash map, each element asks one O(1) question about everything before it, so a single pass costs O(n). The price is O(n) extra memory.\n\nThe O(1) is an average. If many keys collide in the same slot, one lookup can cost O(n), which is rare with built-in hash functions.',
    },
    {
      id: 'hash-when',
      title: 'When to Use',
      content:
        'Reach for a hash map or set when:\n• You need to know whether a value appeared before (duplicates, repeats within k positions)\n• Each element needs a partner: two values that add up to a target\n• The answer depends on counts: anagrams, most frequent, first unique\n• Items must be grouped by something they share\n• The input is unsorted and the target time is O(n)\n\nIf extra memory is not allowed, sorting first is the usual alternative: O(n log n) time, and equal values end up next to each other.',
    },
    {
      id: 'hash-lookup',
      title: 'Seen Sets and Complement Lookups',
      content:
        'Scan left to right and keep a set or map of what came before. For duplicates, ask "is x already in the set?" For Two Sum, ask "is target - x already in the map?", where the map stores value → index.\n\nLook up before you insert. Then x is only paired with earlier elements and can never pair with itself when target = 2x.',
      codeExample: `function twoSum(nums, target) {
  const seen = new Map(); // value -> index
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    // Partner seen earlier? Then we are done
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i); // Store only after the check
  }
  return [];
}
// twoSum([6, 1, 9, 4, 3, 5], 8) → [4, 5]`,
    },
    {
      id: 'hash-count',
      title: 'Counting Frequencies',
      content:
        'A frequency map (value → how many times it appears) turns many string questions into count checks:\n• Valid Anagram: every character has the same count in both strings\n• Ransom Note: the magazine has at least as many of each letter as the note needs\n• First Unique Character: count everything first, then return the first index whose count is 1\n\nFor the k most frequent values, counts are at most n, so values can go into buckets indexed by count and be read from the highest bucket down. That is O(n) without a heap (see Top K Elements).',
      codeExample: `function firstUniqChar(s) {
  const count = new Map();
  // Pass 1: count every character
  for (const ch of s) count.set(ch, (count.get(ch) || 0) + 1);
  // Pass 2: first index whose character appears once
  for (let i = 0; i < s.length; i++) {
    if (count.get(s[i]) === 1) return i;
  }
  return -1;
}
// firstUniqChar("swiss") → 1 ("w")
// firstUniqChar("aabb")  → -1`,
    },
    {
      id: 'hash-group',
      title: 'Grouping by a Canonical Key',
      content:
        'To group items that are "the same" in some sense, map each item to a canonical key: a value that is equal exactly when two items belong together. A map from key to list then builds every group in one pass.\n• Anagrams: the sorted word, or the 26 letter counts\n• Shifted strings: the gaps between neighboring letters, mod 26\n• Same letter set: the sorted distinct letters\n\nIn JavaScript a Map compares arrays by reference, so turn an array key into a string. Use a separator: without one, counts [1, 11] and [11, 1] both become "111".',
      codeExample: `function groupAnagrams(strs) {
  const groups = new Map(); // key -> words with that key
  for (const word of strs) {
    const counts = new Array(26).fill(0);
    for (const ch of word) counts[ch.charCodeAt(0) - 97]++;
    const key = counts.join('#'); // Same counts, same key
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(word);
  }
  return [...groups.values()];
}
// ["eat","tea","tan","ate","nat","bat"]
// → [["eat","tea","ate"], ["tan","nat"], ["bat"]]`,
    },
    {
      id: 'hash-tips',
      title: 'Tips & Applications',
      content:
        'Where it shows up:\n• Longest Consecutive Sequence: put the values in a set and count upward only from x where x - 1 is missing, so each run is walked once\n• Encode and Decode Strings: write each string as its length, "#", then the text, so any character may appear inside\n• LRU Cache: a hash map for O(1) lookup plus a doubly linked list that keeps keys in order of use\n• Product of Array Except Self: products of everything left and right of i, no hashing needed (see Prefix Sums)\n• Subarray sum problems: hash earlier prefix sums (see Prefix Sums)\n\nKeys must be hashable. In Python, use tuples, not lists.\n\nTime: O(n) on average for one pass\nSpace: O(n) for the map or set',
    },
  ],
  flashcards: [
    { id: 'hash-1', front: 'Hash Map Operation Cost', back: 'Insert, lookup and delete are O(1) on average.\n\nWorst case O(n) when many keys collide in the same slot, which is rare with built-in hash functions.' },
    { id: 'hash-2', front: 'Hash Set vs Hash Map', back: 'Set: keys only. Answers "have I seen x?"\n\nMap: key → value. Answers "where did I see x?" or "how many x have I seen?"' },
    { id: 'hash-3', front: 'Which values can be Python dict or set keys?', back: 'Hashable (immutable) ones: int, str, tuples of hashables, frozenset.\n\nLists, dicts and sets cannot be keys. Convert a list with tuple(...) first.' },
    { id: 'hash-4', front: 'Canonical Key', back: 'A value computed from an item that is equal exactly when two items belong in the same group.\n\nAnagrams: sorted letters or a 26-count tuple.' },
    { id: 'hash-5', front: 'Hashing or Sorting?', back: 'Hashing: O(n) average time, O(n) extra space, original order kept.\n\nSorting: O(n log n) time, little extra space, equal values become neighbors.' },
    { id: 'hash-6', front: 'Two Sum: why look up before inserting?', back: 'So x is only paired with earlier elements.\n\nInserting first lets x find itself when target = 2x, returning one index twice.' },
    { id: 'hash-7', front: 'Frequency Map', back: 'Map from value to how many times it appears, built in one O(n) pass.\n\nPython: Counter(s). JS: m.set(x, (m.get(x) || 0) + 1).' },
    { id: 'hash-8', front: 'Bucket Sort by Frequency', back: 'Counts are between 1 and n, so make n + 1 buckets and put each value in bucket[count].\n\nRead buckets from high to low until k values are collected: O(n).' },
    { id: 'hash-9', front: 'Two Sum\n\nReturn the indices of the two numbers in an array that add up to a target.', back: 'One pass with a map value → index. For each x, look up target - x, then store x.\n\nTime: O(n), Space: O(n)' },
    { id: 'hash-10', front: 'Contains Duplicate\n\nDecide whether any value appears more than once in an array.', back: 'Seen set: return true the moment x is already in it.\n\nTime: O(n), Space: O(n). Sort and compare neighbors for O(n log n) with little extra space.' },
    { id: 'hash-11', front: 'Valid Anagram\n\nDecide whether one string is a rearrangement of the letters of another.', back: 'Different lengths → false. Count letters of s up and letters of t down; every count must end at 0.\n\nTime: O(n), Space: O(1) for 26 letters' },
    { id: 'hash-12', front: 'Group Anagrams\n\nCluster a list of words so that anagrams share a group.', back: 'Map from canonical key to list. Key = sorted word, O(k log k), or a 26-count tuple, O(k).\n\nTime: O(n · k) with count keys' },
    { id: 'hash-13', front: 'Group by Letter Set\n\nGroup words that use exactly the same distinct letters, ignoring order and repeats.', back: 'Key = the sorted distinct letters, "".join(sorted(set(w))). "aab" and "ba" both get the key "ab".\n\nTime: O(total characters); each key sorts at most 26 letters.' },
    { id: 'hash-14', front: 'Encode and Decode Strings\n\nPack a list of arbitrary strings into one string and recover the exact list.', back: 'Write len + "#" + s for each string. To decode, read digits up to "#", then take exactly that many characters.\n\nSafe even when "#" appears inside a string.' },
    { id: 'hash-15', front: 'Subdomain Visit Count\n\nFrom entries like "900 mail.site.com", total the visits of every domain, counting each visit toward all of its parent domains too.', back: 'Map domain → total. Add each count to the full domain and to every suffix that starts after a ".": "site.com", then "com".\n\nTime: O(total characters × parts per domain)' },
    { id: 'hash-16', front: 'Longest Consecutive Sequence\n\nIn an unsorted array, find the length of the longest run of consecutive integers in O(n).', back: 'Put values in a set. Start counting only at x where x - 1 is not in the set, then step x + 1, x + 2, ...\n\nEach value is stepped over once in total: O(n)' },
    { id: 'hash-17', front: 'Ransom Note\n\nDecide whether one string can be built from the letters of another, using each letter at most once.', back: 'Count the magazine letters. For each note letter, fail if its count is 0, otherwise decrement.\n\nTime: O(m + n), Space: O(1) for 26 letters' },
    { id: 'hash-18', front: 'First Unique Character\n\nReturn the index of the first character that appears exactly once in a string.', back: 'Two passes: count every character, then scan for the first index whose count is 1.\n\nTime: O(n), Space: O(1) for a fixed alphabet' },
    { id: 'hash-19', front: 'Group Shifted Strings\n\nGroup strings that turn into each other when every letter is shifted by the same amount.', back: 'Key = gaps between neighboring letters, each taken mod 26. Shifting the whole string leaves the gaps unchanged.\n\n"az" and "ba" both have the gap 25.' },
    { id: 'hash-20', front: 'Valid Sudoku\n\nCheck that no digit repeats in any row, column or 3×3 box of a partly filled board.', back: 'One set per row, per column and per box. Box index = (r // 3) * 3 + c // 3.\n\nA digit already in any of its three sets → invalid.' },
    { id: 'hash-21', front: 'Word Pattern\n\nDecide whether the words of a sentence follow a letter pattern one-to-one.', back: 'Two maps: letter → word and word → letter. A conflict in either one → false. Check the lengths match first.\n\nOne map alone misses two letters sharing a word.' },
    { id: 'hash-22', front: 'Isomorphic Strings\n\nDecide whether one string turns into another by consistently replacing characters, with no two characters mapping to the same one.', back: 'A forward map and a reverse map, both checked at every position, exactly like Word Pattern.\n\nTime: O(n)' },
    { id: 'hash-23', front: 'Count Identical Pairs\n\nCount index pairs i < j with nums[i] == nums[j].', back: 'Scan once. Before recording x, add count[x] to the answer: x pairs with every earlier copy.\n\nEquivalent to summing c × (c - 1) / 2 over all counts.' },
    { id: 'hash-24', front: 'Nearby Duplicate\n\nDecide whether some value repeats at two indices at most k apart.', back: 'Map value → last index. At index i, if last[x] exists and i - last[x] <= k, return true. Then set last[x] = i.\n\nTime: O(n)' },
    { id: 'hash-25', front: 'LRU Cache\n\nDesign a fixed-size cache with O(1) get and put that evicts the least recently used key.', back: 'Hash map key → node, plus a doubly linked list ordered by use. Move a node to the front on each access, evict from the back.\n\nPython: OrderedDict with move_to_end.' },
    { id: 'hash-26', front: 'Four Lists Summing to Zero\n\nCount index tuples (i, j, k, l), one index per list, whose values add up to 0.', back: 'Count every a + b from the first two lists in a map. For every c + d, add count[-(c + d)].\n\nTime: O(n²) instead of O(n⁴)' },
    { id: 'hash-27', front: 'Pairs Divisible by k\n\nCount pairs i < j where nums[i] + nums[j] is a multiple of k.', back: 'Map remainder → count. A value with remainder r pairs with earlier remainders (k - r) mod k. Add that count, then record r.\n\nTime: O(n), Space: O(k)' },
    { id: 'hash-28', front: 'Bulls and Cows\n\nScore a guess against a secret: digits in the right place, and right digits in the wrong place.', back: 'Bulls: positions where the digits are equal. For the other positions, count digits on each side; cows = sum of min(secret count, guess count).\n\nTime: O(n)' },
    { id: 'hash-29', front: 'Brick Wall\n\nDraw a vertical line through a wall of brick rows that crosses the fewest bricks.', back: 'Count every inner joint position (running width, excluding the right edge) in a map. Answer = rows - the largest joint count.\n\nTime: O(total bricks)' },
    { id: 'hash-30', front: 'JavaScript Object vs Map as a hash table', back: 'Object keys are turned into strings, so 1 and "1" collide. Map keeps key types and insertion order.\n\nNeither compares arrays by content: build a string key such as arr.join(",").' },
  ],
  quizQuestions: [
    {
      id: 'hash-q1',
      question: 'What is the average time to look up a key in a hash map?',
      options: ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)'],
      correctAnswer: 0,
      explanation: 'The hash function sends a key straight to its slot, so insert, lookup and delete take constant time on average. That is what turns a nested O(n²) search into one O(n) pass.',
    },
    {
      id: 'hash-q2',
      question: 'In one-pass Two Sum, why look up target - x before storing x?',
      options: [
        'It makes each lookup faster',
        'x cannot pair with itself when target = 2x',
        'It keeps the map sorted by value',
        'Later duplicates keep the first index',
      ],
      correctAnswer: 1,
      explanation: 'If x were stored first, the lookup for target - x = x would find x at its own index. Looking up first means x is only ever paired with elements that came before it.',
    },
    {
      id: 'hash-q3',
      question: 'Counting equal pairs by adding count[x] to the answer before incrementing count[x], what is the result for [3, 1, 3, 3, 1]?',
      options: ['2', '3', '4', '5'],
      correctAnswer: 2,
      explanation: 'The adds are 0, 0, 1, 2, 1, for a total of 4. Check: the three 3s form 3 pairs and the two 1s form 1 pair.',
    },
    {
      id: 'hash-q4',
      question: 'Which key always groups anagrams like "eat", "tea" and "ate" together without merging words that are not anagrams?',
      options: ['The word length', 'The first and last letters', 'The sum of character codes', 'The sorted letters'],
      correctAnswer: 3,
      explanation: 'Two words are anagrams exactly when their sorted letters are equal. Length and end letters are too coarse, and sums collide: "ad" and "bc" have the same character code sum.',
    },
    {
      id: 'hash-q5',
      question: 'Why can a Python list not be used as a dict key?',
      options: [
        'Lists are mutable, so their hash could change',
        'Lists are too long to hash in O(1) time',
        'Lists keep their elements in a fixed order',
        'Lists may contain the same value twice',
      ],
      correctAnswer: 0,
      explanation: 'A key must keep the same hash for as long as it is in the table. A list can change after insertion, so Python refuses it. Convert it to a tuple, which is immutable.',
    },
    {
      id: 'hash-q6',
      question: 'In Longest Consecutive Sequence, why count upward only from values x where x - 1 is not in the set?',
      options: [
        'Negative values can never start a run',
        'It removes duplicate values before counting',
        'Each run is walked once, so the total is O(n)',
        'It makes the set visit values in sorted order',
      ],
      correctAnswer: 2,
      explanation: 'Only the smallest value of each run starts a walk, and each value belongs to one run. Without the check, a run of length m is walked from all m of its values, which is O(n²) on one long run.',
    },
    {
      id: 'hash-q7',
      question: 'Group Anagrams on n words of length up to k, using the sorted word as the key. What is the time complexity?',
      options: ['O(n · k)', 'O(n · k log k)', 'O(n² · k)', 'O(n log n · k)'],
      correctAnswer: 1,
      explanation: 'Each word is sorted in O(k log k) and inserted with one O(k) hash of the key. A 26-count key avoids the sort and gives O(n · k).',
    },
    {
      id: 'hash-q8',
      question: 'Bucket sort by frequency puts n values into an array of n + 1 buckets indexed by count. Why are n + 1 buckets enough?',
      options: [
        'Values are integers from 0 to n',
        'Each bucket holds at most one value',
        'The map never holds more than k keys',
        'No value can occur more than n times',
      ],
      correctAnswer: 3,
      explanation: 'The bucket index is a count, and a count is between 1 and n, so indexes 0 to n cover every case. The values themselves can be anything, and values with equal counts share a bucket.',
    },
    {
      id: 'hash-q9',
      question: 'Encoding each string as its length, then "#", then the text: why does decoding work even when a string contains "#"?',
      options: [
        'The decoder skips every "#" it meets',
        'It reads exactly the stated number of characters',
        'Each "#" inside a string is doubled first',
        'Strings that contain "#" are stored separately',
      ],
      correctAnswer: 1,
      explanation: 'The decoder reads digits up to the first "#", then takes exactly that many characters without looking at them. A "#" inside the text is just one of those characters.',
    },
    {
      id: 'hash-q10',
      question: 'Valid Sudoku keeps one set per 3×3 box, numbered 0 to 8 row by row. Which box holds the cell at row 4, column 7 (both 0-indexed)?',
      options: ['5', '4', '7', '6'],
      correctAnswer: 0,
      explanation: 'Box index = (r // 3) * 3 + c // 3 = 1 * 3 + 2 = 5: the middle band of boxes, right column. Its digit is checked against that box set as well as the sets for row 4 and column 7.',
    },
    {
      id: 'hash-q11',
      question: 'Which pair of structures gives an LRU cache O(1) get and put?',
      options: [
        'Hash map and min-heap',
        'Sorted array and binary search',
        'Hash map and doubly linked list',
        'Two hash sets',
      ],
      correctAnswer: 2,
      explanation: 'The map finds a key\'s node in O(1). The linked list keeps keys in order of use, so moving a node to the front and removing the least recent node from the back are both O(1). A heap would make each update O(log n).',
    },
    {
      id: 'hash-q12',
      question: 'pattern = "abba", s = "dog dog dog dog". A solution checks only a letter → word map. What does it return, and is that right?',
      options: ['False, which is right', 'False, which is wrong', 'True, which is right', 'True, which is wrong'],
      correctAnswer: 3,
      explanation: 'a → dog and b → dog never conflict in a letter → word map, so it returns True. The mapping is not one-to-one, so the answer should be False. A reverse word → letter map catches this.',
    },
    {
      id: 'hash-q13',
      question: 'Contains Duplicate must run with O(1) extra space. Which approach works?',
      options: [
        'Sort in place, then compare neighbors',
        'Insert into a hash set while scanning',
        'Count values in a frequency map',
        'Compare each value with the next one',
      ],
      correctAnswer: 0,
      explanation: 'After an in-place sort, equal values sit next to each other, so one neighbor scan finds a repeat in O(n log n) time. The set and map need O(n) space, and comparing neighbors without sorting misses repeats that are far apart.',
    },
    {
      id: 'hash-q14',
      question: 'Counting index tuples across four lists of length n whose values sum to 0, with a map of all a + b sums. What is the time?',
      options: ['O(n)', 'O(n²)', 'O(n² log n)', 'O(n³)'],
      correctAnswer: 1,
      explanation: 'There are n² pairs (a, b) to count into the map and n² pairs (c, d) to look up, each in O(1) on average. Checking all four lists directly would be O(n⁴).',
    },
    {
      id: 'hash-q15',
      question: 'Which key puts "abc" and "xyz" in one group but "abd" in a different one?',
      options: [
        'The sorted letters',
        'The letter counts',
        'The sum of letter positions, mod 26',
        'The gaps between neighbors, mod 26',
      ],
      correctAnswer: 3,
      explanation: '"abc" and "xyz" both have gaps (1, 1), while "abd" has (1, 2). Sorted letters and counts separate "abc" from "xyz", and the position sums are 3 and 72, which differ mod 26.',
    },
    {
      id: 'hash-q16',
      question: 'Bulls and Cows: secret = "1807", guess = "7810". What is the hint (bulls A, cows B)?',
      options: ['3A1B', '1A2B', '1A3B', '0A4B'],
      correctAnswer: 2,
      explanation: 'Only the 8 is in the right place: 1 bull. The other secret digits 1, 0, 7 and the other guess digits 7, 1, 0 match as 3 cows. The hint is "1A3B".',
    },
    {
      id: 'hash-q17',
      question: 'Which problem needs counts per value rather than just a set of seen values?',
      options: ['Valid Anagram', 'Contains Duplicate', 'Dedup Keep Order', 'Longest Consecutive Sequence'],
      correctAnswer: 0,
      explanation: 'Anagrams must use each letter the same number of times, so presence is not enough: "aab" and "abb" have the same letter set. The other three only ask whether a value is present.',
    },
    {
      id: 'hash-q18',
      question: 'What does Longest Consecutive Sequence return for [100, 4, 200, 1, 3, 2, 2]?',
      options: ['3', '4', '5', '7'],
      correctAnswer: 1,
      explanation: 'The run 1, 2, 3, 4 has length 4. The duplicate 2 adds nothing, and 100 and 200 are runs of length 1.',
    },
    {
      id: 'hash-q19',
      question: 'In JavaScript, a Map keyed by 26-count arrays puts two anagrams in different groups. Why?',
      options: [
        'Map sorts its keys',
        'Map turns its keys into strings',
        'Arrays are compared by reference',
        'Map rejects array keys',
      ],
      correctAnswer: 2,
      explanation: 'Two arrays with equal contents are still different objects, and Map compares object keys by identity. Join the counts into a string, with a separator, to compare by content.',
    },
    {
      id: 'hash-q20',
      question: 'In a basic hash table, what does one lookup cost when every key has collided into the same slot?',
      options: ['O(1)', 'O(log n)', 'O(n log n)', 'O(n)'],
      correctAnswer: 3,
      explanation: 'All n keys sit in one chain or probe sequence, and a lookup may scan all of them. Hashing is O(1) on average, not in the worst case.',
    },
  ],
};

export default category;
