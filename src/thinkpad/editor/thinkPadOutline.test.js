import { describe, expect, it } from "vitest";
import { hiddenIds } from "./thinkPadOutlineExtension";

const entries = [
  { id: "x", depth: 0, size: 3 }, { id: "y", depth: 1, size: 1 }, { id: "a", depth: 2, size: 0 },
  { id: "b", depth: 1, size: 0 }, { id: "c", depth: 0, size: 0 },
];

describe("hiddenIds", () => {
  it("hides nothing while writing", () => {
    expect([...hiddenIds(entries, { fold: false, open: new Set() })]).toEqual([]);
  });

  it("folds every idea by default in Reflect", () => {
    expect([...hiddenIds(entries, { fold: true, open: new Set() })].sort()).toEqual(["a", "b", "y"]);
  });

  it("an open idea shows its evidence; a folded one inside it still hides its own", () => {
    expect([...hiddenIds(entries, { fold: true, open: new Set(["x"]) })]).toEqual(["a"]);
    expect([...hiddenIds(entries, { fold: true, open: new Set(["x", "y"]) })]).toEqual([]);
  });
});
