import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'trie',
  tagline: 'Store words letter by letter so every prefix is one walk away.',
  intro:
    'A trie, or prefix tree, stores a set of strings one character per level. Each node stands for one prefix, the letters on the path from the root to it, so words that begin the same way share their first nodes. A hash set can tell you whether a whole word is stored, but asking whether any word starts with `ca` means checking every word. In a trie that question and the exact-word question both cost one step per letter of the query, O(L), no matter how many words are stored.',
  whenToUse: [
    'The question is about prefixes: does any word start with this, how many words do, which ones do.',
    'Text arrives one character at a time and each step needs the matches so far, as in autocomplete.',
    'Many words must be found in one grid or one long string, and they share beginnings.',
    'A pattern search allows wildcard letters or a fixed number of changed letters.',
    'You need the stored number that gives the largest XOR with a given number, which is a prefix question over bits.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A node holds two things: a table of children keyed by the next character, and a flag that says whether a stored word ends here. Insert walks the word from the root, creates any child that is missing, and sets the flag on the last node. The letters themselves live in the keys of the child tables.',
    },
    {
      type: 'callout',
      title: 'What a node means',
      text: 'Every node stands for exactly one prefix, spelled by the path from the root. A node exists exactly when some stored word starts with that prefix, and its `end` flag is set exactly when that prefix is itself a stored word.',
    },
    {
      type: 'code',
      code: `class TrieNode:
    def __init__(self):
        self.children = {}   # next letter -> TrieNode
        self.end = False     # a stored word ends here

def insert(root, word):
    node = root
    for ch in word:
        if ch not in node.children:
            node.children[ch] = TrieNode()
        node = node.children[ch]
    node.end = True`,
      caption: 'Words that share a beginning reuse the nodes already there.',
    },
    {
      type: 'steps',
      items: [
        'Start with an empty root. It stands for the empty prefix.',
        'Insert `cat`: the root has no `c`, so create `c`, then `a` under it, then `t`. Set `end` on `t`.',
        'Insert `car`: `c` and `a` already exist, so walk them. Only `r` is new, and it gets the flag. The prefix `ca` is stored once for both words.',
        'Insert `dog`: nothing is shared, so a second branch `d`, `o`, `g` hangs from the root. That makes 7 nodes below the root for 9 inserted letters.',
        'Query `ca`: walk `c`, then `a`. The node exists, so some word starts with `ca`. Its flag is off, so `ca` itself is not a stored word.',
      ],
    },
    {
      type: 'code',
      code: `def walk(root, s):
    node = root
    for ch in s:
        node = node.children.get(ch)
        if node is None:
            return None      # no stored word has this prefix
    return node

def search(root, word):      # exact word
    node = walk(root, word)
    return node is not None and node.end

def starts_with(root, prefix):
    return walk(root, prefix) is not None`,
      caption: 'Both queries are the same walk. Only the check at the end differs, and mixing them up is the classic trie bug.',
    },
    {
      type: 'p',
      text: 'The child table can be a hash map or a list of 26 slots indexed by `ord(ch) - ord("a")`. A map stores only the letters that occur and works for any alphabet. A list skips hashing, but every node pays for 26 slots, most of them empty in a sparse trie. Either way there is at most one node per inserted character, and shared prefixes make it fewer.',
    },
    {
      type: 'p',
      text: 'A wildcard turns the single walk into a search. When the pattern has a letter, follow that one child. When it has a `.`, which matches any letter, try every child and succeed if any branch does. The flag check at the end still applies, so the pattern `b..` does not match a stored `badge` through its prefix `bad`.',
    },
    {
      type: 'code',
      code: `def search_pattern(root, pattern):
    def dfs(node, i):
        if i == len(pattern):
            return node.end          # lengths must match
        ch = pattern[i]
        if ch == '.':                # try every child
            return any(dfs(kid, i + 1)
                       for kid in node.children.values())
        kid = node.children.get(ch)
        return kid is not None and dfs(kid, i + 1)
    return dfs(root, 0)`,
      caption: 'Each `.` can branch into every child, so k dots can mean up to 26^k paths.',
    },
    {
      type: 'p',
      text: 'The same idea finds many words in a grid. Searching for each word on its own repeats the work for every shared beginning. Instead, build one trie of all the words and run one backtracking search from each cell, carrying the trie node that matches the path so far. A step onto a letter with no matching child ends that path at once, because no word continues it. The code below uses a compact trie: nested dicts, with the key `$` holding the word that ends at a node.',
    },
    {
      type: 'code',
      code: `def build(words):
    root = {}
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node['$'] = w        # the whole word, kept at its end
    return root`,
    },
    {
      type: 'code',
      code: `def find_words(board, words):
    root = build(words)
    R, C, found = len(board), len(board[0]), []
    def dfs(r, c, parent):
        ch = board[r][c]
        node = parent.get(ch)
        if node is None:
            return                   # no word goes this way
        if '$' in node:
            found.append(node.pop('$'))  # report it once
        board[r][c] = '#'            # cell is on the path
        for y, x in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= y < R and 0 <= x < C:
                dfs(y, x, node)
        board[r][c] = ch             # free the cell again
        if not node:
            del parent[ch]           # all words here found
    for r in range(R):
        for c in range(C):
            dfs(r, c, root)
    return sorted(found)`,
      caption: 'Popping `$` reports each word once. An emptied branch is deleted, so later starts skip it.',
    },
    {
      type: 'callout',
      title: 'When a set is enough',
      text: 'If every query is a whole word, use a hash set. If the queries are prefixes but the word list is small, a set holding every prefix of every word also answers in O(L), at the cost of storing a word of length L as L separate strings. Use a trie when prefixes are queried at scale, when nodes must carry counts or other data, or when a search moves letter by letter through a grid or a pattern.',
    },
  ],
  complexity: {
    time: 'O(L) per insert or lookup',
    space: 'O(total characters)',
    note: 'L is the length of the word or prefix. With 26-slot children every node costs 26 slots. A wildcard search with k dots can branch into 26^k paths.',
  },
  variations: [
    {
      name: 'Array children for a fixed alphabet',
      idea: 'When the input is only lowercase letters, a 26-slot list such as `[None] * 26` can replace the dict, and each step indexes it with `ord(ch) - ord("a")` instead of hashing. The number of nodes does not change: it equals the number of distinct non-empty prefixes. What changes is the size of each node, which now holds 26 slots whether they are used or not.',
      problems: ['implement-trie', 'trie-node-count'],
    },
    {
      name: 'Wildcards and a budget of changes',
      idea: 'A `.` branches into every child. Allowing exactly one changed letter is the same search with one more piece of state. Before the change any child may be taken, and taking a different letter spends it; after the change only the exact letter is allowed, and the walk must end on a word with the change spent.',
      code: `def one_letter_off(root, word):
    def dfs(node, i, changed):
        if i == len(word):
            return changed and node.end
        if changed:              # budget spent: exact only
            kid = node.children.get(word[i])
            return kid is not None and dfs(kid, i + 1, True)
        return any(dfs(kid, i + 1, ch != word[i])
                   for ch, kid in node.children.items())
    return dfs(root, 0, False)`,
      problems: ['word-dictionary', 'wildcard-word-dictionary', 'one-letter-off'],
    },
    {
      name: 'Counts and other data on nodes',
      idea: 'Every insert adds 1 to each node it passes, so a node knows how many words share its prefix. The shortest unique prefix of a word ends at its first node with count 1, the prefix common to all words ends at the deepest node whose count is the word total, and the best pair meets at the deepest node with count 2 or more. Nodes can hold other summaries the same way, such as the three smallest words below them, the largest index that passes through, or, in a trie of reversed words, the words whose unread rest is a palindrome.',
      code: `def count_words_with_prefix(words, queries):
    root = {'#': 0}              # '#': words through here
    for w in words:
        node = root
        node['#'] += 1
        for ch in w:
            node = node.setdefault(ch, {'#': 0})
            node['#'] += 1
    out = []
    for q in queries:
        node = root
        for ch in q:
            node = node.get(ch, {'#': 0})
        out.append(node['#'])
    return out`,
      problems: ['count-words-with-prefix', 'prefix-score-sums', 'shortest-unique-prefixes', 'longest-common-prefix', 'longest-shared-prefix-pair', 'search-suggestions', 'prefix-and-suffix-lookup', 'palindrome-pairs'],
    },
    {
      name: 'Read the end flags along one path',
      idea: 'Walk one word or text down the trie and look at the flags you pass. The first flag gives the shortest stored prefix, as when replacing words by their roots. Adding up the words that end at each node you pass gives how many entries are prefixes of the text, and requiring a flag on every node finds words that can be built one letter at a time. For folder paths the keys are whole path parts instead of letters.',
      problems: ['replace-words-with-roots', 'prefix-words-of-text', 'prefix-free-codes', 'remove-nested-folders', 'longest-buildable-word'],
    },
    {
      name: 'Walk the trie from every start',
      idea: 'When words may begin anywhere in a string or a grid, start a trie walk at each position and stop as soon as the node has no matching child. For word break, every end flag reached from a reachable position makes a new position reachable. Compound words run the same check on each word but forbid the single piece that is the whole word.',
      code: `def word_break(s, words):
    root = build(words)
    ok = [True] + [False] * len(s)  # ok[i]: s[:i] splits
    for i in range(len(s)):
        if not ok[i]:
            continue
        node = root
        for j in range(i, len(s)):  # walk from position i
            node = node.get(s[j])
            if node is None:
                break               # no word continues
            if '$' in node:
                ok[j + 1] = True
    return ok[-1]`,
      problems: ['word-search-ii', 'word-break', 'compound-words'],
    },
    {
      name: 'Binary trie for maximum XOR',
      idea: 'Store numbers as fixed-width bit strings, high bit first, with children `0` and `1`. To pair `x` with the stored number that maximizes `x ^ y`, walk down taking the opposite bit whenever that child exists. A 1 in a higher bit is worth more than all lower bits together, so the greedy choice is optimal. The Bitwise XOR pattern solves the same task with a set of prefixes.',
      code: `def max_xor_pair(nums, bits=31):
    root, best = {}, 0
    for x in nums:
        node = root              # insert x, high bit first
        for k in range(bits - 1, -1, -1):
            node = node.setdefault((x >> k) & 1, {})
        node, cur = root, 0      # best partner so far
        for k in range(bits - 1, -1, -1):
            b = (x >> k) & 1
            if 1 - b in node:    # opposite bit sets bit k
                cur |= 1 << k
                node = node[1 - b]
            else:
                node = node[b]
        best = max(best, cur)
    return best`,
      problems: ['max-xor-pair'],
    },
  ],
  pitfalls: [
    'Returning `True` from `search` because the walk succeeded. After inserting `cart`, the node for `car` exists but its flag is off, so `car` is not a stored word.',
    'Writing `children = {}` as a class attribute in Python. Every node then shares one dict and the trie stops being a tree. Create the dict inside `__init__`.',
    'Counting the words under a prefix with a DFS on every query. Store a count on each node during insert, and add 1 per inserted copy so repeated words count separately.',
    'In a grid search, forgetting to restore a cell after the recursive calls, or not clearing a found word. The first blocks later paths, the second reports a word twice.',
    'Building a new prefix string at every step, as in `prefix + ch` checked against a set. Each copy costs O(L), which turns an O(L) walk into O(L²). Carry the trie node instead.',
  ],
};

export default article;
