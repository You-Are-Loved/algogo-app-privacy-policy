import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'fast-slow-pointers',
  tagline: 'Two speeds on one path find cycles and midpoints in O(1) space.',
  intro:
    "Fast and slow pointers walk the same path at different speeds: slow takes one step, fast takes two. The brute force for cycle detection stores every visited node in a set, which costs O(n) extra memory, and the brute force for the middle of a list walks it twice. Running two speeds at once answers both in a single pass with no extra memory, because the distance between the pointers encodes the information the set or the length would have given.",
  whenToUse: [
    "A linked list may loop back on itself and you must detect the loop or find where it starts.",
    "You need the middle of a linked list, or a node a fixed distance from the end, without knowing the length.",
    "A process maps each value to exactly one next value and the question is whether it repeats, as in the digit square sum problem.",
    "The statement requires O(1) extra space, which rules out a visited set.",
    "A list must be split in half before reversing or merging the halves.",
  ],
  howItWorks: [
    {
      type: 'p',
      text: "Every snippet here assumes the usual node with `val` and `next` fields. Both pointers start at the head. On each iteration slow moves one node and fast moves two. If the list ends, fast reaches `None` first and there is no cycle. If the list loops, fast can never reach an end, and the two pointers must eventually land on the same node.",
    },
    {
      type: 'code',
      code: `def has_cycle(head):
    slow = fast = head
    while fast and fast.next:     # fast can move twice
        slow = slow.next
        fast = fast.next.next
        if slow is fast:          # same node, not same value
            return True
    return False`,
      caption: 'Cycle detection with two speeds.',
    },
    {
      type: 'callout',
      title: 'Why they must meet',
      text: "Once both pointers are inside the cycle, measure the gap from fast forward to slow. Each iteration fast gains exactly one node, so the gap shrinks by exactly 1. A gap that shrinks by 1 cannot jump over 0, so fast lands on slow and never skips past it. The meeting happens within one lap of slow.",
    },
    {
      type: 'steps',
      items: [
        "List: 1 -> 2 -> 3 -> 4 -> 5, and node 5 points back to node 3. Both pointers start at 1.",
        "Iteration 1: slow moves to 2, fast moves to 3.",
        "Iteration 2: slow moves to 3, fast moves through 4 to 5.",
        "Iteration 3: slow moves to 4, fast moves through 3 to 4. They are on the same node, so there is a cycle.",
      ],
    },
    {
      type: 'p',
      text: "Finding where the cycle starts takes one more idea. Let `a` be the number of steps from the head to the cycle start, `b` the steps from the start to the meeting node, and `L` the cycle length. Slow walked `a + b` steps. Fast walked twice that, and the extra `a + b` steps were whole laps, so `a + b` is a multiple of `L`. Now stand on the meeting node, which is `b` steps into the cycle, and walk `a` more steps. That is `a + b` steps past the start, a whole number of laps, so you are standing on the start. Nobody knows `a` in advance, but a second pointer released from the head reaches the cycle start after exactly `a` steps. Move both one step at a time and they arrive at the start together.",
    },
    {
      type: 'code',
      code: `def cycle_start(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
        if slow is fast:
            break
    else:
        return None               # loop ended: no cycle
    slow = head                   # a steps from the start
    while slow is not fast:
        slow = slow.next          # both at speed 1 now
        fast = fast.next
    return slow`,
      caption: 'Phase 1 finds a meeting node. Phase 2 walks to the start.',
    },
    {
      type: 'steps',
      items: [
        "Same list. Phase 1 met at node 4. Here `a = 2` (1 to 3), `b = 1` (3 to 4), `L = 3`, and `a + b = 3` is one full lap.",
        "Phase 2: reset slow to node 1 and keep fast at node 4.",
        "Step 1: slow moves to 2, fast moves to 5.",
        "Step 2: slow moves to 3, fast moves to 3. They meet at node 3, which is the cycle start.",
      ],
    },
    {
      type: 'p',
      text: "The same two speeds find the middle of a list with no cycle. When fast has covered the whole list, slow has covered half of it. With the guard `fast and fast.next`, slow stops on the exact middle for odd lengths and on the second of the two middle nodes for even lengths.",
    },
    {
      type: 'code',
      code: `def middle_node(head):
    slow = fast = head
    while fast and fast.next:
        slow = slow.next
        fast = fast.next.next
    return slow       # second middle when length is even`,
      caption: 'Middle of a list in one pass.',
    },
    {
      type: 'callout',
      title: 'The loop guard',
      text: "Fast reads `fast.next.next`, so both `fast` and `fast.next` must exist before it moves. Checking `fast` first also handles the empty list. Every variation of this pattern uses the same guard or a small change to it.",
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    note: "Slow enters the cycle within n steps and fast catches it within one more lap, so the total stays linear.",
  },
  variations: [
    {
      name: 'Plain detection',
      idea: "The base pattern with a yes or no answer. The only decisions are the loop guard and comparing nodes by identity with `is`, since two different nodes can hold the same value.",
      problems: ['linked-list-cycle'],
    },
    {
      name: 'Cycle entry point',
      idea: "After the meeting, reset one pointer to the head and advance both one step at a time. They meet at the node where the cycle begins. To get the cycle length instead, keep one pointer still and count the steps the other needs to return to it.",
      problems: ['linked-list-cycle-start'],
    },
    {
      name: 'Cycle in a number sequence',
      idea: "There is no list, but a function that gives one next value per input behaves like a `next` pointer. Slow applies the function once and fast applies it twice. If the sequence reaches a fixed point such as 1, fast gets there first. Otherwise the two values become equal inside the cycle.",
      code: `def ends_at_one(n):
    def step(x):
        return sum(int(d) ** 2 for d in str(x))
    slow, fast = n, step(n)
    while fast != 1 and slow != fast:
        slow = step(slow)
        fast = step(step(fast))
    return fast == 1`,
      problems: ['digit-square-cycle'],
    },
    {
      name: 'Find the middle, then work on the second half',
      idea: "Use the two speeds to find the midpoint, then reverse the second half in place. A palindrome check compares the two halves node by node. Reordering a list weaves them together. This replaces copying the values into an array.",
      code: `def is_palindrome(head):
    slow = fast = head
    while fast and fast.next:
        slow, fast = slow.next, fast.next.next
    prev = None
    while slow:                   # reverse second half
        nxt = slow.next
        slow.next = prev
        prev, slow = slow, nxt
    while prev:                   # compare the halves
        if prev.val != head.val:
            return False
        prev, head = prev.next, head.next
    return True`,
      problems: ['palindrome-linked-list', 'reorder-list'],
    },
    {
      name: 'Fixed gap instead of double speed',
      idea: "Both pointers move one step at a time, but the lead pointer starts `n` nodes ahead. When the lead reaches the end, the trailing pointer is `n` nodes from the end. A dummy node in front of the head makes removing the first node an ordinary case.",
      code: `def remove_nth_from_end(head, n):
    dummy = ListNode(0, head)
    lead = trail = dummy
    for _ in range(n):            # open a gap of n
        lead = lead.next
    while lead.next:
        lead = lead.next
        trail = trail.next
    trail.next = trail.next.next  # unlink the target
    return dummy.next`,
      problems: ['remove-nth-node'],
    },
  ],
  pitfalls: [
    "Guarding with only `while fast`. `fast.next.next` then fails on a list with an odd number of nodes. Check `fast and fast.next`.",
    "Testing `slow is fast` before the first move. Both start at the head, so the test is true immediately and reports a cycle that is not there.",
    "Comparing `slow.val == fast.val`. Lists can contain repeated values, so compare the nodes themselves.",
    "Forgetting which middle you get on even lengths. The standard guard gives the second middle. Splitting a list for merge sort needs the first, which means starting fast one node ahead.",
    "Reversing the second half for a palindrome check and leaving the list broken when the caller still needs it.",
  ],
};

export default article;
