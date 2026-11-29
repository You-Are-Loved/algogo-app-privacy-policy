import { PatternArticle } from './types';

const article: PatternArticle = {
  slug: 'linked-list-reversal',
  tagline: 'Flip the pointers one node at a time, with no extra memory.',
  intro:
    'In-place reversal changes the direction of the `next` pointers in a linked list while walking it once. The brute force copies the values into an array, reverses the array, and writes the values back or builds a new list, which costs O(n) extra memory. Reversal in place needs only two or three pointer variables, because every node already exists and only its outgoing link has to change. The same small move also reverses a middle section or fixed-size groups, which is where most interview questions go.',
  whenToUse: [
    'The problem says to reverse a linked list, or a part of it, and asks for O(1) extra space.',
    'Nodes must be reordered in blocks: pairs, groups of `k`, or blocks whose length follows a rule.',
    'You need to read a singly linked list from the back, for example to compare the first half with the second half.',
    'The statement says to change the links and not the node values.',
    'A rule depends on what comes later in the list, and it becomes a simple running check if the list is walked backwards.',
  ],
  howItWorks: [
    {
      type: 'p',
      text: 'A singly linked list stores one pointer per node, and it points forward. To reverse the list, every node must point at the node that used to be before it. The difficulty is that a node holds the only reference to the rest of the list. The moment `curr.next` is overwritten, everything after `curr` is unreachable unless it was saved first.',
    },
    {
      type: 'callout',
      title: 'The invariant',
      text: 'At the top of every loop pass the list is split into two valid lists. `prev` is the head of the part already reversed. `curr` is the head of the part not touched yet. Every node is in exactly one of them, so nothing is lost and nothing is visited twice.',
    },
    {
      type: 'code',
      code: `def reverse_list(head):
    prev = None           # reversed part, empty at first
    curr = head           # untouched part
    while curr:
        nxt = curr.next   # save the rest before cutting
        curr.next = prev  # flip one pointer
        prev = curr       # reversed part grows by one
        curr = nxt        # untouched part shrinks by one
    return prev           # the old tail is the new head`,
      caption: 'Four assignments per node. The order matters: save, flip, advance, advance.',
    },
    {
      type: 'p',
      text: 'Each pass moves exactly one node from the front of the untouched part to the front of the reversed part. Putting nodes at the front one after another is what reverses their order. `prev` starts as `None` so the first node, which becomes the tail, ends with `next = None` without any special case.',
    },
    {
      type: 'steps',
      items: [
        'Input `1 -> 2 -> 3`. Start: reversed part is empty (`prev = None`), untouched part is `1 -> 2 -> 3`.',
        'Pass 1: save `2`, point `1` at `None`. Reversed part: `1`. Untouched part: `2 -> 3`.',
        'Pass 2: save `3`, point `2` at `1`. Reversed part: `2 -> 1`. Untouched part: `3`.',
        'Pass 3: save `None`, point `3` at `2`. Reversed part: `3 -> 2 -> 1`. Untouched part is empty.',
        '`curr` is `None`, the loop stops, and `prev` is node `3`, the new head.',
      ],
    },
    {
      type: 'p',
      text: 'Reversing only positions `left` to `right` needs two extra things: the node just **before** the range, so the reversed range can be attached to it, and a way to keep the tail of the range attached to whatever follows. A convenient method keeps both attached the whole time. Let `before` be the node in front of the range and `tail` the first node of the range. Repeatedly take the node right after `tail` and move it to right after `before`. `tail` never moves in memory, but it drifts toward the end of the range as nodes are pulled past it.',
    },
    {
      type: 'code',
      code: `def reverse_between(head, left, right):
    dummy = ListNode(0, head)
    before = dummy
    for _ in range(left - 1):    # stop just before left
        before = before.next
    tail = before.next           # ends up last in the range
    for _ in range(right - left):
        move = tail.next         # node to pull forward
        tail.next = move.next    # unlink it
        move.next = before.next  # put it at the front
        before.next = move
    return dummy.next`,
      caption: 'Positions are 1-indexed. The dummy node gives `before` a value even when left is 1.',
    },
    {
      type: 'steps',
      items: [
        'Input `1 -> 2 -> 3 -> 4 -> 5`, `left = 2`, `right = 4`. `before` is node `1`, `tail` is node `2`.',
        'Move `3` to the front of the range: `1 -> 3 -> 2 -> 4 -> 5`.',
        'Move `4` to the front of the range: `1 -> 4 -> 3 -> 2 -> 5`.',
        'That is `right - left = 2` moves. `tail` (node `2`) already points at `5`, so nothing needs reconnecting.',
      ],
    },
    {
      type: 'callout',
      title: 'Why the dummy node',
      text: 'If the range starts at position 1 there is no real node before it, and the head of the list changes. A dummy node in front of the head makes that case identical to every other one. Return `dummy.next`, never the original `head`.',
    },
    {
      type: 'code',
      code: `def reverse_k_group(head, k):
    dummy = ListNode(0, head)
    before = dummy
    while True:
        end = before
        for _ in range(k):          # are k nodes left?
            end = end.next
            if not end:
                return dummy.next   # short tail stays as is
        tail = before.next
        for _ in range(k - 1):      # same move as above
            move = tail.next
            tail.next = move.next
            move.next = before.next
            before.next = move
        before = tail               # tail now ends the group`,
      caption: 'Groups of k are the sublist reversal in a loop. After a group is done, its tail is the "before" of the next group.',
    },
  ],
  complexity: {
    time: 'O(n)',
    space: 'O(1)',
    note: 'Every node is relinked a constant number of times; the recursive form uses O(n) stack space instead.',
  },
  variations: [
    {
      name: 'Reverse a sublist',
      idea: 'Only the nodes between two positions are reversed. Walk to the node before the range, then pull nodes to the front of the range one at a time. The list stays connected after every move, so there is no separate reconnect step to get wrong.',
      problems: ['reverse-linked-list-between'],
    },
    {
      name: 'Fixed-size groups',
      idea: 'The list is cut into consecutive blocks and each block is reversed on its own. Before touching a block, count ahead to confirm it is complete, because most problems leave a short last block alone. Swapping pairs is the case `k = 2`, and some problems reverse a block only when its length meets a condition.',
      problems: ['reverse-k-group', 'swap-pairs', 'flip-even-length-blocks'],
    },
    {
      name: 'Reverse the second half',
      idea: 'Find the middle with a slow and a fast pointer, reverse everything from the middle on, then walk the two halves together. This gives access to the list from both ends without an array. Use it to compare the halves or to interleave them.',
      code: `def is_palindrome(head):
    slow = fast = head
    while fast and fast.next:   # slow stops at the middle
        slow = slow.next
        fast = fast.next.next
    back = reverse_list(slow)   # reverse the second half
    while back:
        if head.val != back.val:
            return False
        head, back = head.next, back.next
    return True`,
      problems: ['palindrome-linked-list', 'reorder-list'],
    },
    {
      name: 'Recursive reversal',
      idea: 'Reverse everything after the head first, then hook the head on at the end. After the recursive call, `head.next` is the last node of the reversed rest, so `head.next.next = head` appends the head to it. It is short to write, but it uses one stack frame per node.',
      code: `def reverse_rec(head):
    if not head or not head.next:
        return head             # 0 or 1 node: done
    new_head = reverse_rec(head.next)
    head.next.next = head       # next node points back
    head.next = None            # cut the old forward link
    return new_head`,
      problems: ['reverse-linked-list'],
    },
    {
      name: 'Reverse, scan, reverse back',
      idea: 'Some rules look at everything after a node, which a forward walk cannot see. Reverse the list so that "later" becomes "earlier", apply the rule in one pass with a running value such as the maximum so far, then reverse the result again. It costs three passes and still no extra memory.',
      problems: ['no-taller-behind'],
    },
  ],
  pitfalls: [
    'Overwriting `curr.next` before saving it. The rest of the list is then unreachable and the loop ends after one node.',
    'Returning `curr` or `head` after the loop. `curr` is `None` at that point and `head` is now the tail; the new head is `prev`.',
    'Skipping the dummy node in sublist and group problems. The code then fails only when the range starts at position 1, which is easy to miss in a quick test.',
    'Running the inner loop `k` times in a group reversal. A group of `k` nodes needs `k - 1` moves, because the first node is already in the group.',
    'In the recursive form, forgetting `head.next = None`. The old head and its neighbour then point at each other and any later walk never ends.',
  ],
};

export default article;
