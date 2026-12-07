// A run's document (Revision 109, Miguel): as a run is worked through in Focus, everything given lands in one document
// in the shape the run took: values at the level they were given, a section per item of a For every (headed by the
// item), a section per step broken down (headed by its words), nested as the run went. Built while the run is open.
// Expected values come from the revision, not from running the code.
import { describe, expect, it } from "vitest";
import { editRoutine, readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { documentOf } from "./document";

let n = 0;
let t = 0;
const env = () => ({ now: new Date(Date.UTC(2026, 11, 7, 9, 0, t++)).toISOString(), id: () => `x${++n}` });
const ok = (d, verb) => {
  const r = runVerb(d, verb, env());
  expect(r.ok, `${JSON.stringify(verb)} refused: ${r.reason}`).toBe(true);
  return r;
};
const step = (id, text) => {
  const m = /^(.*?)\s*>(\S.*)$/.exec(text);
  return m ? { id, text: m[1], out: m[2] } : { id, text };
};
const seq = (id, words, items, extra = {}) => ({ id, words, named: true, createdAt: "2026-12-01T00:00:00.000Z", items, ...extra });
const world = (...ss) => ({ ...emptyData(), routines: Object.fromEntries(ss.map((s) => [s.id, s])) });
const begin = (d, routineId) => {
  const r = ok(d, { kind: "start", routineId });
  return { d: r.data, id: r.runId };
};
const give = (d, runId, name, text, items) => {
  const at = readRun(d, runId);
  return ok(d, { kind: "value", runId, name, text, item: at.frames[at.frames.length - 1].at, ...(items && { items }) }).data;
};
const next = (d, runId) => ok(d, { kind: "next", runId }).data;

/** The document as lines: "# heading" by depth, "name: text" for a value, "- item" under a value of several items. */
const lines = (doc) =>
  doc.blocks.flatMap((b) =>
    b.kind === "here" ? [] : b.kind === "section" ? [`${"#".repeat(b.depth + 1)} ${b.text}`] : b.items.length > 1 ? [`${b.name}:`, ...b.items.map((i) => `- ${i}`)] : [`${b.name}: ${b.text}`],
  );

const reading = () =>
  world(
    seq("R", "Read a book", [step("pick", "Pick a book >book"), step("ch", "Break it into chapters >chapters"), { id: "row", ref: "E" }, step("end", "Say what it changed >takeaway")]),
    seq("E", "For every chapter in {chapters}", [step("c", "Say its claim >claim"), step("q", "List the questions it raises >questions")], { named: false, each: { item: "chapter", list: "chapters" } }),
  );

describe("a run's document", () => {
  it("is the run's name and nothing else before anything is given; null for a run not there", () => {
    const s = begin(reading(), "R");
    expect(documentOf(s.d, s.id, { here: false })).toMatchObject({ title: "Read a book", blocks: [] });
    expect(documentOf(s.d, "missing")).toBeNull();
  });

  it("grows as values are given, while the run is open: a section per item of a For every, headed by the item", () => {
    const s = begin(reading(), "R");
    let d = next(give(s.d, s.id, "book", "Thinking in Systems"), s.id);
    d = next(give(d, s.id, "chapters", "The Basics\nThe Systems Zoo", ["The Basics", "The Systems Zoo"]), s.id);
    expect(lines(documentOf(d, s.id, { here: false }))).toEqual(["book: Thinking in Systems", "chapters:", "- The Basics", "- The Systems Zoo"]);
    d = next(give(d, s.id, "claim", "Structure makes behaviour"), s.id);
    d = give(d, s.id, "questions", "Stocks?\nFlows?", ["Stocks?", "Flows?"]);
    expect(readRun(d, s.id).endedAt).toBeUndefined();
    expect(lines(documentOf(d, s.id, { here: false }))).toEqual([
      "book: Thinking in Systems",
      "chapters:",
      "- The Basics",
      "- The Systems Zoo",
      "# The Basics",
      "claim: Structure makes behaviour",
      "questions:",
      "- Stocks?",
      "- Flows?",
    ]);
    d = next(d, s.id);
    d = give(d, s.id, "claim", "A few loops make most systems");
    d = next(next(d, s.id), s.id);
    d = give(d, s.id, "takeaway", "Look for the loop first");
    expect(lines(documentOf(d, s.id, { here: false })).slice(9)).toEqual(["# The Systems Zoo", "claim: A few loops make most systems", "takeaway: Look for the loop first"]);
  });

  it("keeps the routine's order, not the order things were given in: a step answered late lands in its place", () => {
    const s = begin(reading(), "R");
    let d = next(next(s.d, s.id), s.id); // book and chapters left for later: past the empty For every
    d = give(d, s.id, "takeaway", "Look for the loop first");
    d = ok(d, { kind: "jump", runId: s.id, to: { path: ["pick"] } }).data;
    d = give(d, s.id, "book", "Thinking in Systems");
    expect(lines(documentOf(d, s.id, { here: false }))).toEqual(["book: Thinking in Systems", "takeaway: Look for the loop first"]);
  });

  it("shows a value typed over by its last words, and leaves out a step not answered (no blank lines)", () => {
    const s = begin(reading(), "R");
    let d = give(s.d, s.id, "book", "first try");
    d = give(d, s.id, "book", "Thinking in Systems");
    expect(lines(documentOf(d, s.id, { here: false }))).toEqual(["book: Thinking in Systems"]);
  });

  it("nests a step broken down in the middle of the run under its own words, where it was", () => {
    const d0 = world(seq("S", "Study", [step("a", "Say the aim >aim"), step("b", "Work it out"), step("c", "Say what I found >found")]));
    const s = begin(d0, "S");
    let d = next(give(s.d, s.id, "aim", "Learn loops"), s.id);
    // Break down, as Focus does it while standing on the step; then the smaller steps say what they give.
    const r = editRoutine(d, "S", { kind: "breakDown", item: "b", steps: ["Find a passage", "Say my answer"] }, env());
    expect(r.ok).toBe(true);
    const w = r.data.routines[r.data.routines.S.items[1].ref];
    const outs = ["passage", "answer"];
    d = { ...r.data, routines: { ...r.data.routines, [w.id]: { ...w, items: w.items.map((it, i) => ({ ...it, out: outs[i] })) } } };
    expect(readRun(d, s.id).frames.at(-1).seq).toBe(w.id);
    d = next(give(d, s.id, "passage", "p. 41, the thermostat"), s.id);
    d = give(d, s.id, "answer", "Balancing");
    expect(lines(documentOf(d, s.id, { here: false }))).toEqual(["aim: Learn loops", "# Work it out", "passage: p. 41, the thermostat", "answer: Balancing"]);
    d = next(next(d, s.id), s.id);
    d = give(d, s.id, "found", "Runs are balancing loops");
    expect(lines(documentOf(d, s.id, { here: false })).at(-1)).toBe("found: Runs are balancing loops");
  });

  it("names a value by its plain words, keeps its stored name, and says where it was given", () => {
    const s = begin(reading(), "R");
    const d = give(s.d, s.id, "book", "Thinking in Systems");
    const [b] = documentOf(d, s.id, { here: false }).blocks;
    expect(b).toMatchObject({ kind: "value", name: "book", text: "Thinking in Systems", depth: 0 });
    expect(typeof b.label).toBe("string");
    expect(b.label.length).toBeGreaterThan(0);
  });

  it("is the same for an ended run: what was given stays", () => {
    const s = begin(reading(), "R");
    let d = next(give(s.d, s.id, "book", "Thinking in Systems"), s.id);
    d = ok(ok(d, { kind: "pause", runId: s.id }).data, { kind: "done", runId: s.id, whole: true }).data;
    expect(readRun(d, s.id).endedAt).toBeDefined();
    expect(lines(documentOf(d, s.id, { here: false }))).toEqual(["book: Thinking in Systems"]);
  });
});

/** The document as lines with where the run stands marked "> here" (Revision 109: the step is written at its place). */
const withHere = (doc) =>
  doc.blocks.flatMap((b) => (b.kind === "here" ? [`${"  ".repeat(b.depth)}> here`] : b.kind === "section" ? [`${"#".repeat(b.depth + 1)} ${b.text}`] : [`${"  ".repeat(b.depth)}${b.name}: ${b.text}`]));

describe("where the run stands, in its document", () => {
  it("marks the step the run is on at its place, and leaves out what is being typed there (it is written at the mark)", () => {
    const s = begin(reading(), "R");
    let d = give(s.d, s.id, "book", "Thinking in Systems");
    expect(withHere(documentOf(d, s.id))).toEqual(["> here"]);
    d = next(d, s.id);
    expect(withHere(documentOf(d, s.id))).toEqual(["book: Thinking in Systems", "> here"]);
  });

  it("opens the section of the item the run is on, with nothing given in it yet", () => {
    const s = begin(reading(), "R");
    let d = next(give(s.d, s.id, "book", "Thinking in Systems"), s.id);
    d = next(give(d, s.id, "chapters", "The Basics\nThe Systems Zoo", ["The Basics", "The Systems Zoo"]), s.id);
    expect(withHere(documentOf(d, s.id)).slice(-2)).toEqual(["# The Basics", "  > here"]);
  });

  it("stands at an earlier step's place after a jump back, with what comes after it below", () => {
    const s = begin(reading(), "R");
    let d = next(give(s.d, s.id, "book", "Thinking in Systems"), s.id);
    d = next(d, s.id); // no chapters: past the For every
    d = give(d, s.id, "takeaway", "Look for the loop first");
    d = ok(d, { kind: "jump", runId: s.id, to: { path: ["pick"] } }).data;
    expect(withHere(documentOf(d, s.id))).toEqual(["> here", "takeaway: Look for the loop first"]);
  });

  it("has no mark for an ended run, or when asked for none (the review at the end)", () => {
    const s = begin(reading(), "R");
    let d = next(give(s.d, s.id, "book", "Thinking in Systems"), s.id);
    expect(withHere(documentOf(d, s.id, { here: false }))).toEqual(["book: Thinking in Systems"]);
    d = ok(ok(d, { kind: "pause", runId: s.id }).data, { kind: "done", runId: s.id, whole: true }).data;
    expect(withHere(documentOf(d, s.id))).toEqual(["book: Thinking in Systems"]);
  });

  it("gives every block a key that stays the same as the document grows", () => {
    const s = begin(reading(), "R");
    let d = next(give(s.d, s.id, "book", "Thinking in Systems"), s.id);
    const before = documentOf(d, s.id).blocks.find((b) => b.kind === "value").key;
    d = next(give(d, s.id, "chapters", "The Basics", ["The Basics"]), s.id);
    const after = documentOf(d, s.id).blocks.find((b) => b.kind === "value").key;
    expect(after).toBe(before);
    const keys = documentOf(d, s.id).blocks.map((b) => b.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

