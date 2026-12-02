import { describe, expect, it, vi } from "vitest";
import { createMemoryHistory, createRouter } from "vue-router";
import { installPageTransition, swipeDirection } from "./pageTransition";

const Page = { render: () => null };
const routes = [
  { path: "/", name: "home", component: Page, meta: { depth: 0 } },
  { path: "/thinkpad", name: "thinkpad", component: Page, meta: { depth: 1 } },
  { path: "/focus", name: "focus", component: Page, meta: { depth: 1 } },
];

function fakeDoc() {
  const doc = {
    documentElement: { dataset: {} },
    calls: [],
    startViewTransition: vi.fn((update) => {
      const seen = doc.documentElement.dataset.swipe;
      doc.calls.push(seen);
      const updated = Promise.resolve().then(update);
      return { finished: updated };
    }),
  };
  return doc;
}
const motionOk = { matchMedia: () => ({ matches: false }) };

async function setup(doc, win = motionOk) {
  const router = createRouter({ history: createMemoryHistory(), routes });
  installPageTransition(router, doc, win);
  await router.push("/");
  return router;
}

describe("swipeDirection", () => {
  const r = (depth) => ({ meta: { depth } });
  it("slides forward going deeper or across, back going home", () => {
    expect(swipeDirection(r(1), r(0))).toBe("forward");
    expect(swipeDirection(r(1), r(1))).toBe("forward");
    expect(swipeDirection(r(0), r(1))).toBe("back");
  });
});

describe("installPageTransition", () => {
  it("does not animate the first load", async () => {
    const doc = fakeDoc();
    await setup(doc);
    expect(doc.startViewTransition).not.toHaveBeenCalled();
  });

  it("swipes forward into a tool and back to Home, and the navigation completes", async () => {
    const doc = fakeDoc();
    const router = await setup(doc);
    await router.push("/thinkpad");
    expect(router.currentRoute.value.name).toBe("thinkpad");
    await router.push("/");
    expect(router.currentRoute.value.name).toBe("home");
    expect(doc.calls).toEqual(["forward", "back"]);
  });

  it("swaps instantly when reduced motion is asked for", async () => {
    const doc = fakeDoc();
    const router = await setup(doc, { matchMedia: () => ({ matches: true }) });
    await router.push("/focus");
    expect(router.currentRoute.value.name).toBe("focus");
    expect(doc.startViewTransition).not.toHaveBeenCalled();
  });

  it("swaps instantly where the browser has no View Transitions", async () => {
    const router = await setup({ documentElement: { dataset: {} } });
    await router.push("/focus");
    expect(router.currentRoute.value.name).toBe("focus");
  });

  it("does not leave a transition waiting when a navigation is cancelled", async () => {
    const doc = fakeDoc();
    const router = await setup(doc);
    router.beforeEach((to) => (to.name === "focus" ? false : undefined));
    await router.push("/thinkpad");
    await router.push("/focus"); // cancelled before beforeResolve: no transition started
    expect(router.currentRoute.value.name).toBe("thinkpad");
    expect(doc.calls).toEqual(["forward"]);
  });
});
