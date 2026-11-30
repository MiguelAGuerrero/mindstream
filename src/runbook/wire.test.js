// The shell's records in the runbook database (slice 5): copy-on-write, diffs, Undo, other tabs, the one-time move.
import { describe, expect, it } from "vitest";
import { applyWireUndo, diffWire, emptyWire, handoffList, legacyWire, mergeLegacy, rebaseWire, shelfList, trimHandoffs, wireUndo, withRecords } from "./wire";

const req = (id, extra = {}) => ({ id, createdAt: `2026-11-30T10:0${id.slice(-1)}:00.000Z`, kind: "request", text: id, context: [], want: "think", replyTo: { tool: "focus", ref: "r/1" }, tag: null, to: { tool: "thinkpad" }, consumedAt: null, reply: null, ...extra });

describe("the wire", () => {
  it("changes copy-on-write, and the same wire when nothing changes", () => {
    const w = emptyWire();
    const a = req("ho:1");
    const w1 = withRecords(w, "handoffs", { [a.id]: a });
    expect(w1).not.toBe(w);
    expect(withRecords(w1, "handoffs", { [a.id]: a })).toBe(w1);
    expect(withRecords(w1, "handoffs", { "ho:nope": null })).toBe(w1);
    expect(diffWire(w, w1)).toEqual({ handoffs: { put: [a], del: [] } });
    expect(diffWire(w1, withRecords(w1, "handoffs", { [a.id]: null }))).toEqual({ handoffs: { put: [], del: ["ho:1"] } });
  });

  it("Undo puts each record back as it was", () => {
    const a = req("ho:1");
    const before = withRecords(emptyWire(), "handoffs", { [a.id]: a });
    const after = withRecords(withRecords(before, "handoffs", { [a.id]: { ...a, consumedAt: "x" } }), "shelf", { s1: { id: "s1", text: "t" } });
    const undo = wireUndo(before, after);
    const back = applyWireUndo(after, undo);
    expect(back.handoffs[a.id]).toBe(a);
    expect(back.shelf).toEqual({});
    expect(wireUndo(before, before)).toBe(null);
  });

  it("another tab's records come in, with this tab's unsaved changes on top", () => {
    const a = req("ho:1");
    const saved = withRecords(emptyWire(), "handoffs", { [a.id]: a });
    const local = withRecords(saved, "shelf", { s1: { id: "s1", text: "mine" } });
    const loaded = { handoffs: { "ho:1": JSON.parse(JSON.stringify(a)), "ho:2": req("ho:2") }, shelf: {} };
    const r = rebaseWire(saved, local, loaded);
    expect(r.changed).toBe(true);
    expect(r.wire.handoffs["ho:1"]).toBe(a); // same value: this tab's object kept
    expect(Object.keys(r.wire.handoffs)).toEqual(["ho:1", "ho:2"]);
    expect(r.wire.shelf.s1.text).toBe("mine");
    expect(rebaseWire(saved, saved, JSON.parse(JSON.stringify(saved))).wire).toBe(saved);
  });

  it("lists requests oldest first and the shelf newest first; trims only answered requests", () => {
    let w = emptyWire();
    for (const id of ["ho:3", "ho:1", "ho:2"]) w = withRecords(w, "handoffs", { [id]: req(id, id === "ho:2" ? {} : { reply: { outcome: "resolved" } }) });
    expect(handoffList(w).map((h) => h.id)).toEqual(["ho:1", "ho:2", "ho:3"]);
    expect(Object.keys(trimHandoffs(w, 1).handoffs).sort()).toEqual(["ho:2"]);
    w = withRecords(w, "shelf", { a: { id: "a", text: "a", at: "2026-01-01" }, b: { id: "b", text: "b", at: "2026-02-01" } });
    expect(shelfList(w).map((i) => i.id)).toEqual(["b", "a"]);
  });

  it("reads the old localStorage keys (old shapes converted, malformed left out) and never overwrites", () => {
    const store = {
      "mindstream.handoffs.v1": JSON.stringify({ schemaVersion: 1, handoffs: [req("ho:1"), { id: "bad" }, { id: "ho:old", task: { title: "Old shape" }, from: { tool: "thinkpad", ref: "t" }, to: { tool: "focus", intent: "start-session" } }] }),
      "mindstream.shelf": "[not json",
    };
    const { wire, found } = legacyWire((k) => store[k] ?? null);
    expect(Object.keys(wire.handoffs).sort()).toEqual(["ho:1", "ho:old"]);
    expect(wire.handoffs["ho:old"]).toMatchObject({ text: "Old shape", want: "step-through" });
    expect(found).toEqual({ handoffs: 3, shelf: 0 });
    const here = withRecords(emptyWire(), "handoffs", { "ho:1": req("ho:1", { consumedAt: "now" }) });
    expect(mergeLegacy(here, wire).handoffs["ho:1"].consumedAt).toBe("now");
    expect(legacyWire(() => { throw new Error("blocked"); }).wire).toEqual(emptyWire());
  });
});
