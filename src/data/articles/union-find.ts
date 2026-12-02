import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'union-find',
  tagline: 'Merge groups as links arrive and ask who belongs together.',
  intro:
    'Union-Find, also called a disjoint set union, keeps items split into groups and supports two operations: `union(a, b)` merges the groups of `a` and `b`, and `find(x)` names the group `x` is in. The brute force relabels every member of one group on each merge, which is O(n) per union. Union-Find stores each group as a tree of parent pointers instead. With two small tricks, union by size and path compression, both operations run in nearly constant amortized time, so a long stream of merges and connectivity questions costs barely more than reading it.',
  whenToUse: [
    'Links between items arrive one by one, and you must answer whether two items are connected, or how many groups there are.',
    'You need the edge that first closes a cycle in an undirected graph, or a check that a graph is a tree.',
    'The relation is "same group" and it chains: equal, synonym, same owner, same team.',
    'Cells or nodes are switched on over time and the number of connected pieces is asked after each step.',
    'Queries carry a threshold, and sorting edges and queries by weight lets the groups grow in one pass.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Each group is a tree. Every item has a `parent`, and the root, the item that is its own parent, represents the group. `find` follows parent pointers up to the root. Two items are in the same group exactly when they reach the same root. `union` finds both roots and, if they differ, points one root at the other. Nothing else has to move, because every member of the old group still reaches the new root through its old one.',
    },
    {
      type: 'callout',
      title: 'Invariant',
      text: 'Following parent pointers from any item ends at the root of its group, and two items share a root exactly when some chain of unions has connected them.',
    },
    {
      type: 'code',
      code: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n))  # each item is a root
        self.size = [1] * n
        self.count = n                # number of sets
    def find(self, x):
        p = self.parent
        while p[x] != x:
            p[x] = p[p[x]]            # halve the path
            x = p[x]
        return x
    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False              # already in one set
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra           # ra: the larger set
        self.parent[rb] = ra
        self.size[ra] += self.size[rb]
        self.count -= 1
        return True`,
      caption: '`union` returns whether it merged anything. Most problems are built on that return value.',
    },
    {
      type: 'steps',
      items: [
        'Six items `0..5`, each its own root: `parent = [0, 1, 2, 3, 4, 5]`.',
        '`union(0, 1)` and `union(2, 3)`: equal sizes, so the second root goes under the first. `parent = [0, 0, 2, 2, 4, 5]`, 4 sets.',
        '`union(1, 3)`: the roots are 0 and 2, both of size 2, so 2 goes under 0. Item 3 now sits two steps below the root: 3 to 2 to 0.',
        '`find(3)` walks 3 to 2 to 0 and, on the way, points 3 at its grandparent 0. The next `find(3)` takes one step.',
        '`union(4, 3)`: the roots are 4 (size 1) and 0 (size 4). The smaller set goes under the larger, so 4 points at 0 even though it was named first. 2 sets remain.',
        '`union(1, 2)`: both roots are 0, so it returns `False`. In a graph, that edge would close a cycle.',
      ],
    },
    {
      type: 'p',
      text: 'Why the two tricks matter: without them, unions in an unlucky order build a chain, and each `find` walks O(n) pointers. **Union by size** links the smaller tree under the larger, so an item gets one level deeper only when the size of its set at least doubles. That keeps every tree O(log n) tall. **Path compression** makes the nodes a `find` passes point closer to the root, either straight to it (the recursive version) or, with the path halving shown above, every other node to its grandparent. Later finds on that path are almost free.',
    },
    {
      type: 'callout',
      title: 'Near-constant time',
      text: 'With both tricks, any sequence of m operations on n items costs O(m α(n)), where α is the inverse Ackermann function. α(n) is at most 4 for any n that could fit in memory, so treat each operation as constant time. Union by rank, which compares ranks (upper bounds on tree height) instead of sizes, gives the same bound.',
    },
    {
      type: 'p',
      text: 'The return value of `union` answers the two most common questions. The number of groups starts at n and drops by one on every union that returns `True`. A union that returns `False` means its two ends were already connected, so in an undirected graph that edge closes a cycle. A graph on n nodes is a tree exactly when it has n - 1 edges and none of them closes a cycle.',
    },
    {
      type: 'code',
      code: `def find_redundant_connection(edges):
    dsu = DSU(len(edges) + 1)     # nodes are 1..n
    for a, b in edges:
        if not dsu.union(a, b):
            return [a, b]         # already connected
    return []

def valid_tree(n, edges):
    if len(edges) != n - 1:
        return False              # trees have n - 1 edges
    dsu = DSU(n)
    return all(dsu.union(a, b) for a, b in edges)`,
    },
    {
      type: 'callout',
      title: 'When BFS or DFS is simpler',
      text: 'If the whole graph is given up front and asked about once, a BFS or DFS over an adjacency list counts components just as fast; the Graphs (BFS & DFS) pattern covers it. Union-Find wins when edges arrive over time with questions in between, when the items are not given as a graph at all, or when edges are added in sorted order, as in Kruskal\'s algorithm.',
    },
  ],
  complexity: {
    time: 'O(α(n)) amortized per operation',
    space: 'O(n)',
    note: 'α(n) is at most 4 in practice. With only one of the two tricks the cost is O(log n) per operation; with neither, a chain can make each find O(n).',
  },
  variations: [
    {
      name: 'Detect cycles and count components',
      idea: 'Union every edge and read the results. A failed union marks the edge that closes a cycle. The final count is the number of components, and pair counts follow from the component sizes. When each group must be handled as a whole, collect the members by root after all unions, for example to sort the characters each group of swappable positions holds. Couples on couches need one swap fewer than the size of each group of couches tied together.',
      problems: ['redundant-connection', 'graph-valid-tree', 'number-connected-components', 'number-of-provinces', 'stranded-pairs', 'smallest-string-with-swaps', 'couples-holding-hands'],
    },
    {
      name: 'Map strings and other keys to ids',
      idea: 'Items need not be integers. Use a dict as the parent table and add each key the first time it appears, or hand out consecutive ids. Accounts join through shared emails, equations join letters, synonyms join words, and stones join their row and their column, so the stones that can be removed are the stones minus the groups.',
      code: `def merge_accounts(accounts):
    parent, owner = {}, {}
    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x
    for name, *emails in accounts:
        for e in emails:
            parent.setdefault(e, e)  # first sight: a new set
            owner[e] = name
            parent[find(e)] = find(emails[0])
    groups = {}
    for e in parent:
        groups.setdefault(find(e), []).append(e)
    return [[owner[r]] + sorted(g) for r, g in groups.items()]`,
      problems: ['accounts-merge', 'satisfiable-equality-equations', 'interchangeable-phrases', 'most-stones-removed'],
    },
    {
      name: 'Keep extra data on roots and links',
      idea: 'A root can carry facts about its whole group, such as its size, its smallest member or the next free slot, merged in `union` as sizes are. A link can carry a relation to its parent. With two teams, `flip[x]` is 1 when `x` is on the other team from its parent; `find` folds these flags into a relation to the root, and a report that disagrees with the stored relation is the first contradiction.',
      code: `def first_contradiction(n, reports):
    parent, flip, size = list(range(n)), [0] * n, [1] * n
    def find(x):
        if parent[x] != x:
            root = find(parent[x])
            flip[x] ^= flip[parent[x]]  # now relative to root
            parent[x] = root
        return parent[x]
    for i, (a, b, rel) in enumerate(reports):
        ra, rb = find(a), find(b)
        if ra == rb:
            if (flip[a] ^ flip[b]) != rel:
                return i              # breaks earlier reports
        else:
            if size[ra] > size[rb]:
                ra, rb = rb, ra       # smaller goes below
            parent[ra] = rb
            flip[ra] = flip[a] ^ flip[b] ^ rel
            size[rb] += size[ra]
    return -1`,
      problems: ['biggest-alliance-tracker', 'club-sizes-after-pairings', 'lowest-id-captains', 'house-style-letters', 'next-free-parking-bay', 'two-team-rumours'],
    },
    {
      name: 'Add items online, or run time backwards',
      idea: 'When cells turn into land one at a time, each new cell is a new island, and every successful union with a land neighbour removes one. Union-Find cannot split a group, so when items are removed over time, process the removals in reverse: start from the final state and add the items back, recording the count before each one returns.',
      code: `def num_islands_after_each(m, n, positions):
    dsu, land, out, islands = DSU(m * n), set(), [], 0
    for r, c in positions:
        if (r, c) in land:
            out.append(islands)          # already land
            continue
        land.add((r, c))
        islands += 1                     # a new island of one
        for y, x in (r+1, c), (r-1, c), (r, c+1), (r, c-1):
            if (y, x) in land and dsu.union(r*n + c, y*n + x):
                islands -= 1             # two islands joined
        out.append(islands)
    return out`,
      problems: ['islands-as-land-appears', 'server-shutdown-drill'],
    },
    {
      name: 'Sort edges and answer queries offline',
      idea: 'When each query asks about connectivity using only edges below a limit, sort the edges by weight and the queries by limit. Before each query, union every edge that now qualifies, then compare roots. The same sweep finds the earliest time everyone is connected, or the smallest maximum edge on a route. It is the core of Kruskal\'s algorithm.',
      code: `def can_cross_under(n, bridges, queries):
    dsu, out = DSU(n), [False] * len(queries)
    bridges = sorted(bridges, key=lambda e: e[2])
    k = 0
    for q in sorted(range(len(queries)),
                    key=lambda q: queries[q][2]):
        x, y, limit = queries[q]
        while k < len(bridges) and bridges[k][2] < limit:
            dsu.union(bridges[k][0], bridges[k][1])
            k += 1
        out[q] = dsu.find(x) == dsu.find(y)
    return out`,
      problems: ['weight-limited-crossings', 'earliest-full-acquaintance', 'gentlest-hiking-route'],
    },
  ],
  pitfalls: [
    'Linking `a` under `b` instead of linking their roots, as in `parent[a] = b`. Everything else in `a`\'s old group is left behind and stays separate.',
    'Comparing `parent[a] == parent[b]` to test connectivity. Parents are not roots until paths are fully compressed; always compare `find(a)` and `find(b)`.',
    'Lowering the component count on every union call, including the ones where both items were already together.',
    'Writing a recursive `find` without union by size on a large input. A long chain makes the recursion as deep as the chain, which can exceed Python\'s recursion limit.',
    'Trying to delete an edge or split a group. Union-Find only merges; process removals in reverse as additions instead.',
  ],
};

export default article;
