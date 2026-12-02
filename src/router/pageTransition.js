// Page changes swipe sideways (View Transitions API) instead of fading two
// pages through each other. The browser snapshots the old screen, the route
// swaps in one step, and the snapshot slides out while the new screen slides in,
// so the two pages never share the layout and nothing shifts.
//
// Direction follows depth: Home is 0, a tool opened from it is 1. Going deeper
// (or across, tool to tool) slides in from the right; going back to Home slides
// in from the left. Browsers without the API, and people who ask for reduced
// motion, get an instant swap.

import { nextTick } from "vue";

const depthOf = (route) => route.meta?.depth ?? 1;

export function swipeDirection(to, from) {
  return depthOf(to) < depthOf(from) ? "back" : "forward";
}

function shouldAnimate(to, from, doc, win) {
  if (typeof doc?.startViewTransition !== "function") return false;
  if (!from.matched.length) return false; // first load: nothing to swipe from
  if (to.matched[0] === from.matched[0] && to.path === from.path) return false; // query/hash only
  return !win?.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
}

export function installPageTransition(router, doc = globalThis.document, win = globalThis.window) {
  let finish = null;
  const settle = () => { finish?.(); finish = null; };

  router.beforeResolve((to, from) => {
    if (!shouldAnimate(to, from, doc, win)) return;
    settle(); // a newer navigation took over before the last one painted
    doc.documentElement.dataset.swipe = swipeDirection(to, from);
    // Hold the navigation until the old screen is captured, then let it commit
    // and keep the transition open until Vue has rendered the new page.
    return new Promise((proceed) => {
      const vt = doc.startViewTransition(
        () => new Promise((done) => { finish = done; proceed(); }),
      );
      vt.finished.finally(() => { delete doc.documentElement.dataset.swipe; });
    });
  });

  // Runs on success and on a cancelled or failed navigation alike, so a
  // transition is never left waiting.
  router.afterEach(async () => { await nextTick(); settle(); });
  router.onError(settle);
}
