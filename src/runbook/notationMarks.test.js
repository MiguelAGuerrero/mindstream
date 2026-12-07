// Where the lines editor marks things in the text as typed, and what Enter writes (roadmap Revision 100).
import { describe, expect, it } from "vitest";
import { marksOf, newLineAt } from "./notationMarks";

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

  it("goes one level in after a loop line", () => {
    const text = "Pick {books}\nFor every book:";
    expect(newLineAt(text, text.length)).toBe("\n  ");
    expect(newLineAt(`${text}\n  For each {page} in {book}:`, text.length + 29)).toBe("\n    ");
  });

  it("does not go in when the caret is before the end of the loop line", () => {
    expect(newLineAt("For every book:", 4)).toBe("\n");
  });
});
