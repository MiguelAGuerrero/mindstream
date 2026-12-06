// Log (roadmap Revision 94, Miguel): a routine you keep picking up builds a set of structured entries. Each finished
// run adds an entry whose parts are what the routine gives; a run that goes through a list adds one entry per item.
// Expected values come from the revision, not from running the code: entries newest first, items in order, a part
// with nothing given shown blank, a run still open (or ended with nothing given) adding nothing.
import { describe, expect, it } from "vitest";
import { readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { correctEntry, entryPage, logList, logOf, unnamedSteps, writtenAsPage } from "./log";

let n = 0;
let t = 0;
const env = () => ({ now: new Date(Date.UTC(2026, 11, 6, 9, 0, t++)).toISOString(), id: () => `x${++n}` });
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

/** What I noticed: what happened, what I felt, what caused it. */
const noticing = () => world(seq("N", "What I noticed", [step("a", "Say what happened >what happened"), step("b", "Name the feeling >feeling"), step("c", "Say what caused it >cause")]));

const begin = (d, routineId) => {
  const r = ok(d, { kind: "start", routineId });
  return { d: r.data, id: r.runId };
};
const give = (d, runId, name, text, items) => {
  const at = readRun(d, runId);
  return ok(d, { kind: "value", runId, name, text, item: at.frames[at.frames.length - 1].at, ...(items && { items }) }).data;
};
const next = (d, runId, times = 1) => {
  for (let i = 0; i < times; i++) d = ok(d, { kind: "next", runId }).data;
  return d;
};
/** One run through the noticing routine; a blank answer is skipped. */
const notice = (d, [what, feeling, cause]) => {
  const s = begin(d, "N");
  let e = s.d;
  for (const v of [["what happened", what], ["feeling", feeling], ["cause", cause]]) {
    if (v[1]) e = give(e, s.id, v[0], v[1]);
    e = next(e, s.id);
  }
  return { d: e, id: s.id };
};
const parts = (entry) => entry.parts.map((p) => [p.name, p.text]);

describe("a routine's log", () => {
  it("is empty for a routine never run, and names its parts: what the routine gives, in its order", () => {
    const log = logOf(noticing(), "N");
    expect(log.entries).toEqual([]);
    expect(log.parts).toEqual(["what happened", "feeling", "cause"]);
    expect(log.words).toBe("What I noticed");
  });

  it("adds one entry per finished run, newest first, its parts as given", () => {
    let d = noticing();
    d = notice(d, ["Snapped at the build", "frustrated", "slept badly"]).d;
    d = notice(d, ["Skipped lunch to finish", "driven", "a deadline"]).d;
    d = notice(d, ["Closed the laptop early", "calm", "a walk"]).d;
    const log = logOf(d, "N");
    expect(log.entries.map((e) => e.parts[0].text)).toEqual(["Closed the laptop early", "Skipped lunch to finish", "Snapped at the build"]);
    expect(parts(log.entries[2])).toEqual([["what happened", "Snapped at the build"], ["feeling", "frustrated"], ["cause", "slept badly"]]);
    expect(log.entries[0].at > log.entries[1].at).toBe(true);
  });

  it("leaves out a run still open, and a run ended with nothing given; a part with nothing given is blank", () => {
    let d = noticing();
    d = notice(d, ["Snapped at the build", "", "slept badly"]).d;
    const empty = begin(d, "N");
    d = ok(ok(empty.d, { kind: "pause", runId: empty.id }).data, { kind: "done", runId: empty.id, whole: true }).data;
    // (A routine has one open run at a time: this one is left open.)
    const open = begin(d, "N");
    d = give(open.d, open.id, "what happened", "Half written");
    const log = logOf(d, "N");
    expect(log.entries.map((e) => e.parts[0].text)).toEqual(["Snapped at the build"]);
    expect(parts(log.entries[0])).toEqual([["what happened", "Snapped at the build"], ["feeling", ""], ["cause", "slept badly"]]);
  });

  it("a run ended halfway keeps what was given", () => {
    const s = begin(noticing(), "N");
    let d = next(give(s.d, s.id, "what happened", "Left the meeting"), s.id);
    d = ok(ok(d, { kind: "pause", runId: s.id }).data, { kind: "done", runId: s.id, whole: true }).data;
    expect(parts(logOf(d, "N").entries[0])).toEqual([["what happened", "Left the meeting"], ["feeling", ""], ["cause", ""]]);
  });

  it("a value typed over shows its last words", () => {
    const s = begin(noticing(), "N");
    let d = give(s.d, s.id, "what happened", "first try");
    d = give(d, s.id, "what happened", "Snapped at the build");
    d = next(d, s.id, 3);
    expect(logOf(d, "N").entries[0].parts[0].text).toBe("Snapped at the build");
  });

  it("a declared signature names the parts", () => {
    const d = world(seq("N", "What I noticed", noticing().routines.N.items, { sig: { takes: [], gives: ["cause", "feeling"] } }));
    expect(logOf(d, "N").parts).toEqual(["cause", "feeling"]);
  });

  it("a run that goes through a list adds one entry per item, in the list's order, headed by the item", () => {
    const d0 = world(
      seq("F", "Develop a feature", [step("list", "List the features >features"), { id: "row", ref: "E" }]),
      seq("E", "For each feature in {features}", [step("p", "Say the problem it solves >problem"), step("s", "Say the smallest version >smallest")], { named: false, each: { item: "feature", list: "features" } }),
    );
    const s = begin(d0, "F");
    // (Next from the list goes straight into the first round.)
    let d = next(give(s.d, s.id, "features", "Log\nExport", ["Log", "Export"]), s.id);
    d = next(give(d, s.id, "problem", "results are hidden"), s.id);
    d = next(give(d, s.id, "smallest", "a read-only list"), s.id);
    d = next(give(d, s.id, "problem", "nothing leaves the app"), s.id);
    d = next(d, s.id);
    expect(readRun(d, s.id).endedAt).toBeDefined();
    const log = logOf(d, "F");
    expect(log.entries.map((e) => e.item)).toEqual(["Log", "Export"]);
    expect(parts(log.entries[0])).toEqual([["problem", "results are hidden"], ["smallest", "a read-only list"]]);
    expect(parts(log.entries[1])).toEqual([["problem", "nothing leaves the app"], ["smallest", ""]]);
    expect(log.parts).toEqual(["problem", "smallest"]);
  });

  it("another routine's runs are not in it; a routine not there has no log", () => {
    let d = world(...Object.values(noticing().routines), seq("O", "Other", [step("o", "Say it >said")]));
    const s = begin(d, "O");
    d = next(give(s.d, s.id, "said", "elsewhere"), s.id);
    expect(logOf(d, "N").entries).toEqual([]);
    expect(logOf(d, "missing")).toBeNull();
  });
});

describe("the list of logs (Revision 95)", () => {
  it("lists every named routine that has an entry, newest entry first, with its count and its last entry as a line", () => {
    let d = world(...Object.values(noticing().routines), seq("O", "Other", [step("o", "Say it >said")]), seq("E", "Empty", [step("e", "Do it >done")]));
    d = notice(d, ["Snapped at the build", "frustrated", "slept badly"]).d;
    const s = begin(d, "O");
    d = next(give(s.d, s.id, "said", "elsewhere"), s.id);
    d = notice(d, ["Left the meeting early", "", ""]).d;
    const list = logList(d);
    expect(list.map((l) => l.words)).toEqual(["What I noticed", "Other"]);
    expect(list[0]).toMatchObject({ routineId: "N", count: 2, line: "Left the meeting early" });
    expect(list[1]).toMatchObject({ count: 1, line: "elsewhere" });
  });

  it("leaves out a removed routine", () => {
    let d = notice(noticing(), ["Snapped at the build", "", ""]).d;
    d = { ...d, routines: { ...d.routines, N: { ...d.routines.N, removedAt: "2026-12-06T10:00:00.000Z" } } };
    expect(logList(d)).toEqual([]);
  });
});

describe("correcting an entry (Revision 95)", () => {
  const now = "2026-12-06T12:00:00.000Z";
  it("replaces a part's words in the run's record; the routine's other runs and parts are unchanged", () => {
    let d = noticing();
    const a = notice(d, ["Snapped at the build", "frustrated", "slept badly"]);
    const b = notice(a.d, ["Left the meeting early", "", ""]);
    d = correctEntry(b.d, { runId: a.id, name: "cause", text: "too much coffee" }, now);
    const log = logOf(d, "N");
    expect(parts(log.entries[1])).toEqual([["what happened", "Snapped at the build"], ["feeling", "frustrated"], ["cause", "too much coffee"]]);
    expect(parts(log.entries[0])).toEqual([["what happened", "Left the meeting early"], ["feeling", ""], ["cause", ""]]);
  });

  it("fills a part left blank", () => {
    const a = notice(noticing(), ["Left the meeting early", "", ""]);
    const d = correctEntry(a.d, { runId: a.id, name: "feeling", text: "restless" }, now);
    expect(parts(logOf(d, "N").entries[0])[1]).toEqual(["feeling", "restless"]);
  });

  it("corrects one item of a run that went through a list", () => {
    const d0 = world(
      seq("F", "Develop a feature", [step("list", "List the features >features"), { id: "row", ref: "E" }]),
      seq("E", "For each feature in {features}", [step("p", "Say the problem it solves >problem"), step("s", "Say the smallest version >smallest")], { named: false, each: { item: "feature", list: "features" } }),
    );
    const s = begin(d0, "F");
    let d = next(give(s.d, s.id, "features", "Log\nExport", ["Log", "Export"]), s.id);
    d = next(give(d, s.id, "problem", "results are hidden"), s.id);
    d = next(give(d, s.id, "smallest", "a read-only list"), s.id);
    d = next(give(d, s.id, "problem", "nothing leaves the app"), s.id);
    d = next(d, s.id);
    d = correctEntry(d, { runId: s.id, each: 1, name: "smallest", text: "a file to download" }, now);
    d = correctEntry(d, { runId: s.id, each: 0, name: "problem", text: "results disappear" }, now);
    const log = logOf(d, "F");
    expect(parts(log.entries[0])).toEqual([["problem", "results disappear"], ["smallest", "a read-only list"]]);
    expect(parts(log.entries[1])).toEqual([["problem", "nothing leaves the app"], ["smallest", "a file to download"]]);
  });

  it("changes nothing (the same data back) for the same words, a run still open, or a run not there", () => {
    const a = notice(noticing(), ["Snapped at the build", "frustrated", "slept badly"]);
    expect(correctEntry(a.d, { runId: a.id, name: "cause", text: "slept badly" }, now)).toBe(a.d);
    expect(correctEntry(a.d, { runId: "missing", name: "cause", text: "x" }, now)).toBe(a.d);
    const open = begin(a.d, "N");
    expect(correctEntry(open.d, { runId: open.id, name: "cause", text: "x" }, now)).toBe(open.d);
  });
});

// Revision 96 (Miguel: "it would make sense for the log function to use a document surface"): a writing-only routine's
// entry is written as a page, each step a heading with its answer under it, unfolding one step at a time, and every
// step keeps what was written at it.
describe("an entry written as a page", () => {
  /** Research and synthesize, as an older routine: no step says what it gives. */
  const research = () => world(seq("R", "Research and synthesize", [step("a", "Gather the sources"), step("b", "Note what each source says"), step("c", "Gather the threads")]));

  it("names what each step gives from its words, never twice, for a routine whose steps give nothing", () => {
    expect(unnamedSteps(research(), "R")).toEqual([
      { item: "a", name: "sources" },
      { item: "b", name: "what" },
      { item: "c", name: "threads" },
    ]);
    // A step that already gives a name keeps it; a suggestion that would repeat one becomes "answer n".
    const d = world(seq("S", "Two", [step("a", "Gather the sources >sources"), step("b", "Gather the sources again")]));
    expect(unnamedSteps(d, "S")).toEqual([{ item: "b", name: "answer 2" }]);
    expect(unnamedSteps(noticing(), "N")).toEqual([]);
  });

  it("is only for a routine that is writing from start to finish", () => {
    expect(writtenAsPage(noticing(), "N")).toBe(true);
    const waits = world(seq("W", "Waits", [step("a", "Ask >question"), { id: "b", wait: "Wait for the reply" }]));
    expect(writtenAsPage(waits, "W")).toBe(false);
    expect(unnamedSteps(waits, "W")).toEqual([]);
  });

  it("shows the steps up to the one the run is on, with what was written at each", () => {
    const s = begin(noticing(), "N");
    let page = entryPage(s.d, s.id);
    expect(page.steps.map((x) => [x.words, x.name, x.text, x.current])).toEqual([["Say what happened", "what happened", "", true]]);
    let d = give(s.d, s.id, "what happened", "The build broke");
    d = next(d, s.id);
    page = entryPage(d, s.id);
    expect(page.ended).toBe(false);
    expect(page.steps.map((x) => [x.name, x.text, x.current])).toEqual([
      ["what happened", "The build broke", false],
      ["feeling", "", true],
    ]);
  });

  it("shows every step once the run has ended, from what it kept", () => {
    const { d, id } = notice(noticing(), ["Missed the bus", "", "Left late"]);
    const page = entryPage(d, id);
    expect(page.ended).toBe(true);
    expect(page.steps.map((x) => [x.name, x.text, x.current])).toEqual([
      ["what happened", "Missed the bus", false],
      ["feeling", "", false],
      ["cause", "Left late", false],
    ]);
  });

  it("is nothing for a run that is gone, or a routine that is not writing only", () => {
    expect(entryPage(noticing(), "nope")).toBeNull();
    const waits = world(seq("W", "Waits", [step("a", "Ask >question"), { id: "b", wait: "Wait for the reply" }]));
    const s = begin(waits, "W");
    expect(entryPage(s.d, s.id)).toBeNull();
  });
});
