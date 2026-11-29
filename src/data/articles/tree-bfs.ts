import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'tree-bfs',
  tagline: 'Visit a tree one level at a time with a queue.',
  intro:
    'Breadth-first search visits every node at depth 0, then every node at depth 1, and so on, using a first-in first-out queue. The brute force for a level question is one depth-first pass per level, or a pass that walks the whole tree even when the answer sits near the top. BFS touches each node once and meets nodes in order of distance from the root, so per-level answers come out directly and "nearest" questions can stop at the first match.',
  whenToUse: [
    'The answer is grouped by level: a list per level, or one number per level such as an average or a maximum.',
    'The problem asks for the minimum depth, the nearest node with some property, or the fewest steps from the root.',
    'The question is about what is visible from one side, or the first or last node in each row.',
    'Nodes on the same level have to be compared or linked to each other.',
    'The words "level", "row", "width", "layer" or "depth by depth" appear in the statement.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A queue hands nodes back in the order they were added. Start with the root in the queue. Take a node from the front, then add its children to the back. Children always go behind everything that is already waiting, so all nodes of one depth leave the queue before any node of the next depth.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'At the start of each round the queue holds exactly the nodes of one level, in left to right order, and nothing else. Processing that many nodes, and adding their children as you go, leaves the queue holding exactly the next level.',
    },
    {
      type: 'p',
      text: 'The queue itself does not mark where one level ends. The fix is to read the queue length **before** the round starts. That number is the size of the current level. Pop exactly that many nodes. Children added during the round are behind them and wait for the next round.',
    },
    {
      type: 'code',
      code: `from collections import deque

def level_order(root):
    if not root:
        return []
    out = []
    queue = deque([root])
    while queue:
        level = []
        for _ in range(len(queue)):  # size fixed up front
            node = queue.popleft()
            level.append(node.val)
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        out.append(level)
    return out`,
      caption: '`range(len(queue))` is evaluated once, so it keeps the old size while the queue grows.',
    },
    {
      type: 'steps',
      items: [
        'Tree: `3` has children `9` and `20`. `20` has children `15` and `7`. Queue starts as `[3]`.',
        'Round 1: size is 1. Pop `3`, add `9` and `20`. Level is `[3]`. Queue: `[9, 20]`.',
        'Round 2: size is 2. Pop `9` (no children). Pop `20`, add `15` and `7`. Level is `[9, 20]`. Queue: `[15, 7]`.',
        'Round 3: size is 2. Pop `15` and `7`, no children. Level is `[15, 7]`. Queue is empty.',
        'Result: `[[3], [9, 20], [15, 7]]`.',
      ],
    },
    {
      type: 'p',
      text: 'Because levels come out in order of depth, the first node that satisfies a condition is the shallowest one that does. That is why BFS is the right tool for minimum depth. A depth-first search has to finish both subtrees before it knows which leaf is closer. BFS returns as soon as it pops a leaf, and never looks at anything deeper.',
    },
    {
      type: 'code',
      code: `from collections import deque

def min_depth(root):
    if not root:
        return 0
    queue = deque([root])
    depth = 1
    while queue:
        for _ in range(len(queue)):
            node = queue.popleft()
            if not node.left and not node.right:
                return depth         # first leaf is nearest
            if node.left:
                queue.append(node.left)
            if node.right:
                queue.append(node.right)
        depth += 1
    return depth`,
      caption: 'On a tree with one very deep branch and one shallow leaf, this stops after a few nodes.',
    },
    {
      type: 'callout',
      title: 'Use a real queue',
      text: 'In Python, `list.pop(0)` shifts every remaining element and costs O(n) per call, which turns the traversal into O(n^2). `collections.deque` pops from the left in O(1).',
    },
    {
      type: 'p',
      text: 'The memory cost is the size of the largest level, since that is the most the queue ever holds. In a balanced tree the bottom level has about half of all nodes, so BFS uses O(n) memory there. A depth-first search on the same tree needs only O(log n). On a tree that is one long chain the situation flips: BFS holds one node at a time.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(w)',
    note: 'w is the widest level, which is up to n/2 nodes in a balanced tree.',
  },
  variations: [
    {
      name: 'One result per level',
      idea: 'Keep the level loop and change what is done with the nodes inside it. Collect the values for a full level-order listing, or reduce them to one number such as a sum, average or maximum. Counting the rounds gives the height of the tree.',
      code: `def level_averages(root):
    out, queue = [], deque([root] if root else [])
    while queue:
        size, total = len(queue), 0
        for _ in range(size):
            node = queue.popleft()
            total += node.val
            for kid in (node.left, node.right):
                if kid:
                    queue.append(kid)
        out.append(total / size)
    return out`,
      problems: ['level-order-traversal', 'average-of-levels', 'max-depth-binary-tree'],
    },
    {
      name: 'First or last node of each level',
      idea: 'Only one node per level matters. The loop index says where a node sits in its row: index `0` is the leftmost and index `size - 1` is the rightmost. Recording the rightmost value of every level gives the view from the right side.',
      code: `def right_side_view(root):
    out, queue = [], deque([root] if root else [])
    while queue:
        size = len(queue)
        for i in range(size):
            node = queue.popleft()
            if i == size - 1:       # last in this row
                out.append(node.val)
            for kid in (node.left, node.right):
                if kid:
                    queue.append(kid)
    return out`,
      problems: ['right-side-view'],
    },
    {
      name: 'Carry a position with each node',
      idea: 'Store a pair in the queue: the node and its index in a complete binary tree, where a node at index `i` has children at `2*i + 1` and `2*i + 2`. The gap between the first and last index on a level measures its width, counting missing nodes in between. Extra data in the queue entry is the general way to give BFS more context.',
      code: `def max_width(root):
    best, queue = 0, deque([(root, 0)] if root else [])
    while queue:
        first = queue[0][1]         # leftmost index
        for _ in range(len(queue)):
            node, i = queue.popleft()
            if node.left:
                queue.append((node.left, 2 * i + 1))
            if node.right:
                queue.append((node.right, 2 * i + 2))
        best = max(best, i - first + 1)
    return best`,
      problems: ['maximum-width-of-binary-tree'],
    },
    {
      name: 'Zigzag and bottom-up order',
      idea: 'The traversal stays the same and only the output order changes. For zigzag, reverse every second level list before appending it. For bottom-up, build the normal result and reverse the outer list at the end. Changing the order in which children are queued breaks the next level, so leave the queue alone.',
      problems: [],
    },
    {
      name: 'Shortest path in a graph',
      idea: 'The same queue works on any unweighted graph, where each round is one more step from the start. A graph can loop back on itself, so a visited set is required and a node must be marked when it is added to the queue. A tree needs no visited set because each node has one parent.',
      problems: ['shortest-path-unweighted'],
    },
  ],
  pitfalls: [
    'Writing `while i < len(queue)` or otherwise re-reading the queue length inside the level loop. The length grows as children are added and the levels run together.',
    'Using a list with `pop(0)` as the queue. The answer is correct but each pop is O(n).',
    'Not handling an empty tree. Putting `None` in the queue fails on the first `node.val`.',
    'Queueing `None` children and filtering later. It works, but the level sizes then count nodes that do not exist and break averages, widths and views.',
    'Treating a node with one child as a leaf in minimum depth. A leaf has no children at all.',
  ],
};

export default article;
