import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'dijkstra',
  tagline: 'Settle the closest unfinished node, relax its edges, repeat.',
  intro:
    'Dijkstra\'s algorithm finds the cheapest route from one start node to every other node when no edge has a negative weight. Breadth-first search counts edges, so it gives wrong answers as soon as a route with more edges can cost less. Trying every route is exponential. Dijkstra keeps a min-heap of tentative distances and always takes the closest node that is not finished yet. That node\'s distance can never improve later, so each node is settled once and the whole run costs `O((V + E) log V)`.',
  whenToUse: [
    'Edges have different non-negative costs (times, prices, distances) and you need the cheapest route, or the time for a signal to reach everything.',
    'A route is judged by its worst step, such as the steepest climb or the highest point, and you want the route whose worst step is smallest.',
    'A grid has a cost on each move or cell, so counting steps with BFS would give the wrong answer.',
    'The route carries extra rules, such as one discount to spend, that can be folded into the state.',
    'The number of edges on the route is limited, which needs a variant that tracks how many edges were used.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'BFS settles nodes by the number of edges. Take an edge `A-B` of cost 10 and a detour `A-C`, `C-B` of cost 1 each. BFS reaches `B` after one edge and reports 10, but the two-edge route costs 2. The order should follow the **total cost so far**, and a min-heap of `(distance, node)` pairs hands out the smallest one each time.',
    },
    {
      type: 'p',
      text: 'Keep `dist`, the best cost found so far for each node. Pop the smallest pair. If its distance is larger than `dist[u]`, a better entry for `u` was already handled, so skip it. Otherwise `u` is **settled**: no cheaper route to it exists. Then **relax** each edge `u -> v` of weight `w`: if `dist[u] + w` beats `dist[v]`, record the new value and push it.',
    },
    {
      type: 'code',
      code: `import heapq

def dijkstra(n, edges, src):
    graph = [[] for _ in range(n)]
    for u, v, w in edges:
        graph[u].append((v, w))     # directed u -> v
    dist = [float('inf')] * n
    dist[src] = 0
    heap = [(0, src)]               # (distance, node)
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue                # stale entry: skip it
        for v, w in graph[u]:
            nd = d + w
            if nd < dist[v]:        # relax the edge
                dist[v] = nd
                heapq.heappush(heap, (nd, v))
    return dist`,
      caption: 'Lazy deletion: a node can be in the heap several times, and only the entry that matches `dist` does any work.',
    },
    {
      type: 'steps',
      items: [
        'Undirected edges `0-1` (4), `0-2` (1), `1-2` (2), `1-3` (1), `2-3` (5), `3-4` (3), each passed in both directions, start `0`. `dist = [0, inf, inf, inf, inf]`, heap `[(0, 0)]`.',
        'Pop `(0, 0)` and settle `0`. Relax its edges: `dist[1] = 4`, `dist[2] = 1`. Heap `[(1, 2), (4, 1)]`.',
        'Pop `(1, 2)` and settle `2`. Through `2`, node `1` costs `1 + 2 = 3`, better than 4, so push `(3, 1)`. Node `3` gets 6. The old `(4, 1)` stays in the heap.',
        'Pop `(3, 1)` and settle `1`. Node `3` improves to `3 + 1 = 4`, so push `(4, 3)`.',
        'Pop `(4, 1)`. Node `1` is already settled at 3, so this entry is stale and skipped. Pop `(4, 3)`, settle `3`, and give node `4` the distance 7.',
        'Pop the stale `(6, 3)` and skip it, then settle `4` at 7. Final `dist = [0, 3, 1, 4, 7]`.',
      ],
    },
    {
      type: 'callout',
      title: 'Why a popped node is final',
      text: 'When `u` comes off the heap with distance `d`, every other unsettled node is at least `d` away. Any route to `u` that has not been found yet must pass through one of those nodes and then add edges of weight 0 or more, so it costs at least `d`. A negative edge breaks exactly this step: a route could get cheaper after leaving the frontier, and a settled node would be wrong.',
    },
    {
      type: 'p',
      text: 'With negative weights use Bellman-Ford, which relaxes every edge in `V - 1` rounds and runs in `O(V * E)`. If an extra round still improves something, there is a negative cycle and no cheapest route exists.',
    },
    {
      type: 'p',
      text: 'Two cheap additions cover most follow-up questions. When only one target matters, return as soon as it is **popped**: its distance is final then, but not when it is first pushed. To rebuild the route, record `parent[v] = u` every time an edge improves `dist[v]`, then walk back from the target.',
    },
    {
      type: 'code',
      code: `def shortest_route(graph, src, dst):
    dist, parent = {src: 0}, {src: None}
    heap = [(0, src)]
    while heap:
        d, u = heapq.heappop(heap)
        if d > dist[u]:
            continue
        if u == dst:                # final once popped
            path = []
            while u is not None:
                path.append(u)
                u = parent[u]
            return d, path[::-1]
        for v, w in graph[u]:
            if d + w < dist.get(v, float('inf')):
                dist[v], parent[v] = d + w, u
                heapq.heappush(heap, (d + w, v))
    return -1, []`,
      caption: '`graph[u]` lists `(v, w)` pairs. Returns the cost and the nodes on one cheapest route.',
    },
    {
      type: 'callout',
      title: 'Rule of thumb',
      text: 'Push `(distance, node)`, never `(node, distance)`, because Python compares tuples from the left. Settle on pop, not on push. Skip any popped entry whose distance is larger than the best known one.',
    },
  ],
  complexity: {
    time: 'O((V + E) log V)',
    space: 'O(V + E)',
    note: 'Each improving edge pushes one entry, so the heap holds at most about E entries and each operation costs O(log E) = O(log V). On a dense graph, scanning an array for the closest node gives O(V^2) instead.',
  },
  variations: [
    {
      name: 'Time to reach everything',
      idea: 'When a signal starts at one node and the question is when the last node hears it, run Dijkstra and return the largest distance, or -1 if some node was never reached. This version settles a node the first time it is popped and keeps the results in a dictionary, which also handles labels from `1` to `n`.',
      code: `from collections import defaultdict

def network_delay_time(times, n, k):
    graph = defaultdict(list)
    for u, v, w in times:
        graph[u].append((v, w))
    done = {}                       # node -> final time
    heap = [(0, k)]
    while heap:
        d, u = heapq.heappop(heap)
        if u in done:
            continue                # settled already
        done[u] = d
        for v, w in graph[u]:
            if v not in done:
                heapq.heappush(heap, (d + w, v))
    return max(done.values()) if len(done) == n else -1`,
      problems: ['network-delay-time'],
    },
    {
      name: 'Minimax paths',
      idea: 'Sometimes a route costs its **largest** step, such as the steepest climb or the highest cell, instead of the sum. Replace `d + w` with `max(d, w)` and keep everything else. The settle argument still holds, because extending a route can never make its maximum smaller. On a grid each cell is a node and its four neighbors are its edges.',
      code: `def min_effort(heights):
    rows, cols = len(heights), len(heights[0])
    best = [[float('inf')] * cols for _ in range(rows)]
    best[0][0] = 0
    heap = [(0, 0, 0)]              # (effort, row, col)
    while heap:
        e, r, c = heapq.heappop(heap)
        if e > best[r][c]:
            continue
        if (r, c) == (rows - 1, cols - 1):
            return e
        for nr, nc in ((r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)):
            if 0 <= nr < rows and 0 <= nc < cols:
                step = abs(heights[nr][nc] - heights[r][c])
                ne = max(e, step)   # worst step, not a sum
                if ne < best[nr][nc]:
                    best[nr][nc] = ne
                    heapq.heappush(heap, (ne, nr, nc))`,
      problems: ['least-effort-trail', 'swim-in-rising-water', 'gentlest-hiking-route'],
    },
    {
      name: 'Expand the state',
      idea: 'When something besides the position changes future costs, such as whether a coupon is still unused, make it part of the node. Here a state is `(town, used)`, so there are `2V` states, and each road gives two moves: pay full price and keep the coupon, or pay half and spend it. Dijkstra runs unchanged on the larger graph. When every move costs 1 and the extra field is a budget, the heap becomes a plain BFS queue.',
      code: `def cheapest_with_coupon(n, roads, src, dst):
    graph = [[] for _ in range(n)]
    for a, b, cost in roads:
        graph[a].append((b, cost))
        graph[b].append((a, cost))
    dist = {(src, 0): 0}
    heap = [(0, src, 0)]            # (toll, town, coupon used)
    while heap:
        d, u, used = heapq.heappop(heap)
        if d > dist[(u, used)]:
            continue
        if u == dst:
            return d
        for v, cost in graph[u]:
            moves = [(d + cost, used)]
            if not used:
                moves.append((d + cost // 2, 1))
            for nd, state in moves:
                if nd < dist.get((v, state), float('inf')):
                    dist[(v, state)] = nd
                    heapq.heappush(heap, (nd, v, state))
    return -1`,
      problems: ['cheapest-route-with-coupon', 'wrecking-ball-shortcut'],
    },
    {
      name: 'At most k stops',
      idea: 'With a limit on the number of flights, Dijkstra on cost alone is wrong. It settles a city with its cheapest route even if that route used up the stops, and drops a pricier route that still had stops to spare. Bellman-Ford rounds fix it: after round `i`, `cost` holds the cheapest price using at most `i` edges. Copy the array each round so one round cannot chain two edges. The run takes `O(k * E)`. Dijkstra over `(city, flights used)` states also works.',
      code: `def find_cheapest_price(n, flights, src, dst, k):
    cost = [float('inf')] * n
    cost[src] = 0
    for _ in range(k + 1):          # at most k + 1 flights
        nxt = cost[:]               # read last round, write this one
        for u, v, price in flights:
            if cost[u] + price < nxt[v]:
                nxt[v] = cost[u] + price
        cost = nxt
    return -1 if cost[dst] == float('inf') else cost[dst]`,
      problems: ['cheapest-flights-k-stops'],
    },
    {
      name: '0-1 BFS',
      idea: 'When every weight is 0 or 1, a double-ended queue replaces the heap. Push a neighbor reached by a 0 edge to the **front** and one reached by a 1 edge to the back. The deque then holds at most two distance values in sorted order, as in plain BFS, and the run takes `O(V + E)`. Typical uses are grids where some moves are free and others cost one, such as removing obstacles.',
      code: `from collections import deque

def zero_one_bfs(graph, src):
    dist = [float('inf')] * len(graph)
    dist[src] = 0
    dq = deque([src])
    while dq:
        u = dq.popleft()
        for v, w in graph[u]:       # w is 0 or 1
            if dist[u] + w < dist[v]:
                dist[v] = dist[u] + w
                if w == 0:
                    dq.appendleft(v)
                else:
                    dq.append(v)
    return dist`,
      problems: [],
    },
  ],
  pitfalls: [
    'Marking a node done when it is pushed, as in BFS. A node is often pushed first with a poor distance and later with a better one. Settle it only when it is popped.',
    'Leaving out the stale-entry check. The answers stay correct, but every outdated copy of a node scans its edges again, which can turn a fast run into a timeout.',
    'Running it on a graph with negative weights. A version that settles each node once returns wrong distances without any error. The lazy template stays correct only by processing nodes again, which can take exponential time and never ends on a negative cycle. Use Bellman-Ford.',
    'Using plain Dijkstra when the number of stops is limited. The cheapest route to a middle city can use up the stops and hide a pricier route that could still finish.',
    'Pushing `(node, distance)` instead of `(distance, node)`. The heap then pops by node label. A version that settles on first pop returns wrong distances, and the `dist` check version stays correct only by redoing a lot of work.',
    'Sizing arrays with `n` when nodes are labeled `1` to `n`, as in Network Delay Time. Use `n + 1` slots or a dictionary.',
  ],
};

export default article;
