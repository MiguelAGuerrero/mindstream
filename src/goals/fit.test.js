// Fit (docs/goals-design.md §6): a routine fits an open place when what it takes is there and it gives what the place needs.
import { describe, expect, it } from "vitest";
import { emptyData } from "../engine/types";
import { fitOf, placeAt, routinesFor } from "./fit";

const step = (id, text, out) => ({ id, text, ...(out && { out }) });
const slot = (id, name, extra = {}) => ({ id, text: `{${name}}`, slot: true, ...extra });
const call = (id, ref, extra = {}) => ({ id, ref, ...extra });
const seq = (id, words, items, extra = {}) => ({ id, words, named: true, createdAt: "2026-11-01T00:00:00.000Z", items, ...extra });
const world = (...ss) => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });

/** Make something, shortened: shape gives draft and criterion · done; ▤ finish must turn them into the piece it owes. */
const library = () =>
  world(
    seq("M", "Make something", [step("aim", "What are you making? {aim}"), step("rough", "Rough it out", "draft"), step("done", "What is done enough?", "criterion · done"), step("pick", "How will you finish?", "finish"), slot("fin", "finish"), step("share", "Share {piece} with {next step}")], { sig: { takes: ["aim"], gives: ["piece"] } }),
    seq("F", "Call it done", [step("f1", "Does {draft} meet {criterion · done}?"), step("f2", "Put it where it goes", "piece"), step("f3", "What's next?", "next step")]),
    seq("S", "Ship it", [step("s1", "Ship {draft}", "piece")]),
    seq("P", "Polish", [step("p1", "Polish {draft} against {criterion · limit}", "draft")]),
    seq("X", "Removed one", [step("x1", "x", "piece")], { removedAt: "2026-11-02T00:00:00.000Z" }),
  );

describe("the place an open place is", () => {
  it("has what the routine takes and what the rows before it give; needs what comes after or is owed, that nothing else gives", () => {
    expect(placeAt(library(), "M", "fin")).toEqual({ has: ["aim", "draft", "criterion · done", "finish"], needs: ["piece", "next step"] });
  });

  it("is undefined for a routine or a row that is not there", () => {
    expect(placeAt(library(), "nope", "fin")).toBeUndefined();
    expect(placeAt(library(), "M", "nope")).toBeUndefined();
  });
});

describe("how a routine fits it", () => {
  it("fits: takes only what is there, gives all that is needed", () => {
    const d = library();
    expect(fitOf(d, placeAt(d, "M", "fin"), "F")).toMatchObject({ fits: true, lacks: [], short: [] });
  });

  it("says what it lacks (asked when it runs) and what it falls short of", () => {
    const d = library();
    expect(fitOf(d, placeAt(d, "M", "fin"), "S")).toMatchObject({ fits: false, lacks: [], short: ["next step"] });
    expect(fitOf(d, placeAt(d, "M", "fin"), "P")).toMatchObject({ fits: false, lacks: ["criterion · limit"], short: ["piece", "next step"] });
  });

  it("lists the person's routines for a place, fitting ones first, without removed ones or the routine itself", () => {
    expect(routinesFor(library(), "M", "fin").map((r) => [r.words, r.fit.fits])).toEqual([["Call it done", true], ["Ship it", false], ["Polish", false]]);
  });

  it("reads a call's bound inputs by the names they are bound to", () => {
    const d = world(seq("T", "Top", [step("a", "Aim", "aim"), call("c", "R", { with: [{ input: "question", name: "aim" }] }), slot("s", "way"), step("z", "Use {finding}")]), seq("R", "Look into it", [step("r", "Look into {question}", "finding")]));
    expect(placeAt(d, "T", "s")).toEqual({ has: ["way", "aim", "finding"], needs: [] });
  });
});
