// A long press on a card opens its quick actions, by touch or mouse. The press
// that opened the menu does not also count as a tap on the card.
const HOLD_MS = 500;
const MOVE_PX = 10;

export function useLongPress(onLongPress) {
  let timer = null;
  let start = null;
  let fired = false;

  // The click a browser sends when the finger lifts would land outside the
  // menu that just opened and close it: swallow that one click, before anything
  // sees it. It comes right after the lift, so the guard ends shortly after.
  let release = null;
  function swallowNextClick() {
    const swallow = (e) => {
      e.preventDefault();
      e.stopPropagation();
      done();
    };
    const done = () => {
      window.removeEventListener("click", swallow, true);
      release = null;
    };
    window.addEventListener("click", swallow, true);
    release = () => setTimeout(done, 400);
  }
  function lifted() {
    cancel();
    if (release) release();
  }

  function cancel() {
    clearTimeout(timer);
    timer = null;
  }

  return {
    handlers(arg) {
      return {
        pointerdown(e) {
          if (e.button != null && e.button !== 0) return;
          fired = false;
          start = { x: e.clientX, y: e.clientY };
          cancel();
          timer = setTimeout(() => {
            timer = null;
            fired = true;
            swallowNextClick();
            onLongPress(arg);
          }, HOLD_MS);
        },
        pointermove(e) {
          if (!timer || !start) return;
          if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > MOVE_PX) cancel();
        },
        pointerup: lifted,
        pointercancel: lifted,
        pointerleave: cancel,
        // Android and desktop raise a context menu on a long press or right click: use it, not the browser's.
        contextmenu(e) {
          e.preventDefault();
          if (fired) return;
          cancel();
          fired = true;
          onLongPress(arg);
        },
      };
    },
    /** True once, for the click that ends a long press: the caller skips that tap. */
    consumeClick() {
      const was = fired;
      fired = false;
      return was;
    },
  };
}
