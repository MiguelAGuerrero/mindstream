// What the routine library reads from the runbook (slice 4): the list, found by words, and the editor's rows.
import { describe, expect, it } from "vitest";
import { editRoutine, readRoutine, runVerb } from "../engine/run";
import { beginDraft, draftEdit } from "../engine/draft";
import { emptyData } from "../engine/types";
import { routineEditor, routineList } from "./routineViews";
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
