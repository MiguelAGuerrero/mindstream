// Slice 5 of the runbook merge, through the store over a real (fake-indexeddb) database: a run step asking another
// tool (the request and the wait written, and undone, together), replies taken into the step as words and an artifact,
// the person's own artifact, the shell's records beside the data, and quiet time.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { IDBFactory } from "fake-indexeddb";
import { createPinia, setActivePinia } from "pinia";
import { useRunbookStore } from "./runbookStore";
import { useHandoffStore } from "../../handoff/handoffStore";
import { useShelfStore } from "../../shelf/shelfStore";
import { loadMeta, loadWire } from "../persistence/runbookDb";
import { runnerView } from "../../engine/runView";
import { asksOf, givenOf } from "../asks";
import { requestOutcome } from "../../focus/model/requests";

let pages = [];
async function openPage() {
  await Promise.all(pages.map((p) => p.whenSaved()));
  setActivePinia(createPinia());
  const store = useRunbookStore();
  pages.push(store);
  expect(await store.hydrate()).toBe(true);
  return store;
}

beforeEach(() => {
  globalThis.indexedDB = new IDBFactory();
});
afterEach(async () => {
  await Promise.all(pages.map((p) => p.whenSaved()));
  pages = [];
});

/** A routine "Write the talk" with a step that gives {outline}, running. */
function running(rb) {
  const made = rb.newRoutine({ words: "Write the talk" });
  rb.editRoutine({ routineId: made.routineId, edit: { kind: "addStep", text: "Outline it" } });
  const item = rb.data.routines[made.routineId].items[0].id;
  rb.editRoutine({ routineId: made.routineId, edit: { kind: "gives", item, name: "outline" } });
  rb.editRoutine({ routineId: made.routineId, edit: { kind: "addStep", text: "Rehearse {outline}" } });
  const s = rb.startRoutine({ routineId: made.routineId });
  return { runId: s.runId, item, seq: made.routineId };
}
const think = (text = "Outline it") => ({ to: { tool: "thinkpad" }, want: "think", text });

describe("a step asking another tool", () => {
  it("writes the request and the wait together, saves both in one write, and Undo takes both back", async () => {
    const rb = await openPage();
    const { runId, item, seq } = running(rb);
    const r = rb.askFrom({ runId, item, seq, message: think() });
    expect(r.ok).toBe(true);
    expect(asksOf(rb.data.runs[runId])).toEqual([expect.objectContaining({ id: r.handoff.id, item, want: "think", to: "thinkpad" })]);
    expect(rb.notice).toMatchObject({ text: "Asked ThinkPad: “Outline it”", undo: true });
    await rb.whenSaved();
    expect((await loadWire()).handoffs[r.handoff.id]).toBeTruthy();
    expect(useHandoffStore().waiting.map((h) => h.id)).toEqual([r.handoff.id]);
    rb.undoLast();
    expect(asksOf(rb.data.runs[runId])).toEqual([]);
    expect(rb.wire.handoffs[r.handoff.id]).toBeUndefined();
    await rb.whenSaved();
    expect((await loadWire()).handoffs).toEqual({});
  });

  it("waits on several at once; Stop waiting answers one abandoned, with Undo", async () => {
    const rb = await openPage();
    const { runId, item, seq } = running(rb);
    const a = rb.askFrom({ runId, item, seq, message: think() });
    const b = rb.askFrom({ runId, item, seq, message: { to: { tool: "workflows" }, want: "choose-steps", text: "Outline it" } });
    expect(asksOf(rb.data.runs[runId]).map((x) => x.id)).toEqual([a.handoff.id, b.handoff.id]);
    expect(rb.stopAsk({ runId, id: a.handoff.id }).ok).toBe(true);
    expect(rb.wire.handoffs[a.handoff.id].reply).toMatchObject({ outcome: "abandoned" });
    expect(asksOf(rb.data.runs[runId]).map((x) => x.id)).toEqual([b.handoff.id]);
    rb.undoLast();
    expect(rb.wire.handoffs[a.handoff.id].reply).toBe(null);
    expect(asksOf(rb.data.runs[runId])).toHaveLength(2);
    // Home's row says what the run waits on.
    expect(rb.openLoops.find((l) => l.place.run === runId).next).toBe("Running: Outline it · waiting on ThinkPad, Routines");
  });

  it("takes a reply into the step: its words are the step's value, its artifact kept on the step", async () => {
    const rb = await openPage();
    const handoffs = useHandoffStore();
    const { runId, item, seq } = running(rb);
    const a = rb.askFrom({ runId, item, seq, message: think() });
    expect(handoffs.accept(a.handoff.id, "thinkpad", "pad:1")).toBeTruthy();
    handoffs.reply(a.handoff.id, { outcome: "resolved", text: "Three parts", artifact: { words: "Three parts\nOpen with the story.", link: { name: "Slides", where: "https://example.com/s" } } });
    expect(rb.takeReply({ runId, id: a.handoff.id })).toMatchObject({ ok: true, outcome: "resolved", steps: false });
    const raw = rb.data.runs[runId];
    expect(asksOf(raw)).toEqual([]);
    expect(givenOf(raw)).toEqual([expect.objectContaining({ item, from: "thinkpad", text: "Three parts", artifact: { words: "Three parts\nOpen with the story.", link: { name: "Slides", where: "https://example.com/s" } } })]);
    expect(runnerView(rb.data, runId).values).toEqual([expect.objectContaining({ name: "outline", text: "Three parts" })]);
    // Taken once.
    expect(rb.takeReply({ runId, id: a.handoff.id })).toMatchObject({ ok: false, reason: "gone" });
    // Removed by the person, with Undo.
    rb.removeGiven({ runId, id: givenOf(raw)[0].id });
    expect(givenOf(rb.data.runs[runId])).toEqual([]);
    rb.undoLast();
    expect(givenOf(rb.data.runs[runId])).toHaveLength(1);
  });

  it("a reply with steps keeps the ask, taken, until the steps are taken up or put aside; a question and a refusal end it", async () => {
    const rb = await openPage();
    const handoffs = useHandoffStore();
    const { runId, item, seq } = running(rb);
    const a = rb.askFrom({ runId, item, seq, message: think() });
    handoffs.answer(a.handoff.id, "thinkpad", { outcome: "resolved", steps: ["One", "Two"] });
    expect(rb.takeReply({ runId, id: a.handoff.id })).toMatchObject({ ok: true, steps: true });
    expect(asksOf(rb.data.runs[runId])[0]).toMatchObject({ id: a.handoff.id, taken: expect.any(String) });
    rb.endAsk({ runId, id: a.handoff.id });
    expect(asksOf(rb.data.runs[runId])).toEqual([]);

    const q = rb.askFrom({ runId, item, seq, message: think() });
    handoffs.answer(q.handoff.id, "thinkpad", { outcome: "question", text: "For which audience?" });
    rb.takeReply({ runId, id: q.handoff.id });
    expect(givenOf(rb.data.runs[runId]).at(-1)).toMatchObject({ outcome: "question", text: "For which audience?" });
    expect(runnerView(rb.data, runId).values).toEqual([]); // a question is not the value

    const d = rb.askFrom({ runId, item, seq, message: think() });
    handoffs.decline(d.handoff.id, "thinkpad");
    expect(rb.takeReply({ runId, id: d.handoff.id })).toMatchObject({ ok: true, outcome: "abandoned" });
    expect(asksOf(rb.data.runs[runId])).toEqual([]);
    expect(rb.notice.text).toBe("ThinkPad did not take “Outline it”");

    // A routine kept for the step comes back with its name: kept on the step, not taken as its value.
    const k = rb.askFrom({ runId, item, seq, message: { to: { tool: "workflows" }, want: "keep", text: "Outline it", steps: ["Outline it"] } });
    handoffs.answer(k.handoff.id, "workflows", { outcome: "resolved", text: "Write the talk" });
    rb.takeReply({ runId, id: k.handoff.id });
    expect(givenOf(rb.data.runs[runId]).at(-1)).toMatchObject({ from: "workflows", text: "Write the talk" });
    expect(runnerView(rb.data, runId).values).toEqual([]);
  });

  it("the person keeps words or a link on a step, with Undo; an empty one is refused", async () => {
    const rb = await openPage();
    const { runId, item, seq } = running(rb);
    expect(rb.giveArtifact({ runId, item, seq, words: " ", link: { where: "" } })).toMatchObject({ ok: false, reason: "empty" });
    expect(rb.giveArtifact({ runId, item, seq, link: { name: "Notes", where: "the blue notebook" } }).ok).toBe(true);
    expect(givenOf(rb.data.runs[runId])[0]).toMatchObject({ from: "you", step: "Outline it", artifact: { link: { name: "Notes", where: "the blue notebook" } } });
    rb.undoLast();
    expect(givenOf(rb.data.runs[runId])).toEqual([]);
  });

  it("a finished run answers with its words, its last artifact, and no minutes when no time was kept", async () => {
    const rb = await openPage();
    const { runId, item, seq } = running(rb);
    rb.giveArtifact({ runId, item, seq, words: "Draft one", link: { name: "Doc", where: "https://example.com/d" } });
    rb.typeValue({ runId, item, name: "outline", text: "Three parts" });
    rb.nextStep({ runId });
    rb.nextStep({ runId });
    const out = requestOutcome(rb.data, runId);
    expect(out).toMatchObject({ outcome: "resolved", text: "Three parts", artifact: { words: "Draft one", link: { name: "Doc", where: "https://example.com/d" } } });
    expect(out.minutes).toBeUndefined();
    expect(out.notes).not.toContain("Outline it: Doc"); // the last one travels whole, as the artifact
  });
});

describe("the shell's records in the runbook database", () => {
  it("the shelf and requests are refused until read, then saved beside the data and read back after a reload", async () => {
    setActivePinia(createPinia());
    pages.push(useRunbookStore());
    expect(useShelfStore().add({ text: "Later" })).toBe(false);
    expect(useHandoffStore().create(think())).toBe(null);
    const rb = await openPage();
    expect(useShelfStore().add({ text: "Later" })).toBe(true);
    await rb.whenSaved();
    await openPage();
    expect(useShelfStore().items.map((i) => i.text)).toEqual(["Later"]);
    expect(await loadMeta("wireImport")).toMatchObject({ brought: { handoffs: 0, shelf: 0 } });
  });
});

describe("quiet time", () => {
  it("is off by default; on, a sitting opens on the running run and closes when it is put down", async () => {
    const rb = await openPage();
    expect(rb.settings.time).toBe(false);
    const { runId } = running(rb);
    expect(rb.data.runs[runId].sittings).toBeUndefined();
    rb.setRecordTime({ on: true });
    expect(rb.data.runs[runId].sittings).toHaveLength(1);
    expect(rb.data.runs[runId].sittings[0].to).toBeUndefined();
    rb.leaveRun({ runId });
    expect(rb.data.runs[runId].sittings[0].to).toBeTruthy();
    rb.resumeRun({ runId });
    expect(rb.data.runs[runId].sittings).toHaveLength(2);
    await rb.whenSaved();
    const b = await openPage();
    expect(b.settings.time).toBe(true);
    expect(await loadMeta("settings")).toMatchObject({ time: true });
    // Turned off: the open one is closed at once.
    b.setRecordTime({ on: false });
    expect(b.data.runs[runId].sittings.every((s) => s.to)).toBe(true);
  });

  it("a sitting left open is closed at the run's last touch when the data is next read", async () => {
    const rb = await openPage();
    rb.setRecordTime({ on: true });
    const { runId } = running(rb);
    await rb.whenSaved();
    // An hour on, the tab having been closed mid-sitting.
    const real = Date.now;
    Date.now = () => real() + 60 * 60 * 1000;
    const RealDate = globalThis.Date;
    globalThis.Date = class extends RealDate {
      constructor(...a) {
        super(...(a.length ? a : [real() + 60 * 60 * 1000]));
      }
    };
    try {
      const b = await openPage();
      const s = b.data.runs[runId].sittings;
      // Closed at the run's last touch, never before the sitting began: starting a run reads the clock for its touch
      // and then for the sitting, so the two can be a millisecond apart (it failed CI that way, Revision 61).
      const touched = b.data.runs[runId].touchedAt;
      const to = Date.parse(touched) < Date.parse(s[0].from) ? s[0].from : touched;
      expect(s[0]).toMatchObject({ to, cut: true });
    } finally {
      globalThis.Date = RealDate;
      Date.now = real;
    }
  });
});
