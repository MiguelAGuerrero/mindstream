/**
 * Make a textarea exactly as tall as its text, without moving the page.
 *
 * Measuring needs the box collapsed to "auto" for a moment, so that it can shrink as well as grow. While it is
 * collapsed, everything under it moves up, and a scrolled page or panel holding it has less to scroll: the browser
 * clamps its scroll position, and the page jumps up and comes back a frame later (seen on a phone typing a long list
 * in Focus). Holding the box's parent at its current height while measuring keeps the scroller's
 * content the same size, so nothing is clamped.
 */
export function fitHeight(el, min = 1) {
  if (!el) return;
  const holder = el.parentElement;
  const kept = holder ? holder.style.minHeight : "";
  if (holder) holder.style.minHeight = `${holder.offsetHeight}px`;
  el.style.height = "auto";
  el.style.height = `${Math.max(el.scrollHeight, min)}px`;
  if (holder) holder.style.minHeight = kept;
}
