// What the Goals page shows of a goal's run (Goals slices 5 and 6; docs/goals-design.md §14): one step in plain words,
// what it starts from and ends with, where you are, and the plan — none of the routine's notation.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { place, readRun, runVerb } from "../engine/run";
import { emptyData } from "../engine/types";
import { goalPlan, goalStep, withoutTitle } from "./goalView";

let n = 0;
const env = () => ({ now: "2026-12-01T10:00:00.000Z", id: () => `v${++n}` });
const ok = (d, verb) => {
  const r = runVerb(d, verb, env());
  expect(r.ok, `${JSON.stringify(verb)}: ${r.reason}`).toBe(true);
  return r;
};
function started(lib = "goal-make") {
  n = 0;
  const c = copyFromLibrary(emptyData(), lib, env());
  const s = ok(c.data, { kind: "start", routineId: c.routineId });
  return { d: s.data, runId: s.runId, routineId: c.routineId };
}
/** Answers the step (a list when its box is one), or steps into a part; then on. */
function on(d, runId, answer) {
  const v = goalStep(d, runId);
  if (v.canBegin) return ok(d, { kind: "stepIn", runId }).data;
  if (v.field && answer !== undefined) {
    const items = Array.isArray(answer) ? answer : [answer];
    if (items.length) d = ok(d, { kind: "value", runId, name: v.field.name, text: items.join("\n"), items, item: v.step.itemId }).data;
  }
  return ok(d, { kind: "next", runId }).data;
}
const shownOf = (v) => [v.step.text, ...v.startsFrom, ...v.endsWith, v.field?.label ?? "", ...v.path, v.partAbout ?? ""];

describe("one step, in plain words", () => {
  it("the first step asks the aim, and says it ends with it", () => {
    const { d, runId } = started();
    const v = goalStep(d, runId);
    expect(v.step).toMatchObject({ kind: "step", text: "I want to end up with…" });
    expect(v.field).toMatchObject({ name: "aim", label: "My aim", list: false });
    expect(v.endsWith).toEqual(["my aim"]);
    expect(v.startsFrom).toEqual([]);
    expect(v.path).toEqual(["Make something"]);
  });

  it("a way of working is a part to begin, with what it is for", () => {
    let { d, runId } = started();
    d = on(d, runId, "a two-minute song");
    const v = goalStep(d, runId);
    expect(v.step).toMatchObject({ kind: "part", text: "Shape it", about: "Who it’s for, what I’m borrowing from, the big parts, my limits, and what “done enough” means." });
    expect(v.startsFrom).toEqual(["my aim"]);
    expect(v.endsWith).toEqual(["who it’s for", "my outline", "what “done enough” means", "my limits"]);
    expect(v.canBegin).toBe(true);
  });

  it("inside it, one question, one box: who it's for and the examples are two answers, shown together as one form (Revision 64)", () => {
    let { d, runId } = started();
    d = on(d, runId, "a two-minute song");
    d = on(d, runId);
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("“a two-minute song” is for…");
    expect(v.partAbout).toMatch(/^Who it’s for, what I’m borrowing from/);
    expect(v.field).toMatchObject({ name: "audience", label: "Who it’s for", list: false });
    expect(v.form.map((f) => [f.name, f.label, f.list, f.hint, !!f.here])).toEqual([
      ["audience", "“a two-minute song” is for…", false, "", true],
      ["example", "Things I’ve seen, heard or used that have something I want", true, "Two or three, with what it is about each.", false],
    ]);
    expect(v.path).toEqual(["Make something", "Shape it"]);
    for (const t of [...shownOf(v), ...v.form.flatMap((f) => [f.label, f.hint])]) expect(t).not.toMatch(/[{}]|·/);
  });

  it("a list is read back as its lines, and shown as a list under a later question, not inside the sentence", () => {
    let { d, runId } = started();
    d = on(d, runId, "a two-minute song");
    d = on(d, runId);
    d = on(d, runId, "my sister");
    const at = goalStep(d, runId).step.itemId;
    d = on(d, runId, ["a lullaby", "her wedding song"]);
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("With my examples in mind, the big parts are, in order…");
    expect(v.step.hint).toBe("Three to five. It’s a guess I can change.");
    expect(v.lists).toEqual([{ name: "example", label: "My examples", items: ["a lullaby", "her wedding song"] }]);
    d = ok(d, { kind: "back", runId }).data;
    const back = goalStep(d, runId);
    expect(back.step.itemId).toBe(at);
    expect(back.field.items).toEqual(["a lullaby", "her wedding song"]);
  });

  it("is null for a run that is not there", () => {
    expect(goalStep(emptyData(), "nope")).toBeNull();
  });
});

describe("waiting, and labels inside a fix", () => {
  /** Make something up to its first fix: the rough go made, looked at fresh, two big problems. */
  function toFirstFix() {
    let { d, runId } = started();
    const answers = { aim: "a song", audience: "my sister", example: ["a lullaby"], outline: ["verse", "chorus"], "criterion · limit": "two evenings", "criterion · done": "it plays", "doubt · early": ["verse 2"], "next step": "hum it through", draft: "voice memo 1", strength: ["the chorus"], "counterpoint · big": ["the intro drags", "verse 2"], "counterpoint · small": [] };
    const waits = [];
    for (let g = 0; g < 60; g++) {
      const v = goalStep(d, runId);
      if (v.path.includes("Fix a part")) return { d, runId, waits };
      if (v.step.kind === "wait") waits.push(v.step.text);
      d = on(d, runId, v.field ? answers[v.field.name] : undefined);
    }
    throw new Error("never reached a fix");
  }

  it("a step that needs the world is a wait, in plain words", () => {
    const { waits } = toFirstFix();
    expect(waits).toEqual(["I’m on my first go: “hum it through”. Rough is the point: gaps and stand-ins are fine.", "I’m leaving “voice memo 1” for a night, to come back to it like a stranger."]);
  });

  it("inside a fix, what was passed in reads as what it is (“this problem”), not the routine's own name for it", () => {
    const { d, runId } = toFirstFix();
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("To fix “the intro drags”, the smaller fixes I’d make first");
    expect(v.step.hint).toBe("Empty if one sitting will do.");
    expect(v.startsFrom).toEqual(["this problem"]);
    expect(v.field).toMatchObject({ label: "The smaller fixes", list: true });
    expect(v.partAbout).toBe("One problem fixed; a big one split into smaller fixes first.");
  });

  // Review gap 6 (reports/goals-implementation-review.md): which one of how many, and where the run is in the plan.
  it("says which problem of how many it is on, and marks where the goal is in its plan", () => {
    const { d, runId } = toFirstFix();
    const v = goalStep(d, runId);
    expect(v.crumbs).toEqual([{ text: "Make something" }, { text: "“the intro drags”", n: 1, of: 2 }, { text: "Fix a part" }]);
    expect(v.key).toBe(`Make something › “the intro drags” › Fix a part|${v.step.itemId}`);
    const plan = goalPlan(d, place(d, readRun(d, runId)).frames[0].seq, runId);
    expect(plan.filter((r) => r.here).map((r) => r.text)).toEqual(["For each of the big problems: Fix a part"]);
    expect(plan[0].done).toBe(true);
    expect(plan.at(-1).done).toBeFalsy();
  });

  // Review gap 8: a fix split into smaller fixes works on the latest draft, one level down, and passes it on.
  it("a smaller fix of a fix starts from the latest draft, and the next from what it left", () => {
    let { d, runId } = toFirstFix();
    d = on(d, runId, ["a shorter intro", "start on the hook"]);
    const draftSteps = [];
    const drafts = ["memo 2", "memo 3", "memo 4"];
    for (let g = 0; g < 80 && draftSteps.length < 3; g++) {
      const v = goalStep(d, runId);
      if (v.field?.name === "draft" && !v.canBegin) {
        draftSteps.push({ path: v.path, text: v.step.text, was: v.field.text });
        d = on(d, runId, drafts[draftSteps.length - 1]);
      } else d = on(d, runId, v.field ? (v.field.list ? [] : `some ${v.field.name}`) : undefined);
    }
    expect(draftSteps.map((s) => s.path.filter((p) => p.startsWith("“")))).toEqual([["“the intro drags”", "“a shorter intro”"], ["“the intro drags”", "“start on the hook”"], ["“the intro drags”"]]);
    expect(draftSteps.map((s) => s.was)).toEqual(["voice memo 1", "memo 2", "memo 3"]);
  });
});

describe("the plan, in plain words", () => {
  it("lists what the goal will do, each way of working with what it is for, and never a brace", () => {
    const { d, routineId } = started();
    const plan = goalPlan(d, routineId);
    expect(plan.map((p) => p.text)).toEqual([
      "I want to end up with…",
      "Shape it",
      "It’s later. My aim is finished and it didn’t work out, because…",
      "Get a rough one out",
      "Look at it fresh",
      "For each of the big problems: Fix a part",
      "What I’d rather make now is…",
      "Call it done",
      "What I’d change",
    ]);
    expect(plan[1].about).toMatch(/^Who it’s for, what I’m borrowing from/);
    for (const p of plan) for (const t of [p.text, p.about ?? ""]) expect(t).not.toMatch(/[{}]|·/);
  });
});

// A step that opens by naming what it is about says it once: under a title of those same words, the naming goes
// (Miguel, 2026-12-03: the screen said the aim three times).
describe("a step's words under a title of the same words", () => {
  it("“About “X”, I wonder…” under the title X is “I wonder…”", () => {
    expect(withoutTitle("About “Things I want”, I wonder…", "Things I want")).toBe("I wonder…");
  });
  it("kept when the step is about something else, or has no such opening", () => {
    expect(withoutTitle("About “Other”, I wonder…", "Things I want")).toBe("About “Other”, I wonder…");
    expect(withoutTitle("What I’m really deciding is…", "Things I want")).toBe("What I’m really deciding is…");
  });
  it("“X” is for… under the title X is “It’s for…”", () => {
    expect(withoutTitle("“A song for my sister” is for…", "A song for my sister")).toBe("It’s for…");
    expect(withoutTitle("“A song” is for…", "A poem")).toBe("“A song” is for…");
  });
  it("the same words, whatever their trailing dots or spaces", () => {
    expect(withoutTitle("About “Things I want…”, I wonder…", " Things I want ")).toBe("I wonder…");
  });
});
