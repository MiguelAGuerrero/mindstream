// What the routine library reads from the runbook (slice 4): the list, found by words, and the editor's rows.
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../engine/run";
import { beginDraft, draftData, draftEdit } from "../engine/draft";
import { emptyData } from "../engine/types";
import { routineEditor, routineList } from "./routineViews";
import { declareAll } from "./declare";
import { withMeta } from "./routineMeta";

function world() {
  let n = 0;
  const env = () => ({ now: "2026-11-30T09:00:00.000Z", id: () => `x${++n}` });
  let d = emptyData();
  const ok = (r) => {
    expect(r.ok, r.reason).toBe(true);
    d = r.data;
    return r;
  };
  const photos = ok(runVerb(d, { kind: "new", words: "Edit the photos" }, env())).routineId;
  const share = ok(runVerb(d, { kind: "new", words: "Share it" }, env())).routineId;
  ok(editRoutine(d, share, { kind: "addStep", text: "Send {photo} to Ann" }, env()));
  ok(editRoutine(d, photos, { kind: "addStep", text: "List the photos" }, env()));
  const list = readRoutine(d, photos).items[0].id;
  ok(editRoutine(d, photos, { kind: "gives", item: list, name: "photos" }, env()));
  ok(editRoutine(d, photos, { kind: "addEach", item: "photo", list: "photos" }, env()));
  const each = readRoutine(d, photos).items[1];
  ok(editRoutine(d, each.ref, { kind: "addStep", text: "Crop {photo}" }, env()));
  ok(editRoutine(d, each.ref, { kind: "addCall", routine: share }, env()));
  ok(runVerb(d, { kind: "task", words: "Call the bank" }, env()));
  return { data: d, env, photos, share, each };
}

describe("the library", () => {
  it("lists the named routines by name (never a one-off task), with what each is for", () => {
    const { data, photos, share } = world();
    const d = { ...data, routines: { ...data.routines, [share]: { ...data.routines[share], gap: "Someone should see it" } } };
    expect(routineList(d).map((r) => [r.id, r.words, r.gap, r.steps])).toEqual([
      [photos, "Edit the photos", "", 2],
      [share, "Share it", "Someone should see it", 1],
    ]);
  });

  it("finds by name, gap line or a step's words, case and accents aside", () => {
    const { data, share } = world();
    const d = { ...data, routines: { ...data.routines, [share]: { ...data.routines[share], gap: "Café friends" } } };
    expect(routineList(d, "cafe").map((r) => r.words)).toEqual(["Share it"]);
    expect(routineList(d, "LIST THE").map((r) => r.words)).toEqual(["Edit the photos"]);
    expect(routineList(d, "nothing like it")).toEqual([]);
  });
});

describe("the routine editor", () => {
  it("shows a For each and a call by their rows; a called routine's own rows are not listed", () => {
    const { data, photos } = world();
    const ed = routineEditor(data, photos);
    expect(ed.rows.map((r) => [r.words, r.depth, r.note])).toEqual([
      ["List the photos", 0, "gives {photos}"],
      ["For each photo in {photos}", 0, "over {photos}, given above"],
      ["Crop {photo}", 1, ""],
      ["Share it", 1, "runs a routine · with {photo}"],
    ]);
    expect(ed.names).toEqual(["photos"]);
    expect(ed.callable.map((r) => r.words)).toEqual(["Share it"]);
    expect(ed.rows.every((r) => !r.editable)).toBe(true);
  });

  it("in Edit, every row of its own is editable, blocks' insides too, and shows the draft's meta", () => {
    const { data, env, photos } = world();
    let d = beginDraft(data, photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "addAny", parts: ["Email Ann", "Email Bo"] } }, env()).data;
    const list = readRoutine(d, photos).items[0].id;
    d = withMeta(d, photos, { item: list, options: ["All", "Some"] }).data;
    d = withMeta(d, photos, { gap: "After a trip" }).data;
    const ed = routineEditor(d, photos);
    expect(ed).toMatchObject({ editing: true, changed: true, changes: 3, gap: "After a trip" });
    expect(ed.rows.map((r) => [r.words, r.editable, r.inBlock, r.opens])).toEqual([
      ["List the photos", true, false, false],
      ["For each photo in {photos}", true, false, true],
      ["Crop {photo}", true, true, false],
      ["Share it", true, true, false],
      ["In any order", true, false, true],
      ["Email Ann", true, true, false],
      ["Email Bo", true, true, false],
    ]);
    expect(ed.rows[0].note).toBe("gives {photos} · choose: All / Some");
  });

  it("shows the routine's places", () => {
    const { data, env, photos } = world();
    const d = editRoutine(data, photos, { kind: "addPlace", name: "Drive", where: "https://drive.example.com/x" }, env()).data;
    expect(routineEditor(d, photos).places).toEqual([{ id: expect.any(String), name: "Drive", where: "https://drive.example.com/x", href: "https://drive.example.com/x", host: "drive.example.com" }]);
  });

  it("is none for a removed routine", () => {
    const { data, env, share } = world();
    const d = editRoutine(data, share, { kind: "removeRoutine" }, env()).data;
    expect(routineEditor(d, share)).toBeNull();
  });
});

// Goals slice 3 (roadmap Revision 54): the editor shows what a routine takes and gives, lets it be declared, and flags
// a value given that nothing reads.
describe("what a routine takes and gives", () => {
  it("is always stated (Revision 63): one made before is read from its steps; shown as plain chips, a Takes row and a Gives row", () => {
    const { data, photos } = world();
    const ed = routineEditor(data, photos);
    expect(ed.signature).toMatchObject({ declared: true, takes: [], gives: ["photos"] });
    expect(ed.takes).toEqual([]);
    expect(ed.gives).toEqual([{ name: "photos", label: "photos" }]);
    expect(ed.unread).toEqual([]);
  });

  it("chips say a typed value in plain words, and offer the names it could add", () => {
    const { data, env, photos } = world();
    let d = beginDraft(declareAll(data), photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "signature", takes: ["aim"], gives: ["photos", "question · open"] } }, env()).data;
    const ed = routineEditor(d, photos);
    expect(ed.takes).toEqual([{ name: "aim", label: "aim", type: "aim" }]);
    expect(ed.gives.map((c) => c.label)).toEqual(["photos", "open questions"]);
    expect(ed.signatureOffers).toEqual({ takes: ["aim", "photos"], gives: ["photos", "question · open"] });
  });

  it("flags a declared give that no step gives, on the Gives row", () => {
    const { data, env, photos } = world();
    let d = beginDraft(declareAll(data), photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "signature", takes: [], gives: ["photos", "piece"] } }, env()).data;
    expect(routineEditor(d, photos).gives).toEqual([{ name: "photos", label: "photos" }, { name: "piece", label: "finished piece", type: "piece", flag: "No step gives it" }]);
  });

  it("flags a step that reads a value the routine neither takes nor gets from a step before it", () => {
    const { data, env, photos } = world();
    let d = beginDraft(declareAll(data), photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "addStep", text: "Frame {frame} for {photos}" } }, env()).data;
    const row = routineEditor(d, photos).rows.find((r) => r.words === "Frame {frame} for {photos}");
    expect(row.needs).toEqual(["frame"]);
    expect(row.note).toBe("needs “frame”: nothing before it gives it, and the routine doesn’t take it");
  });

  it("flags a value given that nothing reads and the routine does not give back", () => {
    const { data, env, photos } = world();
    let d = beginDraft(data, photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "addStep", text: "How did it feel?" } }, env()).data;
    const feel = readRoutine(draftData(d, photos), photos).items.at(-1).id;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "gives", item: feel, name: "feeling" } }, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "signature", takes: [], gives: [] } }, env()).data;
    const ed = routineEditor(d, photos);
    expect(ed.unread).toEqual(["feeling"]);
    expect(ed.rows.find((r) => r.gives === "feeling").note).toBe("gives {feeling} · given, never read");
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "signature", takes: [], gives: ["feeling"] } }, env()).data;
    expect(routineEditor(d, photos).unread).toEqual([]);
  });

  it("says whether a value's name is a type from the vocabulary", () => {
    const { data, env, photos } = world();
    let d = beginDraft(data, photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "addStep", text: "What's still open?" } }, env()).data;
    const open = readRoutine(draftData(d, photos), photos).items.at(-1).id;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "gives", item: open, name: "question · open" } }, env()).data;
    const rows = routineEditor(d, photos).rows;
    expect(rows.find((r) => r.gives === "question · open").typed).toEqual({ type: "question", qualifier: "open", known: true });
    expect(rows.find((r) => r.gives === "photos").typed.known).toBe(false);
  });

  it("a For each says what it carries from round to round, and offers the names given inside it", () => {
    const { data, env, photos, each } = world();
    let d = beginDraft(data, photos, env()).data;
    const view = draftData(d, photos);
    const crop = readRoutine(view, each.ref).items[0].id;
    d = draftEdit(d, photos, { seq: each.ref, edit: { kind: "gives", item: crop, name: "draft" } }, env()).data;
    let row = routineEditor(d, photos).rows.find((r) => r.each);
    expect(row).toMatchObject({ carry: [], carryOffers: ["draft"] });
    d = draftEdit(d, photos, { seq: each.ref, edit: { kind: "carry", names: ["draft"] } }, env()).data;
    row = routineEditor(d, photos).rows.find((r) => r.each);
    expect(row.carry).toEqual(["draft"]);
    expect(row.note).toBe("over {photos}, given above · carries {draft}");
  });
});

describe("the editor's one vocabulary (Revision 92)", () => {
  it("a row says its words with no braces, what it gives in plain words, and marks a value nothing gives", () => {
    const { data, env, photos } = world();
    let d = beginDraft(declareAll(data), photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "addStep", text: "Frame {frame} by {criterion}" } }, env()).data;
    const frame = readRoutine(draftData(d, photos), photos).items.at(-1).id;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "gives", item: frame, name: "draft" } }, env()).data;
    const ed = routineEditor(d, photos);
    const row = ed.rows.find((r) => r.itemId === frame);
    expect(row.label).toBe("Frame frame by what matters");
    expect(row.parts.filter((p) => p.kind === "name")).toEqual([
      { kind: "name", name: "frame", text: "frame", missing: true },
      { kind: "name", name: "criterion", text: "what matters", missing: true },
    ]);
    expect(row.givesLabel).toBe("latest draft");
    expect(row.says).not.toMatch(/[{}]|gives/);
    expect(ed.rows.find((r) => r.each).says).toBe("");
    // What a new step can use, and every value plain words are read back against.
    expect(ed.uses.map((c) => c.label)).toEqual(expect.arrayContaining(["photos", "latest draft"]));
    expect(ed.known).toEqual(expect.arrayContaining(["photos", "draft"]));
    expect(ed.needed).toEqual(["frame", "criterion"]);
  });

  it("a For each row says its item as a value in plain words, never with a qualifier (Revision 98)", () => {
    const { data, env, photos } = world();
    expect(routineEditor(data, photos).rows.find((r) => r.each).parts).toEqual([
      { kind: "text", text: "For each " },
      { kind: "name", name: "photo", text: "photo" },
      { kind: "text", text: " in " },
      { kind: "name", name: "photos", text: "photos" },
    ]);
    // A library routine's item carries a qualifier: said by its plain words.
    const d = editRoutine(data, photos, { kind: "addEach", item: "source · this", list: "photos" }, env()).data;
    const row = routineEditor(d, photos).rows.filter((r) => r.each).at(-1);
    expect(row.parts.map((p) => p.text).join("")).not.toContain("·");
  });

  it("a value given that nothing uses is marked on its row until the routine gives it back", () => {
    const { data, env, photos } = world();
    let d = beginDraft(data, photos, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "addStep", text: "How did it feel?" } }, env()).data;
    const feel = readRoutine(draftData(d, photos), photos).items.at(-1).id;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "gives", item: feel, name: "feeling" } }, env()).data;
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "signature", takes: [], gives: [] } }, env()).data;
    expect(routineEditor(d, photos).rows.find((r) => r.itemId === feel).unread).toBe(true);
    d = draftEdit(d, photos, { seq: photos, edit: { kind: "signature", takes: [], gives: ["feeling"] } }, env()).data;
    expect(routineEditor(d, photos).rows.find((r) => r.itemId === feel).unread).toBe(false);
  });
});
