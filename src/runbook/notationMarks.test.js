// Where the lines editor marks things in the text as typed, and what Enter writes (roadmap Revision 100).
import { describe, expect, it } from "vitest";
import { lineInto, marksOf, newLineAt } from "./notationMarks";

describe("lineInto: a line put in at the caret (a kept routine picked in Break down)", () => {
  it("fills a blank line, keeping its indent", () => {
    expect(lineInto("", 0, "Pack for the trip")).toEqual({ text: "Pack for the trip", caret: 17 });
    const t = "For every test:\n  ";
    expect(lineInto(t, t.length, "Run {test}")).toEqual({ text: "For every test:\n  Run {test}", caret: 28 });
  });
  it("goes on a new line under a written one, at its indent", () => {
    const t = "For every test:\n  Open {test}\nSay done";
    expect(lineInto(t, 20, "Run {test}")).toEqual({ text: "For every test:\n  Open {test}\n  Run {test}\nSay done", caret: 42 });
  });
});

const at = (text, marks) => marks.map((m) => [text.slice(m.from, m.to), m.kind]);

describe("marks in the text as typed", () => {
  it("marks each name where it stands, braces and all, by how it is read", () => {
    const text = "Pick a {book}\nBreak {book} into {chunks}\nFor every chunk:\n  Read {chunk} → {main idea}\nJoin the {main ideas}";
    expect(at(text, marksOf(text).marks)).toEqual([
      ["{book}", "declared"],
      ["{book}", "used"],
      ["{chunks}", "declared"],
      ["chunk", "used"],
      ["{chunk}", "used"],
      ["{main idea}", "declared"],
      ["{main ideas}", "used"],
    ]);
  });

  it("keeps to the text as typed: odd spaces, braces with spaces inside, and a loop word in braces", () => {
    const text = "List   the {  parts }\nFor each {part}:\n   Sand {part}";
    expect(at(text, marksOf(text).marks)).toEqual([
      ["{  parts }", "declared"],
      ["{part}", "used"],
      ["{part}", "used"],
    ]);
  });

  it("marks a problem name, and gives each problem's line", () => {
    const text = "For every banana:\n  Peel it\nGives {nothing}";
    const r = marksOf(text);
    expect(at(text, r.marks)).toEqual([
      ["banana", "problem"],
      ["{nothing}", "problem"],
    ]);
    expect(r.problems.map((p) => p.line)).toEqual([0, 2]);
  });

  it("marks empty braces as a problem", () => {
    const text = "Do {} now";
    expect(at(text, marksOf(text).marks)).toEqual([["{}", "problem"]]);
  });
});

describe("Enter", () => {
  it("keeps the line's indent", () => {
    expect(newLineAt("For each {x}:\n  Do {x}", 22)).toBe("\n  ");
    expect(newLineAt("Pick a {book}", 13)).toBe("\n");
  });

  it("goes one level in after an In any order line, for its first thread (Revision 121)", () => {
    expect(newLineAt("In any order:", 13)).toBe("\n  ");
  });

  it("goes one level in after a loop line", () => {
    const text = "Pick {books}\nFor every book:";
    expect(newLineAt(text, text.length)).toBe("\n  ");
    expect(newLineAt(`${text}\n  For each {page} in {book}:`, text.length + 29)).toBe("\n    ");
  });

  it("does not go in when the caret is before the end of the loop line", () => {
    expect(newLineAt("For every book:", 4)).toBe("\n");
  });
});

// Revision 120, slice 1b: a plain step whose verb a routine does has its verb marked; a line that runs one does not.
describe("the verb of a line a routine does", () => {
  const verbs = (words) => (/^\s*skim/i.test(words) ? [{ id: "r1", words: "Skim a text", takes: ["text"] }] : []);
  it("is marked on a plain step, at its indent", () => {
    const text = "Open the book\nFor every chapter:\n  Skim the {chapter}";
    const marks = marksOf(text, { verbs, known: ["chapters"] }).marks.filter((m) => m.kind === "verb");
    expect(at(text, marks)).toEqual([["Skim", "verb"]]);
  });
  it("is not marked on a line that already runs a routine, nor with no verbs to ask", () => {
    const text = 'Skim "the chapter"';
    const routines = [{ id: "r1", words: "Skim a text", takes: ["text"], gives: [] }];
    expect(marksOf(text, { verbs, routines }).marks.filter((m) => m.kind === "verb")).toEqual([]);
    expect(marksOf("Skim the chapter").marks.filter((m) => m.kind === "verb")).toEqual([]);
  });
});

// A verb anywhere in the line: marked where it stands when a routine does it.
describe("a verb later in the line", () => {
  it("is marked where it stands", () => {
    const verbs = (words) => (/skim/i.test(words) ? [{ id: "r1", words: "Skim a text", takes: ["text"] }] : []);
    const text = "Open the book\nBefore class, skim the chapter";
    const marks = marksOf(text, { verbs }).marks.filter((m) => m.kind === "verb");
    expect(marks.map((m) => text.slice(m.from, m.to))).toEqual(["skim"]);
  });
});

// A step with lines under it has its verb marked even when no routine does it: its lines can be kept as how it is done.
describe("the verb of a step with lines under it", () => {
  it("is marked with no routine doing it, and not without lines under it", () => {
    const none = () => [];
    const text = "Open the book\nSkim the page\n  Read the headings of the page";
    const marks = marksOf(text, { verbs: none }).marks.filter((m) => m.kind === "verb");
    expect(marks.map((m) => text.slice(m.from, m.to))).toEqual(["Skim"]);
    expect(marksOf("Open the book\nSkim the page", { verbs: none }).marks.filter((m) => m.kind === "verb")).toEqual([]);
  });
});

describe("the verb after a leading adverb", () => {
  it("is what is marked", () => {
    const verbs = (words) => (/skim/i.test(words) ? [{ id: "r1" }] : []);
    const text = "Quickly skim the chapter";
    expect(at(text, marksOf(text, { verbs }).marks.filter((m) => m.kind === "verb"))).toEqual([["skim", "verb"]]);
  });
});
