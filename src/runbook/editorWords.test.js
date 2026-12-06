import { describe, expect, it } from "vitest";
import { nameFor, plainWords, say, suggestions, unbraced, wordParts, written } from "./editorWords";

describe("the routine editor's one vocabulary", () => {
  it("says a value in plain words, a type or the person's own", () => {
    expect(say("criterion")).toBe("what matters");
    expect(say("draft")).toBe("latest draft");
    expect(say("steps")).toBe("steps");
  });

  it("reads plain words back to the stored name: a value in the routine, a type, or the words as typed", () => {
    expect(nameFor("what matters")).toBe("criterion");
    expect(nameFor("The latest draft")).toBe("draft");
    expect(nameFor("criterion")).toBe("criterion");
    expect(nameFor("smaller questions", ["question · sub"])).toBe("question · sub");
    expect(nameFor("  my  steps ")).toBe("my steps");
    expect(nameFor("Steps", ["steps"])).toBe("steps");
    expect(nameFor("")).toBe("");
  });

  it("a step written with a value's plain words in braces is stored under the value's name", () => {
    expect(written("Draft toward {what matters}", ["criterion"])).toBe("Draft toward {criterion}");
    expect(written("Sort {steps} by {what matters}, then stop", ["steps", "criterion"])).toBe("Sort {steps} by {criterion}, then stop");
    expect(written("No values here")).toBe("No values here");
  });

  it("shows a step's words with no braces, each value by its plain words, and marks one nothing gives", () => {
    expect(plainWords("Draft toward {criterion}")).toBe("Draft toward what matters");
    expect(wordParts("Plan the {steps} for {criterion}", ["steps"])).toEqual([
      { kind: "text", text: "Plan the " },
      { kind: "name", name: "steps", text: "steps", missing: true },
      { kind: "text", text: " for " },
      { kind: "name", name: "criterion", text: "what matters" },
    ]);
  });

  it("takes one value's braces off a step's words, leaving the others", () => {
    expect(unbraced("Plan the {steps} for {criterion}", "steps")).toBe("Plan the steps for {criterion}");
  });

  it("offers the routine's own names first, then matching types by their words, and nothing already typed in full", () => {
    expect(suggestions("", ["steps"])).toEqual([{ name: "steps", label: "steps" }]);
    expect(suggestions("dra").map((s) => s.label)).toContain("latest draft");
    expect(suggestions("matt").map((s) => s.name)).toContain("criterion");
    expect(suggestions("x")).toEqual([]);
    expect(suggestions("steps", ["steps"])).toEqual([]);
  });
});
