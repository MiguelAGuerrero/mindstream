// Decision 11 (2026-12-06, Miguel: "The breakdown of a step should ultimately culminate towards the output of that step
// by definition of the function … Hence a map reduce."): the general routine is enough on its own, one output per step,
// and every breakdown ends on the output of the step it breaks down.
import { describe, expect, it } from "vitest";
import { library } from "../engine/library";
import { callIO, isRef, outOf, readRoutine, routesOf, slotOf } from "../engine/run";
import { nameKey, namesIn } from "../engine/values";
import { INVESTIGATE } from "./starters";

const lib = library();
const byId = (id) => readRoutine(lib.data, id);
/** What an item gives: its own output, or what a call hands back first. */
const gives = (i) => outOf(i) ?? (isRef(i) ? callIO(lib.data, i.ref).gives : undefined);
const endsOn = (rid, name) => {
  const last = byId(rid).items.at(-1);
  const g = gives(last);
  return Array.isArray(g) ? g.some((x) => nameKey(x) === nameKey(name)) : nameKey(g ?? "") === nameKey(name);
};

describe("the general routine is a recursive procedure on its own", () => {
  const r = byId(INVESTIGATE);

  it("every step gives one output; its only routes are its own cases, never a particular way of working", () => {
    for (const i of r.items) if (!slotOf(i)) expect(outOf(i), i.text).toBeTruthy();
    const routes = r.items.flatMap((i) => routesOf(i)?.routes ?? []);
    expect(routes.length).toBeGreaterThan(0);
    for (const id of routes) expect(String(id), byId(id)?.words).toMatch(/^part-/);
  });

  it("each case ends on what its decision's row needs (map, then reduce)", () => {
    for (const d of r.items.filter((i) => routesOf(i))) {
      const ids = routesOf(d).routes;
      const need = callIO(lib.data, ids[0]).gives[0];
      for (const id of ids) expect(endsOn(id, need), `${byId(id).words} ends on {${need}}`).toBe(true);
    }
  });

  it("work done as goals of their own is always put together by the step after it", () => {
    for (const d of lib.defs) {
      const items = byId(d.id).items;
      items.forEach((i, at) => {
        if (nameKey(outOf(i) ?? "") !== nameKey("finding · sub")) return;
        const next = items[at + 1];
        expect(next, `${d.name}: nothing puts the parts together`).toBeTruthy();
        expect(namesIn(next.text ?? "").map((x) => x.key)).toContain(nameKey("finding · sub"));
      });
    }
  });

  it("the ways that do the work as it stands each end on what came of it", () => {
    for (const id of ["way-make", "way-find-out", "way-decide"]) expect(endsOn(id, "finding"), id).toBe(true);
  });
});
