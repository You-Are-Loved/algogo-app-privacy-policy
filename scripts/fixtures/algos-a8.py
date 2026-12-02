# Reference solutions for src/data/more/algos-a8.ts (numbers 551-562).
import heapq
from collections import defaultdict


# ---------------------------------------------------------------- Segment Tree

def range_sum_queries(nums, ops):
    n = len(nums)
    tree = [0] * (n + 1)  # Fenwick tree over the current values
    values = list(nums)

    def add(i, delta):
        i += 1
        while i <= n:
            tree[i] += delta
            i += i & -i

    def prefix(i):  # values[0] + ... + values[i - 1]
        total = 0
        while i > 0:
            total += tree[i]
            i -= i & -i
        return total

    for i, x in enumerate(values):
        add(i, x)
    out = []
    for op in ops:
        if op[0] == 'set':
            _, i, value = op
            add(i, value - values[i])
            values[i] = value
        else:
            _, left, right = op
            out.append(prefix(right + 1) - prefix(left))
    return out


def range_min_queries(nums, ops):
    n = len(nums)
    size = 1
    while size < n:
        size *= 2
    inf = float('inf')
    tree = [inf] * (2 * size)
    for i, x in enumerate(nums):
        tree[size + i] = x
    for p in range(size - 1, 0, -1):
        tree[p] = min(tree[2 * p], tree[2 * p + 1])
    out = []
    for op in ops:
        if op[0] == 'set':
            _, i, value = op
            p = size + i
            tree[p] = value
            p //= 2
            while p:
                tree[p] = min(tree[2 * p], tree[2 * p + 1])
                p //= 2
        else:
            _, left, right = op
            lo, hi = left + size, right + size + 1
            best = inf
            while lo < hi:
                if lo & 1:
                    best = min(best, tree[lo])
                    lo += 1
                if hi & 1:
                    hi -= 1
                    best = min(best, tree[hi])
                lo //= 2
                hi //= 2
            out.append(best)
    return out


def count_smaller_within(nums, k):
    n = len(nums)
    ranks = {v: r for r, v in enumerate(sorted(set(nums)), 1)}
    m = len(ranks)
    tree = [0] * (m + 1)  # Fenwick tree: how many values of each rank are in reach

    def add(r, delta):
        while r <= m:
            tree[r] += delta
            r += r & -r

    def prefix(r):  # values in reach with rank 1..r
        total = 0
        while r > 0:
            total += tree[r]
            r -= r & -r
        return total

    out = [0] * n
    for i in range(n - 1, -1, -1):
        if i + k + 1 < n:
            add(ranks[nums[i + k + 1]], -1)  # just fell out of reach
        out[i] = prefix(ranks[nums[i]] - 1)
        add(ranks[nums[i]], 1)
    return out


def range_add_max(n, ops):
    best = [0] * (4 * n)  # max of the segment, including this node's own lazy add
    lazy = [0] * (4 * n)  # amount added to the whole segment at this node

    def add(node, lo, hi, left, right, value):
        if right < lo or hi < left:
            return
        if left <= lo and hi <= right:
            best[node] += value
            lazy[node] += value
            return
        mid = (lo + hi) // 2
        add(2 * node, lo, mid, left, right, value)
        add(2 * node + 1, mid + 1, hi, left, right, value)
        best[node] = max(best[2 * node], best[2 * node + 1]) + lazy[node]

    def query(node, lo, hi, left, right):
        if right < lo or hi < left:
            return None
        if left <= lo and hi <= right:
            return best[node]
        mid = (lo + hi) // 2
        a = query(2 * node, lo, mid, left, right)
        b = query(2 * node + 1, mid + 1, hi, left, right)
        top = a if b is None else b if a is None else max(a, b)
        return top + lazy[node]

    out = []
    for op in ops:
        if op[0] == 'add':
            _, left, right, value = op
            add(1, 0, n - 1, left, right, value)
        else:
            _, left, right = op
            out.append(query(1, 0, n - 1, left, right))
    return out


# ---------------------------------------------------------------- Shortest Path

def min_effort(heights):
    rows, cols = len(heights), len(heights[0])
    best = [[None] * cols for _ in range(rows)]
    best[0][0] = 0
    heap = [(0, 0, 0)]
    while heap:
        effort, r, c = heapq.heappop(heap)
        if r == rows - 1 and c == cols - 1:
            return effort
        if effort > best[r][c]:
            continue
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < rows and 0 <= nc < cols:
                cand = max(effort, abs(heights[nr][nc] - heights[r][c]))
                if best[nr][nc] is None or cand < best[nr][nc]:
                    best[nr][nc] = cand
                    heapq.heappush(heap, (cand, nr, nc))
    return best[rows - 1][cols - 1]


def swim_time(grid):
    n = len(grid)
    seen = [[False] * n for _ in range(n)]
    seen[0][0] = True
    heap = [(grid[0][0], 0, 0)]
    while heap:
        t, r, c = heapq.heappop(heap)
        if r == n - 1 and c == n - 1:
            return t
        for dr, dc in ((1, 0), (-1, 0), (0, 1), (0, -1)):
            nr, nc = r + dr, c + dc
            if 0 <= nr < n and 0 <= nc < n and not seen[nr][nc]:
                seen[nr][nc] = True
                heapq.heappush(heap, (max(t, grid[nr][nc]), nr, nc))
    return -1


def cheapest_with_coupon(n, roads, src, dst):
    adj = [[] for _ in range(n)]
    for a, b, cost in roads:
        adj[a].append((b, cost))
        adj[b].append((a, cost))
    inf = float('inf')
    dist = [[inf, inf] for _ in range(n)]  # [coupon unused, coupon spent]
    dist[src][0] = 0
    heap = [(0, src, 0)]
    while heap:
        d, u, used = heapq.heappop(heap)
        if d > dist[u][used]:
            continue
        for v, cost in adj[u]:
            moves = [(d + cost, used)]
            if not used:
                moves.append((d + cost // 2, 1))
            for nd, nused in moves:
                if nd < dist[v][nused]:
                    dist[v][nused] = nd
                    heapq.heappush(heap, (nd, v, nused))
    best = min(dist[dst])
    return -1 if best == inf else best


# ---------------------------------------------------------------- Minimum Spanning Tree

def _find(parent, x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]
        x = parent[x]
    return x


def min_cost_connect_points(points):
    n = len(points)
    inf = float('inf')
    dist = [inf] * n
    in_tree = [False] * n
    dist[0] = 0
    total = 0
    for _ in range(n):
        u = -1
        for i in range(n):
            if not in_tree[i] and (u == -1 or dist[i] < dist[u]):
                u = i
        in_tree[u] = True
        total += dist[u]
        ux, uy = points[u]
        for i in range(n):
            if not in_tree[i]:
                d = abs(points[i][0] - ux) + abs(points[i][1] - uy)
                if d < dist[i]:
                    dist[i] = d
    return total


def min_power_cost(n, generator_cost, wires):
    # Node n is a virtual power station; a generator is a wire to it.
    edges = [(cost, i, n) for i, cost in enumerate(generator_cost)]
    edges += [(cost, a, b) for a, b, cost in wires]
    edges.sort()
    parent = list(range(n + 1))
    total = 0
    for cost, a, b in edges:
        ra, rb = _find(parent, a), _find(parent, b)
        if ra != rb:
            parent[ra] = rb
            total += cost
    return total


def critical_edges(n, edges):
    order = sorted(range(len(edges)), key=lambda i: edges[i][2])

    def mst_weight(skip):
        parent = list(range(n))
        total = 0
        joined = 0
        for i in order:
            if i == skip:
                continue
            a, b, w = edges[i]
            ra, rb = _find(parent, a), _find(parent, b)
            if ra != rb:
                parent[ra] = rb
                total += w
                joined += 1
        return total if joined == n - 1 else None

    best = mst_weight(-1)
    out = []
    for i in range(len(edges)):
        w = mst_weight(i)
        if w is None or w > best:
            out.append(i)
    return out


def finish_network(n, existing, offers):
    parent = list(range(n))
    groups = n
    for a, b in existing:
        ra, rb = _find(parent, a), _find(parent, b)
        if ra != rb:
            parent[ra] = rb
            groups -= 1
    total = 0
    for a, b, cost in sorted(offers, key=lambda o: o[2]):
        if groups == 1:
            break
        ra, rb = _find(parent, a), _find(parent, b)
        if ra != rb:
            parent[ra] = rb
            groups -= 1
            total += cost
    return total if groups == 1 else -1


# ---------------------------------------------------------------- Graph

def find_itinerary(tickets, start):
    graph = defaultdict(list)
    for a, b in tickets:
        graph[a].append(b)
    for a in graph:
        graph[a].sort(reverse=True)  # pop() hands out the smallest destination
    route = []
    stack = [start]
    while stack:
        top = stack[-1]
        if graph[top]:
            stack.append(graph[top].pop())
        else:
            route.append(stack.pop())
    return route[::-1]
