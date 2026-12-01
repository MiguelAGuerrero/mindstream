// The vocabulary of types (docs/goals-starter-library.md §3): chosen, not named.
import { describe, expect, it } from "vitest";
import { allTypes, FAMILIES, familyOf, isTyped, MEANINGS, QUALIFIERS, readTyped, SURENESS, typedName, withSureness } from "./vocabulary";

describe("the vocabulary", () => {
  it("has six families and the types the design settled, with strength, aim and feeling", () => {
    expect(FAMILIES.map((f) => f.label)).toEqual(["Ask", "Find", "Argue", "Decide", "Make", "Notice"]);
    for (const t of ["question", "doubt", "hypothesis", "source", "finding", "quote", "experiment result", "data", "claim", "evidence", "counterpoint", "assumption", "criterion", "option", "decision", "aim", "outline", "draft", "picture", "drawing", "piece", "feeling", "strength", "next step"]) expect(allTypes()).toContain(t);
    expect(allTypes()).not.toContain("impression");
    expect(new Set(allTypes()).size).toBe(allTypes().length);
  });

  it("gives every type a one-line meaning", () => {
    for (const t of allTypes()) expect(MEANINGS[t], t).toBeTruthy();
  });

  it("knows each type's family", () => {
    expect(familyOf("Counterpoint").id).toBe("argue");
    expect(familyOf("next step").id).toBe("notice");
    expect(familyOf("vibe")).toBeUndefined();
  });

  it("writes a type with a qualifier from the list, and nothing else", () => {
    expect(typedName("question", "open")).toBe("question · open");
    expect(typedName("Criterion", "Done")).toBe("criterion · done");
    expect(typedName("draft")).toBe("draft");
    expect(typedName("question", "still open")).toBeUndefined();
    expect(typedName("vibe", "open")).toBeUndefined();
    for (const q of ["sub", "open", "revised", "crux", "done", "limit", "expected", "method", "keep"]) expect(QUALIFIERS).toContain(q);
  });

  it("reads a name against the vocabulary; a typed qualifier outside the list is not known", () => {
    expect(readTyped("question · open")).toEqual({ type: "question", qualifier: "open", known: true });
    expect(readTyped(" Doubt ")).toEqual({ type: "doubt", qualifier: undefined, known: true });
    expect(readTyped("question · still open")).toEqual({ type: "question", qualifier: "still open", known: false });
    expect(readTyped("concerns")).toEqual({ type: undefined, qualifier: undefined, known: false });
    expect(isTyped("experiment result")).toBe(true);
    expect(isTyped("findings")).toBe(false);
  });

  it("says how sure a claim is from a short list", () => {
    expect(SURENESS).toEqual(["a hunch", "leaning", "pretty sure", "near certain"]);
    expect(withSureness("Training advice matches the guidelines", "Pretty sure")).toBe("Training advice matches the guidelines (pretty sure)");
    expect(withSureness("It holds", "very")).toBe("It holds");
  });
});
