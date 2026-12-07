// The goal record (docs/goals-design.md §4.1, §10, §11): what Goals itself keeps beside the runbook's routines and runs.
// Pure reducers; the clock and ids passed in; the same object back when nothing changes.
import { describe, expect, it } from "vitest";
import {
  attachRun,
  createGoal,
  noteChange,
  finishGoal,
  goalsView,
  keptAs,
  noteStep,
  partsAt,
  partOfGoal,
  writtenSoFar,
  openLoopsForGoals,
  recordOutput,
  removeGoal,
  restoreGoal,
  setAsideGoal,
  takeUpGoal,
} from "./goalModel";

let n = 0;
let t = 0;
const env = () => ({ now: new Date(Date.UTC(2026, 11, 1, 9, 0, t++)).toISOString(), makeId: () => `g${++n}` });
const fresh = () => {
  n = 0;
  t = 0;
  return {};
};
const made = (goals = fresh(), args = { aim: "A research document on fitness advice on YouTube", kind: "find", routineId: "R" }) => createGoal(goals, args, env());

describe("a goal is made, found again, and ended", () => {
  it("is made with its aim, its kind and the routine it runs; it starts open", () => {
    const { goals, id } = made();
    expect(goals[id]).toEqual({ id, aim: "A research document on fitness advice on YouTube", kind: "find", routineId: "R", runId: null, status: "open", createdAt: goals[id].createdAt, outputs: [] });
  });

  it("refuses an empty aim or an unknown kind, giving back the same goals", () => {
    const g = fresh();
    expect(createGoal(g, { aim: "  ", kind: "make", routineId: "R" }, env()).goals).toBe(g);
    expect(createGoal(g, { aim: "A song", kind: "dance", routineId: "R" }, env()).goals).toBe(g);
  });

  it("keeps the wizard's answers, by name", () => {
    const { goals, id } = createGoal(fresh(), { aim: "A song", kind: "make", routineId: "M", answers: { "criterion · done": "it plays end to end" } }, env());
    expect(goals[id].answers).toEqual({ "criterion · done": "it plays end to end" });
  });

  it("keeps the run it is carried out in", () => {
    const { goals, id } = made();
    const g2 = attachRun(goals, { id, runId: "run1" });
    expect(g2[id].runId).toBe("run1");
    expect(attachRun(g2, { id, runId: "run1" })).toBe(g2);
  });

  it("set aside: kept, no longer open, and taken up again", () => {
    const { goals, id } = made();
    const aside = setAsideGoal(goals, { id }, env());
    expect(aside[id]).toMatchObject({ status: "aside" });
    expect(aside[id].setAsideAt).toBeTruthy();
    const back = takeUpGoal(aside, { id });
    expect(back[id].status).toBe("open");
    expect(back[id].setAsideAt).toBeUndefined();
    expect(takeUpGoal(back, { id })).toBe(back);
  });

  it("done: when its output is recorded and it is finished; a done goal is not set aside", () => {
    const { goals, id } = made();
    const done = finishGoal(goals, { id }, env());
    expect(done[id].status).toBe("done");
    expect(setAsideGoal(done, { id }, env())).toBe(done);
  });

  it("removed: never deleted, and brought back as it was", () => {
    const { goals, id } = made();
    const gone = removeGoal(goals, { id }, env());
    expect(gone[id]).toMatchObject({ status: "removed", was: "open" });
    expect(restoreGoal(gone, { id })[id]).toEqual(goals[id]);
  });
});

describe("outputs: typed words and a link, a snapshot", () => {
  it("records an output with its type, words, link, run and time", () => {
    const { goals, id } = made();
    const g2 = recordOutput(goals, { id, type: "piece", words: "Fitness advice on YouTube, v1", link: { name: "the document", where: "https://example.com/doc" }, runId: "run1" }, env());
    expect(g2[id].outputs).toEqual([{ id: "g2", type: "piece", words: "Fitness advice on YouTube, v1", link: { name: "the document", where: "https://example.com/doc" }, runId: "run1", at: g2[id].outputs[0].at }]);
  });

  it("takes a type with a qualifier from the lists; refuses a type outside the vocabulary or no words and no link", () => {
    const { goals, id } = made();
    expect(recordOutput(goals, { id, type: "question · open", words: "Do logged-out results differ?" }, env())[id].outputs[0].type).toBe("question · open");
    expect(recordOutput(goals, { id, type: "vibe", words: "x" }, env())).toBe(goals);
    expect(recordOutput(goals, { id, type: "piece", words: " " }, env())).toBe(goals);
    expect(recordOutput(goals, { id, type: "piece", link: { name: "site", where: "https://example.com" } }, env())[id].outputs).toHaveLength(1);
  });

  it("is never changed afterwards: a new version is a new output", () => {
    const { goals, id } = made();
    const g2 = recordOutput(goals, { id, type: "draft", words: "v1" }, env());
    const g3 = recordOutput(g2, { id, type: "draft", words: "v2" }, env());
    expect(g3[id].outputs.map((o) => o.words)).toEqual(["v1", "v2"]);
    expect(g3[id].outputs[0]).toBe(g2[id].outputs[0]);
  });
});

describe("changes made to how it goes", () => {
  it("are kept with the goal: the way of working, what, and why", () => {
    const { goals, id } = made();
    const g2 = noteChange(goals, { id, way: "Shape it", what: "Skip it from now on", why: "I never sketch" }, env());
    expect(g2[id].changes).toEqual([{ at: g2[id].changes[0].at, way: "Shape it", what: "Skip it from now on", why: "I never sketch" }]);
    expect(noteChange(goals, { id, what: " " }, env())).toBe(goals);
  });
});

describe("listed: Goals' page and Home's Pick up", () => {
  it("lists open goals, then set-aside ones, newest first; done and removed are not unfinished", () => {
    let g = fresh();
    const a = createGoal(g, { aim: "A song", kind: "make", routineId: "M" }, env());
    const b = createGoal(a.goals, { aim: "Switch to nursing?", kind: "decide", routineId: "D" }, env());
    const c = createGoal(b.goals, { aim: "A balcony garden", kind: "make", routineId: "M" }, env());
    g = setAsideGoal(c.goals, { id: a.id }, env());
    g = finishGoal(g, { id: b.id }, env());
    expect(goalsView(g).map((x) => [x.aim, x.status])).toEqual([["A balcony garden", "open"], ["A song", "aside"], ["Switch to nursing?", "done"]]);
    expect(openLoopsForGoals(g).map((x) => x.title)).toEqual(["A balcony garden"]);
  });

  it("each row on Home ends by Set aside from the row, with Undo (Take up)", () => {
    const { goals, id } = made();
    const [row] = openLoopsForGoals(goals);
    expect(row).toMatchObject({ tool: "goals", id: `goal:${id}`, title: "A research document on fitness advice on YouTube", where: "Goals", place: { goal: id } });
    expect(row.end).toMatchObject({ label: "Set aside", action: "setAsideGoal", args: { id }, undo: "takeUpGoal" });
    expect(row.endsAt).toBeUndefined();
  });
});

// The lifecycle manifest is checked against the store by src/lifecycle.contract.test.js (slice 5).

// Review gaps 3 and 5 (reports/goals-implementation-review.md §1.3, §1.6): what a person writes at a step is held by
// the goal, whether or not the step gives a value, and before they press Next.
describe("what is written at a step is kept with the goal", () => {
  it("keeps what was written under the step's place, with the question it answered, and replaces it when written again", () => {
    let { goals, id } = made();
    goals = noteStep(goals, { id, key: "Make something|s1", text: "every question I have", ask: "Write down every question." }, env());
    expect(goals[id].notes["Make something|s1"]).toMatchObject({ text: "every question I have", ask: "Write down every question." });
    const first = goals[id].notes["Make something|s1"].at;
    goals = noteStep(goals, { id, key: "Make something|s1", text: "every question I have, and one more", ask: "Write down every question." }, env());
    expect(goals[id].notes["Make something|s1"]).toEqual({ text: "every question I have, and one more", ask: "Write down every question.", at: first });
  });
  it("an emptied note is taken out; the same goals back when nothing changes", () => {
    let { goals, id } = made();
    expect(noteStep(goals, { id, key: "k", text: "  " }, env())).toBe(goals);
    goals = noteStep(goals, { id, key: "k", text: "kept" }, env());
    expect(noteStep(goals, { id, key: "k", text: "kept" }, env())).toBe(goals);
    goals = noteStep(goals, { id, key: "k", text: "" }, env());
    expect(goals[id].notes).toBeUndefined();
  });
  it("refuses a goal that is not there, a removed one, or no place", () => {
    let { goals, id } = made();
    expect(noteStep(goals, { id: "nope", key: "k", text: "x" }, env())).toBe(goals);
    expect(noteStep(goals, { id, key: "", text: "x" }, env())).toBe(goals);
    goals = removeGoal(goals, { id }, env());
    expect(noteStep(goals, { id, key: "k", text: "x" }, env())).toBe(goals);
  });
  it("reads back as everything written so far, in the order it was first written, each with where it was", () => {
    let { goals, id } = made();
    goals = noteStep(goals, { id, key: "Make something › Shape it|a", text: "For beginners", ask: "Who is it for?" }, env());
    goals = noteStep(goals, { id, key: "Make something › “No dates” › Fix a part|b", text: "A calendar", ask: "What should fixing “No dates” leave you with?" }, env());
    goals = noteStep(goals, { id, key: "Make something › Shape it|a", text: "For adult beginners", ask: "Who is it for?" }, env());
    expect(writtenSoFar(goals[id])).toEqual([
      { where: ["Shape it"], ask: "Who is it for?", text: "For adult beginners" },
      { where: ["“No dates”", "Fix a part"], ask: "What should fixing “No dates” leave you with?", text: "A calendar" },
    ]);
    expect(writtenSoFar({})).toEqual([]);
  });
});

// Review gap 9: "it can be a goal of its own" starts one, and the new goal remembers where it came from.
describe("a goal started from what another gave", () => {
  it("remembers the goal it came from, when that goal is there", () => {
    const first = made();
    const second = createGoal(first.goals, { aim: "A page for the summer course only", kind: "make", routineId: "R", cameFrom: first.id }, env());
    expect(second.goals[second.id].cameFrom).toBe(first.id);
    const third = createGoal(second.goals, { aim: "Another", kind: "make", routineId: "R", cameFrom: "nope" }, env());
    expect(third.goals[third.id].cameFrom).toBeUndefined();
  });
});

// Review gap 10, roadmap Revision 66: a goal may hold sub-goals of any kind, and each one's output feeds its parent.
describe("a goal worked out as part of another goal's step", () => {
  const parentAndChild = (kind = "decide") => {
    const p = made(fresh(), { aim: "A page for my pottery classes", kind: "make", routineId: "R" });
    const c = createGoal(p.goals, { aim: "Which booking tool?", kind, routineId: "R2", partOf: { goal: p.id, key: "Make something|s3", ask: "How will people book?" } }, env());
    return { goals: c.goals, parent: p.id, child: c.id };
  };
  it("remembers the goal and the step it is part of, when that goal is there", () => {
    const { goals, parent, child } = parentAndChild();
    expect(goals[child].partOf).toEqual({ goal: parent, key: "Make something|s3", ask: "How will people book?" });
    expect(partOfGoal(goals, child)).toMatchObject({ goal: goals[parent], ask: "How will people book?" });
    const orphan = createGoal(goals, { aim: "x", kind: "find", routineId: "R", partOf: { goal: "nope", key: "k" } }, env());
    expect(orphan.goals[orphan.id].partOf).toBeUndefined();
    expect(partOfGoal(goals, parent)).toBeNull();
  });
  it("is listed at its parent's step while open, and gives its output there when done", () => {
    let { goals, parent, child } = parentAndChild();
    expect(partsAt(goals, parent, "Make something|s3")).toEqual([{ id: child, aim: "Which booking tool?", kind: "decide", status: "open", gave: "" }]);
    expect(partsAt(goals, parent, "Make something|other")).toEqual([]);
    goals = recordOutput(goals, { id: child, type: "next step", words: "Sign up for the free plan" }, env());
    goals = recordOutput(goals, { id: child, type: "decision", words: "The calendar tool, because it is free" }, env());
    goals = finishGoal(goals, { id: child }, env());
    expect(partsAt(goals, parent, "Make something|s3")).toEqual([{ id: child, aim: "Which booking tool?", kind: "decide", status: "done", gave: "The calendar tool, because it is free" }]);
  });
  it("what it gives is what its kind produces: a claim for finding out, the piece for making; else the last thing kept", () => {
    let f = parentAndChild("find");
    f.goals = recordOutput(f.goals, { id: f.child, type: "claim", words: "Most people book by phone" }, env());
    f.goals = recordOutput(f.goals, { id: f.child, type: "question · open", words: "And in summer?" }, env());
    f.goals = finishGoal(f.goals, { id: f.child }, env());
    expect(partsAt(f.goals, f.parent, "Make something|s3")[0].gave).toBe("Most people book by phone");
    let m = parentAndChild("make");
    m.goals = recordOutput(m.goals, { id: m.child, type: "next step", words: "Print it" }, env());
    m.goals = finishGoal(m.goals, { id: m.child }, env());
    expect(partsAt(m.goals, m.parent, "Make something|s3")[0].gave).toBe("Print it");
  });
  it("a removed part is no longer listed; a removed parent leaves the part a goal of its own", () => {
    let { goals, parent, child } = parentAndChild();
    expect(partsAt(removeGoal(goals, { id: child }, env()), parent, "Make something|s3")).toEqual([]);
    goals = removeGoal(goals, { id: parent }, env());
    expect(partOfGoal(goals, child)).toBeNull();
    expect(goals[child].status).toBe("open");
  });
});

// Roadmap Revision 76: Make it a way of working. The goal remembers the routine its method was kept as.
describe("a goal's method kept as a way of working", () => {
  it("remembers the routine it was kept as, and its name", () => {
    let { goals, id } = made();
    goals = keptAs(goals, { id, routineId: "R9", name: "How I research" }, env());
    expect(goals[id].keptAs).toMatchObject({ routineId: "R9", name: "How I research" });
    expect(keptAs(goals, { id, routineId: "R9", name: "How I research" }, env())).toBe(goals);
  });
  it("refuses a goal that is not there, a removed one, or no routine", () => {
    let { goals, id } = made();
    expect(keptAs(goals, { id: "nope", routineId: "R9", name: "x" }, env())).toBe(goals);
    expect(keptAs(goals, { id, routineId: "", name: "x" }, env())).toBe(goals);
    goals = removeGoal(goals, { id }, env());
    expect(keptAs(goals, { id, routineId: "R9", name: "x" }, env())).toBe(goals);
  });
});

// D15 (roadmap): setting a goal aside sets aside its open parts with it, in one write with one Undo, and Home lists one
// row per goal: a part is reached through its open parent, and listed on its own only when its parent is not open.
describe("a goal set aside takes its open parts with it (D15)", () => {
  const tree = () => {
    let g = fresh();
    const top = createGoal(g, { aim: "Decorate my jug", kind: "make", routineId: "M" }, env());
    const part = createGoal(top.goals, { aim: "What will it look like?", kind: "find", routineId: "F", partOf: { goal: top.id, key: "k1" } }, env());
    const deep = createGoal(part.goals, { aim: "Look on Etsy", kind: "find", routineId: "F", partOf: { goal: part.id, key: "k2" } }, env());
    const doneP = createGoal(deep.goals, { aim: "What size?", kind: "find", routineId: "F", partOf: { goal: top.id, key: "k3" } }, env());
    g = finishGoal(doneP.goals, { id: doneP.id }, env());
    return { g, top: top.id, part: part.id, deep: deep.id, doneP: doneP.id };
  };

  it("sets aside every open part under it, at any depth, and leaves finished parts as they were", () => {
    const { g, top, part, deep, doneP } = tree();
    const aside = setAsideGoal(g, { id: top }, env());
    expect([aside[top].status, aside[part].status, aside[deep].status, aside[doneP].status]).toEqual(["aside", "aside", "aside", "done"]);
    expect(aside[part].asideWith).toBe(top);
    expect(openLoopsForGoals(aside)).toEqual([]);
  });

  it("Take up (the Undo) brings back exactly the parts set aside with it", () => {
    const { g, top, part, deep } = tree();
    let x = setAsideGoal(g, { id: deep }, env()); // set aside on its own first
    x = setAsideGoal(x, { id: top }, env());
    const back = takeUpGoal(x, { id: top });
    expect([back[top].status, back[part].status, back[deep].status]).toEqual(["open", "open", "aside"]);
    expect(back[part].asideWith).toBeUndefined();
  });

  it("Home lists one row per goal: a part with an open parent is reached through it", () => {
    const { g, top } = tree();
    expect(openLoopsForGoals(g).map((r) => r.place.goal)).toEqual([top]);
  });

  it("a part whose parent is not open (set aside on its own, done, or removed) is listed, so it can be ended", () => {
    const { g, top, part } = tree();
    const parentDone = finishGoal(g, { id: top }, env());
    expect(openLoopsForGoals(parentDone).map((r) => r.place.goal)).toEqual([part]);
    const parentGone = removeGoal(g, { id: top }, env());
    expect(openLoopsForGoals(parentGone).map((r) => r.place.goal)).toEqual([part]);
  });
});
