// The phrasebook (docs/goals-design.md §14.4; Revision 55): Goals shows plain phrases, never the names underneath.
import { describe, expect, it } from "vitest";
import { allTypes, QUALIFIERS } from "./vocabulary";
import { choosing, phrase, stepParts, stepText } from "./phrases";

describe("every type and qualifier has a phrase", () => {
  it("each type reads as words with no braces or dots, in every form", () => {
    for (const t of allTypes()) {
      for (const form of ["the", "plural", "choosing"]) {
        const p = form === "choosing" ? choosing(t) : phrase(t, { form });
        expect(p, `${t} (${form})`).toBeTruthy();
        expect(p, `${t} (${form})`).not.toMatch(/[{}·]/);
      }
    }
  });

  it("each qualifier makes a phrase with every type", () => {
    for (const t of allTypes()) for (const q of QUALIFIERS) expect(phrase(`${t} · ${q}`), `${t} · ${q}`).not.toMatch(/[{}·]/);
  });
});

describe("the phrases", () => {
  it("says the common ones the way the design reads them", () => {
    expect(phrase("question")).toBe("your question");
    expect(phrase("question", { form: "plural" })).toBe("your questions");
    expect(phrase("question · open")).toBe("the open questions");
    expect(phrase("question · sub")).toBe("the smaller questions");
    expect(phrase("finding")).toBe("what you found");
    expect(phrase("criterion · done")).toBe("what “done enough” means");
    expect(phrase("criterion · limit")).toBe("your limits");
    expect(phrase("doubt · method")).toBe("what you’d do differently");
    expect(phrase("draft")).toBe("the latest draft");
    expect(phrase("piece")).toBe("the finished piece");
    expect(phrase("strength")).toBe("what’s working");
    expect(phrase("counterpoint · this")).toBe("this problem");
  });

  it("builds one from a qualifier when there is no phrase of its own", () => {
    expect(phrase("evidence · revised")).toBe("the revised evidence");
    expect(phrase("option · this")).toBe("this option");
  });

  it("reads a name outside the vocabulary as its own words", () => {
    expect(phrase("photos")).toBe("photos");
  });

  it("says what choosing a type means", () => {
    expect(choosing("counterpoint")).toBe("Something that cuts against it");
    expect(choosing("question · open")).toBe("Something still unanswered");
  });
});

describe("a step's words, with no braces", () => {
  it("fills in what was given, and says what it will be before it is", () => {
    const values = { question: ["Is fitness advice on YouTube sound?"] };
    expect(stepText("Look into {question} and note {finding}", values)).toBe("Look into “Is fitness advice on YouTube sound?” and note what you found");
  });

  it("joins a list, and keeps the parts apart for the screen to draw", () => {
    const parts = stepParts("Check it against {criterion · done}", { "criterion · done": ["it plays end to end", "under 3 minutes"] });
    expect(parts).toEqual([
      { kind: "text", text: "Check it against " },
      { kind: "value", name: "criterion · done", text: "“it plays end to end” and “under 3 minutes”" },
    ]);
    expect(stepParts("Fix {counterpoint · this}", {})).toEqual([{ kind: "text", text: "Fix " }, { kind: "phrase", name: "counterpoint · this", text: "this problem" }]);
  });

  it("reads a name by its key, whatever its case", () => {
    expect(stepText("Use {Draft}", { draft: ["v2"] })).toBe("Use “v2”");
  });
});
