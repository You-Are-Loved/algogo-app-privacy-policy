import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'topological-sort',
  tagline: 'Order tasks so every dependency comes first.',
  intro:
    'Topological sort takes a directed graph of "A must come before B" rules and produces one order that respects all of them. The brute force tries orderings and checks each against the rules, which is factorial in the number of items. Topological sort instead repeatedly outputs an item that has nothing left to wait for, so it touches each node and each edge once. It also tells you when no valid order exists, because that happens exactly when the rules contain a cycle.',
  whenToUse: [
    'The statement has prerequisites, dependencies, build order, or "must happen before" pairs.',
    'You are asked whether all tasks can be finished, which is a question about cycles in a directed graph.',
    'You must return one valid order, or the minimum number of rounds when independent tasks run in parallel.',
    'You are given sorted examples and must recover the ordering rule behind them, as with an unknown alphabet.',
    'A dynamic programming problem on a directed acyclic graph needs its states evaluated in dependency order.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Model each item as a node and each rule "u before v" as an edge from `u` to `v`. The **in-degree** of a node is the number of edges pointing at it, which is the number of prerequisites it is still waiting for. A node with in-degree 0 is safe to output now. Outputting it satisfies one prerequisite of each node it points to, so their in-degrees drop by one. This is Kahn\'s algorithm.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: '`indegree[v]` always equals the number of prerequisites of `v` that have not been output yet. A node enters the queue only when that number reaches 0, so every prerequisite is already in the output ahead of it.',
    },
    {
      type: 'code',
      code: `from collections import deque

def topo_order(n, edges):
    graph = [[] for _ in range(n)]
    indegree = [0] * n
    for u, v in edges:             # u must come before v
        graph[u].append(v)
        indegree[v] += 1
    queue = deque(i for i in range(n) if indegree[i] == 0)
    order = []
    while queue:
        u = queue.popleft()
        order.append(u)
        for v in graph[u]:
            indegree[v] -= 1       # v waits for one less
            if indegree[v] == 0:
                queue.append(v)
    return order if len(order) == n else []   # [] on a cycle`,
      caption: "Kahn's algorithm. Returns an empty list when there is a cycle.",
    },
    {
      type: 'steps',
      items: [
        'Input: `n = 4`, edges `[[0, 1], [0, 2], [1, 3], [2, 3]]`. In-degrees are `[0, 1, 1, 2]`.',
        'Only node `0` has in-degree 0. Queue: `[0]`.',
        'Pop `0` and output it. Its neighbors `1` and `2` drop to in-degree 0 and join the queue. Queue: `[1, 2]`.',
        'Pop `1` and output it. Node `3` drops from 2 to 1. It still waits for `2`, so it stays out of the queue.',
        'Pop `2` and output it. Node `3` drops to 0 and joins the queue.',
        'Pop `3`. The order is `[0, 1, 2, 3]`, and its length equals `n`, so there was no cycle.',
      ],
    },
    {
      type: 'callout',
      title: 'Why a short output means a cycle',
      text: 'Every node on a cycle waits for another node on the same cycle. None of them can reach in-degree 0, so none is ever queued. If the output has fewer than `n` nodes, the missing nodes are on a cycle or depend on one.',
    },
    {
      type: 'p',
      text: 'The second approach is depth-first search. Finish a node only after finishing everything it points to, and record nodes in the order they finish. A node is recorded after all the nodes that must come later, so the reversed list is a valid order. Three states detect cycles: reaching a node that is still **on the current path** means the path has looped back on itself.',
    },
    {
      type: 'code',
      code: `def topo_dfs(n, edges):
    graph = [[] for _ in range(n)]
    for u, v in edges:
        graph[u].append(v)
    state = [0] * n        # 0 new, 1 on the path, 2 done
    order = []
    def visit(u):
        if state[u] == 1:
            return False   # back on the current path: cycle
        if state[u] == 2:
            return True    # finished earlier, nothing to do
        state[u] = 1
        for v in graph[u]:
            if not visit(v):
                return False
        state[u] = 2
        order.append(u)    # after everything it points to
        return True
    for u in range(n):
        if not visit(u):
            return []
    return order[::-1]`,
      caption: 'Post-order DFS, reversed at the end.',
    },
    {
      type: 'p',
      text: 'Kahn\'s algorithm has a useful extra property. If you process the queue one full layer at a time, layer 1 holds everything with no prerequisites, layer 2 holds everything unlocked by layer 1, and so on. The number of layers is the minimum number of rounds when all ready tasks can run at once. It equals the number of nodes on the longest dependency chain.',
    },
    {
      type: 'code',
      code: `def min_rounds(n, edges):
    graph = [[] for _ in range(n)]
    indegree = [0] * n
    for u, v in edges:
        graph[u].append(v)
        indegree[v] += 1
    level = [i for i in range(n) if indegree[i] == 0]
    done = rounds = 0
    while level:
        rounds += 1                # run this whole layer
        done += len(level)
        nxt = []
        for u in level:
            for v in graph[u]:
                indegree[v] -= 1
                if indegree[v] == 0:
                    nxt.append(v)
        level = nxt
    return rounds if done == n else -1`,
      caption: 'Layered Kahn. Returns -1 when a cycle blocks some tasks.',
    },
  ],
  complexity: {
    time: 'O(V + E)',
    space: 'O(V + E)',
    note: 'Each node is queued once and each edge is relaxed once. The adjacency list is what takes the space.',
  },
  variations: [
    {
      name: 'Cycle check only',
      idea: 'When the question is whether everything can be finished, you do not need the order. Count how many nodes Kahn\'s algorithm outputs and compare with `n`, or run the three-state DFS and stop at the first node found on the current path.',
      problems: ['course-schedule', 'has-deadlock'],
    },
    {
      name: 'Return a valid order',
      idea: 'Keep the output list and return it when its length is `n`. Many orders can be valid, so the judge accepts any of them unless the statement fixes a tie-break. For the smallest order by label, replace the queue with a min-heap.',
      problems: ['course-schedule-ii'],
    },
    {
      name: 'Minimum rounds in parallel',
      idea: 'Process the queue layer by layer and count the layers. Each layer is a set of tasks whose prerequisites all finished in earlier rounds, so they can run together. The answer is the length of the longest chain.',
      problems: ['minimum-semesters-courses'],
    },
    {
      name: 'Build the graph from examples',
      idea: 'The edges are not given. Compare each pair of adjacent words in the sorted list: the first position where they differ gives one edge between two letters, and nothing after it carries information. If a word comes after a longer word that it is a prefix of, the input is invalid.',
      code: `def order_edges(words):
    edges = set()
    for a, b in zip(words, words[1:]):
        for x, y in zip(a, b):
            if x != y:
                edges.add((x, y))  # x sorts before y
                break
        else:
            if len(a) > len(b):
                return None        # "abc" before "ab"
    return edges`,
      problems: ['alien-dictionary'],
    },
    {
      name: 'Peel from the end',
      idea: 'To find nodes that can never reach a cycle, reverse every edge and track out-degree instead of in-degree. Nodes with no outgoing edges are safe. Removing them may leave other nodes with no remaining outgoing edges, and those become safe next.',
      problems: ['walks-that-always-end'],
    },
  ],
  pitfalls: [
    'Reversing the edge direction. A pair `[a, b]` often means "b before a". Read the statement, then write the direction as a comment next to the loop that builds the graph.',
    'Forgetting to compare the output length with `n`. Without that check a graph with a cycle silently returns a partial order.',
    'Using a plain visited set in the DFS version. Two states cannot tell "on the current path" from "finished earlier", so a node reached by two different routes is reported as a cycle.',
    'Leaving out nodes that have no edges. Size the in-degree table from the node count or the full set of letters, not from the edge list.',
    'Counting a duplicate edge twice in the in-degree when edges are stored in a set. The count then never reaches 0 and the node is never output.',
  ],
};

export default article;
