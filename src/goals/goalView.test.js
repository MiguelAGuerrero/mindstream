// What the Goals page shows of a goal's run (Goals slices 5 and 6; docs/goals-design.md §14): one step in plain words,
// what it starts from and ends with, where you are, and the plan — none of the routine's notation.
import { describe, expect, it } from "vitest";
import { copyFromLibrary } from "../engine/library";
import { place, readRun, runVerb, visibleValue } from "../engine/run";
import { nameKey } from "../engine/values";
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
/** Answers the step (a list when its box is one; a decision by an option, the first unless told), or steps into a part; then on. */
function on(d, runId, answer) {
  const v = goalStep(d, runId);
  if (v.canBegin) return ok(d, { kind: "stepIn", runId }).data;
  if (v.field?.options) d = ok(d, { kind: "value", runId, name: v.field.name, text: v.field.options.includes(answer) ? answer : v.field.options[0], item: v.step.itemId }).data;
  else if (v.field && answer !== undefined) {
    const items = Array.isArray(answer) ? answer : [answer];
    if (items.length) d = ok(d, { kind: "value", runId, name: v.field.name, text: items.join("\n"), items, item: v.step.itemId }).data;
  }
  return ok(d, { kind: "next", runId }).data;
}
const visibleDraft = (d, runId) => visibleValue(d, readRun(d, runId), nameKey("draft"), place(d, readRun(d, runId)).frames)?.items?.join() ?? "";
const shownOf = (v) => [v.step.text, ...v.startsFrom, ...v.endsWith, v.field?.label ?? "", ...v.path, v.partAbout ?? ""];

describe("one step, in plain words", () => {
  it("the first step asks the aim, and says it ends with it", () => {
    const { d, runId } = started();
    const v = goalStep(d, runId);
    expect(v.step).toMatchObject({ kind: "step", text: "Name the thing to end up with" });
    expect(v.field).toMatchObject({ name: "aim", label: "My aim", list: false });
    expect(v.endsWith).toEqual(["my aim"]);
    expect(v.startsFrom).toEqual([]);
    expect(v.path).toEqual(["Make something"]);
  });

  it("a way of working is a part to begin, with what it is for", () => {
    let { d, runId } = started();
    d = on(d, runId, "a two-minute song");
    const v = goalStep(d, runId);
    expect(v.step).toMatchObject({ kind: "part", text: "Shape it", about: "Who it’s for, what “done enough” means, what to borrow, my limits, and the big parts." });
    expect(v.startsFrom).toEqual(["my aim"]);
    expect(v.endsWith).toEqual(["my outline", "who it’s for", "what “done enough” means", "my limits"]);
    expect(v.canBegin).toBe(true);
  });

  // Revision 79: one operation a step, each on its own screen: no form, no hint.
  it("inside it, one operation, one box, with what it reads filled in", () => {
    let { d, runId } = started();
    d = on(d, runId, "a two-minute song");
    d = on(d, runId);
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("Name who “a two-minute song” is for");
    expect(v.step.hint).toBeUndefined();
    expect(v.form).toBeUndefined();
    expect(v.partAbout).toMatch(/^Who it’s for, what “done enough” means/);
    expect(v.field).toMatchObject({ name: "audience", label: "Who it’s for", list: false });
    expect(v.field.options).toBeUndefined();
    expect(v.path).toEqual(["Make something", "Shape it"]);
    for (const t of shownOf(v)) expect(t).not.toMatch(/[{}]|·/);
  });

  it("a list is read back as its lines, and shown as a list under a later step, not inside the sentence", () => {
    let { d, runId } = started();
    d = on(d, runId, "a two-minute song");
    d = on(d, runId);
    d = on(d, runId, "my sister");
    d = on(d, runId, "she hums it");
    const at = goalStep(d, runId).step.itemId;
    d = on(d, runId, ["a lullaby", "her wedding song"]);
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("Say what each of my examples has that is worth borrowing");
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
    const answers = { aim: "a song", audience: "my sister", example: ["a lullaby"], outline: ["verse", "chorus"], "criterion · limit": "two evenings", "criterion · done": "it plays", "doubt · early": ["verse 2"], "next step": "hum it through", draft: "voice memo 1", strength: ["the chorus"], "counterpoint · big": ["the intro drags", "verse 2"] };
    const waits = [];
    for (let g = 0; g < 60; g++) {
      const v = goalStep(d, runId);
      if (v.path.includes("Fix a part")) return { d, runId, waits };
      if (v.step.kind === "wait") waits.push(v.step.text);
      d = on(d, runId, v.field ? (answers[v.field.name] ?? `some ${v.field.name}`) : undefined);
    }
    throw new Error("never reached a fix");
  }

  it("a step that needs the world is a wait, in plain words", () => {
    const { waits } = toFirstFix();
    expect(waits).toEqual(["Make the rough version: “hum it through”. Gaps and stand-ins are fine.", "Leave “voice memo 1” for a night."]);
  });

  // Revision 79: a decision is chosen, not typed; where its options are ways of working, the next row is the one chosen.
  it("inside a fix, what was passed in reads as what it is (“this problem”), and the fix opens on a decision between two ways of working", () => {
    let { d, runId } = toFirstFix();
    const v = goalStep(d, runId);
    expect(v.step.text).toBe("Decide whether “the intro drags” can be fixed in “voice memo 1” in one sitting");
    expect(v.startsFrom).toEqual(["this problem", "the latest draft"]);
    expect(v.field).toMatchObject({ label: "How to fix it", list: false, options: ["Fix it in one sitting", "Split it into smaller fixes"] });
    expect(v.partAbout).toBe("One problem fixed: in one sitting, or split into smaller fixes first.");
    d = on(d, runId, "Split it into smaller fixes");
    const part = goalStep(d, runId);
    expect(part.step).toMatchObject({ kind: "part", text: "Split it into smaller fixes", about: "The smaller fixes it splits into, each made from the draft the one before left." });
    expect(part.canBegin).toBe(true);
    expect(part.startsFrom).toEqual(["this problem", "the latest draft", "what’s working"]);
    expect(part.endsWith).toEqual(["the latest draft", "the small things"]);
    for (const t of [...shownOf(v), ...shownOf(part), ...v.field.options]) expect(t).not.toMatch(/[{}]|·/);
  });

  it("a decision that is passed on offers its options as words", () => {
    let { d, runId } = started("way-other-side");
    for (const a of ["some rival", "some case", "some of it"]) d = on(d, runId, a);
    const v = goalStep(d, runId);
    expect(v.field.options).toEqual(["It holds", "It needs narrowing", "It falls"]);
    d = on(d, runId, "It needs narrowing");
    expect(goalStep(d, runId).step.text).toMatch(/to say that: “It needs narrowing”$/);
  });

  // Review gap 6 (reports/goals-implementation-review.md): which one of how many, and where the run is in the plan.
  it("says which problem of how many it is on, and marks where the goal is in its plan", () => {
    const { d, runId } = toFirstFix();
    const v = goalStep(d, runId);
    expect(v.crumbs).toEqual([{ text: "Make something" }, { text: "Fix the big problems" }, { text: "“the intro drags”", n: 1, of: 2 }, { text: "Fix a part" }]);
    expect(v.key).toBe(`Make something › Fix the big problems › “the intro drags” › Fix a part|${v.step.itemId}`);
    const plan = goalPlan(d, place(d, readRun(d, runId)).frames[0].seq, runId);
    expect(plan.filter((r) => r.here).map((r) => r.text)).toEqual(["Fix the big problems, or Keep the draft as it stands"]);
    expect(plan[0].done).toBe(true);
    expect(plan.at(-1).done).toBeFalsy();
  });

  // Review gap 8: a fix split into smaller fixes works on the latest draft, one level down, and passes it on.
  it("a smaller fix of a fix starts from the latest draft, and the next from what it left", () => {
    let { d, runId } = toFirstFix();
    d = on(d, runId, "Split it into smaller fixes");
    d = on(d, runId);
    d = on(d, runId, ["a shorter intro", "start on the hook"]);
    const draftSteps = [];
    const drafts = ["memo 2", "memo 3"];
    for (let g = 0; g < 80 && draftSteps.length < 2; g++) {
      const v = goalStep(d, runId);
      if (v.field?.name === "draft" && !v.canBegin) {
        draftSteps.push({ path: v.path, was: visibleDraft(d, runId) });
        d = on(d, runId, drafts[draftSteps.length - 1]);
      } else d = on(d, runId, v.field ? (v.field.list ? ["one thing"] : `some ${v.field.name}`) : undefined);
    }
    expect(draftSteps.map((s) => s.path.filter((p) => p.startsWith("“")))).toEqual([["“the intro drags”", "“a shorter intro”"], ["“the intro drags”", "“start on the hook”"]]);
    expect(draftSteps.map((s) => s.was)).toEqual(["voice memo 1", "memo 2"]);
    // The second big problem starts from what the first one's smaller fixes left.
    for (let g = 0; g < 20 && !goalStep(d, runId).path.includes("“verse 2”"); g++) d = on(d, runId, "x");
    expect(visibleDraft(d, runId)).toBe("memo 3");
  });
});

describe("the plan, in plain words", () => {
  it("lists what the goal will do, each way of working with what it is for, and never a brace", () => {
    const { d, routineId } = started();
    const plan = goalPlan(d, routineId);
    expect(plan.map((p) => p.text)).toEqual([
      "Name the thing to end up with",
      "Shape it",
      "Suppose my aim is finished and it failed. List the reasons, going through my outline part by part",
      "Get a rough one out",
      "Look at it fresh",
      "Decide whether any of the big problems has to be fixed before the latest draft can meet what “done enough” means",
      "Fix the big problems, or Keep the draft as it stands",
      "Decide whether the latest draft is still the thing aimed at: my aim",
      "Given whether the aim stands, state the aim that the latest draft serves now",
      "Call it done",
    ]);
    expect(plan[6]).toMatchObject({ kind: "part" });
    expect(plan[1].about).toMatch(/^Who it’s for, what “done enough” means/);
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
