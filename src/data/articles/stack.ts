import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'stack',
  tagline: 'Push what is still open, pop when it closes.',
  intro:
    'A stack returns the most recently added item first. That is the order nested structure needs: the bracket opened last must close first, the latest edit is the first one undone, and an inner expression is finished before the outer one can use it. The brute force rescans the input to find each partner or to rebuild the current state, which is O(n^2). A stack keeps the unfinished items in exactly the order they will be finished, so each item is pushed once, popped at most once, and the whole scan is O(n).',
  whenToUse: [
    'Pairs must match in nested order: brackets, tags, `k[...]` encodings, start and end events in a log.',
    'The input contains undo, backspace, cancel or "go up one level" operations.',
    'Each item interacts only with the most recent survivor before it, as when moving objects collide or equal neighbours cancel.',
    'An expression must be evaluated inside out, or is written in postfix form.',
    'A recursive solution is natural but the nesting could be deeper than the recursion limit allows.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'Scan the input once. When something opens a context, push it. When something closes a context, the context it closes is the one on top, because anything opened later has already been closed. Valid Parentheses is the base form: push each opener, and on each closer pop the top and check that it is the matching opener.',
    },
    {
      type: 'callout',
      title: 'Invariant',
      text: 'The stack holds exactly the openers that have not been closed yet, oldest at the bottom and newest on top. A closer can only ever match the top.',
    },
    {
      type: 'code',
      code: `def is_valid(s):
    match = {")": "(", "]": "[", "}": "{"}   # closer -> opener
    stack = []
    for c in s:
        if c not in match:
            stack.append(c)               # opener: wait
        elif not stack or stack.pop() != match[c]:
            return False                  # nothing open, or wrong type
    return not stack                      # leftovers never closed`,
      caption: 'Mapping each closer to its opener makes the check a single lookup.',
    },
    {
      type: 'steps',
      items: [
        'Input `"([]{})"`. `(` and `[` are openers, so both are pushed. Stack: `( [`.',
        '`]` is a closer. The top is `[`, its opener, so it is popped. Stack: `(`.',
        '`{` is pushed, giving `( {`. Then `}` pops its opener `{`. Stack: `(`.',
        '`)` pops `(`. The scan ends with an empty stack, so the string is valid.',
        'On `"([)]"` the third character `)` finds `[` on top. Its opener is `(`, so the check fails right there, even though every bracket has a partner somewhere in the string.',
      ],
    },
    {
      type: 'p',
      text: 'There are three ways to fail, and a correct checker tests all three: a closer meets the wrong opener, a closer arrives when the stack is empty, and openers are still waiting at the end. With a single bracket type every stacked item is identical, so an integer balance does the same job in O(1) space: add one for `(`, subtract one for `)`, fail if it goes below zero, and require zero at the end. Generating every balanced string of `n` pairs is a backtracking problem, and this counter is its pruning rule: add `)` only while fewer closers than openers have been placed.',
    },
    {
      type: 'p',
      text: 'An entry can carry more than its value. Min Stack must report the minimum in O(1) after any pop. Push the pair `(x, min(x, current_min))` instead of `x`. The pair on top then knows the minimum of everything beneath it, and popping it exposes the pair that knew the older minimum, so nothing is ever recomputed and every operation stays O(1).',
    },
    {
      type: 'p',
      text: 'In postfix notation (Reverse Polish), an operator applies to the two values produced just before it, which are the top two entries of the stack. The right operand is on top, so it must be popped first. Swapping the order breaks only `-` and `/`, which is why the bug survives easy tests.',
    },
    {
      type: 'code',
      code: `def eval_rpn(tokens):
    stack = []
    for t in tokens:
        if t not in {"+", "-", "*", "/"}:
            stack.append(int(t))
            continue
        b = stack.pop()                   # right operand first
        a = stack.pop()
        if t == "+":
            stack.append(a + b)
        elif t == "-":
            stack.append(a - b)
        elif t == "*":
            stack.append(a * b)
        else:
            q = abs(a) // abs(b)          # truncate toward zero
            stack.append(q if (a < 0) == (b < 0) else -q)
    return stack[0]`,
      caption: '`["4", "13", "5", "/", "+"]` gives 6, and `["7", "-2", "/"]` gives -3.',
    },
    {
      type: 'callout',
      title: 'Truncation versus floor',
      text: 'Python `//` rounds toward negative infinity, so `-7 // 2` is `-4`. Most problems define division as truncation toward zero, which gives `-3`. Divide the absolute values and restore the sign, as above. `int(a / b)` also works while the values fit exactly in a float.',
    },
    {
      type: 'p',
      text: 'When an inner part must finish before the outer part can continue, push the outer state and start fresh. In `3[a2[c]]`, reaching `[` means: remember the text built so far and how many times the coming part repeats. Reaching `]` pops that frame and folds the finished inner text into it.',
    },
    {
      type: 'code',
      code: `def decode_string(s):
    stack, cur, num = [], [], 0
    for c in s:
        if c.isdigit():
            num = num * 10 + int(c)       # counts like 12 or 100
        elif c == "[":
            stack.append((cur, num))      # save the outer frame
            cur, num = [], 0
        elif c == "]":
            prev, k = stack.pop()
            prev.append("".join(cur) * k)
            cur = prev
        else:
            cur.append(c)
    return "".join(cur)`,
      caption: '`"3[a2[c]]"` gives `"accaccacc"`. Pieces are kept in lists and joined once.',
    },
    {
      type: 'p',
      text: 'This frame stack is exactly what a recursive parser would keep on the call stack. Recursion and an explicit stack are interchangeable: every pending call is a frame waiting for its callee to return. The explicit version matters when the nesting can be thousands of levels deep, where recursion would hit its limit. Tree DFS uses the same exchange to walk deep trees iteratively.',
    },
    {
      type: 'callout',
      title: 'Plain or monotonic',
      text: 'A plain stack only cares about which item is most recent. If the question is the next greater or smaller value, or the largest rectangle in a histogram, the stack must also stay sorted, and that is the Monotonic Stack pattern.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(n)',
    note: 'Each item is pushed once and popped at most once. Decoding also pays for every character it writes, and the output can be much longer than the input.',
  },
  variations: [
    {
      name: 'One bracket type: a counter or an index stack',
      idea: 'With only `(` and `)`, a depth counter replaces the stack for balance checks, insertion counts and peeling outer pairs. When the answer is a length, push indices instead, on top of a base index (`-1` at the start). After a `)` pops its partner, the run ending here has length `i - stack[-1]`; if the pop empties the stack, that `)` is unmatched and its index becomes the new base.',
      problems: ['fewest-bracket-insertions', 'peel-the-outer-brackets', 'longest-balanced-run'],
    },
    {
      name: 'Extra state on every entry',
      idea: 'Each entry stores what the stack below it implies, such as the minimum so far. For a frequency stack, keep a count per value and one stack per count level: a value pushed for the third time goes on level 3, and pop takes from the highest non-empty level, which also breaks ties by recency.',
      problems: ['min-stack', 'max-frequency-stack-ops'],
    },
    {
      name: 'Replay a log of operations',
      idea: 'The stack is the record itself, and each operation touches only the top: a number is pushed, an undo pops, and a double or sum reads the top one or two entries. To check whether a pop order is possible, replay it: push in order and pop greedily while the top equals the next expected value.',
      problems: ['scoreboard-corrections', 'tray-stack-audit', 'eval-rpn'],
    },
    {
      name: 'Save the outer frame on open',
      idea: 'An opening bracket pushes the state of the enclosing level, and the closing bracket pops it and combines. The state can be a string and a count, a map of atom counts, a partial score, the function a nested call interrupts, or a running total and sign, as in this calculator for `+`, `-` and parentheses.',
      code: `def calculate(s):
    stack, result, num, sign = [], 0, 0, 1
    for c in s:
        if c.isdigit():
            num = num * 10 + int(c)
        elif c in "+-":
            result += sign * num
            num, sign = 0, (1 if c == "+" else -1)
        elif c == "(":
            stack.append((result, sign))  # outer total and sign
            result, sign = 0, 1
        elif c == ")":
            result += sign * num
            saved, saved_sign = stack.pop()
            result, num = saved + saved_sign * result, 0
    return result + sign * num`,
      problems: ['bracketed-arithmetic', 'decode-repeat-string', 'unpack-repeat-notation', 'molecule-atom-tally', 'mirror-the-bracketed-parts', 'balanced-bracket-score', 'profiler-self-time'],
    },
    {
      name: 'Cancel against the latest survivor',
      idea: 'Each new item meets only the most recent survivor, and a cancellation exposes the next one, which may cancel again. Equal neighbours that vanish in groups of k are stored as `[char, count]` pairs. In a file path, `..` pops one directory and `.` does nothing. Moving objects collide only when the top moves right and the newcomer moves left.',
      code: `def asteroid_collision(rocks):
    stack = []
    for r in rocks:
        alive = True
        while alive and r < 0 and stack and stack[-1] > 0:
            if stack[-1] < -r:
                stack.pop()               # top breaks, keep going
            elif stack[-1] == -r:
                stack.pop()               # both break
                alive = False
            else:
                alive = False             # newcomer breaks
        if alive:
            stack.append(r)
    return stack`,
      problems: ['cancel-adjacent-twins', 'remove-k-adjacent-duplicates', 'boulder-collision-course', 'tidy-file-path'],
    },
    {
      name: 'Backspace from the end in O(1) space',
      idea: 'Building both final strings on stacks costs O(n) space. Reading from the end avoids it: a `#` adds one pending deletion, and a letter is skipped while deletions are pending. Compare the surviving letters of both strings one pair at a time.',
      code: `from itertools import zip_longest

def backspace_compare(s, t):
    def kept(x):                          # survivors, last first
        skip = 0
        for c in reversed(x):
            if c == "#":
                skip += 1                 # delete one more on the left
            elif skip:
                skip -= 1
            else:
                yield c
    return all(a == b for a, b in zip_longest(kept(s), kept(t)))`,
      problems: ['backspace-string-compare'],
    },
  ],
  pitfalls: [
    'Popping without checking that the stack is empty. A closer at the start of the string, or `..` at the root of a path, must be handled before the pop.',
    'Returning true when the scan ends without checking for leftovers. `"(("` never mismatches, but it is not valid.',
    'Popping the operands of `-` or `/` in the wrong order. The right operand is on top, so `b` is popped before `a`.',
    'Using Python `//` where the problem wants truncation toward zero. `-7 // 2` is `-4`, not `-3`.',
    'Reading a repeat count one digit at a time without accumulating, so `12[a]` is treated as a stray `1` followed by `2[a]`.',
    'Treating every pair of opposite signs as a collision. A left-moving item on the stack and a right-moving newcomer move apart and never meet.',
  ],
};

export default article;
