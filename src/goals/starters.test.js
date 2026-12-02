// Goals slice 4 (roadmap Revision 58): the starters ship — the three skeletons, their short recursions and the ways of
// working (docs/goals-starter-library.md §5, §6), in the engine's shipped library, copied into the person's own on use.
import { describe, expect, it } from "vitest";
import { copyFromLibrary, library } from "../engine/library";
import { editRoutine, isRef, outOf, place, readRoutine, readRun, runVerb, visibleValue } from "../engine/run";
import { emptyData } from "../engine/types";
import { nameKey, namesIn } from "../engine/values";
import { routineEditor } from "../runbook/routineViews";
import { readTyped } from "./vocabulary";
import { IN_THE_WAY, SKELETONS, skeletonFor } from "./starters";

let n = 0;
const env = () => ({ now: "2026-12-01T10:00:00.000Z", id: () => `s${++n}` });
const lib = library();
const named = (d) => Object.keys(d.routines).filter((id) => readRoutine(d, id)?.named);
const copied = (defId) => {
  const r = copyFromLibrary(emptyData(), defId, env());
  expect(r.ok, `${defId}: ${r.reason}`).toBe(true);
  return r;
};

describe("what ships", () => {
  it("the three skeletons, under the names the design gives them", () => {
    expect(SKELETONS.map((s) => [s.kind, readRoutine(lib.data, s.id)?.words])).toEqual([
      ["make", "Make something"],
      ["find", "Find something out"],
      ["decide", "Decide something"],
    ]);
  });

  it("every routine copies into an empty library, with what it calls", () => {
    for (const d of lib.defs) copied(d.id);
  });

  it("every routine says what it takes and gives, and nothing it gives goes unread", () => {
    for (const d of lib.defs) {
      const { data } = copied(d.id);
      for (const id of named(data)) {
        const s = readRoutine(data, id);
        expect(s.sig, `${s.words} has no signature`).toBeTruthy();
        expect(routineEditor(data, id).unread, `${s.words}`).toEqual([]);
      }
    }
  });

  it("every name is from the vocabulary of types", () => {
    for (const id of Object.keys(lib.data.routines)) {
      const s = readRoutine(lib.data, id);
      const names = [...(s.sig ? [...s.sig.takes, ...s.sig.gives] : []), ...(s.each ? [s.each.item, s.each.list, ...(s.each.carry ?? [])] : [])];
      for (const i of s.items) {
        if (outOf(i)) names.push(outOf(i));
        if (!isRef(i)) names.push(...namesIn(i.text ?? i.wait ?? "").map((x) => x.name));
        for (const b of i.with ?? []) names.push(b.input, ...(b.name ? [b.name] : []));
      }
      for (const name of names) expect(readTyped(name).known, `${s.words}: {${name}}`).toBe(true);
    }
  });

  it("speaks plainly: no word of the machinery in any step", () => {
    const jargon = /\b(routine|slot|signature|carry|carries|for each|input|output|recurs\w*|iterat\w*|prototype|critique|steelman|premortem|hypothes\w*)\b/i;
    for (const id of Object.keys(lib.data.routines)) for (const i of readRoutine(lib.data, id).items) if (!isRef(i)) expect((i.text ?? i.wait).replace(/\{[^}]*\}/g, ""), readRoutine(lib.data, id).words).not.toMatch(jargon);
  });

  // Roadmap Revision 74 (reports/goals-first-person-design.md §2.5): a step is the person's own sentence to finish.
  // "You" may stand only inside quotation marks, where the person is speaking to someone else.
  it("speaks in the first person: no “you” outside quotation marks, no question, and a one-answer step is a sentence to finish", () => {
    const unquoted = (s) => String(s ?? "").replace(/“[^”]*”/g, "");
    const you = /\byou(r|rs|rself|’\w+|'\w+)?\b/i;
    for (const d of lib.defs) expect(unquoted(d.for), `${d.name}: what it is for`).not.toMatch(you);
    let steps = 0;
    for (const id of Object.keys(lib.data.routines)) {
      const s = readRoutine(lib.data, id);
      expect(unquoted(s.words), "a name").not.toMatch(you);
      for (const i of s.items) {
        if (isRef(i)) continue;
        const words = i.text ?? i.wait;
        const where = `${s.words}: “${words}”`;
        steps++;
        expect(unquoted(words), where).not.toMatch(you);
        expect(unquoted(i.hint), `${where} (hint)`).not.toMatch(you);
        expect(words.trim(), where).not.toMatch(/\?$/);
        expect(words, where).not.toMatch(/\bone per line\b/i);
        // One answer (not a list, not a wait): the start of a sentence, which the box finishes.
        if (i.wait === undefined && outOf(i) && !i.list) expect(words.trim(), where).toMatch(/…$/);
        // A wait is what the person is doing, away from the app.
        if (i.wait !== undefined) expect(words, where).toMatch(/^I’m /);
      }
    }
    expect(steps).toBeGreaterThan(80);
  });
});

/**
 * Drives a run: gives each step that gives a value the words `answer(name)` returns (a list for a list), steps into
 * every call, and stops on the step `stopAt` of the top routine. A guard stops a run that never gets there.
 */
function drive(d, runId, answer, stopAt) {
  for (let guard = 0; guard < 400; guard++) {
    const at = place(d, readRun(d, runId));
    if (!at?.item) throw new Error("the run ended before it got there");
    if (at.frames.length === 1 && at.item.id === stopAt) return d;
    const ok = (verb) => {
      const r = runVerb(d, verb, env());
      if (!r.ok) throw new Error(`${JSON.stringify(verb)} refused (${r.reason}) at “${at.item.text ?? at.item.ref}”`);
      d = r.data;
    };
    if (isRef(at.item) && readRoutine(d, at.item.ref)?.named) ok({ kind: "stepIn", runId });
    else {
      const out = outOf(at.item);
      if (out) {
        const a = answer(out, d);
        const items = Array.isArray(a) ? a : [a];
        if (items.length) ok({ kind: "value", runId, name: out, text: items.join("\n"), items, item: at.item.id });
      }
      ok({ kind: "next", runId });
    }
  }
  throw new Error("the run went on too long");
}

describe("a goal made with Make something, run through", () => {
  it("each fix starts from the latest draft, and the goal gets back the finished piece and nothing of the making", () => {
    n = 0;
    const make = SKELETONS.find((s) => s.kind === "make");
    let { data, routineId } = copied(make.id);
    // A goal: its aim, Make something run on it, then a step that reads what came back.
    const top = runVerb(data, { kind: "new", words: "A song for my sister" }, env());
    data = top.data;
    const goal = top.routineId;
    data = editRoutine(data, goal, { kind: "addStep", text: "What are you making? >aim" }, env()).data;
    data = editRoutine(data, goal, { kind: "addCall", routine: routineId }, env()).data;
    data = editRoutine(data, goal, { kind: "addStep", text: "Share {piece}" }, env()).data;
    const share = readRoutine(data, goal).items.at(-1).id;
    const s = runVerb(data, { kind: "start", routineId: goal }, env());
    let drafts = 0;
    const answers = {
      aim: "a two-minute song",
      "counterpoint · big": ["the intro drags", "the ending stops dead"],
      "counterpoint · sub": [],
      "aim · revised": [],
      draft: () => `draft ${++drafts}`,
      piece: "song v1, on the web",
    };
    const seenDraft = [];
    const answer = (name, now) => {
      const a = answers[name];
      if (name === "draft") {
        // What the step that makes a change reads, before it gives the next one.
        seenDraft.push(visibleValue(now, readRun(now, s.runId), nameKey("draft"))?.items?.join() ?? "");
      }
      return typeof a === "function" ? a() : (a ?? `some ${name}`);
    };
    let d = s.data;
    d = drive(d, s.runId, answer, share);
    // The rough draft, then one fix per big problem, each from the one before.
    expect(seenDraft).toEqual(["", "draft 1", "draft 2"]);
    const visible = (name) => visibleValue(d, readRun(d, s.runId), nameKey(name))?.items ?? [];
    expect(visible("piece")).toEqual(["song v1, on the web"]);
    for (const inside of ["draft", "outline", "counterpoint · big", "criterion · done"]) expect(visible(inside), inside).toEqual([]);
  });
});

// Roadmap Revision 73: Start a goal asks what is in the way right now, and each answer starts one way of working.
describe("what's in the way right now", () => {
  it("has one answer for each way a goal can start, each in the person's words and none in the routine's", () => {
    expect(IN_THE_WAY.map((w) => w.kind).sort()).toEqual(SKELETONS.map((s) => s.kind).sort());
    for (const w of IN_THE_WAY) {
      expect(skeletonFor(w.kind)).toBeTruthy();
      expect(w.says).toMatch(/^I /);
      expect(`${w.says} ${w.about}`).not.toMatch(/[{}]|·|routine|skeleton/i);
    }
  });
  it("puts not knowing first: a pursuit usually meets it first", () => {
    expect(IN_THE_WAY[0].kind).toBe("find");
  });
});
