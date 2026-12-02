// The phrasebook (docs/goals-design.md §14.4; Revision 57): Goals shows plain phrases, never the names underneath.
import { describe, expect, it } from "vitest";
import { allTypes, QUALIFIERS } from "./vocabulary";
import { chipLabel, choosing, phrase, stepParts, stepText } from "./phrases";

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
    expect(phrase("question")).toBe("my question");
    expect(phrase("question", { form: "plural" })).toBe("my questions");
    expect(phrase("question · open")).toBe("the open questions");
    expect(phrase("question · sub")).toBe("the smaller questions");
    expect(phrase("finding")).toBe("what I found");
    expect(phrase("option", { form: "plural" })).toBe("my options");
    expect(phrase("doubt · early")).toBe("my early worries");
    expect(phrase("question · chase")).toBe("the questions to chase");
    expect(phrase("criterion · done")).toBe("what “done enough” means");
    expect(phrase("criterion · limit")).toBe("my limits");
    expect(phrase("doubt · method")).toBe("what I’d do differently");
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
    expect(choosing("finding")).toBe("Something I found out");
    expect(choosing("doubt · method")).toBe("Something I’d do differently");
  });

  // Roadmap Revision 74: the phrasebook is the person's voice, so it never says "you".
  it("never says you or your, in any form of any type or qualifier", () => {
    const you = /\byou(r|rs|’\w+)?\b/i;
    for (const t of allTypes()) {
      for (const said of [phrase(t), phrase(t, { form: "plural" }), choosing(t)]) expect(said, t).not.toMatch(you);
      for (const q of QUALIFIERS) for (const said of [phrase(`${t} · ${q}`), choosing(`${t} · ${q}`)]) expect(said, `${t} · ${q}`).not.toMatch(you);
    }
  });

  it("a chip drops the “my” or “the” in front", () => {
    expect(chipLabel("question")).toBe("question");
    expect(chipLabel("question · open")).toBe("open questions");
    expect(chipLabel("finding")).toBe("what I found");
  });
});

describe("a step's words, with no braces", () => {
  it("fills in what was given, and says what it will be before it is", () => {
    const values = { question: ["Is fitness advice on YouTube sound?"] };
    expect(stepText("Look into {question} and note {finding}", values)).toBe("Look into “Is fitness advice on YouTube sound?” and note what I found");
  });

  // Revision 74: a stem may open on an earlier answer read back ("{aim} is for…"), so a phrase that opens a sentence takes a capital.
  it("a phrase that opens a sentence takes a capital, and one inside a sentence does not", () => {
    expect(stepText("{aim} is for…")).toBe("My aim is for…");
    expect(stepText("It’s later. {aim} is finished")).toBe("It’s later. My aim is finished");
    expect(stepText("Empty if it’s still {aim}.")).toBe("Empty if it’s still my aim.");
    expect(stepText("{aim} is for…", { aim: ["a song"] })).toBe("“a song” is for…");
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
