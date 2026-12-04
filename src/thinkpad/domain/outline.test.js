// The outline of a document (Revision 81): an idea with its evidence under it.
// The text stays flat; `groups` says which paragraphs are an idea's evidence,
// and a group only holds while its evidence sits right after its idea.
import { describe, expect, it } from "vitest";
import { outlineOf, topUnits } from "./outline";
import { reconcileIdeasByText } from "./ideas";

const I = (...ids) => ids.map((id) => ({ id, text: `text ${id}` }));

describe("outlineOf", () => {
  it("is flat with no groups", () => {
    expect(outlineOf(I("a", "b"), {}).map((e) => [e.id, e.depth, e.parentId, e.size])).toEqual([
      ["a", 0, null, 0], ["b", 0, null, 0],
    ]);
  });

  it("puts evidence that follows its idea under it, nested", () => {
    const out = outlineOf(I("x", "y", "a", "b", "c", "d"), { x: ["y", "c"], y: ["a", "b"] });
    expect(out.map((e) => [e.id, e.depth, e.parentId, e.size])).toEqual([
      ["x", 0, null, 4], ["y", 1, "x", 2], ["a", 2, "y", 0], ["b", 2, "y", 0], ["c", 1, "x", 0], ["d", 0, null, 0],
    ]);
  });

  it("drops evidence that no longer follows its idea, and unknown ids", () => {
    const out = outlineOf(I("x", "a", "b", "c"), { x: ["a", "c", "gone"] });
    expect(out.map((e) => [e.id, e.depth])).toEqual([["x", 0], ["a", 1], ["b", 0], ["c", 0]]);
  });

  it("topUnits lists each top-level paragraph with what is under it", () => {
    const units = topUnits(I("x", "a", "b"), { x: ["a"] });
    expect(units.map((u) => [u.id, u.under.map((e) => e.id)])).toEqual([["x", ["a"]], ["b", []]]);
  });
});

describe("reconcileIdeasByText", () => {
  let n = 0;
  const makeId = () => `new${++n}`;

  it("keeps a paragraph's id when its words are unchanged, wherever it moved", () => {
    const prior = [{ id: "a", text: "A" }, { id: "b", text: "B" }, { id: "c", text: "C" }];
    expect(reconcileIdeasByText(prior, "C\n\nInserted\n\nA\n\nB", { makeId }).map((i) => i.id)).toEqual(["c", "new1", "a", "b"]);
  });

  it("gives a changed paragraph the id left over in its place", () => {
    const prior = [{ id: "a", text: "A" }, { id: "b", text: "B" }];
    expect(reconcileIdeasByText(prior, "A\n\nB, clarified", { makeId }).map((i) => i.id)).toEqual(["a", "b"]);
  });
});
