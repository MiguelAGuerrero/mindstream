// Where the move cards go in the margin beside the page (queue move-margin-starts-low).
//
// Cards read from the top, in the order of their passages; a card whose passage has no mark on the page (resolved,
// its text replaced) follows the rest. A selected card lines up with its passage, as a comment does in a word
// processor, with the cards before it stacked just above it and the rest below. Pure: given each card's passage
// position and height, it says each card's top.

/**
 * @param {{ id: string, y: number, height: number, resolved?: boolean }[]} items in passage order; `y` is the
 *   passage's top relative to the margin, Infinity when it has no mark.
 * @param {{ activeId?: string|null, gap?: number, lift?: number }} options `lift`: how far above its passage's top a
 *   selected card starts.
 * @returns {{ tops: Record<string, number>, bottom: number }} `bottom`: where the stack ends (for what follows it).
 */
export function stackCards(items, { activeId = null, gap = 8, lift = 10 } = {}) {
  const order = [...items.filter((c) => !c.resolved), ...items.filter((c) => c.resolved)];
  const tops = {};
  const pivot = order.findIndex((c) => c.id === activeId && Number.isFinite(c.y));
  let floor = 0;
  let from = 0;
  if (pivot >= 0) {
    const before = order.slice(0, pivot);
    const above = before.reduce((sum, c) => sum + c.height + gap, 0);
    const pivotTop = Math.max(order[pivot].y - lift, above, 0);
    let ceiling = pivotTop;
    for (let i = pivot - 1; i >= 0; i -= 1) {
      ceiling -= gap + order[i].height;
      tops[order[i].id] = ceiling;
    }
    tops[order[pivot].id] = pivotTop;
    floor = pivotTop + order[pivot].height + gap;
    from = pivot + 1;
  }
  for (const c of order.slice(from)) {
    tops[c.id] = floor;
    floor += c.height + gap;
  }
  return { tops, bottom: floor };
}
