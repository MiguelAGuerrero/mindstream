// Write with a routine (roadmap Revision 65): a focus broken down into the same
// steps for each of several things, the run read as a document, and the text it
// gives back. Pure: no store, no screen.
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { runnerView } from "../engine/runView";
import { backToSection, eachInto, eachRoutine, eachSetupOf, writeText, writeView } from "./writeEach";

function counterEnv() {
  let n = 0;
  return () => ({ now: "2026-12-02T10:00:00.000Z", id: () => `w${++n}` });
}

const AREAS = ["Health", "Work", "Relationships", "Money"];
const STEPS = ["Rate the area, 1 to 10.", "What's working?", "What isn't?"];

/** A focus on the subject, running, as Focus's composer starts one. */
function focus(env, words = "Where am I with the life I want?") {
  const made = runVerb(emptyData(), { kind: "task", words }, env());
  const on = runVerb(made.data, { kind: "resume", runId: made.runId }, env());
  return { data: on.data, runId: made.runId, routineId: made.routineId };
}

/** Type the answer to the step the run is on, then Next. */
function answer(data, runId, text, env) {
  const v = runnerView(data, runId);
  const name = v.fields[0].name;
  const typed = runVerb(data, { kind: "value", runId, name, text, item: v.step.itemId }, env());
  expect(typed.ok, typed.reason).toBe(true);
  const next = runVerb(typed.data, { kind: "next", runId }, env());
  expect(next.ok, next.reason).toBe(true);
  return next.data;
}

describe("a focus broken down into the same steps for each of several things", () => {
  it("becomes one For each over the items, kept in the routine, each step giving its answer; the run starts at the first step of the first item", () => {
    const env = counterEnv();
    const f = focus(env);
    const r = eachInto(f.data, f.runId, { item: "area", items: AREAS, steps: STEPS }, env);
    expect(r.ok, r.reason).toBe(true);
    const root = readRoutine(r.data, f.routineId);
    expect(root.words).toBe("Where am I with the life I want?");
    expect(root.items).toHaveLength(1);
    const block = readRoutine(r.data, root.items[0].ref);
    expect(block.each).toMatchObject({ item: "area", kept: AREAS });
    expect(block.items.map((i) => i.text)).toEqual(STEPS);
    // Every step keeps what was written at it: each gives a value, every name its own.
    const names = block.items.map((i) => i.out);
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names.map((n) => n.toLowerCase())).size).toBe(STEPS.length);
    // A running focus stays the one the app is on.
    expect(readRun(r.data, f.runId).status).toBe("running");
    const v = runnerView(r.data, f.runId);
    expect(v.step.words).toBe(STEPS[0]);
    expect(v.values.find((x) => x.name === "area")?.text).toBe("Health");
  });

  it("works on a focus not yet started, and leaves it as it was (not started)", () => {
    const env = counterEnv();
    const made = runVerb(emptyData(), { kind: "task", words: "Taking stock" }, env());
    const r = eachInto(made.data, made.runId, { item: "area", items: ["Health"], steps: ["How is it?"] }, env);
    expect(r.ok, r.reason).toBe(true);
    expect(readRun(r.data, made.runId).status).toBeUndefined();
  });

  it("tidies what it is given: blank items and steps dropped, a blank name for each one becomes 'item'", () => {
    const env = counterEnv();
    const f = focus(env);
    const r = eachInto(f.data, f.runId, { item: "  ", items: ["Health", " ", "Work"], steps: ["", "How is it?", "  "] }, env);
    expect(r.ok, r.reason).toBe(true);
    const block = readRoutine(r.data, readRoutine(r.data, f.routineId).items[0].ref);
    expect(block.each).toMatchObject({ item: "item", kept: ["Health", "Work"] });
    expect(block.items.map((i) => i.text)).toEqual(["How is it?"]);
  });

  it("refuses nothing to go through, or nothing to write, and anything but a focus not yet broken down", () => {
    const env = counterEnv();
    const f = focus(env);
    expect(eachInto(f.data, f.runId, { item: "area", items: [" "], steps: STEPS }, env)).toMatchObject({ ok: false, reason: "empty" });
    expect(eachInto(f.data, f.runId, { item: "area", items: AREAS, steps: [] }, env)).toMatchObject({ ok: false, reason: "empty" });
    expect(eachInto(f.data, "nope", { item: "area", items: AREAS, steps: STEPS }, env)).toMatchObject({ ok: false, reason: "gone" });
    const once = eachInto(f.data, f.runId, { item: "area", items: AREAS, steps: STEPS }, env);
    expect(eachInto(once.data, f.runId, { item: "area", items: AREAS, steps: STEPS }, env)).toMatchObject({ ok: false, reason: "cannot" });
    // A refusal hands back the data it was given.
    expect(eachInto(f.data, f.runId, { item: "area", items: [], steps: STEPS }, env).data).toBe(f.data);
  });
});

describe("the run read as a document", () => {
  it("before anything is written: a section per item, the first step of the first open", () => {
    const env = counterEnv();
    const f = focus(env);
    const d = eachInto(f.data, f.runId, { item: "area", items: AREAS, steps: STEPS }, env).data;
    const v = writeView(d, f.runId);
    expect(v).toMatchObject({ subject: "Where am I with the life I want?", item: "area", written: 0, of: 4, ended: false, at: { section: 0, step: 0 } });
    expect(v.sections.map((s) => [s.text, s.state])).toEqual([
      ["Health", "current"],
      ["Work", "todo"],
      ["Relationships", "todo"],
      ["Money", "todo"],
    ]);
    expect(v.sections[0].answers.map((a) => [a.prompt, a.text, a.current])).toEqual([
      [STEPS[0], "", true],
      [STEPS[1], "", false],
      [STEPS[2], "", false],
    ]);
  });

  it("halfway through the second item: the first written, the second's answers so far in place, the rest to do", () => {
    const env = counterEnv();
    const f = focus(env);
    let d = eachInto(f.data, f.runId, { item: "area", items: AREAS, steps: STEPS }, env).data;
    for (const t of ["6", "Eating fine.", "Sleep."]) d = answer(d, f.runId, t, env);
    for (const t of ["4", "The people."]) d = answer(d, f.runId, t, env);
    const v = writeView(d, f.runId);
    expect(v).toMatchObject({ written: 1, at: { section: 1, step: 2 }, ended: false });
    expect(v.sections.map((s) => s.state)).toEqual(["done", "current", "todo", "todo"]);
    expect(v.sections[0].answers.map((a) => a.text)).toEqual(["6", "Eating fine.", "Sleep."]);
    expect(v.sections[1].answers.map((a) => a.text)).toEqual(["4", "The people.", ""]);
    expect(v.sections[2].answers.map((a) => a.text)).toEqual(["", "", ""]);
  });

  it("finished: every section written, the run ended, nothing open", () => {
    const env = counterEnv();
    const f = focus(env);
    let d = eachInto(f.data, f.runId, { item: "area", items: ["Health", "Work"], steps: ["Rate it.", "Why?"] }, env).data;
    for (const t of ["6", "Sleep.", "4", "Stale."]) d = answer(d, f.runId, t, env);
    const v = writeView(d, f.runId);
    expect(v).toMatchObject({ written: 2, of: 2, ended: true, at: null });
    expect(v.sections.map((s) => s.state)).toEqual(["done", "done"]);
    expect(v.sections.map((s) => s.answers.map((a) => a.text))).toEqual([
      ["6", "Sleep."],
      ["4", "Stale."],
    ]);
  });

  it("is not given for a run that is not a For each made this way", () => {
    const env = counterEnv();
    const f = focus(env);
    expect(writeView(f.data, f.runId)).toBeUndefined();
    expect(writeView(f.data, "nope")).toBeUndefined();
  });
});

describe("going back to an item already written (tap its section)", () => {
  function written(env) {
    const f = focus(env);
    let d = eachInto(f.data, f.runId, { item: "area", items: ["A", "B", "C"], steps: ["One?", "Two?"] }, env).data;
    for (const t of ["a1", "a2", "b1", "b2", "c1"]) d = answer(d, f.runId, t, env);
    return { d, runId: f.runId };
  }
  const texts = (d, runId) => writeView(d, runId).sections.map((s) => s.answers.map((a) => a.text));

  it("opens its first step, and every answer stays where it was written", () => {
    const env = counterEnv();
    const { d, runId } = written(env);
    const r = backToSection(d, runId, 0, env);
    expect(r.ok, r.reason).toBe(true);
    expect(writeView(r.data, runId).at).toEqual({ section: 0, step: 0 });
    expect(texts(r.data, runId)).toEqual([["a1", "a2"], ["b1", "b2"], ["c1", ""]]);
  });

  it("going on again from there loses nothing", () => {
    const env = counterEnv();
    const { d, runId } = written(env);
    let x = backToSection(d, runId, 1, env).data;
    for (let i = 0; i < 2; i++) x = runVerb(x, { kind: "next", runId }, env()).data;
    expect(writeView(x, runId).at).toEqual({ section: 2, step: 0 });
    expect(texts(x, runId)).toEqual([["a1", "a2"], ["b1", "b2"], ["c1", ""]]);
  });

  it("refuses an item not yet reached, and one that is not there; the item it is on goes to its first step, then no change", () => {
    const env = counterEnv();
    const { d, runId } = written(env);
    const here = backToSection(d, runId, 2, env);
    expect(writeView(here.data, runId).at).toEqual({ section: 2, step: 0 });
    expect(backToSection(here.data, runId, 2, env)).toMatchObject({ ok: true, data: here.data });
    expect(backToSection(d, runId, 3, env)).toMatchObject({ ok: false, reason: "cannot" });
    expect(backToSection(d, "nope", 0, env)).toMatchObject({ ok: false, reason: "gone" });
  });
});

describe("the text it gives back (write's reply)", () => {
  it("each item a heading; with several steps, each prompt above its answer; only what was written", () => {
    const env = counterEnv();
    const f = focus(env);
    let d = eachInto(f.data, f.runId, { item: "area", items: ["Health", "Work", "Money"], steps: ["Rate it.", "Why?"] }, env).data;
    for (const t of ["6", "Sleep.", "4"]) d = answer(d, f.runId, t, env);
    expect(writeText(writeView(d, f.runId))).toBe(["# Health", "Rate it.\n6", "Why?\nSleep.", "# Work", "Rate it.\n4"].join("\n\n"));
  });

  it("with one step, the answer stands under its heading alone", () => {
    const env = counterEnv();
    const f = focus(env);
    let d = eachInto(f.data, f.runId, { item: "area", items: ["Health", "Work"], steps: ["Rate it and say why."] }, env).data;
    for (const t of ["6, sleep is short.", "4, it's gone stale."]) d = answer(d, f.runId, t, env);
    expect(writeText(writeView(d, f.runId))).toBe("# Health\n\n6, sleep is short.\n\n# Work\n\n4, it's gone stale.");
  });

  it("nothing written: no text", () => {
    const env = counterEnv();
    const f = focus(env);
    const d = eachInto(f.data, f.runId, { item: "area", items: AREAS, steps: STEPS }, env).data;
    expect(writeText(writeView(d, f.runId))).toBe("");
    expect(writeText(undefined)).toBe("");
  });
});

describe("kept as a routine, and used again", () => {
  it("Keep as a routine: a named routine of the same steps for each, which starts as a writing run", () => {
    const env = counterEnv();
    const r = eachRoutine(emptyData(), { words: "Taking stock", item: "area", items: ["Health", "Work"], steps: ["Rate it.", "Why?"] }, env);
    expect(r.ok, r.reason).toBe(true);
    const routine = readRoutine(r.data, r.routineId);
    expect(routine).toMatchObject({ words: "Taking stock", named: true });
    const started = runVerb(r.data, { kind: "start", routineId: r.routineId }, env());
    expect(started.ok, started.reason).toBe(true);
    const v = writeView(started.data, started.runId);
    expect(v.sections.map((s) => s.text)).toEqual(["Health", "Work"]);
    expect(v.sections[0].answers.map((a) => a.prompt)).toEqual(["Rate it.", "Why?"]);
    expect(v.at).toEqual({ section: 0, step: 0 });
  });

  it("a name already taken gets a number; nothing to keep is refused", () => {
    const env = counterEnv();
    const once = eachRoutine(emptyData(), { words: "Taking stock", item: "area", items: ["Health"], steps: ["How?"] }, env);
    const twice = eachRoutine(once.data, { words: "Taking stock", item: "area", items: ["Health"], steps: ["How?"] }, env);
    expect(readRoutine(twice.data, twice.routineId).words).toBe("Taking stock (2)");
    expect(eachRoutine(emptyData(), { words: "x", item: "area", items: [], steps: ["How?"] }, env)).toMatchObject({ ok: false, reason: "empty" });
    expect(eachRoutine(emptyData(), { words: " ", item: "area", items: ["A"], steps: ["How?"] }, env)).toMatchObject({ ok: false, reason: "empty" });
  });

  it("Use a saved routine: one kept this way fills what each is called, the items and the steps; any other, its plain steps", () => {
    const env = counterEnv();
    const kept = eachRoutine(emptyData(), { words: "Taking stock", item: "area", items: ["Health", "Work"], steps: ["Rate it.", "Why?"] }, env);
    expect(eachSetupOf(kept.data, kept.routineId)).toEqual({ item: "area", items: ["Health", "Work"], steps: ["Rate it.", "Why?"] });
    const made = runVerb(kept.data, { kind: "new", words: "Review a week" }, env());
    let d = made.data;
    for (const text of ["What went well?", "What didn't?"]) d = editRoutine(d, made.routineId, { kind: "addStep", text }, env()).data;
    d = editRoutine(d, made.routineId, { kind: "addWait", wait: "the weekend" }, env()).data;
    expect(eachSetupOf(d, made.routineId)).toEqual({ item: "", items: [], steps: ["What went well?", "What didn't?"] });
    expect(eachSetupOf(d, "nope")).toBeNull();
  });
});
