import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'tree-dfs',
  tagline: 'Follow one branch to the bottom, then back up with an answer.',
  intro:
    'Depth-first search goes from a node all the way down one child before it looks at the other, and recursion does the bookkeeping. The brute force for most tree questions recomputes something for every node, such as calling a height function at each node, which costs O(n^2) on a skewed tree. A single DFS visits every node once and passes information along as it goes: down through arguments and up through return values. Its memory use is the height of the tree, not the width.',
  whenToUse: [
    'The question is about root-to-leaf paths: whether one exists, how many there are, or what they contain.',
    'The answer for a node depends on the answers for its two subtrees, such as height, diameter, balance or a best path sum.',
    'The tree is a binary search tree and sorted order would help. An in-order walk visits a BST in ascending order.',
    'Two trees, or two halves of one tree, have to be compared node by node.',
    'The tree must be rebuilt or edited from the leaves up, where a child may be removed or replaced before its parent is decided.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A tree is defined recursively: a node plus a left subtree plus a right subtree. DFS uses that directly. Write a function that solves the problem for one node, assuming the same function already works on its children. The call stack remembers the path from the root to the current node, so there is nothing to track by hand.',
    },
    {
      type: 'callout',
      title: 'Two directions of information',
      text: 'Arguments carry facts **down** from ancestors: the remaining sum, the depth, the allowed value range. Return values carry facts **up** from descendants: height, count, best sum. Before writing code, decide which direction each piece of the answer travels.',
    },
    {
      type: 'p',
      text: 'Top-down first. To check whether some root-to-leaf path adds up to `target`, subtract each node value on the way down. A leaf then only has to compare what is left with its own value. No node needs to know anything about what is below it.',
    },
    {
      type: 'code',
      code: `def has_path_sum(root, target):
    if not root:
        return False              # ran off the tree
    if not root.left and not root.right:
        return root.val == target # leaf: decide here
    rest = target - root.val      # pass the rest down
    return (has_path_sum(root.left, rest)
            or has_path_sum(root.right, rest))`,
      caption: 'Pre-order: the node does its work before the children are visited.',
    },
    {
      type: 'steps',
      items: [
        'Tree: `5` has children `4` and `8`. `4` has a left child `11`. `11` has children `7` and `2`. Target is `22`.',
        'At `5`: not a leaf. Pass `22 - 5 = 17` to the children.',
        'At `4`: pass `17 - 4 = 13`. At `11`: pass `13 - 11 = 2`.',
        'At leaf `7`: `7 != 2`, return `False`. The call returns to `11`, which tries its right child.',
        'At leaf `2`: `2 == 2`, return `True`. The `or` passes `True` up through `11`, `4` and `5` without visiting `8`.',
      ],
    },
    {
      type: 'p',
      text: 'Bottom-up is for answers that depend on subtrees. The diameter of a tree is the longest path between any two nodes, counted in edges. The longest path that bends at a given node uses the height of its left subtree plus the height of its right subtree. So each call must **return** a height to its parent, and on the side **record** the best bend seen so far. These are two different values, and mixing them up is the usual bug.',
    },
    {
      type: 'code',
      code: `def diameter(root):
    best = 0
    def height(node):             # nodes on longest way down
        nonlocal best
        if not node:
            return 0
        left = height(node.left)
        right = height(node.right)
        best = max(best, left + right)  # path bends here
        return 1 + max(left, right)     # parent gets one side
    height(root)
    return best`,
      caption: 'Post-order: both children are finished before the node does its work.',
    },
    {
      type: 'callout',
      title: 'Return one thing, record another',
      text: 'A parent can extend a path through only one of its children, so the return value uses `max(left, right)`. The path that uses both children cannot be extended upward, so it is only compared against the running best.',
    },
    {
      type: 'p',
      text: 'Recursion is DFS with the stack hidden. The same traversal can be written with an explicit stack, which avoids the recursion limit on very deep trees. Push a node together with whatever state it needs, pop it, and push its children. This version computes the maximum depth by storing each node with its depth.',
    },
    {
      type: 'code',
      code: `def max_depth(root):
    best = 0
    stack = [(root, 1)] if root else []
    while stack:
        node, depth = stack.pop()   # newest first: go deep
        best = max(best, depth)
        if node.left:
            stack.append((node.left, depth + 1))
        if node.right:
            stack.append((node.right, depth + 1))
    return best`,
      caption: 'Swap the stack for a queue and this becomes breadth-first search.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(h)',
    note: 'h is the height of the tree: about log n when balanced and n when the tree is a single chain.',
  },
  variations: [
    {
      name: 'Carry state down',
      idea: 'The node needs a fact that only its ancestors know, so the fact is passed as an argument. Examples are the sum still needed, the current depth, or whether the node is a left child. The work is done at the node or at the leaf, and the return value is just a count or a boolean added up on the way back.',
      problems: ['path-sum', 'count-root-to-leaf-with-sum', 'left-leaf-total'],
    },
    {
      name: 'Record the path',
      idea: 'When the paths themselves are the answer, keep one shared list for the current path. Append on entering a node and pop on leaving it, so the list always matches the call stack. Copy the list when saving it, because the same list keeps changing afterwards.',
      code: `def path_sums(root, target):
    out, path = [], []
    def walk(node, rest):
        if not node:
            return
        path.append(node.val)
        if not node.left and not node.right:
            if rest == node.val:
                out.append(path[:])   # save a copy
        walk(node.left, rest - node.val)
        walk(node.right, rest - node.val)
        path.pop()                    # undo on the way up
    walk(root, target)
    return out`,
      problems: ['path-sum-ii'],
    },
    {
      name: 'Return up, track a global best',
      idea: 'Each call returns what its parent can use, such as a height or the best one-sided path sum, and updates a separate best answer that may use both sides. For path sums with negative values, clamp a child result at zero so a harmful branch is dropped. A sentinel return such as `-1` can also signal failure upward, which is how the balance check stops early.',
      problems: ['diameter-binary-tree', 'binary-tree-max-path-sum', 'balanced-binary-tree'],
    },
    {
      name: 'In-order on a BST',
      idea: 'Visiting left subtree, node, right subtree walks a binary search tree in ascending order. Keeping only the previous value is enough to check that the order is strictly increasing, to find the smallest gap between neighbours, or to stop at the k-th value.',
      code: `def is_valid_bst(root):
    prev = None
    def inorder(node):
        nonlocal prev
        if not node:
            return True
        if not inorder(node.left):
            return False
        if prev is not None and node.val <= prev:
            return False          # order is broken
        prev = node.val
        return inorder(node.right)
    return inorder(root)`,
      problems: ['validate-bst', 'kth-smallest-bst', 'minimum-absolute-difference-bst'],
    },
    {
      name: 'Return a node',
      idea: 'The return value is a subtree, not a number. The parent assigns the result back to its child pointer, so a child can be replaced or removed before the parent is examined. Lowest common ancestor uses the same shape: each call returns a target it found below, and the first node that gets a result from both sides is the answer.',
      code: `def lca(root, p, q):
    if not root or root is p or root is q:
        return root
    left = lca(root.left, p, q)
    right = lca(root.right, p, q)
    if left and right:
        return root               # one target on each side
    return left or right`,
      problems: ['lca-binary-tree', 'prune-matching-leaves', 'invert-binary-tree'],
    },
  ],
  pitfalls: [
    'Checking the sum at a `None` child instead of at a leaf. A node with one child then counts as the end of a path, and an empty tree can match a target of 0.',
    'Returning the two-sided value to the parent in diameter or max path sum. A path cannot fork, so the parent may only receive the better single side.',
    'Appending the live path list to the results. Every saved entry is the same list, and it is empty by the time the search finishes.',
    'Validating a BST by comparing each node only with its direct children. A value deep in the left subtree can still be larger than the root.',
    'Calling a separate `height` function inside the recursion for every node. That repeats work and turns O(n) into O(n^2); return the height from the same call instead.',
  ],
};

export default article;
