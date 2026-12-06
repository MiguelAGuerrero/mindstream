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

  it("every step gives one output, and it has no decisions: each branch is a list that may be empty (Revision 96)", () => {
    for (const i of r.items) expect(outOf(i), i.text).toBeTruthy();
    expect(r.items.filter((i) => routesOf(i) || slotOf(i))).toEqual([]);
  });

  it("work done as goals of their own is always put together by the step after it", () => {
    for (const d of lib.defs) {
      const items = byId(d.id).items;
      items.forEach((i, at) => {
        if (!/^Find out what each of \{/.test(i.text ?? "")) return;
        const next = items[at + 1];
        expect(next, `${d.name}: nothing puts the parts together`).toBeTruthy();
        expect(namesIn(next.text ?? "").map((x) => x.key)).toContain(nameKey(outOf(i)));
      });
    }
  });

  it("the ways that do the work as it stands each end on what came of it", () => {
    for (const id of ["way-make", "way-find-out", "way-decide"]) expect(endsOn(id, "finding"), id).toBe(true);
  });
});
