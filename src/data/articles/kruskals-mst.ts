import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'kruskals-mst',
  tagline: 'Take the cheapest edges first and skip any edge that would close a loop.',
  intro:
    "A spanning tree of a connected graph with `n` nodes is a set of `n - 1` edges that links every node and contains no cycle. A minimum spanning tree (MST) is one with the smallest total weight. Trying every spanning tree is hopeless, since a complete graph on `n` nodes has `n^(n-2)` of them. Kruskal's algorithm builds an MST greedily instead: sort the edges by weight, walk through them from cheapest to most expensive, and keep an edge only when its two ends are still in different groups. A union-find structure answers that question in nearly constant time, so the sort dominates and the whole run costs O(E log E).",
  whenToUse: [
    'Every node (village, server, house, point) must be connected, any connected set of links is acceptable, and the total cost should be as small as possible.',
    'The input is a list of `[u, v, weight]` edges, possibly with several edges between the same two nodes.',
    'The question is about the largest single edge on a route rather than the sum: the smallest possible hardest step, or the earliest time two things become connected.',
    'The cheapest tree is already known, and the question is the next-cheapest one or how it changes when one new link is offered.',
    'The statement asks which links every cheapest network needs, or which ones could be swapped for another of equal cost.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Kruskal starts with every node in its own group and no edges chosen. It then looks at the edges in increasing weight. For an edge `(u, v, w)` there are two cases. If `u` and `v` are in different groups, the edge joins two pieces that nothing cheaper has joined yet, so keep it, add `w` to the total and merge the two groups. If they are already in the same group, a path of earlier edges, none heavier than `w`, already connects them. The new edge would only close a loop, so skip it.',
    },
    {
      type: 'p',
      text: 'Skipping is safe because of the **cycle property**. Take any cycle and an edge `e` on it that is at least as heavy as every other edge of that cycle. If a spanning tree uses `e`, remove it. The tree splits into two parts, and the rest of the cycle still runs from one end of `e` to the other, so some other cycle edge `f` crosses between the two parts. Adding `f` gives a spanning tree again, and since `w(f) <= w(e)` it is no heavier. So some minimum spanning tree avoids `e`.',
    },
    {
      type: 'p',
      text: 'Every edge Kruskal skips is exactly such an edge: the path that already joins its ends was built from earlier, lighter or equal edges, and kept edges are never removed. Deleting the skipped edges one by one therefore never raises the best possible total. What is left at the end is the set of kept edges, which has no cycle and connects everything, so it is a minimum spanning tree.',
    },
    {
      type: 'callout',
      title: 'The cycle property',
      text: 'The heaviest edge on any cycle is never needed: some MST leaves it out, and if it is strictly the heaviest, no MST uses it. Kruskal skips an edge exactly when it would be the heaviest edge on a cycle of kept edges.',
    },
    {
      type: 'p',
      text: 'The loop only ever asks whether two nodes are already in the same group, which is what union-find answers. Each group is a tree of parent pointers and `find` climbs to its root. Path halving and union by size keep the trees shallow, so each operation is nearly constant time. The Union-Find pattern covers the structure in full; here `union` just reports whether it merged anything.',
    },
    {
      type: 'code',
      code: `class DSU:
    def __init__(self, n):
        self.parent = list(range(n))
        self.size = [1] * n

    def find(self, x):
        while self.parent[x] != x:
            # path halving: point x at its grandparent
            self.parent[x] = self.parent[self.parent[x]]
            x = self.parent[x]
        return x

    def union(self, a, b):
        ra, rb = self.find(a), self.find(b)
        if ra == rb:
            return False  # already one group
        if self.size[ra] < self.size[rb]:
            ra, rb = rb, ra
        self.parent[rb] = ra  # small tree under big
        self.size[ra] += self.size[rb]
        return True`,
      caption: 'Union-find whose `union` returns False when the edge would close a loop.',
    },
    {
      type: 'code',
      code: `def cheapest_cable_plan(n, offers):
    dsu = DSU(n)
    total = kept = 0
    for a, b, cost in sorted(offers, key=lambda e: e[2]):
        if dsu.union(a, b):  # joins two groups: keep
            total += cost
            kept += 1
            if kept == n - 1:
                break  # tree complete
    return total if kept == n - 1 else -1`,
      caption: 'Kruskal: sort by weight, keep what merges, stop at `n - 1` edges.',
    },
    {
      type: 'steps',
      items: [
        'Five nodes and seven edges, sorted: `0-1 (1)`, `1-2 (2)`, `0-2 (3)`, `2-3 (4)`, `1-3 (5)`, `3-4 (6)`, `2-4 (7)`. Every node starts in its own group.',
        '`0-1 (1)` and `1-2 (2)` each join two separate groups. Keep both. The groups are `{0, 1, 2}`, `{3}`, `{4}` and the total is 3.',
        '`0-2 (3)`: nodes 0 and 2 are already joined through 1. Skip it. It would close the loop `0-1-2`, where it is the heaviest edge.',
        '`2-3 (4)`: keep it, total 7. `1-3 (5)`: 1 and 3 are already joined through 2, so skip it.',
        '`3-4 (6)`: keep it, total 13. That is the fourth kept edge and `n - 1 = 4`, so the tree is complete and `2-4 (7)` is never examined.',
      ],
    },
    {
      type: 'p',
      text: 'The kept-edge counter does two jobs. Stopping at `n - 1` saves work, and finishing with fewer than `n - 1` means the graph is not connected. In that case the kept edges form a **spanning forest**: a minimum spanning tree of each connected component, with `n - c` edges for `c` components. Problems that need one network return -1. Problems that only ask for the cheapest way to link whatever can be linked return the forest total as it is.',
    },
    {
      type: 'p',
      text: 'Nothing in the argument depends on minimizing. Sorting the edges from heaviest to lightest builds a **maximum spanning tree**, which also makes its weakest edge as strong as possible. Negative weights need no special care either, because Kruskal only compares weights and never adds them along a path.',
    },
  ],
  complexity: {
    time: 'O(E log E)',
    space: 'O(V + E)',
    note: 'The sort dominates; O(E log E) equals O(E log V) because E is at most V^2. Union-find adds a nearly linear O(E α(V)). Space is O(V) for union-find plus the sorted edge list.',
  },
  variations: [
    {
      name: 'Connect everything, or report that you cannot',
      idea: 'The base problem: return the MST total, or -1 when fewer than `n - 1` edges were kept. When the edges are implied rather than listed, as with points on a plane where any two can be joined, generate all `n(n - 1) / 2` pairs first. That costs O(n^2 log n), which is fine for a thousand points; Prim\'s algorithm on the dense graph does it in O(n^2) without storing the edges.',
      problems: ['village-fibre-budget', 'connect-all-points'],
    },
    {
      name: 'A virtual node for per-node costs',
      idea: 'Sometimes a node can serve itself, for example by building its own generator or well, instead of linking to a neighbour. Add one extra node that stands for the source and an edge from every house to it, weighted with that house\'s own cost. Remove the extra node from any spanning tree and the houses fall into groups, each joined to it through exactly one house: that house builds, and the rest of its group is wired to it.',
      code: `def min_power_cost(n, gen_cost, wires):
    plant = n  # the extra node
    edges = [(i, plant, c) for i, c in enumerate(gen_cost)]
    return cheapest_cable_plan(n + 1, edges + wires)`,
      problems: ['power-every-house'],
    },
    {
      name: 'Links that are already built',
      idea: 'Some edges exist for free or must be included. Union their ends before the loop, then run Kruskal over the paid offers. Count groups rather than kept edges: the free links may contain a loop of their own, so `n - 1` kept edges is no longer the finish line, while one remaining group always is.',
      code: `def finish_network(n, existing, offers):
    dsu, groups = DSU(n), n
    for a, b in existing:  # free, union first
        groups -= dsu.union(a, b)
    total = 0
    for a, b, cost in sorted(offers, key=lambda e: e[2]):
        if dsu.union(a, b):
            total += cost
            groups -= 1
    return total if groups == 1 else -1`,
      problems: ['finish-the-network'],
    },
    {
      name: 'Critical and pseudo-critical edges',
      idea: 'An edge is **critical** if every MST uses it: leaving it out raises the best total or disconnects the graph. It is **pseudo-critical** if some MST uses it but not all: it is not critical, yet forcing it into the tree first still reaches the best total. Each test is one more Kruskal run, so the whole check is O(E^2 log E) as written, or O(E^2 α(V)) if the edges are sorted once.',
      code: `def mst_weight(n, edges, skip=None, force=None):
    dsu, total, kept = DSU(n), 0, 0
    if force is not None:  # assumes no self-loops
        a, b, w = edges[force]
        dsu.union(a, b)
        total, kept = w, 1
    order = sorted(range(len(edges)),
                   key=lambda i: edges[i][2])
    for i in order:
        a, b, w = edges[i]
        if i != skip and dsu.union(a, b):
            total, kept = total + w, kept + 1
    return total if kept == n - 1 else float("inf")

def classify(n, edges):
    best = mst_weight(n, edges)
    critical, pseudo = [], []
    for i in range(len(edges)):
        if mst_weight(n, edges, skip=i) > best:
            critical.append(i)  # every MST needs it
        elif mst_weight(n, edges, force=i) == best:
            pseudo.append(i)  # some MST can use it
    return critical, pseudo`,
      problems: ['critical-cables'],
    },
    {
      name: 'Second-best tree and one new edge',
      idea: 'Adding a skipped edge `(u, v, w)` to the MST closes one cycle with the tree path from `u` to `v`, and dropping the heaviest edge on that path gives the cheapest tree that uses the new edge. Some cheapest tree other than the MST is always one such swap away, so try every skipped edge and keep the smallest total (the code assumes a connected graph). A new link offered to a finished MST works the same way: by the cycle property, it replaces the heaviest path edge only if it is lighter.',
      code: `def heaviest_on_path(tree, a, b):
    stack, seen = [(a, float("-inf"))], {a}
    while stack:
        u, heavy = stack.pop()
        if u == b:
            return heavy
        for v, w in tree[u]:
            if v not in seen:
                seen.add(v)
                stack.append((v, max(heavy, w)))

def second_best_total(n, edges):
    dsu, total = DSU(n), 0
    tree, spare = [[] for _ in range(n)], []
    for a, b, w in sorted(edges, key=lambda e: e[2]):
        if dsu.union(a, b):
            total += w
            tree[a].append((b, w))
            tree[b].append((a, w))
        elif a != b:
            spare.append((a, b, w))  # skipped, not a self-loop
    # one swap: add a spare edge, drop the heaviest on its path
    return min((total - heaviest_on_path(tree, a, b) + w
                for a, b, w in spare), default=None)`,
      problems: [],
    },
    {
      name: 'Minimax routes',
      idea: 'The route between two nodes whose heaviest edge is as light as possible runs along the MST: for any two nodes, the tree path between them minimizes the largest edge. To answer for one pair, run Kruskal and stop when the pair first shares a group; the edge just added is the answer. On a grid the edges join neighbouring cells. For many such queries at once, or the earliest moment everyone is connected, see the Union-Find pattern.',
      code: `def gentlest_route(n, trails, start, goal):
    if start == goal:
        return 0
    dsu = DSU(n)
    for a, b, grade in sorted(trails, key=lambda t: t[2]):
        dsu.union(a, b)
        if dsu.find(start) == dsu.find(goal):
            return grade  # first moment they meet
    return -1`,
      problems: ['gentlest-hiking-route', 'least-effort-trail', 'swim-in-rising-water'],
    },
  ],
  pitfalls: [
    'Taking the `n - 1` cheapest edges without the union-find check. Some of them can form a loop while another node is left out.',
    'Ignoring the disconnected case. Fewer than `n - 1` kept edges means there is no spanning tree, and returning the partial total is wrong when one network is required.',
    'Sorting the edge lists directly. With `[u, v, w]` rows that orders by `u`; the key must be the weight, `e[2]`.',
    'Merging nodes instead of roots. `parent[u] = v` cuts `u` away from the rest of its old group; link `find(u)` to `find(v)`.',
    'Counting kept edges when some links were added for free first. Free links can contain a loop, so count successful unions or the groups that remain.',
    'Answering a minimax question with the heaviest edge of the whole MST. The answer for one pair is the edge that first puts both nodes in one group, which can be much lighter, and a pair with `start == goal` needs no edge at all.',
  ],
};

export default article;
