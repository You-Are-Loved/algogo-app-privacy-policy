import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'graphs',
  tagline: 'Build an adjacency list, then let BFS or DFS do the exploring.',
  intro:
    'A graph is a set of nodes joined by edges: cities and roads, people and friendships, words that differ by one letter. Most graph problems hand you a list of edges and ask about connections. Can A reach B, how many hops apart are they, how many separate groups are there, is there a loop. Trying every route from every node repeats the same walks and grows exponentially. Breadth-first and depth-first search visit each node once and scan each adjacency list once, so they answer all of these questions in `O(V + E)` time, where `V` is the number of nodes and `E` the number of edges.',
  whenToUse: [
    'The input is a list of pairs, such as roads, friendships, flights or dependencies, and the question is who can reach whom.',
    'You need the fewest moves, hops or transformations between two states, and every move costs the same.',
    'You must count separate groups, check that everything is connected, or find out whether there is a loop.',
    'Items have to be split into two sides so that every link crosses between them.',
    'Nobody lists the nodes: they are states such as words, lock combinations or board squares, and a rule says which states are one move apart.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Start by turning the edge list into an **adjacency list**: for each node, the nodes one edge away. For an undirected edge `[a, b]`, add `b` to the list of `a` and `a` to the list of `b`. For a directed edge, add it only in the direction of travel. An **adjacency matrix** (`n` by `n` booleans) answers "is there an edge from `a` to `b`" in O(1), but it costs O(V^2) memory and O(V) to list one node\'s neighbors. Use it only when the input already is a matrix or almost every pair is connected.',
    },
    {
      type: 'code',
      code: `from collections import defaultdict

def build_graph(edges, directed=False):
    graph = defaultdict(list)
    for a, b in edges:
        graph[a].append(b)          # a -> b
        if not directed:
            graph[b].append(a)      # and b -> a
    return graph`,
      caption: 'A node with no edges never appears in a `defaultdict`, so loop over `range(n)` when every node matters.',
    },
    {
      type: 'p',
      text: 'Breadth-first search explores in rings. It visits the start, then every node one edge away, then every node two edges away. A queue keeps that order, because nodes leave in the order they were found. So the first time BFS reaches a node, it has used the fewest possible edges, and that count is final.',
    },
    {
      type: 'code',
      code: `from collections import deque

def shortest_path(n, edges, src, dst):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)
    dist = [-1] * n                 # -1: not reached yet
    dist[src] = 0
    queue = deque([src])
    while queue:
        u = queue.popleft()
        if u == dst:
            return dist[u]
        for v in graph[u]:
            if dist[v] == -1:       # mark when queued
                dist[v] = dist[u] + 1
                queue.append(v)
    return -1`,
      caption: 'BFS for the fewest edges. `dist` doubles as the visited marker.',
    },
    {
      type: 'steps',
      items: [
        'Edges `[0, 1]`, `[0, 2]`, `[1, 3]`, `[2, 3]`, `[2, 4]`, `[3, 5]`, `[4, 5]`. Find the fewest edges from `0` to `5`. Start with `dist[0] = 0` and queue `[0]`.',
        'Pop `0`. Neighbors `1` and `2` are new, so both get distance 1. Queue `[1, 2]`.',
        'Pop `1`. Node `0` is marked. Node `3` is new and gets distance 2. Queue `[2, 3]`.',
        'Pop `2`. Nodes `0` and `3` are marked, so `3` is not queued a second time. Node `4` gets distance 2. Queue `[3, 4]`.',
        'Pop `3`. Node `5` is new and gets distance 3. Queue `[4, 5]`.',
        'Pop `4`: both neighbors are marked. Pop `5`: it is the target, so the answer is `dist[5] = 3`.',
      ],
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'The queue always holds some nodes at distance `d` followed by some nodes at distance `d + 1`, and nothing else. Nodes leave in order of distance, so a distance is final the moment it is written. That holds only when every edge costs one step. With weighted edges a path with more edges can be cheaper, and you need the Dijkstra\'s Algorithm pattern.',
    },
    {
      type: 'p',
      text: 'Depth-first search follows one path as far as it goes before backing up. It does not find fewest hops, but it is the simplest way to answer reachability and to count **connected components**: loop over every node, and each time you meet one that is still unmarked, count a new component and mark everything reachable from it. Recursion is shortest to write, but Python stops at about 1,000 nested calls, so large graphs need an explicit stack.',
    },
    {
      type: 'code',
      code: `def count_components(n, edges):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)
    seen = [False] * n
    count = 0
    for start in range(n):
        if seen[start]:
            continue
        count += 1                  # a new component
        seen[start] = True
        stack = [start]
        while stack:
            u = stack.pop()
            for v in graph[u]:
                if not seen[v]:
                    seen[v] = True
                    stack.append(v)
    return count`,
      caption: 'Search with an explicit stack. Isolated nodes are components of size 1.',
    },
    {
      type: 'p',
      text: 'Cycle detection depends on direction. In an **undirected** graph every edge is stored both ways, so from `v` you always see `u`, the node you just came from. That is the same edge, not a loop. Remember each node\'s parent and report a cycle only when a marked neighbor is not the parent. In a **directed** graph that test is wrong: reaching a finished node again from another branch is not a loop. There you need three states (new, on the current path, done) and a cycle is an edge back to a node still on the path, as the Topological Sort pattern shows.',
    },
    {
      type: 'code',
      code: `def has_cycle(n, edges):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)
    seen = [False] * n
    for start in range(n):
        if seen[start]:
            continue
        seen[start] = True
        stack = [(start, -1)]       # (node, parent)
        while stack:
            u, parent = stack.pop()
            for v in graph[u]:
                if v == parent:
                    continue        # the edge we came in on
                if seen[v]:
                    return True     # a second route to v
                seen[v] = True
                stack.append((v, u))
    return False`,
      caption: 'Undirected cycle check. Two copies of the same edge also count as a cycle.',
    },
    {
      type: 'callout',
      title: 'BFS or DFS',
      text: 'If the question says fewest, shortest or minimum steps and all steps cost the same, use BFS. For reachability, components, cycles and coloring both work, and DFS is usually shorter. BFS layers also carry extra answers: keep `ways[v]`, add `ways[u]` to it for every edge with `dist[v] == dist[u] + 1`, and you have counted the shortest routes.',
    },
  ],
  complexity: {
    time: 'O(V + E)',
    space: 'O(V + E)',
    note: 'Each node is queued or pushed once and each adjacency list is scanned once. The adjacency list takes O(V + E) memory; the marks and the queue or stack take O(V).',
  },
  variations: [
    {
      name: 'Reachability and components',
      idea: 'Can everything be reached from one node? Run one search and check that it marked all `n` nodes. How many groups? Start a new search from every unmarked node, as `count_components` does. A graph is a tree exactly when it has `n - 1` edges and is connected, so a tree check is one comparison of `len(edges)` with `n - 1` followed by one search. When the input is an `n` by `n` matrix, read the neighbors of `i` straight from row `i`.',
      problems: ['number-connected-components', 'number-of-provinces', 'every-door-unlocked', 'reach-all-nodes', 'graph-valid-tree'],
    },
    {
      name: 'Two-coloring',
      idea: 'A graph is bipartite when its nodes split into two groups with every edge crossing between them. Give the start of each component color 0, give every neighbor the opposite color, and fail when an edge joins two nodes of the same color. That happens exactly when the graph contains a cycle of odd length.',
      code: `def is_bipartite(n, edges):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)
    color = [-1] * n
    for start in range(n):          # every component
        if color[start] != -1:
            continue
        color[start] = 0
        queue = deque([start])
        while queue:
            u = queue.popleft()
            for v in graph[u]:
                if color[v] == -1:
                    color[v] = 1 - color[u]
                    queue.append(v)
                elif color[v] == color[u]:
                    return False    # odd cycle
    return True`,
      problems: ['is-graph-bipartite'],
    },
    {
      name: 'Clone with a map',
      idea: 'To deep-copy a graph of node objects, keep a map from each original node to its copy. Create the copy the first time a node is reached, and use the map both as the visited set and to wire each edge to the right copy. Without it, a cycle makes the copy run forever and a node reached twice is copied twice.',
      code: `def clone_graph(node):
    if node is None:
        return None
    copies = {node: Node(node.val)}     # original -> copy
    stack = [node]
    while stack:
        u = stack.pop()
        for v in u.neighbors:
            if v not in copies:
                copies[v] = Node(v.val)
                stack.append(v)
            copies[u].neighbors.append(copies[v])
    return copies[node]`,
      problems: [],
    },
    {
      name: 'Multi-source BFS',
      idea: 'When each node needs its distance to the **nearest** of several sources, such as the closest exit from every room, put every source in the queue at distance 0 before the loop starts. The search grows from all of them at once, and each node is reached first from its closest source. One `O(V + E)` pass replaces one search per source. The Island (Matrix Traversal) pattern shows it on grids, where it appears most often.',
      code: `def nearest_exit(n, edges, exits):
    graph = [[] for _ in range(n)]
    for a, b in edges:
        graph[a].append(b)
        graph[b].append(a)
    dist = [-1] * n
    for e in exits:
        dist[e] = 0                 # every exit starts at 0
    queue = deque(exits)
    while queue:
        u = queue.popleft()
        for v in graph[u]:
            if dist[v] == -1:
                dist[v] = dist[u] + 1
                queue.append(v)
    return dist                     # -1: no exit reachable`,
      problems: [],
    },
    {
      name: 'Implicit graphs and states',
      idea: 'Sometimes nobody gives you edges. The nodes are states (a word, a lock combination, a knight square, or a cell plus the number of walls broken so far) and a rule generates the neighbors of a state when it is popped. Run the same BFS with a set of seen states. If something like a remaining budget changes which moves are allowed, it has to be part of the state.',
      code: `def ladder_length(begin_word, end_word, word_list):
    words = set(word_list)
    if end_word not in words:
        return 0
    queue = deque([(begin_word, 1)])
    seen = {begin_word}
    while queue:
        word, length = queue.popleft()
        if word == end_word:
            return length
        for i in range(len(word)):
            for ch in 'abcdefghijklmnopqrstuvwxyz':
                nxt = word[:i] + ch + word[i + 1:]
                if nxt in words and nxt not in seen:
                    seen.add(nxt)
                    queue.append((nxt, length + 1))
    return 0`,
      problems: ['word-ladder', 'knight-around-the-pawns', 'wrecking-ball-shortcut'],
    },
    {
      name: 'Every edge exactly once',
      idea: 'A route that uses every **edge** once, such as every plane ticket, is an Eulerian path, and a plain search over nodes does not find it. Hierholzer\'s algorithm does: walk from the start, deleting each edge as you use it, and add a node to the route only when it has no unused edges left. The route comes out reversed. For the alphabetically smallest route, always take the smallest destination first.',
      code: `def find_itinerary(tickets, start):
    graph = defaultdict(list)
    for a, b in sorted(tickets, reverse=True):
        graph[a].append(b)          # smallest destination last
    route, stack = [], [start]
    while stack:
        while graph[stack[-1]]:
            stack.append(graph[stack[-1]].pop())  # use a ticket
        route.append(stack.pop())   # no tickets left here
    return route[::-1]`,
      problems: ['reconstruct-itinerary'],
    },
  ],
  pitfalls: [
    'Marking a node when it leaves the queue instead of when it enters. Every neighbor that finds it first queues it again, so it is processed several times and the queue holds far more than `V` entries.',
    'Storing an undirected edge in one direction only, or a directed edge in both. Read the statement and write the direction as a comment on the line that builds the graph.',
    'Looping only over nodes that appear in the edge list. Isolated nodes still count as components and still have to be reachable, so loop over `range(n)`.',
    'Using the parent check to find cycles in a directed graph. Reaching a finished node through a second branch is not a loop there. Use the three-state search.',
    'Using BFS for the cheapest route when edges have different costs. BFS minimizes the number of edges, not their total weight.',
    'Writing recursive DFS for a graph with 100,000 nodes in Python. A long path exceeds the default recursion limit of 1,000. Use an explicit stack.',
  ],
};

export default article;
