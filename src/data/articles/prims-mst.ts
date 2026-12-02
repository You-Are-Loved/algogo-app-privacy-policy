import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'prims-mst',
  tagline: 'Grow one tree outward, always buying the cheapest edge to a new node.',
  intro:
    'A minimum spanning tree connects every node of a weighted undirected graph using the smallest possible total edge weight. Trying every set of `V - 1` edges is exponential. Prim\'s algorithm builds the tree greedily instead: start from any node and keep adding the cheapest edge that joins the tree to a node outside it. With a heap that costs `O(E log V)`. On a complete graph, a plain array does it in `O(V^2)` without ever listing the edges.',
  whenToUse: [
    'Every node must end up connected, each possible link has a cost, and the total cost should be as small as possible: cables, roads, pipes, network links.',
    'Points on a plane can all be linked to each other at a cost given by a formula such as Manhattan distance.',
    'Each node can instead be served on its own for a fee, such as building a generator or digging a well.',
    'The graph is a grid or another implicit graph, where the neighbours of a node are cheaper to compute than to store as an edge list.',
    'The question is the cheapest network overall, not the cheapest route between two places. A single route is a job for Dijkstra.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A **spanning tree** of a connected graph with `n` nodes uses exactly `n - 1` of its edges, reaches every node and contains no cycle. A **minimum spanning tree** (MST) is one with the smallest total weight. It need not be unique. When weights tie, several trees can share the minimum total, but the total itself is always the same.',
    },
    {
      type: 'p',
      text: 'The greedy choice is safe because of the **cut property**. Split the nodes into any two groups. Take a cheapest edge crossing between them. If some MST does not use it, adding it to that tree closes a cycle, and the cycle must cross the split a second time through another edge that costs at least as much. Swap that edge out and you have a spanning tree that costs no more, which therefore is also an MST and does use the cheap edge.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'The edges chosen so far always belong to some minimum spanning tree. Prim\'s applies the cut property to one particular split at every step: nodes already in the tree versus nodes not yet in it.',
    },
    {
      type: 'p',
      text: 'Keep a min-heap of `(weight, node)` pairs, each one a candidate edge from the tree to a node outside it. Pop the cheapest. If its node already joined the tree, the entry is stale: skip it. Otherwise the node joins, its weight is added to the total, and every edge from it to a node still outside is pushed.',
    },
    {
      type: 'code',
      code: `import heapq

def prim_mst(n, edges):
    graph = [[] for _ in range(n)]
    for a, b, w in edges:           # undirected
        graph[a].append((w, b))
        graph[b].append((w, a))
    in_tree = [False] * n
    heap = [(0, 0)]                 # (edge weight, node): start at 0
    total = added = 0
    while heap and added < n:
        w, u = heapq.heappop(heap)
        if in_tree[u]:
            continue                # stale: u already joined
        in_tree[u] = True
        total += w
        added += 1
        for wv, v in graph[u]:
            if not in_tree[v]:
                heapq.heappush(heap, (wv, v))
    return total if added == n else -1   # -1: not connected`,
      caption: 'Heap-based Prim\'s. Returns the MST weight, or -1 when some node can never be reached.',
    },
    {
      type: 'steps',
      items: [
        'Edges `0-1` (4), `0-2` (3), `1-2` (1), `1-3` (2), `2-3` (4), `2-4` (5), `3-4` (2). The heap starts as `[(0, 0)]`.',
        'Pop `(0, 0)`: node `0` joins at cost 0. Push its edges `(4, 1)` and `(3, 2)`.',
        'Pop `(3, 2)`: node `2` joins, total 3. Push `(1, 1)`, `(4, 3)` and `(5, 4)`. Node `1` now has two entries in the heap.',
        'Pop `(1, 1)`: node `1` joins, total 4. The cheaper edge `2-1` beat `0-1` with no extra work. Push `(2, 3)`.',
        'Pop `(2, 3)`: node `3` joins, total 6. Push `(2, 4)`.',
        'Pop `(2, 4)`: node `4` joins, total 8. All five nodes are in, so the loop stops. The leftovers `(4, 1)`, `(4, 3)` and `(5, 4)` would only have been skipped.',
      ],
    },
    {
      type: 'p',
      text: 'The loop looks like Dijkstra\'s, and the difference is the key that goes into the heap. Dijkstra pushes `dist[u] + w`, the cost of a whole route from the start. Prim\'s pushes `w` alone, the price of attaching one more node. The results differ too: Dijkstra builds a shortest-path tree from one source, which is generally not a minimum spanning tree.',
    },
    {
      type: 'p',
      text: 'Kruskal\'s algorithm (see the Kruskal\'s Algorithm pattern) reaches the same total from the other direction: it sorts all edges and keeps each one that joins two separate groups. Kruskal fits an edge list on a sparse graph. Prim\'s fits adjacency lists, and in its array form it is the better choice when nearly every pair of nodes is connected.',
    },
    {
      type: 'callout',
      title: 'Rule of thumb',
      text: 'Count the nodes you add. If the heap runs empty before all `n` have joined, the graph is disconnected and no spanning tree exists. Negative weights are fine: only the order of the weights matters, unlike in Dijkstra.',
    },
  ],
  complexity: {
    time: 'O(E log V)',
    space: 'O(V + E)',
    note: 'Each edge is pushed at most once, and each push or pop costs O(log E) = O(log V). The array version runs in O(V^2) time with O(V) extra space, which is better when E is close to V^2.',
  },
  variations: [
    {
      name: 'Dense graphs without an edge list',
      idea: 'When every pair of points can be linked, there are `V(V - 1) / 2` edges, and building them all costs `O(V^2)` memory before the heap even starts. Keep `best[v]`, the cheapest known link from the tree to `v`, compute distances on the fly, and pick the next node with a linear scan. That is `O(V^2)` time and `O(V)` memory.',
      code: `def min_cost_connect_points(points):
    n = len(points)
    best = [float('inf')] * n       # cheapest link to the tree
    best[0] = 0
    in_tree = [False] * n
    total = 0
    for _ in range(n):
        u = min((i for i in range(n) if not in_tree[i]),
                key=lambda i: best[i])
        in_tree[u] = True
        total += best[u]
        ux, uy = points[u]
        for v in range(n):          # update links through u
            if not in_tree[v]:
                d = abs(ux - points[v][0]) + abs(uy - points[v][1])
                best[v] = min(best[v], d)
    return total`,
      problems: ['connect-all-points'],
    },
    {
      name: 'Report a disconnected graph',
      idea: 'Offers may not be enough to reach every node. The heap then runs empty with fewer than `n` nodes added, and `prim_mst` returns -1. Parallel offers between the same two nodes need no special care: the cheaper one is popped first and the other is skipped as stale.',
      problems: ['village-fibre-budget'],
    },
    {
      name: 'Eager Prim\'s: push only improvements',
      idea: 'Lazy Prim\'s pushes every edge to an outside node, so the heap can grow to `E` entries. Keep `best[v]`, the cheapest link to `v` seen so far, and push only when an edge beats it. Stale entries can still appear and the worst case is unchanged, but the heap usually stays much smaller. A fully eager version uses an indexed heap with decrease-key, which never holds more than one entry per node.',
      code: `def prim_eager(n, edges):
    graph = [[] for _ in range(n)]
    for a, b, w in edges:
        graph[a].append((w, b))
        graph[b].append((w, a))
    best = [float('inf')] * n       # cheapest known link to each node
    best[0] = 0
    in_tree = [False] * n
    heap, total, added = [(0, 0)], 0, 0
    while heap:
        w, u = heapq.heappop(heap)
        if in_tree[u]:
            continue                # stale: a cheaper link won
        in_tree[u] = True
        total += w
        added += 1
        for wv, v in graph[u]:
            if not in_tree[v] and wv < best[v]:
                best[v] = wv        # better link: push it
                heapq.heappush(heap, (wv, v))
    return total if added == n else -1`,
      problems: ['village-fibre-budget'],
    },
    {
      name: 'Start from the virtual node',
      idea: 'When each node can be served on its own for a price, the Kruskal\'s Algorithm pattern adds an extra node joined to every node by that price. Prim\'s can start the tree at that extra node without building it: seed the heap with `(cost[i], i)` for every node. Each pop then buys either a generator or a wire, whichever attaches a house more cheaply.',
      code: `def min_power_cost(n, generator_cost, wires):
    graph = [[] for _ in range(n)]
    for a, b, cost in wires:
        graph[a].append((cost, b))
        graph[b].append((cost, a))
    heap = [(c, i) for i, c in enumerate(generator_cost)]
    heapq.heapify(heap)             # the plant is already in the tree
    powered, total = [False] * n, 0
    while heap:
        cost, u = heapq.heappop(heap)
        if powered[u]:
            continue                # stale
        powered[u] = True
        total += cost               # a generator or a wire
        for w, v in graph[u]:
            if not powered[v]:
                heapq.heappush(heap, (w, v))
    return total`,
      problems: ['power-every-house'],
    },
    {
      name: 'Neighbours made on demand',
      idea: 'Prim\'s only ever asks for the neighbours of the node that just joined, so a grid or a rule can supply them when needed. On a grid of heights where a cable between side-by-side cells costs their height difference, nothing is stored but the heap and the in-tree flags. Kruskal\'s would first list and sort all `2RC - R - C` edges.',
      code: `def grid_wiring_cost(heights):
    rows, cols = len(heights), len(heights[0])
    in_tree = [[False] * cols for _ in range(rows)]
    heap, total = [(0, 0, 0)], 0    # (cost, row, col)
    while heap:
        w, r, c = heapq.heappop(heap)
        if in_tree[r][c]:
            continue
        in_tree[r][c] = True
        total += w
        for y, x in (r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1):
            if 0 <= y < rows and 0 <= x < cols and not in_tree[y][x]:
                step = abs(heights[r][c] - heights[y][x])
                heapq.heappush(heap, (step, y, x))   # made on the spot
    return total`,
      problems: [],
    },
    {
      name: 'Free links and critical edges',
      idea: 'Free links work in Prim\'s as edges of weight 0, but both they and the edges every MST must use are simpler with union-find: see the Kruskal\'s Algorithm pattern.',
      problems: ['finish-the-network', 'critical-cables'],
    },
  ],
  pitfalls: [
    'Adding the weight before checking whether the node already joined the tree. A stale entry then adds an extra edge and the total comes out too high.',
    'Pushing `total + w` or `dist[u] + w` as in Dijkstra. That builds a shortest-path tree, which is usually not a minimum spanning tree.',
    'Returning the total without checking that all `n` nodes joined. A disconnected input then reports the cost of covering only part of the graph.',
    'Building every pair of points as an edge list and running the heap version. For 2,000 points that is about two million edges; the `O(V^2)` array version needs no edge list at all.',
    'Using it on a directed graph. Spanning trees are defined for undirected graphs, and the directed version (a minimum arborescence) needs a different algorithm.',
    'Expecting one particular tree. With tied weights several trees share the minimum total, so compare totals unless the statement fixes a tie-break.',
  ],
};

export default article;
