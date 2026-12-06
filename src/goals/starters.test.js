// Goals slice 4 (roadmap Revision 58): the starters ship — the three skeletons, their short recursions and the ways of
// working (docs/goals-starter-library.md §5, §6), in the engine's shipped library, copied into the person's own on use.
import { describe, expect, it } from "vitest";
import { copyFromLibrary, library } from "../engine/library";
import { callIO, editRoutine, heldBy, isRef, outOf, place, readRoutine, readRun, routesOf, runVerb, slotOf, visibleValue } from "../engine/run";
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

  // Revision 79: what passes between routines is typed (a signature, a list gone through, a value bound at a call), so
  // values match by name. A step's own answer, read only by the steps after it, is named in plain words.
  it("every name that passes between routines is from the vocabulary of types", () => {
    for (const id of Object.keys(lib.data.routines)) {
      const s = readRoutine(lib.data, id);
      const names = [...(s.sig ? [...s.sig.takes, ...s.sig.gives] : []), ...(s.each ? [s.each.item, s.each.list, ...(s.each.carry ?? [])] : [])];
      for (const i of s.items) for (const b of i.with ?? []) names.push(b.input, ...(b.name ? [b.name] : []));
      for (const name of names) expect(readTyped(name).known, `${s.words}: {${name}}`).toBe(true);
    }
  });

  it("a step's own name is plain words, read by a step after it in the same routine", () => {
    for (const d of lib.defs) {
      const s = readRoutine(lib.data, d.id);
      const gives = new Set(s.sig.gives.map(nameKey));
      s.items.forEach((i, at) => {
        const out = outOf(i);
        if (!out || readTyped(out).known) return;
        expect(out, `${s.words}: {${out}}`).not.toMatch(/[·,.:]/);
        expect(gives.has(nameKey(out)), `${s.words} gives {${out}}`).toBe(false);
        const after = s.items.slice(at + 1).flatMap((x) => namesIn(x.text ?? x.wait ?? "").map((n) => nameKey(n.name)));
        expect(after, `${s.words}: {${out}} is read by nothing after it`).toContain(nameKey(out));
      });
    }
  });

  it("speaks plainly: no word of the machinery in any step", () => {
    const jargon = /\b(routine|slot|signature|carry|carries|for each|input|output|recurs\w*|iterat\w*|prototype|critique|steelman|premortem|hypothes\w*)\b/i;
    for (const id of Object.keys(lib.data.routines)) for (const i of readRoutine(lib.data, id).items) if (!isRef(i)) expect((i.text ?? i.wait).replace(/\{[^}]*\}/g, ""), readRoutine(lib.data, id).words).not.toMatch(jargon);
  });

  // Roadmap Revision 79 (Miguel, 2026-12-04): a step is an explicit operation on what it takes, not a sentence to
  // finish. No first person, no question, no hint, no form, nothing optional.
  it("every step is an operation: a verb first, no first person, no question, no hint, and nothing left to finish", () => {
    const unquoted = (s) => String(s ?? "").replace(/“[^”]*”/g, "");
    const you = /\byou(r|rs|rself|’\w+|'\w+)?\b/i;
    const me = /\b(I|I’m|I’d|I’ve|I’ll|my|me|mine)\b/;
    const verbs = /^(Name|List|Say|State|Restate|Rewrite|Write|Narrow|Suppose|Decide|Given|Copy|Turn|Fix|Keep|Strike|Make|Order|Give|Describe|Extend|Set|Lay out|Cut|Add|Pick out|Check|Recount|Mark|Read|Ask|Count|Run|Find out|Leave|Share)\b/;
    let steps = 0;
    for (const id of Object.keys(lib.data.routines)) {
      const s = readRoutine(lib.data, id);
      expect(unquoted(s.words), "a name").not.toMatch(you);
      for (const i of s.items) {
        if (isRef(i) || slotOf(i)) continue;
        const words = i.text ?? i.wait;
        const where = `${s.words}: “${words}”`;
        steps++;
        expect(unquoted(words), where).not.toMatch(you);
        expect(unquoted(words).replace(/\{[^}]*\}/g, ""), where).not.toMatch(me);
        expect(words, where).toMatch(verbs);
        expect(words.trim(), where).not.toMatch(/[?…]$/);
        expect(words, where).not.toMatch(/\bone per line\b|\bempty if\b/i);
        expect(i.hint, `${where} (hint)`).toBeUndefined();
        expect(i.form, `${where} (form)`).toBeUndefined();
        // A wait is done away from the app and gives nothing; every other step gives its answer a name.
        if (i.wait !== undefined) expect(words.trim(), where).toMatch(/\.$/);
        else expect(outOf(i), `${where} gives nothing`).toBeTruthy();
        // A decision is chosen from what it says, never typed.
        if (/^Decide /.test(words)) expect(i.options?.length, where).toBeGreaterThan(1);
        else expect(i.expects, where).toBeUndefined();
      }
    }
    expect(steps).toBeGreaterThan(150);
  });

  // Revision 79: "an option shouldn't lead to nothing". A decision either passes its answer on to a step after it, or
  // each of its options is a routine and the row after it runs the one chosen; every such routine gives the same thing.
  it("no decision leads to nothing: its answer is read after it, or each option is a routine giving the same thing", () => {
    let routed = 0;
    for (const id of Object.keys(lib.data.routines)) {
      const s = readRoutine(lib.data, id);
      s.items.forEach((i, at) => {
        if (i.expects !== "decide") return;
        const where = `${s.words}: “${i.text}”`;
        const r = routesOf(i);
        const next = s.items[at + 1];
        if (!r) {
          expect(i.routes, where).toBeUndefined();
          const after = s.items.slice(at + 1).flatMap((x) => namesIn(x.text ?? x.wait ?? "").map((n) => nameKey(n.name)));
          expect(after, where).toContain(nameKey(outOf(i)));
          return;
        }
        routed++;
        expect(slotOf(next), `${where}: the row after it runs the routine chosen`).toBe(outOf(i));
        const sigs = r.routes.map((x) => readRoutine(lib.data, x)?.sig);
        expect(r.options, where).toEqual(r.routes.map((x) => readRoutine(lib.data, x)?.words));
        for (const g of sigs) expect(g?.gives[0], where).toBe(sigs[0].gives[0]);
        // What the routine it is in goes on with is that shared output.
        const later = [...s.sig.gives, ...s.items.slice(at + 2).flatMap((x) => (isRef(x) ? callIO(lib.data, x.ref).asks : namesIn(x.text ?? x.wait ?? "").map((n) => n.name)))].map(nameKey);
        expect(later, where).toContain(nameKey(sigs[0].gives[0]));
      });
    }
    // Six in the skeletons' parts (Revision 79); four in the general routine and its ways (decision 11: how big, and the
    // three in Make it, Find it out and Decide it; Revision 95: going deeper and what next became the improvement step).
    expect(routed).toBe(10);
  });

  it("the three skeletons end on what they are for, and none looks back on itself before it has ended", () => {
    const last = (id) => readRoutine(lib.data, readRoutine(lib.data, id).items.at(-1).ref)?.words;
    expect(SKELETONS.map((s) => last(s.id))).toEqual(["Call it done", "Write it up", "Choose"]);
    for (const s of SKELETONS) expect(readRoutine(lib.data, s.id).sig.gives.join()).not.toMatch(/method/);
  });
});

/**
 * Drives a run: gives each step that gives a value the words `answer(name)` returns (a list for a list), chooses an
 * option at each decision, steps into every call and every routine a decision chose, and stops on the step `stopAt` of the top routine. A guard stops a run that never gets there.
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
    const held = heldBy(d, readRun(d, runId), at.frames, at.item);
    if ((isRef(at.item) && readRoutine(d, at.item.ref)?.named) || (held && "routine" in held)) ok({ kind: "stepIn", runId });
    else {
      if (slotOf(at.item)) throw new Error(`nothing was chosen for “${slotOf(at.item)}”`);
      const out = outOf(at.item);
      if (at.item.expects === "decide") {
        // A decision: one of its options, by its words (the first unless `answer` names another).
        const said = answer(out, d, at.item.options);
        ok({ kind: "value", runId, name: out, text: at.item.options.includes(said) ? said : at.item.options[0], item: at.item.id });
      } else if (out) {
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
    // The rough draft, then one fix per big problem, each from the one before, then the fixed draft stated to share.
    expect(seenDraft).toEqual(["", "draft 1", "draft 2", "draft 3"]);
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
