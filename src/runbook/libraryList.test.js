// The shipped library as Routines shows it: its routines under their headings, found by name or by what each is for,
// and one routine's steps in plain words for the preview sheet.
import { describe, expect, it } from "vitest";
import { library } from "../engine/library";
import { libraryList, libraryPreviewRows } from "./libraryList";

const empty = { version: 1, threads: {}, activities: {}, routines: {}, runs: {} };
const ids = (sections) => sections.flatMap((s) => s.rows.map((r) => r.id));

describe("libraryList", () => {
  it("lists every shipped routine under its heading, in the library's order, leaving out what only a decision leads to", () => {
    const sections = libraryList(empty);
    const shipped = library().defs.filter((d) => !d.id.startsWith("part-"));
    expect(ids(sections).sort()).toEqual(shipped.map((d) => d.id).sort());
    expect(ids(sections).some((id) => id.startsWith("part-"))).toBe(false);
    expect(sections[0].heading).toBe("Start a goal");
    const make = sections.flatMap((s) => s.rows).find((r) => r.id === "way-make");
    expect(make).toMatchObject({ name: "Make it", heading: "Make", about: expect.stringContaining("rough whole") });
    expect(make.steps).toBeGreaterThan(0);
    expect(make.yours).toBeUndefined();
  });

  it("finds by name or by what it is for, without case or accents; nothing typed is every routine", () => {
    expect(ids(libraryList(empty, "five WHYS"))).toEqual(["review-whys"]);
    expect(ids(libraryList(empty, "hard to undo"))).toEqual(expect.arrayContaining(["goal-decide", "way-decide"]));
    expect(libraryList(empty, "zzz no such")).toEqual([]);
    expect(ids(libraryList(empty, "  "))).toHaveLength(ids(libraryList(empty)).length);
  });

  it("marks a routine the person already has by that name as theirs", () => {
    const data = { ...empty, routines: { mine: { id: "mine", words: "make IT", named: true, createdAt: "2026-12-07T00:00:00.000Z", items: [] } } };
    const make = libraryList(data).flatMap((s) => s.rows).find((r) => r.id === "way-make");
    expect(make.yours).toBe("mine");
  });
});

describe("libraryPreviewRows", () => {
  it("says each step in plain words, with no braces, and what it gives", () => {
    const rows = libraryPreviewRows("way-question");
    expect(rows.length).toBe(4);
    expect(rows.every((r) => !/[{}]/.test(r.words) && !/[{}]/.test(r.gives ?? ""))).toBe(true);
    expect(rows[0]).toMatchObject({ depth: 0, kind: "step" });
    expect(rows[0].gives).toBeTruthy();
  });

  it("shows a call as the routine it runs, and a for each with its steps under it", () => {
    const rows = libraryPreviewRows("way-find-read");
    expect(rows[0]).toMatchObject({ kind: "call", words: "Where to look", depth: 0 });
    expect(rows[1]).toMatchObject({ kind: "each", depth: 0 });
    // (No qualifiers on screen, Revision 98: the item is said in plain words.)
    expect(rows[1].words).not.toContain("·");
    expect(rows[2]).toMatchObject({ kind: "call", words: "Read it", depth: 1 });
    expect(rows.every((r) => !/[{}]/.test(r.words) && !(r.with ?? []).some((w) => /[{}]/.test(w)))).toBe(true);
  });

  it("is empty for a routine the library does not have", () => {
    expect(libraryPreviewRows("no-such")).toEqual([]);
  });
});
