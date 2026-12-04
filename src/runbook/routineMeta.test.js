// What a routine keeps beyond the engine's fields (slice 4): the gap line, the version, a step's kind and choices,
// changed inside a draft and applied by Save.
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../engine/run";
import { beginDraft, cancelDraft, draftEdit, saveDraft } from "../engine/draft";
import { emptyData } from "../engine/types";
import { applyMeta, draftChanged, draftChanges, draftMeta, routineOfTag, routineSteps, routineTag, shownGap, shownItemMeta, versionOf, withMeta } from "./routineMeta";

function world() {
  let n = 0;
  const env = () => ({ now: "2026-11-30T09:00:00.000Z", id: () => `x${++n}` });
  let d = emptyData();
  const ok = (r) => {
    expect(r.ok, r.reason).toBe(true);
    d = r.data;
    return r;
  };
  const R = ok(runVerb(d, { kind: "new", words: "Weekly review" }, env())).routineId;
  for (const s of ["Clear the inbox", "Pick three things"]) ok(editRoutine(d, R, { kind: "addStep", text: s }, env()));
  const [a, b] = readRoutine(d, R).items.map((i) => i.id);
  ok(editRoutine(d, R, { kind: "gives", item: b, name: "three" }, env()));
  return { data: d, env, R, a, b };
}

describe("a routine's meta", () => {
  it("is changed only inside a draft", () => {
    const { data, R } = world();
    expect(withMeta(data, R, { gap: "Fridays" })).toMatchObject({ ok: false, reason: "no-draft" });
  });

  it("goes into the draft: shown in the editor, counted as changes, the saved routine untouched", () => {
    const { data, env, R, a, b } = world();
    let d = beginDraft(data, R, env()).data;
    expect(draftChanged(d, R)).toBe(false);
    d = withMeta(d, R, { gap: "Friday afternoons" }).data;
    d = withMeta(d, R, { item: a, produces: "action" }).data;
    d = withMeta(d, R, { item: b, options: ["Work", "Home", "work"] }).data;
    expect(draftMeta(d, R)).toEqual({ gap: "Friday afternoons", items: { [a]: { produces: "action" }, [b]: { options: ["Work", "Home"] } } });
    expect(draftChanges(d, R)).toBe(3);
    expect(shownGap(d, R)).toBe("Friday afternoons");
    expect(shownItemMeta(d, R, d.routines[R].items[1])).toEqual({ produces: "text", decide: true, options: ["Work", "Home"] });
    expect(d.routines[R].gap).toBeUndefined();
    expect(d.routines[R].items[0].produces).toBeUndefined();
  });

  it("a change back to what is saved is no change", () => {
    const { data, env, R } = world();
    let d = beginDraft(data, R, env()).data;
    d = withMeta(d, R, { gap: "x" }).data;
    d = withMeta(d, R, { gap: "" }).data;
    expect(draftChanged(d, R)).toBe(false);
    expect(withMeta(d, R, { gap: "" }).data).toBe(d);
  });

  it("survives the engine's own draft edits, and goes with Cancel", () => {
    const { data, env, R } = world();
    let d = beginDraft(data, R, env()).data;
    d = withMeta(d, R, { gap: "Fridays" }).data;
    d = draftEdit(d, R, { seq: R, edit: { kind: "addStep", text: "Book the time" } }, env()).data;
    expect(draftMeta(d, R).gap).toBe("Fridays");
    expect(draftChanges(d, R)).toBe(2);
    d = cancelDraft(d, R).data;
    expect(d.routines[R].gap).toBeUndefined();
    expect(draftChanged(d, R)).toBe(false);
  });

  it("is applied by Save, on steps made in the draft too, and the version goes up", () => {
    const { data, env, R } = world();
    let d = beginDraft(data, R, env()).data;
    d = draftEdit(d, R, { seq: R, edit: { kind: "addStep", text: "Book the time" } }, env()).data;
    const made = d.routines[R].draft.log[0].ids[0];
    d = withMeta(d, R, { item: made, produces: "action" }).data;
    d = withMeta(d, R, { gap: "Fridays" }).data;
    const meta = draftMeta(d, R);
    const saved = applyMeta(saveDraft(d, R, env()).data, R, meta, { bump: true });
    expect(saved.routines[R]).toMatchObject({ gap: "Fridays", version: 2 });
    expect(saved.routines[R].draft).toBeUndefined();
    expect(saved.routines[R].items.find((i) => i.id === made)).toMatchObject({ text: "Book the time", produces: "action" });
    expect(versionOf(saved, R)).toBe(2);
    expect(versionOf(data, R)).toBe(1);
  });

  it("choices taken away leave a step that gives a value", () => {
    const { data, R, b } = world();
    const withChoices = applyMeta(data, R, { items: { [b]: { options: ["A", "B"] } } });
    expect(withChoices.routines[R].items[1]).toMatchObject({ out: "three", expects: "decide", options: ["A", "B"] });
    const without = applyMeta(withChoices, R, { items: { [b]: { options: [] } } });
    expect(without.routines[R].items[1].options).toBeUndefined();
    expect(without.routines[R].items[1].expects).toBeUndefined();
    expect(without.routines[R].items[1].out).toBe("three");
    expect(applyMeta(without, R, {})).toBe(without);
  });
});

describe("a routine as steps another tool receives", () => {
  it("lists its first layer, with decisions and actions, and a tag naming it and its version", () => {
    const { data, env, R, a, b } = world();
    let d = applyMeta(data, R, { items: { [a]: { produces: "action" }, [b]: { options: ["A"] } } });
    d = editRoutine(d, R, { kind: "addWait", wait: "the reply" }, env()).data;
    d = editRoutine(d, R, { kind: "addAny", parts: ["x", "y"] }, env()).data;
    expect(routineSteps(d, R)).toEqual([
      { prompt: "Clear the inbox", produces: "action" },
      { prompt: "Pick three things", produces: "text", expects: "decide", options: ["A"], gives: "three" },
      { prompt: "Wait for: the reply", produces: "text" },
      { prompt: "In any order", produces: "text" },
    ]);
    expect(routineTag(d, R)).toBe(`rt:${R}@v1`);
    expect(routineOfTag(routineTag(d, R))).toBe(R);
    expect(routineOfTag("wf:abc@v2")).toBeNull();
  });

  it("carries what each step gives and reads: a name given earlier is that step, any other is what the routine is given", () => {
    const { data, env, R } = world(); // two steps; the second gives {three}
    let d = data;
    const add = (text, name) => {
      d = editRoutine(d, R, { kind: "addStep", text }, env()).data;
      const id = readRoutine(d, R).items.at(-1).id;
      if (name) d = editRoutine(d, R, { kind: "gives", item: id, name }, env()).data;
    };
    add("Say {passage} as one claim", "claim");
    add("Weigh {claim} against {three}");
    add("And then");
    expect(routineSteps(d, R).map((s) => [s.prompt, s.gives, s.takes])).toEqual([
      ["Clear the inbox", undefined, undefined],
      ["Pick three things", "three", undefined],
      ["Say passage as one claim", "claim", ["given"]],
      ["Weigh claim against three", undefined, [2, 1]],
      ["And then", undefined, undefined],
    ]);
  });
});
