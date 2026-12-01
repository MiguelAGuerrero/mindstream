// Revision 63 (Miguel, through the quieter-interface session, confirmed here): a routine always says what it takes and
// gives. One that does not yet (made before, brought in, or just made) is given what its steps read, once.
import { describe, expect, it } from "vitest";
import { callIO, editRoutine, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { declareAll } from "./declare";

let n = 0;
const env = () => ({ now: "2026-12-01T10:00:00.000Z", id: () => `d${++n}` });
const seq = (id, words, items, extra = {}) => ({ id, words, named: true, createdAt: "2026-11-01T00:00:00.000Z", items, ...extra });
const world = (...ss) => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });

describe("every routine says what it takes and gives", () => {
  it("one that does not yet is given what its steps read, and behaves exactly as before", () => {
    const d0 = world(seq("R", "Research", [{ id: "a", text: "Look into {concerns}" }, { id: "b", text: "Note it", out: "findings" }]));
    const d1 = declareAll(d0);
    expect(d1.routines.R.sig).toEqual({ takes: ["concerns"], gives: ["findings"] });
    expect(callIO(d1, "R")).toEqual(callIO(d0, "R"));
  });

  it("leaves a declared one, an unnamed sequence, a removed one, a one-off task and a stored shape it cannot read alone; changes nothing: the same data", () => {
    const declared = seq("D", "Declared", [{ id: "a", text: "x", out: "draft" }], { sig: { takes: [], gives: [] } });
    const unnamed = seq("U", "Broken down", [{ id: "b", text: "y {z}" }], { named: false });
    const removed = seq("X", "Gone", [{ id: "c", text: "w {v}" }], { removedAt: "2026-11-02T00:00:00.000Z" });
    const odd = seq("O", "Odd", [{ id: "d", text: "q" }], { sig: "gives piece" });
    const d0 = world(declared, unnamed, removed, odd);
    expect(declareAll(d0)).toBe(d0);
  });

  it("a new routine starts with nothing taken or given", () => {
    n = 0;
    const r = runVerb(emptyData(), { kind: "new", words: "Shopping" }, env());
    expect(declareAll(r.data).routines[r.routineId].sig).toEqual({ takes: [], gives: [] });
  });

  it("a routine calling one that is declared reads that one's declaration", () => {
    n = 0;
    let d = world(seq("C", "Callee", [{ id: "a", text: "Use {aim}", out: "piece" }], { sig: { takes: ["aim"], gives: ["piece"] } }), seq("T", "Top", [{ id: "t", text: "Aim", out: "aim" }]));
    d = editRoutine(d, "T", { kind: "addCall", routine: "C" }, env()).data;
    expect(declareAll(d).routines.T.sig).toEqual({ takes: [], gives: ["aim", "piece"] });
  });
});
