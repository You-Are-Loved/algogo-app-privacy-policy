import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'island-matrix',
  tagline: 'Treat the grid as a graph and flood each region once.',
  intro:
    'The island pattern finds groups of connected cells in a 2D grid. The brute force asks, for every pair of cells, whether a path joins them, which repeats the same walks many times. A flood fill instead starts at one unvisited cell, marks everything reachable from it, and never visits a marked cell again. Every cell is handled once, so the whole grid costs `O(rows * cols)`.',
  whenToUse: [
    'The input is a 2D grid and the statement talks about islands, regions, areas, rooms or connected cells.',
    'You must count groups, or find the size, shape or border of a group.',
    'Something spreads from cell to cell over time, such as fire, rot or water, and you need how long it takes.',
    'You need the distance from every cell to the nearest cell of some kind.',
    'Cells on the edge of the grid behave differently from enclosed cells.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A grid is a graph that nobody wrote down. Each cell is a node, and it has an edge to each of its four neighbors: up, down, left and right. An island is a connected component of that graph. You do not build an adjacency list. You compute neighbors from `(r, c)` when you need them and check that they are inside the grid.',
    },
    {
      type: 'p',
      text: 'Scan the cells in order. When the scan reaches a land cell that is not marked, it has found a new island, because any earlier island would have marked this cell already. Count it, then flood from it so the rest of the island is marked before the scan moves on.',
    },
    {
      type: 'code',
      code: `def num_islands(grid):
    rows, cols = len(grid), len(grid[0])
    def sink(r, c):
        if r < 0 or c < 0 or r >= rows or c >= cols:
            return
        if grid[r][c] != '1':
            return                 # water, or already sunk
        grid[r][c] = '0'           # mark before recursing
        sink(r + 1, c)
        sink(r - 1, c)
        sink(r, c + 1)
        sink(r, c - 1)
    count = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == '1':
                count += 1         # first cell of an island
                sink(r, c)
    return count`,
      caption: 'Depth-first flood fill that marks cells by overwriting them.',
    },
    {
      type: 'steps',
      items: [
        'Grid rows: `1 1 0 0`, `0 1 0 1`, `0 0 0 1`. The scan starts at the top left.',
        'Cell `(0, 0)` is land. Count becomes 1. The flood sinks `(0, 0)`, then its right neighbor `(0, 1)`, then `(1, 1)` below that.',
        'The scan continues. `(0, 1)` and `(1, 1)` are now water, so they do not start a new island.',
        'Cell `(1, 3)` is land. Count becomes 2. The flood sinks `(1, 3)` and `(2, 3)`.',
        'The rest of the grid is water. The answer is 2, and each cell was written at most once.',
      ],
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'A cell is marked at the moment it is first reached, before any of its neighbors are explored. Because of that, no cell is explored twice, and two neighbors can never bounce the search back and forth forever.',
    },
    {
      type: 'p',
      text: 'Recursion depth can reach the number of cells in a long winding island, which overflows the Python call stack on large grids. A queue avoids that and makes it easy to measure each island. Mark a cell when you **add** it to the queue, not when you remove it, or the same cell gets queued by several neighbors.',
    },
    {
      type: 'code',
      code: `from collections import deque

def max_area(grid):
    rows, cols = len(grid), len(grid[0])
    best = 0
    for r0 in range(rows):
        for c0 in range(cols):
            if grid[r0][c0] != 1:
                continue
            grid[r0][c0] = 0       # mark when queued
            queue, area = deque([(r0, c0)]), 0
            while queue:
                r, c = queue.popleft()
                area += 1
                for nr, nc in ((r + 1, c), (r - 1, c),
                               (r, c + 1), (r, c - 1)):
                    if (0 <= nr < rows and 0 <= nc < cols
                            and grid[nr][nc] == 1):
                        grid[nr][nc] = 0
                        queue.append((nr, nc))
            best = max(best, area)
    return best`,
      caption: 'Breadth-first flood fill that returns the largest island.',
    },
    {
      type: 'p',
      text: 'Breadth-first search has a second use. It reaches cells in order of distance from the start, so the first time it reaches a cell is by a shortest path. If you put **every** source cell in the queue before the loop starts, the search expands from all of them at once and each cell gets its distance to the nearest source. One pass replaces a separate search per source.',
    },
    {
      type: 'code',
      code: `from collections import deque

def nearest_zero(mat):
    rows, cols = len(mat), len(mat[0])
    dist = [[-1] * cols for _ in range(rows)]
    queue = deque()
    for r in range(rows):
        for c in range(cols):
            if mat[r][c] == 0:
                dist[r][c] = 0     # every zero is a source
                queue.append((r, c))
    while queue:
        r, c = queue.popleft()
        for nr, nc in ((r + 1, c), (r - 1, c),
                       (r, c + 1), (r, c - 1)):
            if (0 <= nr < rows and 0 <= nc < cols
                    and dist[nr][nc] == -1):
                dist[nr][nc] = dist[r][c] + 1
                queue.append((nr, nc))
    return dist`,
      caption: 'Multi-source BFS. `dist` doubles as the visited marker.',
    },
    {
      type: 'callout',
      title: 'Read the connectivity rule',
      text: 'Most problems connect cells in 4 directions. Some include diagonals, which makes 8. The rule changes the answer, so confirm it before coding and keep the neighbor offsets in one place.',
    },
  ],
  complexity: {
    time: 'O(rows * cols)',
    space: 'O(rows * cols)',
    note: 'Space is the recursion stack or queue in the worst case, plus a visited grid if you do not overwrite the input.',
  },
  variations: [
    {
      name: 'Count, measure or recolor a region',
      idea: 'The flood fill stays the same and only the bookkeeping changes. Add one per fill to count regions, add one per cell to measure area, or write a new value into each cell to recolor. When recoloring, return early if the new color equals the old one, because the fill would never see a marked cell.',
      problems: ['num-islands', 'largest-island-area', 'bucket-paint'],
    },
    {
      name: 'Start from the border',
      idea: 'Deciding whether a region is enclosed is awkward from the inside. Flood from every qualifying cell on the four edges instead and mark what you reach. Whatever is left unmarked is enclosed. The same idea answers which cells can drain to an edge.',
      problems: ['surrounded-regions', 'pacific-atlantic'],
    },
    {
      name: 'Multi-source BFS',
      idea: 'Load all sources into the queue first, then expand one layer per time step. The layer number at which a cell is reached is its distance to the nearest source, or the minute at which the spread arrives. Count the cells still unreached at the end to detect an impossible case.',
      problems: ['rotting-oranges', 'walls-and-gates', 'steps-to-the-nearest-zero'],
    },
    {
      name: 'Perimeter by local counting',
      idea: 'Some grid questions need no search at all. A perimeter is the number of cell sides that face water or the grid edge, and each side can be judged by looking at one neighbor. Start with 4 sides per land cell and subtract 2 for every pair of adjacent land cells.',
      code: `def perimeter(grid):
    rows, cols = len(grid), len(grid[0])
    total = 0
    for r in range(rows):
        for c in range(cols):
            if grid[r][c] == 1:
                total += 4
                if r and grid[r - 1][c] == 1:
                    total -= 2     # shared side, both cells
                if c and grid[r][c - 1] == 1:
                    total -= 2
    return total`,
      problems: ['fence-around-the-fields'],
    },
    {
      name: 'Union-find when land is added',
      idea: 'If cells turn into land one at a time and you must report the count after each change, a fresh flood fill per change is too slow. Give each cell the id `r * cols + c`, add one to the count for the new cell, and subtract one each time a union joins it to a neighbor in a different set.',
      code: `def find(parent, x):
    while parent[x] != x:
        parent[x] = parent[parent[x]]   # shorten the path
        x = parent[x]
    return x

def union(parent, a, b):
    ra, rb = find(parent, a), find(parent, b)
    if ra == rb:
        return False               # already one island
    parent[ra] = rb
    return True                    # two islands became one`,
      problems: ['islands-as-land-appears'],
    },
  ],
  pitfalls: [
    'Marking a cell when it is removed from the queue instead of when it is added. The cell is queued once per neighbor, and the queue can grow far beyond the grid size.',
    'Reading `grid[r][c]` before checking bounds. In Python an index of `-1` does not fail. It wraps to the last row or column and silently joins opposite edges.',
    'Comparing against the wrong type. Some grids hold the strings `"1"` and `"0"`, others hold integers. `"1" == 1` is false, so the fill finds nothing.',
    'Using recursive DFS on a large grid. A single island of 100,000 cells exceeds the default recursion limit. Use a queue or an explicit stack.',
    'Overwriting the input when the caller still needs it, or when the statement forbids it. Use a separate visited grid in that case.',
  ],
};

export default article;
