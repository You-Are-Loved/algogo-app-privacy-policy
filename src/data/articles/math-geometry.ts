import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'math-geometry',
  tagline: 'Exact index arithmetic for grids and exact integer tricks for numbers.',
  intro:
    'Math and geometry problems rarely need deep theory. They need a handful of exact techniques: where a cell goes when a matrix turns, how to walk a grid ring by ring, how to raise a number to a huge power in a few dozen steps, and how to keep every calculation in integers so nothing is lost to rounding or overflow. The brute force usually works on small inputs and breaks at the limits: n multiplications for an exponent of 2^31, a float slope that splits one line into two, a product that silently overflows. Each technique below replaces it with something short and exact.',
  whenToUse: [
    'A matrix must be rotated, transposed, read in spiral or diagonal order, or edited in place.',
    'An exponent, a count or an answer is huge, often with "return it modulo 10^9 + 7".',
    'The input is a number whose digits matter: reversing, digit sums, Roman numerals, other bases, numbers stored as strings.',
    'Points on a plane must be grouped by line, compared by distance, or checked for a shape.',
    'The statement mentions primes, divisors, gcd, factorials or fractions.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A 90 degree clockwise turn sends cell `(i, j)` to `(j, n - 1 - i)`. Moving cells there directly means rotating cycles of four with a temporary. Two simpler passes do the same job: a **transpose** sends `(i, j)` to `(j, i)`, and reversing each row then sends `(j, i)` to `(j, n - 1 - i)`. Both passes are made of swaps, so the rotation needs no second matrix.',
    },
    {
      type: 'code',
      code: `def rotate(matrix):
    n = len(matrix)
    for i in range(n):                    # transpose
        for j in range(i + 1, n):         # upper triangle only
            matrix[i][j], matrix[j][i] = matrix[j][i], matrix[i][j]
    for row in matrix:
        row.reverse()                     # mirror left to right
    return matrix`,
      caption: 'Counterclockwise: transpose, then reverse the order of the rows instead.',
    },
    {
      type: 'steps',
      items: [
        'Start with `[[1, 2, 3], [4, 5, 6], [7, 8, 9]]`.',
        'Transpose: swap 2 with 4, 3 with 7, and 6 with 8. The diagonal 1, 5, 9 stays. Now `[[1, 4, 7], [2, 5, 8], [3, 6, 9]]`.',
        'Reverse each row: `[[7, 4, 1], [8, 5, 2], [9, 6, 3]]`.',
        'Check one cell: 2 started at `(0, 1)` and should land at `(1, 2)`. Row 1 is `[8, 5, 2]`, so it did.',
      ],
    },
    {
      type: 'p',
      text: 'The inner loop starts at `i + 1`. Looping over every `j` swaps each pair twice and puts the matrix back where it started, which is the classic bug here.',
    },
    {
      type: 'p',
      text: 'Spiral order keeps four boundaries, `top`, `bottom`, `left` and `right`. Read the top row and move `top` down, read the right column and move `right` left, then the bottom row and the left column. After the first two sides the remaining area may be a single row or column, so the last two sides need a guard, or that row or column is read a second time backwards.',
    },
    {
      type: 'code',
      code: `def spiral_order(m):
    out = []
    top, bottom, left, right = 0, len(m) - 1, 0, len(m[0]) - 1
    while top <= bottom and left <= right:
        out += m[top][left:right + 1]                 # top row
        top += 1
        out += [m[i][right] for i in range(top, bottom + 1)]
        right -= 1
        if top <= bottom:                             # bottom row left?
            out += m[bottom][left:right + 1][::-1]
            bottom -= 1
        if left <= right:                             # left column left?
            out += [m[i][left] for i in range(bottom, top - 1, -1)]
            left += 1
    return out`,
    },
    {
      type: 'p',
      text: 'Fast exponentiation writes the exponent in binary: `x^13 = x^8 * x^4 * x^1` because 13 is `1101`. Square `x` once per bit and multiply it into the result whenever the low bit of `n` is 1. That is O(log n) multiplications instead of n. A negative exponent means computing `(1 / x)^|n|`.',
    },
    {
      type: 'code',
      code: `def my_pow(x, n):
    if n < 0:
        x, n = 1 / x, -n
    result = 1.0
    while n:
        if n & 1:                         # this bit is set
            result *= x
        x *= x                            # x, x^2, x^4, x^8, ...
        n >>= 1
    return result`,
      caption: '`my_pow(2, 10)` is 1024.0 after four squarings.',
    },
    {
      type: 'p',
      text: 'Counting problems often want the answer modulo `10^9 + 7`. Reduce after every addition and multiplication, since `(a * b) % m == ((a % m) * (b % m)) % m`. Each product then stays below `m^2`, which fits in 64 bits. Division has no such rule; multiply by the **modular inverse** instead. When `m` is prime, Fermat\'s little theorem gives it as `a^(m - 2) % m`, which Python computes with `pow(a, m - 2, m)` using the same squaring loop.',
    },
    {
      type: 'callout',
      title: 'Stay in integers',
      text: 'Floats round. Two different slopes can compare equal, a vertical line divides by zero, and `0.1 + 0.2 != 0.3`. Keep slopes as reduced integer pairs, compare squared distances instead of square roots, and cross-multiply fractions instead of dividing.',
    },
    {
      type: 'p',
      text: 'Max Points on a Line is the standard geometry case. Fix an anchor point and group every other point by its direction from the anchor. The pair `(dy, dx)` divided by `g = gcd(dy, dx)` is identical for every point on one line through the anchor, provided the sign is fixed, for example by making `dx` positive. Lines through earlier anchors were already counted, so each anchor only looks at the points after it.',
    },
    {
      type: 'code',
      code: `from math import gcd
from collections import Counter

def max_points(points):
    best = min(len(points), 1)
    for i, (x1, y1) in enumerate(points):
        slopes = Counter()
        for x2, y2 in points[i + 1:]:
            dy, dx = y2 - y1, x2 - x1
            g = gcd(dy, dx)               # > 0: points are distinct
            dy, dx = dy // g, dx // g
            if dx < 0 or (dx == 0 and dy < 0):
                dy, dx = -dy, -dx         # one key per direction
            slopes[(dy, dx)] += 1
        best = max(best, 1 + max(slopes.values(), default=0))
    return best`,
      caption: 'O(n^2) pairs, each with an O(log) gcd.',
    },
  ],
  complexity: {
    time: 'O(m * n) per grid pass',
    space: 'O(1) extra',
    note: 'Fast power is O(log n), Euclid is O(log min(a, b)), the sieve is O(n log log n), and Max Points on a Line is O(n^2) with one hash map per anchor.',
  },
  variations: [
    {
      name: 'Transposes, turns and in-place marks',
      idea: 'Every quarter turn is a transpose plus one reversal: reverse each row for clockwise, reverse the row order for counterclockwise. A grid that is not square changes shape when transposed, so build an `n x m` result with `out[c][r] = grid[r][c]`. When an edit depends on the original values, as in Set Matrix Zeroes, store the marks in the first row and column and clear those last.',
      code: `def set_zeroes(m):
    rows, cols = len(m), len(m[0])
    row0 = 0 in m[0]                      # row 0 had its own zero
    col0 = any(m[i][0] == 0 for i in range(rows))
    for i in range(1, rows):
        for j in range(1, cols):
            if m[i][j] == 0:
                m[i][0] = m[0][j] = 0     # mark row i and column j
    for i in range(1, rows):
        for j in range(1, cols):
            if m[i][0] == 0 or m[0][j] == 0:
                m[i][j] = 0
    if row0:
        m[0] = [0] * cols
    if col0:
        for i in range(rows):
            m[i][0] = 0
    return m`,
      problems: ['rotate-image', 'rotate-image-counterclockwise', 'flip-across-the-diagonal', 'set-matrix-zeroes'],
    },
    {
      name: 'Rings, spirals and diagonals',
      idea: 'Ring `t` is the border left after peeling `t` outer layers, bounded by rows `t` and `m - 1 - t` and columns `t` and `n - 1 - t`. Spirals read rings one side at a time; the counterclockwise version goes down the left column first. Turning a ring by `k` steps flattens it to a list and shifts by `k` modulo its length. Anti-diagonals are the cells with the same `r + c`, read in alternating directions.',
      problems: ['spiral-matrix', 'counterclockwise-spiral-order', 'turning-the-rings', 'zigzag-diagonal-sweep'],
    },
    {
      name: 'Powers and modular inverses',
      idea: 'Square-and-multiply handles huge exponents, with or without a modulus. An inverse modulo `m` exists only when `gcd(a, m) = 1`. Fermat\'s `pow(a, m - 2, m)` works only for prime `m`; extended Euclid works for any `m` and reports when there is no inverse.',
      code: `def mod_inverse(a, m):
    old_r, r = a % m, m                   # extended Euclid
    old_s, s = 1, 0
    while r:
        q = old_r // r
        old_r, r = r, old_r - q * r
        old_s, s = s, old_s - q * s
    return old_s % m if old_r == 1 else -1    # old_r is the gcd`,
      problems: ['pow-x-n', 'modular-inverse'],
    },
    {
      name: 'Digit by digit',
      idea: 'Peel digits with `% 10` and `// 10`, or with any base `b`. When reversing a 32-bit integer, check the range before each `rev * 10 + d`. Multiplying strings puts digit `i` times digit `j` at position `i + j + 1`, with its carry at `i + j`. Roman numerals subtract a symbol that is followed by a larger one. A digit-square sequence either reaches 1 or repeats, and Fast & Slow Pointers detects the repeat in O(1) space. Long division with a map from remainder to position finds a repeating decimal. To reach a digit far into 123456789101112..., skip whole blocks: 9 one-digit numbers, 90 two-digit numbers, and so on.',
      problems: ['multiply-numeric-strings', 'any-base-digits', 'roman-numeral-value', 'roman-numeral-builder', 'digit-square-cycle', 'digital-root', 'fraction-to-recurring-decimal', 'nth-sequence-digit'],
    },
    {
      name: 'Primes, divisors and gcd',
      idea: 'Trial division only needs to test up to `sqrt(n)`, because divisors come in pairs `d` and `n / d`; that gives factorizations and divisor counts. For every prime below `n`, use the sieve. Divide a fraction by the gcd of its parts and put the sign on the numerator, and compute `lcm(a, b)` as `a // gcd(a, b) * b`. Trailing zeros of `n!` count the factors of 5: `n // 5 + n // 25 + ...`.',
      problems: ['count-primes-below', 'prime-factor-pairs', 'divisor-count', 'reduce-a-fraction', 'factorial-zero-tail'],
    },
    {
      name: 'Exact geometry on integer points',
      idea: 'Keep everything in integers. Lines are grouped by reduced slope pairs. Manhattan distance `|dx| + |dy|` counts steps on a grid; Euclidean distances are compared as `dx * dx + dy * dy` without the square root. For axis-aligned rectangles, put the points in a set and treat each pair with different x and different y as opposite corners: the other two corners are `(x1, y2)` and `(x2, y1)`, and two lookups decide whether the rectangle exists.',
      problems: ['max-points-on-a-line', 'smallest-upright-rectangle'],
    },
  ],
  pitfalls: [
    'Transposing with `j` running over the whole row instead of `j > i`. Every pair is swapped twice and the matrix ends where it started.',
    'Leaving out the guards in spiral order. A single middle row or column is read forwards and then backwards.',
    'Negating `n` in a 32-bit integer. In Java or C++ `-n` overflows for `n = -2^31`; copy it to a 64-bit type first.',
    'Reducing modulo only at the end, after an intermediate product has already overflowed, or forgetting that `(a - b) % m` is negative for `a < b` in many languages other than Python.',
    'Using float slopes or `sqrt` in comparisons. Rounding merges or splits lines, and vertical lines divide by zero.',
    'Using `pow(a, m - 2, m)` when `m` is not prime. It returns a number, but in general not the inverse; use extended Euclid, which also detects when no inverse exists.',
  ],
};

export default article;
