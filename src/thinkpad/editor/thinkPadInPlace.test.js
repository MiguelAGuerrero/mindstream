import { describe, expect, it } from "vitest";
import { inPlaceMarks } from "./thinkPadInPlaceExtension";

describe("inPlaceMarks (Revision 82)", () => {
  const units = [{ id: "a", under: ["a1", "a2"], busy: false }, { id: "b", under: [], busy: false }, { id: "c", under: [], busy: true }];

  it("puts a circle on each top-level paragraph; evidence goes with its idea", () => {
    const m = inPlaceMarks({ select: { units, picked: ["a"] }, pending: [] });
    expect([...m.circles]).toEqual([["a", "on"], ["b", "off"], ["c", "busy"]]);
    expect([...m.under]).toEqual([["a1", true], ["a2", true]]);
  });

  it("hides the paragraphs a synthesis not yet in the text covers", () => {
    const m = inPlaceMarks({ select: null, pending: [{ threadId: "t", coveredIds: ["a", "a1", "b"] }] });
    expect([...m.hidden].sort()).toEqual(["a", "a1", "b"]);
    expect(m.circles.size).toBe(0);
  });
});
